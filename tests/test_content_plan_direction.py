import json
import pytest
from services import content_plan_direction
from services.operator_plan_continuation import PlanClarification


def skeleton():
    return {'items': [{'scheduled_for': f'2026-10-{i+1:02d}'} for i in range(10)], 'meta': {}}


def response(mode, value, count):
    groups = [{'label': 'Азия осенью и зимой', 'mode': mode, 'value': value}]
    if count < 10: groups.append({'label': 'Другие темы трансферов', 'mode': 'remainder', 'value': None})
    return {'groups': groups, 'items': [{'group': 0 if i < count else 1, 'theme': f'Тема {i}', 'goal': 'Совет клиенту'} for i in range(10)]}


@pytest.mark.parametrize('mode,value,count', [('all',None,10),('count',3,3),('percent',40,4),('part',None,5)])
def test_allocations_preserve_dates_and_original_brief(monkeypatch,mode,value,count):
    prompts=[]
    def generate(prompt,*args):
        prompts.append(prompt);return json.dumps(response(mode,value,count))
    monkeypatch.setattr(content_plan_direction,'_generate',generate)
    plan=skeleton();dates=[item['scheduled_for'] for item in plan['items']]
    result=content_plan_direction.apply_direction(plan,{'business':{'name':'Riderra'}},'Таиланд Китай Япония Корея, осень зима','b','u')
    assert result['meta']['editorial_counts'][0] == count
    assert result['meta']['editorial_brief'] in prompts[0]
    assert [item['scheduled_for'] for item in result['items']] == dates
    assert all(item['source_kind']=='editorial_brief' for item in result['items'])
    assert sum(len(items) for items in result['weekly_groups'].values())==10


@pytest.mark.parametrize('failure', ['bad_json','allocation','audit','duplicate','provider'])
def test_invalid_generation_never_becomes_success(monkeypatch,failure):
    data=response('count',3,3)
    if failure=='allocation': data['groups'][0]['value']=4
    if failure=='audit': data['items'][0]['theme']='Не заполнены контакты карточки'
    if failure=='duplicate': data['items'][1]['theme']=data['items'][0]['theme']
    def generate(*args):
        if failure=='provider': raise RuntimeError('unavailable')
        return 'bad' if failure=='bad_json' else json.dumps(data)
    monkeypatch.setattr(content_plan_direction,'_generate',generate)
    plan=skeleton()
    with pytest.raises(PlanClarification):content_plan_direction.apply_direction(plan,{},'3 поста про Азию','b','u')
    assert all('theme' not in item for item in plan['items'])


def test_large_plan_generated_in_bounded_batches_and_globally_validated(monkeypatch):
    calls=[]
    def generate(prompt,*args):
        calls.append(prompt)
        if len(calls)==1:return json.dumps({'groups':[{'label':'Азия','mode':'part','value':None},{'label':'Другое','mode':'remainder','value':None}]})
        payload=json.loads(prompt.split('\n',1)[1])
        assert len(payload['slots'])<=10
        start=len(payload['previous_themes'])
        return json.dumps({'items':[{'group':group,'theme':f'Тема {start+i}','goal':'Совет'} for i,group in enumerate(payload['slots'])]})
    monkeypatch.setattr(content_plan_direction,'_generate',generate)
    plan={'items':[{'scheduled_for':f'2026-10-{i+1:02d}'} for i in range(21)]}
    result=content_plan_direction.apply_direction(plan,{},'Часть постов про Азию','b','u')
    assert len(calls)==4 and result['meta']['editorial_counts']==[11,10]


def test_completed_batches_survive_a_failed_later_batch(monkeypatch):
    cache={};calls=[];failed=False
    def checkpoint(prompt,value):
        if value is not None:cache[prompt]=value
        return cache.get(prompt)
    def generate(prompt,*args):
        nonlocal failed
        calls.append(prompt)
        if 'На этом этапе верни только groups' in prompt:return json.dumps({'groups':[{'label':'Темы','mode':'all','value':None}]})
        data=json.loads(prompt.split('\n',1)[1]);start=len(data['previous_themes'])
        if start==10 and not failed:failed=True;raise RuntimeError('timeout')
        return json.dumps({'items':[{'group':0,'theme':f'Тема {start+i}','goal':'Совет'} for i in range(len(data['slots']))]})
    monkeypatch.setattr(content_plan_direction,'_generate',generate)
    def plan():return {'items':[{'scheduled_for':f'2026-10-{i+1:02d}'} for i in range(13)]}
    result=content_plan_direction.apply_direction(plan(),{},'Создай план','b','u',generation_cache=checkpoint)
    assert len(calls)==4 and len(result['items'])==13


def test_generation_failure_has_only_one_recovery_attempt(monkeypatch):
    calls=[]
    def fail(*args):
        calls.append(1)
        raise RuntimeError('provider down')
    monkeypatch.setattr(content_plan_direction,'_generate',fail)
    skeleton={'items':[{'scheduled_for':'2026-11-01'}]}
    with pytest.raises(content_plan_direction.PlanGenerationError):
        content_plan_direction.apply_direction(skeleton,{},'Один пост','b','u')
    assert len(calls)==2
    assert skeleton=={'items':[{'scheduled_for':'2026-11-01'}]}


def test_editorial_direction_requests_output_in_the_plan_language(monkeypatch):
    prompts = []

    def generate(prompt, *args):
        prompts.append(prompt)
        return json.dumps(response("all", None, 10))

    monkeypatch.setattr(content_plan_direction, "_generate", generate)
    content_plan_direction.apply_direction(skeleton(), {"editorial_language": "Kazakh"}, "План публикаций", "b", "u")
    assert "Write the group labels, themes and goals in Kazakh" in prompts[0]
