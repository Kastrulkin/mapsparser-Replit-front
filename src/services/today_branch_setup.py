"""Attach a confirmed branch to an existing pilot cabinet and start its first check."""

import os

from parsequeue_status import STATUS_AWAITING_REGISTRATION_EMAIL
from services import registration_business_lookup as branches
from services import registration_map_onboarding


def workspace_pilot(business_id):
    return bool(business_id and os.getenv("LOCALOS_MAP_WORK_PILOT") == "1"
                and os.getenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "").strip() == business_id)


def owner(cursor, business_id, user_id, *, superadmin=False, lock=False):
    if not user_id or not workspace_pilot(business_id):
        return None
    cursor.execute(
        """SELECT b.owner_id, b.name, b.city FROM businesses b
           JOIN users u ON u.id=b.owner_id AND u.is_verified IS TRUE
           WHERE b.id=%s AND (b.owner_id=%s OR %s) AND b.is_active IS NOT FALSE"""
        + (" FOR UPDATE OF b" if lock else ""),
        (business_id, user_id, superadmin),
    )
    return cursor.fetchone()


def _saved_yandex_links(cursor, business_id):
    cursor.execute(
        """SELECT url FROM businessmaplinks WHERE business_id=%s AND map_type='yandex'
           ORDER BY created_at, id""",
        (business_id,),
    )
    return [row["url"] for row in cursor.fetchall()]


def _primary_location(cursor, business_id):
    cursor.execute(
        """SELECT DISTINCT company_location_id FROM business_company_links
           WHERE business_id=%s AND is_primary IS TRUE AND company_location_id IS NOT NULL""",
        (business_id,),
    )
    return [row["company_location_id"] for row in cursor.fetchall()]


def pending_setup(cursor, business_id, cabinet):
    """A saved, unambiguous primary branch can be checked without another choice."""
    locations = _primary_location(cursor, business_id)
    urls = _saved_yandex_links(cursor, business_id)
    if not locations and not urls:
        return {"status": "needs_selection", "name": cabinet["name"] or "", "city": cabinet["city"] or ""}, None
    card = branches.saved_branch(cursor, locations[0], urls) if len(locations) == 1 else None
    if not card:
        return None, None
    cursor.execute(
        """SELECT 1 FROM parsequeue WHERE business_id=%s AND company_location_id=%s
           AND source=%s AND task_type='parse_card' AND status<>%s LIMIT 1""",
        (business_id, card["location_id"], branches.PARSER_SOURCE, STATUS_AWAITING_REGISTRATION_EMAIL),
    )
    if cursor.fetchone():
        return None, None
    return {"status": "selected", **{key: card[key] for key in ("name", "address", "city")}}, card


def start(cursor, conn, business_id, user_id, cabinet, action, token, signer):
    """Called with the cabinet locked so repeated requests start one check."""
    check = registration_map_onboarding.status(cursor, business_id, user_id)
    if check:
        if action == "select":
            card = branches.resolve_selection(conn, token, signer)
            if branches._map_identity(check["listing_url"])[0] != card["external_id"]:
                return None
        return check
    setup, saved_card = pending_setup(cursor, business_id, cabinet)
    if action == "select" and setup and setup["status"] == "needs_selection":
        card = branches.resolve_selection(conn, token, signer)
        branches.attach_branch(cursor, business_id, user_id, card, awaiting_email=False)
    elif action == "resume" and saved_card:
        branches.save_branch_map_link(cursor, business_id, user_id, saved_card["url"])
        cursor.execute(
            """UPDATE parsequeue SET status='pending', created_at=CURRENT_TIMESTAMP, updated_at=CURRENT_TIMESTAMP
               WHERE business_id=%s AND user_id=%s AND company_location_id=%s AND external_profile_id=%s
                 AND url=%s AND source=%s AND task_type='parse_card' AND status=%s""",
            (business_id, user_id, saved_card["location_id"], saved_card["profile_id"], saved_card["url"],
             branches.PARSER_SOURCE, STATUS_AWAITING_REGISTRATION_EMAIL),
        )
        if not cursor.rowcount:
            branches.queue_branch_check(cursor, business_id, user_id, saved_card)
    else:
        return None
    # The parser can run in a separate container without the web pilot settings.
    from services.initial_business_setup import mark_branch_workspace
    mark_branch_workspace(cursor, business_id)
    return registration_map_onboarding.status(cursor, business_id, user_id)
