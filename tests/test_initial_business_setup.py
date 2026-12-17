"""Setup chat, queue and durable results on an explicitly disposable PostgreSQL."""
import importlib
import json
import os

import psycopg2
import pytest
import flask
from flask import Flask
from psycopg2.extras import RealDictCursor

import database_manager
from api import initial_business_setup_api
from services import initial_business_setup as setup
from services import initial_setup_sources
from services.operator_async_jobs import claim_next_operator_async_job

SETUP = '/api/operator/initial-setup/'
HAMIK = 'pilot-hamik'
JINLIAN = 'pilot-jinlian'


@pytest.fixture()
def pilot(monkeypatch, request):
    dsn = os.getenv('INITIAL_SETUP_TEST_DSN')
    if not dsn:
        pytest.skip('Set INITIAL_SETUP_TEST_DSN to the disposable pilot cluster')
    if dsn != 'postgresql://pilot@127.0.0.1:55674/initial_setup_pilot':
        raise RuntimeError('This test only permits the explicitly owned pilot database')

    def connect():
        return psycopg2.connect(dsn, cursor_factory=RealDictCursor)

    monkeypatch.setenv('LOCALOS_INITIAL_SETUP_ENABLED', '1')
    monkeypatch.delenv('LOCALOS_INITIAL_SETUP_BUSINESS_IDS', raising=False)
    monkeypatch.delenv('LOCALOS_INITIAL_SETUP_LEAD_IDS', raising=False)
    monkeypatch.setattr(database_manager, 'get_db_connection', connect)
    monkeypatch.setattr(initial_business_setup_api, 'require_auth_from_request', lambda: {
        'user_id': flask.request.headers.get('X-Pilot-Actor', 'owner'),
        'session_kind': flask.request.headers.get('X-Pilot-Session', 'standard'),
        'is_superadmin': flask.request.headers.get('X-Pilot-Actor') == 'staff',
    })
    conn = connect()
    cursor = conn.cursor()
    cursor.execute('''
        DROP SCHEMA public CASCADE;
        CREATE SCHEMA public;
        CREATE TABLE users(id text PRIMARY KEY, email text, is_active boolean, is_superadmin boolean, password_hash text, created_at timestamptz DEFAULT now());
        CREATE TABLE businesses(id text PRIMARY KEY, owner_id text, name text, address text, city text, country text,
            subscription_tier text, subscription_status text, subscription_ends_at timestamptz,
            business_type text, website text, phone text, email text, is_active boolean DEFAULT true, network_id text,
            entity_group text DEFAULT 'client', moderation_status text, updated_at timestamptz DEFAULT now());
        CREATE TABLE business_members(business_id text, user_id text, role text, status text);
        CREATE TABLE network_members(network_id text, user_id text, role text, status text);
        CREATE TABLE networks(id text, owner_id text);
        CREATE TABLE businessprofiles(business_id text PRIMARY KEY, contact_phone text, contact_email text, updated_at timestamptz);
        CREATE TABLE businessmaplinks(id text PRIMARY KEY, user_id text, business_id text, url text, map_type text,
            created_at timestamptz DEFAULT now());
        CREATE TABLE userservices(id text PRIMARY KEY, user_id text, business_id text, name text, description text,
            category text, optimized_name text, optimized_description text, keywords text, source text, is_active boolean,
            created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
        CREATE TABLE cards(id text PRIMARY KEY, business_id text, url text, title text, products text, rating real,
            reviews_count int, is_latest boolean, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
        CREATE TABLE businesstypes(id text, type_key text, label text, description text);
        CREATE TABLE wordstatkeywords(id text PRIMARY KEY, keyword text UNIQUE, views integer,
            category text, updated_at timestamptz DEFAULT now());
        CREATE TABLE wordstatkeywordsexcluded(id text PRIMARY KEY, business_id text, keyword text);
        CREATE TABLE wordstatkeywordscustom(id text PRIMARY KEY, business_id text, keyword text, views integer,
            category text, updated_at timestamptz DEFAULT now(), created_at timestamptz DEFAULT now(), UNIQUE (business_id, keyword));
        CREATE TABLE seonegativekeywords(id text PRIMARY KEY, business_id text, phrase text, scope text,
            category text, is_active boolean, created_at timestamptz DEFAULT now());
        CREATE TABLE operatoractions(id text PRIMARY KEY);
        CREATE TABLE prospectingleads(id text PRIMARY KEY, business_id text, name text, address text, city text,
            country_code text, category text, phone text, email text, source_url text);
        CREATE TABLE business_company_links(business_id text, company_id uuid, company_location_id uuid,
            relation_role text, is_primary boolean);
        INSERT INTO users(id,email,is_active,is_superadmin,password_hash) VALUES ('owner','pilot-owner@example.com',true,false,'existing'),('other','pilot-other@example.com',true,false,'existing'),
            ('staff','pilot-staff@example.com',true,true,'existing');
        INSERT INTO businesses(id, owner_id, name, address, city, country, is_active) VALUES
            ('pilot-hamik','owner','Хамик','1-я улица Джрашена, 38/1','Ереван','AM',true),
            ('pilot-jinlian','owner','Jinlian Vegan Ice Cream','Fixture address','Bangkok','TH',true);
        INSERT INTO business_members VALUES ('pilot-jinlian','other','viewer','active');
        INSERT INTO userservices(id,user_id,business_id,name,description,category,is_active) VALUES
            ('s','owner','pilot-jinlian','Vegan ice cream','Wholesale orders','Wholesale',true),
            ('hidden','owner','pilot-hamik','Old menu','Archived','Old',false);
        INSERT INTO businessmaplinks(id,business_id,url,map_type) VALUES
            ('maps','pilot-jinlian','https://yandex.com/maps/org/jinlian/123456/','yandex');
        INSERT INTO cards(id,business_id,url,title,products,rating,reviews_count,is_latest) VALUES
            ('card','pilot-jinlian','https://yandex.com/maps/org/jinlian/123456','Jinlian fixture',
             '[{"name":"Coconut scoop","description":"Coconut dessert"}]',4.6,30,true);
    ''')
    if 'network_pilot' not in request.fixturenames:
        cursor.execute("""
            DROP TABLE business_company_links;
            CREATE TABLE parsequeue(id TEXT PRIMARY KEY);
            CREATE TABLE knowledge_sources(id UUID PRIMARY KEY);
            CREATE TABLE knowledge_evidence(id UUID PRIMARY KEY);
        """)
        registry = importlib.import_module('alembic_migrations.versions.20260727_add_company_registry')
        monkeypatch.setattr(registry.op, 'execute', cursor.execute)
        registry.upgrade()
    for name in ('20260727_add_operator_async_jobs', '20260905_add_runtime_job_leases',
                 '20261012_business_knowledge', '20261105_prepared_cabinet', '20261122_initial_business_setup'):
        migration = importlib.import_module('alembic_migrations.versions.' + name)
        if name == '20260905_add_runtime_job_leases':
            cursor.execute('ALTER TABLE operator_async_jobs ADD COLUMN lease_token text')
        else:
            monkeypatch.setattr(migration.op, 'execute', cursor.execute)
            migration.upgrade()
    conn.commit()
    app = Flask(__name__)
    app.register_blueprint(initial_business_setup_api.initial_setup_bp)
    try:
        yield app.test_client(), conn
    finally:
        conn.close()


def action(client, business_id, name, state=None, **kwargs):
    data = {'action': name, **kwargs}
    if state:
        data['revision'] = state['revision']
    response = client.post(SETUP + business_id, json=data)
    assert response.status_code == 200, response.get_json()
    return response.get_json()['setup']


