"""Recurring task reminders and owner digests on the existing colleague outbox.

There is no second sender or scheduler. The approved policy is stored with the
journey watch; individual deliveries use operator_colleague_send jobs and fences.
"""
import json
import re
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from services import operator_colleagues, operator_owner_actions
from services.operator_conversations import _row


def moment():
    from services.operator_yougile import now
    return now()


def owner_binding(cursor,business,user):
    operator_owner_actions.authorize(cursor,business,user)
    cursor.execute('SELECT owner_id FROM businesses WHERE id=%s',(business,))
    if _row(cursor,cursor.fetchone()).get('owner_id')!=user:
        raise PermissionError('Сводки владельцу настраивает владелец бизнеса для собственного Telegram.')
    return {'recipient_user_id':user,'telegram_id':operator_owner_actions.telegram_target(cursor,user)}


def prepare_policy(cursor,business,user,args,quote,task):
    if not args:return None
    if not isinstance(args,dict) or not any(args.get(k) is True for k in ('employee','owner')):
        raise ValueError('Выберите напоминания сотруднику или сводки владельцу.')
    allowed={'employee','owner','employee_yougile_user_id','max_reminders','quiet_start','quiet_end','morning_time','evening_time'}
    if set(args)-allowed or any(key in args and type(args[key]) is not bool for key in ('employee','owner')):
        raise ValueError('Некорректные параметры уведомлений.')
    from services.business_input_settings import resolve
    zone=resolve(cursor,business).get('timezone')
    if not zone:raise ValueError('Для расписания уведомлений нужен часовой пояс бизнеса.')
    ZoneInfo(zone)
    policy={'timezone':zone,'employee':args.get('employee') is True,'owner':args.get('owner') is True}
    if policy['employee']:
        if 'напомина' not in quote.casefold():raise ValueError('Для сообщений сотруднику нужно явное поручение напоминать.')
        selected=operator_colleagues.recipient(cursor,business)
        external=args.get('employee_yougile_user_id')
        if not external or external not in task['assigned']:
            raise ValueError('Укажите YouGile ID исполнителя из проверенной задачи.')
        policy['employee_binding']={key:selected[key] for key in ('recipient_user_id','telegram_id','version','name')}
        policy['employee_yougile_user_id']=external
        count=args.get('max_reminders',4)
        if type(count) is not int or not 1<=count<=24:raise ValueError('Лимит напоминаний от 1 до 24.')
        policy['max_reminders']=count
        policy['quiet_start']=str(args.get('quiet_start','20:00'))
        policy['quiet_end']=str(args.get('quiet_end','08:00'))
        for key in ('quiet_start','quiet_end'):
            if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',policy[key]):raise ValueError('Нужно время ЧЧ:ММ без часового пояса.')
        if policy['quiet_start']==policy['quiet_end']:raise ValueError('Укажите непустой ночной интервал.')
    if policy['owner']:
        if 'сводк' not in quote.casefold() and 'уведом' not in quote.casefold():raise ValueError('Подтвердите получение сводок владельцем.')
        policy['owner_binding']=owner_binding(cursor,business,user)
        for key,default in [('morning_time','08:30'),('evening_time','18:40')]:
            policy[key]=str(args.get(key,default))
            if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',policy[key]):raise ValueError('Нужно время ЧЧ:ММ без часового пояса.')
    return policy


def policy_preview(policy,task):
    if not policy:return ''
    lines=['Часовой пояс: '+policy['timezone']+'.']
    if policy['employee']:
        binding=policy['employee_binding']
        lines.append('Напоминания в Telegram: '+str(binding['name'])+' (LocalOS '+binding['recipient_user_id']+', исполнитель YouGile '+policy['employee_yougile_user_id']+'). Максимум '+str(policy['max_reminders'])+'. Тихие часы '+policy['quiet_start']+'–'+policy['quiet_end']+'.')
        lines.append('Образец: Напоминание по задаче «'+task['title']+'». Проверьте необработанные заявки. '+task['url'])
    if policy['owner']:
        lines.append('Ваш Telegram: утренняя сводка '+policy['morning_time']+', вечерняя '+policy['evening_time']+', одно уведомление о завершении. Сводка содержит только статус YouGile и факты выбранных заявок из журнала, с маркировкой источника.')
    lines.append('Подтверждение разрешает только эти сообщения по этой задаче до срока контроля; отмена останавливает ещё не начатые отправки. Уже начатую отправку отозвать нельзя.')
    return '\n'.join(lines)


