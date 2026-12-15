"""Read-only monthly registry plan. No network calls to map providers or queue writes."""
import csv
import hashlib
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, unquote, urlsplit

LABELS = {"yandex": "Яндекс Карты", "2gis": "2ГИС", "google": "Google Maps"}
HEADERS = ["Площадка", "Ссылка", "ID филиала", "ID профиля", "Снимков", "Последний снимок UTC",
           "Рейтинг", "Отзывов", "Есть данные о товарах или услугах", "Состояние", "День плана МСК"]


def identify(url):
    """Return only a direct map identity. Never follow redirects or accept a search term."""
    try:
        u = urlsplit(url or "")
        if u.scheme not in ("https", "http") or u.netloc != u.hostname:
            return None
        host = u.hostname.removeprefix("www.")
        params = parse_qs(u.query)
        if host in {"yandex.ru", "yandex.com", "yandex.kz", "yandex.by", "yandex.com.tr"}:
            found = re.fullmatch(r"/maps/(?:\d+/[^/]+/)?org/(?:[^/]+/)?([1-9]\d{6,14})(?:/(?:reviews|photos|menu|prices|features))?/?", u.path)
            if found:
                return "yandex", found[1], f"https://yandex.ru/maps/org/{found[1]}/"
        if host == "2gis.ru":
            found = re.fullmatch(r"/([a-z_-]+)/firm/([1-9]\d{8,19})(?:/tab/[a-z_-]+)?/?", u.path)
            if found:
                return "2gis", found[2], f"https://2gis.ru/{found[1]}/firm/{found[2]}"
        if host in {"google.com", "maps.google.com", "google.ru"} and (u.path == "/maps" or u.path.startswith("/maps/")):
            ids = params.get("cid", []) + params.get("lcid", [])
            places = params.get("query_place_id", [])
            hexes = set(re.findall(r"0x[0-9a-f]+:0x([a-f0-9]{7,16})\b", unquote(url)))
            if len(hexes) == 1:
                digits = next(iter(hexes))
                ids.append(str(sum("0123456789abcdef".index(d)*16**j for j, d in enumerate(reversed(digits)))))
            if len(hexes) > 1 or len(set(ids + places)) != 1:
                return None
            if ids and not places and re.fullmatch(r"[1-9]\d{7,20}", ids[0]):
                return "google", ids[0], "https://www.google.com/maps?cid=" + ids[0]
            if places and not ids and re.fullmatch(r"ChI[\w-]{16,200}", places[0]):
                return "google", places[0], "https://www.google.com/maps/search/?api=1&query=place&query_place_id=" + places[0]
    except ValueError:
        return None
    return None


def plan(profiles, cards, active, now, evidence=()):
    grouped = defaultdict(list)
    owners = defaultdict(set)
    identities = {}
    excluded = Counter()
    blocked = set()
    known = defaultdict(set)
    today = now.astimezone(timezone(timedelta(hours=3))).date()
    for loc, url, rejected in evidence:
        link = identify(url)
        if not link:
            continue
        source, key, _ = link
        if rejected or loc is None:
            blocked.add((source, key))
        else:
            owners[source, key].add(loc)
            known[loc, source].add(key)
    for pid, loc, url, usable, unavailable, *external in profiles:
        link = identify(url)
        if not link:
            excluded["not_direct"] += 1
            continue
        source, key, clean = link
        owners[source, key].add(loc)
        identities[pid] = (loc, source, key)
        if external and external[0] and external[0].isdigit() and key.isdigit() and external[0] != key:
            blocked.add((source, key))
        if usable:
            grouped[loc, source].append((key, pid, clean, unavailable))

    latest = {}
    counts = Counter()
    for loc, pid, url, at, rating, reviews, catalog in cards:
        link = identify(url)
        if not link or not at or at > now:
            continue
        identity = loc, link[0], link[1]
        owners[link[0], link[1]].add(loc)
        if pid and identities.get(pid) != identity:
            excluded["card_profile_mismatch"] += 1
            continue
        counts[identity] += 1
        if identity not in latest or at > latest[identity][0]:
            latest[identity] = at, rating, reviews, catalog

    rows = []
    for (loc, source), matches in sorted(grouped.items()):
        if len(matches) != 1:
            excluded["multiple_profiles"] += 1
            continue
        key, pid, url, unavailable = matches[0]
        if (source, key) in blocked or known[loc, source] - {key}:
            excluded["conflicting_identity"] += 1
            continue
        if len(owners[source, key]) != 1:
            excluded["shared_card"] += 1
            continue
        identity = loc, source, key
        at, rating, reviews, catalog = latest.get(identity, (None, None, None, None))
        day = ""
        if loc in active:
            state = "Есть задание"
        elif unavailable:
            state = "Проверить доступность"
        elif source == "google" and not key.isdigit():
            state = "Google — проверить идентификатор карточки"
        elif at and at > now - timedelta(days=30):
            state = "Снимок за 30 дней"
        else:
            state = "Повторить" if at else "Первый снимок"
            slot = sum(hashlib.sha256(f"{loc}:{source}".encode()).digest()) % 30
            day = (today + timedelta(days=(slot - today.toordinal()) % 30)).isoformat()
        rows.append([LABELS[source], url, loc, pid, counts[identity], at.isoformat() if at else "",
                     rating, reviews, "" if catalog is None else ("да" if catalog else "нет"), state, day])
    return rows, excluded


