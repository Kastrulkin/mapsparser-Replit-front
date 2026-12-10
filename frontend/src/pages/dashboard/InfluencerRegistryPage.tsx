import { influencerPlatformLabel, influencerProfileTypeLabel } from '@/features/influencers/influencerWorkspace';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { creatorRegistryWorkflowStatuses, creatorRegistryResponses, creatorRegistryOffers, creatorRegistryRequests, creatorRegistryTable, creatorRegistryActivity, creatorRegistryCount, creatorAdvancedFilters, creatorFilterLabels, creatorRegistryFilters, creatorRegistryOptionCopy, creatorRowLabels, creatorCatalogLabels, creatorRegistryHeader, creatorRegistryPhases, creatorRegistryStatuses, creatorWorkspaceHeader, mobileCreatorIntro } from '@/i18n/creatorCatalogLabels';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, CircleAlert, Copy, ExternalLink, Loader2, Mail, UserRoundSearch, Users } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';

import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { newAuth } from '@/lib/auth_new';
import { cn } from '@/lib/utils';

type Context = { currentBusinessId?: string | null; user?: { is_superadmin?: boolean } | null };
type Channel = { platform: string; url: string; metrics?: Record<string, number>; contactability?: string };
type Creator = {
  id: string; display_name: string; description?: string; primary_city?: string; primary_area?: string;
  home_city?: string; home_district?: string; metro_stations?: string[]; stage: string;
  channels?: Channel[]; audience_size_band?: string; audience_types?: string[]; content_styles?: string[];
  topics?: string[]; formats?: string[]; accepts_barter?: boolean; price_min?: number; price_max?: number;
  currency?: string; availability_text?: string; last_contacted_at?: string; last_replied_at?: string;
  status_reason?: string; evidence_summary?: string; evidence_url?: string; account_status?: string;
  pending_offers_count?: number;
  profile_type?: string;
  representation_type?: string;
};
type RegistryFilters = {
  cities?: string[]; platforms?: string[]; audience_size_bands?: string[]; representation_types?: string[];
};
type Registry = { items: Creator[]; counts: Record<string, number>; total: number; filtered_total?: number; limit?: number; offset?: number; filters?: RegistryFilters };
type Campaign = { id: string; title: string; status: string; candidates_count?: number; engaged_count?: number };
type DistributionPreview = { eligible: number; active_accounts: number; pending_accounts: number; shortlisted: number; excluded: number };
type OfferRecipient = { id: string; status: string; display_name: string; city?: string; area?: string; responded_at?: string; response_text?: string; collaboration_id?: string; collaboration_status?: string; deliverables_count?: number; submitted_deliverables?: number; verified_deliverables?: number };
type Phase = 'base' | 'communication' | 'collaboration';

const phaseStages: Record<Phase, string[]> = {
  base: ['discovered', 'contact_ready'],
  communication: ['contacted', 'replied', 'interested', 'needs_details', 'declined', 'paid_only', 'invalid_contact', 'paused'],
  collaboration: ['interested', 'needs_details'],
};
const audienceTotal = (channels: Channel[] = []) => {
  let total = 0;
  for (const channel of channels) {
    const metrics = channel.metrics || {};
    total += Number(metrics.followers || metrics.subscribers || metrics.members || metrics.audience_count || 0);
  }
  return total;
};

