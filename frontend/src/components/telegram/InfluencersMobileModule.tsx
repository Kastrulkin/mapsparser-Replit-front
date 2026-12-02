import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { subscriptionPlanCopy } from '@/content/subscriptionPlanCopy';
import { useLanguage, type Language } from '@/i18n/LanguageContext.logic';
import { creatorCatalogLabels, creatorNextAction, creatorFilterLabels, mobileCreatorEmpty, mobileCreatorErrors, mobileCreatorIntro, mobileCreatorMessages, mobileCreatorOffer, mobileCreatorPreview } from '@/i18n/creatorCatalogLabels';
import { miniAppChannel, miniAppPath } from "@/lib/miniAppPlatform";
import { CircleAlert, CreditCard, Loader2, Megaphone, RefreshCw, Send } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { JourneyActionCard } from '@/components/journey/JourneyActionCard';
import { InfluencerCreatorCard } from '@/features/influencers/InfluencerCreatorCard';
import {
	influencerWorkspaceQuery,
	type InfluencerCreator,
	type InfluencerWorkspaceData,
	type InfluencerWorkspaceFilters,
} from '@/features/influencers/influencerWorkspace';
import type { JourneyAction } from '@/lib/leadJourney';
import { mobileAuthHeaders, mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';
import type { MobileScope } from './ScopeProvider.logic';

type InfluencersMobileModuleProps = {
  scope?: MobileScope;
  focusItemId?: string;
};

const mobileOfferText = (workspace: InfluencerWorkspaceData | null | undefined, offerHint: string, language: Language) => {
  const [defaultReward, terms] = mobileCreatorOffer[language];
  const offer = workspace?.offer || {};
  const service = typeof offer.service === 'string' ? offer.service : '';
  const reward = (typeof offer.reward === 'string' && offer.reward.trim()) || service || defaultReward;
  const threshold = typeof offer.threshold === 'number' || typeof offer.threshold === 'string' ? String(offer.threshold) : '3';
  return service || Object.keys(offer).length
    ? terms.replace(/\{(reward|count)\}/g, (_, key) => key === 'reward' ? reward : threshold)
    : offerHint;
};

export const InfluencersMobileModule = ({ scope, focusItemId }: InfluencersMobileModuleProps) => {
  const { language, t } = useLanguage();
  const [previewLabel, catalogLabel] = creatorCatalogLabels[language];
  const [platformLabel, areaLabel, topicLabel, formatLabel, allLabel, shortlistLabel, barterLabel, refreshLabel, filtersLabel] = creatorFilterLabels[language];
  const [emptyTitle, emptyDescription] = mobileCreatorEmpty[language];
  const [chooseBusiness, nextStep, , matches, selected, offerHint] = mobileCreatorIntro[language];
  const [messagesTitle, messagesDescription, prepareMessages, choosePlan] = mobileCreatorMessages[language];
  const [, , previewPlan, openCatalog] = mobileCreatorPreview[language];
  const businessId = scope?.kind === 'business' ? scope.id || '' : '';
  const [workspace, setWorkspace] = useState<InfluencerWorkspaceData | null>(null);
  const [journeyActions, setJourneyActions] = useState<JourneyAction[]>([]);
  const [filters, setFilters] = useState<InfluencerWorkspaceFilters>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState<'load' | 'update' | null>(null);

  const load = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    setError(null);
    try {
      const params = influencerWorkspaceQuery(businessId, filters);
      const [workspaceResponse, actionResponse] = await Promise.all([
        fetch(`/api/promotion/influencers/workspace?${params.toString()}`, { headers: mobileAuthHeaders() })
          .then(readMobileJson<{ workspace?: InfluencerWorkspaceData }>),
        fetch(`/api/journey-actions?business_id=${encodeURIComponent(businessId)}`, { headers: mobileAuthHeaders() })
          .then(readMobileJson<{ actions?: JourneyAction[] }>),
      ]);
      setWorkspace(workspaceResponse.workspace || null);
      setJourneyActions((actionResponse.actions || []).filter((action) => action.flow_type === 'influencer'));
    } catch {
      setError('load');
    } finally {
      setLoading(false);
    }
  }, [businessId, filters]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!focusItemId) return;
    const focusedCreator = workspace?.creators?.find((creator) => creator.id === focusItemId || creator.result_id === focusItemId);
    if (!focusedCreator) return;
    window.requestAnimationFrame(() => document.getElementById(`mobile-influencer-${focusedCreator.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, [focusItemId, workspace?.creators]);

  const updateShortlist = async (creator: InfluencerCreator) => {
    if (!businessId || !creator.result_id || workspace?.preview?.limited) return;
    setBusy(creator.result_id);
    setError(null);
    try {
      const catalogCreator = creator.result_id.startsWith('catalog:');
      const endpoint = catalogCreator
        ? `/api/promotion/influencers/catalog/${encodeURIComponent(creator.id)}/disposition`
        : `/api/promotion/influencers/search-results/${encodeURIComponent(creator.result_id)}`;
      const body = catalogCreator
        ? { business_id: businessId, disposition: creator.disposition === 'shortlisted' ? 'available' : 'shortlisted' }
        : { business_id: businessId, shortlist_status: creator.shortlist_status === 'shortlisted' ? 'suggested' : 'shortlisted' };
      await fetch(endpoint, {
        method: 'PATCH',
        headers: mobileJsonHeaders(),
        body: JSON.stringify(body),
      }).then(readMobileJson);
      await load();
    } catch {
      setError('update');
    } finally {
      setBusy('');
    }
  };

  if (!businessId) return <div className="rounded-[22px] bg-white/[0.04] p-5 text-sm leading-6 text-zinc-500 ring-1 ring-inset ring-white/[0.07]">{chooseBusiness}</div>;

  const creators = workspace?.creators || [];
  const activeFilters = Object.values(filters).filter(Boolean).length;
  const hasSelection = Boolean(workspace?.counts?.shortlisted);
  const catalogHref = `/dashboard/influencers?business_id=${encodeURIComponent(businessId)}&scope_type=business`;

  return <div>
    {workspace && !workspace.preview?.limited && (creators.length > 0 || hasSelection) && <section className="rounded-[26px] bg-gradient-to-b from-primary/[0.14] to-white/[0.035] p-5 shadow-[0_18px_54px_rgba(0,0,0,0.24),0_0_0_1px_rgba(255,92,51,0.15)]">
      <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-[15px] bg-primary/15 text-primary"><Megaphone className="h-5 w-5" /></span><div><small className="font-semibold uppercase tracking-[0.12em] text-primary/80">{nextStep}</small><h2 className="mt-1 text-balance text-xl font-semibold">{creatorNextAction(language, workspace?.next_action)}</h2><p className="mt-2 text-pretty text-xs leading-5 text-zinc-500">{mobileOfferText(workspace, offerHint, language)}</p></div></div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-center"><div className="rounded-[16px] bg-black/20 px-3 py-3"><b className="block text-xl tabular-nums">{workspace?.counts?.total || 0}</b><small className="text-zinc-600">{matches}</small></div><div className="rounded-[16px] bg-black/20 px-3 py-3"><b className="block text-xl tabular-nums">{workspace?.counts?.shortlisted || 0}</b><small className="text-zinc-600">{selected}</small></div></div>
    </section>}

    {journeyActions.length ? <section aria-label={nextStep} className="mt-4 space-y-3">{journeyActions.slice(0, 1).map((action) => <JourneyActionCard key={action.id} action={action} businessId={businessId} surface={miniAppChannel()} dark onUpdated={() => void load()} />)}</section> : null}

    {workspace && !workspace.preview?.limited ? <details className="mt-3 rounded-2xl bg-white/[0.04] px-4 ring-1 ring-inset ring-white/[0.07]"><summary className="flex min-h-12 cursor-pointer list-none items-center text-sm font-medium">{filtersLabel}{activeFilters > 0 ? ` (${localizedNumberFormat(language).format(activeFilters)})` : ''}</summary><div className="grid grid-cols-2 gap-2 pb-4">
      <label className="text-[11px] text-zinc-500">{platformLabel}<select value={filters.platform || ''} onChange={(event) => setFilters((current) => ({ ...current, platform: event.target.value }))} className="mt-2 min-h-11 w-full rounded-[14px] bg-white/[0.05] px-3 text-sm text-zinc-200 ring-1 ring-inset ring-white/[0.07]"><option value="">{allLabel}</option>{(workspace?.filters?.platforms || []).map((platform) => <option key={platform} value={platform}>{platform}</option>)}</select></label>
      <label className="text-[11px] text-zinc-500">{areaLabel}<select value={filters.city || ''} onChange={(event) => setFilters((current) => ({ ...current, city: event.target.value }))} className="mt-2 min-h-11 w-full rounded-[14px] bg-white/[0.05] px-3 text-sm text-zinc-200 ring-1 ring-inset ring-white/[0.07]"><option value="">{allLabel}</option>{(workspace?.filters?.cities || []).map((city) => <option key={city} value={city}>{city}</option>)}</select></label>
      <label className="text-[11px] text-zinc-500">{topicLabel}<select value={filters.topic || ''} onChange={(event) => setFilters((current) => ({ ...current, topic: event.target.value }))} className="mt-2 min-h-11 w-full rounded-[14px] bg-white/[0.05] px-3 text-sm text-zinc-200 ring-1 ring-inset ring-white/[0.07]"><option value="">{allLabel}</option>{(workspace?.filters?.topics || []).map((topic) => <option key={topic} value={topic}>{topic}</option>)}</select></label>
      <label className="text-[11px] text-zinc-500">{formatLabel}<select value={filters.format || ''} onChange={(event) => setFilters((current) => ({ ...current, format: event.target.value }))} className="mt-2 min-h-11 w-full rounded-[14px] bg-white/[0.05] px-3 text-sm text-zinc-200 ring-1 ring-inset ring-white/[0.07]"><option value="">{allLabel}</option>{(workspace?.filters?.formats || []).map((format) => <option key={format} value={format}>{format}</option>)}</select></label>
      <label className="flex min-h-11 items-center gap-2 rounded-[14px] bg-white/[0.05] px-3 text-xs text-zinc-400 ring-1 ring-inset ring-white/[0.07]"><input type="checkbox" checked={Boolean(filters.shortlisted)} onChange={(event) => setFilters((current) => ({ ...current, shortlisted: event.target.checked }))} className="h-4 w-4" />{shortlistLabel}</label>
      <label className="flex min-h-11 items-center gap-2 rounded-[14px] bg-white/[0.05] px-3 text-xs text-zinc-400 ring-1 ring-inset ring-white/[0.07]"><input type="checkbox" checked={Boolean(filters.barter)} onChange={(event) => setFilters((current) => ({ ...current, barter: event.target.checked }))} className="h-4 w-4" />{barterLabel}</label>
    </div></details> : null}

    {error ? <div role="alert" className="mt-4 flex gap-3 rounded-[18px] bg-rose-400/10 p-4 text-xs leading-5 text-rose-100 ring-1 ring-inset ring-rose-400/20"><CircleAlert className="h-4 w-4 shrink-0" />{mobileCreatorErrors[language][error]}</div> : null}
    {loading && !workspace ? <div className="grid min-h-52 place-items-center"><span className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin text-primary" />{t.common.loading}</span></div> : null}

    {workspace?.preview?.limited && creators.length > 0 && <h2 className="mt-4 text-base font-semibold">{previewLabel}</h2>}
    <div className={`mt-4 space-y-3 ${workspace?.preview?.limited ? 'pointer-events-none select-none' : ''}`} role="group" aria-label={workspace?.preview?.limited ? previewLabel : catalogLabel}>{(workspace?.creators || []).map((creator) => <div key={creator.result_id} id={`mobile-influencer-${creator.id}`}><InfluencerCreatorCard creator={creator} dark busy={busy === creator.result_id} onToggleShortlist={(item) => void updateShortlist(item)} /></div>)}</div>
    {workspace?.preview?.limited && <section className="mt-4 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]" aria-labelledby="mobile-influencer-preview-title">
      <h3 id="mobile-influencer-preview-title" className="font-semibold">{catalogLabel}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{previewPlan.replace('{plan}', subscriptionPlanCopy(language).professional.name)}</p>
      <a href={`/dashboard/profile?focus=subscription&return_to=${encodeURIComponent(`${miniAppPath()}?screen=influencers`)}#subscription`} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">{choosePlan}</a>
    </section>}
    {!loading && !error && !creators.length ? <div className="mt-4 rounded-[24px] bg-white/[0.025] px-6 py-10 text-center ring-1 ring-inset ring-white/[0.06]"><Megaphone className="mx-auto h-7 w-7 text-zinc-700" /><h3 className="mt-3 font-semibold">{emptyTitle}</h3><p className="mt-2 text-pretty text-sm leading-6 text-zinc-600">{emptyDescription}</p><a href={catalogHref} className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-white/[0.07] px-4 text-sm font-medium">{openCatalog}</a></div> : null}

    {!workspace?.preview?.limited && hasSelection && <section className="mt-5 rounded-[24px] bg-white/[0.035] p-5 ring-1 ring-inset ring-white/[0.07]">
      <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-primary/15 text-primary"><Send className="h-4 w-4" /></span><div><h2 className="font-semibold">{messagesTitle}</h2><p className="mt-1 text-pretty text-xs leading-5 text-zinc-500">{messagesDescription}</p></div></div>
      {workspace?.access?.message_generation?.status === 'available' ? <a href="/dashboard/influencers/operations" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-white transition-transform duration-150 active:scale-[0.96]">{prepareMessages}<Send className="h-4 w-4" /></a> : <a href={`/dashboard/profile?focus=subscription&return_to=${encodeURIComponent(`${miniAppPath()}?screen=influencers`)}#subscription`} className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-white transition-transform duration-150 active:scale-[0.96]"><CreditCard className="h-4 w-4" />{choosePlan}</a>}
    </section>}

    <button type="button" onClick={() => void load()} disabled={loading} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-[15px] bg-white/[0.04] text-xs font-semibold text-zinc-400 ring-1 ring-inset ring-white/[0.06]"><RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />{refreshLabel}</button>
  </div>;
};

export default InfluencersMobileModule;
