import sys,json,uuid,hashlib
sys.path.insert(0,'/app/src')
from psycopg2.extras import Json
from pg_db_utils import get_db_connection
from services import outreach_mail_history as h
APPLY='--apply' in sys.argv
MAIN='c2e6f5d5-1dd0-4dd3-9cdc-d0e67603a8cf';SOURCE='402f5ce1-cce8-4d3c-80fd-714ee18ab2d0';MW='6dc6e8f3-1bc4-4d66-9d8a-71a06adc084f';SW='4441a6f2-6879-47da-be5f-17156b719e68';SENDER='912646e4-1c3f-45d8-91da-e6080eef23db';THREAD='adf16aa9-e74c-4430-90f3-b2a9a8e84e55';CLIENT='cb674174-8b3d-41a3-8277-525c849935f2';MARK='extra-spa-consolidation-20261210'
c=get_db_connection();q=c.cursor()
try:
 q.execute("SET LOCAL lock_timeout='5s'");q.execute("SET LOCAL statement_timeout='30s'")
 q.execute('SELECT pg_try_advisory_xact_lock(hashtextextended(%s,0)) locked',('outreach-mail:'+SENDER,));assert q.fetchone()['locked'],'mailbox_busy'
 q.execute('SELECT user_id FROM outreach_mail_oauth_states WHERE sender_account_id=%s AND used_at IS NOT NULL ORDER BY used_at DESC LIMIT 1',(SENDER,));actor=str(q.fetchone()['user_id']);h.authorize_sender(q,SENDER,actor);h.authorize_scope(q,actor,'platform',None,write=True);h.authorize_scope(q,actor,'business',CLIENT,write=True)
 q.execute('SELECT * FROM prospectingleads WHERE id IN (%s,%s) ORDER BY id FOR UPDATE',(MAIN,SOURCE));leads={r['id']:dict(r) for r in q.fetchall()};assert len(leads)==2
 q.execute('SELECT * FROM lead_workstreams WHERE id IN (%s,%s) ORDER BY id FOR UPDATE',(MW,SW));works={str(r['id']):dict(r) for r in q.fetchall()};assert len(works)==2
 q.execute('SELECT * FROM outreach_mail_threads WHERE id=%s FOR UPDATE',(THREAD,));thread=dict(q.fetchone());assert thread['scope_type']=='platform' and thread['business_id'] is None and str(thread['sender_account_id'])==SENDER
 if works[SW]['workstream_type']=='client_partnership':
  assert works[SW]['client_business_id']==CLIENT and works[MW]['lead_id']==MAIN
  assert (leads[SOURCE].get('raw_payload_json') or {}).get('duplicate_resolution',{}).get('operation')==MARK
  c.rollback();print(json.dumps(dict(idempotent=True,main_lead=MAIN,main_workstream=MW)));sys.exit(0)
 assert all(w['workstream_type']=='localos_sales' and w['client_business_id'] is None for w in works.values())
 assert works[MW]['lead_id']==MAIN and works[SW]['lead_id']==SOURCE
 assert leads[SOURCE]['business_id']==CLIENT and leads[SOURCE]['pipeline_status']=='postponed'
 assert all(leads[i]['email'].strip().lower()=='extraspaspb@yandex.ru' for i in [MAIN,SOURCE])
 q.execute('SELECT id,workstream_id,status,external_url FROM outreach_external_task_bindings WHERE workstream_id IN (%s,%s) FOR UPDATE',(MW,SW));tasks=[dict(r) for r in q.fetchall()]
 q.execute("SELECT COUNT(*) n FROM outreach_campaigns WHERE workstream_id IN (%s,%s) AND status IN ('active','approved','paused')",(MW,SW));assert q.fetchone()['n']==0,'active_campaign_requires_review'
 q.execute('SELECT * FROM outreach_mail_messages WHERE thread_id=%s ORDER BY occurred_at,provider_message_id FOR UPDATE',(THREAD,));messages=[dict(r) for r in q.fetchall()];assert len(messages)==3 and [m['direction'] for m in messages]==['outbound','inbound','outbound']
 assert thread['status']=='unlinked' and thread['workstream_id'] is None
 q.execute('SELECT COUNT(*) n FROM outreach_inbound_events WHERE workstream_id IN (%s,%s)',(MW,SW));assert q.fetchone()['n']==1
 q.execute('SELECT COUNT(*) n FROM outreachsendqueue WHERE workstream_id IN (%s,%s)',(MW,SW));assert q.fetchone()['n']==2
 moved={}
 for table in ['outreach_inbound_events','outreach_thread_bindings']:
  q.execute('UPDATE '+table+' SET workstream_id=%s,lead_id=%s WHERE workstream_id=%s AND lead_id=%s',(MW,MAIN,SW,SOURCE));moved[table]=q.rowcount;assert q.rowcount==1
 q.execute('UPDATE outreach_external_task_bindings SET workstream_id=%s WHERE workstream_id=%s',(MW,SW));moved['tasks']=q.rowcount
 q.execute("UPDATE lead_relationship_states SET workstream_id=%s,lead_id=%s,scope_type='platform',business_id=NULL,next_step=%s,updated_at=NOW(),provenance_json=COALESCE(provenance_json,'{}') || %s WHERE workstream_id=%s AND lead_id=%s",(MW,MAIN,'Ждём ответа на предложение созвониться от 14.08.2026; повторный контакт требует отдельного решения.',Json(dict(duplicate_resolution=dict(operation=MARK,source_workstream=SW,previous_scope='business',previous_business_id=CLIENT))),SW,SOURCE));assert q.rowcount==1
 resolution=dict(operation=MARK,main_lead_id=MAIN,main_workstream_id=MW,source_lead_id=SOURCE,source_workstream_id=SW,reason='Confirmed same network/contact and exact Gmail/RFC history',backup='backups/outreach-next-actions-20261210/extra-spa-merge-before.json',preserve_client_history=True)
 # Preserve the genuine client draft/room history in its original tenant; remove the mistaken second platform stream.
 q.execute("UPDATE lead_workstreams SET workstream_type='client_partnership',client_business_id=%s,status='postponed',lifecycle_status='suppressed',next_action_at=NULL,next_step=%s,status_reason=%s,updated_at=NOW(),state_changed_at=NOW() WHERE id=%s",(CLIENT,'Архив клиентской подборки: переписка LocalOS объединена в основной карточке Extra СПА. Не отправлять повторно.','duplicate_platform_history_consolidated:'+MAIN,SW));assert q.rowcount==1
 q.execute("UPDATE prospectingleads SET pipeline_status='archived',next_action_at=NULL,postponed_comment=%s,raw_payload_json=COALESCE(raw_payload_json,'{}') || %s,updated_at=NOW() WHERE id=%s",('Архив исходной клиентской карточки: история LocalOS объединена в '+MAIN+'. Клиентские черновики и источники сохранены; повторные касания запрещены.',Json(dict(duplicate_resolution=resolution)),SOURCE));assert q.rowcount==1
 links=list(dict.fromkeys((leads[MAIN].get('messenger_links_json') or [])+(leads[SOURCE].get('messenger_links_json') or [])))
 q.execute("UPDATE prospectingleads SET messenger_links_json=%s,raw_payload_json=COALESCE(raw_payload_json,'{}') || %s,last_contact_at=%s,last_contact_channel='email',last_contact_comment=%s,updated_at=NOW() WHERE id=%s",(Json(links),Json(dict(duplicate_resolution=resolution)),messages[-1]['occurred_at'],'Исторический ручной ответ LocalOS 14.08.2026 с предложением созвониться; новых ответов в Gmail-ветке на 10.12.2026 нет.',MAIN))
 q.execute("UPDATE lead_workstreams SET status='in_progress',lifecycle_status='replied',next_step=%s,status_reason=%s,last_contact_at=%s,last_contact_channel='email',updated_at=NOW(),state_changed_at=NOW() WHERE id=%s",('Ждём ответа Extra СПА на ручное письмо от 14.08.2026 с предложением созвониться. Исторический диалог; новый контакт — только после отдельного решения.','gmail_history_consolidated_manual_reply_already_sent',messages[-1]['occurred_at'],MW))
 for lead,work in [(MAIN,MW),(SOURCE,SW)]:
  q.execute('INSERT INTO lead_timeline_events(id,lead_id,workstream_id,event_type,actor_id,comment,payload_json) VALUES (%s,%s,%s,%s,%s,%s,%s)',(str(uuid.uuid4()),lead,work,'duplicate_consolidated',actor,'По указанию владельца история Extra SPA объединена в основной карточке LocalOS; клиентский архив и ограничения сохранены.',Json(resolution)))
 q.execute('SELECT COUNT(*) n FROM lead_workstreams WHERE lead_id IN (%s,%s) AND workstream_type=%s',(MAIN,SOURCE,'localos_sales'));assert q.fetchone()['n']==1
 q.execute('SELECT id,workstream_id,status,external_url FROM outreach_external_task_bindings WHERE workstream_id IN (%s,%s)',(MW,SW));after=[dict(r) for r in q.fetchall()];assert {str(t['id']) for t in tasks}=={str(t['id']) for t in after};assert all(str(t['workstream_id'])==MW for t in after)
 q.execute('SELECT COUNT(*) n FROM outreach_inbound_events WHERE workstream_id=%s AND lead_id=%s',(MW,MAIN));assert q.fetchone()['n']==1
 q.execute('SELECT COUNT(*) n FROM outreachsendqueue WHERE workstream_id=%s AND lead_id=%s',(MW,MAIN));assert q.fetchone()['n']==2
 out=dict(apply=APPLY,main_lead=MAIN,main_workstream=MW,client_archive_lead=SOURCE,moved=moved,tasks_before=len(tasks),tasks_after=len(after),messages_unchanged=[dict(id=m['provider_message_id'],body_sha256=hashlib.sha256(m['body_text'].encode()).hexdigest()) for m in messages],company_identity='native_registry_merge_completed',preserved_client_drafts=True,preserved_source_history=True)
 if APPLY:c.commit()
 else:c.rollback()
 print(json.dumps(out,ensure_ascii=False,default=str))
except BaseException:
 c.rollback();raise
finally:c.close()
