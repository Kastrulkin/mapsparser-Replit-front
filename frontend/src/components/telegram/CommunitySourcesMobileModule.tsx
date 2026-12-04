import { useCallback, useContext, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, ChevronRight, CircleAlert, ExternalLink, Loader2, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { communityFeedCopy } from '@/i18n/communityFeedCopy';
import { communitySourceCardCopy } from '@/i18n/communitySourceCardCopy';
import { communitySourceFormCopy } from '@/i18n/communitySourceFormCopy';
import ActionPreviewSheet, { type MobileActionPreview } from './ActionPreviewSheet';

type CommunitySource = {
  id: string;
  title?: string;
  canonical_url?: string;
  status?: string;
  sync_status?: string;
  last_sync_error?: string;
  last_collected_at?: string;
  next_sync_at?: string;
  documents_count?: number;
  embeddings_count?: number;
  topics_json?: string[];
  schedule_json?: { interval_hours?: number };
};

type IndustryPulse = {
  key?: string;
  label?: string;
  default_sources_count?: number;
  default_sources?: Array<{ id?: string; title?: string; canonical_url?: string }>;
};

const russianIntervals = [['0.5', 'Каждые 30 минут'], ['6', 'Каждые 6 часов'], ['12', 'Каждые 12 часов'], ['24', 'Раз в день'], ['72', 'Раз в 3 дня'], ['168', 'Раз в неделю']];
const intervals = [['0.5', 30, 'minute'], ['6', 6, 'hour'], ['12', 12, 'hour'], ['24', 1, 'day'], ['72', 3, 'day'], ['168', 1, 'week']];
const previewSources: CommunitySource[] = [
  { id: 'preview-ready', title: 'Beauty Business Club', canonical_url: 'https://t.me/beauty_business', sync_status: 'ready', last_collected_at: new Date().toISOString(), next_sync_at: new Date(Date.now() + 1800000).toISOString(), documents_count: 248, embeddings_count: 248, topics_json: ['Маркетинг', 'Клиенты'], schedule_json: { interval_hours: 0.5 } },
  { id: 'preview-queued', title: 'Предприниматели Батуми', canonical_url: 'https://t.me/business_batumi', sync_status: 'queued', next_sync_at: new Date().toISOString(), documents_count: 0, embeddings_count: 0, topics_json: ['Цены и затраты'], schedule_json: { interval_hours: 12 } },
];

const headers = () => ({ Authorization: `Bearer ${window.sessionStorage.getItem('localos_mini_session') || ''}`, 'Content-Type': 'application/json' });
const read = async (response: Response) => {
  const raw = await response.text();
  let payload: Record<string, unknown> = {};
  try { payload = raw ? JSON.parse(raw) : {}; } catch { throw new Error('Сервис вернул неполный ответ. Попробуйте ещё раз.'); }
  if (!response.ok || payload.success === false) throw new Error(typeof payload.error === 'string' ? payload.error : 'Не удалось выполнить запрос');
  return payload;
};
const actionPreview = (value: unknown): MobileActionPreview | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const fields = Object.fromEntries(Object.entries(value));
  const objectRows = (items: unknown): Array<{ id?: string; business_name?: string }> | undefined => Array.isArray(items) ? items.map((item) => {
    const row = item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item)) : {};
    return { id: typeof row.id === 'string' ? row.id : undefined, business_name: typeof row.business_name === 'string' ? row.business_name : undefined };
  }) : undefined;
  const businessRows = (items: unknown): Array<{ id?: string; name?: string }> | undefined => Array.isArray(items) ? items.map((item) => {
    const row = item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item)) : {};
    return { id: typeof row.id === 'string' ? row.id : undefined, name: typeof row.name === 'string' ? row.name : undefined };
  }) : undefined;
  const changeRows = (items: unknown): Array<{ object_id?: string; operation?: string; label?: string }> | undefined => Array.isArray(items) ? items.map((item) => {
    const row = item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item)) : {};
    return {
      object_id: typeof row.object_id === 'string' ? row.object_id : undefined,
      operation: typeof row.operation === 'string' ? row.operation : undefined,
      label: typeof row.label === 'string' ? row.label : undefined,
    };
  }) : undefined;
  return {
    action_id: typeof fields.action_id === 'string' ? fields.action_id : undefined,
    capability: typeof fields.capability === 'string' ? fields.capability : undefined,
    target_businesses: businessRows(fields.target_businesses),
    objects: objectRows(fields.objects),
    changes: changeRows(fields.changes),
    estimated_credits: typeof fields.estimated_credits === 'number' ? fields.estimated_credits : undefined,
    external_effects: fields.external_effects === true,
    is_mass_action: fields.is_mass_action === true,
    expires_at: typeof fields.expires_at === 'string' ? fields.expires_at : undefined,
  };
};
const sourceStatus = (item: CommunitySource) => {
  if (item.sync_status === 'failed' || item.last_sync_error) return ['failed', 'bg-rose-400'];
  if (!item.last_collected_at) return ['initial', 'bg-amber-300'];
  if (['queued', 'running', 'processing'].includes(item.sync_status || '')) return ['collecting', 'bg-sky-300'];
  return ['ready', 'bg-emerald-400'];
};