@pytest.mark.parametrize('shift, provider, status, ambiguous, expected', (
    (0.000073, '2gis', 'ready', False, 1),
    (0.001, '2gis', 'ready', False, 2),
    (0.000073, 'yandex', 'ready', False, 2),
    (0.000073, '2gis', 'queued', False, 2),
    (0.000073, '2gis', 'ready', True, 3),
))
def test_groups_only_unambiguous_cross_provider_branch_cards(shift, provider, status, ambiguous, expected):
    from services.initial_setup_network import _group_point_cards

    map_urls = {'yandex': 'https://yandex.ru/maps/org/biscuit/123456',
                '2gis': 'https://2gis.ru/orel/firm/9992890954311015'}
    entries = [
        {'id': 'first', 'name': 'Бисквит', 'address': 'Орёл, улица Революции, 2', 'partners': 'ready',
         'cards': [{'key': 'map', 'point_id': 'first', 'provider': 'yandex', 'status': 'ready',
                    'url': map_urls['yandex'], 'reviews': {'count': 3}}]},
        {'id': 'second', 'name': 'Бисквит', 'address': 'Орел, улица Революции, 2', 'partners': 'waiting_for_address',
         'cards': [{'key': 'map', 'point_id': 'second', 'provider': provider, 'status': status, 'url': map_urls[provider]}]},
    ]
    records = [
        {'city': 'Орёл', 'sources': {'map': {'latitude': 52.970836, 'longitude': 36.082437}}},
        {'city': 'Орел', 'sources': {'map': {'latitude': 52.970836 + shift, 'longitude': 36.082384}}},
    ]
    if ambiguous:
        entries.append({**entries[1], 'id': 'third'})
        records.append(records[1])
    result = _group_point_cards(entries, records)
    assert len(result) == expected
    assert sum(len(point['cards']) for point in result) == len(entries)
    if expected == 1:
        assert result[0]['partners'] == 'ready'
        assert result[0]['cards'] == entries[0]['cards'] + entries[1]['cards']


@pytest.fixture()
def network_pilot(pilot):
    client, conn = pilot
    with conn.cursor() as cursor:
        cursor.execute("""
            ALTER TABLE networks ADD COLUMN name text, ADD COLUMN entity_group text;
            ALTER TABLE businesses ADD COLUMN geo_lat double precision, ADD COLUMN geo_lon double precision;
            CREATE TABLE companies (id uuid, canonical_name text, merged_into_company_id uuid, status text);
            CREATE TABLE company_locations (id uuid, company_id uuid, display_name text, address text, status text,
                city text, latitude double precision, longitude double precision);
            CREATE TABLE company_external_profiles (id uuid, company_location_id uuid, provider text, external_id text,
                canonical_url text, status text, sync_status text, last_collected_at timestamptz, last_sync_error text,
                metadata_json jsonb DEFAULT '{}', updated_at timestamptz);
            CREATE UNIQUE INDEX setup_profile_url ON company_external_profiles(provider,canonical_url)
                WHERE canonical_url IS NOT NULL AND status<>'archived';
            CREATE TABLE externalbusinessreviews (id text PRIMARY KEY, business_id text, source text,
                external_review_id text, rating real, author_name text, author_profile_url text, text text,
                response_text text, response_at timestamptz, published_at timestamptz, raw_payload jsonb,
                is_current boolean, last_seen_at timestamptz, created_at timestamptz, updated_at timestamptz);
            INSERT INTO networks VALUES ('network','owner','Бисквит','client');
            INSERT INTO businesses(id,owner_id,name,network_id) VALUES ('network','owner','Бисквит','network');
            INSERT INTO network_members VALUES ('network','other','viewer','active');
            INSERT INTO company_external_profiles(company_location_id,provider,canonical_url,status)
                VALUES ('00000000-0000-0000-0000-000000000098','website','https://biscuit.example','active');
        """)
    conn.commit()
    return client, conn


@pytest.mark.parametrize('import_mode', ('same-row', 'separate-rows', 'second-import'))
def test_network_import_pairs_distinct_registry_records_in_one_cabinet(network_pilot, import_mode, monkeypatch):
    from services import initial_setup_company_registry, initial_setup_registry_sources

    client, conn = network_pilot
    endpoint = SETUP + 'network/network-points'
    address = 'Орёл, улица Революции, 2'
    yandex = 'https://yandex.com/maps/org/biskvit/116015468132'
    gis = 'https://2gis.ru/orel/firm/70000001058932510'
    another = 'https://2gis.ru/orel/firm/70000001032210177'
    alternative = 'https://2gis.ru/orel/firm/70000001032210178'

    def outside_call(*args, **kwargs):
        pytest.fail('Preview or import called a parser')

    monkeypatch.setattr(setup, 'read_map', outside_call)
    with conn.cursor() as cursor:
        cursor.execute("""INSERT INTO companies VALUES
            ('00000000-0000-0000-0000-000000000021','Бисквит',NULL,'observed'),
            ('00000000-0000-0000-0000-000000000022','Бисквит',NULL,'observed');
            INSERT INTO company_locations VALUES
            ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000021',
             'Бисквит',%s,'active','Орёл',52.970836,36.082437),
            ('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000022',
             'Бисквит','Орел, улица Революции, 2','active','Орел',52.970909,36.082384),
            ('00000000-0000-0000-0000-000000000013','00000000-0000-0000-0000-000000000023',
             'Бисквит',%s,'active','Орёл',52.972000,36.082437),
            ('00000000-0000-0000-0000-000000000014','00000000-0000-0000-0000-000000000024',
             'Бисквит',%s,'active','Орёл',52.970845,36.082400);
            INSERT INTO company_external_profiles(company_location_id,provider,external_id,canonical_url,status) VALUES
            ('00000000-0000-0000-0000-000000000011','apify_yandex','116015468132',%s,'active'),
            ('00000000-0000-0000-0000-000000000012','apify_2gis','70000001058932510',%s,'active'),
            ('00000000-0000-0000-0000-000000000013','apify_2gis','70000001032210177',%s,'active'),
            ('00000000-0000-0000-0000-000000000014','apify_2gis','70000001032210178',%s,'active')""",
            (address, address, address, yandex, gis, another, alternative))
    conn.commit()

    def preview(rows):
        response = client.post(endpoint, json={'action': 'preview', 'rows': rows})
        assert response.status_code == 200, response.get_json()
        return response.get_json()['rows']

    def apply(rows):
        response = client.post(endpoint, json={'action': 'apply', 'confirmed': True, 'rows': rows,
                                                'selected': list(range(1, len(rows) + 1))})
        assert response.status_code == 200, response.get_json()
        return response.get_json()['network']['points']

    assert preview([{'links': [yandex, another]}])[0]['status'] == 'conflict'
    assert [row['status'] for row in preview([{'links': [yandex, gis]}, {'links': [alternative]}])] == ['conflict', 'conflict']
    paired = [{'links': [yandex, gis]}]
    separate = [{'links': [gis]}, {'links': [yandex]}]
    if import_mode == 'second-import':
        first = apply([{'links': [yandex]}])[0]
        assert preview([{'links': [gis]}])[0]['point_id'] == first['id']
        result = apply([{'links': [gis]}])
    else:
        rows = paired if import_mode == 'same-row' else separate
        visible = preview(rows)
        assert [row['status'] for row in visible] == (['new'] if import_mode == 'same-row' else ['new', 'duplicate'])
        assert {link['url'] for link in visible[0]['links']} == {yandex, gis}
        result = apply(rows)

    assert len(result) == 1
    point = result[0]
    assert point['address'] == address
    assert {card['point_id'] for card in point['cards']} == {point['id']}
    assert {card['url'] for card in point['cards']} == {yandex, gis}
    assert len(apply(paired)) == 1
    assert len(apply(separate)) == 1
    with conn.cursor() as cursor:
        cursor.execute("""SELECT company_location_id::text AS id, is_primary FROM business_company_links
                          WHERE business_id=%s ORDER BY is_primary DESC""", (point['id'],))
        assert cursor.fetchall() == [
            {'id': '00000000-0000-0000-0000-000000000011', 'is_primary': True},
            {'id': '00000000-0000-0000-0000-000000000012', 'is_primary': False},
        ]
        cursor.execute("""SELECT count(*) AS jobs FROM operator_async_jobs
                          WHERE business_id=%s AND kind='initial_setup_source'""", (point['id'],))
        assert cursor.fetchone()['jobs'] == 2
        row = setup.load(cursor, point['id'])
        for source in row['data']['sources'].values():
            _, profiles = initial_setup_registry_sources._matching_profiles(cursor, point['id'], source)
            assert {str(profile['company_location_id']) for profile in profiles} == {source['registry_location_id']}
        if import_mode == 'same-row':
            monkeypatch.setattr(initial_setup_company_registry, 'ensure_company_for_business', lambda *args, **kwargs: {
                'company_location_id': '00000000-0000-0000-0000-000000000011',
            })
            initial_setup_company_registry.sync_setup_company(cursor, row)
            cursor.execute("""SELECT provider,company_location_id::text AS id FROM company_external_profiles
                              WHERE provider IN ('yandex','2gis') ORDER BY provider""")
            assert cursor.fetchall() == [
                {'provider': '2gis', 'id': '00000000-0000-0000-0000-000000000012'},
                {'provider': 'yandex', 'id': '00000000-0000-0000-0000-000000000011'},
            ]


