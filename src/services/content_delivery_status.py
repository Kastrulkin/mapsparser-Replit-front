"""Read-only projection of the existing bot receipts; never publication proof."""
import json


def delivery_status(metadata):
    if isinstance(metadata, str):
        try:
            metadata = json.loads(metadata)
        except (ValueError, TypeError):
            metadata = {}
    handoff = metadata.get('staff_handoff') if isinstance(metadata, dict) else {}
    deliveries = handoff.get('telegram_deliveries') if isinstance(handoff, dict) else {}
    receipts = [value for value in (deliveries or {}).values() if isinstance(value, dict)] if isinstance(deliveries, dict) else []
    if not receipts:
        return 'not_sent'
    states = [
        part.get('status') for receipt in receipts
        if isinstance(receipt.get('parts'), dict)
        for part in receipt['parts'].values() if isinstance(part, dict)
    ]
    if any(state in ('attempting', 'uncertain') for state in states):
        return 'needs_reconciliation'
    # A part receipt (e.g. photo) does not confirm the entire handoff.
    if all(receipt.get('sent_at') for receipt in receipts):
        return 'delivered'
    if any(receipt.get('sent_at') for receipt in receipts):
        return 'needs_reconciliation'
    if 'not_sent' in states:
        return 'failed'
    if 'sent' in states:
        return 'needs_reconciliation'
    return 'not_sent'
