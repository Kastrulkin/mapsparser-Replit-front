"""Typed inquiry outcomes within the existing work journal, not a second CRM."""
import re
from services import work_journal

LABELS={'new':'без ответа','responded':'обработана','booked':'записан','declined':'отказ'}


def validate(data, quote):
    if not isinstance(data,dict) or data.get('status') not in LABELS:
        raise ValueError('Укажите статус заявки: new/responded/booked/declined.')
    key=str(data.get('reference') or '')
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}',key) or key not in quote:
        raise ValueError('Нужен идентификатор заявки из сообщения.')
    if re.search(r'\bне\s+'+re.escape(LABELS[data['status']]),quote,re.I):
        raise ValueError('Отрицание не подтверждает результат заявки.')
    if LABELS[data['status']] not in quote.casefold():
        raise ValueError('Статус заявки должен быть явно указан в сообщении.')
    test=data.get('is_test') is True
    if test and 'тест' not in quote.casefold():
        raise ValueError('Тестовые факты должны быть явно отмечены.')
    task_id=str(data.get('yougile_task_id') or '')
    import uuid
    task_id=str(uuid.UUID(task_id))
    if task_id not in quote:
        raise ValueError('Связь с задачей должна быть явно указана в сообщении.')
    return {'reference':key,'status':data['status'],'is_test':test,'yougile_task_id':task_id,'source':'staff_report'}


def summarize(cursor,business,user,entry_ids,task_id):
    actor=work_journal.scope(cursor,business,user)
    if not actor['all_visits']:
        raise PermissionError('Итоги заявок доступны владельцу и управляющему.')
    if not isinstance(entry_ids,list) or not 1<=len(entry_ids)<=100 or len(entry_ids)!=len(set(entry_ids)):
        raise ValueError('Укажите от 1 до 100 уникальных записей журнала.')
    facts=[]
    for identifier in entry_ids:
        row=work_journal.read_entry(cursor,business,actor,identifier)
        fact=(row.get('facts_json') or {}).get('inquiry')
        if row.get('is_voided') or not fact or fact['yougile_task_id']!=task_id:
            raise ValueError('Запись заявки отменена или относится к другой задаче.')
        facts.append(fact)
    if len({f['reference'] for f in facts})!=len(facts) or len({f['is_test'] for f in facts})!=1:
        raise ValueError('Нельзя смешивать дубли, тестовые и реальные заявки.')
    processed=sum(f['status']!='new' for f in facts)
    booked=sum(f['status']=='booked' for f in facts)
    return {'source':'localos_work_journal','evidence_kind':'staff_report','is_test':facts[0]['is_test'],
            'total':len(facts),'processed':processed,'booked':booked,
            'conversion_percent':round(100*booked/len(facts),1),'all_processed':processed==len(facts),
            'entry_ids':entry_ids}
