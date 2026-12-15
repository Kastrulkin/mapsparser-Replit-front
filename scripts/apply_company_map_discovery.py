"""Filter completed discovery tasks. Preview by default. Never update existing links."""
import argparse
import collections
import fcntl
import hashlib
import json
import math
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

from run_company_map_discovery import direct, now, plan, read, save


def norm(s):
    return ' '.join(re.findall(r'[a-zа-я0-9]+', (s or '').lower().replace('ё', 'е')))


def street(s):
    s = re.sub(r'\b(?:дом|д)\.?\s*(?=\d)', '', s.lower())
    s = re.sub(r'\bпр-?кт\b|\bпр-т\b', 'проспект', s)
    s = re.sub(r'\bпр-д\b', 'проезд', s)
    s = re.sub(r'\b(\d+)-го(?=\s+[а-яё])', r'\1', s)
    s = re.sub(r'(?<=\d)\s*/\s*(?=\d)', ' дробь ', s)
    aliases = {'ул':'улица', 'просп':'проспект', 'пер':'переулок', 'ш':'шоссе',
               'пл':'площадь', 'наб':'набережная', 'им':'имени', 'корп':'корпус',
               'стр':'строение', 'бульв':'бульвар'}
    return ' '.join(aliases.get(x, x) for x in norm(s).split())


def address_key(value, city):
    # Keep the house, suffix, corpus and structure. A city is mandatory on the card.
    text=street(re.sub(r'(?i)\b(к|корп)\.?\s*(?=\d)', 'корпус ',value))
    text=text.removeprefix('г ').removeprefix(city+' ').removesuffix(' '+city)
    pieces=text.split()
    types={'улица','шоссе','площадь','переулок','проспект','проезд','набережная','бульвар'}
    markers=[word for word in pieces if word in types]
    if len(markers)!=1 or not re.search(r'\b\d{1,4}[а-яa-z]?$', text):
        return None
    rest=[word for word in pieces if word not in types]
    if not any(len(word)>2 and word.isalpha() for word in rest):
        return None
    return markers[0],rest


def mall_street(address):
    match=re.fullmatch(r'(.+?),\s*(?:ТРК|ТРЦ|ТЦ)\s+[^,;]{2,50}',address,flags=re.I)
    return match[1] if match else None


def close_enough(point, coordinates, mall):
    lat,lon=point
    if lat is None or lon is None or not coordinates:
        return not mall
    if not isinstance(coordinates,list) or len(coordinates)!=2 or not all(
            isinstance(x,(int,float)) and math.isfinite(x) for x in coordinates):
        return False
    east,north=coordinates
    meters=111320*math.hypot(lat-north,(lon-east)*math.cos(math.radians(lat)))
    return meters <= (100 if mall else 180)


def matches(row, card):
    if (card.get('closed') or card.get('status')!='open' or card.get('provider')!='yandex'
            or direct(card.get('source'))!=('yandex',card.get('external_id'),card.get('url'))):
        return False
    name=norm(row['name'])
    city=norm(row['city'])
    if (len(name)<5 or name==city or name!=norm(card.get('name')) or
            name in ('автомойка','ателье','магазин','аптека','салон красоты','парикмахерская',
                     'турагентство','ресторан','гостиница','стоматология')):
        return False
    address=mall_street(row['address']) or row['address']
    if re.search(r'(?i)\b(?:трк|тц|трц|бц|офис|оф|помещение|этаж|секция|павильон)\b',address):
        return False
    expected=address_key(address,city)
    if not expected:
        return False
    for item in (card['address'],card.get('full_address') or ''):
        text=norm(item)
        if (text.startswith(city+' ') or text.endswith(' '+city)) and address_key(item,city)==expected:
            return True
    return False


