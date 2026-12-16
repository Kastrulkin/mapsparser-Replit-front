import datetime
import re
import os
import uuid
from pathlib import Path

import psycopg2
from psycopg2.extras import RealDictCursor, Json
import pytest
from services import (
    initial_business_setup,
    initial_setup_network,
    operator_async_jobs,
    initial_setup_completion,
)
from services import initial_setup_reviews, initial_setup_materials, initial_setup_partnerships
from services import initial_setup_sources, initial_setup_opportunities
from services import business_permissions, content_rules
import subscription_manager
import database_manager


@pytest.fixture(scope='module')
def db():
    assert re.fullmatch(r'setup56test_[0-9]+', os.environ['PGDATABASE'])
    connection = psycopg2.connect(dbname=os.environ['PGDATABASE'], host='/tmp', cursor_factory=RealDictCursor)
    q = connection.cursor()
    schema = Path(__file__).parent.joinpath('test-fixture.sql').read_text()
    for statement in re.findall(r'CREATE TABLE public\.\w+ \(.*?\n\);', schema, re.S):
        q.execute(statement)
    for statement in re.findall(
        r'ALTER TABLE ONLY public\.\w+\n    ADD CONSTRAINT \w+ (?:PRIMARY KEY|UNIQUE) [^;]+;', schema
    ):
        q.execute(statement)
    q.execute('CREATE UNIQUE INDEX uq_reply ON reviewreplydrafts(review_id)')
    q.execute("INSERT INTO users(id,is_verified) VALUES('owner',true)")
    connection.commit()
    yield connection
    connection.close()


def scalar(q, sql, params=()):
    q.execute(sql, params)
    return next(iter(q.fetchone().values()))


actor = {'user_id': 'owner', 'is_superadmin': False}
network = dict(id='head', owner_id='owner', name='Сеть', entity_group='client', can_manage=True)


def test_network(db):
    q = db.cursor()
    rows = [
        dict(name='Филиал ' + str(i), links=['https://yandex.ru/maps/org/test/' + str(9000000000 + i) + '/'])
        for i in range(56)
    ]
    rows.append(dict(name='Пропуск', links=[]))
    assert initial_setup_network.apply(q, network, actor, rows, list(range(1, 58))) == 56
    assert scalar(q, "select count(*) from businesses") == 56
    assert (
        scalar(
            q,
            "select count(distinct business_id) from operator_async_jobs where kind='initial_setup_complete'",
        )
        == 56
    )
    assert scalar(q, "select count(*) from operator_async_jobs where kind='initial_setup_source'") == 56
    initial_setup_network.apply(q, network, actor, rows, list(range(1, 57)))
    assert scalar(q, "select count(*) from businesses") == 56
    assert scalar(q, "select count(*) from operator_async_jobs") == 112
    assert initial_setup_network.view(q, network)['working']
    q.execute(
        "update operator_async_jobs set next_attempt_at=now()+interval '1 hour' where kind='initial_setup_source'"
    )
    assert operator_async_jobs.claim_next_operator_async_job(q) is None
    bid = scalar(q, "select id from businesses order by id limit 1")
    q.execute(
        "update operator_async_jobs set status='completed' where kind='initial_setup_source' and business_id=%s",
        (bid,),
    )
    q.execute("update operator_async_jobs set status='cancelled' where business_id<>%s", (bid,))
    row = initial_business_setup.load(q, bid)
    for kind in [
        'initial_setup_reviews',
        'initial_setup_photos',
        'initial_setup_opportunities',
        'initial_setup_draft',
    ]:
        operator_async_jobs.create_operator_async_job(
            q,
            user_id='owner',
            business_id=bid,
            action_id=None,
            kind=kind,
            stage='test',
            payload={},
            idempotency_key=kind,
        )
        q.execute(
            "update operator_async_jobs set next_attempt_at=now()+interval '1 hour' where kind=%s", (kind,)
        )
        assert operator_async_jobs.claim_next_operator_async_job(q) is None
        q.execute("update operator_async_jobs set status='completed' where kind=%s", (kind,))
    job = operator_async_jobs.claim_next_operator_async_job(q)
    assert job['kind'] == 'initial_setup_complete' and job['business_id'] == bid
    q.execute("update operator_async_jobs set status='completed' where id=%s", (job['id'],))
    db.commit()


