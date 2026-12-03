import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { partnershipResultsCopy, partnershipAgreementCopy, partnershipInstructionCopy, partnershipActivityCopy, partnershipResultErrorCopy } from '@/i18n/partnershipResultsCopy';
import { PartnershipCollections, type PartnershipCollection } from './PartnershipCollections';
import { Button } from '@/components/ui/button';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { newAuth } from '@/lib/auth_new';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';
import { useContext, useEffect, useRef, useState } from 'react';

type Scope = { kind?: string; id?: string | null };
type Agreement = { relationship_status?: string; source_summary?: string; launch_status?: string; revision?: number; status?: string; terms?: Record<string, string>; terms_version?: number; instruction?: string; instruction_terms_version?: number; instruction_draft?: string; history?: Array<{ command: string; at: string; previous?: { instruction?: string; terms?: Record<string, string> } }> };
type Partner = { id: string; name: string; business_name: string; client_business_id: string; company_id?: string; agreement_json: Agreement; partnership_launched_at?: string; partnership_outcome_json?: { mechanic?: string; result?: unknown } };
type Results = { items: Partner[]; collections?: PartnershipCollection[]; locations?: Array<{ id: string; name: string; address?: string }>; counts: { partners: number; launched: number; preparing: number; launch_unrecorded?: number; needs_decision: number } };
const isPartner = (item: Partner) => item.agreement_json?.relationship_status === 'confirmed' || item.agreement_json?.status === 'confirmed';
const fieldKeys = [
  'details', 'our_actions', 'partner_actions', 'client_benefit', 'validity',
  'responsible', 'contact', 'trigger', 'record_result', 'promo_code',
];

