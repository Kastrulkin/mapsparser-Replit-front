from datetime import datetime, timedelta, timezone
import sys

import pytest

from services.outreach_email_adapter import EmailAdapterError, fetch_complete_mailbox_window


NOW = datetime(2026, 9, 7, 11, 0, tzinfo=timezone.utc)


def _sender():
    return {
        "id": "sender-1",
        "scope_type": "platform",
        "business_id": None,
        "channel": "email",
        "sender_identity": "founder@example.org",
        "auth_data_encrypted": "encrypted",
    }


def _metadata(uid, *, inside_window=True):
    date = "07-Sep-2026 10:00:00 +0000" if inside_window else "05-Sep-2026 10:00:00 +0000"
    return f'{uid} (UID {uid} INTERNALDATE "{date}")'.encode()


def _message(uid):
    return (
        b"From: Author <author@example.net>\r\n"
        b"To: Founder <founder@example.org>\r\n"
        b"Date: Mon, 07 Sep 2026 10:00:00 +0000\r\n"
        + f"Message-ID: <reply-{uid}@example.net>\r\n".encode()
        + b"Subject: Re: hello\r\n\r\nInterested"
    )


class _BatchImap:
    def __init__(
        self,
        uids,
        *,
        recipient_uids=(),
        outside_window_uids=(),
        header_fault=None,
        clock=None,
    ):
        self.uids = list(uids)
        self.recipient_uids = set(recipient_uids)
        self.outside_window_uids = set(outside_window_uids)
        self.header_fault = header_fault
        self.clock = clock
        self.header_calls = []
        self.body_calls = []
        self.status_calls = 0

    def list(self):
        return "OK", [b'(\\HasNoChildren \\All) "/" "All Mail"']

    def select(self, folder, readonly=False):
        assert folder == '"All Mail"'
        assert readonly is True
        return "OK", [str(len(self.uids)).encode()]

    def response(self, name):
        if name == "UIDVALIDITY":
            return name, [b"77"]
        return name, [str(max(self.uids, default=0) + 2).encode()]

    def status(self, folder, query):
        assert folder == '"All Mail"'
        assert query == "(UIDVALIDITY)"
        self.status_calls += 1
        return "OK", [b'"All Mail" (UIDVALIDITY 77)']

    def uid(self, command, message_set, *criteria):
        if command == "search":
            return "OK", [" ".join(str(uid) for uid in reversed(self.uids)).encode()]
        raw_message_set = (
            message_set.decode("ascii")
            if isinstance(message_set, bytes)
            else message_set
        )
        requested = [int(value) for value in raw_message_set.split(",")]
        query = criteria[0]
        if "HEADER.FIELDS" in query:
            self.header_calls.append(requested)
            records = [
                (
                    _metadata(uid, inside_window=uid not in self.outside_window_uids),
                    (
                        b"From: Author <author@example.net>\r\n\r\n"
                        if uid in self.recipient_uids
                        else b"From: Private <private@example.net>\r\n\r\n"
                    ),
                )
                for uid in reversed(requested)
            ]
            if self.header_fault == "missing":
                records = records[1:]
            elif self.header_fault == "extra":
                records.append((_metadata(max(self.uids) + 1), b"From: Private <private@example.net>\r\n\r\n"))
            elif self.header_fault == "duplicate":
                records.append(records[0])
            if self.clock is not None:
                self.clock[0] = 2.0
            return "OK", records
        self.body_calls.append(requested)
        return "OK", [
            (_metadata(uid), _message(uid))
            for uid in reversed(requested)
        ]

    def logout(self):
        return None


def _fetch(monkeypatch, client, **kwargs):
    monkeypatch.setattr(
        "services.outreach_email_adapter.load_mailbox_config",
        lambda _sender_account: {"imap_host":"imap.example.org"},
    )
    monkeypatch.setattr(
        "services.outreach_email_adapter._imap_connection",
        lambda _config, timeout: client,
    )
    return fetch_complete_mailbox_window(
        _sender(),
        mailbox="all",
        since_at=NOW - timedelta(days=1),
        until_at=NOW,
        recipient_emails=["author@example.net"],
        max_messages=20000,
        **kwargs,
    )


