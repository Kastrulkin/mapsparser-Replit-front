import unittest
from unittest.mock import Mock, patch

from services import setup_content_journey as journey


class SetupPlanningFactEditsTest(unittest.TestCase):
    def setUp(self):
        self.cursor = Mock()
        self.actor = {'user_id': 'operator'}
        self.current = {
            'step': 'facts', 'can_plan': True, 'can_edit_facts': True, 'facts_version': 'latest',
            'facts': [{'id': 'fact-1', 'version': 3, 'text': 'Исходный факт'}],
        }
        self.data = {'fact_id': 'fact-1', 'version': 'latest', 'text': 'Уточнённый факт'}
        self.record = {
            'scope_type': 'business', 'scope_id': 'company', 'version': 3, 'archived': False, 'audience': 'team',
            'payload_json': {'text': 'Исходный факт', 'label': 'Факт из источника', 'source': 'https://example.org/'},
        }

    def edit(self):
        return journey._edit_planning_fact(self.cursor, 'company', self.actor, self.current, self.data)

    def test_corrects_current_fact_and_preserves_source(self):
        with patch.object(journey.business_knowledge, 'record', return_value=self.record), \
                patch.object(journey.business_knowledge, 'mutate') as save:
            self.edit()
        cursor, scope, company, actor, change = save.call_args.args
        self.assertEqual((self.cursor, 'business', 'company', self.actor), (cursor, scope, company, actor))
        self.assertEqual((change['id'], change['version']), ('fact-1', 3))
        self.assertEqual(change['payload'], {**self.record['payload_json'], 'text': 'Уточнённый факт'})

    def test_edits_network_fact_only_for_this_company(self):
        self.record.update(scope_type='network', scope_id='network')
        with patch.object(journey.business_knowledge, 'record', return_value=self.record), \
                patch.object(journey.business_knowledge, 'mutate') as save:
            self.edit()
        change = save.call_args.args[-1]
        self.assertNotIn('id', change)
        self.assertEqual(change['payload']['origin_id'], 'fact-1')

    def test_rejects_stale_snapshot_or_unlisted_fact(self):
        with patch.object(journey.business_knowledge, 'mutate') as save:
            self.data['version'] = 'old'
            with self.assertRaises(journey.setup.Conflict):
                self.edit()
            self.data.update(version='latest', fact_id='another-company')
            with self.assertRaises(journey.setup.Conflict):
                self.edit()
            save.assert_not_called()

    def test_rejects_read_only_viewer(self):
        self.current['can_edit_facts'] = False
        with patch.object(journey.business_knowledge, 'mutate') as save:
            with self.assertRaises(PermissionError):
                self.edit()
            save.assert_not_called()