def test_direct(db):
    q = db.cursor()
    q.execute("INSERT INTO businesses(id,owner_id,name) VALUES('imported','owner','Детская парикмахерская')")
    row = initial_business_setup.init(q, 'imported', 'staff', provisional=True)
    row['data'].update(network_import=True, started=True, services=[])
    initial_business_setup.persist(q, row)
    initial_business_setup.persist(q, row)
    assert (
        scalar(
            q,
            "select count(*) from operator_async_jobs where business_id='imported' and kind='initial_setup_complete'",
        )
        == 1
    )
    db.commit()


def test_batch_worker(db, monkeypatch):
    from api import wordstat_api
    from core import service_keyword_enrichment
    from services import content_plan_service, lead_workstream_service, prospecting_research_service
    from types import SimpleNamespace

    q = db.cursor()
    # No live subscriptions, provider requests or client data in this fixture.
    monkeypatch.setattr(
        database_manager, 'DatabaseManager', lambda: SimpleNamespace(conn=db, rollback_and_close=db.rollback)
    )
    monkeypatch.setattr(subscription_manager, 'get_capability_access', lambda *a, **kw: {'allowed': True})
    monkeypatch.setattr(business_permissions, 'require_permission', lambda *a: None)
    monkeypatch.setattr(
        service_keyword_enrichment,
        'find_service_wordstat_evidence',
        lambda *a: [{'keyword': 'стрижка', 'views': 123}],
    )
    monkeypatch.setattr(wordstat_api, '_save_business_wordstat_items', lambda *a: None)
    monkeypatch.setattr(initial_setup_completion, 'ResearchSearch', lambda *a: None)
    monkeypatch.setattr(initial_business_setup, '_SetupWordstatSearch', lambda **kw: object())
    monkeypatch.setattr(content_rules, 'active_rules', lambda *a: [])

    def plan(actor, bid, **options):
        assert options['needs_setup_review'] and options['setup_starter']
        row = initial_business_setup.load(q, bid)
        profile = initial_business_setup.read_business(q, bid)
        skel = initial_setup_materials.starter_plan(
            {'meta': {'initial_setup_review': {'required': True}}, 'period_start': '2026-12-16'},
            profile,
            row['data']['services'],
        )
        assert len(skel['items']) == 8
        q.execute(
            """insert into contentplans(id,business_id,title,period_days,period_start,period_end,generated_plan_json)
                     values (%s,%s,'Пример',30,CURRENT_DATE,CURRENT_DATE+29,%s)""",
            (bid, bid, Json(skel)),
        )
        for i, slot in enumerate(skel['items']):
            q.execute(
                """insert into contentplanitems(id,business_id,plan_id,theme,scheduled_for,source_ref)
                  values (%s,%s,%s,%s,%s,%s)""",
                (bid + str(i), bid, bid, slot['theme'], slot['scheduled_for'], slot['source_ref']),
            )
        db.commit()
        return {'id': bid}

    monkeypatch.setattr(content_plan_service, 'create_generated_content_plan', plan)

    def insert(cursor, candidate, kind, bid):
        cursor.execute(
            """INSERT INTO prospectingleads(id,business_id,name,source_external_id,source_url)
        VALUES(%s,%s,%s,%s,%s)""",
            (bid, bid, candidate['name'], candidate['external_id'], candidate['source_url']),
        )
        return bid

    def workstream(connection, **kw):
        bid = kw['client_business_id']
        q.execute(
            """INSERT INTO lead_workstreams(id,lead_id,client_business_id,workstream_type)
           VALUES(%s,%s,%s,'client_partnership') ON CONFLICT DO NOTHING""",
            (bid, bid, bid),
        )
        return {'id': bid}

    monkeypatch.setattr(prospecting_research_service, '_insert_lead', insert)
    monkeypatch.setattr(lead_workstream_service, 'create_workstream', workstream)
    q.execute("UPDATE operator_async_jobs SET status='cancelled' WHERE status='queued'")
    q.execute("SELECT id FROM businesses WHERE network_id='head' ORDER BY id")
    ids = [row['id'] for row in q.fetchall()]
    for i, bid in enumerate(ids):
        row = initial_business_setup.load(q, bid)
        data = row['data']
        card = next(iter(data['sources'].values()))
        count = 261 if not i else 2
        card.update(
            status='ready',
            catalog=[{'name': f'Стрижка {k}', 'url': card['url']} for k in range(50 if not i else 2)],
            metrics={'reviews': str(count), 'rating': '4.9'},
            review_import={'status': 'ready', 'count': count},
        )
        card.pop('job_id', None)
        for provider, prefix in [
            ('2gis', 'https://2gis.ru/moscow/firm/'),
            ('google', 'https://www.google.com/maps?cid='),
        ]:
            data['sources'][provider] = dict(
                kind='map',
                provider=provider,
                url=prefix + str(23843700 + i),
                status='ready',
                metrics={'reviews': 0},
                review_import={'status': 'ready', 'count': 0},
            )
        data.update(
            photo_report_scope=initial_business_setup._photo_scope(row),
            photo_report={'status': 'ready', 'shortlist': [{'key': 'first'}]},
        )
        reviews = [
            {
                'reviewId': str(k + 1),
                'rating': 5,
                'text': 'Мой отзыв ' + str(k),
                'response_text': 'Уже ответили' if k == 1 else None,
            }
            for k in range(count)
        ]
        initial_setup_reviews.save_rows(q, bid, 'yandex', reviews)
        if not i:
            q.execute(
                """INSERT INTO externalbusinessreviews(id,business_id,source,external_review_id,rating,text)
                VALUES('copy',%s,'yandex','2',5,'Мой отзыв 1')""",
                (bid,),
            )
        company = str(uuid.uuid4())
        q.execute(
            """INSERT INTO companies (id,canonical_name,status)
                 VALUES(%s,'Танцы','active')""",
            (company,),
        )
        loc = str(uuid.uuid4())
        q.execute(
            """INSERT INTO company_locations(id,company_id,address,city,status)
            VALUES(%s,%s,'Тестовая 1','Город','active')""",
            (loc, company),
        )
        link = 'https://yandex.ru/maps/org/test/' + str(9900000 + i)
        q.execute(
            """INSERT INTO company_external_profiles (id,company_location_id,provider,canonical_url)
            VALUES(gen_random_uuid(),%s,'yandex',%s)""",
            (loc, link),
        )
        data['partnership_proposals'] = [
            {
                'partner_company_id': company,
                'partner_location_id': loc,
                'partner_source': link,
                'partner': 'Танцы',
                'idea': 'Общий праздник',
            }
        ]
        initial_setup_completion.queue(q, row, 'owner', restart=True)
        initial_business_setup.persist(q, row)
    db.commit()

    def drain():
        for step in range(200):
            job = operator_async_jobs.claim_next_operator_async_job(q)
            db.commit()
            if not job:
                return step
            assert job['kind'] == 'initial_setup_complete', job['kind']
            outcome = initial_setup_completion.process(job)
            assert outcome['state'] in ('ready', 'continuing'), outcome
            q.execute("UPDATE operator_async_jobs SET status='completed' WHERE id=%s", (job['id'],))
            db.commit()
        raise AssertionError('unbounded retry')

    assert 112 <= drain() < 120

    def verify():
        assert (
            scalar(
                q, "select count(*) from initial_business_setups where data->'completion'->>'status'='ready'"
            )
            == 56
        )
        assert (
            scalar(q, "select count(*) from contentplanitems where draft_text<>'' AND usernews_id IS NULL")
            == 448
        )
        assert scalar(q, "select count(*) from reviewreplydrafts where status='draft'") == 315
        assert (
            scalar(
                q,
                "select count(*) from partnershipleadartifacts where offer_draft_json->>'external_send_authorized'='false'",
            )
            == 56
        )
        assert (
            scalar(q, "select count(*) from lead_workstreams where partnership_launched_at is not null") == 0
        )
        assert scalar(q, "select count(*) from social_posts") == 0
        assert scalar(q, "select count(*) from userservices") == 0
        assert scalar(q, "select count(*) from operator_async_jobs where status in ('queued','running')") == 0

    verify()
    bid = ids[0]
    row = initial_business_setup.load(q, bid)
    stages = row['data']['completion']['stages']
    assert stages['reviews']['duplicates'] == 1
    assert stages['seo']['ready'] == 50
    assert (
        initial_setup_completion.verified_completion(q, row, initial_business_setup.read_business(q, bid))[
            'status'
        ]
        == 'ready'
    )
    q.execute(
        "UPDATE contentplanitems SET draft_text='Ручная правка',status='edited' WHERE id=%s", (bid + '0',)
    )
    q.execute("UPDATE reviewreplydrafts SET edited_text='Ответ владельца' WHERE business_id=%s", (bid,))
    q.execute(
        """UPDATE partnershipleadartifacts SET offer_draft_json=offer_draft_json||'{"text":"Сохранить"}' WHERE lead_id=%s""",
        (bid,),
    )
    initial_setup_completion.queue(q, row, 'owner', restart=True)
    initial_business_setup.persist(q, row)
    db.commit()
    assert drain() == 1
    verify()
    assert scalar(q, "select count(*) from reviewreplydrafts where edited_text='Ответ владельца'") == 260
    assert scalar(q, "select count(*) from contentplanitems where draft_text='Ручная правка'") == 1
    assert (
        scalar(q, "select count(*) from partnershipleadartifacts where offer_draft_json->>'text'='Сохранить'")
        == 1
    )
    q.execute("UPDATE contentplanitems SET draft_text=NULL WHERE id=%s", (bid + '0',))
    assert (
        initial_setup_completion.verified_completion(
            q, initial_business_setup.load(q, bid), initial_business_setup.read_business(q, bid)
        )['status']
        == 'needs_attention'
    )
    db.rollback()


