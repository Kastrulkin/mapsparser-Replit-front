"""One-time credit purchases; provider callbacks never change subscriptions."""
import json
import os
import uuid
from billing_constants import CREDIT_PACKAGES
from decimal import Decimal


def credit_packages():
    """Prices must be configured explicitly before a package can be sold."""
    configured = json.loads(os.environ['LOCALOS_CREDIT_PACKAGES']) if 'LOCALOS_CREDIT_PACKAGES' in os.environ else CREDIT_PACKAGES
    packages = {}
    for key, value in configured.items():
        credits = value.get('credits')
        if type(credits) is not int or credits <= 0:
            raise ValueError('Credit package must contain a positive integer credits value')
        prices = {currency: Decimal(str(amount)) for currency, amount in value.get('prices', {}).items()}
        if not prices or any(currency not in {'RUB', 'USD'} or not amount.is_finite() or amount <= 0 or amount != amount.quantize(Decimal('0.01')) for currency, amount in prices.items()):
            raise ValueError('Invalid credit package price')
        packages[key] = {'credits': credits, 'prices': prices}
    return packages


def apply_credit_purchase(cursor, *, payment_id, metadata, amount, currency):
    """Lock the balance and deduplicate the grant in the caller's transaction."""
    # Snapshot comes from our server-created, provider-verified payment metadata.
    # Honor paid invoices even if the catalogue changes while checkout is open.
    snapshot = metadata.get('credit_count')
    if snapshot is not None:
        if not str(snapshot).isdigit() or int(snapshot) <= 0:
            raise ValueError('Invalid credit snapshot')
        package = {'credits': int(snapshot), 'prices': {metadata.get('credit_currency'): Decimal(str(metadata.get('credit_amount')))}}
    else:
        package = credit_packages().get(metadata.get('package_id'))
    if not package or currency not in package['prices'] or Decimal(str(amount)) != package['prices'][currency]:
        raise ValueError('Credit payment amount/currency mismatch')
    user_id = str(metadata.get('credit_user_id') or '')
    if not payment_id or not user_id:
        raise ValueError('Missing credit payment identity')
    cursor.execute('SELECT id FROM users WHERE id = %s FOR NO KEY UPDATE', (user_id,))
    if not cursor.fetchone():
        raise ValueError('Credit owner not found')
    external_id = 'credit_purchase:' + payment_id
    cursor.execute('SELECT id FROM credit_ledger WHERE external_id = %s AND reason = %s', (external_id, 'credit_purchase'))
    if cursor.fetchone():
        return {'deduplicated': True}
    cursor.execute('UPDATE users SET credits_balance = credits_balance + %s, updated_at = CURRENT_TIMESTAMP WHERE id = %s', (package['credits'], user_id))
    cursor.execute('INSERT INTO credit_ledger (id, user_id, delta, reason, external_id, created_at) VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP)', (str(uuid.uuid4()), user_id, package['credits'], 'credit_purchase', external_id))
    return {'credits_added': package['credits']}
