import { outreachWebSearchSetupLabel } from '@/i18n/outreachWebSearchCopy';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { outreachSearchFormCopy, outreachSearchCriteriaCopy, outreachSearchEmailCopy, outreachSearchLimitsCopy, outreachSearchReviewCopy, outreachSearchErrorCopy, outreachSearchReasonCopy, outreachSearchRecoveryCopy, outreachSearchHistoryCopy, outreachSearchSavedCopy, outreachSearchDraftCopy } from '@/i18n/outreachSearchFormCopy';
import { useContext, useCallback, useEffect, useRef, useState } from 'react';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { OutreachGroupCard, type GroupPresentation } from './OutreachGroupCard';
import type { SearchTaskGroup } from './partnershipSearchGroups';

type Config = { requirements?: string[]; search_geography?: string[]; mode?: 'find_only' | 'prepare_only' | 'auto_send'; billing_mode?: 'fixed_per_call' | 'shared_balance_actual'; search_call_cap_cents?: number; target_count?: number; agency_country?: string; sold_destination?: string; max_qualification_calls?: number; max_draft_attempts?: number; riderra_shortage_only?: boolean; evidence_terms: string[]; language: string; audience: string; offer: string; queries: { query: string; city: string }[]; max_search_calls: number; max_candidates: number; batch_size: number; search_budget_cents: number };
type Task = { presentation?: GroupPresentation; id: string; display_name?: string; created_at?: string; updated_at?: string; report?: { found?: number; imported?: number; awaiting_check?: number; checking?: number; checked?: number; verification_failed?: number; excluded?: number; duplicates?: number; eligible: number; shortfall?: number; prepared: number; queued?: number; confirmed_sent?: number; replies?: number; delivery_uncertain?: number; ai_needs_review?: number; credit_limit?: number; credit_estimate_only?: boolean; credits_charged?: number }; revision: string; stage: string; status: string; config: Config; state: { history?: { action: string; at?: string }[]; started?: boolean; search_calls?: number; lead_ids?: string[]; blocker?: string; inflight_search?: boolean; search_credit_reservation_id?: string; qualifications?: Record<string, { status: string; reason?: string }>; campaign_results?: Record<string, { status: string; campaign_id?: string; lead_id?: string; reason_code?: string; reason?: string }> } };

