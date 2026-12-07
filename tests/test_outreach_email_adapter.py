from datetime import datetime, timezone
from email import policy
import imaplib
import json
import smtplib
import ssl
import traceback

import pytest

from services.outreach_campaign_service import channel_availability
from services.outreach_email_adapter import (
    EMAIL_CREDENTIAL_PREFIX,
    EmailAdapterError,
    email_error_public_details,
    encrypt_mailbox_config,
    load_mailbox_config,
    normalize_mailbox_config,
    preflight_mailbox,
    public_mail_host_addresses,
    send_email,
)
from services.outreach_email_reply_service import _match_queue_item


class _Cursor:
    def __init__(self, rows):
        self.rows = rows

    def execute(self, _query, _params):
        return None

    def fetchall(self):
        return self.rows


def _preflight_config():
    return {
        "email": "founder@example.org",
        "display_name": "Founder",
        "username": "founder@example.org",
        "password": "safe-test-password",
        "smtp_host": "smtp.example.org",
        "smtp_port": 465,
        "smtp_security": "ssl",
        "imap_host": "imap.example.org",
        "imap_port": 993,
        "imap_security": "ssl",
        "imap_folder": "INBOX",
    }


def test_preflight_reports_safe_smtp_auth_stage_and_numeric_status(monkeypatch):
    provider_secret = "provider-secret-must-not-leak"

    class RejectingSmtp:
        def __init__(self, *_args, **_kwargs):
            return None

        def login(self, _username, _password):
            raise smtplib.SMTPAuthenticationError(
                535,
                f"5.7.8 password rejected {provider_secret}".encode(),
            )

        def quit(self):
            return None

        def close(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.public_mail_host_addresses",
        lambda *_args, **_kwargs: [],
    )
    monkeypatch.setattr("services.outreach_email_adapter.smtplib.SMTP_SSL", RejectingSmtp)

    with pytest.raises(EmailAdapterError) as raised:
        preflight_mailbox(_preflight_config())

    public = email_error_public_details(raised.value)
    assert raised.value.code == "email_auth_invalid"
    assert public == {
        "stage": "smtp_auth",
        "provider_status": 535,
        "provider_reason": "authentication_rejected",
        "next_action": "Проверьте логин и пароль приложения в настройках почтового сервиса.",
    }
    assert "SMTP" in str(raised.value)
    assert provider_secret not in json.dumps(public, ensure_ascii=False)
    assert provider_secret not in str(raised.value)
    assert provider_secret not in "".join(traceback.format_exception(raised.value))


def test_preflight_keeps_auth_stage_but_classifies_login_timeout_as_transport(monkeypatch):
    provider_secret = "timeout-provider-secret"

    class TimingOutSmtp:
        def __init__(self, *_args, **_kwargs):
            return None

        def login(self, _username, _password):
            raise TimeoutError(f"login stalled {provider_secret}")

        def quit(self):
            return None

        def close(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.public_mail_host_addresses",
        lambda *_args, **_kwargs: [],
    )
    monkeypatch.setattr("services.outreach_email_adapter.smtplib.SMTP_SSL", TimingOutSmtp)

    with pytest.raises(EmailAdapterError) as raised:
        preflight_mailbox(_preflight_config())

    assert raised.value.code == "email_transport_failed"
    assert email_error_public_details(raised.value) == {
        "stage": "smtp_auth",
        "provider_reason": "connection_timeout",
        "next_action": "Проверьте SMTP-сервер, порт и режим защиты SSL/STARTTLS.",
    }
    assert provider_secret not in "".join(traceback.format_exception(raised.value))


def test_preflight_reports_imap_auth_only_after_smtp_succeeds(monkeypatch):
    calls = []

    class WorkingSmtp:
        def __init__(self, *_args, **_kwargs):
            calls.append("smtp_connect")

        def login(self, _username, _password):
            calls.append("smtp_auth")

        def quit(self):
            return None

    class RejectingImap:
        def __init__(self, *_args, **_kwargs):
            calls.append("imap_connect")

        def login(self, _username, _password):
            calls.append("imap_auth")
            raise imaplib.IMAP4.error("[AUTHENTICATIONFAILED] Invalid credentials")

        def logout(self):
            return None

        def shutdown(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.public_mail_host_addresses",
        lambda *_args, **_kwargs: [],
    )
    monkeypatch.setattr("services.outreach_email_adapter.smtplib.SMTP_SSL", WorkingSmtp)
    monkeypatch.setattr("services.outreach_email_adapter.imaplib.IMAP4_SSL", RejectingImap)

    with pytest.raises(EmailAdapterError) as raised:
        preflight_mailbox(_preflight_config())

    assert calls == ["smtp_connect", "smtp_auth", "imap_connect", "imap_auth"]
    assert email_error_public_details(raised.value) == {
        "stage": "imap_auth",
        "provider_reason": "authentication_rejected",
        "next_action": "Проверьте логин и пароль приложения в настройках почтового сервиса.",
    }
    assert str(raised.value) == "Сервер входящей почты отклонил вход (IMAP)."


