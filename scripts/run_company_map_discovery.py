"""Resumable map discovery. No database writes. Run in the LocalOS app."""
import argparse
import collections
import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import concurrent.futures
from public_map_html import direct, website_cards, yandex_page
import time
import urllib.parse
import uuid

MAX_CALLS = 1000
PROVIDERS = ('yandex', '2gis', 'google')


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def read(path):
    return json.loads(path.read_text())


def save(path, data):
    temp = path.with_suffix('.part')
    temp.write_text(json.dumps(data, ensure_ascii=False))
    temp.replace(path)


def plan(rows):
    tasks = []
    points = set()
    for row in rows:
        uuid.UUID(row['company_id'])
        point = uuid.UUID(row['location_id'])
        if point in points:
            raise ValueError('duplicate')
        points.add(point)
        prefix = row['name'] + ', '
        query = row['query']
        if (not query.startswith(prefix) or not row['city'] or not row['address']
                or not query[len(prefix):] or tuple(row['providers']) != PROVIDERS
                or re.search(r'[@\r\n]|://|\d{7}|\+7\s*\(?\d', query)):
            raise ValueError('invalid search input')
        tasks.append(dict(query=query, ids=[row['location_id']]))
    return tasks


def check_registry(rows):
    import psycopg2
    conn = psycopg2.connect(os.environ['DATABASE_URL'])
    try:
        conn.set_session(readonly=True)
        cursor = conn.cursor()
        cursor.execute("""SELECT l.id, c.id, c.canonical_name, l.city, l.address
            FROM company_locations l JOIN companies c ON l.company_id=c.id
            WHERE l.status='active' AND c.status<>'merged'""")
        current = {str(point): (str(company), *(' '.join((t or '').replace('\u200b', '').split()).strip(' ,')
                   for t in fields)) for point, company, *fields in cursor}
        return {r['location_id'] for r in rows if current.get(r['location_id']) ==
                (r['company_id'], r['name'], r['city'], r['address'])}
    finally:
        conn.close()


def sources(rows):
    import psycopg2
    conn=psycopg2.connect(os.environ['DATABASE_URL'])
    try:
        conn.set_session(readonly=True)
        q=conn.cursor()
        q.execute("""SELECT company_location_id, source_url, NULL FROM company_observations WHERE invalidated_at IS NULL
          UNION ALL SELECT company_location_id,source_url,CASE WHEN contact_type='website' THEN value END
              FROM company_contact_points WHERE invalidated_at IS NULL
          UNION ALL SELECT company_location_id, source_url,website FROM prospectingleads
          UNION ALL SELECT company_location_id,canonical_url,CASE WHEN provider='website' THEN canonical_url END
              FROM company_external_profiles WHERE status='active'
          UNION ALL SELECT company_location_id,normalized_value,NULL FROM company_identity_keys
              WHERE key_type='map_url' AND verification_status<>'rejected'""")
        wanted={r['location_id'] for r in rows}
        links=collections.defaultdict(set)
        domains=collections.defaultdict(set)
        websites=collections.defaultdict(set)
        for loc,url,site in q:
            point=str(loc)
            if point in wanted and url:
                card=direct(url)
                if card:
                    links[point].add(card)
            if site and loc:
                host=site_host(site)
                if host:
                    domains[host].add(point)
                    if point in wanted:
                        websites[point].add(site.split('?')[0].split('#')[0])
        results={}
        for row in rows:
            point=row['location_id']
            options=sorted((s for s in websites[point] if len(domains[site_host(s)])==1),
                           key=lambda s:(not s.startswith('https:'),len(s),s))
            results[point]=dict(site=next(iter(options),None),links=sorted(links[point]))
        return results
    finally:
        conn.close()


def site_host(site):
    try:
        parts=urllib.parse.urlsplit(site)
        if parts.scheme not in ('https','http') or not parts.hostname or parts.hostname!=parts.netloc:
            return
        host=parts.hostname.removeprefix('www.')
        if not re.fullmatch('[a-z0-9.-]+[.][a-z-]+',host) or re.search(
                r'(^|\.)(?:google\.[a-z]+|yandex\.[a-z]+|2gis\.[a-z]+|vk\.com|t\.me|instagram\.com|ok\.ru|facebook\.com|totadres\.ru|eventcatalog\.ru|fabricators\.ru|localos\.pro|goo\.gl|wa\.me|youtube\.com|ya\.ru|avito\.ru|zoon\.ru|wikipedia\.org|taplink\.cc)$',host):
            return
        if re.search(r'(?i)logout|delete|unsubscribe|cancel|login|payment|activate|admin|token|/api/|confirm|download|\.(pdf|zip)$|\\',parts.path):
            return
        return host
    except ValueError:
        return


