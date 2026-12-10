"""One current review per business, platform and source identity."""
import re


def _normalized(value):
    return re.sub(r"\s+", " ", str(value or "")).strip().casefold()


def _platform(source):
    source = _normalized(source)
    if source in {"yandex", "yandex_maps", "yandex_business", "apify_yandex"}:
        return "yandex"
    if source in {"google", "google_maps", "google_business"}:
        return "google"
    if source in {"2gis", "two_gis", "2gis_maps"}:
        return "2gis"
    return source


def current_unique_reviews(rows):
    """Merge provider IDs and exact author/text/day copies; keep ambiguous rows.

    Locations and platforms never share identities. Anonymous reviews without
    a provider ID are independent. A known published response wins over a blank
    duplicate, followed by an existing draft and the most recent observation.
    """
    rows = [row for row in rows if row and row.get("is_current") is not False]
    parents = list(range(len(rows)))
    identities = {}

    def root(index):
        while parents[index] != index:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    for index, row in enumerate(rows):
        scope = (row.get("business_id") or row.get("location_business_id"), _platform(row.get("source")))
        keys = []
        external_id = str(row.get("external_review_id") or "").strip()
        if external_id:
            keys.append((scope, "provider_id", external_id))
        author = _normalized(row.get("author_name"))
        text = _normalized(row.get("text"))
        day = str(row.get("published_at") or "")[:10]
        if (text and author and author not in {"анонимный пользователь", "anonymous", "anonymous user", "гость"}
                and re.fullmatch(r"\d{4}-\d{2}-\d{2}", day)):
            author_key = str(row.get("author_profile_url") or "").strip() or author
            keys.append((scope, "content", author_key, text, day))
        for key in keys:
            if key in identities:
                parents[root(index)] = root(identities[key])
            else:
                identities[key] = index

    def priority(index):
        row = rows[index]
        return (
            bool(str(row.get("response_text") or "").strip()),
            bool(row.get("reply_draft_id")),
            str(row.get("last_seen_at") or row.get("updated_at") or row.get("created_at") or ""),
            str(row.get("id") or ""),
        )

    winners = {}
    for index in range(len(rows)):
        group = root(index)
        if group not in winners or priority(index) > priority(winners[group]):
            winners[group] = index
    return [rows[index] for index in sorted(winners.values())]