def test_preflight_reports_tls_transport_without_raw_provider_text(monkeypatch):
    provider_secret = "tls-provider-secret"

    class BrokenTlsSmtp:
        def __init__(self, *_args, **_kwargs):
            raise ssl.SSLError(f"certificate failed {provider_secret}")

    monkeypatch.setattr(
        "services.outreach_email_adapter.public_mail_host_addresses",
        lambda *_args, **_kwargs: [],
    )
    monkeypatch.setattr("services.outreach_email_adapter.smtplib.SMTP_SSL", BrokenTlsSmtp)

    with pytest.raises(EmailAdapterError) as raised:
        preflight_mailbox(_preflight_config())

    public = email_error_public_details(raised.value)
    assert raised.value.code == "email_transport_failed"
    assert public["stage"] == "smtp_connect"
    assert public["provider_reason"] == "tls_failed"
    assert public["next_action"] == "Проверьте SMTP-сервер, порт и режим защиты SSL/STARTTLS."
    assert provider_secret not in json.dumps(public, ensure_ascii=False)
    assert provider_secret not in str(raised.value)
    assert provider_secret not in "".join(traceback.format_exception(raised.value))


def test_preflight_reports_imap_folder_stage_without_provider_payload(monkeypatch):
    class WorkingSmtp:
        def __init__(self, *_args, **_kwargs):
            return None

        def login(self, _username, _password):
            return None

        def quit(self):
            return None

    class MissingInboxImap:
        def __init__(self, *_args, **_kwargs):
            return None

        def login(self, _username, _password):
            return None

        def select(self, _folder, readonly=False):
            assert readonly is True
            return "NO", [b"private provider explanation"]

        def logout(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.public_mail_host_addresses",
        lambda *_args, **_kwargs: [],
    )
    monkeypatch.setattr("services.outreach_email_adapter.smtplib.SMTP_SSL", WorkingSmtp)
    monkeypatch.setattr("services.outreach_email_adapter.imaplib.IMAP4_SSL", MissingInboxImap)

    with pytest.raises(EmailAdapterError) as raised:
        preflight_mailbox(_preflight_config())

    public = email_error_public_details(raised.value)
    assert raised.value.code == "email_imap_folder_unavailable"
    assert public == {
        "stage": "imap_folder",
        "provider_reason": "folder_unavailable",
        "next_action": "Проверьте, что IMAP включён и папка INBOX доступна.",
    }
    assert "private provider explanation" not in json.dumps(public, ensure_ascii=False)


def test_email_preflight_endpoint_returns_only_allowlisted_diagnostics(monkeypatch):
    from flask import Flask
    from api import outreach_campaign_api

    provider_secret = "raw-provider-secret"

    class Connection:
        def cursor(self, **_kwargs):
            return object()

        def close(self):
            return None

    monkeypatch.setattr(
        outreach_campaign_api,
        "_require_auth",
        lambda: ({"user_id": "user-1"}, None),
    )
    monkeypatch.setattr(
        outreach_campaign_api,
        "_sender_scope",
        lambda *_args, **_kwargs: ("platform", None),
    )
    monkeypatch.setattr(outreach_campaign_api, "get_db_connection", Connection)
    monkeypatch.setattr(
        outreach_campaign_api,
        "preflight_mailbox",
        lambda _config: (_ for _ in ()).throw(EmailAdapterError(
            "email_auth_invalid",
            "Сервер отправки отклонил вход (SMTP).",
            stage="smtp_auth",
            provider_status=535,
            provider_reason="authentication_rejected",
        )),
    )
    app = Flask(__name__)
    app.register_blueprint(outreach_campaign_api.outreach_campaign_bp)

    response = app.test_client().post(
        "/api/outreach/sender-accounts/email/preflight",
        json={"scope_type": "platform", "mailbox": _preflight_config()},
    )

    assert response.status_code == 422
    payload = response.get_json()
    assert payload == {
        "success": False,
        "error": "Сервер отправки отклонил вход (SMTP).",
        "reason_code": "email_auth_invalid",
        "messages_sent": 0,
        "stage": "smtp_auth",
        "provider_status": 535,
        "provider_reason": "authentication_rejected",
        "next_action": "Проверьте логин и пароль приложения в настройках почтового сервиса.",
    }
    assert provider_secret not in response.get_data(as_text=True)


