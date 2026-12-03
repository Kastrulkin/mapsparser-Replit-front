import { miniAppCardsPreviewCopy } from '@/i18n/miniAppCardsPreviewCopy';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { miniAppCardsCopy } from '@/i18n/miniAppCardsCopy';
import { contentSettingsCopy } from '@/i18n/contentSettingsCopy';
import { useMobileJobPolling } from '@/components/telegram/useMobileJobPolling';
import ActionPreviewSheet,{ type MobileActionPreview } from '@/components/telegram/ActionPreviewSheet';
import JobProgressSheet from '@/components/telegram/JobProgressSheet';
import { type MobileScope } from '@/components/telegram/ScopeProvider.logic';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { confirmMobileAction,loadMobileJob,MobileResponseError,mobileAuthHeaders,mobileJsonHeaders,mobileScopeQuery,readMobileJson,type MobileJob } from '@/lib/mobileDataClient';
import {
MapPinned,
RefreshCw,
Settings
} from 'lucide-react';
import { useContext,useState } from 'react';
import { providerName } from './format';
import { Empty,InlineError,MetricMini,StatusPill } from './shared';
import type { ModuleItem } from './types';
const readJson = readMobileJson;
const scopeQuery = mobileScopeQuery;
const authHeaders = mobileJsonHeaders;
const authOnlyHeaders = mobileAuthHeaders;

const needsMapConnection = (item: ModuleItem) =>
  Array.isArray(item.provider_sources) && !item.provider_sources.some(Boolean)
  && !item.updated_at && !item.parse_updated_at && !item.review_sync_last_run_at
  && item.rating == null && item.reviews_count == null && item.seo_score == null;

const monthlyRefreshCost = (interval: string, cost: number) => Math.ceil((30 * 24) / Math.max(Number(interval) || 24, 1)) * cost;