def address_candidate(row, card):
    """Find address variations for manual review only. Never relax ownership checks."""
    if matches(row, card):
        return 'exact'
    city = norm(row['city'])
    if not city or not row['address'] or not norm(row['name']):
        return None
    if norm(card.get('name')) != norm(row['name']):
        # Generic category prefixes are not evidence of branch ownership.
        prefix, _, tail = norm(card.get('name')).rpartition(norm(row['name']))
        if tail or prefix.strip() not in {'детская парикмахерская', 'парикмахерская', 'салон красоты'}:
            return None
        candidate = address_candidate(row, dict(card, name=row['name']))
        return 'check_name' if candidate else None
    address = mall_street(row['address']) or row['address']
    variants = [re.sub(r'(?i)\bпр\.(?=\s|$)', street_type, address)
                for street_type in ('проспект', 'проезд')]
    # A slash may be a corpus or a fractional house number. Neither is assumed.
    variants.append(re.sub(r'(?<=\d)\s*/\s*(?=\d+\s*$)', ' корпус ', address))
    for alternative in variants:
        if alternative != address and matches(dict(row, address=alternative), card):
            return 'ambiguous_address'
    key = address_key(address, city)
    if not key or len(key[1]) < 2 or not key[1][-1][0].isdigit():
        return None
    for value in (card.get('address'), card.get('full_address')):
        if not value or not matches(dict(row, address=value), card):
            continue
        other = address_key(value, city)
        if not other or other[0] != key[0] or other[1][-2:] != key[1][-2:]:
            continue
        # Same surname and house. First name or initials can only trigger review.
        left, right = key[1][:-2], other[1][:-2]
        if (len(key[1][-2]) >= 5 and key[1][-2].isalpha()
                and len(left) <= 2 and len(right) <= 2
                and all(word.isalpha() for word in left + right)
                and all(x == y or (x[0] == y[0] and min(len(x),len(y)) == 1)
                        for x, y in zip(left, right))):
            return 'check_street'
    return None


def decisions(folder,rows,jobs,verified=()):
    report={}
    candidates=[]
    info=read(folder/'sources.json')
    for i,(row,job) in enumerate(zip(rows,jobs,strict=True)):
        point=row['location_id']
        file=folder/f'{i:04}.json'
        result=read(file) if file.exists() else {}
        if result and (result['ids']!=job['ids'] or result['query']!=job['query']):
            raise ValueError('job mismatch')
        site=folder/'web'/point
        web=read(site) if site.exists() else {}
        if web and web['location_id']!=point:
            raise ValueError('site mismatch')
        archived=info[point]['links']
        old={v[1] for v in archived if v[0]=='yandex'}
        reviewed=[]
        active={v['url']:v for v in result.get('cards',[]) if v.get('status')=='open' and not v.get('closed')}
        for c in web.get('cards',[]):
            if [point,c['url']] not in verified:
                continue
            ref=direct(c['url'])
            if ref and ref[0]=='yandex' and (c['url'] not in active or (old and old!={ref[1]})):
                continue
            if ref and ref[:2]==(c['provider'],c['external_id']) and ref[0] in ('2gis','yandex'):
                reviewed.append(dict(location_id=point,company_id=row['company_id'],provider=ref[0],
                        external_id=ref[1],url=ref[2],proof=c['website'],method='reviewed_website_card',
                        coordinates=active.get(c['url'],{}).get('coordinates'),
                        observed=web['finished'],source_url=c['url']))
        matching=[]
        if result.get('state')=='done':
            for c in result['cards']:
                if matches(row,c):
                    matching.append(c)
        if len(matching)==1:
            c=matching[0]
            if not old or old=={c['external_id']}:
                reviewed.append(dict(location_id=point,company_id=row['company_id'],provider='yandex',
                    external_id=c['external_id'],url=c['url'],proof=c['title'],method='direct_html_exact',
                    observed=result['finished'],source_url=c['source'],coordinates=c.get('coordinates')))
        candidates.extend(reviewed)
        report[point]=dict(address_review=[dict(url=c['url'],reason=kind) for c in result.get('cards',[])
                            if (kind:=address_candidate(row,c)) and kind!='exact'],
                           search_results=[c['url'] for c in result.get('cards',[])
                            if norm(c.get('name'))==norm(row['name'])],state=result.get('state','pending'),
                           archive=[v[2] for v in archived],website=web.get('cards',[]))
        second = folder/'address'/file.name
        if second.exists():
            followup = read(second)
            if followup.get('ids') != [point]:
                raise ValueError('address job mismatch')
            report[point]['address_followup'] = followup
    owners=collections.defaultdict(set)
    groups=collections.defaultdict(dict)
    for c in candidates:
        owners[c['provider'],c['external_id']].add(c['location_id'])
        groups[c['location_id'],c['provider']][c['external_id']]=c
    accepted=[]
    for group in groups.values():
        if len(group)==1:
            one=next(iter(group.values()))
            if len(owners[one['provider'],one['external_id']])==1:
                accepted.append(one)
    return accepted,report


