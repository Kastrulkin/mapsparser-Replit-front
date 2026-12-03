import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { partnershipCollectionCopy } from '@/i18n/partnershipResultsCopy';
import { useContext, useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { newAuth } from '@/lib/auth_new';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';
import { PreparedPartnershipMessages } from './PreparedPartnershipMessages';

export type PartnershipCollection = { id: string; business_id: string; business_name: string; business_address: string; company_count: number; touch_count: number; prepared_count: number; created_at?: string };
type Props = { collections?: PartnershipCollection[]; businessId?: string; mobile?: boolean; children?: ReactNode };
export function PartnershipCollections({ collections, businessId, mobile = false, children }: Props) {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [loadError, retryLabel, loading, region, back, companies, touchpoints, title, description,
    saved, latest, fromHistory, openCollection] = partnershipCollectionCopy[language];
  const formatCount = (value: number) => value.toLocaleString(language);
  const [loaded, setLoaded] = useState<PartnershipCollection[] | null>(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setSelected(''); setLoaded(null); setError(false);
    if (collections || !businessId) return;
    const path = `/partnership/results?scope_type=business&scope_id=${encodeURIComponent(businessId)}`;
    const request = mobile ? fetch(`/api${path}`, { headers: mobileJsonHeaders() }).then(readMobileJson<{ collections?: PartnershipCollection[] }>) : newAuth.makeRequest(path);
    void request.then(data => { if (active) { setLoaded(data.collections || []); setSelected(data.collections?.[0]?.id || ''); } }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [collections, businessId, mobile, retry]);
  const items = collections || loaded;
  const current = items?.find(item => item.id === selected);
  if (error) return <div role="alert">{loadError}<Button variant="outline" onClick={() => setRetry(retry + 1)}>{retryLabel}</Button></div>;
  if (!items) return <p role="status">{loading}</p>;
  if (!items.length) return <>{children}</>;
  return <section aria-label={region} className="space-y-4">
    {current ? <>
      <Button variant="outline" onClick={() => setSelected('')}>{back}</Button>
      <header className="space-y-1"><h2 className="text-xl font-semibold">{current.business_address || current.business_name}</h2><p className="text-sm text-muted-foreground">{current.business_name} · {companies}: {formatCount(current.company_count)} · {touchpoints}: {formatCount(current.touch_count)}</p></header>
      <PreparedPartnershipMessages key={`${current.business_id}:${current.id}`} businessId={current.business_id} searchTaskId={current.id} mobile={mobile} />
    </> : <>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
      <div className="grid gap-3 sm:grid-cols-2">{items.map((item, index) => <article key={item.id} className="space-y-3 rounded-xl border border-border p-4">
        <h3 className="font-semibold">{item.business_address || item.business_name}</h3><p className="text-sm text-muted-foreground">{item.business_name}</p>
        <p>{companies}: {formatCount(item.company_count)} · {touchpoints}: {formatCount(item.touch_count)}</p>
        {item.created_at && <p className="text-xs text-muted-foreground">{saved} {new Date(item.created_at).toLocaleDateString(language)}{items.findIndex(other => other.business_id === item.business_id) === index ? ` · ${latest}` : ` · ${fromHistory}`}</p>}
        <Button variant="outline" className="h-auto min-h-11 w-full whitespace-normal text-left" onClick={() => setSelected(item.id)}>{openCollection} · {item.business_address || item.business_name}</Button>
      </article>)}</div>
    </>}
  </section>;
}