def main():
    import psycopg2
    conn = psycopg2.connect(os.environ["DATABASE_URL"])
    try:
        conn.set_session(readonly=True, isolation_level="REPEATABLE READ")
        cur = conn.cursor()
        cur.execute("SET LOCAL statement_timeout='35s'")
        cur.execute("SET LOCAL TIME ZONE 'UTC'")
        cur.execute("SELECT now()")
        now = cur.fetchone()[0]
        cur.execute("""
            SELECT p.id, p.company_location_id, p.canonical_url,
                   p.status='active' AND l.status='active' AND c.status <> 'merged'
                    AND c.canonical_name !~* '(демо |тестовый|тестовая|test company)',
                   p.sync_status='unavailable', p.external_id
            FROM company_external_profiles p
            JOIN company_locations l ON l.id=p.company_location_id
            JOIN companies c ON c.id=l.company_id
        """)
        profiles = cur.fetchall()
        cur.execute("""
            SELECT company_location_id, external_profile_id, url, created_at AT TIME ZONE 'UTC',
                   rating, reviews_count, NULLIF(trim(products),'') NOT IN ('[]', '{}', 'null')
            FROM cards WHERE company_location_id IS NOT NULL AND NULLIF(trim(title),'') IS NOT NULL
            ORDER BY created_at DESC, id DESC
        """)
        cards = cur.fetchall()
        cur.execute("""
            SELECT company_location_id, normalized_value, verification_status='rejected'
            FROM company_identity_keys WHERE key_type='map_url'
            UNION ALL
            SELECT company_location_id, source_url, false FROM prospectingleads
            WHERE company_id IS NOT NULL AND source_url IS NOT NULL
            UNION ALL
            SELECT b.company_location_id, m.url, false FROM business_company_links b
            JOIN businessmaplinks m ON m.business_id=b.business_id WHERE b.is_primary
        """)
        evidence = cur.fetchall()
        cur.execute("""
            SELECT DISTINCT company_location_id FROM parsequeue WHERE company_location_id IS NOT NULL
            AND status NOT IN ('completed', 'cancelled', 'canceled', 'error', 'failed')
        """)
        rows, excluded = plan(profiles, cards, {r[0] for r in cur.fetchall()}, now, evidence)
    finally:
        conn.close()
    print("UTC", now.isoformat(), "excluded", dict(excluded), file=sys.stderr)
    print("states", dict(Counter(r[-2] for r in rows)), file=sys.stderr)
    sys.stdout.write("\ufeff")
    writer = csv.writer(sys.stdout, delimiter=";")
    writer.writerow(HEADERS)
    writer.writerows(sorted(rows, key=lambda r: (r[-1] or 'z', r[0], r[2])))


if __name__ == "__main__":
    main()