def validate_policy(cursor,business,user,policy):
    if policy.get('employee'):
        selected=operator_colleagues.recipient(cursor,business)
        if any(str(selected[k])!=str(policy['employee_binding'][k]) for k in ('recipient_user_id','telegram_id','version')):
            raise ValueError('Получатель сотрудника изменился; нужно новое подтверждение.')
    if policy.get('owner') and owner_binding(cursor,business,user)!=policy['owner_binding']:
        raise ValueError('Telegram владельца изменился; нужно новое подтверждение.')
    from services.business_input_settings import resolve
    if resolve(cursor,business).get('timezone')!=policy['timezone']:
        raise ValueError('Часовой пояс изменился; нужно новое подтверждение.')


def quiet(policy,instant):
    local=instant.astimezone(ZoneInfo(policy['timezone'])).time().replace(tzinfo=None)
    start=time.fromisoformat(policy['quiet_start']);end=time.fromisoformat(policy['quiet_end'])
    return start<=local<end if start<end else local>=start or local<end


def domain_facts(cursor,business,zone):
    local=moment().astimezone(ZoneInfo(zone))
    start=datetime.combine(local.date(),time.min,ZoneInfo(zone));end=start+timedelta(days=1)
    facts={}
    cursor.execute("SELECT to_regclass('reviewreplydrafts') present")
    if _row(cursor,cursor.fetchone()).get('present'):
        cursor.execute("SELECT status,COUNT(*) count FROM reviewreplydrafts WHERE business_id=%s AND updated_at>=%s AND updated_at<%s GROUP BY status",(business,start,end))
        facts['reviews']={r['status']:int(r['count']) for r in [_row(cursor,v) for v in cursor.fetchall()]}
    cursor.execute("SELECT to_regclass('social_posts') present")
    if _row(cursor,cursor.fetchone()).get('present'):
        cursor.execute("""SELECT
            COUNT(*) FILTER(WHERE status='published' AND publish_mode='manual') manual_reported,
            COUNT(*) FILTER(WHERE status='published' AND publish_mode IS DISTINCT FROM 'manual'
                AND (NULLIF(to_jsonb(p)->>'provider_post_id','') IS NOT NULL OR NULLIF(to_jsonb(p)->>'provider_post_url','') IS NOT NULL)) publication_reference,
            COUNT(*) FILTER(WHERE status IN ('draft','draft_generated','needs_review','approved','manual_publish')) drafts,
            COUNT(*) total FROM social_posts p WHERE business_id=%s AND updated_at>=%s AND updated_at<%s""",(business,start,end))
        content={key:int(value) for key,value in _row(cursor,cursor.fetchone()).items()}
        content['other']=content.pop('total')-sum(content.values())
        facts['content']=content
    return facts


