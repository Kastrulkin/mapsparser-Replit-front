import sys,json
sys.path.insert(0,'/app/src')
from psycopg2.extras import Json
from pg_db_utils import get_db_connection
c=get_db_connection();q=c.cursor();q.execute("SET LOCAL lock_timeout='5s'")
q.execute('SELECT * FROM company_social_source_links WHERE id=%s FOR UPDATE',('26261338-57ab-4e96-add8-9d094624d8b9',));target=dict(q.fetchone());assert str(target['company_id'])=='d2e37653-6403-49da-ac8f-493c580fd39e'
source=dict(id='2278fdd8-5d69-471b-bc05-160ae04455bc',company_id='3ef33e00-f2a4-4893-a73d-7cafddf68c1b',company_location_id='c7a59096-371a-43bf-95f1-0eeda1f7db72',source_id='9edd5852-0a87-476a-9212-2e82282b11f6',relation_type='unconfirmed',confidence='0.6500',verification_status='observed',created_at='2026-08-24 13:34:12.923626+00:00',evidence_json=dict(lead_id='402f5ce1-cce8-4d3c-80fd-714ee18ab2d0',canonical_url='https://t.me/extraspa',discovered_url='https://t.me/extraspa',relation_claim='unconfirmed_until_verified',discovery_origin='official_mall_and_website_enrichment'))
evidence=target['evidence_json'] or {};history=evidence.get('merged_source_links',[])
if not any(v.get('id')==source['id'] for v in history):history.append(source)
evidence['merged_source_links']=history
q.execute('UPDATE company_social_source_links SET evidence_json=%s,updated_at=NOW() WHERE id=%s',(Json(evidence),target['id']));c.commit();print(json.dumps(dict(preserved_collapsed_social_source=source['id'],canonical_social_link=str(target['id']),historical_links=len(history))));c.close()