def _capture_email_error(callback):
    try:
        callback()
    except EmailAdapterError:
        return sys.exception()
    raise AssertionError("EmailAdapterError was not raised")


def test_complete_window_batches_headers_250_and_sparse_bodies_20_in_uid_order(monkeypatch):
    client = _BatchImap(
        range(1, 504),
        recipient_uids=set(range(1, 22)).union({251, 252, 503}),
        outside_window_uids={252},
    )

    result = _fetch(monkeypatch, client)

    assert [len(batch) for batch in client.header_calls] == [250, 250, 3]
    assert [len(batch) for batch in client.body_calls] == [20, 3]
    assert client.body_calls[0] == list(range(1, 21))
    assert client.body_calls[1] == [21, 251, 503]
    assert [message["mailbox_uid"] for message in result["messages"]] == [
        *[str(uid) for uid in range(1, 22)],
        "251",
        "503",
    ]
    assert result["folder"] == {
        "role": "all",
        "name": "All Mail",
        "uidvalidity": 77,
        "high_watermark_uid": 504,
        "candidate_uid_count": 503,
        "header_checked_uid_count": 503,
        "matched_uid_count": 23,
        "fetched_uid_count": 23,
        "body_checked_uid_count": 23,
        "window_message_count": 23,
        "recipient_scope_count": 1,
    }
    assert client.status_calls == 1


@pytest.mark.parametrize("fault", ["missing", "extra", "duplicate"])
def test_complete_window_fails_closed_on_non_exact_batch_uid_response(monkeypatch, fault):
    client = _BatchImap(range(1, 4), recipient_uids={1}, header_fault=fault)

    error = _capture_email_error(lambda: _fetch(monkeypatch, client))

    assert error.code == "email_imap_fetch_failed"
    assert client.body_calls == []
    assert client.status_calls == 0


def test_complete_window_total_deadline_fails_closed_before_body_fetch(monkeypatch):
    clock = [0.0]
    client = _BatchImap(range(1, 4), recipient_uids={1}, clock=clock)
    monkeypatch.setattr("services.outreach_email_adapter.time.monotonic", lambda: clock[0])

    error = _capture_email_error(
        lambda: _fetch(monkeypatch, client, total_timeout=1)
    )

    assert error.code == "email_imap_deadline_exceeded"
    assert error.retryable is True
    assert client.body_calls == []
    assert client.status_calls == 0


def test_legacy_reader_batches_same_latest_messages_without_marking_them_read(monkeypatch):
    from services import outreach_email_adapter
    class Legacy(_BatchImap):
        def select(self,folder,readonly=False):
            assert folder=='INBOX' and readonly
            return 'OK',[b'45']
    client=Legacy(range(1,46),recipient_uids=range(1,46))
    monkeypatch.setattr(outreach_email_adapter,'load_mailbox_config',lambda sender:{'imap_folder':'INBOX'})
    monkeypatch.setattr(outreach_email_adapter,'_imap_connection',lambda config,timeout:client)
    result=outreach_email_adapter.fetch_mailbox_messages(_sender(),mailbox='inbox',since_at=NOW-timedelta(days=1),limit=23)
    assert [len(batch) for batch in client.body_calls]==[20,3]
    assert [row['mailbox_uid'] for row in result]==[str(i) for i in range(23,46)]
    assert client.header_calls==[]