def render(cursor,row,kind):
    data=row['payload_json'];task=data['task'];summary=data.get('inquiry_summary')
    header={'reminder':'Напоминание по задаче','morning':'Утренняя сводка','evening':'Вечерняя сводка','completion':'Контроль завершён'}[kind]
    lines=[header+': «'+task['title'][:180]+'».']
    if not summary or row['status']=='blocked':lines.append(row['description'][:1000])
    if summary:
        lines.append(('ТЕСТ. ' if summary['is_test'] else '')+'По сообщениям сотрудников в журнале: обработано '+str(summary['processed'])+'/'+str(summary['total'])+', записались '+str(summary['booked'])+', конверсия '+str(summary['conversion_percent'])+'%.')
        if row['status']=='completed':lines.append('Контроль остановлен.')
        elif data['observation']['completed']:lines.append('Задача закрыта в YouGile, но не все заявки обработаны; контроль продолжается.')
        lines.append('Результаты записаны со слов сотрудников; внешняя CRM не проверялась.')
    if kind!='reminder':
        facts=domain_facts(cursor,row['business_id'],data['notification_policy']['timezone'])
        if 'reviews' in facts:
            reviews=facts['reviews'];lines.append('Ответы на отзывы с изменениями за день: черновиков '+str(reviews.get('draft',0))+', отмечено вручную '+str(reviews.get('manual_published',0))+'. Ручная отметка не подтверждает публикацию провайдером.')
        if 'content' in facts:
            content=facts['content'];lines.append('Контент с изменениями за день: черновиков/на размещение '+str(content['drafts'])+', со статусом опубликовано и ссылкой/ID '+str(content['publication_reference'])+', отмечено вручную '+str(content['manual_reported'])+', других статусов '+str(content['other'])+'.')
    lines.extend(['Источник: YouGile, рабочий журнал и сохранённые статусы материалов LocalOS. Задача проверена: '+str(data['observation']['observed_at'])+'. Журнал проверен: '+str(data.get('inquiry_checked_at') or 'заявки не выбраны')+'. Сводка подготовлена: '+moment().isoformat()+'.',task['url']])
    return '\n'.join(lines)