def test_xml_import(db):
    from services.yandex_xml_parser import parse_yandex_network_xml

    companies = parse_yandex_network_xml("""<companies>
      <company><name lang="ru">Филиал</name><address lang="ru">Улица 1</address>
      <phone><number>1234</number></phone><company-id>881111112</company-id>
      <coordinates><lat>55.8</lat><lon>39.01</lon></coordinates></company>
      <company><name lang="ru">Закрыт</name><closed>true</closed><company-id>9999912123</company-id></company>
      <company><name lang="ru">Другой</name><address lang="ru">Улица 2</address></company>
    </companies>""")
    q = db.cursor()
    ids, stats = initial_setup_network.import_companies(q, network, actor, companies)
    assert len(ids) == 2 and stats['with_phone'] == 1 and stats['with_coordinates'] == 1
    assert stats['skipped'] == [{'row': 2, 'reason': 'closed'}]
    assert (
        scalar(
            q,
            "select count(*) from operator_async_jobs where kind='initial_setup_complete' and business_id=any(%s)",
            (ids,),
        )
        == 2
    )
    assert not initial_setup_network.import_companies(q, network, actor, companies)[0]
    assert scalar(q, "select count(*) from businesses where name='Закрыт'") == 0
    db.rollback()


def test_real_plan_sql_and_native_search_without_paid_fallback(db, monkeypatch):
    from services import content_plan_service, business_knowledge
    from types import SimpleNamespace

    q = db.cursor()
    database = lambda: SimpleNamespace(conn=db, rollback_and_close=db.rollback, close=lambda: None)
    monkeypatch.setattr(database_manager, 'DatabaseManager', database)
    monkeypatch.setattr(content_plan_service, 'DatabaseManager', database)
    bid = 'new-branch'
    q.execute(
        """INSERT INTO businesses(id,owner_id,network_id,name,city,geo_lat,geo_lon)
                 VALUES (%s,'owner','head','Детская парикмахерская','Москва',55.81,37.56)""",
        (bid,),
    )
    row = initial_business_setup.init(q, bid, 'staff')
    row['data'].update(network_import=True, started=True, services=[{'key': 'hair', 'original': 'Стрижка'}])
    profile = initial_business_setup.read_business(q, bid)
    initial_setup_opportunities.queue(q, row, profile, 'owner', native_only=True)
    initial_business_setup.persist(q, row)
    db.commit()
    search = []

    def native(city, suitable, lat, lon):
        search.append(city)
        return [], True

    monkeypatch.setattr(initial_setup_opportunities, 'require_permission', lambda *a: None)
    monkeypatch.setattr(initial_setup_opportunities, 'nearby', lambda *a, **kw: [])
    monkeypatch.setattr(initial_setup_opportunities, '_native_map_search', native)
    for key in ('_reserve_partner_apify', '_map_search', 'creator_shortlist', 'notify_catalog_gap'):
        monkeypatch.setattr(
            initial_setup_opportunities, key, lambda *a, **kw: pytest.fail('unexpected provider call')
        )
    job = {
        'id': row['data']['opportunities']['job_id'],
        'business_id': bid,
        'user_id': 'owner',
        'payload_json': {},
    }
    assert initial_setup_opportunities.process(job)['partners'] == 0 and search == ['Москва']
    mocks = dict(
        ensure_content_plan_tables=lambda *a: None,
        _fetch_business_row=lambda *a: profile,
        _content_plan_user_data=lambda *a: actor,
        _authorize_content_plan_scope=lambda *a, **kw: None,
        _resolve_content_plan_scope=lambda *a: dict(
            scope_type='single_business', scope_target_id=bid, business_ids=[bid]
        ),
        get_allowed_content_plan_horizons=lambda *a: [30],
        load_plan_context_for_business=lambda *a: dict(
            subscription={'maps_content_access': True}, business=profile
        ),
        _record_content_plan_event=lambda **kw: None,
        get_content_plan=lambda user, key: {'id': key},
    )
    for key, method in mocks.items():
        monkeypatch.setattr(content_plan_service, key, method)
    monkeypatch.setattr(business_knowledge, 'planning_facts', lambda *a: [])
    plan = initial_setup_completion.generate_content(row, profile, 'owner')
    assert plan['status'] == 'ready', plan
    assert (
        scalar(
            q,
            "SELECT COUNT(*) FROM contentplans WHERE business_id=%s AND plan_status='draft' AND published_plan_json IS NULL",
            (bid,),
        )
        == 1
    )
    assert (
        scalar(
            q, "SELECT COUNT(*) FROM contentplanitems WHERE business_id=%s AND usernews_id IS NULL", (bid,)
        )
        == 8
    )
    assert initial_setup_completion.generate_content(row, profile, 'owner') == plan
    db.rollback()