def test_legacy_reader_refuses_partial_batch_instead_of_recording_false_success(monkeypatch):
    from services import outreach_email_adapter
    class Missing(_BatchImap):
        def select(self,folder,readonly=False):return 'OK',[b'3']
        def uid(self,command,message_set,*criteria):
            status,data=super().uid(command,message_set,*criteria)
            return (status,data[:-1]) if command=='fetch' else (status,data)
    client=Missing(range(1,4),recipient_uids=range(1,4))
    monkeypatch.setattr(outreach_email_adapter,'load_mailbox_config',lambda sender:{'imap_folder':'INBOX'})
    monkeypatch.setattr(outreach_email_adapter,'_imap_connection',lambda config,timeout:client)
    error=_capture_email_error(lambda:outreach_email_adapter.fetch_mailbox_messages(_sender(),mailbox='inbox',since_at=NOW-timedelta(days=1)))
    assert error.code=='email_imap_fetch_failed'


class _DsnCandidateImap(_BatchImap):
    def __init__(self, raw):
        super().__init__([1]);self.raw=raw
    def uid(self, command, message_set, *criteria):
        if command=='search':return 'OK',[b'1']
        if 'HEADER.FIELDS' in criteria[0]:return 'OK',[(_metadata(1),self.raw.split(b'\r\n\r\n',1)[0]+b'\r\n\r\n')]
        return 'OK',[(_metadata(1),self.raw)]


def _bulk_mail(from_email='postmaster@bulk.example'):
    from email.message import EmailMessage
    from email import policy
    message=EmailMessage();message['From']=from_email;message['To']='founder@example.org'
    message['Subject']='Newsletter update';message['Message-ID']='<bulk@example.org>'
    message['List-Unsubscribe']='<https://bulk.example/unsubscribe/example>'
    message['List-Unsubscribe-Post']='List-Unsubscribe=One-Click'
    message.set_content('A newsletter unrelated to outreach recipients.')
    message.add_alternative('<p>A newsletter.</p>',subtype='html')
    return message.as_bytes(policy=policy.SMTP)


def test_postmaster_bulk_newsletter_is_excluded_without_breaking_the_complete_scope(monkeypatch):
    result=_fetch(monkeypatch,_DsnCandidateImap(_bulk_mail()))
    assert result['messages']==[]
    assert result['folder']['excluded_bulk_uid_count']==1
    assert result['folder']['header_checked_uid_count']==result['folder']['candidate_uid_count']==1


def test_unparseable_postmaster_delivery_notice_still_fails_closed(monkeypatch):
    raw=b'From: postmaster@example.org\r\nSubject: Delivery failure\r\nContent-Type: text/plain\r\n\r\nUnparsed delivery notice'
    error=_capture_email_error(lambda:_fetch(monkeypatch,_DsnCandidateImap(raw)))
    assert error.code=='email_imap_dsn_scope_unverified'


def test_bulk_headers_never_exclude_a_message_from_an_exact_authorized_recipient(monkeypatch):
    result=_fetch(monkeypatch,_DsnCandidateImap(_bulk_mail('author@example.net')))
    assert len(result['messages'])==1 and result['messages'][0]['from_email']=='author@example.net'


def test_a_real_dsn_with_bulk_headers_still_records_the_exact_failed_recipient(monkeypatch):
    raw=(b'From: postmaster@example.org\r\nSubject: Delivery failure\r\n'
      b'List-Unsubscribe: <https://bulk.example/unsubscribe>\r\nList-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n'
      b'Content-Type: multipart/report; report-type=delivery-status; boundary="notice"\r\n\r\n'
      b'--notice\r\nContent-Type: text/plain\r\n\r\nDelivery failed\r\n'
      b'--notice\r\nContent-Type: message/delivery-status\r\n\r\nReporting-MTA: dns; example.org\r\n\r\n'
      b'Final-Recipient: rfc822; author@example.net\r\nAction: failed\r\nStatus: 5.1.1\r\n\r\n--notice--\r\n')
    result=_fetch(monkeypatch,_DsnCandidateImap(raw))
    assert result['messages'][0]['dsn_recipient_emails']==['author@example.net']
    assert result['messages'][0]['dsn_classification']=='permanent_delivery_failure'