def test_mailbox_config_requires_smtp_imap_and_does_not_guess_credentials():
    config = normalize_mailbox_config({
        "email": " Founder@Пример.РФ ",
        "password": "secret",
        "smtp_host": "smtp.example.org",
        "imap_host": "imap.example.org",
    })

    assert config["email"] == "founder@xn--e1afmkfd.xn--p1ai"
    assert config["username"] == config["email"]
    assert config["smtp_security"] == "starttls"
    assert config["imap_security"] == "ssl"

    with pytest.raises(ValueError, match="mailbox_credentials_required"):
        normalize_mailbox_config({
            "email": "founder@example.org",
            "smtp_host": "smtp.example.org",
            "imap_host": "imap.example.org",
        })


def test_mailbox_credentials_use_dedicated_versioned_encryption(monkeypatch):
    monkeypatch.setenv("OUTREACH_EMAIL_SECRET_KEY", "a-secure-outreach-email-key-with-more-than-32-characters")
    config = normalize_mailbox_config({
        "email": "founder@example.org",
        "display_name": "Founder",
        "password": "secret-password",
        "smtp_host": "smtp.example.org",
        "imap_host": "imap.example.org",
    })

    encrypted = encrypt_mailbox_config(config)
    restored = load_mailbox_config({"auth_data_encrypted": encrypted})

    assert encrypted.startswith(EMAIL_CREDENTIAL_PREFIX)
    assert "secret-password" not in encrypted
    assert restored == config


def test_mailbox_encryption_requires_dedicated_secret(monkeypatch):
    monkeypatch.delenv("OUTREACH_EMAIL_SECRET_KEY", raising=False)
    config = normalize_mailbox_config({
        "email": "founder@example.org",
        "password": "secret-password",
        "smtp_host": "smtp.example.org",
        "imap_host": "imap.example.org",
    })

    with pytest.raises(EmailAdapterError) as raised:
        encrypt_mailbox_config(config)

    assert raised.value.code == "outreach_email_secret_missing"


def test_mail_host_guard_rejects_private_resolution(monkeypatch):
    monkeypatch.setattr(
        "services.outreach_email_adapter.socket.getaddrinfo",
        lambda *_args, **_kwargs: [(2, 1, 6, "", ("127.0.0.1", 465))],
    )

    with pytest.raises(EmailAdapterError) as raised:
        public_mail_host_addresses("smtp.example.org", 465)

    assert raised.value.code == "mail_host_not_public"


def test_native_email_send_uses_concrete_sender_and_message_id(monkeypatch):
    sent_messages = []

    class FakeSmtp:
        def send_message(self, message, **_kwargs):
            sent_messages.append(message)
            return {}

        def quit(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.load_mailbox_config",
        lambda _sender: {
            "email": "founder@example.org",
            "display_name": "Founder",
            "username": "founder@example.org",
            "password": "secret",
            "smtp_host": "smtp.example.org",
            "smtp_port": 465,
            "smtp_security": "ssl",
            "imap_host": "imap.example.org",
            "imap_port": 993,
            "imap_security": "ssl",
            "imap_folder": "INBOX",
        },
    )
    monkeypatch.setattr(
        "services.outreach_email_adapter._smtp_connection",
        lambda _config, timeout: FakeSmtp(),
    )

    result = send_email(
        {"id": "sender-1"},
        recipient="lead@example.net",
        subject="Короткий вопрос",
        body="Персональное сообщение",
        idempotency_key="outreach:touch-1",
    )

    assert result["provider_name"] == "native_email"
    assert result["provider_account_id"] == "sender-1"
    assert result["provider_message_id"].startswith("<")
    assert sent_messages[0]["X-LocalOS-Idempotency-Key"] == "outreach:touch-1"
    assert "secret" not in sent_messages[0].as_string(policy=policy.default)


