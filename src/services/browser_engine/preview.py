"""Approval-bound draft rehearsal. There is deliberately no submit operation here."""
import hashlib
from playwright.sync_api import Error

from services.content_editorial_quality import quality_review_is_current
from services.media_file_storage import load_media_file
from .yandex import calendar_branch, connected_branch, inspect_branch


def approval_package(cursor, post, approval_id, *, photos=None):
    from services.social_post_service import _strict_selected_media_assets
    try:
        branch = connected_branch(cursor, post["business_id"], post.get("external_account_id"))
    except ValueError:
        return None
    text = post.get("platform_text") or post.get("base_text") or ""
    if photos is None:
        photos = _strict_selected_media_assets(cursor, post, limit=4)
    return {"approval_id": str(approval_id), "business_id": str(post["business_id"]),
            "org_id": branch.org_id, "name": branch.name, "address": branch.address,
            "text_hash": hashlib.sha256(text.encode()).hexdigest(),
            "photos": [{key: photo[key] for key in ("id", "asset_version", "content_hash", "mime_type")}
                       for photo in photos]}


def load_preview(cursor, business_id, post_id):
    branch = calendar_branch(cursor, business_id, post_id)
    cursor.execute("SELECT * FROM social_posts WHERE id=%s AND business_id=%s", (post_id,business_id))
    post = cursor.fetchone()
    metadata = post["metadata_json"] or {}
    text = post.get("platform_text") or post.get("base_text") or ""
    package = metadata.get("yandex_browser_approval")
    from services.social_post_service import _strict_selected_media_assets
    photos = _strict_selected_media_assets(cursor, post, limit=4)
    if (not package or package != approval_package(cursor, post, post["approval_id"], photos=photos)
            or package["org_id"] != branch.org_id or not quality_review_is_current(text, metadata)):
        raise ValueError("approval_or_media_changed")
    files = []
    for photo in photos:
        extension = {"image/jpeg":"jpg", "image/png":"png", "image/webp":"webp"}.get(photo["mime_type"])
        data = load_media_file(photo["storage_path"])
        if not extension or not data or hashlib.sha256(data).hexdigest() != photo["content_hash"]:
            raise ValueError("approved_photo_unavailable")
        files.append({"name": f"photo-{len(files)+1}.{extension}", "mimeType": photo["mime_type"], "buffer": data})
    return branch, text, files


def rehearse(page, branch, text, files):
    state = inspect_branch(page, branch)
    if state != "form_visible":
        return state
    try:
        editor = page.get_by_placeholder("Расскажите о событиях, акциях и новостях — они появятся в карточке организации", exact=True)
        if editor.count() != 1 or not editor.is_editable() or editor.input_value():
            return "editor_unverified"
        count = page.get_by_text("0 / 4", exact=True)
        if count.count() != 1 or not count.is_visible():
            return "media_unverified"
        editor.fill(text)
        if files:
            with page.expect_file_chooser() as chooser:
                page.get_by_role("button", name="Добавить", exact=True).click()
            chooser.value.set_files(files)
            page.get_by_text(f"{len(files)} / 4", exact=True).wait_for()
        if page.url != branch.cabinet or editor.input_value() != text:
            return "form_changed"
        count = page.get_by_text(f"{len(files)} / 4", exact=True)
        if count.count() != 1 or not count.is_visible():
            return "media_unverified"
        if not page.get_by_role("button", name="Создать", exact=True).is_enabled():
            return "form_incomplete"
        return "preview_ready"
    except Error:
        return "interface_unverified"