def test_network_import_with_twenty_points_bad_row_and_repeat(network_pilot, monkeypatch):
    from services import initial_setup_company_registry, initial_setup_network, initial_setup_registry_sources, initial_setup_reviews
    from services.operator_async_jobs import update_operator_async_job

    client, conn = network_pilot
    endpoint = SETUP + 'network/network-points'
    assert client.get(SETUP + 'network').get_json()['network_business_id'] == 'network'
    assert client.get(SETUP + HAMIK + '/network-points').get_json()['network'] is None
    assert client.get(endpoint, headers={'X-Pilot-Actor': 'other'}).get_json()['network']['can_manage'] is False
    assert client.post(endpoint, json={'action': 'discover'}, headers={'X-Pilot-Actor': 'other'}).status_code == 403
    urls = [f'https://yandex.ru/maps/org/biscuit/{10000+i}' for i in range(20)]
    request_rows = [{'links': [url]} for url in urls] + [{'links': ['https://yandex.ru/maps/']}]
    preview = client.post(endpoint, json={'action': 'preview', 'rows': request_rows}).get_json()['rows']
    assert [item['status'] for item in preview] == ['new'] * 20 + ['invalid']
    assert client.get(endpoint).get_json()['network']['points'] == []
    payload = {'action': 'apply', 'confirmed': True, 'rows': request_rows, 'selected': list(range(1, 22))}
    result = client.post(endpoint, json=payload)
    assert result.status_code == 200, result.get_json()
    assert len(result.get_json()['network']['points']) == 20
    assert result.get_json()['network']['working'] is True
    assert client.post(endpoint, json=payload).status_code == 200
    with conn.cursor() as cursor:
        cursor.execute("""SELECT count(*) AS jobs, count(DISTINCT next_attempt_at) AS slots
            FROM operator_async_jobs WHERE kind='initial_setup_source'""")
        assert cursor.fetchone() == {'jobs': 20, 'slots': 20}
        cursor.execute("SELECT count(*) AS points FROM businesses WHERE network_id='network' AND id<>'network'")
        assert cursor.fetchone()['points'] == 20
    conn.commit()

    monkeypatch.setattr(setup, 'snapshot', lambda *args: None)
    monkeypatch.setattr(initial_setup_company_registry, 'ensure_company_for_business', lambda *args, **kwargs: {
        'company_location_id': '00000000-0000-0000-0000-000000000099',
    })
    shared_site = {'kind': 'website', 'provider': 'website', 'url': 'https://biscuit.example/'}
    monkeypatch.setattr(setup, 'read_map', lambda *args: {
        'status': 'ready', 'name': 'Бисквит · тестовая точка', 'profile': [], 'metrics': {'reviews': '1'},
        'links': [shared_site],
    })
    monkeypatch.setattr(setup, '_completed_apify_run', lambda *args: None)
    monkeypatch.setattr(initial_setup_registry_sources, 'reviews', lambda *args: [])
    monkeypatch.setattr(initial_setup_reviews, '_native_reviews', lambda item: ([
        {'reviewId': 'fixture-review', 'text': 'Тестовый отзыв', 'rating': 5},
    ], ''))

    card = claim_next_operator_async_job(conn.cursor())
    conn.commit()
    assert card['kind'] == 'initial_setup_source'
    card_result = setup.process_source(card)
    assert card_result['state'] == 'ready'
    update_operator_async_job(conn.cursor(), job_id=card['id'], status='completed', progress=100,
                              stage='Прочитано', result=card_result, lease_token=card['lease_token'])
    conn.commit()
    review = claim_next_operator_async_job(conn.cursor())
    conn.commit()
    assert review['kind'] == 'initial_setup_reviews'
    assert review['business_id'] == card['business_id']
    assert initial_setup_reviews.process(review) == {'state': 'ready', 'reviews': 1}
    with conn.cursor() as cursor:
        cursor.execute('SELECT data FROM initial_business_setups WHERE business_id=%s', (card['business_id'],))
        sources = list(cursor.fetchone()['data']['sources'].values())
        assert len(sources) == 1
        assert sources[0]['links'] == [shared_site]
        cursor.execute("SELECT company_location_id FROM company_external_profiles WHERE provider='website'")
        assert str(cursor.fetchone()['company_location_id']) == '00000000-0000-0000-0000-000000000098'
        cursor.execute('SELECT business_id, text FROM externalbusinessreviews')
        assert cursor.fetchone() == {'business_id': card['business_id'], 'text': 'Тестовый отзыв'}
    snapshot = client.get(endpoint).get_json()['network']
    checked = next(point for point in snapshot['points'] if point['id'] == card['business_id'])
    assert checked['cards'][0]['reviews']['count'] == 1

    with conn.cursor() as cursor:
        cursor.execute("UPDATE businesses SET city='Орёл',geo_lat=52.97,geo_lon=36.06 WHERE id=%s", (card['business_id'],))
        cursor.execute("""INSERT INTO companies VALUES ('00000000-0000-0000-0000-000000000100','Бисквит',NULL,'observed');
            INSERT INTO company_locations(id,company_id,display_name,address,status)
                VALUES ('00000000-0000-0000-0000-000000000101',
                '00000000-0000-0000-0000-000000000100','Бисквит','Новый адрес','active');
            INSERT INTO company_external_profiles(id,company_location_id,provider,external_id,canonical_url,status)
                VALUES ('00000000-0000-0000-0000-000000000102',
                '00000000-0000-0000-0000-000000000101','yandex','30001',
                'https://yandex.ru/maps/org/biscuit/30001','active')""")
    conn.commit()
    searched = []
    monkeypatch.setattr(initial_setup_sources, 'read_yandex_places', lambda city, *args: searched.append(city) or [])
    discovery = client.post(endpoint, json={'action': 'discover'}).get_json()['network']['discovery']
    assert discovery['status'] == 'queued'
    claim = claim_next_operator_async_job(conn.cursor())
    conn.commit()
    assert claim['kind'] == initial_setup_network.DISCOVERY_JOB
    found = initial_setup_network.process_discovery(claim)
    assert searched == ['Орёл']
    assert found['cities_checked'] == 1
    assert [item['address'] for item in found['rows']] == ['Новый адрес']
    assert len(client.get(endpoint).get_json()['network']['points']) == 20


def process_next(conn):
    # Only claim source jobs here. The opportunity worker has its own tests.
    cursor = conn.cursor()
    cursor.execute("""UPDATE operator_async_jobs SET next_attempt_at=NOW()+INTERVAL '1 hour'
                      WHERE status='queued' AND kind<>%s""", (setup.JOB_KIND,))
    claimed = claim_next_operator_async_job(cursor)
    assert claimed and claimed['kind'] == setup.JOB_KIND
    conn.commit()
    return setup.process_source(claimed)


def test_hamik_verified_registration_resumes_without_a_listing(pilot, monkeypatch):
    client, conn = pilot
    cursor = conn.cursor()
    setup.init(cursor, HAMIK, 'registration')
    assert setup.verified_registration_business(cursor, 'owner') == HAMIK
    conn.commit()
    first = client.get(SETUP + HAMIK).get_json()['setup']
    assert first['profile']['address'] == '1-я улица Джрашена, 38/1'
    assert not first['started']
    assert not first['sources']
    state = action(client, HAMIK, 'start')
    monkeypatch.setattr(initial_setup_sources.map_card_initial_audit, 'initial_native_readers',
                        lambda: pytest.fail('A residential address must not launch a business card parser'))
    state = action(client, HAMIK, 'message', state, message='https://yandex.com/maps/house/example/123456')
    assert process_next(conn)['state'] == 'link_only'
    state = client.get(SETUP + HAMIK).get_json()['setup']
    assert state['sources'][0]['status'] == 'link_only'
    state = action(client, HAMIK, 'message', state, message='Вид деятельности: Посуточная аренда квартиры')
    monkeypatch.setattr(setup, '_wordstat', lambda *_args: [])
    state = action(client, HAMIK, 'prepare', state)
    assert state['services'] == []
    assert state['category_keywords'] == [
        {'text': 'Посуточная аренда квартиры', 'source': 'Вид деятельности', 'views': None, 'dated': ''},
        {'text': 'Посуточная аренда квартиры Ереван', 'source': 'Тема с городом', 'views': None, 'dated': ''},
    ]
    state = action(client, HAMIK, 'save', state)
    assert state['saved']
    assert client.get(SETUP + HAMIK).get_json()['setup']['saved']
    cursor.execute('SELECT count(*) AS total FROM businessmaplinks WHERE business_id=%s', (HAMIK,))
    assert cursor.fetchone()['total'] == 0
    assert client.get(SETUP + HAMIK, headers={'X-Pilot-Actor': 'other'}).status_code == 403
    assert client.get(SETUP + HAMIK, headers={'X-Pilot-Session': 'demo'}).status_code == 401


