import pytest
from services.credit_topup import apply_credit_purchase, credit_packages
from subscription_manager import get_allowed_content_plan_horizons


class Cursor:
    def __init__(self):
        self.balance = 17
        self.ledger = set()
        self.row = None
        self.queries = []

    def execute(self, query, params):
        self.queries.append(query)
        if query.startswith('SELECT id FROM users'):
            self.row = {'id': params[0]}
        elif query.startswith('SELECT id FROM credit_ledger'):
            self.row = {'id': 'existing'} if params[0] in self.ledger else None
        elif query.startswith('UPDATE users'):
            self.balance += params[0]
        elif query.startswith('INSERT INTO credit_ledger'):
            self.ledger.add(params[-1])

    def fetchone(self):
        return self.row


def test_purchase_adds_credits_once_and_preserves_subscription():
    cursor = Cursor()
    args = dict(payment_id='yookassa:payment-1', metadata={'package_id': 'credits_1000', 'credit_user_id': 'owner'}, amount='5000.00', currency='RUB')
    assert apply_credit_purchase(cursor, **args) == {'credits_added': 1000}
    assert apply_credit_purchase(cursor, **args) == {'deduplicated': True}
    assert cursor.balance == 1017
    assert not any('subscriptions' in query for query in cursor.queries)


@pytest.mark.parametrize('amount,currency', [('1.00', 'RUB'), ('5000.00', 'USD'), ('5000.01', 'RUB')])
def test_payment_price_and_currency_are_verified_before_grant(amount, currency):
    cursor = Cursor()
    with pytest.raises(ValueError):
        apply_credit_purchase(cursor, payment_id='payment', metadata={'package_id': 'credits_1000', 'credit_user_id': 'owner'}, amount=amount, currency=currency)
    assert cursor.balance == 17
    assert not cursor.queries


def test_package_catalog_contains_approved_offer(monkeypatch):
    monkeypatch.delenv('LOCALOS_CREDIT_PACKAGES', raising=False)
    assert credit_packages()['credits_1000']['credits'] == 1000
    assert str(credit_packages()['credits_1000']['prices']['RUB']) == '5000.00'


@pytest.mark.parametrize('tier', ['starter', 'professional', 'concierge'])
def test_all_active_plans_allow_long_content_plans(monkeypatch, tier):
    monkeypatch.setattr('subscription_manager.get_subscription_access', lambda _: {'is_paid': True, 'tier': tier, 'status': 'active'})
    assert get_allowed_content_plan_horizons('business') == [14, 30, 60, 90]


def test_credit_checkout_requires_authentication(monkeypatch):
    from flask import Flask
    import yookassa_integration as billing
    app = Flask(__name__)
    app.register_blueprint(billing.billing_bp)
    monkeypatch.setattr(billing, '_require_auth', lambda: None)
    response = app.test_client().post('/api/billing/credits/checkout', json={'package_id': 'credits_1000'})
    assert response.status_code == 401


def test_credit_checkout_rejects_non_owner_before_creating_payment(monkeypatch):
    from flask import Flask
    import yookassa_integration as billing
    from types import SimpleNamespace
    cursor = Cursor()
    cursor.execute = lambda *_: None
    cursor.row = {'owner_id': 'owner'}
    app = Flask(__name__)
    app.register_blueprint(billing.billing_bp)
    monkeypatch.setattr(billing, '_require_auth', lambda: {'user_id': 'employee'})
    monkeypatch.setattr(billing, 'DatabaseManager', lambda: SimpleNamespace(conn=SimpleNamespace(cursor=lambda: cursor), close=lambda: None))
    response = app.test_client().post('/api/billing/credits/checkout', json={'package_id': 'credits_1000', 'business_id': 'business'})
    assert response.status_code == 403


def test_paid_invoice_keeps_its_credit_and_price_snapshot_after_catalog_changes(monkeypatch):
    monkeypatch.setenv('LOCALOS_CREDIT_PACKAGES', '{}')
    cursor = Cursor()
    result = apply_credit_purchase(cursor, payment_id='yookassa:old-price', metadata={'package_id': 'credits_1000', 'credit_user_id': 'owner', 'credit_count': '1000', 'credit_amount': '5000.00', 'credit_currency': 'RUB'}, amount='5000.00', currency='RUB')
    assert result == {'credits_added': 1000}
    assert cursor.balance == 1017


def test_renewal_adds_monthly_credits_without_erasing_a_purchase():
    import yookassa_integration as billing
    cursor = Cursor()
    billing._set_user_credits(cursor, user_id='owner', subscription_id='sub', tariff_id='starter_monthly', payment_id='renewal', period_start=None, period_end=None)
    assert cursor.balance == 257


@pytest.mark.parametrize('event,status,expected_status,expected_balance', [
    ('payment.succeeded', 'succeeded', 200, 1017),
    ('payment.canceled', 'canceled', 200, 17),
    ('payment.succeeded', 'pending', 500, 17),
])
def test_webhook_grants_only_provider_confirmed_success(monkeypatch, event, status, expected_status, expected_balance):
    from flask import Flask
    from types import SimpleNamespace
    import yookassa_integration as billing
    cursor = Cursor()
    cursor.rowcount = 1
    connection = SimpleNamespace(cursor=lambda: cursor, commit=lambda: None, rollback=lambda: None)
    monkeypatch.setattr(billing, 'DatabaseManager', lambda: SimpleNamespace(conn=connection, close=lambda: None))
    payment = {'id': 'payment-1', 'status': status, 'amount': {'value': '5000.00', 'currency': 'RUB'}, 'metadata': {'kind': 'credit_purchase', 'package_id': 'credits_1000', 'credit_user_id': 'owner'}}
    monkeypatch.setattr(billing, 'YooKassaClient', lambda: SimpleNamespace(configured=lambda: True, get_payment=lambda _: payment))
    app = Flask(__name__)
    app.register_blueprint(billing.billing_bp)
    response = app.test_client().post('/api/yookassa/webhook', json={'event': event, 'object': {'id': 'payment-1'}})
    assert response.status_code == expected_status
    assert cursor.balance == expected_balance