def fetch(url):
    from core.outbound_network import public_pinned_get
    return public_pinned_get(url,headers={'User-Agent':'LocalOS-public-address-research/1.0 (+https://localos.pro)'},
                             timeout=9,max_bytes=3500000)


def site_scan(url):
    from services.contact_intelligence_service import _contact_pages, _decode_website_html
    root=site_host(url)
    pages=[url]
    seen=set()
    found={}
    errors=[]
    read_count=0
    while root and pages and len(seen)<4:
        page=pages.pop(0)
        if page in seen or site_host(page)!=root:
            continue
        if seen:
            time.sleep(1)
        seen.add(page)
        try:
            res=fetch(page)
            if res.status_code in (403,429):
                errors.append(str(res.status_code))
                break
            if 300<=res.status_code<400:
                dest=urllib.parse.urljoin(page,res.headers.get('location',''))
                if site_host(dest)==root and not urllib.parse.urlsplit(dest).query:
                    pages.insert(0,dest)
                continue
            content=res.headers.get('content-type','')
            if res.status_code!=200 or 'html' not in content.lower():
                errors.append(str(res.status_code))
                continue
            raw=_decode_website_html(res.body, content)
            read_count+=1
            for card in website_cards(raw):
                found[card['url']]=dict(card,website=page)
            if read_count==1:
                for link in _contact_pages(raw,page,limit=5,extra_hints=('office','как добраться','филиалы')):
                    if not urllib.parse.urlsplit(link).query:
                        pages.append(link)
        except Exception:
            errors.append('unavailable')
    return dict(pages=read_count,cards=list(found.values()),errors=errors)


def websites(folder,tasks,valid,limit):
    info=read(folder/'sources.json')
    def scan(job):
        point=job['ids'][0]
        path=folder/'web'/point
        if point not in valid or path.exists() or (folder/'PAUSE').exists():
            return
        url=info[point]['site']
        if url:
            save(path,dict(site_scan(url),location_id=point,finished=now()))
    pool=concurrent.futures.ThreadPoolExecutor(max_workers=4)
    try:
        list(pool.map(scan,tasks[:limit]))
    finally:
        pool.shutdown()


def search(query):
    url='https://yandex.ru/maps/?text='+urllib.parse.quote(query,safe='')
    res=fetch(url)
    target=res.headers.get('location','')
    raw=res.body.decode('utf-8',errors='replace')
    if res.status_code in (403,429) or re.search(r'(?i)showcaptcha|вы не робот|smartcaptcha|/captcha/',target+' '+raw[:9000]):
        return 'blocked',[]
    if res.status_code!=200:
        return 'http_'+str(res.status_code),[]
    cards=yandex_page(raw)
    return ('done',cards) if cards is not None else ('unparsed',[])


def run(folder,tasks,valid,limit):
    failures=0
    sent=0
    for i,task in enumerate(tasks):
        path=folder/f'{i:04}.json'
        if path.exists():
            continue
        if sent>=limit or (folder/'PAUSE').exists():
            break
        if not valid.issuperset(task['ids']):
            save(path,dict(task,state='changed',cards=[]))
            continue
        if sent:
            time.sleep(7)
        if (folder/'PAUSE').exists():
            break
        try:
            state,cards=search(task['query'])
        except Exception:
            state,cards='unavailable',[]
        sent+=1
        if state=='blocked':
            save(folder/'challenge.json',dict(time=now(),index=i))
            print('Challenge or rate limit. Search paused.',flush=True)
            break
        save(path,dict(task,state=state,cards=cards,finished=now()))
        failures=0 if state=='done' else failures+1
        if failures>=3:
            print('Three consecutive failures. Search paused.',flush=True)
            break
        if sent%25==0:
            summary(folder,tasks)


