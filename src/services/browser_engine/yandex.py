"""Read-only cabinet preflight. UI labels observed in the 4 December receipts."""
from dataclasses import dataclass
import re
from urllib.parse import urlsplit

from playwright.sync_api import Error, TimeoutError as PlaywrightTimeoutError
from yandex_adapter import YandexAdapter


@dataclass(frozen=True)
class Branch:
    org_id: str
    name: str
    address: str

    @property
    def cabinet(self):
        if not re.fullmatch(r"[1-9][0-9]{0,19}", self.org_id):
            raise ValueError("invalid_organization_id")
        return f"https://yandex.ru/sprav/{self.org_id}/p/edit/posts/"


def inspect_branch(page, branch: Branch) -> str:
    url = branch.cabinet
    try:
        response = page.goto(url, wait_until="domcontentloaded")
        if urlsplit(page.url).hostname in {"passport.yandex.ru", "id.yandex.ru"}:
            return "requires_authorization"
        if response is None or response.status >= 500:
            return "provider_unavailable"
        if response.status == 401:
            return "requires_authorization"
        if response.status >= 400 or page.url != url:
            return "requires_intervention"
        page.get_by_text("Новая публикация", exact=True).first.wait_for()
        # Verify the exact cabinet and visible branch data before trusting its form.
        for value in (branch.name, branch.address):
            if not value.strip() or not page.get_by_text(value, exact=False).first.is_visible():
                return "branch_unverified"
        button = page.get_by_role("button", name="Создать", exact=True)
        if button.count() != 1 or not button.is_visible():
            return "interface_unverified"
        return "form_visible"
    except PlaywrightTimeoutError:
        return "requires_intervention"
    except Error:
        return "browser_or_network_error"


def connected_branch(cursor, business_id: str, account_id=None):
    cursor.execute("""
        SELECT b.name, b.address, a.id AS account_id, a.external_id,
               to_jsonb(b)->>'yandex_org_id' AS org_id, to_jsonb(b)->>'yandex_url' AS map_url
        FROM businesses b
        JOIN externalbusinessaccounts a ON a.business_id=b.id
        WHERE b.id=%s AND a.source='yandex_business' AND a.is_active IS TRUE
    """, (business_id,))
    rows = cursor.fetchall()
    if len(rows) != 1:
        raise ValueError("unique_connection_required")
    row = rows[0]
    if account_id and str(row["account_id"]) != str(account_id):
        raise ValueError("different_external_account")
    url_id = YandexAdapter().parse_org_id_from_url(row["map_url"] or "")
    ids = {str(value).strip() for value in (row["external_id"], row["org_id"], url_id) if value}
    if len(ids) != 1 or not re.fullmatch(r"[1-9][0-9]{0,19}", next(iter(ids))):
        raise ValueError("conflicting_or_missing_organization_id")
    return Branch(ids.pop(), row["name"] or "", row["address"] or "")


def calendar_branch(cursor, business_id: str, post_id: str):
    """Select a single overdue or due approved calendar post for operator preflight."""
    cursor.execute("""
        SELECT external_account_id FROM social_posts
        WHERE id=%s AND business_id=%s AND platform='yandex_maps'
          AND status IN ('approved','queued','needs_manual_publish','needs_supervised_publish')
          AND approval_id IS NOT NULL AND approved_at IS NOT NULL
          AND scheduled_for <= CURRENT_TIMESTAMP AND content_plan_item_id IS NOT NULL
    """, (post_id, business_id))
    post = cursor.fetchone()
    if not post:
        raise ValueError("approved_due_post_required")
    return connected_branch(cursor, business_id, post["external_account_id"])