export function PartnershipResults({ scope, mobile = false, openWork }: { scope: Scope; mobile?: boolean; openWork: (businessId?: string) => void }) {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [backToPartners, saveTerms, editTerms, confirmAgreement, unspecified, ...fieldLabels] = partnershipAgreementCopy[language];
  const [instructionTitle, copyInstruction, copyFailed, refreshInstruction, noInstruction, prepareInstruction, draftHint, saveDraft, approveInstruction] = partnershipInstructionCopy[language];
  const fields = fieldKeys.map((key, index) => ({ key, label: fieldLabels[index] }));
  const [resultsLabel, loadingLabel, selectScope, partners, launched, preparing, unrecorded, needsDecision,
    searchLabel, searchHint, emptySearch, workLinks, locations, noPartners, startSearch] = partnershipResultsCopy[language];
  const [confirmedAgreement, clarifyAgreement, unconfirmedAgreement, internalRecord, historyTitle,
    noResults, openWorkTabs, noTerms, clarifyTerms, termsAndInstruction, recordAgreement] = partnershipActivityCopy[language];
  const launchLabel = (item: Partner) => item.partnership_launched_at ? launched
    : item.agreement_json?.launch_status === 'preparing' ? preparing : unrecorded;
  const formatDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString(language);
  };
  const formatCount = (value: number | undefined) => (value ?? 0).toLocaleString(language);
  const [result, setResult] = useState<Results | null>(null);
  const [selected, setSelected] = useState('');
  const [terms, setTerms] = useState<Record<string, string>>({});
  const [instruction, setInstruction] = useState('');
  const [editing, setEditing] = useState(false);
  const [retry, loadFailed, saveFailed, conflict, unavailable, termsRequired, confirmFirst, refreshDraft] = partnershipResultErrorCopy[language];
  const [failureKind, setError] = useState<'load' | 'save' | 'conflict' | 'unavailable' | 'terms' | 'confirm' | 'refreshDraft' | 'copy' | ''>('');
  const error = failureKind && {
    load: loadFailed, save: saveFailed, conflict, unavailable, terms: termsRequired,
    confirm: confirmFirst, refreshDraft, copy: copyFailed,
  }[failureKind];
  const agreementErrors = new Map([
    ['Договорённость изменилась. Откройте её заново.', 'conflict'],
    ['Партнёр недоступен', 'unavailable'], ['Нет доступа к точке', 'unavailable'],
    ['Запишите условия договорённости', 'terms'], ['Сначала сохраните условия', 'terms'],
    ['Сначала подтвердите условия', 'confirm'],
    ['Сначала подготовьте черновик по актуальным условиям', 'refreshDraft'],
    ['Обновите черновик по подтверждённым условиям', 'refreshDraft'],
  ]);
  const showError = (failure: unknown, fallback: 'load' | 'save') => {
    const code = failure instanceof Error ? agreementErrors.get(failure.message) : undefined;
    switch (code) {
      case 'conflict': case 'unavailable': case 'terms': case 'confirm': case 'refreshDraft':
        setError(code);
        break;
      default:
        setError(fallback);
    }
  };
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [chooseLocation, setChooseLocation] = useState(false);
  const [search, setSearch] = useState('');
  const version = useRef(0);
  const query = new URLSearchParams({ scope_type: scope.kind || 'business', scope_id: scope.id || '' });
  const request = async (path: string, options: RequestInit = {}) => mobile
    ? fetch(`/api${path}`, { ...options, headers: mobileJsonHeaders() }).then(readMobileJson<Results>)
    : newAuth.makeRequest(path, options);
  const load = useLatestCallback(async (current = version.current) => {
    if (!scope.id) { setLoading(false); return; }
    try {
      const data = await request(`/partnership/results?${query}`);
      if (!Array.isArray(data?.items) || !data?.counts) throw new Error('Не удалось прочитать договорённости. Повторите загрузку.');
      if (current === version.current) { setResult(data); setError(''); }
    } catch (failure) { if (current === version.current) { setResult(null); setSelected(''); setTerms({}); setInstruction(''); showError(failure, 'load'); } }
    finally { if (current === version.current) setLoading(false); }
  });
  useEffect(() => {
    version.current += 1; setResult(null); setSelected(''); setTerms({}); setInstruction(''); setError(''); setBusy(false); setLoading(true); setChooseLocation(false);
    setSearch('');
    void load();
    return () => { version.current += 1; };
  }, [scope.kind, scope.id, load]);
  const partner = result?.items.find(item => item.id === selected);
  const agreement = partner?.agreement_json || {};
  const open = (item: Partner) => { setSelected(item.id); setTerms(item.agreement_json?.terms || {}); setInstruction(item.agreement_json?.instruction_draft || ''); setEditing(!item.agreement_json?.terms); };
  const change = async (command: string) => {
    if (!partner) return;
    const current = version.current;
    setBusy(true); setError('');
    try {
      await request(`/partnership/results/${encodeURIComponent(partner.id)}`, { method: 'POST', body: JSON.stringify({ scope_type: scope.kind, scope_id: scope.id, command, revision: agreement.revision || 0, terms, text: instruction, ...(command === 'prepare_instruction' ? { language } : {}) }) });
      if (current !== version.current) return;
      await load(current); setEditing(false);
    } catch (failure) { if (current === version.current) showError(failure, 'save'); }
    finally { if (current === version.current) setBusy(false); }
  };
  useEffect(() => { setInstruction(agreement.instruction_draft || ''); }, [selected, agreement.revision, agreement.instruction_draft]);
  const normalize = (value: string) => value.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim();
  const matching = (result?.items || []).filter(item => normalize([item.name, item.business_name, item.agreement_json?.terms?.details, item.agreement_json?.terms?.contact].filter(Boolean).join(' ')).includes(normalize(search)));
  const confirmed = matching.filter(isPartner);
  const pending = matching.filter(item => !isPartner(item));
  const stale = agreement.status !== 'confirmed' || agreement.instruction_terms_version !== agreement.terms_version;
  return <section className="space-y-4 rounded-2xl bg-background p-4 text-foreground shadow-sm" aria-label={resultsLabel}>
    {error ? <div role="alert">{error}<Button variant="outline" onClick={() => void load()}>{retry}</Button></div> : null}
    {loading ? <p role="status">{loadingLabel}</p> : null}
    {!scope.id ? <p>{selectScope}</p> : null}
    {partner ? <>
      <Button variant="ghost" className="min-h-11" onClick={() => setSelected('')}>{backToPartners}</Button>
      <h2 className="text-xl font-semibold text-balance">{partner.name}</h2><p>{partner.business_name}</p>
      <p>{agreement.status === 'confirmed' ? confirmedAgreement : isPartner(partner) ? clarifyAgreement : unconfirmedAgreement} {internalRecord}</p>
      {agreement.source_summary ? <p className="text-sm text-muted-foreground text-pretty">{agreement.source_summary}</p> : null}
      {editing ? <div className="space-y-3">{fields.map(({ key, label }) => <label key={key} className="block text-sm">{label}<textarea className="mt-1 min-h-20 w-full rounded-md border bg-background p-3" value={terms[key] || ''} onChange={event => setTerms({ ...terms, [key]: event.target.value })} /></label>)}<Button disabled={busy} onClick={() => void change('save')}>{saveTerms}</Button></div> : <>
        <dl className="space-y-3">{fields.filter(({ key }) => Boolean(agreement.terms?.[key])).map(({ key, label }) => <div key={key}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap text-pretty">{agreement.terms?.[key] || unspecified}</dd></div>)}</dl>
        <Button variant="outline" disabled={busy} onClick={() => setEditing(true)}>{editTerms}</Button>
        {agreement.status !== 'confirmed' && agreement.terms?.details ? <Button disabled={busy} onClick={() => void change('confirm')}>{confirmAgreement}</Button> : null}
      </>}
      <h3 className="text-lg font-semibold">{instructionTitle}</h3>
      {agreement.instruction && !stale ? <><p className="whitespace-pre-wrap">{agreement.instruction}</p><Button variant="outline" onClick={() => void navigator.clipboard.writeText(agreement.instruction || '').catch(() => setError('copy'))}>{copyInstruction}</Button></> : <p>{agreement.instruction ? refreshInstruction : noInstruction}</p>}
      <Button variant="outline" disabled={busy || agreement.status !== 'confirmed' || editing} onClick={() => void change('prepare_instruction')}>{prepareInstruction}</Button>
      {agreement.instruction_draft ? <div className="space-y-2"><label className="block">{draftHint}<textarea className="mt-2 min-h-64 w-full rounded-md border bg-background p-3" value={instruction} onChange={event => setInstruction(event.target.value)} /></label><Button variant="outline" disabled={busy} onClick={() => void change('save_instruction')}>{saveDraft}</Button><Button disabled={busy || instruction !== agreement.instruction_draft || agreement.status !== 'confirmed'} onClick={() => void change('approve_instruction')}>{approveInstruction}</Button></div> : null}
      <details><summary className="min-h-11 cursor-pointer py-3">{historyTitle}</summary>{partner.partnership_launched_at ? <p>{launched}: {formatDate(partner.partnership_launched_at)}</p> : <p>{unrecorded}</p>}{partner.partnership_outcome_json?.result ? <pre className="whitespace-pre-wrap break-words text-sm">{JSON.stringify(partner.partnership_outcome_json.result, null, 2)}</pre> : <p>{noResults}</p>}{agreement.history?.map((entry, index) => <div key={index} className="py-2"><p>{formatDate(entry.at)}</p>{entry.previous?.terms?.details ? <p>{entry.previous.terms.details}</p> : null}{entry.previous?.instruction ? <p className="whitespace-pre-wrap">{entry.previous.instruction}</p> : null}</div>)}<Button variant="outline" onClick={() => openWork(partner.client_business_id)}>{openWorkTabs}</Button></details>
    </> : result ? <>
      {scope.kind === 'network' && <PartnershipCollections collections={result.collections || []} mobile={mobile} />}
      <h2 className="text-xl font-semibold">{partners}: <span className="tabular-nums">{formatCount(result.counts.partners)}</span></h2>
      <p className="tabular-nums">{launched}: {formatCount(result.counts.launched)} · {preparing}: {formatCount(result.counts.preparing)} · {unrecorded}: {formatCount(result.counts.launch_unrecorded)} · {needsDecision}: {formatCount(result.counts.needs_decision)}</p>
      <label className="block text-sm">{searchLabel}<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={searchHint} className="mt-2 min-h-11 w-full rounded-md border bg-background px-3" /></label>
      {search.trim() && !matching.length ? <p role="status">{emptySearch}</p> : null}
      <Button variant="outline" className="min-h-11" onClick={() => scope.kind === 'network' ? setChooseLocation(true) : openWork()}>{workLinks}</Button>
      {scope.kind === 'network' ? <><Button variant="outline" onClick={() => setChooseLocation(!chooseLocation)}>{locations}</Button>{chooseLocation ? <div>{result.locations?.map(location => <Button key={location.id} variant="ghost" className="block min-h-11" onClick={() => openWork(location.id)}>{location.address || location.name}</Button>)}</div> : null}</> : null}
      {!confirmed.length && !search.trim() ? <div><p>{noPartners}</p><Button className="mt-3" onClick={() => scope.kind === 'network' ? setChooseLocation(true) : openWork()}>{startSearch}</Button></div> : confirmed.map(item => <button key={item.id} className="block min-h-11 w-full border-b py-4 text-left active:scale-[0.96]" onClick={() => open(item)}><b>{item.name}</b><p className="text-sm text-muted-foreground">{item.business_name} · {launchLabel(item)}</p><p className="text-pretty">{item.agreement_json.terms?.details || noTerms}</p>{item.agreement_json.status !== 'confirmed' ? <p className="text-sm text-muted-foreground">{clarifyTerms}</p> : null}<span className="text-sm underline">{termsAndInstruction}</span></button>)}
      {pending.length ? <details open={search.trim() ? true : undefined}><summary className="min-h-11 cursor-pointer py-3">{recordAgreement} ({formatCount(pending.length)})</summary>{pending.map(item => <Button key={item.id} variant="ghost" className="block min-h-11" onClick={() => open(item)}>{item.name} · {item.business_name}</Button>)}</details> : null}
    </> : null}
  </section>;
}
