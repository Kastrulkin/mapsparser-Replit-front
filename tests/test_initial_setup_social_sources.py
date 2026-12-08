from urllib.error import URLError

import pytest

from services import initial_setup_sources, knowledge_public_telegram
from services.initial_setup_vk import read_connected_vk
from services.outreach_vk_adapter import VkOutreachAdapterError


def test_telegram_reads_public_channel_with_a_bounded_response(monkeypatch):
    class PreviewResponse:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def read(self, limit):
            assert limit == 800_001
            return (b'<div class="tgme_channel_info"><div class="tgme_channel_info_header_title">Cafe</div>'
                    b'<div class="tgme_channel_info_description">Cafe menu</div></div>')

        def geturl(self):
            return 'https://t.me/s/cafe_example'

    class PreviewOpener:
        def open(self, request, *, timeout):
            assert request.full_url == 'https://t.me/s/cafe_example'
            assert timeout == 12
            return PreviewResponse()

    monkeypatch.setattr(knowledge_public_telegram.request, 'build_opener', lambda *args: PreviewOpener())
    result = initial_setup_sources.read_social('telegram', 'https://t.me/cafe_example')
    assert result['status'] == 'ready'
    assert result['name'] == 'Cafe'
    assert result['facts'][0]['text'] == 'Cafe menu'


def test_telegram_invitation_and_transport_have_different_outcomes(monkeypatch):
    def unavailable(*args, **kwargs):
        raise URLError('proxy unreachable')

    monkeypatch.setattr(knowledge_public_telegram, 'inspect_public_channel', unavailable)
    with pytest.raises(ValueError, match='публичную ссылку'):
        initial_setup_sources.source_url('https://t.me/joinchat/invite_code')
    assert initial_setup_sources.read_social('telegram', 'https://t.me/joinchat')['status'] == 'link_only'
    result = initial_setup_sources.read_social('telegram', 'https://t.me/cafe_example')
    assert result['status'] == 'unavailable'
    assert result['diagnostics'] == [{'code': 'telegram_transport_failed'}]


@pytest.mark.parametrize('resolved, expected, calls', (
    ({'type': 'user', 'object_id': 42}, 'link_only', ['groups.getById', 'utils.resolveScreenName']),
    ([], 'link_only', ['groups.getById', 'utils.resolveScreenName']),
    ({'type': 'group', 'object_id': 42}, 'ready', ['groups.getById', 'utils.resolveScreenName', 'groups.getById', 'wall.get']),
))
def test_vk_resolves_unrecognized_alias_without_reading_personal_pages(resolved, expected, calls):
    requested = []

    def api(method, token, params):
        requested.append(method)
        if method == 'utils.resolveScreenName':
            return resolved
        if method == 'wall.get':
            return {'items': []}
        if params['group_ids'] == 'cafe_alias':
            raise VkOutreachAdapterError('vk_provider_failed', 'group_ids is undefined')
        assert params['group_ids'] == '42'
        return {'groups': [{'id': 42, 'screen_name': 'new_cafe_alias', 'name': 'Cafe'}]}

    binding = {'token': 'fixture', 'scope': 'public', 'token_kind': 'service'}
    result = read_connected_vk('https://vk.com/cafe_alias', binding, api=api)
    assert result['status'] == expected
    assert requested == calls


def test_vk_distinguishes_transport_from_lost_platform_authorization():
    binding = {'token': 'fixture', 'scope': 'public', 'token_kind': 'service'}

    def api(method, token, params):
        assert method == 'groups.getById'
        raise VkOutreachAdapterError('vk_transport_failed', 'proxy unreachable', retryable=True)

    result = read_connected_vk('https://vk.ru/cafe_alias', binding, api=api)
    assert result['status'] == 'unavailable'
    assert 'Повторите чтение' in result['note']
    assert 'connection_required' not in result