def test_jinlian_preserves_sources_original_and_owner_scope(pilot, monkeypatch):
    client, conn = pilot
    state = action(client, JINLIAN, 'start')
    assert state['sources'][0]['status'] == 'queued'
    assert process_next(conn)['state'] == 'ready'
    state = client.get(SETUP + JINLIAN).get_json()['setup']
    assert state['sources'][0]['service_count'] == 1
    state = action(client, JINLIAN, 'message', state, message='Конкурент: https://yandex.com/maps/org/fixture/789012')
    monkeypatch.setattr(initial_setup_sources.map_card_initial_audit, 'initial_native_readers', lambda **options: {'yandex': lambda url: {
        'title': 'Fixture competitor', 'rating': 4.4, 'reviews_count': 12, 'products': [{'name': 'Soy scoop'}],
    }})
    assert process_next(conn)['state'] == 'ready'
    state = client.get(SETUP + JINLIAN).get_json()['setup']
    assert state['comparisons'][0]['ours']['rating'].startswith('4.6')
    assert state['comparisons'][0]['their_services'] == ['Soy scoop']
    monkeypatch.setattr(setup, '_wordstat', lambda cursor, business, service, city, search: (
        [{'text': 'Vegan ice cream Bangkok', 'views': 140, 'source': 'Wordstat', 'dated': '2026-11-01'}]
        if service['name'] == 'Vegan ice cream' else []
    ))
    state = action(client, JINLIAN, 'prepare', state)
    original = next(item for item in state['services'] if item['original'] == 'Vegan ice cream')
    assert original['proposed'] == 'Vegan ice cream'
    assert 'reason' not in original  # A city-only suffix is not a service improvement.
    assert original['service_id'] == 's'
    assert original['has_original'] is True
    assert original['keywords'][0]['views'] == 140
    assert len(state['services']) == 2
    assert client.post(SETUP + JINLIAN, headers={'X-Pilot-Actor': 'other'}, json={'action': 'service', 'key': original['key']}).status_code == 403
    assert client.post(SETUP + JINLIAN, json={'action': 'service', 'revision': state['revision'] - 1, 'key': original['key']}).status_code == 409
    state = action(client, JINLIAN, 'service', state, key=original['key'])
    assert not state['saved']
    state = action(client, JINLIAN, 'save', state)
    assert state['saved']
    cursor = conn.cursor()
    cursor.execute('SELECT count(*) AS total FROM businessmaplinks WHERE business_id=%s', (JINLIAN,))
    assert cursor.fetchone()['total'] == 1
    conn.commit()
    assert client.post(SETUP + JINLIAN + '/owner', json={'email': 'pilot-other@example.com', 'revision': state['revision']},
                       headers={'X-Pilot-Actor': 'staff'}).status_code == 409
    assert client.post(SETUP + JINLIAN + '/owner', json={'email': 'pilot-owner@example.com', 'revision': state['revision']},
                       headers={'X-Pilot-Actor': 'staff'}).get_json()['existing_account']
    state = client.get(SETUP + JINLIAN).get_json()['setup']
    site = 'https://example.com/'
    state = action(client, JINLIAN, 'message', state, message=site)
    monkeypatch.setattr(setup, 'read_website', lambda url: {
        'status': 'ready', 'facts': [initial_setup_sources.dated('Vegan ice cream wholesale in Bangkok', url)],
        'website_audit': {'status': 'ready', 'engine': 'SEOmator', 'pages': [{'url': url, 'findings': []}]},
    })
    assert process_next(conn)['state'] == 'ready'
    state = client.get(SETUP + JINLIAN).get_json()['setup']
    assert next(source for source in state['sources'] if source['kind'] == 'website')['website_audit']['engine'] == 'SEOmator'
    fact = state['facts'][0]
    state = action(client, JINLIAN, 'fact', state, key=fact['key'])
    from services import business_knowledge
    context = business_knowledge.context(cursor, JINLIAN, 'owner')
    assert 'Vegan ice cream wholesale in Bangkok' in context['text']
    assert context['sources'][0]['source'] == site
    cursor.execute('SELECT name,optimized_name,description FROM userservices WHERE id=%s', ('s',))
    assert dict(cursor.fetchone()) == {
        'name': 'Vegan ice cream', 'optimized_name': 'Vegan ice cream', 'description': 'Wholesale orders',
    }


def test_owner_can_defer_or_resolve_duration_only_in_current_draft(pilot):
    from services import service_price_quality
    client, conn = pilot
    cursor = conn.cursor()
    row = setup.init(cursor, JINLIAN, 'registration')
    item = dict(key='m', original='Общий массаж 90 минут', description='2 ч Общий массаж. Продолжительность — 90 минут.',
                keywords=[], source_business_id=JINLIAN, accepted=False, service_id=None)
    row['data'].update(services=[item], started=True, seo_prepared=True, seo_dirty=False, saved=False)
    setup.persist(cursor, row)
    conn.commit()
    cursor.execute('SELECT count(*) n FROM userservices WHERE business_id=%s', (JINLIAN,))
    count = cursor.fetchone()['n']
    source = service_price_quality.duration_options(item)['source']
    payload = dict(action='service_duration', revision=row['revision'], key='m', source=source, choice=90)
    url = SETUP + JINLIAN
    assert client.post(url, json=payload, headers={'X-Pilot-Actor': 'other'}).status_code == 403
    assert client.post(url, json=dict(payload, source='different')).status_code == 409
    assert client.post(url, json=dict(payload, choice=45)).status_code == 400
    assert client.post(url, json=dict(payload, choice='90')).status_code == 400
    for choice in ['later', 90, 120, 'later']:
        response = client.post(url, json=dict(payload, choice=choice))
        assert response.status_code == 200, response.get_json()
        assert client.post(url, json=payload).status_code == 409
        state = response.get_json()['setup']
        payload['revision'] = state['revision']
        result, = state['services']
        assert 'duration_answer' not in result
        assert result['description'] == item['description']
        if choice == 'later':
            assert not result.get('reason')
            assert result['proposed_description'] == item['description']
        else:
            assert result['proposed'] == f'Общий массаж {choice} минут'
            assert result['proposed_description'] == f'Общий массаж длится {choice} минут.'
        stored = setup.load(cursor, JINLIAN)['data']['services']
        assert service_price_quality.analyze(stored)['durations'][0]['choice'] == choice
    cursor.execute('SELECT count(*) n FROM userservices WHERE business_id=%s', (JINLIAN,))
    assert cursor.fetchone()['n'] == count