const SourcesForBusiness = ({ businessId }: { businessId?: string | null }) => {
  const context = useContext(LanguageContext);
  const language = context?.language ?? 'ru';
  const [
    added, , , , , topicLabel, , failed, collecting, ready, initial,
    firstSource, noPersonalSources, stop, , , , disconnected, saved, saveError, removeError,
  ] = communitySourceCardCopy[language];
  const [, , , , , , , , , , , , , , , source, openSource, , , , , , , , timeMissing] = communityFeedCopy[language];
  const statusLabels: Record<string, string> = { failed, collecting, ready, initial };
  const dateLabel = (value?: string) => {
    const date = new Date(value ?? '');
    return Number.isNaN(date.getTime()) ? timeMissing : date.toLocaleString(language, {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    });
  };
  const [
    chooseBusiness, addSource, , urlLabel, , , custom, interval, checking,
    follow, loadError, addError, connected, intervalTemplate, , , , , , includedCount,
  ] = communitySourceFormCopy[language];
  const intervalOptions = language === 'ru' ? russianIntervals : intervals.map(([key, value, unit]) => [
    key, intervalTemplate.replace('{duration}', new Intl.NumberFormat(language, {
      style: 'unit', unit: String(unit), unitDisplay: 'long',
    }).format(Number(value))),
  ]);
  const [items, setItems] = useState<CommunitySource[]>([]);
  const [industry, setIndustry] = useState<IndustryPulse | null>(null);
  const [url, setUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [editTopics, setEditTopics] = useState('');
  const [editInterval, setEditInterval] = useState('0.5');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState<MobileActionPreview | null>(null);

  const load = useCallback(async () => {
    if (!businessId) { setLoading(false); return; }
    if (businessId === 'preview') { setItems(previewSources); setIndustry({ key: 'beauty', label: 'Бьюти-индустрия', default_sources_count: 18, default_sources: [{ title: 'Владельцы салонов красоты' }, { title: 'Маркетинг салона красоты' }, { title: 'Бьюти-бизнес' }] }); setLoading(false); return; }
    try {
      const payload = await fetch(`/api/business/${encodeURIComponent(businessId)}/community-sources`, { headers: headers() }).then(read);
      setItems(Array.isArray(payload.items) ? payload.items : []);
      const industryPayload = payload.industry;
      if (industryPayload && typeof industryPayload === 'object' && !Array.isArray(industryPayload)) {
        const value = Object.fromEntries(Object.entries(industryPayload));
        setIndustry({
          key: typeof value.key === 'string' ? value.key : undefined,
          label: typeof value.label === 'string' ? value.label : undefined,
          default_sources_count: typeof value.default_sources_count === 'number' ? value.default_sources_count : 0,
          default_sources: Array.isArray(value.default_sources) ? value.default_sources.filter((source) => Boolean(source) && typeof source === 'object').map((source) => {
            const fields = Object.fromEntries(Object.entries(source));
            return {
              id: typeof fields.id === 'string' ? fields.id : undefined,
              title: typeof fields.title === 'string' ? fields.title : undefined,
              canonical_url: typeof fields.canonical_url === 'string' ? fields.canonical_url : undefined,
            };
          }) : [],
        });
      } else setIndustry(null);
      setError('');
    } catch (reason) {
      setError(language === 'ru' && reason instanceof Error ? reason.message : loadError);
    } finally { setLoading(false); }
  }, [businessId, language, loadError]);

  useEffect(() => { void load(); }, [load]);

  const toggleAdd = (open: boolean) => {
    if (busy === 'add') return;
    setAdding(open);
    setUrl('');
    setError('');
    setMessage('');
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const sourceUrl = url.trim();
    if (!businessId || !sourceUrl || busy) return;
    setBusy('add'); setError(''); setMessage('');
    try {
      if (businessId === 'preview') {
        setItems((current) => [{ id: `preview-${Date.now()}`, title: sourceUrl.replace(/^https?:\/\/t\.me\//, '@'), canonical_url: sourceUrl, sync_status: 'queued', schedule_json: { interval_hours: 0.5 } }, ...current]);
      } else {
        await fetch(`/api/business/${encodeURIComponent(businessId)}/community-sources`, {
          method: 'POST', headers: headers(), body: JSON.stringify({ url: sourceUrl }),
        }).then(read);
      }
      setAdding(false);
      setUrl('');
      setMessage(connected);
      if (businessId !== 'preview') await load();
    } catch (reason) { setError(language === 'ru' && reason instanceof Error ? reason.message : addError); }
    finally { setBusy(''); }
  };

  const startEditing = (item: CommunitySource) => {
    setEditingId((current) => current === item.id ? '' : item.id);
    setEditTopics((item.topics_json || []).join(', '));
    setEditInterval(String(item.schedule_json?.interval_hours ?? 0.5));
    setMessage(''); setError('');
  };

  const save = async (sourceId: string) => {
    if (!businessId) return;
    setBusy(`save:${sourceId}`); setError(''); setMessage('');
    try {
      if (businessId === 'preview') {
        setItems((current) => current.map((item) => item.id === sourceId ? { ...item, topics_json: editTopics.split(',').map((topic) => topic.trim()).filter(Boolean), schedule_json: { interval_hours: Number(editInterval) } } : item));
        setMessage(saved);
        return;
      }
      await fetch(`/api/business/${encodeURIComponent(businessId)}/community-sources/${encodeURIComponent(sourceId)}`, {
        method: 'PATCH', headers: headers(), body: JSON.stringify({ topics: editTopics.split(',').map((item) => item.trim()).filter(Boolean), interval_hours: Number(editInterval) }),
      }).then(read);
      setMessage(saved);
      await load();
    } catch (reason) { setError(language === 'ru' && reason instanceof Error ? reason.message : saveError); }
    finally { setBusy(''); }
  };

  const prepareRemove = async (sourceId: string) => {
    if (!businessId || busy) return;
    setBusy(`remove:${sourceId}`); setError('');
    try {
      if (businessId === 'preview') {
        setPreview({ action_id: sourceId, capability: 'community_sources.unsubscribe', objects: [{ id: sourceId }] });
        return;
      }
      const payload = await fetch('/api/operator/mobile/actions/preview', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          scope_type: 'business',
          scope_id: businessId,
          capability: 'community_sources.unsubscribe',
          input: { business_id: businessId, source_id: sourceId },
        }),
      }).then(read);
      const nextPreview = actionPreview(payload.preview);
      if (!nextPreview?.action_id) throw new Error('Не удалось подготовить проверку действия');
      setPreview(nextPreview);
    } catch (reason) { setError(language === 'ru' && reason instanceof Error ? reason.message : removeError); }
    finally { setBusy(''); }
  };

  const confirmRemove = async () => {
    const actionId = preview?.action_id;
    const sourceId = preview?.objects?.[0]?.id;
    if (!actionId || !sourceId) return;
    setBusy(`confirm:${actionId}`); setError('');
    try {
      if (businessId !== 'preview') {
        await fetch(`/api/operator/mobile/actions/${encodeURIComponent(actionId)}/confirm`, {
          method: 'POST', headers: headers(), body: JSON.stringify({}),
        }).then(read);
      }
      setItems((current) => current.filter((item) => item.id !== sourceId));
      setEditingId(''); setPreview(null);
      setMessage(disconnected);
    } catch (reason) { setError(language === 'ru' && reason instanceof Error ? reason.message : removeError); }
    finally { setBusy(''); }
  };

  if (!businessId) return <div className="rounded-[22px] bg-amber-400/10 p-4 text-sm text-amber-100 shadow-[0_0_0_1px_rgba(252,211,77,0.2)]">{chooseBusiness}</div>;

  const defaultSourcesCount = industry?.default_sources_count ?? 0;
  const defaultSources = industry?.default_sources ?? [];
  const number = new Intl.NumberFormat(language);
  const closeLabel = context?.t.common.cancel ?? 'Отмена';
  const inputClass = 'min-h-11 w-full rounded-xl border border-white/15 bg-black/20 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring';
  const buttonClass = 'min-h-11 rounded-xl px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50';

  return <div className="space-y-4">
    <section aria-labelledby="personal-feed-sources">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <h2 id="personal-feed-sources" className="text-base font-semibold">{added}</h2>
        <Dialog open={adding} onOpenChange={toggleAdd}>
          <DialogTrigger asChild>
            <button type="button" disabled={Boolean(busy)} className={`${buttonClass} miniapp-bronze-active inline-flex items-center gap-2`}>
              <Plus aria-hidden="true" className="size-4" />{context?.t.common.add ?? 'Добавить'}
            </button>
          </DialogTrigger>
          <DialogContent aria-describedby={undefined} closeLabel={closeLabel} className="w-11/12 max-w-sm rounded-2xl border-white/15 bg-zinc-950 text-zinc-100">
            <DialogTitle>{addSource}</DialogTitle>
            <form onSubmit={add} className="space-y-3">
              <label className="block space-y-2 text-sm text-zinc-300">
                <span>{urlLabel}</span>
                <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://t.me/channel"
                  inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} disabled={busy === 'add'} className={inputClass} />
              </label>
              {error && <p role="alert" className="text-sm text-rose-200">{error}</p>}
              <button type="submit" disabled={Boolean(busy) || !url.trim()} className={`${buttonClass} miniapp-bronze-active flex w-full items-center justify-center gap-2`}>
                {busy === 'add' ? <><Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />{checking}</> : follow}
              </button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      {message && <p role="status" className="mb-3 flex items-center gap-2 text-sm text-emerald-200"><Check aria-hidden="true" className="size-4 shrink-0" />{message}</p>}
      {error && !adding && !preview && <p role="alert" className="mb-3 flex items-start gap-2 text-sm text-rose-200"><CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}</p>}
      {loading ? <div className="miniapp-panel h-16 motion-safe:animate-pulse" aria-busy="true" /> : items.length ? (
        <ul className="miniapp-panel divide-y divide-white/10 px-4">
          {items.map((item) => {
            const [status, dot] = sourceStatus(item);
            const expanded = editingId === item.id;
            const title = item.title || item.canonical_url || source;
            const detailsId = `feed-source-${item.id}`;
            return <li key={item.id}>
              <button type="button" aria-expanded={expanded} aria-controls={detailsId} onClick={() => startEditing(item)} disabled={Boolean(busy)}
                className="flex min-h-16 w-full items-center gap-3 rounded-lg py-3 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${dot}`} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold">{title}</span>
                  <span className={`mt-0.5 block text-xs ${status === 'failed' ? 'text-rose-200' : 'text-zinc-400'}`}>
                    {statusLabels[status]}{status === 'ready' ? ` · ${dateLabel(item.last_collected_at)}` : ''}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className={`size-4 shrink-0 text-zinc-400 ${expanded ? 'rotate-90' : ''}`} />
              </button>
              <div id={detailsId} hidden={!expanded}>
                {expanded && <div className="space-y-3 border-t border-white/10 pb-4 pt-3">
                  {item.canonical_url && <a href={item.canonical_url} aria-label={openSource} target="_blank" rel="noreferrer"
                    className="flex min-h-11 items-center gap-2 break-all text-sm text-amber-200 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                    {item.canonical_url}<ExternalLink aria-hidden="true" className="size-4 shrink-0" />
                  </a>}
                  {item.last_sync_error && <p className="break-words text-xs text-rose-200">{item.last_sync_error}</p>}
                  <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void save(item.id); }}>
                    <label className="block space-y-1.5 text-sm text-zinc-300">
                      <span>{topicLabel}</span>
                      <input value={editTopics} onChange={(event) => setEditTopics(event.target.value)} placeholder={custom} disabled={Boolean(busy)} className={inputClass} />
                    </label>
                    <label className="block space-y-1.5 text-sm text-zinc-300">
                      <span>{interval}</span>
                      <select value={editInterval} onChange={(event) => setEditInterval(event.target.value)} disabled={Boolean(busy)} className={inputClass}>
                        {intervalOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button type="submit" disabled={Boolean(busy)} className={`${buttonClass} miniapp-bronze-active`}>{context?.t.common.save ?? 'Сохранить'}</button>
                      <button type="button" disabled={Boolean(busy)} onClick={() => void prepareRemove(item.id)} className={`${buttonClass} text-rose-200`}>{stop}</button>
                    </div>
                  </form>
                </div>}
              </div>
            </li>;
          })}
        </ul>
      ) : !error && <p className="miniapp-panel p-4 text-sm text-zinc-400">{defaultSourcesCount ? noPersonalSources : firstSource}</p>}
    </section>
    {defaultSourcesCount > 0 && (defaultSources.length ? (
      <details className="group miniapp-panel px-4">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          {includedCount.replace('{n}', number.format(defaultSourcesCount))}
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-zinc-400 group-open:rotate-90" />
        </summary>
        <ul className="divide-y divide-white/10 border-t border-white/10">
          {defaultSources.map((item) => <li key={item.id || item.canonical_url || item.title} className="text-sm text-zinc-300">
            {item.canonical_url ? <a href={item.canonical_url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-between gap-2 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
              <span className="break-words">{item.title || item.canonical_url}</span><ExternalLink aria-hidden="true" className="size-4 shrink-0 text-zinc-400" />
            </a> : <p className="py-3">{item.title}</p>}
          </li>)}
        </ul>
      </details>
    ) : <p className="text-sm text-zinc-400">{includedCount.replace('{n}', number.format(defaultSourcesCount))}</p>)}
    <ActionPreviewSheet preview={preview} busy={Boolean(preview?.action_id && busy === `confirm:${preview.action_id}`)}
      error={error} confirmLabel={stop} source={{ language, name: items.find((item) => item.id === preview?.objects?.[0]?.id)?.title }}
      onCancel={() => { setPreview(null); setError(''); }} onConfirm={() => void confirmRemove()} />
  </div>;
};

export const CommunitySourcesMobileModule = ({ businessId }: { businessId?: string | null }) => (
  <SourcesForBusiness key={businessId ?? ''} businessId={businessId} />
);
