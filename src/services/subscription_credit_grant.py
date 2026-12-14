"""Transaction-scoped, replay-safe grants in the existing credit ledger."""
import uuid


def period_credit_exists(cursor, *, user_id: str, external_id: str) -> bool:
    cursor.execute(
        "SELECT id FROM credit_ledger WHERE external_id = %s AND user_id = %s AND reason = 'period_refresh' LIMIT 1",
        (external_id, user_id),
    )
    return bool(cursor.fetchone())


def grant_period_credits(cursor, *, user_id: str, subscription_id: str, credits: int,
                         external_id: str, period_start=None, period_end=None) -> bool:
    if not external_id or type(credits) is not int or credits <= 0:
        raise ValueError('A credit grant requires a payment ID and positive credit allowance')
    cursor.execute('SELECT id FROM users WHERE id = %s FOR NO KEY UPDATE', (user_id,))
    if not cursor.fetchone():
        raise ValueError('Credit owner not found')
    if period_credit_exists(cursor, user_id=user_id, external_id=external_id):
        return False
    cursor.execute(
        'UPDATE users SET credits_balance = credits_balance + %s, updated_at = CURRENT_TIMESTAMP WHERE id = %s',
        (credits, user_id),
    )
    cursor.execute(
        '''INSERT INTO credit_ledger
           (id, user_id, subscription_id, delta, reason, period_start, period_end, external_id, created_at)
           VALUES (%s, %s, %s, %s, 'period_refresh', %s, %s, %s, CURRENT_TIMESTAMP)''',
        (str(uuid.uuid4()), user_id, subscription_id, credits, period_start, period_end, external_id),
    )
    return True
