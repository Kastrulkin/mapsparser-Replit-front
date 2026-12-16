from contextlib import ExitStack
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from services import initial_setup_opportunities as opportunities
from services import initial_setup_sources


class PartnerSearchTest(TestCase):
    def setUp(self):
        patches = self.enterContext(ExitStack())
        self.patch = patches.enter_context

    def test_registry_then_native_then_own_apify_budget(self):
        cases = [
            (True, False, ['registry']),
            (False, True, ['registry', 'native', 'registry']),
            (False, False, ['registry', 'native', 'registry', 'reserve', 'apify', 'registry']),
        ]
        for has_registry, native_finds, expected in cases:
            with self.subTest(expected=expected), ExitStack() as patches:
                self.check_provider_order(patches.enter_context, has_registry, native_finds, expected)

    def check_provider_order(self, apply_patch, registry_has_candidates, native_finds_candidates, expected):
        calls = []
        observed = []
        database = SimpleNamespace(
            conn=SimpleNamespace(cursor=lambda: SimpleNamespace(execute=lambda *args: None, close=lambda: None),
                                 commit=lambda: None),
            rollback_and_close=lambda: None,
        )
        apply_patch(patch('database_manager.DatabaseManager', lambda: database))
        draft = {'data': {'opportunities': {'job_id': 'job'}, 'sources': {
            'map': {'status': 'ready', 'name': 'Клиника Тиромед'},
        }}}
        profile = {'id': 'clinic', 'name': 'Тиромед', 'city': 'Ижевск'}
        apply_patch(patch.object(opportunities.setup, 'load', lambda *args, **kwargs: draft))
        apply_patch(patch.object(opportunities.setup, 'read_business', lambda *args: profile))
        apply_patch(patch.object(opportunities.setup, 'persist', lambda *args: None))
        apply_patch(patch.object(opportunities.setup, 'runtime_allowed', lambda *args: True))
        apply_patch(patch.object(opportunities.setup, 'setup_map_read_budget_used', lambda *args: True))
        apply_patch(patch.object(opportunities, 'require_permission', lambda *args: None))
        apply_patch(patch.object(opportunities, 'load_actor', lambda *args: {}))
        apply_patch(patch.object(opportunities, 'map_center', lambda *args: (56.870156, 53.222046)))
        apply_patch(patch.object(opportunities, 'creator_shortlist', lambda *args: (None, [{}])))
        apply_patch(patch.object(opportunities, '_save_neighbors', lambda *args: None))

        pharmacy = {'id': 'pharmacy', 'name': 'Аптека рядом', 'source_url': 'https://yandex.ru/maps/org/12345/'}

        def nearby(*args, **kwargs):
            calls.append('registry')
            return [dict(pharmacy, url=pharmacy['source_url'])] if registry_has_candidates or observed else []

        def native(city, suitable, *args):
            calls.append('native')
            assert city == 'Ижевск' and 'аптека' in suitable
            return ([pharmacy], True) if native_finds_candidates else ([], False)

        def reserve(*args):
            calls.append('reserve')
            return True

        def apify(*args, **kwargs):
            calls.append('apify')
            return [pharmacy]

        apply_patch(patch.object(opportunities, 'nearby', nearby))
        apply_patch(patch.object(opportunities, '_native_map_search', native, create=True))
        apply_patch(patch.object(opportunities, '_reserve_partner_apify', reserve, create=True))
        apply_patch(patch.object(opportunities, '_map_search', apify))
        apply_patch(patch.object(opportunities, 'observe_company_candidate', lambda _, candidate, **kwargs: observed.append(candidate)))
        result = opportunities.process({'id': 'job', 'business_id': 'clinic', 'user_id': 'owner', 'lease_token': 'lease'})

        self.assertEqual(calls, expected)
        assert result['partners'] == 1
        assert draft['data']['opportunities']['map_search_budget_used'] is False

    def test_native_parser_keeps_provider_identity_and_coordinates(self):
        html = """<script type="application/json" class="state-view">
          {"stack":[{"results":{"items":[
            {"type":"business","id":"12345","title":"Аптека","address":"Ижевск, улица Пушкина, 10",
             "coordinates":[53.222,56.870],"seoname":"apteka","categories":[{"name":"Аптека"}]},
            {"type":"toponym","id":"456","title":"Ижевск"}
          ]}}]}
        </script>"""
        self.patch(patch.object(initial_setup_sources.outbound_network, 'public_pinned_get',
                            lambda *args, **kwargs: SimpleNamespace(status_code=200, body=html.encode())))
        items = initial_setup_sources.read_yandex_places('Ижевск', 'аптека', 56.870, 53.222, 0.036, 0.06)
        assert len(items) == 1
        assert items[0]['source_url'] == 'https://yandex.ru/maps/org/apteka/12345/'
        assert items[0]['source_external_id'] == '12345'
        assert (items[0]['latitude'], items[0]['longitude']) == (56.870, 53.222)

    def test_native_parser_reports_missing_search_results(self):
        self.patch(patch.object(initial_setup_sources.outbound_network, 'public_pinned_get',
                            lambda *args, **kwargs: SimpleNamespace(status_code=200, body=b'<html></html>')))
        with self.assertRaisesRegex(ValueError, 'search results unavailable'):
            initial_setup_sources.read_yandex_places('Ижевск', 'аптека', 56.870, 53.222, 0.036, 0.06)

    def test_apify_fallback_keeps_its_separate_cap_and_records_cost(self):
        from services import outreach_continuation

        recorded = []

        def start(config, index, *, apify_source, map_input):
            self.assertEqual(config['search_call_cap_cents'], 4)
            self.assertEqual(apify_source, 'apify_yandex')
            self.assertEqual(map_input['coordinates'], '53.222046,56.870156')
            return {'id': 'run'}

        def poll(run, limit, *, apify_source):
            run['usage_total_usd'] = 0.028
            return [{'name': 'Аптека'}]

        self.patch(patch.object(outreach_continuation, '_start_search', start))
        self.patch(patch.object(outreach_continuation, '_poll_search', poll))
        result = opportunities._map_search('Ижевск', ('аптека',), 56.870156, 53.222046,
                                           record=lambda run: recorded.append(run.copy()))
        self.assertEqual(result, [{'name': 'Аптека'}])
        self.assertEqual(recorded[0], {'id': 'run'})
        self.assertEqual(recorded[-1]['usage_total_usd'], 0.028)
        self.assertEqual(recorded[-1]['provider_status'], 'SUCCEEDED')