export function OutreachContinuation({ businessId, selectedTaskId, onTasksChange, onTaskConfirmed, compact = false, demoMode = false }: { businessId: string; selectedTaskId?: string; compact?: boolean; demoMode?: boolean; onTasksChange?: (tasks: SearchTaskGroup[]) => void; onTaskConfirmed?: (taskId: string) => void }) {
  const locale = useContext(LanguageContext)?.language ?? 'ru';
  const [title, intro, , , newSearch, editSearch, reviewCriteria, instructions, reviewPlan, cancel] = outreachSearchFormCopy[locale];
  const [criteriaTitle, audienceLabel, audienceHint, countLabel, geographyLabel, geographyHint, requirementsLabel, requirementsHint] = outreachSearchCriteriaCopy[locale];
  const [outcomeLabel, contactsOnly, contactsAndEmails, currentRules, sendingHint, emailTitle, offerLabel, emailLanguage, languageHint] = outreachSearchEmailCopy[locale];
  const [shortageLabel, limitTitle, queryLabel, queryHint, evidenceLabel, evidenceHint, searchCountLabel, budgetLabel, estimate, emailCost, searchOnly] = outreachSearchLimitsCopy[locale];
  const [reviewTitle, reviewTarget, geography, draftMode, quotedCost, reviewRequirements, defaultRequirements, tours, newSearchNotice, awaitingApproval, approveContinue, startNewSearch, changeCriteria] = outreachSearchReviewCopy[locale];
  const [historySettings, renameSearch, searchName, saveName, reconcile, checkingCost, sharedBalance, retryFailed, stopSearch] = outreachSearchRecoveryCopy[locale];
  const [historyTitle, imported, excluded, duplicates, awaitingCheck, checking, verificationFailed, queriesUsed,
    started, resumed, paused, stopped, renamed, settingsChanged] = outreachSearchHistoryCopy[locale];
  const [savedCriteria, approvedRules, shortageNotice, costPerQuery, reservation, withinLimits, draftResults, reviewCampaign, needsReview] = outreachSearchSavedCopy[locale];
  const [preparingDraft, senderRequired, evidenceRequired, revisionRequired, draftingFailed, reconcileDraft, contactRequired] = outreachSearchDraftCopy[locale];
  const draftReasons = new Map([
    ['preparing', preparingDraft], ['needs_sender_setup', senderRequired], ['needs_evidence', evidenceRequired],
    ['continuation_evidence_missing', evidenceRequired], ['needs_revision', revisionRequired],
    ['needs_generation', draftingFailed], ['failed', draftingFailed], ['campaign_preparation_failed', draftingFailed],
    ['campaign_result_uncertain', reconcileDraft], ['needs_channel_setup', contactRequired],
  ]);
  const historyActions = new Map([
    ['start', started], ['resume', resumed], ['pause', paused], ['stop', stopped], ['rename', renamed],
  ]);
  const formatCount = (value: number | undefined) => (value ?? 0).toLocaleString(locale);
  const [enabled, setEnabled] = useState(false);
  const [supportsShortage, setSupportsShortage] = useState(false);
  const [shortageOnly, setShortageOnly] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [items, setItems] = useState<Task[]>([]);
  const [editing, setEditing] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [audience, setAudience] = useState('');
  const [offer, setOffer] = useState('');
  const [mode, setMode] = useState<'find_only' | 'prepare_only' | 'auto_send'>('prepare_only');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [searchCreditsPerCall, setSearchCreditsPerCall] = useState(5);
  const [maxSearchCalls, setMaxSearchCalls] = useState(10);
  const [targetCount, setTargetCount] = useState(100);
  const [agencyCountry, setAgencyCountry] = useState('');
  const [requirements, setRequirements] = useState('');
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const [soldDestination, setSoldDestination] = useState('');
  const scope = useRef(0);
  const [language, setLanguage] = useState('en');
  const [evidenceTerms, setEvidenceTerms] = useState('');
  const errorCopy = outreachSearchErrorCopy[locale];
  const [invalidFields, setFieldErrors] = useState<Partial<Record<'audience' | 'geography' | 'requirements', boolean>>>({});
  const fieldErrors = {
    audience: invalidFields.audience && errorCopy.audience,
    geography: invalidFields.geography && errorCopy.geography,
    requirements: invalidFields.requirements && errorCopy.requirements,
  };
  const reasonCopy = outreachSearchReasonCopy[locale];
  const [errorCode, setError] = useState<keyof typeof errorCopy | keyof typeof reasonCopy | 'web_search_not_configured' | ''>('');
  const errors = { ...errorCopy, ...reasonCopy, web_search_not_configured: outreachWebSearchSetupLabel(locale) };
  const error = errorCode && errors[errorCode];
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<{ actionId: string; config: Config; creditLimit: number; createsNewSearch?: boolean } | null>(null);
  const [renamingId, setRenamingId] = useState('');
  const [newName, setNewName] = useState('');
  const load = useCallback(async () => {
    return newAuth.makeRequest(`/partnership/continuations?business_id=${encodeURIComponent(businessId)}`);
  }, [businessId]);
  useEffect(() => {
    if (demoMode) {
      onTasksChange?.([]);
      return;
    }
    let active = true;
    let working = false;
    let hasData = false;
    let inFlight = false;
    scope.current += 1;
    setFieldErrors({}); setItems([]); setEnabled(false); setSupportsShortage(false); setShortageOnly(false); setError(''); setEditing(false); setEditingTask(null); setBusy(false); setReview(null); setRenamingId(''); setMode('prepare_only'); setAudience(''); setOffer(''); setQuery(''); setCity(''); setAgencyCountry(''); setSoldDestination(''); setRequirements('');
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try { const result = await load(); if (active) { hasData = true; working = (result.items || []).some((item: Task) => item.presentation?.active); setItems(result.items || []); onTasksChange?.(result.items || []); setEnabled(result.enabled === true); setSupportsShortage(result.supports_shortage_replenishment === true); setError(''); } }
      catch { if (active) setError(hasData ? 'refresh' : 'load'); }
      finally { inFlight = false; }
    };
    void refresh();
    let lastRefresh = Date.now();
    const tick = () => {
      const interval = working && !document.hidden ? 3000 : 15000;
      if (Date.now() - lastRefresh >= interval) { lastRefresh = Date.now(); void refresh(); }
    };
    const focusRefresh = () => { if (!document.hidden) { lastRefresh = Date.now(); void refresh(); } };
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', focusRefresh);
    window.addEventListener('focus', focusRefresh);
    return () => { scope.current += 1; active = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', focusRefresh); window.removeEventListener('focus', focusRefresh); };
  }, [demoMode, load, onTasksChange]);
  const mutate = async (path: string, body: object) => {
    const epoch = scope.current;
    setBusy(true); setError('');
    try {
      await newAuth.makeRequest(path, { method: 'POST', body: JSON.stringify({ business_id: businessId, ...body }) });
      if (epoch !== scope.current) return;
      const result = await load(); if (epoch === scope.current) { setItems(result.items || []); onTasksChange?.(result.items || []); setEditing(false); }
    } catch { if (epoch === scope.current) setError('action'); }
    finally { if (epoch === scope.current) setBusy(false); }
  };
  const preview = async (config: Config) => {
    const errors: typeof invalidFields = {};
    if (!config.audience.trim()) errors.audience = true;
    if (!config.search_geography?.length || config.search_geography.length > 20 || config.search_geography.some(value => value.length > 120)) errors.geography = true;
    if ((config.requirements?.length || 0) > 10 || config.requirements?.some(value => value.length > 300)) errors.requirements = true;
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    const epoch = scope.current;
    setBusy(true); setError('');
    try {
      const result = await newAuth.makeRequest(editingTask ? `/partnership/continuations/${editingTask.id}` : '/partnership/continuations', {
        method: 'POST', body: JSON.stringify({ business_id: businessId, operation: 'preview', request_id: requestId, config }),
      });
      if (epoch !== scope.current) return;
      if (result.status === 'blocked' || result.status === 'clarification_required' || result.status === 'validation_error') {
        setReview(null);
        switch (result.reason_code) {
          case 'web_search_not_configured':
          case 'openclaw_research_not_configured':
          case 'letter_language_required':
          case 'invalid_language':
          case 'audience_and_offer_required':
          case 'public_source_url_required':
            setError(result.reason_code);
            break;
          default:
            setError(result.status === 'blocked' ? 'source' : 'preview');
        }
        return;
      }
      if (!result.approval?.action_id) throw new Error('approval_missing');
      setReview({ actionId: result.approval.action_id, config: result.config, creditLimit: result.credit_quote.total_max, createsNewSearch: result.creates_new_search === true });
    } catch { if (epoch === scope.current) setError('preview'); }
    finally { if (epoch === scope.current) setBusy(false); }
  };
  const confirmReview = async () => {
    if (!review) return;
    const epoch = scope.current;
    setBusy(true); setError('');
    try {
      const result = await newAuth.makeRequest(`/operator/actions/${encodeURIComponent(review.actionId)}/confirm`, {
        method: 'POST', body: JSON.stringify({ business_id: businessId }),
      });
      if (epoch !== scope.current) return;
      if (result.operator_result?.status !== 'completed') throw new Error('start_blocked');
      const refreshed = await load();
      if (epoch !== scope.current) return;
      setItems(refreshed.items || []); onTasksChange?.(refreshed.items || []);
      setReview(null); setEditing(false); setEditingTask(null);
      const confirmedTaskId = result.operator_result?.task?.id || result.operator_result?.job_id;
      if (confirmedTaskId) onTaskConfirmed?.(confirmedTaskId);
    } catch { if (epoch === scope.current) setError('start'); }
    finally { if (epoch === scope.current) setBusy(false); }
  };
  if (demoMode) return null;
  if (!enabled) return error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null;
  return <section aria-labelledby="outreach-continuation-title" className="space-y-3 rounded-lg border p-4">
    <h2 hidden={compact} id="outreach-continuation-title" className="text-lg font-semibold">{title}</h2>
    <p hidden={compact} className="text-sm text-muted-foreground">{intro}</p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {items.filter(task => selectedTaskId ? task.id === selectedTaskId : !compact).map(task => <div key={task.id} className={compact ? "space-y-3" : "space-y-3 border-t pt-4"}>
      <OutreachGroupCard compact={compact} name={task.display_name || task.config.audience} presentation={task.presentation} busy={busy} onAction={(action) => {
        if (action.kind === 'draft_resume') void mutate(`/partnership/continuations/${task.id}`, { action: 'resume_letters', revision: task.revision });
        else void mutate(`/partnership/continuations/${task.id}`, { action: action.action, revision: task.revision });
      }} />
      <details open={!compact}><summary className="min-h-10 cursor-pointer py-2 text-sm">{historySettings}</summary><div className="space-y-3">
      <details><summary className="min-h-10 cursor-pointer py-2 text-sm">{historyTitle}</summary>
        <div className="space-y-2 py-2 text-sm text-muted-foreground">
          {locale === 'ru' && <p>{task.stage.replace(/DeepSeek/gi, 'ИИ')}</p>}
          <p>{imported}: {formatCount(task.report?.imported)} · {excluded}: {formatCount(task.report?.excluded)} · {duplicates}: {formatCount(task.report?.duplicates)}</p>
          <p>{awaitingCheck}: {formatCount(task.report?.awaiting_check)} · {checking}: {formatCount(task.report?.checking)} · {verificationFailed}: {formatCount(task.report?.verification_failed)}</p>
          {!!task.state.history?.length && <ol className="space-y-1">{task.state.history.map((entry, index) => <li key={index}>
            {historyActions.get(entry.action) ?? settingsChanged}{entry.at ? ` · ${new Date(entry.at).toLocaleString(locale)}` : ''}
          </li>)}</ol>}
          <p>{queriesUsed}: {formatCount(task.state.search_calls)} / {formatCount(task.config.max_search_calls)}</p>
        </div>
      </details>
      {!['running', 'queued', 'cancelled'].includes(task.status) && <Button variant="outline" disabled={busy} onClick={(event) => {
        returnFocus.current = event.currentTarget;
        setFieldErrors({}); setError(''); setEditingTask(task); setEditing(true); setReview(null); setRequestId(crypto.randomUUID());
        setAudience(task.config.audience); setAgencyCountry(task.config.agency_country || ''); setSoldDestination(task.config.sold_destination || '');
        setOffer(task.config.offer || ''); setLanguage(task.config.language); setMode(task.config.mode || 'find_only');
        setTargetCount(task.config.target_count || 10); setMaxSearchCalls(task.config.max_search_calls);
        setSearchCreditsPerCall(Math.ceil((task.config.search_call_cap_cents || 50) / 10));
        setQuery(task.config.queries[0]?.query || ''); setCity(task.config.queries.map(value => value.city).join('\n'));
        setEvidenceTerms((task.config.evidence_terms || []).join(','));
        setRequirements((task.config.requirements ?? (task.config.sold_destination ? [`Продают туры на ${task.config.sold_destination}`] : [])).join('\n'));
        setCity((task.config.search_geography ?? (task.config.agency_country ? [task.config.agency_country] : task.config.queries.map(value => value.city))).join('\n'));
      }}>{editSearch}</Button>}
      <button className="min-h-10 text-sm underline" type="button" onClick={() => { setRenamingId(task.id); setNewName(task.display_name || task.config.audience); }}>{renameSearch}</button>
      {renamingId === task.id && <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); if (newName.trim()) { void mutate(`/partnership/continuations/${task.id}`, { action: 'rename', revision: task.revision, display_name: newName.trim() }); setRenamingId(''); } }}><Input aria-label={searchName} maxLength={120} value={newName} onChange={(event) => setNewName(event.target.value)} /><Button type="submit" disabled={busy || !newName.trim()}>{saveName}</Button></form>}
      <details><summary className="cursor-pointer text-sm">{savedCriteria}</summary>
        <p className="text-sm">{task.config.mode === 'find_only' ? searchOnly : task.config.mode === 'auto_send' ? approvedRules : draftMode}</p>
        <p className="whitespace-pre-wrap text-sm">{task.config.offer}</p>
        {task.config.riderra_shortage_only && <p className="text-sm">{shortageNotice}</p>}
        <ul className="text-sm">{task.config.queries.map((q, i) => <li key={i}>{q.query} — {q.city}</li>)}</ul>
        <p className="text-sm">{costPerQuery.replace('{amount}', formatCount(task.config.billing_mode === 'shared_balance_actual' ? Math.ceil((task.config.search_call_cap_cents ?? 50) / 10) : Math.ceil(task.config.search_budget_cents / task.config.max_search_calls / 10)))} {task.config.billing_mode === 'shared_balance_actual' ? reservation : withinLimits}</p>
      </details>
      {Object.keys(task.state.campaign_results || {}).length > 0 && <details><summary className="cursor-pointer text-sm">{draftResults}</summary><ul className="text-sm">{Object.entries(task.state.campaign_results || {}).map(([id, result]) => <li key={id}>{result.campaign_id ? <a className="underline" href={`/dashboard/partnerships?lead=${encodeURIComponent(result.lead_id || "")}`}>{reviewCampaign}</a> : draftReasons.get(result.reason_code ?? result.reason ?? '') ?? draftReasons.get(result.status) ?? needsReview}</li>)}</ul></details>}
      {task.status !== 'cancelled' && <div className="flex flex-wrap gap-2">
        {task.status === 'waiting_for_review' && task.state.inflight_search && task.config.billing_mode !== 'shared_balance_actual' && <Button variant="outline" disabled={busy} onClick={() => void mutate(`/partnership/continuations/${task.id}`, { action: 'acknowledge_search', revision: task.revision })}>{reconcile.replace('{amount}', Math.ceil(task.config.search_budget_cents / task.config.max_search_calls / 10).toLocaleString(locale))}</Button>}
        {task.status === 'waiting_for_review' && task.state.inflight_search && task.config.billing_mode === 'shared_balance_actual' && <p className="text-sm">{checkingCost}</p>}
        {task.status === 'waiting_for_review' && task.state.blocker === 'search_provider_minimum_exceeds_call_limit' && task.config.billing_mode !== 'shared_balance_actual' && <Button disabled={busy} onClick={() => void mutate(`/partnership/continuations/${task.id}`, { action: 'use_shared_balance', revision: task.revision })}>{sharedBalance}</Button>}
        {['waiting_for_review', 'failed', 'completed'].includes(task.status) && [...Object.values(task.state.qualifications || {}), ...Object.values(task.state.campaign_results || {})].some(item => ['failed'].includes(item.status)) && <Button variant="outline" disabled={busy} onClick={() => void mutate(`/partnership/continuations/${task.id}`, { action: 'retry_failed', revision: task.revision })}>{retryFailed}</Button>}
        {task.status !== 'completed' && !task.state.search_credit_reservation_id && <Button variant="ghost" disabled={busy} onClick={() => void mutate(`/partnership/continuations/${task.id}`, { action: 'stop', revision: task.revision })}>{stopSearch}</Button>}
      </div>}
      </div></details>
    </div>)}
    <Button variant={items.length ? 'outline' : 'default'} onClick={(event) => { returnFocus.current = event.currentTarget; setRequestId(crypto.randomUUID()); setReview(null); setEditingTask(null); setAudience(''); setOffer(''); setQuery(''); setCity(''); setAgencyCountry(''); setSoldDestination(''); setRequirements(''); setError(''); setFieldErrors({}); setTargetCount(10); setMaxSearchCalls(3); setSearchCreditsPerCall(5); setLanguage('en'); setEvidenceTerms(''); setShortageOnly(false); setMode('find_only'); setEditing(true); }}>{newSearch}</Button>
    <Dialog open={editing} onOpenChange={(open) => { if (!busy) setEditing(open); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus.current?.focus(); }}>
      <DialogTitle>{review ? reviewCriteria : editingTask ? editSearch : newSearch}</DialogTitle>
      <DialogDescription>{instructions}</DialogDescription>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {review ? <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
        <h3 className="font-medium">{reviewTitle}</h3>
        <p>{reviewTarget.replace('{count}', review.config.target_count?.toLocaleString(locale) ?? '—')} {review.config.audience}</p>
        <p>{geography}: {(review.config.search_geography ?? [review.config.agency_country]).filter(Boolean).join(', ') || '—'}</p>
        <p>{review.config.mode === 'find_only' ? searchOnly : draftMode}</p>
        <p>{quotedCost.replace('{amount}', review.creditLimit.toLocaleString(locale))}</p>
        <p>{reviewRequirements}: {(review.config.requirements ?? (review.config.sold_destination
          ? [tours.replace('{destination}', () => review.config.sold_destination ?? '')] : [])).join('; ') || defaultRequirements}</p>
        {review.createsNewSearch && <p role="status">{newSearchNotice}</p>}
        <p>{awaitingApproval}</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void confirmReview()}>{editingTask && !review.createsNewSearch ? approveContinue : startNewSearch}</Button>
          <Button variant="outline" disabled={busy} onClick={() => { setReview(null); setRequestId(crypto.randomUUID()); }}>{changeCriteria}</Button>
        </div>
      </div> : <form className="space-y-3" onSubmit={event => { event.preventDefault(); void preview({ mode, billing_mode: 'shared_balance_actual', search_call_cap_cents: searchCreditsPerCall * 10, audience, offer, language, target_count: targetCount, agency_country: city === agencyCountry ? agencyCountry : '', sold_destination: requirements === `Продают туры на ${soldDestination}` ? soldDestination : '', requirements: requirements.split('\n').map(value => value.trim()).filter(Boolean), search_geography: city.split('\n').map(value => value.trim()).filter(Boolean), riderra_shortage_only: supportsShortage && shortageOnly, evidence_terms: evidenceTerms.split(',').map(value => value.trim()).filter(Boolean), queries: editingTask && requirements === (editingTask.config.requirements ?? (editingTask.config.sold_destination ? [`Продают туры на ${editingTask.config.sold_destination}`] : [])).join('\n') && audience === editingTask.config.audience && query === (editingTask.config.queries[0]?.query || '') && city === (editingTask.config.search_geography ?? (editingTask.config.agency_country ? [editingTask.config.agency_country] : editingTask.config.queries.map(value => value.city))).join('\n') ? editingTask.config.queries : query.trim() && (!editingTask || query !== (editingTask.config.queries[0]?.query || '')) ? city.split("\n").map(value => value.trim()).filter(Boolean).map(value => ({ query, city: value })) : [], max_search_calls: maxSearchCalls, max_candidates: Math.max(targetCount * 5, editingTask?.config.max_candidates || 0), max_qualification_calls: Math.max(targetCount * 5, editingTask?.config.max_qualification_calls || 0), max_draft_attempts: targetCount, batch_size: 50, search_budget_cents: searchCreditsPerCall * 10 * maxSearchCalls }); }}>
      <fieldset className="space-y-2"><legend className="mb-2 font-medium">{outcomeLabel}</legend>
        {([{ value: 'find_only', label: contactsOnly }, { value: 'prepare_only', label: contactsAndEmails }, ...(editingTask?.config.mode === 'auto_send' ? [{ value: 'auto_send', label: currentRules }] : [])] as const).map(option => <label key={option.value} className="flex items-start gap-2 text-sm"><input type="radio" name="continuation-mode" checked={mode === option.value} onChange={() => setMode(option.value as typeof mode)} />{option.label}</label>)}
        {mode === 'auto_send' && <p className="text-sm text-muted-foreground">{sendingHint}</p>}
      </fieldset>
      <fieldset className="space-y-3"><legend className="mb-2 font-medium">{criteriaTitle}</legend>
      <div><Label htmlFor="continuation-audience">{audienceLabel}</Label><Input aria-invalid={Boolean(fieldErrors.audience)} aria-describedby={fieldErrors.audience ? 'continuation-audience-error' : undefined} id="continuation-audience" required maxLength={500} value={audience} onChange={e => setAudience(e.target.value)} placeholder={audienceHint} />{fieldErrors.audience && <p id="continuation-audience-error" role="alert" className="text-sm text-destructive">{fieldErrors.audience}</p>}</div>
      <div><Label htmlFor="continuation-target">{countLabel}</Label><Input id="continuation-target" type="number" min={1} max={1000} required value={targetCount} onChange={e => setTargetCount(Number(e.target.value))} /></div>
      <div><Label htmlFor="continuation-city">{geographyLabel}</Label><Textarea aria-invalid={Boolean(fieldErrors.geography)} aria-describedby={fieldErrors.geography ? 'continuation-city-error' : undefined} id="continuation-city" required maxLength={2400} value={city} onChange={e => setCity(e.target.value)} placeholder={geographyHint} />{fieldErrors.geography && <p id="continuation-city-error" role="alert" className="text-sm text-destructive">{fieldErrors.geography}</p>}</div>
      <div><Label htmlFor="continuation-requirements">{requirementsLabel}</Label><Textarea aria-invalid={Boolean(fieldErrors.requirements)} aria-describedby={fieldErrors.requirements ? 'continuation-requirements-error' : undefined} id="continuation-requirements" maxLength={3010} value={requirements} onChange={e => setRequirements(e.target.value)} placeholder={requirementsHint} />{fieldErrors.requirements && <p id="continuation-requirements-error" role="alert" className="text-sm text-destructive">{fieldErrors.requirements}</p>}</div>
      </fieldset>{mode !== 'find_only' && <fieldset className="space-y-3"><legend className="mb-2 font-medium">{emailTitle}</legend>
      <div><Label htmlFor="continuation-offer">{offerLabel}</Label><Textarea id="continuation-offer" required maxLength={2000} value={offer} onChange={e => setOffer(e.target.value)} /></div>
      <div><Label htmlFor="continuation-language">{emailLanguage}</Label><Input id="continuation-language" required value={language} onChange={e => setLanguage(e.target.value)} placeholder={languageHint} /></div>
      </fieldset>}
      {supportsShortage && <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={shortageOnly} onChange={event => setShortageOnly(event.target.checked)} />{shortageLabel}</label>}
      <details><summary className="cursor-pointer text-sm">{limitTitle}</summary><Label htmlFor="continuation-query">{queryLabel}</Label><Input id="continuation-query" maxLength={300} value={query} onChange={e => setQuery(e.target.value)} placeholder={queryHint} /><Label htmlFor="continuation-evidence">{evidenceLabel}</Label><Input id="continuation-evidence" value={evidenceTerms} onChange={e => setEvidenceTerms(e.target.value)} placeholder={evidenceHint} /><Label htmlFor="continuation-searches">{searchCountLabel}</Label><Input id="continuation-searches" type="number" min={1} max={20} required value={maxSearchCalls} onChange={e => { const calls = Number(e.target.value); setMaxSearchCalls(calls); setSearchCreditsPerCall(value => Math.min(value, Math.floor(100 / Math.max(1, calls)))); }} /><Label htmlFor="continuation-budget">{budgetLabel}</Label><Input id="continuation-budget" type="number" min={1} max={Math.floor(100 / Math.max(1, maxSearchCalls))} required value={searchCreditsPerCall} onChange={e => setSearchCreditsPerCall(Number(e.target.value))} /></details>
      <p className="text-sm text-muted-foreground">{estimate.replace('{amount}', (maxSearchCalls * searchCreditsPerCall + targetCount * 5).toLocaleString(locale))} {mode !== 'find_only' ? emailCost : searchOnly}</p>
      <div className="flex gap-2"><Button disabled={busy}>{reviewPlan}</Button><Button type="button" variant="ghost" onClick={() => setEditing(false)}>{cancel}</Button></div>
    </form>}
    </DialogContent></Dialog>
  </section>;
}