def test_native_email_applies_configured_label_after_successful_smtp(monkeypatch):
    class FakeSmtp:
        def send_message(self, _message, **_kwargs):
            return {}

        def quit(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.load_mailbox_config",
        lambda _sender: {
            "email": "localosgo@gmail.com",
            "display_name": "LocalOS",
            "username": "localosgo@gmail.com",
            "password": "secret",
            "smtp_host": "smtp.gmail.com",
            "smtp_port": 465,
            "smtp_security": "ssl",
            "imap_host": "imap.gmail.com",
            "imap_port": 993,
            "imap_security": "ssl",
            "imap_folder": "INBOX",
        },
    )
    monkeypatch.setattr("services.outreach_email_adapter._smtp_connection", lambda *_args, **_kwargs: FakeSmtp())
    labeled = []
    monkeypatch.setattr(
        "services.outreach_email_adapter._apply_gmail_sent_label",
        lambda _config, **kwargs: labeled.append(kwargs) or {"status": "labeled", "label": kwargs["label_name"]},
    )

    result = send_email(
        {"id": "sender-1", "capabilities_json": {"sent_label": "Localos"}},
        recipient="lead@example.net",
        subject="Тема",
        body="Текст",
        idempotency_key="outreach:touch-1",
    )

    assert result["success"] is True
    assert result["sent_label"] == {"status": "labeled", "label": "Localos"}
    assert labeled[0]["label_name"] == "Localos"
    assert labeled[0]["message_id"] == result["provider_message_id"]


def test_native_email_label_failure_does_not_turn_confirmed_send_into_retry(monkeypatch):
    class FakeSmtp:
        def send_message(self, _message, **_kwargs):
            return {}

        def quit(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.load_mailbox_config",
        lambda _sender: {
            "email": "localosgo@gmail.com",
            "display_name": "LocalOS",
            "username": "localosgo@gmail.com",
            "password": "secret",
            "smtp_host": "smtp.gmail.com",
            "smtp_port": 465,
            "smtp_security": "ssl",
            "imap_host": "imap.gmail.com",
            "imap_port": 993,
            "imap_security": "ssl",
            "imap_folder": "INBOX",
        },
    )
    monkeypatch.setattr("services.outreach_email_adapter._smtp_connection", lambda *_args, **_kwargs: FakeSmtp())
    monkeypatch.setattr(
        "services.outreach_email_adapter._apply_gmail_sent_label",
        lambda *_args, **_kwargs: (_ for _ in ()).throw(
            EmailAdapterError("email_sent_label_message_not_found", "not found")
        ),
    )

    result = send_email(
        {"id": "sender-1", "capabilities_json": {"sent_label": "Localos"}},
        recipient="lead@example.net",
        subject="Тема",
        body="Текст",
        idempotency_key="outreach:touch-1",
    )

    assert result["success"] is True
    assert result["sent_label"]["status"] == "warning"
    assert result["sent_label"]["reason_code"] == "email_sent_label_message_not_found"


def test_native_email_does_not_retry_when_transport_fails_after_send_started(monkeypatch):
    class AmbiguousSmtp:
        def send_message(self, _message, **_kwargs):
            raise TimeoutError("connection closed after DATA")

        def quit(self):
            return None

    monkeypatch.setattr(
        "services.outreach_email_adapter.load_mailbox_config",
        lambda _sender: {
            "email": "founder@example.org",
            "display_name": "Founder",
            "username": "founder@example.org",
            "password": "secret",
            "smtp_host": "smtp.example.org",
            "smtp_port": 465,
            "smtp_security": "ssl",
            "imap_host": "imap.example.org",
            "imap_port": 993,
            "imap_security": "ssl",
            "imap_folder": "INBOX",
        },
    )
    monkeypatch.setattr(
        "services.outreach_email_adapter._smtp_connection",
        lambda _config, timeout: AmbiguousSmtp(),
    )

    with pytest.raises(EmailAdapterError) as raised:
        send_email(
            {"id": "sender-1"},
            recipient="lead@example.net",
            subject="Короткий вопрос",
            body="Персональное сообщение",
            idempotency_key="outreach:touch-1",
        )

    assert raised.value.code == "email_send_uncertain"
    assert raised.value.retryable is False


def test_email_availability_requires_permission_direct_send_and_reply_sync():
    context = {
        "workstream_type": "client_partnership",
        "client_business_id": "business-1",
        "contacts": [{
            "id": "contact-1",
            "contact_type": "email",
            "value": "lead@example.net",
            "verification_status": "confirmed_source",
        }],
    }
    sender = {
        "id": "sender-1",
        "channel": "email",
        "status": "connected",
        "health_status": "healthy",
        "sender_outreach_enabled": True,
        "telegram_outreach_enabled": None,
        "capabilities_json": {"direct_send": True, "reply_sync": True},
    }

    ready = channel_availability(_Cursor([sender]), context)
    assert ready["email"]["status"] == "ready"

    sender["sender_outreach_enabled"] = False
    forbidden = channel_availability(_Cursor([sender]), context)
    assert forbidden["email"]["status"] == "permission_required"

    sender["sender_outreach_enabled"] = True
    sender["capabilities_json"]["reply_sync"] = False
    incomplete = channel_availability(_Cursor([sender]), context)
    assert incomplete["email"]["status"] == "adapter_unavailable"