def test_prepare_searches_wordstat_for_each_service_and_saves_after_review(pilot, monkeypatch):
    from wordstat_client import WordstatClient
    from wordstat_config import config

    client, conn = pilot
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE userservices SET keywords='["ручная фраза"]' WHERE id='s';
        INSERT INTO wordstatkeywordscustom (id,business_id,keyword,views,category)
          VALUES ('current','pilot-jinlian','vegan ice cream Bangkok',140,'other'),
                 ('foreign','pilot-hamik','vegan ice cream',999,'other');
        INSERT INTO wordstatkeywordsexcluded VALUES ('exclude','pilot-jinlian','пошив мерча срочно');
        INSERT INTO seonegativekeywords(id,business_id,phrase,scope,category,is_active)
          VALUES ('minus','pilot-jinlian','бесплатно','global','',true);
    """)
    conn.commit()
    calls = []

    def get_queries(self, seeds, region):
        calls.append(seeds)
        assert seeds == ['пошив брендированного мерча']
        return [{'topRequests': [
            {'phrase': 'мерч на заказ', 'count': '518'},
            {'phrase': 'пошив мерча', 'count': '181'},
            {'phrase': 'пошив одежды', 'count': '9000'},
            {'phrase': 'пошив мерча срочно', 'count': '1000'},
            {'phrase': 'пошив мерча бесплатно', 'count': '1000'},
            {'phrase': 'пошив брендированного мерча', 'count': '0'},
        ]}]

    monkeypatch.setattr(config, 'is_configured', lambda: True)
    monkeypatch.setattr(WordstatClient, 'get_popular_queries', get_queries)
    state = action(client, JINLIAN, 'start')
    assert process_next(conn)['state'] == 'ready'
    state = client.get(SETUP + JINLIAN).get_json()['setup']
    state = action(client, JINLIAN, 'remove', state, key=state['sources'][0]['key'])
    state = action(client, JINLIAN, 'message', state, message='Услуга: Пошив брендированного мерча')
    state = action(client, JINLIAN, 'prepare', state)
    original = next(item for item in state['services'] if item['original'] == 'Vegan ice cream')
    new_service = next(item for item in state['services'] if item['original'] == 'Пошив брендированного мерча')
    assert calls == [['пошив брендированного мерча']]
    assert [(item['text'], item['views']) for item in original['keywords']] == [('vegan ice cream Bangkok', 140)]
    assert [(item['text'], item['views']) for item in new_service['keywords']] == [('мерч на заказ', 518), ('пошив мерча', 181)]
    cursor.execute('SELECT name,keywords FROM userservices WHERE business_id=%s', (JINLIAN,))
    assert cursor.fetchall() == [{'name': 'Vegan ice cream', 'keywords': '["ручная фраза"]'}]
    conn.commit()

    state = action(client, JINLIAN, 'service', state, key=new_service['key'])
    state = action(client, JINLIAN, 'service', state, key=original['key'])
    action(client, JINLIAN, 'service', state, key=original['key'])
    cursor.execute('SELECT name,keywords FROM userservices WHERE business_id=%s', (JINLIAN,))
    assert {row['name']: json.loads(row['keywords']) for row in cursor.fetchall()} == {
        'Vegan ice cream': ['ручная фраза', 'vegan ice cream Bangkok'],
        'Пошив брендированного мерча': ['мерч на заказ', 'пошив мерча'],
    }


def test_prepare_finds_low_frequency_stored_queries_outside_the_global_top(pilot, monkeypatch):
    client, conn = pilot
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO wordstatkeywords(id,keyword,views,category)
        SELECT 'generic-' || n, 'популярный запрос ' || n, 10000, 'other'
        FROM generate_series(1,5001) n;
        INSERT INTO wordstatkeywords(id,keyword,views,category)
        VALUES ('relevant','пошив мерча',41,'other');
    """)
    conn.commit()
    monkeypatch.setattr(setup._SetupWordstatSearch, 'lookup', lambda *_: pytest.fail('Stored evidence should suffice'))

    state = action(client, HAMIK, 'start')
    state = action(client, HAMIK, 'message', state, message='Услуга: Пошив брендированного мерча')
    state = action(client, HAMIK, 'prepare', state)
    assert [(item['text'], item['views']) for item in state['services'][0]['keywords']] == [('пошив мерча', 41)]


def test_prepare_keeps_unmeasured_topics_when_wordstat_is_unavailable(pilot, monkeypatch):
    from wordstat_client import WordstatClient, WordstatTemporaryUnavailable
    from wordstat_config import config

    client, conn = pilot
    calls = []

    def unavailable(self, seeds, region):
        calls.append(seeds)
        raise WordstatTemporaryUnavailable('quota')

    monkeypatch.setattr(config, 'is_configured', lambda: True)
    monkeypatch.setattr(WordstatClient, 'get_popular_queries', unavailable)
    state = action(client, HAMIK, 'start')
    state = action(client, HAMIK, 'message', state, message='Услуга: Пошив мерча')
    state = action(client, HAMIK, 'message', state, message='Услуга: Ремонт обуви')
    state = action(client, HAMIK, 'prepare', state)
    assert calls == [['пошив мерча']]
    assert state['seo_prepared']
    assert len(state['services']) == 2
    assert all(item['views'] is None for service in state['services'] for item in service['keywords'])
    action(client, HAMIK, 'service', state, key=state['services'][0]['key'])
    cursor = conn.cursor()
    cursor.execute("SELECT keywords FROM userservices WHERE business_id=%s AND is_active", (HAMIK,))
    assert [json.loads(item['keywords']) for item in cursor.fetchall()] == [[]]


