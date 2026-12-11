"""A durable import report in existing operator jobs, never a delivery queue."""
import json
import hashlib
import uuid
from psycopg2.extras import Json


def authorize(cursor,business,user):
    from services.operator_audio import authorize_actor
    return authorize_actor(cursor,str(user.get('user_id') or user.get('id')),business,check_subscription=False,require_write=True)


def begin(cursor,business,user,items,filename=''):
    authorize(cursor,business,user)
    if not isinstance(items,list) or not 1<=len(items)<=50 or any(not isinstance(item,dict) for item in items):
        raise ValueError('Нужна подборка от 1 до 50 компаний.')
    from services.operator_async_jobs import create_operator_async_job
    rows=[{'key':i,'item':item,'name':str(item.get('name') or item.get('company_name') or 'Компания '+str(i+1)), 'status':'ready'} for i,item in enumerate(items)]
    fingerprint=hashlib.sha256(json.dumps(items,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    job=create_operator_async_job(cursor,user_id=str(user.get('user_id') or user.get('id')),business_id=business,
        action_id=None,kind='partner_copy_import_batch',payload={'filename':str(filename)[:255]},
        idempotency_key='partner-import:'+str(business)+':'+fingerprint,stage='Результаты импорта черновиков',max_attempts=1)
    existing=load(cursor,business,str(user.get('user_id') or user.get('id')),str(job['id']),lock=True)
    if existing and existing['rows']:return existing
    cursor.execute("UPDATE operator_async_jobs SET status='waiting_for_review',result_json=%s WHERE id=%s",(Json({'rows':rows}),job['id']))
    return {'id':job['id'],'rows':rows}


def load(cursor,business,user_id,identifier=None,lock=False):
    cursor.execute('''SELECT id,result_json,payload_json FROM operator_async_jobs WHERE business_id=%s AND user_id=%s
        AND kind='partner_copy_import_batch' AND (%s IS NULL OR id::text=%s) ORDER BY created_at DESC LIMIT 1'''+(' FOR UPDATE' if lock else ''),
        (business,str(user_id),identifier,identifier))
    row=cursor.fetchone()
    if identifier and not row:raise PermissionError('Импорт недоступен.')
    if not row:return None
    result={'id':str(row['id']),'rows':(row['result_json'] or {}).get('rows',[])}
    for item in result['rows']:
        if not item.get('job_id'):continue
        cursor.execute("SELECT status,result_json,error_text FROM operator_async_jobs WHERE id=%s AND user_id=%s AND business_id=%s AND kind='partner_copy_prepare'",(item['job_id'],str(user_id),business))
        child=cursor.fetchone()
        if not child:continue
        state=child['status'];body=child['result_json'] or {}
        item.update(status='saved' if state=='completed' else 'saving' if state in {'queued','running'} else 'failed',
            campaignId=body.get('id'),error=child.get('error_text'),contactIssue=body.get('error_code')=='partner_contact_needs_correction' or 'Контакт изменился' in str(child.get('error_text') or ''))
    return result


def write(cursor,batch):
    cursor.execute('UPDATE operator_async_jobs SET result_json=%s,updated_at=NOW() WHERE id=%s',
        (Json({'rows':batch['rows']}),batch['id']))


def row_for(batch,index):
    if not isinstance(index,int) or isinstance(index,bool) or index<0 or index>=len(batch['rows']):raise ValueError('Строка импорта недоступна.')
    return batch['rows'][index]


def fix_contact(cursor,business,user,batch_id,index,contact):
    authorize(cursor,business,user)
    batch=load(cursor,business,str(user.get('user_id') or user.get('id')),batch_id,lock=True);row=row_for(batch,index)
    if not isinstance(contact,str) or not contact.strip():raise ValueError('Укажите контакт.')
    if row['status']=='saving':raise ValueError('Дождитесь завершения сохранения строки.')
    if row['status']=='saved':raise ValueError('Строка уже сохранена. Измените контакт в карточке компании, сохранив результат импорта.')
    row['item']['contact']=contact.strip();row.update(status='ready',error=None,contactIssue=False)
    row.pop('job_id',None);write(cursor,batch)
    return {'success':True}
