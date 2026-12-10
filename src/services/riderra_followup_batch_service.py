"""Sole-worker cohort coordinator for the approved Riderra follow-up package.

It creates no parallel dispatcher.  A call first claims at most three immutable
records for native history sync; only a later call, after the worker's fresh
receipt exists, builds and approves ordinary native campaigns for records that
still pass every existing gate.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from services.outreach_followup_service import (
    RIDERRA_AUTHORIZATION_REFERENCE,
    RIDERRA_PACKAGE_SHA256,
    _validated_riderra_manifest,
    load_riderra_followup_authorization,
)
from services.riderra_followup_sync_claim_service import create_sync_claim, active_sync_claim


# Native full-history sync plus paced provider dispatch must complete inside
# the fixed five-minute receipt TTL.  This package therefore uses a stricter
# three-record cohort than the generic bounded-claim maximum.
RIDERRA_FOLLOWUP_COHORT_SIZE = 3
RECOVERABLE_PREFLIGHT_REASONS = (
    'riderra_reply_preflight_unverified',
    'riderra_followup_daily_capacity_reached',
    'riderra_followup_reply_sync_cutoff_stale',
    'riderra_followup_capacity_snapshot_stale',
)


def _row(value: Any) -> dict[str, Any]:
    return dict(value) if value else {}


def _authorization(cursor: Any) -> dict[str, Any]:
    cursor.execute(
        """SELECT e.id,e.actor_id,e.payload_json,
                   COALESCE(u.is_active,FALSE) AND COALESCE(u.is_superadmin,FALSE) AS actor_authorized
              FROM outreach_sender_account_events e LEFT JOIN users u ON u.id=e.actor_id
             WHERE e.sender_account_id='5e9ce7db-44d1-49dc-9aed-b35ed7174089'::uuid
               AND e.event_type='permission_changed'
               AND e.payload_json->>'authorization_reference'=%s
             ORDER BY e.created_at DESC,e.id DESC LIMIT 1""",
        (RIDERRA_AUTHORIZATION_REFERENCE,),
    )
    authorization = _row(cursor.fetchone())
    # This is deliberately a second, profile-owned check: an event with the
    # old reference must not survive a later revoke/superseding permission.
    load_riderra_followup_authorization(cursor, str(authorization.get('id') or ''))
    _validated_riderra_manifest(authorization)
    return authorization


def _fresh_cohort_capacity_slots(cursor: Any, authorization_id: str) -> int | None:
    """Return today's pre-creation slots from the just-persisted native scan.

    Queues are the reservation ledger, so creating five and letting dispatch
    reject four would strand them as paused rows.  Read the same durable IMAP
    snapshot and queue accounting used by the final admission gate before
    creating a cohort at all.  ``None`` is deliberately fail-closed: a stale
    or malformed snapshot must not make a queue merely to discover quota.
    """
    from services.riderra_followup_capacity_service import riderra_followup_remaining_capacity
    try:
        decision = riderra_followup_remaining_capacity(
            cursor, sender_account_id='5e9ce7db-44d1-49dc-9aed-b35ed7174089',
            package_sha256=RIDERRA_PACKAGE_SHA256,
            authorization_id=authorization_id,
            max_cohort_size=RIDERRA_FOLLOWUP_COHORT_SIZE,
        )
    except Exception:
        return None
    if not decision.get('allowed'):
        # A valid zero-headroom decision is distinct from a missing/stale
        # snapshot.  Both create no queues, but only the latter is a fault.
        return 0 if decision.get('reason_code') == 'riderra_followup_daily_capacity_reached' else None
    return int(decision.get('remaining') or 0)


def claim_next_batch(cursor: Any) -> dict[str, Any]:
    """Claim the next eligible three records for reply-sync only, never send."""
    authorization = _authorization(cursor)
    from services.riderra_followup_progress_service import unavailable_record_ids
    unavailable = unavailable_record_ids(cursor, str(authorization['id']))
    if active_sync_claim(cursor, '5e9ce7db-44d1-49dc-9aed-b35ed7174089'):
        return {'status': 'claim_active'}
    # Never begin another cohort while an earlier approved package row is still
    # active or uncertain, even if its short-lived claim itself expired.
    cursor.execute(
        """SELECT c.policy_json->>'riderra_followup_record_id' AS record_id
              FROM outreachsendqueue q JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
             JOIN outreach_campaigns c ON c.id=t.campaign_id
            WHERE c.policy_json->>'approval_mode'='riderra_followup'
              AND c.policy_json->>'riderra_followup_package_sha256'=%s
              AND (q.delivery_status IN ('queued','reserved','sending','unknown','retry')
                   OR lower(COALESCE(q.error_text,'')) LIKE '%%send_uncertain%%') LIMIT 1""",
        (RIDERRA_PACKAGE_SHA256,),
    )
    if cursor.fetchone():
        return {'status': 'prior_package_delivery_unresolved'}
    # Paused preflight rows are recoverable only through the same-queue path
    # after a fresh native receipt.  Do not start a new claim ahead of them.
    cursor.execute(
        """SELECT c.policy_json->>'riderra_followup_record_id' AS record_id FROM outreachsendqueue q JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
             JOIN outreach_campaigns c ON c.id=t.campaign_id
            WHERE c.policy_json->>'approval_mode'='riderra_followup'
              AND c.policy_json->>'riderra_followup_package_sha256'=%s
              AND c.status='paused' AND t.status='paused'
              AND q.delivery_status='paused'
              AND q.error_text = ANY(%s)
            ORDER BY q.updated_at LIMIT %s""",
        (RIDERRA_PACKAGE_SHA256, list(RECOVERABLE_PREFLIGHT_REASONS), RIDERRA_FOLLOWUP_COHORT_SIZE),
    )
    paused_record_ids = [str(_row(row).get('record_id') or '') for row in cursor.fetchall()]
    paused_record_ids = [record_id for record_id in paused_record_ids if record_id]
    if paused_record_ids:
        claim = create_sync_claim(
            cursor, actor_id=str(authorization['actor_id']),
            authorization_event_id=str(authorization['id']), record_ids=paused_record_ids,
        )
        return {'status': 'paused_claimed_for_native_history_sync', **claim}
    manifest, records = _validated_riderra_manifest(authorization)
    pending: list[str] = []
    for record in records:
        record_id = str(record['record_id'])
        if record_id in unavailable:
            continue
        cursor.execute(
            """SELECT 1 FROM outreachsendqueue q JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
                 JOIN outreach_campaigns c ON c.id=t.campaign_id
                WHERE c.policy_json->>'approval_mode'='riderra_followup'
                  AND c.policy_json->>'riderra_followup_package_sha256'=%s
                  AND c.policy_json->>'riderra_followup_record_id'=%s
                LIMIT 1""",
            (RIDERRA_PACKAGE_SHA256, record_id),
        )
        if not cursor.fetchone():
            pending.append(record_id)
        if len(pending) == RIDERRA_FOLLOWUP_COHORT_SIZE:
            break
    if not pending:
        return {'status': 'complete_or_waiting'}
    claim = create_sync_claim(
        cursor, actor_id=str(authorization['actor_id']),
        authorization_event_id=str(authorization['id']), record_ids=pending,
    )
    return {'status': 'claimed_for_native_history_sync', **claim}


def build_claimed_after_fresh_sync(cursor: Any) -> dict[str, Any]:
    """Create normal native campaigns only after a current claim receipt.

    Records without a previously imported provider receipt simply remain
    unqueued.  They are not guessed, readdressed, or granted a synthetic send.
    """
    claim = active_sync_claim(cursor, '5e9ce7db-44d1-49dc-9aed-b35ed7174089')
    if not claim:
        return {'status': 'no_active_claim', 'created': [], 'blocked': []}
    authorization = _authorization(cursor)
    # One native Sent-day observation belongs to this bounded cohort.  The
    # later per-row capacity guard consumes this same durable snapshot.
    cursor.execute("SELECT * FROM outreach_sender_accounts WHERE id='5e9ce7db-44d1-49dc-9aed-b35ed7174089'::uuid")
    sender = _row(cursor.fetchone())
    try:
        from services.riderra_followup_usage_snapshot_service import collect_and_persist_riderra_followup_usage_snapshot
        collect_and_persist_riderra_followup_usage_snapshot(
            cursor, sender, package_sha256=RIDERRA_PACKAGE_SHA256,
            authorization_id=str(authorization['id']),
        )
    except Exception as exc:
        return {'status': 'capacity_snapshot_unavailable', 'created': [], 'blocked': [{'reason': type(exc).__name__}]}
    slots = _fresh_cohort_capacity_slots(cursor, str(authorization['id']))
    if slots is None:
        return {'status': 'capacity_snapshot_unavailable', 'created': [], 'blocked': []}
    if slots == 0:
        # Do not consume a record or create a future-day queue.  The expiring
        # sync claim simply permits a fresh native scan and new bounded claim
        # on the next Moscow day.
        return {'status': 'awaiting_capacity_next_moscow_day', 'created': [], 'blocked': []}
    manifest, records = _validated_riderra_manifest(authorization)
    by_id = {str(record['record_id']): record for record in records}
    cursor.execute(
        """SELECT id,payload_json FROM outreach_sender_account_events
             WHERE sender_account_id='5e9ce7db-44d1-49dc-9aed-b35ed7174089'::uuid
               AND event_type='reply_sync_succeeded'
             ORDER BY created_at DESC,id DESC LIMIT 1"""
    )
    receipt_event = _row(cursor.fetchone())
    sync_receipt = receipt_event.get('payload_json') or {}
    cutoff = sync_receipt.get('covered_through')
    if not cutoff:
        return {'status': 'fresh_history_receipt_missing', 'created': [], 'blocked': []}
    created, blocked = [], []
    from services.riderra_followup_progress_service import record_record_hold
    from services.outreach_campaign_service import build_preview, persist_preview, approve_campaign_by_riderra_followup
    for record_id in claim['record_ids'][:slots]:
        record = by_id[str(record_id)]
        cursor.execute(
            """SELECT reconciled.id FROM lead_timeline_events reconciled
                WHERE reconciled.workstream_id=%s AND reconciled.event_type='history_reconciled'
                  AND reconciled.payload_json->>'kind' IN ('gmail_sent_header_receipt_v1','riderra_gmail_sent_header_receipt_v1','riderra_native_imap_sent_primary_receipt_v1')
                  AND reconciled.payload_json->>'recipient'=%s
                  AND reconciled.payload_json->>'rfc_message_id'=%s
                ORDER BY reconciled.created_at DESC LIMIT 1""",
            (record['workstream_id'], record.get('previous_recipient') or record['to'], record['in_reply_to']),
        )
        evidence = _row(cursor.fetchone())
        if not evidence:
            record_record_hold(cursor, authorization_id=str(authorization['id']),
                               actor_id=str(authorization['actor_id']), record_id=record_id,
                               reason_code='provider_receipt_not_imported')
            blocked.append({'record_id': record_id, 'reason': 'provider_receipt_not_imported'})
            continue
        cursor.execute(
            """SELECT provider_event_id FROM outreach_inbound_events
                WHERE lead_id=%s AND channel='email' AND occurred_at >= %s
                  AND classification IN ('auto_reply','out_of_office','automatic_reply')""",
            (record['lead_id'], record['original_sent_at']),
        )
        reviewed_auto_ids = [str(row['provider_event_id']) for row in cursor.fetchall()
                             if _row(row).get('provider_event_id')]
        now = datetime.now(timezone.utc).isoformat()
        # Frozen raw records intentionally retain no mutable replacement
        # contact id.  The protected manifest resolution is the only source
        # for Avanti's audited old-route -> new-route replacement.
        resolution = ((manifest.get('route_resolutions') or {}).get(record_id) or {})
        contact_point_id = (resolution.get('contact_point_id')
                            if record_id == '1dbe84c8-b0c0-4a7d-a542-2fd233d52b78'
                            else record.get('selected_contact_point_id'))
        request = {
            'version': 'riderra_email_followup_v1', 'requested_by': str(authorization['actor_id']),
            'reviewed_at': now, 'reply_sync_cutoff_at': cutoff,
            'body_sha256': record['body_sha256'], 'subject': record['reply_subject'],
            'contact_point_id': contact_point_id,
            'previous_receipt_event_id': str(evidence['id']),
            'package_sha256': RIDERRA_PACKAGE_SHA256,
            'authorization_reference': RIDERRA_AUTHORIZATION_REFERENCE,
            'approval_event_id': str(authorization['id']), 'package_record_id': record_id,
            'reviewed_inbound_ids': reviewed_auto_ids,
            'reply_context': {'sender': record['from'], 'recipient': record['to'],
                              'in_reply_to': record['in_reply_to'], 'references': record['references']},
        }
        cursor.execute('SAVEPOINT riderra_followup_record')
        try:
            from services.riderra_followup_failure_review_service import collect_reviewed_prior_failure_ids
            request['reviewed_failure_event_ids'] = collect_reviewed_prior_failure_ids(cursor, record)
            cursor.execute('SELECT lifecycle_status,status_reason FROM lead_workstreams WHERE id=%s',
                           (record['workstream_id'],))
            current_state = _row(cursor.fetchone())
            if (current_state.get('lifecycle_status') == 'needs_attention'
                    and current_state.get('status_reason') == 'prior_inbound_requires_review'):
                from services.riderra_followup_autoattention_service import reconcile_autoattention_records
                reconcile_autoattention_records(
                    cursor, authorization_id=str(authorization['id']),
                    actor_id=str(authorization['actor_id']), record_ids=[record_id],
                    native_receipt_event_id=str(receipt_event['id']),
                )
            preview = build_preview(cursor, record['workstream_id'],
                sequence=[{'channel': 'email', 'day_offset': 0, 'angle': 'proof', 'skip_if_unavailable': False}],
                touch_overrides=[{'sequence_index': 0, 'text': record['body'], 'subject': record['reply_subject']}],
                followup_request=request, preserve_manual_text=True)
            persisted = persist_preview(cursor, preview, user_id=str(authorization['actor_id']))
            approve_campaign_by_riderra_followup(cursor, persisted['id'])
            cursor.execute('RELEASE SAVEPOINT riderra_followup_record')
            created.append({'record_id': record_id, 'campaign_id': persisted['id']})
        except Exception as exc:
            cursor.execute('ROLLBACK TO SAVEPOINT riderra_followup_record')
            cursor.execute('RELEASE SAVEPOINT riderra_followup_record')
            record_record_hold(cursor, authorization_id=str(authorization['id']),
                               actor_id=str(authorization['actor_id']), record_id=record_id,
                               reason_code=str(exc).split(':', 1)[0])
            blocked.append({'record_id': record_id, 'reason': str(exc)[:180]})
    return {'status': 'processed_claim', 'created': created, 'blocked': blocked}


def recover_paused_cohort_after_fresh_sync(cursor: Any) -> dict[str, Any]:
    """Prioritize never-dispatched paused rows over new package records."""
    from services.outreach_followup_service import recover_paused_riderra_followup
    authorization = _authorization(cursor)
    cursor.execute(
        """SELECT c.id,c.policy_json FROM outreach_campaigns c
             JOIN outreach_campaign_touches t ON t.campaign_id=c.id
             JOIN outreachsendqueue q ON q.campaign_touch_id=t.id
            WHERE c.policy_json->>'approval_mode'='riderra_followup'
              AND c.policy_json->>'riderra_followup_package_sha256'=%s
              AND c.status='paused' AND t.status='paused'
              AND q.delivery_status='paused'
              AND q.error_text = ANY(%s)
              AND q.sent_at IS NULL AND q.provider_message_id IS NULL
              AND q.dispatch_started_at IS NOT NULL
              AND q.preflight_at IS NOT NULL AND q.preflight_at >= q.dispatch_started_at
              AND NOT (lower(COALESCE(q.error_text,'')) LIKE '%%unknown%%')
              AND EXISTS (
                  SELECT 1 FROM outreach_campaign_events event
                   WHERE event.campaign_id=c.id AND event.touch_id=t.id
                     AND event.event_type='touch_preflight_blocked'
                     AND event.reason_code=q.error_text
                     AND event.created_at >= q.dispatch_started_at
              )
            ORDER BY q.updated_at LIMIT %s FOR UPDATE OF c,t,q""",
        (RIDERRA_PACKAGE_SHA256, list(RECOVERABLE_PREFLIGHT_REASONS), RIDERRA_FOLLOWUP_COHORT_SIZE),
    )
    rows = [_row(row) for row in cursor.fetchall()]
    if not rows:
        return {'status': 'no_paused_recovery', 'recovered': [], 'blocked': []}
    # A recovered queue re-enters native dispatch without visiting the normal
    # new-campaign builder, which is ordinarily where the fresh Sent-folder
    # snapshot is created.  Persist one new native-only observation before
    # changing either paused queue; stale quota data must fail closed.
    cursor.execute("SELECT * FROM outreach_sender_accounts WHERE id='5e9ce7db-44d1-49dc-9aed-b35ed7174089'::uuid")
    sender = _row(cursor.fetchone())
    try:
        from services.riderra_followup_usage_snapshot_service import collect_and_persist_riderra_followup_usage_snapshot
        collect_and_persist_riderra_followup_usage_snapshot(
            cursor, sender, package_sha256=RIDERRA_PACKAGE_SHA256,
            authorization_id=str(authorization['id']),
        )
    except Exception as exc:
        return {'status': 'paused_recovery_capacity_snapshot_unavailable',
                'recovered': [], 'blocked': [{'reason': type(exc).__name__}]}
    cursor.execute("""SELECT payload_json FROM outreach_sender_account_events WHERE sender_account_id='5e9ce7db-44d1-49dc-9aed-b35ed7174089'::uuid AND event_type='reply_sync_succeeded' ORDER BY created_at DESC,id DESC LIMIT 1""")
    cutoff = (_row(cursor.fetchone()).get('payload_json') or {}).get('covered_through')
    recovered, blocked = [], []
    for row in rows:
        request = dict((row.get('policy_json') or {}).get('followup_context') or {})
        if not cutoff or not request:
            blocked.append({'campaign_id': str(row['id']), 'reason': 'fresh_history_receipt_missing'})
            continue
        request.update({'reviewed_at': datetime.now(timezone.utc).isoformat(),
                        'reply_sync_cutoff_at': cutoff,
                        'requested_by': str(authorization['actor_id']),
                        'approval_event_id': str(authorization['id'])})
        cursor.execute('SAVEPOINT riderra_followup_paused_record')
        try:
            result = recover_paused_riderra_followup(cursor, row['id'], request,
                                                      user_id=str(authorization['actor_id']))
            cursor.execute('RELEASE SAVEPOINT riderra_followup_paused_record')
            recovered.append(result)
        except Exception as exc:
            cursor.execute('ROLLBACK TO SAVEPOINT riderra_followup_paused_record')
            cursor.execute('RELEASE SAVEPOINT riderra_followup_paused_record')
            blocked.append({'campaign_id': str(row['id']), 'reason': str(exc)[:180]})
    return {'status': 'paused_recovery_processed', 'recovered': recovered, 'blocked': blocked}