def test_seo_reviews_large_existing_catalog_without_changing_services(pilot, monkeypatch):
    client, conn = pilot
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO userservices (id,user_id,business_id,name,description,optimized_name,is_active)
        SELECT 'service-' || n,'owner',%s,'Service ' || n,'Original ' || n,'Existing SEO ' || n,true
        FROM generate_series(1,86) n
    """, (HAMIK,))
    conn.commit()
    state = action(client, HAMIK, 'start')
    monkeypatch.setattr(setup, '_wordstat', lambda *_args: [])
    state = action(client, HAMIK, 'prepare', state)
    assert len(state['services']) == 86
    assert all(item['proposed'].startswith('Existing SEO ') for item in state['services'])
    assert all(not item['accepted'] for item in state['services'])
    cursor.execute("SELECT count(*) AS total FROM userservices WHERE business_id=%s AND optimized_name LIKE 'Existing SEO %%'", (HAMIK,))
    assert cursor.fetchone()['total'] == 86


def test_message_accepts_public_sources_alongside_telegram_invitation(pilot):
    client, conn = pilot
    with conn.cursor() as cursor:
        assert setup.begin_new_cabinet(cursor, HAMIK, 'staff')
    conn.commit()
    state = client.get(SETUP + HAMIK).get_json()['setup']
    result = action(client, HAMIK, 'message', state, message=(
        'https://t.me/joinchat/private_invite\nhttps://t.me/fixture_channel'
    ))
    assert [source['url'] for source in result['sources']] == ['https://t.me/fixture_channel']
    assert 'Пришлите публичную ссылку' in result['activity'][-1]['reply']
    with conn.cursor() as cursor:
        cursor.execute("SELECT count(*) AS n FROM operator_async_jobs WHERE kind='initial_setup_source'")
        assert cursor.fetchone()['n'] == 1


def test_source_validation_and_website_social_discovery(monkeypatch):
    from services import contact_intelligence_service
    from services import website_seo_audit

    with pytest.raises(ValueError):
        initial_setup_sources.source_url('http://127.0.0.1/private')
    with pytest.raises(ValueError):
        initial_setup_sources.source_url('https://t.me/+private')

    def read(url, observe_page, *, page_hints=()):
        observe_page('https://another.example.com/', '<title>Another company</title>')
        observe_page(url, '''
            <meta name="description" content="Family-run vegan kitchen">
            <script type="application/ld+json">{"@type":"Product","name":"Mango scoop"}</script>
            <a href="https://t.me/fixture_channel">Official Telegram</a>
            <a href="https://www.instagram.com/fixture/">Official Instagram</a>
        ''')
        observe_page('https://example.com/contact', '<title>Contact the platform</title>')
        return [], {}, {}

    def audit(pages):
        return {'status': 'ready', 'pages': [{'url': page['url'], 'findings': []} for page in pages]}

    monkeypatch.setattr(contact_intelligence_service, 'collect_public_website_intelligence', read)
    monkeypatch.setattr(website_seo_audit, 'audit_pages', audit)
    result = initial_setup_sources.read_website('https://example.com/')
    assert {link['provider'] for link in result['links']} == {'telegram', 'instagram'}
    assert result['catalog'][0]['name'] == 'Mango scoop'
    assert result['facts'][0]['url'] == 'https://example.com/'
    assert [page['url'] for page in result['website_audit']['pages']] == [
        'https://example.com/', 'https://example.com/contact',
    ]
    listing = initial_setup_sources.read_website('https://example.com/business/123')
    assert [page['url'] for page in listing['website_audit']['pages']] == ['https://example.com/business/123']


def test_website_audit_refresh_is_separate_from_saved_catalog_and_uses_same_permissions(pilot, monkeypatch):
    client, conn = pilot
    site = 'https://example.com/'
    refreshed = {'status': 'ready', 'engine': 'SEOmator', 'pages': [{'url': site, 'findings': []}]}
    cursor = conn.cursor()
    cursor.execute('UPDATE businesses SET website=%s WHERE id=%s', (site, HAMIK))
    conn.commit()
    state = action(client, HAMIK, 'start')
    # Worker output from an earlier release before site auditing was available.
    monkeypatch.setattr(setup, 'read_website', lambda url: {'status': 'ready', 'facts': [
        initial_setup_sources.dated('A verified business fact', url),
    ]})
    assert process_next(conn)['state'] == 'ready'
    state = client.get(SETUP + HAMIK).get_json()['setup']
    key = state['sources'][0]['key']
    assert 'website_audit' not in state['sources'][0]
    state = action(client, HAMIK, 'prepare', state)
    state = action(client, HAMIK, 'save', state)
    assert state['saved'] and not state['seo_dirty']
    facts = state['facts']
    refused = client.post(SETUP + HAMIK, json={'action': 'website_audit', 'key': key, 'revision': state['revision']},
                          headers={'X-Pilot-Actor': 'other'})
    assert refused.status_code == 403
    state = action(client, HAMIK, 'website_audit', state, key=key)
    assert state['sources'][0]['status'] == 'ready'
    assert state['sources'][0]['website_audit'] == {'status': 'queued'}
    state = action(client, HAMIK, 'website_audit', state, key=key)
    cursor.execute("SELECT count(*) AS total FROM operator_async_jobs WHERE status='queued' AND payload_json->>'audit_only'='true'")
    assert cursor.fetchone()['total'] == 1
    conn.commit()
    monkeypatch.setattr(setup, 'read_website', lambda url: {'status': 'ready', 'website_audit': refreshed})
    assert process_next(conn)['state'] == 'ready'
    state = client.get(SETUP + HAMIK).get_json()['setup']
    assert state['sources'][0]['website_audit'] == refreshed
    assert 'website_audit_job' not in state['sources'][0]
    assert state['facts'] == facts
    assert state['saved'] and not state['seo_dirty']
    state = action(client, HAMIK, 'website_audit', state, key=key)
    monkeypatch.setattr(setup, 'read_website', lambda url: {'status': 'unavailable', 'note': 'Сайт недоступен.'})
    assert process_next(conn)['state'] == 'unavailable'
    state = client.get(SETUP + HAMIK).get_json()['setup']
    assert state['sources'][0]['website_audit']['status'] == 'unavailable'
    assert state['sources'][0]['status'] == 'ready'
    assert state['facts'] == facts and state['saved'] and not state['seo_dirty']


def test_staff_lead_draft_is_idempotent_and_handoff_requires_review(pilot, monkeypatch):
    client, conn = pilot
    from services import company_registry_service

    cursor = conn.cursor()
    cursor.execute("""INSERT INTO prospectingleads(id,name,address,city,country_code,category,phone,email)
        VALUES ('new-lead','Sample apartment','Street 8','Yerevan','AM','Apartment rental','+37491123456','business@example.com')""")
    conn.commit()
    identity = {'company_id': '918956c9-9f4f-4bfd-84eb-200ac553ed4d', 'company_location_id': '50bc7bd0-3585-4c05-94fb-57c96d970816'}
    cursor.execute("INSERT INTO companies(id,canonical_name) VALUES (%s,'Sample apartment')", (identity['company_id'],))
    cursor.execute("INSERT INTO company_locations(id,company_id,city) VALUES (%s,%s,'Yerevan')",
                   (identity['company_location_id'],identity['company_id']))
    conn.commit()
    monkeypatch.setattr(company_registry_service, 'ensure_company_for_lead', lambda *_args, **_kwargs: identity)
    staff = {'X-Pilot-Actor': 'staff'}
    response = client.post(SETUP + 'lead/new-lead', json={}, headers=staff)
    assert response.status_code == 201, response.get_json()
    business = response.get_json()['business_id']
    assert client.post(SETUP + 'lead/new-lead', json={}, headers=staff).get_json()['business_id'] == business
    assert client.get(SETUP + business).status_code == 403
    state = client.get(SETUP + business, headers=staff).get_json()['setup']
    assert state['provisional']
    assert state['profile']['contact_email'] == ''
    assert any(choice['text'] == 'business@example.com' for choice in state['profile_choices'])
    owner_url = SETUP + business + '/owner'
    assert client.post(owner_url, json={'email': 'pilot-owner@example.com', 'revision': state['revision']}, headers=staff).status_code == 409
    state = client.post(SETUP + business, json={'action': 'start'}, headers=staff).get_json()['setup']
    monkeypatch.setattr(setup, '_wordstat', lambda *_args: [])
    for name in ('prepare', 'save'):
        change = client.post(SETUP + business, json={'action': name, 'revision': state['revision']}, headers=staff)
        assert change.status_code == 200, change.get_json()
        state = change.get_json()['setup']
    owner = client.post(owner_url, json={'email': 'pilot-owner@example.com', 'revision': state['revision']}, headers=staff)
    assert owner.status_code == 200, owner.get_json()
    assert owner.get_json()['existing_account']
    assert client.get(SETUP + business).get_json()['setup']['provisional'] is False
    cursor.execute('SELECT relation_role FROM business_company_links WHERE business_id=%s', (business,))
    assert cursor.fetchone()['relation_role'] == 'owner'


def test_saved_setup_offers_public_links_to_the_configured_bots(monkeypatch):
    monkeypatch.delenv('TELEGRAM_BOT_USERNAME', raising=False)
    monkeypatch.setenv('MAX_ENABLED', 'true')
    monkeypatch.setenv('MAX_BOT_USERNAME', ' @company_max_bot ')
    monkeypatch.setattr(setup, 'status', lambda *args: {'saved': True})
    result = initial_business_setup_api.setup_for_viewer(None, {'data': {}}, {'owner_id': 'owner'}, True, 'owner')
    assert result['owner_bot_links'] == {
        'telegram': 'https://t.me/LocalOspro_bot',
        'max': 'https://max.ru/company_max_bot',
    }

    monkeypatch.setattr(setup, 'status', lambda *args: {'saved': False})
    draft = initial_business_setup_api.setup_for_viewer(None, {'data': {}}, {'owner_id': 'owner'}, True, 'owner')
    assert 'owner_bot_links' not in draft


@pytest.mark.parametrize('enabled, username', [('false', 'company_bot'), ('true', 'outside.example/path')])
def test_setup_omits_max_link_when_disabled_or_misconfigured(monkeypatch, enabled, username):
    monkeypatch.setenv('MAX_ENABLED', enabled)
    monkeypatch.setenv('MAX_BOT_USERNAME', username)
    monkeypatch.setenv('TELEGRAM_BOT_USERNAME', '@telegram_example_bot')
    assert initial_business_setup_api.owner_bot_links() == {'telegram': 'https://t.me/telegram_example_bot'}


def test_network_setup_enable_preserves_standalone_cabinet_and_requires_confirmation(pilot):
    client, conn = pilot
    with conn.cursor() as cursor:
        cursor.execute("""
            ALTER TABLE networks ADD COLUMN name text, ADD COLUMN entity_group text,
                ADD COLUMN description text, ADD COLUMN created_at timestamptz, ADD COLUMN updated_at timestamptz;
            ALTER TABLE businesses ADD COLUMN description text;
            INSERT INTO businesses(id,owner_id,name,description,entity_group)
                VALUES ('biscuit','owner','Бисквит','Оставить описание','client');
        """)
    conn.commit()
    headers = {'X-Pilot-Actor': 'staff'}
    endpoint = SETUP + 'biscuit'
    assert client.get(endpoint, headers=headers).get_json()['can_enable_network'] is True
    assert client.post(endpoint, json={'action': 'enable_network'}, headers=headers).status_code == 400
    assert client.post(endpoint, json={'action': 'enable_network', 'confirmed': True}).status_code == 403
    assert client.post(SETUP + HAMIK, json={'action': 'enable_network', 'confirmed': True}, headers=headers).status_code == 400
    for _ in range(2):
        result = client.post(endpoint, json={'action': 'enable_network', 'confirmed': True}, headers=headers)
        assert result.status_code == 200, result.get_json()
        assert result.get_json()['network_business_id'] == 'biscuit'
    with conn.cursor() as cursor:
        cursor.execute("SELECT name,owner_id,description,network_id FROM businesses WHERE id='biscuit'")
        assert dict(cursor.fetchone()) == {'name':'Бисквит','owner_id':'owner','description':'Оставить описание','network_id':'biscuit'}
        cursor.execute("SELECT COUNT(*) AS n FROM networks")
        assert cursor.fetchone()['n'] == 1
        cursor.execute("SELECT COUNT(*) AS n FROM operator_async_jobs")
        assert cursor.fetchone()['n'] == 0


@pytest.mark.parametrize('scenario', ['complete', 'partial', 'stale', 'outside'])
def test_registration_collects_exact_branch_details_after_overview(pilot, monkeypatch, scenario):
    from services import initial_setup_reviews, registration_details, registration_map_onboarding

    _, conn = pilot
    cursor = conn.cursor()
    monkeypatch.setenv('LOCALOS_MAP_WORK_PILOT', '1')
    monkeypatch.setenv('LOCALOS_MAP_WORK_PILOT_BUSINESS_ID', JINLIAN if scenario == 'outside' else HAMIK)
    cursor.execute("""
        ALTER TABLE users ADD COLUMN is_verified boolean DEFAULT true;
        ALTER TABLE cards ADD COLUMN overview text, ADD COLUMN address text, ADD COLUMN version int, ADD COLUMN categories text;
        INSERT INTO companies(canonical_name) VALUES ('Оливер');
        INSERT INTO company_locations(company_id,display_name,city,address)
            SELECT id,canonical_name,'Санкт-Петербург','ул. Савушкина, 127' FROM companies;
        INSERT INTO company_external_profiles(company_location_id,provider,external_id)
            SELECT id,'yandex','12345678' FROM company_locations;
        ALTER TABLE parsequeue ADD COLUMN business_id text, ADD COLUMN user_id text, ADD COLUMN url text,
            ADD COLUMN status text, ADD COLUMN source text, ADD COLUMN task_type text,
            ADD COLUMN created_at timestamptz DEFAULT now(), ADD COLUMN updated_at timestamptz DEFAULT now(),
            ADD COLUMN error_message text, ADD COLUMN warnings text, ADD COLUMN retry_after timestamptz;
        CREATE TABLE externalbusinessreviews(id text PRIMARY KEY, business_id text, source text, external_review_id text,
            rating int, author_name text, author_profile_url text, text text, response_text text, response_at timestamptz,
            published_at timestamptz, raw_payload jsonb, is_current boolean, last_seen_at timestamptz,
            created_at timestamptz, updated_at timestamptz);
        INSERT INTO businessmaplinks(id,business_id,user_id,url,map_type)
            VALUES ('link','pilot-hamik','owner','https://yandex.ru/maps/org/12345678/','yandex');
    """)
    setup.mark_branch_workspace(cursor, HAMIK)
    cursor.execute("""INSERT INTO parsequeue(id,business_id,user_id,url,status,source,task_type,company_location_id,external_profile_id)
        SELECT 'reg',business_id,user_id,url,'processing',%s,'parse_card',p.company_location_id,p.id
        FROM businessmaplinks m CROSS JOIN company_external_profiles p WHERE m.id='link' RETURNING *""", (registration_map_onboarding.REGISTRATION_YANDEX_SOURCE,))
    check = cursor.fetchone()
    overview = {'title': 'Оливер', 'address': 'ул. Савушкина, 127', 'rating': '4.7',
                'reviews_count': 2, 'categories': ['Салон красоты']}
    assert registration_map_onboarding.save_registration_snapshot(cursor, check, overview)

    def report():
        return registration_map_onboarding.status(cursor, HAMIK, 'owner')['result']

    if scenario == 'outside':
        assert report() == {'reviews': 2}
        assert not claim_next_operator_async_job(cursor)
        return
    assert report() == {'reviews': 2, 'details_status': 'running', 'review_texts': 0}
    row = setup.load(cursor, HAMIK)
    key = next(iter(row['data']['sources']))
    assert not registration_details.schedule(cursor, row, 'owner', key)
    cursor.execute("SELECT count(*) n FROM operator_async_jobs")
    assert cursor.fetchone()['n'] == 1
    calls = []

    def capture(url, mode):
        assert url == check['url']
        calls.append(mode)
        if scenario == 'stale':
            cursor.execute("UPDATE businessmaplinks SET url='https://yandex.ru/maps/org/999999/' WHERE id='link'")
            conn.commit()
        if mode == 'registration_catalog':
            return {'org_id': '12345678', 'products': [{'items': [{'name': f'Стрижка {i}'} for i in range(63)]}]}
        first = {'reviewId': 'one', 'text': 'Первый отзыв'}
        reviews = [first, first, {'reviewId': 'blank', 'text': '  '}]
        if scenario != 'partial' or len(calls) > 2:
            reviews.append({'reviewId': 'two', 'text': 'Второй отзыв'})
        return {'reviews': reviews}

    monkeypatch.setattr(registration_details, '_read', capture)

    def process():
        cursor.execute("UPDATE operator_async_jobs SET next_attempt_at=now() WHERE status='queued'")
        job = claim_next_operator_async_job(cursor)
        assert job and job['kind'] == initial_setup_reviews.KIND
        conn.commit()
        return initial_setup_reviews.process(job)

    first = process()
    if scenario == 'stale':
        assert first == {'state': 'obsolete'}
        cursor.execute('SELECT count(*) n FROM externalbusinessreviews')
        assert cursor.fetchone()['n'] == 0
        return
    assert report()['review_texts'] == (1 if scenario == 'partial' else 2)
    process()
    assert report()['services'] == 63
    if scenario == 'partial':
        assert report()['details_status'] == 'running'
        process()
    assert report() == {'reviews': 2, 'review_texts': 2, 'details_status': 'ready', 'services': 63}
    assert calls[:2] == ['registration_reviews', 'registration_catalog']
    assert not claim_next_operator_async_job(cursor)
    cursor.execute('SELECT count(*) n FROM externalbusinessreviews WHERE business_id=%s', (HAMIK,))
    assert cursor.fetchone()['n'] == 2
    proposals = setup.load(cursor, HAMIK)['data']['services']
    assert len(proposals) == 63
    assert all(item['proposed_description'] == item['description'] for item in proposals)
    assert not any(item.get('reason') for item in proposals)
    cursor.execute("SELECT 1 FROM userservices WHERE business_id=%s AND is_active", (HAMIK,))
    assert not cursor.fetchone()


def test_automatic_seo_prefers_an_exact_query_for_detail_already_in_description(pilot, monkeypatch):
    _, conn = pilot
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO userservices(id,user_id,business_id,name,description,is_active)
        VALUES ('repair','owner',%s,'Замена масла','Замена масла в двигателе. Фильтр оплачивается отдельно.',true);
        INSERT INTO wordstatkeywords(id,keyword,views,category)
        VALUES ('exact','замена масла в двигателе',12,'other'), ('noise','масла ли',40000,'other'),
               ('wrong','замена масла в коробке',999,'other');
        INSERT INTO wordstatkeywords(id,keyword,views,category)
        SELECT 'general-' || n, 'замена масла ' || n, 2000, 'other' FROM generate_series(1,160) n
    """, (HAMIK,))
    monkeypatch.setattr(setup._SetupWordstatSearch, 'lookup', lambda *_args: pytest.fail('No external calls'))
    row = dict(business_id=HAMIK, data={})
    setup.prepare_seo(cursor, row, dict(name='Автосервис', city='Омск'), live_wordstat=False)
    edit, = row['data']['services']
    assert edit['proposed'] == 'Замена масла в двигателе'
    assert edit['proposed_description'] == 'Фильтр оплачивается отдельно.'
    assert edit['search_query']['views'] == 12
    assert [term['text'] for term in edit['keywords']] == ['замена масла в двигателе']
    cursor.execute("SELECT optimized_name FROM userservices WHERE id='repair'")
    assert not cursor.fetchone()['optimized_name']