def refine(folder, rows, tasks, valid, limit):
    """One independent address check per unresolved point, for human review only."""
    from apply_company_map_discovery import address_candidate, matches, norm, mall_street

    target = folder/'address'
    target.mkdir(exist_ok=True)
    sent = failures = 0
    for i, (row, job) in enumerate(zip(rows, tasks, strict=True)):
        point = row['location_id']
        first = folder/f'{i:04}.json'
        output = target/f'{i:04}.json'
        if sent >= limit or (folder/'PAUSE').exists() or (folder/'challenge.json').exists():
            break
        if point not in valid or output.exists() or not first.exists():
            continue
        previous = read(first)
        if previous['ids'] != [point] or previous['query'] != job['query']:
            raise ValueError('job mismatch')
        if previous['state'] != 'done' or any(matches(row, c) for c in previous['cards']):
            continue
        address = mall_street(row['address']) or row['address']
        if not re.search(r'\d', address):
            continue
        # Search by address alone when the full name + address was already tried.
        parts = [row['city'], address]
        if norm(address) not in norm(job['query']):
            parts.insert(0, row['name'])
        query = ', '.join(parts)
        if len(query) > 300 or re.search(r'[@\r\n]|://|\d{7}|\+7\s*\(?\d', query):
            continue
        if sent:
            time.sleep(7)
        if (folder/'PAUSE').exists():
            break
        try:
            state, cards = search(query)
        except Exception:
            state, cards = 'unavailable', []
        sent += 1
        if state == 'blocked':
            save(folder/'challenge.json', dict(time=now(), index=i, stage='address'))
            break
        findings = []
        for card in cards:
            closed = card.get('closed') or card.get('status') != 'open'
            kind = address_candidate(row, dict(card, closed=False, status='open') if closed else card)
            if kind:
                findings.append(dict(card, match='check_status' if closed else kind))
        save(output, dict(query=query, ids=[point], state=state, finished=now(), cards=findings))
        failures = 0 if state == 'done' else failures + 1
        if failures >= 3:
            break


def summary(folder,tasks):
    states=collections.Counter()
    hints=collections.Counter()
    info=read(folder/'sources.json')
    sites=pages=0
    for i,task in enumerate(tasks):
        path=folder/f'{i:04}.json'
        point=task['ids'][0]
        states[read(path)['state'] if path.exists() else 'pending']+=1
        web=folder/'web'/point
        for provider in {v[0] for v in info[point]['links']}:
            hints['archive_'+provider]+=1
        if web.exists():
            sites+=1
            result=read(web)
            pages+=result['pages']
            for provider in {v['provider'] for v in result['cards']}:
                hints['web_'+provider]+=1
    print(json.dumps(dict(time=now(),companies=len(tasks),yandex=states,sites=sum(bool(x['site']) for x in info.values()),
                     sites_attempted=sites,web_pages=pages,hints=hints,challenge=(folder/'challenge.json').exists())),flush=True)


def main():
    os.umask(0o077)
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('action',choices=['prepare','run','refine','websites','status'])
    parser.add_argument('--limit',type=int,default=MAX_CALLS)
    args=parser.parse_args()
    folder=args.folder
    lock=(folder/('run.lock' if args.action=='refine' else args.action+'.lock')).open('a')
    if args.action!='status':
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    source=(folder/'search-plan.jsonl').read_bytes()
    rows=[json.loads(line) for line in source.splitlines()]
    tasks=plan(rows)
    target=folder/'manifest.json'
    manifest=dict(sha256=hashlib.sha256(source).hexdigest(),jobs=tasks)
    if args.action=='prepare' and not target.exists():
        if not rows or len(tasks)>MAX_CALLS or len(check_registry(rows))!=len(rows):
            raise ValueError('plan size or registry mismatch')
        (folder/'web').mkdir(exist_ok=True)
        save(folder/'sources.json',sources(rows))
        save(target,manifest)
    if not target.exists() or read(target)!=manifest:
        raise ValueError('queue manifest mismatch')
    if args.action=='run' and not (folder/'challenge.json').exists():
        run(folder,tasks,check_registry(rows),args.limit)
    if args.action=='refine':
        refine(folder,rows,tasks,check_registry(rows),min(args.limit,MAX_CALLS))
    if args.action=='websites':
        websites(folder,tasks,check_registry(rows),args.limit)
    summary(folder,tasks)


if __name__=='__main__':
    main()