export const InfluencerRegistryPage = () => {
  const { language, t } = useLanguage();
  const [searchLabel, cityLabel, allCities, representationLabel, profileTypeLabel] = creatorRegistryFilters[language];
  const [platformLabel, areaLabel, topicLabel, , allLabel, , barterLabel] = creatorFilterLabels[language];
  const [resetFilters, , nameOrDescription] = creatorAdvancedFilters[language];
  const [, , , openToBarter, paidOnlyLabel, unknownTerms] = creatorRowLabels[language];
  const [, catalogLabel, creatorLabel, audienceLabel, , , termsLabel, , , actionsLabel] = creatorCatalogLabels[language];
  const [channel, community, media, aggregator, activeAccount, inviting, inviteLabel, noOffer, pageLabel, empty, emptyHint] = creatorRegistryTable[language];
  const profileTypeLabels: Record<string, string> = { author: creatorLabel, channel, community, media, aggregator };
  const [latestActivity, replyLabel, contactLabel, noContact] = creatorRegistryActivity[language];
  const [discovered, contactReady, contacted, replied, interested, needsDetails, declined, paidOnly, invalidContact, paused, statusLabel, allStatuses] = creatorRegistryStatuses[language];
  const labels: Record<string, string> = {
    discovered, contact_ready: contactReady, contacted, replied, interested, needs_details: needsDetails,
    declined, paid_only: paidOnly, invalid_contact: invalidContact, paused,
  };
  const [registryDescription, stagesLabel] = creatorRegistryHeader[language];
  const [base, baseHint, communication, communicationHint, collaboration, collaborationHint] = creatorRegistryPhases[language];
  const phases: Array<{ key: Phase; label: string; hint: string; icon: typeof Users }> = [
    { key: 'base', label: base, hint: baseHint, icon: UserRoundSearch },
    { key: 'communication', label: communication, hint: communicationHint, icon: Mail },
    { key: 'collaboration', label: collaboration, hint: collaborationHint, icon: Users },
  ];
  const numberFormat = localizedNumberFormat(language);
  const audience = (channels?: Channel[]) => {
    const total = audienceTotal(channels);
    return total ? numberFormat.format(total) : unknownOption;
  };
  const [independent, agency, manager, unknownOption, atMost, atLeast] = creatorRegistryOptionCopy[language];
  const representationLabels: Record<string, string> = { independent, agency, manager, unknown: unknownOption };
  const audienceBandLabels: Record<string, string> = {
    nano: atMost.replace('{n}', numberFormat.format(1000)),
    micro: `${numberFormat.format(1000)}–${numberFormat.format(10000)}`,
    mid: `${numberFormat.format(10000)}–${numberFormat.format(100000)}`,
    macro: atLeast.replace('{n}', numberFormat.format(100000)),
    unknown: unknownOption,
  };
  const [eyebrow, , , , title] = creatorWorkspaceHeader[language];
  const { currentBusinessId, user } = useOutletContext<Context>();
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [previews, setPreviews] = useState<Record<string, DistributionPreview>>({});
  const [recipients, setRecipients] = useState<Record<string, OfferRecipient[]>>({});
  const [phase, setPhase] = useState<Phase>('base');
  const [stage, setStage] = useState('');
  const [filters, setFilters] = useState({ query: '', city: '', topic: '', platform: '', audience_size_band: '', barter: '', representation: '', profile_type: '' });
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [eligible, activeAccounts, pendingAccounts, excluded, approveLabel, reviewedByLocalOS, collaborationLabel, negotiating, deliverables, submitted, verified, selectLabel, replyPlaceholder, sendLabel] = creatorRegistryResponses[language];
  const [offerSection, offerTitle, offerIntro, offerReview, offerDistributing, offerActive, offerCompleted, reviewRecipients, viewResponses, noOffers] = creatorRegistryOffers[language];
  const [
    available, selected, notSelected, expired, draft, invited, agreed, visitScheduled,
    awaitingContent, published, measuring, noReply, rescheduled, overdue, disputed, stopped, cancelled,
  ] = creatorRegistryWorkflowStatuses[language];
  const offerStatuses: Record<string, string> = {
    draft, needs_review: offerReview, approved: offerDistributing, active: offerActive,
    paused, completed: offerCompleted, cancelled,
  };
  const recipientStatuses: Record<string, string> = {
    pending_account: pendingAccounts, available, interested, needs_details: needsDetails,
    declined, selected, not_selected: notSelected, expired,
  };
  const collaborationStatuses: Record<string, string> = {
    draft, invited, replied, negotiating, agreed, visit_scheduled: visitScheduled,
    awaiting_content: awaitingContent, published, measuring, completed: offerCompleted,
    declined, no_reply: noReply, rescheduled, overdue, disputed, stopped,
  };
  const [inviteFor, copyLink, shareInvite, loadError, inviteError, previewError, approveError, recipientsError, selectError, replyError] = creatorRegistryRequests[language];
  const errors = { load: loadError, invite: inviteError, preview: previewError, approve: approveError, recipients: recipientsError, select: selectError, reply: replyError };
  const [error, setError] = useState<keyof typeof errors | ''>('');
  const [invite, setInvite] = useState<{ name: string; url: string } | null>(null);
  const [messageDrafts, setMessageDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!currentBusinessId) return;
    setLoading(true); setError('');
    try {
      const query = new URLSearchParams({ business_id: currentBusinessId, limit: '100', offset: String(offset) });
      if (stage) query.set('stage', stage);
      else query.set('stages', phaseStages[phase].join(','));
      Object.entries(filters).forEach(([key, value]) => {
        if (value.trim()) query.set(key, value.trim());
      });
      const [response, campaignResponse] = await Promise.all([
        newAuth.makeRequest(`/creator-portal/internal/relationships?${query.toString()}`),
        newAuth.makeRequest(`/promotion/influencers/campaigns?business_id=${encodeURIComponent(currentBusinessId)}`),
      ]);
      setRegistry(response.registry || null);
      setCampaigns(campaignResponse.campaigns || []);
    } catch {
      setError('load');
    } finally { setLoading(false); }
  }, [currentBusinessId, filters, offset, phase, stage]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setStage(''); setOffset(0); }, [phase]);

  const updateFilter = (key: keyof typeof filters, value: string) => {
    setOffset(0);
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const items = useMemo(() => (registry?.items || []).filter((item) => phaseStages[phase].includes(item.stage)), [phase, registry]);
  const filteredTotal = Number(registry?.filtered_total || 0);
  const canGoBack = offset > 0;
  const canGoForward = offset + items.length < filteredTotal;
  const createInvite = async (creator: Creator) => {
    if (!currentBusinessId) return;
    setBusy(creator.id); setError('');
    try {
      const response = await newAuth.makeRequest(`/creator-portal/internal/relationships/${creator.id}/invite`, {
        method: 'POST', body: JSON.stringify({ business_id: currentBusinessId }),
      });
      setInvite({ name: creator.display_name, url: response.invite.invite_url });
    } catch {
      setError('invite');
    } finally { setBusy(''); }
  };

  const previewCampaign = async (campaign: Campaign) => {
    if (!currentBusinessId) return;
    setBusy(`preview:${campaign.id}`); setError('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/campaigns/${encodeURIComponent(campaign.id)}/distribution-preview?business_id=${encodeURIComponent(currentBusinessId)}`);
      setPreviews((current) => ({ ...current, [campaign.id]: response.preview }));
    } catch {
      setError('preview');
    } finally { setBusy(''); }
  };

  const approveCampaign = async (campaign: Campaign) => {
    if (!currentBusinessId || !user?.is_superadmin) return;
    setBusy(`approve:${campaign.id}`); setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/campaigns/${encodeURIComponent(campaign.id)}/distribution-approve`, { method: 'POST', body: JSON.stringify({ business_id: currentBusinessId }) });
      await load();
    } catch {
      setError('approve');
    } finally { setBusy(''); }
  };

  const loadRecipients = async (campaign: Campaign) => {
    if (!currentBusinessId) return;
    setBusy(`recipients:${campaign.id}`); setError('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/campaigns/${encodeURIComponent(campaign.id)}/offer-recipients?business_id=${encodeURIComponent(currentBusinessId)}`);
      setRecipients((current) => ({ ...current, [campaign.id]: response.recipients?.items || [] }));
    } catch {
      setError('recipients');
    } finally { setBusy(''); }
  };

  const selectCreator = async (recipient: OfferRecipient) => {
    if (!currentBusinessId || !user?.is_superadmin) return;
    setBusy(`select:${recipient.id}`); setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/offer-recipients/${encodeURIComponent(recipient.id)}/select`, { method: 'POST', body: JSON.stringify({ business_id: currentBusinessId }) });
      const campaign = campaigns.find((item) => (recipients[item.id] || []).some((candidate) => candidate.id === recipient.id));
      if (campaign) await loadRecipients(campaign);
      await load();
    } catch {
      setError('select');
    } finally { setBusy(''); }
  };

  const sendRecipientMessage = async (recipient: OfferRecipient) => {
    if (!currentBusinessId || !user?.is_superadmin) return;
    const message = String(messageDrafts[recipient.id] || '').trim();
    if (!message) return;
    setBusy(`message:${recipient.id}`); setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/offer-recipients/${encodeURIComponent(recipient.id)}/messages`, { method: 'POST', body: JSON.stringify({ business_id: currentBusinessId, message }) });
      setMessageDrafts((current) => ({ ...current, [recipient.id]: '' }));
    } catch {
      setError('reply');
    } finally { setBusy(''); }
  };

  if (!currentBusinessId) return <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{mobileCreatorIntro[language][0]}</div>;
  return <div className="mx-auto max-w-7xl space-y-6 pb-12">
    <DashboardPageHeader eyebrow={eyebrow} title={title} description={registryDescription} icon={Users} actions={<Button asChild variant="outline" className="min-h-12 rounded-2xl px-4"><Link to="/dashboard/influencers">{catalogLabel}</Link></Button>} />

    <nav className="grid gap-1 rounded-xl border border-border bg-card p-1.5 md:grid-cols-3" aria-label={stagesLabel}>
      {phases.map((item) => { const Icon = item.icon; const count = phaseStages[item.key].reduce((sum, key) => sum + Number(registry?.counts?.[key] || 0), 0); return <button key={item.key} type="button" aria-pressed={phase === item.key} onClick={() => setPhase(item.key)} className={cn('flex min-h-16 items-center gap-3 rounded-lg px-4 text-start ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', phase === item.key ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90' : 'text-muted-foreground hover:bg-accent hover:text-foreground')}><Icon className="h-5 w-5 shrink-0" /><span className="min-w-0 flex-1"><strong className="block text-sm">{item.label}</strong><span className={cn("block truncate text-xs", phase === item.key ? "text-primary-foreground/80" : "text-muted-foreground")}>{item.hint}</span></span><span className="tabular-nums text-sm font-semibold">{numberFormat.format(count)}</span></button>; })}
    </nav>

    <section className="rounded-2xl border border-slate-200 bg-white p-4" aria-label={creatorFilterLabels[language][8]}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-52 flex-1 text-xs font-semibold text-slate-600">{searchLabel}
          <Input value={filters.query} onChange={(event) => updateFilter('query', event.target.value)} className="mt-2" placeholder={nameOrDescription} />
        </label>
        <label className="min-w-48 flex-1 text-xs font-semibold text-slate-600">{statusLabel}
          <select value={stage} onChange={(event) => { setOffset(0); setStage(event.target.value); }} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{allStatuses}</option>{phaseStages[phase].map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select>
        </label>
        <label className="min-w-48 flex-1 text-xs font-semibold text-slate-600">{cityLabel}
          <Input list="creator-registry-cities" value={filters.city} onChange={(event) => updateFilter('city', event.target.value)} className="mt-2" placeholder={allCities} />
          <datalist id="creator-registry-cities">{(registry?.filters?.cities || []).map((city) => <option key={city} value={city} />)}</datalist>
        </label>
        <label className="min-w-48 flex-1 text-xs font-semibold text-slate-600">{topicLabel}
          <Input value={filters.topic} onChange={(event) => updateFilter('topic', event.target.value)} className="mt-2" />
        </label>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold text-slate-600">{platformLabel}<select value={filters.platform} onChange={(event) => updateFilter('platform', event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{allLabel}</option>{(registry?.filters?.platforms || []).map((platform) => <option key={platform} value={platform}>{influencerPlatformLabel(platform, language)}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">{audienceLabel}<select value={filters.audience_size_band} onChange={(event) => updateFilter('audience_size_band', event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{allLabel}</option>{(registry?.filters?.audience_size_bands || []).map((band) => <option key={band} value={band}>{audienceBandLabels[band] || band}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">{barterLabel}<select value={filters.barter} onChange={(event) => updateFilter('barter', event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{allLabel}</option><option value="yes">{openToBarter}</option><option value="no">{paidOnlyLabel}</option><option value="unknown">{unknownTerms}</option></select></label>
        <label className="text-xs font-semibold text-slate-600">{representationLabel}<select value={filters.representation} onChange={(event) => updateFilter('representation', event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{allLabel}</option>{(registry?.filters?.representation_types || []).map((value) => <option key={value} value={value}>{representationLabels[value] || value}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">{profileTypeLabel}<select value={filters.profile_type} onChange={(event) => updateFilter('profile_type', event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{allLabel}</option>{Object.keys(profileTypeLabels).map((value) => <option key={value} value={value}>{influencerProfileTypeLabel(value, undefined, language)}</option>)}</select></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><span>{creatorRegistryCount[language].replace('{shown}', numberFormat.format(items.length)).replace('{total}', numberFormat.format(filteredTotal))}</span>{Object.values(filters).some(Boolean) ? <Button type="button" variant="ghost" onClick={() => { setOffset(0); setFilters({ query: '', city: '', topic: '', platform: '', audience_size_band: '', barter: '', representation: '', profile_type: '' }); }} className="h-8 px-2 text-xs">{resetFilters}</Button> : null}</div>
    </section>
    {error ? <div role="alert" className="flex gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"><CircleAlert className="h-4 w-4 shrink-0" />{errors[error]}</div> : null}
    {invite ? <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><div className="flex flex-wrap items-center gap-3"><Check className="h-5 w-5 text-emerald-700" /><div className="min-w-0 flex-1"><strong className="text-sm text-emerald-950">{inviteFor.replace('{name}', () => invite.name)}</strong><p className="mt-1 break-all text-xs text-emerald-800">{invite.url}</p></div><Button type="button" variant="outline" onClick={() => void navigator.clipboard.writeText(invite.url)} className="gap-2"><Copy className="h-4 w-4" />{copyLink}</Button></div><p className="mt-3 text-xs text-emerald-800">{shareInvite}</p></section> : null}

    {phase === 'collaboration' ? <section className="space-y-3" aria-label={offerSection}><div><h2 className="text-xl font-semibold text-slate-950">{offerTitle}</h2><p className="mt-1 text-sm text-slate-500">{offerIntro}</p></div>{campaigns.length ? campaigns.map((campaign) => { const preview = previews[campaign.id]; const campaignRecipients = recipients[campaign.id] || []; return <article key={campaign.id} className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-950">{campaign.title}</h3><p className="mt-1 text-xs text-slate-500">{statusLabel}: {offerStatuses[campaign.status] || unknownOption}</p></div><div className="flex flex-wrap gap-2">{campaign.status === 'needs_review' ? <Button variant="outline" disabled={busy === `preview:${campaign.id}`} onClick={() => void previewCampaign(campaign)}>{reviewRecipients}</Button> : null}{['active', 'completed'].includes(campaign.status) ? <Button variant="outline" disabled={busy === `recipients:${campaign.id}`} onClick={() => void loadRecipients(campaign)}>{viewResponses}</Button> : null}</div></div>{preview ? <div className="mt-4 rounded-2xl bg-slate-50 p-4"><div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{[[eligible, preview.eligible], [activeAccounts, preview.active_accounts], [pendingAccounts, preview.pending_accounts], [creatorFilterLabels[language][5], preview.shortlisted], [excluded, preview.excluded]].map(([label, value]) => <div key={String(label)}><strong className="block text-lg tabular-nums">{value}</strong><span className="text-xs text-slate-500">{label}</span></div>)}</div>{user?.is_superadmin ? <Button disabled={busy === `approve:${campaign.id}`} onClick={() => void approveCampaign(campaign)} className="mt-4 h-auto max-w-full whitespace-normal text-center bg-slate-950">{approveLabel}</Button> : <p className="mt-4 text-xs text-slate-500">{reviewedByLocalOS}</p>}</div> : null}{campaignRecipients.length ? <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">{campaignRecipients.map((recipient) => <div key={recipient.id} className="rounded-xl bg-slate-50 px-3 py-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><strong className="text-sm text-slate-900">{recipient.display_name}</strong><p className="text-xs text-slate-500">{[recipient.city, recipient.area].filter(Boolean).join(' · ') || unknownOption} · {recipientStatuses[recipient.status] || unknownOption}</p>{recipient.response_text ? <p className="mt-1 text-xs text-slate-700">{recipient.response_text}</p> : null}{recipient.collaboration_id ? <p className="mt-2 text-xs font-medium text-slate-600">{collaborationLabel}: {collaborationStatuses[recipient.collaboration_status || 'negotiating'] || unknownOption} · {deliverables}: {numberFormat.format(recipient.deliverables_count || 0)} · {submitted}: {numberFormat.format(recipient.submitted_deliverables || 0)} · {verified}: {numberFormat.format(recipient.verified_deliverables || 0)}</p> : null}</div>{user?.is_superadmin && recipient.status === 'interested' ? <Button disabled={busy === `select:${recipient.id}`} onClick={() => void selectCreator(recipient)} className="h-auto max-w-full whitespace-normal text-center bg-emerald-700">{selectLabel}</Button> : null}</div>{user?.is_superadmin && ['available', 'interested', 'needs_details', 'selected'].includes(recipient.status) ? <div className="mt-3 flex gap-2"><Input className="min-w-0" value={messageDrafts[recipient.id] || ''} onChange={(event) => setMessageDrafts((current) => ({ ...current, [recipient.id]: event.target.value }))} placeholder={replyPlaceholder} /><Button variant="outline" disabled={!String(messageDrafts[recipient.id] || '').trim() || busy === `message:${recipient.id}`} onClick={() => void sendRecipientMessage(recipient)}>{sendLabel}</Button></div> : null}</div>)}</div> : null}</article>; }) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{noOffers}</div>}</section> : null}

    {loading ? <div className="grid min-h-64 place-items-center rounded-3xl bg-white"><span className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />{t.common.loading}</span></div> : items.length ? <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm" aria-label={catalogLabel}><div className="relative overflow-x-auto"><table className="min-w-[1260px] w-full border-collapse text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-3 font-semibold">{creatorLabel}</th><th className="px-4 py-3 font-semibold">{areaLabel}</th><th className="px-4 py-3 font-semibold">{topicLabel}</th><th className="px-4 py-3 font-semibold">{platformLabel}</th><th className="px-4 py-3 font-semibold">{audienceLabel}</th><th className="px-4 py-3 font-semibold">{termsLabel}</th><th className="px-4 py-3 font-semibold">{representationLabel}</th><th className="px-4 py-3 font-semibold">{statusLabel}</th><th className="px-4 py-3 font-semibold">{latestActivity}</th><th className="px-4 py-3 font-semibold"><span className="sr-only">{actionsLabel}</span></th></tr></thead><tbody className="divide-y divide-slate-100">{items.map((creator) => <tr key={creator.id} className="align-top hover:bg-slate-50/70"><td className="max-w-56 px-4 py-4"><strong className="block truncate text-slate-950">{creator.display_name}</strong><span className="mt-1 block text-xs text-slate-500">{profileTypeLabels[creator.profile_type || ''] || creatorLabel}</span></td><td className="max-w-48 px-4 py-4 text-slate-700">{[creator.home_city || creator.primary_city, creator.home_district || creator.primary_area, ...(creator.metro_stations || [])].filter(Boolean).join(' · ') || unknownOption}</td><td className="max-w-52 px-4 py-4 text-slate-700">{[...(creator.topics || []), ...(creator.content_styles || [])].slice(0, 4).join(' · ') || unknownOption}</td><td className="px-4 py-4"><div className="flex max-w-48 flex-wrap gap-1.5">{(creator.channels || []).map((channel) => <a key={`${channel.platform}-${channel.url}`} href={channel.url} target="_blank" rel="noreferrer" className="inline-flex min-h-7 items-center gap-1 rounded-md bg-slate-100 px-2 text-xs font-medium text-slate-700">{channel.platform}<ExternalLink className="h-3 w-3" /></a>)}</div></td><td className="px-4 py-4 font-semibold tabular-nums text-slate-950">{audience(creator.channels)}</td><td className="px-4 py-4 text-slate-700">{creator.accepts_barter === true ? barterLabel : creator.accepts_barter === false ? (creator.price_min ? atLeast.replace('{n}', `${numberFormat.format(creator.price_min)} ${creator.currency || 'RUB'}`) : paidOnlyLabel) : unknownTerms}</td><td className="px-4 py-4 text-slate-700">{representationLabels[creator.representation_type || 'unknown'] || unknownOption}</td><td className="px-4 py-4"><span className="whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{labels[creator.stage] || creator.stage}</span></td><td className="px-4 py-4 whitespace-nowrap text-xs text-slate-500">{creator.last_replied_at ? `${replyLabel} · ${new Date(creator.last_replied_at).toLocaleDateString(language)}` : creator.last_contacted_at ? `${contactLabel} · ${new Date(creator.last_contacted_at).toLocaleDateString(language)}` : noContact}</td><td className="px-4 py-4 text-right">{creator.account_status === 'active' ? <span className="whitespace-nowrap text-xs font-semibold text-emerald-700">{activeAccount}</span> : Number(creator.pending_offers_count || 0) > 0 ? <Button type="button" variant="outline" disabled={busy === creator.id} onClick={() => void createInvite(creator)} className="min-h-9 whitespace-nowrap px-3 text-xs">{busy === creator.id ? inviting : inviteLabel}</Button> : <span className="whitespace-nowrap text-xs text-slate-500">{noOffer}</span>}</td></tr>)}</tbody></table></div><div className="flex items-center justify-between border-t border-slate-200 px-4 py-3"><span className="text-xs text-slate-500">{pageLabel} {numberFormat.format(Math.floor(offset / 100) + 1)}</span><div className="flex gap-2"><Button type="button" variant="outline" size="sm" disabled={!canGoBack} onClick={() => setOffset(Math.max(0, offset - 100))}>{t.common.back}</Button><Button type="button" variant="outline" size="sm" disabled={!canGoForward} onClick={() => setOffset(offset + 100)}>{t.common.next}</Button></div></div></section> : <div className="rounded-[28px] border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><Users className="mx-auto h-7 w-7 text-slate-400" /><h2 className="mt-4 text-lg font-semibold">{empty}</h2><p className="mt-2 text-sm text-slate-500">{emptyHint}</p></div>}
  </div>;
};