def test_saving_setup_preserves_a_saved_edit_omitted_from_seo_suggestions(pilot, monkeypatch):
    _, conn = pilot
    cursor = conn.cursor()
    cursor.execute("""UPDATE userservices SET description='Цена от 100 ₽.',optimized_description='Цена от 200 ₽.'
        WHERE id='s' AND business_id=%s""", (JINLIAN,))
    monkeypatch.setattr(setup, '_wordstat', lambda *_args: [])
    row = dict(business_id=JINLIAN, data={})
    setup.prepare_seo(cursor, row, dict(name='Компания'), live_wordstat=False)
    item = next(item for item in row['data']['services'] if item['service_id'] == 's')
    assert not item.get('reason')
    setup._apply_service(cursor, row, 'owner', {}, dict(key=item['key']))
    cursor.execute("SELECT description,optimized_description FROM userservices WHERE id='s'")
    assert cursor.fetchone() == dict(description='Цена от 100 ₽.', optimized_description='Цена от 200 ₽.')


@pytest.mark.parametrize('stale', [False, True])
def test_service_editor_rechecks_branch_and_revision_before_saving(pilot, monkeypatch, stale):
    from services import setup_service_editor, setup_service_job

    _, conn = pilot
    cursor = conn.cursor()
    cursor.execute("""
        ALTER TABLE users ADD COLUMN is_verified boolean DEFAULT true;
        ALTER TABLE userservices ADD COLUMN external_id text;
        ALTER TABLE cards RENAME COLUMN company_location_id TO registry_location;
        ALTER TABLE cards ADD COLUMN company_location_id text, ADD COLUMN address text, ADD COLUMN overview jsonb;
        CREATE TABLE journey_actions (id text,business_id text,entity_type text,action_type text,status text,
                                      completed_at timestamptz,payload_json jsonb);
        CREATE TABLE externalbusinessreviews (id text,business_id text,company_location_id text,source text,
                                             is_current bool,text text,published_at timestamptz);
        INSERT INTO cards (id,business_id,url,title,address,is_latest,company_location_id,overview) VALUES
            ('selected','pilot-hamik','https://yandex.ru/maps/org/123456/','Хамик','Ереван',true,'loc',
             '{"registration_check_id":"check"}');
        INSERT INTO externalbusinessreviews VALUES
            ('1','pilot-hamik','loc','yandex',true,'Ремонт двигателя. Цены.',now()),
            ('2','pilot-hamik','other','yandex',true,'Ремонт двигателя. Сроки.',now()),
            ('3','pilot-jinlian','loc','yandex',true,'Ремонт двигателя. Сроки.',now());
    """)
    cursor.execute('SELECT * FROM userservices WHERE business_id=%s ORDER BY id', (HAMIK,))
    original_services = cursor.fetchall()
    row = setup.init(cursor, HAMIK, 'registration')
    row['data'].update(registration_check_id='check', seo_prepared=True, seo_dirty=False, service_ai=dict(state='pending'),
                       services=[dict(key='one', original='Ремонт двигателя', keywords=[],
                                      description='Ремонт двигателя. Согласуем смету перед началом работ.')])
    setup.persist(cursor, row)
    conn.commit()
    monkeypatch.setattr(setup_service_job, '_next_scan', 0)
    setup_service_job.enqueue_due(cursor)
    job = claim_next_operator_async_job(cursor)
    assert job['kind'] == setup_service_job.KIND
    conn.commit()

    def generate(prompt, *args):
        if stale:
            updated = setup.load(cursor, HAMIK, lock=True)
            updated['data']['services'][0]['description'] = 'Правка владельца'
            setup.persist(cursor, updated)
            conn.commit()
        return '{"edits":[{"id":"S01","action":"keep"}]}'

    monkeypatch.setattr(setup_service_editor, '_generate', generate)
    monkeypatch.setattr(setup_service_editor, 'regional_queries', lambda *_, **options: {})
    result = setup_service_job.run(conn, job)
    saved = setup.load(cursor, HAMIK)['data']
    if stale:
        assert result['state'] == 'obsolete'
        assert saved['services'][0]['description'] == 'Правка владельца'
        cursor.execute("UPDATE operator_async_jobs SET status='cancelled' WHERE id=%s", (job['id'],))
    else:
        assert result['state'] == 'ready' and result['reviews'] == result['assessed'] == 1
        assert saved['services'][0]['ai_edit'] == 'selected'
        cursor.execute("UPDATE operator_async_jobs SET status='completed' WHERE id=%s", (job['id'],))
    monkeypatch.setattr(setup_service_job, '_next_scan', 0)
    setup_service_job.enqueue_due(cursor)
    assert not claim_next_operator_async_job(cursor)
    assert setup.load(cursor, HAMIK)['data']['service_ai']['state'] == ('fallback' if stale else 'ready')
    cursor.execute('SELECT * FROM userservices WHERE business_id=%s ORDER BY id', (HAMIK,))
    assert cursor.fetchall() == original_services