def enqueue(cursor,row,kind,occurrence):
    data=row['payload_json'];policy=data['notification_policy']
    target=policy['employee_binding'] if kind=='reminder' else policy['owner_binding']
    envelope={'business_id':row['business_id'],'watch_id':str(row['id']),'watch_consent':data['watch_consent'],
              'notification_kind':kind,'occurrence':occurrence,'recipient_user_id':target['recipient_user_id'],
              'telegram_id':target['telegram_id'],'message':render(cursor,row,kind)}
    key='watch:'+str(row['id'])+':'+kind+':'+occurrence
    envelope['delivery_key']=key
    # Store the exact authorized body with its occurrence. The sender cannot swap
    # in arbitrary text using a copied watch ID.
    cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{notification_messages}',
        COALESCE(payload_json->'notification_messages','{}'::jsonb)||%s::jsonb) WHERE id=%s""",
        (json.dumps({key:envelope['message']}),row['id']))
    return operator_colleagues.enqueue(cursor,row['business_id'],row['user_id'],envelope,key)


def validate_delivery(cursor,business,user,envelope):
    from services import operator_yougile
    cursor.execute("SELECT * FROM journey_actions WHERE id=%s AND business_id=%s AND user_id=%s AND entity_type=%s FOR UPDATE",
                   (envelope['watch_id'],business,user,operator_yougile.ENTITY))
    row=_row(cursor,cursor.fetchone())
    if not row or row['status']=='cancelled':raise ValueError('Контроль отменён.')
    data=row['payload_json'];policy=data.get('notification_policy') or {}
    if not policy or data.get('watch_consent')!=envelope.get('watch_consent'):raise ValueError('Подтверждение уведомлений изменилось.')
    validate_policy(cursor,business,user,policy)
    kind=envelope['notification_kind']
    if kind not in {'reminder','morning','evening','completion'}:raise ValueError('Неизвестное уведомление.')
    target=policy.get('employee_binding') if kind=='reminder' else policy.get('owner_binding')
    if not target or any(str(target[k])!=str(envelope[k]) for k in ('recipient_user_id','telegram_id')):
        raise PermissionError('Получатель не согласован.')
    if (data.get('notification_messages') or {}).get(envelope.get('delivery_key'))!=envelope['message']:
        raise ValueError('Текст уведомления не согласован.')
    if moment()>=datetime.fromisoformat(data['expires_at']):raise ValueError('Срок уведомлений истёк.')
    # Fresh authorization and task state, even if a message waited in the queue.
    task=operator_yougile.read_task(cursor,business,user,data['task']['id'])
    if task['title']!=data['task']['title'] or task['assigned']!=data['task']['assigned'] or task['integration_id']!=data['task']['integration_id'] or task['project_id']!=data['task']['project_id']:
        raise ValueError('Исполнитель или проект изменился.')
    if kind!='reminder' and task['completed']!=data['observation']['completed']:
        raise ValueError('Статус задачи изменился; устаревшая сводка остановлена.')
    if kind=='reminder' and (row['status']!='waiting' or task['completed'] or quiet(policy,moment())):
        raise ValueError('Напоминание больше не требуется или наступили тихие часы.')
    if kind=='completion':
        if row['status']!='completed' or not task['completed']:raise ValueError('Завершение не подтверждено.')
        if data.get('inquiry_ids'):
            from services.operator_inquiry_facts import summarize
            current=summarize(cursor,business,user,data['inquiry_ids'],task['id'])
            if not current['all_processed'] or current!=data.get('inquiry_summary'):
                raise ValueError('Результат заявок изменился; прежнее уведомление остановлено.')
    return target


def collect(cursor,limit=10):
    """Run in the existing worker tick, including final same-day owner digest."""
    from services import operator_yougile
    cursor.execute("""SELECT * FROM journey_actions WHERE entity_type=%s
        AND status IN ('waiting','blocked','completed') AND jsonb_exists(payload_json,'notification_policy')
        AND (payload_json->>'expires_at')::timestamptz>%s
        ORDER BY COALESCE((payload_json->>'notifications_checked_at')::timestamptz,'-infinity'::timestamptz),id LIMIT %s FOR UPDATE SKIP LOCKED""",(operator_yougile.ENTITY,moment(),limit))
    rows=[_row(cursor,r) for r in cursor.fetchall()]
    count=0
    for row in rows:
        data=row['payload_json'];policy=data['notification_policy']
        try:validate_policy(cursor,row['business_id'],row['user_id'],policy)
        except (PermissionError,ValueError):continue
        local=moment().astimezone(ZoneInfo(policy['timezone']))
        started=datetime.fromisoformat(data['started_at'])
        events=[]
        if policy.get('employee') and row['status']=='waiting' and not data['observation']['completed'] and not quiet(policy,moment()):
            sent=int(data.get('reminders_queued',0));last=data.get('last_reminder_at')
            if sent<policy['max_reminders'] and (not last or (moment()-datetime.fromisoformat(last)).total_seconds()>=data['interval_minutes']*60):
                events.append(('reminder',str(sent+1)))
        if policy.get('owner'):
            for kind in ('morning','evening'):
                cutoff=datetime.combine(local.date(),time.fromisoformat(policy[kind+'_time']),ZoneInfo(policy['timezone']))
                key=kind+':'+local.date().isoformat()
                if started<=cutoff<=moment() and key not in data.get('owner_digests_queued',[]):events.append((kind,local.date().isoformat()))
            if row['status']=='completed' and not data.get('completion_queued'):events.append(('completion','once'))
        for kind,occurrence in events:
            try:enqueue(cursor,row,kind,occurrence)
            except (ValueError,PermissionError,OSError,RuntimeError):continue
            count+=1
            if kind=='reminder':
                data['reminders_queued']=int(data.get('reminders_queued',0))+1;data['last_reminder_at']=moment().isoformat()
            elif kind=='completion':data['completion_queued']=True
            else:data.setdefault('owner_digests_queued',[]).append(kind+':'+occurrence)
        data['notifications_checked_at']=moment().isoformat()
        # Preserve exact message snapshots added by enqueue.
        cursor.execute("UPDATE journey_actions SET payload_json=payload_json||%s::jsonb WHERE id=%s",
                       (json.dumps({k:v for k,v in data.items() if k!='notification_messages'}),row['id']))
    return count