def platform(provider, url):
    value = (provider or '').lower()
    if 'yandex' in value or 'яндекс' in value:
        return 'yandex'
    if '2gis' in value or '2гис' in value:
        return '2gis'
    try:
        host = (urlsplit(url or '').hostname or '').lower()
    except ValueError:
        return ''
    if re.search(r'(^|\.)2gis\.',host):
        return '2gis'
    if re.search(r'(^|\.)yandex\.',host) and '/map' in url:
        if value=='observation' and '/house/' in urlsplit(url).path and not direct(url):
            return ''
        return 'yandex'
    return ''


def write(rows, eligible, batch, commit):
    if not eligible:
        return {"inserted" if commit else "would_insert":0}, []
    import psycopg2
    from psycopg2.extras import Json
    from services.company_registry_service import normalize_identity_url
    conn = psycopg2.connect(os.environ['DATABASE_URL'])
    stats = collections.Counter()
    approved = []
    try:
        conn.set_session(readonly=not commit)
        q = conn.cursor()
        q.execute("SET LOCAL lock_timeout='2s'")
        q.execute("SET LOCAL statement_timeout='15s'")
        if commit:
            q.execute('LOCK TABLE company_external_profiles, company_identity_keys IN SHARE ROW EXCLUSIVE MODE')
        q.execute("""SELECT l.id, c.id, c.canonical_name, l.city, l.address, l.latitude, l.longitude FROM company_locations l
          JOIN companies c ON c.id=l.company_id WHERE c.status IN ('active','observed')
          AND l.status='active' AND l.id=ANY(%s::uuid[])""" +
          (' FOR SHARE OF l,c' if commit else ''), ([x['location_id'] for x in eligible],))
        locations = q.fetchall()
        coords = {str(rec[0]):rec[-2:] for rec in locations}
        current = {str(l): (str(c), *(' '.join((s or '').replace('\u200b','').split()).strip(' ,')
                   for s in fields)) for l,c,*fields,lat,lon in locations}
        q.execute("""SELECT company_location_id, provider, external_id, canonical_url FROM company_external_profiles
            UNION ALL SELECT company_location_id, key_type, normalized_value, normalized_value
              FROM company_identity_keys WHERE key_type='map_url' OR key_type LIKE 'provider_id:%%'
            UNION ALL SELECT b.company_location_id, m.map_type, NULL, m.url FROM businessmaplinks m
              JOIN business_company_links b ON b.business_id=m.business_id
            UNION ALL SELECT company_location_id, 'yandex', NULL, u.yandex_url FROM businesses u
              JOIN business_company_links b ON b.business_id=u.id WHERE NULLIF(u.yandex_url,'') IS NOT NULL
            UNION ALL SELECT company_location_id, NULL, NULL, url FROM cards
            UNION ALL SELECT company_location_id, NULL, NULL, source_url FROM prospectingleads
            UNION ALL SELECT company_location_id, NULL, NULL, source_url FROM company_contact_points
              WHERE invalidated_at IS NULL AND source_url ~* '(yandex|2gis)'
            UNION ALL SELECT company_location_id, 'observation', NULL, source_url FROM company_observations
              WHERE invalidated_at IS NULL AND source_url ~* '(yandex|2gis)'""")
        taken, ids = set(), set()
        aliases=collections.defaultdict(set)
        for point, source, key, url in q:
            if source=='observation':
                profile=re.fullmatch(r'https://yandex[.]ru/profile/([1-9]\d{6,14})/?',url or '')
                if profile:
                    aliases[profile[1]].add(str(point))
                    continue
            group = platform(source, url)
            if group:
                taken.add((str(point), group))
            ids.update(re.findall(r'(?<!\d)\d{7,20}(?!\d)',(key or '')+' '+(url or '')))
        by_id = {r['location_id']:r for r in rows}
        for card in eligible:
            loc, co, provider, key = (card[x] for x in ('location_id','company_id','provider','external_id'))
            r = by_id[loc]
            if current.get(loc) != (co, r['name'],r['city'],r['address']):
                stats['changed'] += 1
                continue
            xy=card.get('coordinates')
            if not close_enough(coords[loc],xy,mall_street(r['address'])):
                stats['geo_conflict']+=1
                continue
            alias_conflict = key in aliases and (provider!='yandex' or aliases[key]!={loc})
            if (loc,provider) in taken or key in ids or alias_conflict:
                stats['existing_or_conflict'] += 1
                continue
            approved.append(card)
            taken.add((loc,provider))
            ids.add(key)
            if not commit:
                continue
            meta = dict(card, batch=batch, verified_at=now())
            q.execute("""INSERT INTO company_external_profiles
                (company_location_id,provider,external_id,canonical_url,metadata_json)
                VALUES (%s,%s,%s,%s,%s) RETURNING id""", (loc,provider,key,card['url'],Json(meta)))
            if not q.fetchone():
                raise ValueError('profile not saved')
            q.execute("""INSERT INTO company_identity_keys
                (company_id,company_location_id,key_type,normalized_value,source_url,confidence,verification_status)
                VALUES (%s,%s,'map_url',%s,%s,1.0,'verified') RETURNING id""",
                (co,loc,normalize_identity_url(card['url']),card['source_url']))
            if not q.fetchone():
                raise ValueError('key not saved')
        if commit:
            conn.commit()
        stats['inserted' if commit else 'would_insert'] = len(approved)
        return stats, approved
    finally:
        conn.close()