def test_all_services_across_leases_retry_only_missing_and_never_publish(pilot, monkeypatch):
    from collections import Counter
    from services import setup_service_editor, setup_service_job

    _, conn = pilot
    cursor = conn.cursor()
    cursor.execute("""
        ALTER TABLE users ADD COLUMN is_verified boolean DEFAULT true;
        ALTER TABLE userservices ADD COLUMN external_id text;
        ALTER TABLE cards ADD COLUMN address text, ADD COLUMN overview jsonb;
        CREATE TABLE journey_actions (id text,business_id text,entity_type text,action_type text,status text,
                                      completed_at timestamptz,payload_json jsonb);
        INSERT INTO userservices (id,business_id,user_id,name,description,is_active)
        SELECT 'id'||i, 'pilot-hamik','owner','Проверка услуги '||i, '', true
        FROM generate_series(1,137) i;
    """)
    row = setup.init(cursor, HAMIK, 'registration')
    monkeypatch.setattr(setup, '_wordstat', lambda *_: [])
    setup.prepare_seo(cursor, row, dict(city='Ереван', name='Хамик'), live_wordstat=False)
    total = len(row['data']['services'])
    assert total == 137
    setup.persist(cursor, row)
    conn.commit()
    names = Counter()
    batches = []

    def queries(city, items, **options):
        results = {}
        for item in items:
            name = item['original']
            names[name] += 1
            results[name] = [] if name != 'Проверка услуги 12' or names[name] > 1 else None
        return results

    def generate(prompt, *args):
        services = json.loads(prompt.splitlines()[-1])['services']
        batches.append(len(services))
        return json.dumps(dict(edits=[dict(id=key, action='keep' if key == 'S01' else 'skip') for key in services]))

    monkeypatch.setattr(setup_service_editor, '_generate', generate)
    monkeypatch.setattr(setup_service_editor, 'regional_queries', queries)
    monkeypatch.setattr(setup_service_job, '_next_scan', 0)
    setup_service_job.enqueue_due(cursor)
    conn.commit()
    for _ in range(16):
        cursor.execute("UPDATE operator_async_jobs SET next_attempt_at=NOW() WHERE status='queued'")
        job = claim_next_operator_async_job(cursor)
        assert job and job['attempt_count'] == 1
        conn.commit()
        result = setup_service_job.run(conn, job)
        if result['state'] != 'queued':
            break
        state = setup.load(cursor, HAMIK)
        assert state['revision'] == row['revision']
        assert len(state['data']['services']) == total
        assert state['data']['service_ai']['processed'] == sum(batches)
        cursor.execute('SELECT payload_json FROM operator_async_jobs WHERE id=%s', (job['id'],))
        saved = cursor.fetchone()['payload_json']['seo_work']['summary']['decisions']
        assert [d['position'] for d in saved] == list(range(1, sum(batches) + 1))
    assert result['state'] == 'ready'
    assert result['assessed'] == result['regional_checked'] == sum(batches) == total
    persisted = setup.load(cursor, HAMIK)['data']['service_ai']
    assert persisted['rejection_reasons'] == {'no_proposal': len(batches)}
    assert persisted['decisions'] == result['decisions']
    assert [d['position'] for d in result['decisions']] == list(range(1, total + 1))
    assert persisted['skipped'] + persisted['rejected'] == total
    assert len(names) == total and sum(names.values()) == total + 1
    assert names['Проверка услуги 12'] == 2
    cursor.execute("SELECT payload_json FROM operator_async_jobs WHERE id=%s", (job['id'],))
    assert 'seo_work' not in cursor.fetchone()['payload_json']
    assert setup.load(cursor, HAMIK)['revision'] == row['revision'] + 1


def test_price_decisions_are_scoped_versioned_and_do_not_apply_the_catalog(pilot):
    from services import service_price_quality
    client, conn = pilot
    cursor = conn.cursor()
    row = setup.init(cursor, JINLIAN, 'registration')
    items = [dict(key='one', original='Ламинирование волос', description='Уход', price_text='1 ₽',
                  source_business_id=JINLIAN, keywords=[], service_id=None, accepted=False)]
    row['data'].update(services=items, started=True, seo_prepared=True, seo_dirty=False, saved=False)
    setup.persist(cursor, row)
    conn.commit()
    before = setup.load(cursor, JINLIAN)['data']['services']
    source = service_price_quality.analyze(before, business=JINLIAN)['decisions'][0]['source']
    payload = dict(action='price_decision', revision=row['revision'], source=source, choice='price', amount='от 2500')
    url = SETUP + JINLIAN
    assert client.post(url, json=payload, headers={'X-Pilot-Actor': 'other'}).status_code == 403
    assert client.post(url, json=dict(payload, source='stale')).status_code == 409
    assert client.post(url, json=dict(payload, choice='merge')).status_code == 400
    assert client.post(url, json=dict(payload, amount='0')).status_code == 400
    for choice in ['price', 'later', 'confirm']:
        response = client.post(url, json=dict(payload, choice=choice))
        assert response.status_code == 200, response.get_json()
        assert client.post(url, json=payload).status_code == 409
        state = response.get_json()['setup']
        payload['revision'] = state['revision']
        assert 'price_review' not in state
        draft = setup.load(cursor, JINLIAN)['data']
        assert draft['services'] == before
        answer = draft['price_review'][source]
        assert answer['choice'] == choice
        assert answer.get('amount') == ('от 2500 ₽' if choice == 'price' else None)