def test_parent_plan_uses_only_active_children_of_the_same_network(db):
    q = db.cursor()
    q.execute("""INSERT INTO businesses(id,owner_id,name,network_id) VALUES
                 ('parent-x','owner','Сеть','parent-x'),
                 ('point-x','owner','Филиал','parent-x'),
                 ('foreign-x','owner','Отдельная компания',NULL)""")
    q.execute("""INSERT INTO contentplans(id, business_id, network_id, scope_type, scope_target_id,
                 title, period_days, period_start, period_end, generated_plan_json)
                 VALUES ('network-plan','parent-x','parent-x','network_parent','parent-x',
                         'План сети',30,CURRENT_DATE,CURRENT_DATE+29,'{}')""")
    q.execute("""INSERT INTO contentplanitems(id,business_id,plan_id,theme,scheduled_for)
                 SELECT 'topic-'||n, CASE WHEN n<8 THEN 'point-x' ELSE 'foreign-x' END,
                        'network-plan','Тема '||n,CURRENT_DATE+n
                 FROM generate_series(1,8) n""")
    def check():
        return initial_setup_completion.content_plan(q, {'business_id':'parent-x'}, {}, 'owner')
    assert check()['items'] == 7 and check()['status'] == 'needs_attention'
    q.execute("UPDATE contentplanitems SET business_id='point-x' WHERE id='topic-8'")
    assert check()['status'] == 'ready'
    q.execute("UPDATE businesses SET is_active=FALSE WHERE id='point-x'")
    assert check()['status'] == 'pending'
    db.rollback()
