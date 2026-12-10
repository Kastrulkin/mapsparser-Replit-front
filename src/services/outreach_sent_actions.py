"""Schedule reply checks for businesses that explicitly enable sent-action tracking.

Uses the existing CRM and YouGile outbox inside the dispatch transaction.
"""

from datetime import timedelta


def track_sent_actions(cursor, queue_id):
    cursor.execute(
        """SELECT queue.id, queue.sent_at, queue.provider_message_id,
                  queue.lead_id, queue.workstream_id, queue.channel,
                  touch.id AS touch_id, campaign.id AS campaign_id,
                  campaign.last_reply_at, workstream.lifecycle_status,
                  workstream.status AS workstream_status
           FROM outreachsendqueue queue
           JOIN outreach_campaign_touches touch ON touch.id=queue.campaign_touch_id
           JOIN outreach_campaigns campaign ON campaign.id=touch.campaign_id
           JOIN lead_workstreams workstream ON workstream.id=queue.workstream_id
           WHERE queue.id=%s AND queue.delivery_status IN ('sent','delivered')
             AND queue.sent_at IS NOT NULL AND queue.provider_message_id IS NOT NULL
             AND EXISTS(SELECT 1 FROM agent_integrations integration
                        WHERE integration.business_id=campaign.business_id
                          AND integration.provider='yougile' AND integration.status='active'
                          AND integration.config_json->>'track_sent_actions'='true')""",
        (queue_id,),
    )
    row = cursor.fetchone()
    if not row:
        return False
    item = dict(row)
    if (item['last_reply_at'] or item['workstream_status'] == 'paused'
            or item['lifecycle_status'] in {'replied', 'converted', 'closed_lost', 'suppressed'}):
        return False
    cursor.execute(
        """SELECT 1 FROM outreach_campaign_events WHERE campaign_id=%s
           AND event_type='sent_actions_scheduled' AND payload_json->>'queue_id'=%s""",
        (item['campaign_id'], queue_id),
    )
    if cursor.fetchone():
        return False
    due_at = item['sent_at'] + timedelta(days=4)
    cursor.execute(
        """UPDATE lead_workstreams
           SET status='contacted', lifecycle_status='waiting_reply',
               selected_channel=%s, last_contact_channel=%s, last_contact_at=%s,
               next_action_at=%s, next_step='Проверить ответ', updated_at=NOW()
           WHERE id=%s AND status<>'paused'
             AND lifecycle_status NOT IN ('replied','converted','closed_lost','suppressed')
             AND (last_contact_at IS NULL OR last_contact_at<=%s)""",
        (item['channel'], item['channel'], item['sent_at'], due_at,
         item['workstream_id'], item['sent_at']),
    )
    if not cursor.rowcount:
        return False
    cursor.execute(
        """UPDATE prospectingleads SET pipeline_status='contacted',
               last_contact_at=%s, last_contact_channel=%s, next_action_at=%s, updated_at=NOW()
           WHERE id=%s AND (last_contact_at IS NULL OR last_contact_at<=%s)""",
        (item['sent_at'], item['channel'], due_at, item['lead_id'], item['sent_at']),
    )
    from services.outreach_yougile_sync_service import enqueue_touch_sent_projection
    from services.outreach_campaign_service import record_campaign_event

    projected = enqueue_touch_sent_projection(cursor, queue_id=queue_id)
    record_campaign_event(
        cursor, str(item['campaign_id']), 'sent_actions_scheduled',
        actor_id=None, touch_id=str(item['touch_id']),
        reason_code='VERIFIED_NATIVE_SEND_PLUS_FOUR_DAYS',
        payload={'queue_id': queue_id, 'provider_message_id': item['provider_message_id'],
                 'next_action_at': due_at.isoformat(), 'yougile_outbox_enqueued': projected},
    )
    return True
