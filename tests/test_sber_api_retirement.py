import pathlib

import pytest
import requests

from services.cloud_ru_foundation import CloudRuFoundationClient
from services.gigachat_client import GigaChatClient, GigaChatProviderError
from services.llm import gateway
from services.llm.contracts import LLMTaskRequest
from services.llm.registry import get_task_definition


@pytest.mark.parametrize('task', ['review_reply', 'news_generation', 'ai_agent_booking'])
def test_old_tasks_use_cloud_even_without_rollout_allowlist(monkeypatch, task):
    monkeypatch.delenv('LLM_CLOUD_RU_BUSINESS_IDS', raising=False)
    monkeypatch.setenv('LLM_ROUTER_ENABLED', 'false')
    definition = get_task_definition(task)
    request = LLMTaskRequest(task_key=task, prompt='test', business_id='katok')
    assert gateway._provider_for_request(definition, request) == 'cloudru'


def test_compatibility_client_uses_cloud_payload_and_normalizes_tool_calls(monkeypatch):
    monkeypatch.setenv('CLOUD_RU_API_KEY', 'synthetic')
    observed = []

    def completion(client, body, **kwargs):
        observed.append(body)
        return {'choices': [{'message': {'tool_calls': [{'function': {
            'name': 'get_services', 'arguments': '{"business_id":"katok"}'}}]}}]}

    monkeypatch.setattr(CloudRuFoundationClient, 'chat_completion', completion)
    client = GigaChatClient()
    result = client._post_with_retry('https://retired.invalid', {}, {
        'model': 'GigaChat-2-Pro', 'messages': [],
        'parameters': {'temperature': 0.1, 'max_tokens': 100},
        'functions': [{'name': 'get_services', 'parameters': {'type': 'object'}}],
    })
    assert observed[0]['model'] == client.cloud.config.chat_model
    assert observed[0]['max_tokens'] == 100
    assert 'parameters' not in observed[0]
    assert observed[0]['tools'][0]['type'] == 'function'
    assert result['choices'][0]['message']['function_call']['arguments'] == {'business_id': 'katok'}


def test_compatibility_client_has_no_sber_network_auth(monkeypatch):
    monkeypatch.setenv('CLOUD_RU_API_KEY', 'synthetic')
    monkeypatch.delenv('GIGACHAT_KEYS', raising=False)
    monkeypatch.delenv('GIGACHAT_CLIENT_ID', raising=False)
    monkeypatch.delenv('GIGACHAT_CLIENT_SECRET', raising=False)
    def unexpected(*args, **kwargs):
        pytest.fail('OAuth network call after retirement')
    monkeypatch.setattr(requests, 'post', unexpected)
    assert GigaChatClient().get_access_token() == 'synthetic'


def test_cloud_402_does_not_retry_and_does_not_expose_body(monkeypatch):
    class Response:
        status_code = 402
    calls = []
    def rejected(*args, **kwargs):
        calls.append(1)
        raise requests.HTTPError('private provider body', response=Response())
    monkeypatch.setenv('CLOUD_RU_API_KEY', 'synthetic')
    monkeypatch.setattr(CloudRuFoundationClient, 'chat_completion', rejected)
    with pytest.raises(GigaChatProviderError, match='HTTP 402'):
        GigaChatClient()._post_with_retry('ignored', {}, {'messages': []})
    assert calls == [1]


def test_vision_uses_verified_internal_cloud_model_without_file_upload(monkeypatch):
    from services.cloud_ru_foundation import DEFAULT_VISION_MODEL
    observed = []
    def complete(client, body, **kwargs):
        observed.append(body)
        client.config.validate_model(body['model'])
        return {'choices': [{'message': {'content': 'image description'}, 'finish_reason': 'stop'}]}
    monkeypatch.delenv('CLOUD_RU_VISION_MODEL', raising=False)
    monkeypatch.setattr(CloudRuFoundationClient, 'chat_completion', complete)
    assert GigaChatClient().analyze_screenshot('ZmFrZQ==', 'test') == 'image description'
    assert observed[0]['model'] == DEFAULT_VISION_MODEL
    assert observed[0]['messages'][0]['content'][1]['type'] == 'image_url'


def test_retired_embedding_index_cannot_make_requests(monkeypatch):
    from services.knowledge_embeddings import GigaChatEmbeddingClient, process_embedding_jobs
    monkeypatch.setenv('KNOWLEDGE_GIGACHAT_EMBEDDINGS_ENABLED', 'true')
    assert process_embedding_jobs(object())['status'] == 'disabled'
    with pytest.raises(RuntimeError, match='SBER_EMBEDDINGS_RETIRED'):
        GigaChatEmbeddingClient().embed(['test'])


def test_runtime_has_no_retired_provider_endpoints():
    root = pathlib.Path(__file__).resolve().parents[1] / 'src'
    forbidden = ['api.giga.chat', 'gigachat.devices.sberbank.ru', 'ngw.devices.sberbank.ru']
    assert not [str(file.relative_to(root)) for file in root.rglob('*.py')
                if any(host in file.read_text() for host in forbidden)]


def test_legacy_fallback_label_uses_one_cloud_attempt(monkeypatch):
    from services.llm.contracts import LLMTaskResult
    observed = []
    def generate(request, definition, **kwargs):
        observed.append(kwargs)
        return LLMTaskResult(status='completed', provider='cloudru', content='answer')
    monkeypatch.setattr(gateway, '_generate_once', generate)
    definition = get_task_definition('review_reply')
    request = LLMTaskRequest(task_key='review_reply', prompt='test')
    result = gateway._generate_with_provider_fallback(request, definition, provider='gigachat', prompt='test')
    assert result.provider == 'cloudru'
    assert len(observed) == 1
    assert observed[0]['provider'] == 'cloudru'
    assert 'model_override' not in observed[0]