def test_multiple_tenant_senders_require_explicit_selection():
    context = {
        "workstream_type": "client_partnership",
        "client_business_id": "business-1",
        "contacts": [{
            "id": "contact-1",
            "contact_type": "email",
            "value": "lead@example.net",
            "verification_status": "confirmed_source",
        }],
    }
    senders = [
        {
            "id": "sender-1",
            "channel": "email",
            "status": "connected",
            "health_status": "healthy",
            "sender_identity": "first@example.org",
            "sender_outreach_enabled": True,
            "capabilities_json": {"direct_send": True, "reply_sync": True},
        },
        {
            "id": "sender-2",
            "channel": "email",
            "status": "connected",
            "health_status": "healthy",
            "sender_identity": "second@example.org",
            "sender_outreach_enabled": True,
            "capabilities_json": {"direct_send": True, "reply_sync": True},
        },
    ]

    availability = channel_availability(_Cursor(senders), context)

    assert availability["email"]["status"] == "sender_selection_required"
    assert availability["email"]["sender_account_id"] is None
    assert [item["id"] for item in availability["email"]["sender_accounts"]] == ["sender-1", "sender-2"]


def test_reply_matching_prefers_message_thread_then_recipient_fallback():
    sent_at = datetime(2026, 7, 17, 10, 0, tzinfo=timezone.utc)
    candidates = [{
        "id": "queue-1",
        "provider_message_id": "<outgoing@example.org>",
        "recipient_value": "lead@example.net",
        "sent_at": sent_at,
    }]

    threaded = _match_queue_item({
        "in_reply_to": "<outgoing@example.org>",
        "references": "",
        "body": "Да, интересно",
        "from_email": "other@example.net",
        "occurred_at": sent_at,
    }, candidates)
    fallback = _match_queue_item({
        "in_reply_to": "",
        "references": "",
        "body": "Да, интересно",
        "from_email": "lead@example.net",
        "occurred_at": sent_at,
    }, candidates)

    assert threaded["id"] == "queue-1"
    assert fallback["id"] == "queue-1"


def test_email_runtime_has_no_global_smtp_or_openclaw_fallback():
    source = open("src/api/prospecting/audit_generation.py", encoding="utf-8").read()
    function_start = source.index("def _dispatch_outreach_queue_item")
    function_end = source.index("\n@admin_prospecting_bp.route", function_start)
    dispatch = source[function_start:function_end]

    assert "_dispatch_via_email_sender(item, message)" in dispatch
    assert 'if channel in {"whatsapp", "email"}' not in dispatch
    assert 'if channel == "whatsapp"' in dispatch


def test_worker_syncs_telegram_and_email_before_dispatch():
    source = open("src/worker.py", encoding="utf-8").read()
    sync_start = source.index("def _sync_outreach_replies_if_due()")
    function_start = source.index("def _dispatch_outreach_queue_if_due()")
    function_end = source.index("\ndef _run_card_automation_if_due()", function_start)
    sync_block = source[sync_start:function_start]
    worker_block = source[function_start:function_end]

    assert "_sync_telegram_app_replies" in sync_block
    assert "sync_email_replies" in sync_block
    assert worker_block.index("_sync_outreach_replies_if_due") < worker_block.index("dispatch_due_outreach_queue")
    assert "OUTREACH_REPLY_SYNC_FAIL_CLOSED" in sync_block


def test_quoted_contact_does_not_bind_an_unconfirmed_sender():
    candidates = [{'id': 'queue', 'provider_message_id': '<original@example.test>',
                   'recipient_value': 'lead@example.test'}]
    assert _match_queue_item({'from_email': 'different@example.test',
        'body': 'Contact lead@example.test; quoted <original@example.test>'}, candidates) is None
    assert _match_queue_item({'from_email': 'different@example.test',
        'in_reply_to': '<original@example.test>', 'body': 'Actual response'}, candidates)['id'] == 'queue'


def test_recipient_match_does_not_guess_between_campaigns():
    candidates = [{'id': 'one', 'recipient_value': 'same@example.test',
                   'provider_message_id': '<one@example.test>'},
                  {'id': 'two', 'recipient_value': 'same@example.test',
                   'provider_message_id': '<two@example.test>'}]
    assert _match_queue_item({'from_email': 'same@example.test'}, candidates) is None
    assert _match_queue_item({'from_email': 'same@example.test',
        'in_reply_to': '<two@example.test>',
        'references': '<one@example.test> <two@example.test>'}, candidates)['id'] == 'two'