export const CardsModule = ({ scope, items, reload }: { scope?: MobileScope; items: ModuleItem[]; reload: () => Promise<void> }) => {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const copy = miniAppCardsCopy[language];
  const number = new Intl.NumberFormat(language);
  const metric = (value?: string | number | null) => typeof value === 'number' ? number.format(value) : value;
  const formatDate = (value?: string) => {
    const date = new Date(value || '');
    return Number.isNaN(date.getTime()) ? copy.unknownDate : date.toLocaleString(language, {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    });
  };
  const providerLabel = (source: string) => {
    const name = providerName(source);
    if (language === 'ru') return name;
    return name === 'Яндекс' ? 'Yandex' : name === '2ГИС' ? '2GIS' : name;
  };
  const errorLabel = (reason: unknown, fallback: string) => {
    if (language === 'ru' && reason instanceof Error) return reason.message;
    if (!(reason instanceof MobileResponseError)) return fallback;
    const messages = miniAppCardsPreviewCopy[language];
    const codes = reason.blockedReasons;
    if (codes.some(code => ['map_link_required', 'map_organization_id_required', 'unsupported_map_provider'].includes(code))) return messages.invalidLink;
    if (codes.includes('insufficient_balance')) return messages.insufficient;
    if (codes.includes('preview_expired')) return messages.expired;
    return fallback;
  };
  const [editing, setEditing] = useState('');
  const [interval, setInterval] = useState('24');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<MobileActionPreview | null>(null);
  const [refreshPreview, setRefreshPreview] = useState<MobileActionPreview | null>(null);
  const [activeJob, setActiveJob] = useState<MobileJob | null>(null);
  const saveSchedule = async (item: ModuleItem, enabled: boolean) => {
    setBusy(item.id || 'schedule');
    try {
      const result = await fetch('/api/operator/mobile/actions/preview', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, capability: 'cards.schedule.update', input: { business_id: item.business_id || item.id, enabled, interval_hours: Number(interval) } }) }).then(readJson<{ preview?: MobileActionPreview }>);
      setPreview(result.preview || null); setError('');
    } catch (requestError) { setError(errorLabel(requestError, copy.scheduleError)); }
    finally { setBusy(''); }
  };
  const confirmSchedule = async () => {
    if (!preview?.action_id) return;
    setBusy(preview.action_id);
    try {
      await fetch(`/api/operator/mobile/actions/${preview.action_id}/confirm`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null }) }).then(readJson);
      setPreview(null); await reload(); setEditing(''); setError('');
    } catch (requestError) { setError(errorLabel(requestError, copy.scheduleError)); }
    finally { setBusy(''); }
  };
  const prepareRefresh = async (item: ModuleItem) => {
    setBusy(`refresh:${item.id || ''}`); setError('');
    try {
      const result = await fetch('/api/operator/mobile/actions/preview', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, capability: 'cards.refresh', input: { business_id: item.business_id || item.id, source: 'yandex' } }) }).then(readJson<{ preview?: MobileActionPreview }>);
      setRefreshPreview(result.preview || null);
    } catch (requestError) { setError(errorLabel(requestError, copy.refreshError)); }
    finally { setBusy(''); }
  };
  const confirmRefresh = async () => {
    if (!refreshPreview?.action_id) return;
    setBusy(refreshPreview.action_id); setError('');
    try {
      const result = await confirmMobileAction(refreshPreview.action_id, scope);
      const jobId = String(result.operator_result?.job_id || '');
      setRefreshPreview(null);
      if (jobId) {
        const loaded = await loadMobileJob(jobId, scope);
        setActiveJob(loaded.job || null);
      }
    } catch (requestError) { setError(errorLabel(requestError, copy.refreshError)); }
    finally { setBusy(''); }
  };
  const reloadEffect = useLatestCallback(reload);
  useMobileJobPolling({ job: activeJob, scope, onJob: setActiveJob, onComplete: (completedJob) => { if (completedJob.status === 'completed') void reloadEffect(); } });
  return <div>
    {items.some(item => !needsMapConnection(item)) ? <div className="mb-4 rounded-[22px] bg-primary/[0.08] p-4 ring-1 ring-inset ring-primary/15"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-primary/15 text-primary"><RefreshCw className="h-5 w-5" /></span><div><b className="block text-sm">{copy.heading}</b><p className="mt-1 text-xs leading-5 text-zinc-500">{copy.intro}</p></div></div></div> : null}
    {error ? <InlineError text={error} /> : null}
    {items.length ? <div className="space-y-2">{items.map((item) => needsMapConnection(item) ? (
      <article key={item.id}>
        <Empty icon={MapPinned} title={copy.empty}
          text={copy.connect.replace('{business}', item.business_name || item.title || copy.business)} />
      </article>
    ) : <article key={item.id} className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><b className="block text-sm leading-5">{item.title || item.business_name}</b><small className="mt-1 block truncate text-zinc-600">{item.subtitle || item.business_name}</small></div><StatusPill value={item.status} label={item.status === 'fresh' ? copy.fresh : undefined} /></div><div className="mt-4 flex flex-wrap gap-2">{(item.provider_sources || []).filter(Boolean).map((source) => <span key={source} className="rounded-full bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-zinc-300 ring-1 ring-inset ring-white/[0.07]">{providerLabel(source)}</span>)}</div><div className="mt-4 grid grid-cols-3 gap-2 text-center"><MetricMini label={copy.rating} value={metric(item.rating)} /><MetricMini label={copy.reviews} value={metric(item.reviews_count)} /><MetricMini label="SEO" value={metric(item.seo_score)} /></div><div className="mt-4 rounded-[16px] bg-black/20 p-3 text-xs leading-5 ring-1 ring-inset ring-white/[0.05]"><p className="text-zinc-400">{copy.checked}: <b className="font-medium text-zinc-200">{formatDate(item.parse_updated_at || item.review_sync_last_run_at || item.updated_at)}</b></p><p className="mt-1 text-zinc-400">{item.review_sync_enabled ? <>{copy.next}: <b className="font-medium text-zinc-200">{formatDate(item.review_sync_next_run_at)}</b></> : copy.off}</p><p className="mt-1 text-zinc-600">{copy.cost.replace('{count}', number.format(item.refresh_cost_credits ?? 10))}</p></div>{editing === item.id ? <div className="mt-3 rounded-[18px] bg-white/[0.035] p-3 ring-1 ring-inset ring-white/[0.06]"><label className="text-[11px] text-zinc-500">{copy.frequency}<select value={interval} onChange={(event) => setInterval(event.target.value)} className="mt-2 min-h-11 w-full rounded-[14px] bg-zinc-900 px-3 text-sm text-zinc-200 ring-1 ring-inset ring-white/[0.07]"><option value="24">{copy.daily}</option><option value="48">{copy.twoDays}</option><option value="168">{copy.weekly}</option><option value="336">{copy.twoWeeks}</option></select></label><p className="mt-3 text-pretty text-[11px] leading-5 text-zinc-500">{copy.estimate.replace('{count}', number.format(monthlyRefreshCost(interval, item.refresh_cost_credits ?? 10)))}</p><div className="mt-3 grid grid-cols-2 gap-2"><button type="button" disabled={busy === item.id} onClick={() => void saveSchedule(item, false)} className="min-h-11 rounded-[14px] bg-white/[0.05] text-xs font-semibold text-zinc-400 ring-1 ring-inset ring-white/[0.07] active:scale-[0.96]">{copy.disable}</button><button type="button" disabled={busy === item.id} onClick={() => void saveSchedule(item, true)} className="min-h-11 rounded-[14px] bg-primary text-xs font-semibold active:scale-[0.96]">{busy === item.id ? contentSettingsCopy[language].saving : copy.save}</button></div></div> : <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => { setInterval(String(item.review_sync_interval_hours || 24)); setEditing(item.id || 'schedule'); }} className="min-h-11 rounded-[14px] bg-white/[0.05] px-3 text-xs font-semibold ring-1 ring-inset ring-white/[0.07] transition-transform active:scale-[0.96]"><Settings className="mr-1.5 inline h-4 w-4" />{copy.schedule}</button><button type="button" disabled={Boolean(busy)} onClick={() => void prepareRefresh(item)} className="min-h-11 rounded-[14px] bg-primary px-3 text-xs font-semibold text-white transition-transform active:scale-[0.96] disabled:opacity-50"><RefreshCw className="mr-1.5 inline h-4 w-4" />{copy.refresh}</button></div>}</article>)}</div> : <Empty icon={MapPinned} title={copy.empty} text={copy.emptyHelp} />}
    <ActionPreviewSheet preview={preview} busy={Boolean(busy)} error={error} cardsLanguage={language} confirmLabel={copy.save} onCancel={() => { setPreview(null); setError(''); }} onConfirm={() => void confirmSchedule()} />
    <ActionPreviewSheet preview={refreshPreview} busy={Boolean(busy)} error={error} cardsLanguage={language} confirmLabel={copy.refreshYandex} onCancel={() => { setRefreshPreview(null); setError(''); }} onConfirm={() => void confirmRefresh()} />
    <JobProgressSheet job={activeJob} onClose={() => { setActiveJob(null); if (activeJob?.status === 'completed') void reload(); }} />
  </div>;
};