def main():
    os.umask(0o077)
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    p.add_argument('--verified-sha256')
    p.add_argument('--apply',action='store_true')
    args=p.parse_args()
    folder=args.folder
    lock=(folder/'apply.lock').open('a')
    fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    data=(folder/'search-plan.jsonl').read_bytes()
    digest=hashlib.sha256(data).hexdigest()
    rows=[json.loads(line) for line in data.splitlines()]
    jobs=plan(rows)
    if read(folder/'manifest.json') != dict(sha256=digest,jobs=jobs):
        raise ValueError('changed plan')
    verified=[]
    if args.verified_sha256:
        if not re.fullmatch('[0-9a-f]{64}',args.verified_sha256):
            raise ValueError('invalid digest')
        version=folder/('verified-'+args.verified_sha256+'.json')
        entries=(version if version.is_file() else folder/'verified.json').read_bytes()
        if hashlib.sha256(entries).hexdigest()!=args.verified_sha256:
            raise ValueError('review changed')
        verified=json.loads(entries)
    eligible,report=decisions(folder,rows,jobs,verified)
    stats,approved=write(rows,eligible,folder.name,args.apply)
    save(folder/'review.json',report)
    if not args.apply:
        save(folder/'preview.json',approved)
    print(json.dumps(dict(time=now(), searched=sum(r["state"]=="done" for r in report.values()), eligible=len(eligible), **stats)),flush=True)


if __name__=='__main__':
    main()
