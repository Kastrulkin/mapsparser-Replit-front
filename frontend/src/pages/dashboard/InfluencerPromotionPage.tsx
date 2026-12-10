import { influencerPublicationFormats } from '@/i18n/influencerPublicationFormats';
import { influencerActionFeedback } from '@/i18n/influencerActionFeedback';
import { influencerApprovalFeedback } from '@/i18n/influencerApprovalFeedback';
import { influencerPublicationFeedback } from '@/i18n/influencerPublicationFeedback';
import { influencerDeliverableCopy } from '@/i18n/influencerDeliverableCopy';
import { influencerCollaborationCopy } from '@/i18n/influencerCollaborationCopy';
import { influencerMetricsCopy } from '@/i18n/influencerMetricsCopy';
import { influencerInviteCopy } from '@/i18n/influencerInviteCopy';
import { influencerCampaignCopy } from '@/i18n/influencerCampaignCopy';
import { localizeInfluencerReason } from '@/i18n/influencerReasonCopy';
import { influencerTaxonomyCopy } from '@/i18n/influencerTaxonomyCopy';
import { influencerResultCopy } from '@/i18n/influencerResultCopy';
import { influencerSearchStatusCopy } from '@/i18n/influencerSearchStatusCopy';
import { influencerSearchCopy } from '@/i18n/influencerSearchCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { influencerWorkspaceEntryCopy } from '@/i18n/influencerWorkspaceEntryCopy';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Check,
  ChevronRight,
  CircleAlert,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Megaphone,
  Plus,
  Search,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';

import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { newAuth } from '@/lib/auth_new';
import { cn } from '@/lib/utils';
import { JourneyActionCard } from '@/components/journey/JourneyActionCard';
import { AccessBoundary } from '@/components/access/AccessBoundary';
import { loadJourneyActions, type JourneyAction } from '@/lib/leadJourney';

type DashboardContext = {
  currentBusinessId?: string | null;
  currentBusiness?: {
    creator_promotion_available?: boolean;
    city?: string;
    address?: string;
    name?: string;
  } | null;
};

type CreatorResult = {
  id: string;
  creator_profile_id: string;
  display_name: string;
  profile_type?: string;
  description?: string;
  primary_city?: string;
  primary_area?: string;
  platform?: string;
  canonical_url?: string;
  contactability?: string;
  channel_verification_status?: 'pending' | 'verified' | 'stale' | 'mismatch' | 'inaccessible' | 'excluded';
  channel_verification_note?: string;
  score?: number;
  result_group?: string;
  shortlist_status?: string;
  reasons?: string[];
  score_breakdown?: Record<string, number>;
  public_metrics?: Record<string, number>;
  primary_topic?: string;
  secondary_topics?: string[];
  content_styles?: string[];
  observed_formats?: string[];
  confirmed_formats?: string[];
  home_city?: string;
  home_district?: string;
  metro_stations?: string[];
  content_geographies?: Array<{ kind?: string; name?: string; confidence?: number }>;
  audience_geography?: Array<{ kind?: string; name?: string; confidence?: number }>;
  audience_types?: string[];
  audience_size_band?: string;
  taxonomy_confidence?: Record<string, number>;
  taxonomy_evidence?: Array<{ observed?: string; source_url?: string; confidence?: number }>;
  classification_status?: string;
  evidence?: Array<{ summary?: string; source_url?: string; observed_at?: string; confidence?: number }>;
};

type SearchJob = {
  id: string;
  status?: string;
  phase?: string;
  brief?: Record<string, unknown>;
  progress?: { found?: number; processed?: number };
  results?: CreatorResult[];
  results_count?: number;
  shortlisted_count?: number;
};

type CampaignCandidate = {
  id: string;
  display_name: string;
  status?: string;
  platform?: string;
  canonical_url?: string;
  workstream_id?: string | null;
  collaboration_id?: string | null;
  collaboration_status?: string | null;
};

type Campaign = {
  id: string;
  title: string;
  goal: string;
  status: string;
  candidates_count?: number;
  engaged_count?: number;
  candidates?: CampaignCandidate[];
  offer?: Record<string, unknown>;
  budget?: { maximum?: number; currency?: string };
  formats?: string[];
  period?: { description?: string };
  constraints?: { usage_rights?: { description?: string } };
  terms_version?: number;
  approved_terms_version?: number | null;
  sender_mode?: 'partner_business' | 'localos_for_partner';
};

type OutreachPreview = {
  display_name: string;
  message: string;
  personalization?: { summary?: string; source_url?: string | null; confidence?: number | null };
  contact?: { value?: string | null; status?: 'confirmed' | 'public_unverified' | 'source_only' | 'missing'; source_url?: string | null };
  terms_review?: { checks?: Record<string, boolean>; missing?: string[] };
  requires_campaign_approval?: boolean;
  sender_mode?: 'partner_business' | 'localos_for_partner';
};

type Deliverable = {
  id: string;
  platform: string;
  deliverable_type: string;
  verification_status: string;
  publication_url?: string | null;
  tracking?: {
    destination_url?: string | null;
    tracked_url?: string | null;
    promo_code?: string | null;
    cta?: string | null;
  };
  measurement_checkpoints?: Array<{
    checkpoint: '24h' | '7d' | '14d';
    due_at: string;
    status: 'pending' | 'completed' | 'skipped';
    completed_at?: string | null;
  }>;
};

type Collaboration = {
  id: string;
  display_name: string;
  status: string;
  deliverables?: Deliverable[];
  public_room_ready?: boolean;
};

type DeliverableDraft = {
  platform: string;
  deliverableType: string;
  publicationUrl: string;
  destinationUrl: string;
  promoCode: string;
  cta: string;
};

type MetricDraft = {
  reach: string;
  clicks: string;
  inquiries: string;
  bookings: string;
  placementCost: string;
};

type Metrics = {
  collaborations?: number;
  deliverables?: number;
  verified_deliverables?: number;
  reach?: number;
  clicks?: number;
  inquiries?: number;
  bookings?: number;
  placement_cost?: number;
  confirmed_revenue?: number;
  calculated?: {
    cpm?: number | null;
    cost_per_inquiry?: number | null;
    cost_per_booking?: number | null;
  };
  measurement_checkpoints?: {
    pending?: number;
    due?: number;
    completed?: number;
    next_due_at?: string | null;
  };
  disclaimer?: string;
};

type Overview = {
  feature_state?: { discovery?: boolean; outreach?: boolean; metrics?: boolean };
  latest_search?: SearchJob | null;
  campaigns?: Campaign[];
  collaborations?: Collaboration[];
  metrics?: Metrics;
  next_action?: string;
};

const defaultCampaignCurrency = (location: string) => /tallinn|таллин/i.test(location) ? 'EUR' : 'RUB';
type WorkspaceSection = 'search' | 'campaigns' | 'collaborations' | 'results';

const resultGroupOrder = ['best_fit', 'strong_local', 'precise_small_audience', 'needs_review', 'insufficient_data', 'excluded'];
const resultsPageSize = 30;

const platformLabel: Record<string, string> = {
  instagram: 'Instagram', telegram: 'Telegram', threads: 'Threads', youtube: 'YouTube',
  tiktok: 'TikTok', vk: 'VK', website: 'Сайт', other: 'Другой канал',
};
const audienceCount = (metrics?: Record<string, number>) => {
  for (const key of ['followers', 'follower_count', 'subscribers', 'subscriber_count', 'members', 'audience_count']) {
    const value = Number(metrics?.[key] || 0);
    if (Number.isFinite(value) && value > 0) return Math.round(value);
  }
  return null;
};
const geographyNames = (items?: Array<{ kind?: string; name?: string }>, kind?: string) => (items || [])
  .filter((item) => !kind || item.kind === kind)
  .map((item) => item.name)
  .filter(Boolean)
  .join(', ');
const emptyDeliverableDraft = (): DeliverableDraft => ({ platform: 'telegram', deliverableType: 'post', publicationUrl: '', destinationUrl: '', promoCode: '', cta: '' });

const WorkspaceTabs = ({ section, onChange }: { section: WorkspaceSection; onChange: (section: WorkspaceSection) => void }) => {
  const { language } = useLanguage();
  const [, , , , , , , , , , , , , , , , , , stages, search, campaigns, collaborations, results] = influencerWorkspaceEntryCopy[language];
  const items: Array<{ key: WorkspaceSection; label: string; icon: typeof Search }> = [
    { key: 'search', label: search, icon: Search },
    { key: 'campaigns', label: campaigns, icon: Send },
    { key: 'collaborations', label: collaborations, icon: Users },
    { key: 'results', label: results, icon: BarChart3 },
  ];
  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, key: WorkspaceSection) => {
    const currentIndex = items.findIndex((item) => item.key === key);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;
    else return;

    event.preventDefault();
    const nextItem = items[nextIndex];
    onChange(nextItem.key);
    event.currentTarget.parentElement
      ?.querySelector<HTMLButtonElement>(`#influencer-tab-${nextItem.key}`)
      ?.focus();
  };
  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1" role="tablist" aria-label={stages}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            id={`influencer-tab-${item.key}`}
            type="button"
            role="tab"
            aria-selected={section === item.key}
            aria-controls={`influencer-panel-${item.key}`}
            tabIndex={section === item.key ? 0 : -1}
            onClick={() => onChange(item.key)}
            onKeyDown={(event) => moveFocus(event, item.key)}
            className={cn(
              'inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-[background-color,box-shadow,color,transform] active:scale-[0.96]',
              section === item.key
                ? 'bg-white text-slate-950 shadow-[0_0_0_1px_rgba(15,23,42,0.05),0_2px_5px_rgba(15,23,42,0.08)]'
                : 'text-slate-500 hover:bg-white/60 hover:text-slate-800',
            )}
          >
            <Icon className="h-4 w-4" />{item.label}
          </button>
        );
      })}
    </div>
  );
};

const EmptyState = ({ icon: Icon, title, description, action }: { icon: typeof Search; title: string; description: string; action?: ReactNode }) => (
  <div className="rounded-[28px] bg-white px-6 py-12 text-center shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_12px_36px_-24px_rgba(15,23,42,0.24)]">
    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-600"><Icon className="h-6 w-6" /></span>
    <h3 className="mt-5 text-balance text-xl font-semibold text-slate-950">{title}</h3>
    <p className="mx-auto mt-2 max-w-lg text-pretty text-sm leading-6 text-slate-500">{description}</p>
    {action ? <div className="mt-6">{action}</div> : null}
  </div>
);

export const InfluencerPromotionPage = () => {
  const { language, t } = useLanguage();
  const [pickBusiness, title, lockedDescription, accessReason, plan, find, compare, track, back, promotion,
    description, journey, next, start, review, approval, found, shortlisted, , , , , , loadingText] = influencerWorkspaceEntryCopy[language];
  const [metricCollaborations, metricVerified, metricReach, metricInquiries, metricPending,
    metricPerformance, metricCost, metricRevenue, metricHelp, metricUnavailable] = influencerMetricsCopy[language];
  const searchCopy = influencerSearchCopy[language];
  const campaignCopy = influencerCampaignCopy[language];
  const feedback = influencerActionFeedback[language];
  const inviteCopy = influencerInviteCopy[language];
  const [termsApproved, termsApprovalFailed, contactConfirmed, contactConfirmationFailed] = influencerApprovalFeedback[language];
  const collaborationCopy = influencerCollaborationCopy[language];
  const deliverableCopy = influencerDeliverableCopy[language];
  const [savedLink, savedPlan, publicationVerified, savedCheckpoint, savedMetrics,
    addPublicationFailed, verifyPublicationFailed, saveMetricsFailed] = influencerPublicationFeedback[language];
  const hours = new Intl.NumberFormat(language, { style: 'unit', unit: 'hour', unitDisplay: 'long' });
  const days = new Intl.NumberFormat(language, { style: 'unit', unit: 'day', unitDisplay: 'long' });
  const checkpointLabel = { '24h': hours.format(24), '7d': days.format(7), '14d': days.format(14) };
  const campaignStatuses: Record<string, string> = {
    draft: campaignCopy.draft, needs_review: campaignCopy.needsReview,
    approved: campaignCopy.approved, active: campaignCopy.active, completed: campaignCopy.completed,
  };
  const statusLabel: Record<string, string> = {
    ...campaignStatuses,
    shortlisted: influencerResultCopy[language].shortlist,
    invitation_ready: collaborationCopy.invitationReady,
    invited: collaborationCopy.invited,
    replied: collaborationCopy.replied,
    negotiating: collaborationCopy.negotiating,
    agreed: collaborationCopy.agreed,
    awaiting_content: collaborationCopy.awaitingContent,
    published: collaborationCopy.published,
    measuring: collaborationCopy.measuring,
    declined: collaborationCopy.declined,
    overdue: collaborationCopy.overdue,
  };
  const nextCollaborationStatus: Record<string, { status: string; label: string }> = {
    draft: { status: 'invited', label: collaborationCopy.markInvited },
    invited: { status: 'replied', label: inviteCopy.reply },
    replied: { status: 'negotiating', label: collaborationCopy.startNegotiating },
    negotiating: { status: 'agreed', label: collaborationCopy.markAgreed },
    agreed: { status: 'awaiting_content', label: collaborationCopy.markAwaiting },
    awaiting_content: { status: 'published', label: collaborationCopy.markPublished },
    published: { status: 'measuring', label: collaborationCopy.startMeasuring },
    measuring: { status: 'completed', label: collaborationCopy.finish },
  };
  const contactStatuses: Record<string, string> = {
    confirmed: inviteCopy.confirmed,
    public_unverified: inviteCopy.unverified,
    source_only: inviteCopy.sourceOnly,
  };
  const reviewedTerms: Record<string, string> = {
    format: searchCopy.formats, compensation: inviteCopy.compensation,
    period: campaignCopy.period, usage_rights: campaignCopy.rights,
    contact_confirmed: inviteCopy.ownership,
    'формат': searchCopy.formats, 'бюджет или бартер': inviteCopy.compensation,
    'сроки': campaignCopy.period, 'права на материал': campaignCopy.rights,
    'принадлежность контакта автору': inviteCopy.ownership,
  };
  const resultCopy = influencerResultCopy[language];
  const resultGroups: Record<string, string> = {
    best_fit: resultCopy.bestFit,
    strong_local: resultCopy.strongLocal,
    precise_small_audience: resultCopy.precise,
    needs_review: resultCopy.needsReview,
    insufficient_data: resultCopy.insufficient,
    excluded: resultCopy.reject,
  };
  const platforms = new Map(Object.entries({ ...platformLabel, website: resultCopy.website, other: resultCopy.other }));
  const publicationFormats = new Map(Object.entries(influencerPublicationFormats[language]));
  const platformName = (value?: string) => value ? platforms.get(value.toLowerCase()) || value : resultCopy.other;
  const verificationLabels: Record<string, string> = {
    verified: resultCopy.verified, stale: resultCopy.stale, mismatch: resultCopy.mismatch,
    inaccessible: resultCopy.inaccessible, excluded: resultCopy.excluded,
  };
  const [loadFailed, refreshFailed, invalidRange, searchFailed, started, completed, pendingTitle,
    pendingHelp, initialTitle, initialHelp, noMatches, noMatchesHelp] = influencerSearchStatusCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const formatNumber = (value: unknown) => numbers.format(Number(value || 0));
  const audienceBands: Record<string, string> = {
    nano: `< ${numbers.format(10_000)}`,
    micro: `${numbers.format(10_000)}–${numbers.format(100_000)}`,
    mid: `${numbers.format(100_000)}–${numbers.format(500_000)}`,
    macro: `≥ ${numbers.format(500_000)}`,
  };
  const taxonomy = influencerTaxonomyCopy[language];
  const resultStyles: Record<string, string> = {
    news_and_information: taxonomy.news_and_information,
    deals_and_promotions: taxonomy.deals_and_promotions,
    reviews: searchCopy.reviews,
    guides_and_selections: searchCopy.guides,
    expert: searchCopy.expert,
    personal_lifestyle: searchCopy.personal,
    visual_ugc: searchCopy.visual,
  };
  const { currentBusinessId, currentBusiness } = useOutletContext<DashboardContext>();
  const [searchParams] = useSearchParams();
  const requestedCollaborationId = searchParams.get('collaboration_id');
  const requestedBusinessId = searchParams.get('business_id');
  const businessMatchesLink = !requestedBusinessId || requestedBusinessId === currentBusinessId;
  const requestedSection = searchParams.get('section');
  const scopeRef = useRef(currentBusinessId);
  scopeRef.current = currentBusinessId;
  const [overview, setOverview] = useState<Overview | null>(null);
  const [searchJob, setSearchJob] = useState<SearchJob | null>(null);
  const [section, setSection] = useState<WorkspaceSection>('search');
  useEffect(() => {
    if (!businessMatchesLink) return;
    if (requestedCollaborationId) setSection('collaborations');
    else if (requestedSection === 'campaigns' || requestedSection === 'collaborations' || requestedSection === 'results' || requestedSection === 'search') setSection(requestedSection);
  }, [requestedCollaborationId, requestedSection, businessMatchesLink]);
  useEffect(() => {
    setOverview(null); setSearchJob(null);
  }, [currentBusinessId]);
  useEffect(() => {
    if (!requestedCollaborationId || !businessMatchesLink || section !== 'collaborations' || !overview) return;
    const target = document.getElementById(`collaboration-${requestedCollaborationId}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: 'center' });
  }, [requestedCollaborationId, businessMatchesLink, section, overview]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [city, setCity] = useState(currentBusiness?.city || '');
  const [area, setArea] = useState('');
  const [audience, setAudience] = useState('');
  const [service, setService] = useState('');
  const [formats, setFormats] = useState('обзор, пост');
  const [contentStyle, setContentStyle] = useState('');
  const [platform, setPlatform] = useState('');
  const [resultLimit, setResultLimit] = useState('30');
  const [audienceMin, setAudienceMin] = useState('');
  const [audienceMax, setAudienceMax] = useState('');
  const [contactRequired, setContactRequired] = useState(true);
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false);
  const [budget, setBudget] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [deliverableDrafts, setDeliverableDrafts] = useState<Record<string, DeliverableDraft>>({});
  const [metricDrafts, setMetricDrafts] = useState<Record<string, MetricDraft>>({});
  const [roomLinks, setRoomLinks] = useState<Record<string, string>>({});
  const [editingCampaignId, setEditingCampaignId] = useState('');
  const [campaignOffer, setCampaignOffer] = useState('');
  const [campaignBudget, setCampaignBudget] = useState('');
  const [campaignCurrency, setCampaignCurrency] = useState('RUB');
  const [campaignPeriod, setCampaignPeriod] = useState('');
  const [campaignUsageRights, setCampaignUsageRights] = useState('');
  const [visibleResultLimit, setVisibleResultLimit] = useState(resultsPageSize);
  const [outreachPreviews, setOutreachPreviews] = useState<Record<string, OutreachPreview>>({});
  const [contactConfirmationChecks, setContactConfirmationChecks] = useState<Record<string, boolean>>({});
  const [journeyActions, setJourneyActions] = useState<JourneyAction[]>([]);

  const request = useCallback(async (path: string, options?: RequestInit) => {
    const separator = path.includes('?') ? '&' : '?';
    return newAuth.makeRequest(`${path}${separator}business_id=${encodeURIComponent(currentBusinessId || '')}`, options);
  }, [currentBusinessId]);

  const loadInfluencerJourneyActions = useCallback(async () => {
    if (!currentBusinessId) {
      setJourneyActions([]);
      return;
    }
    try {
      const actions = await loadJourneyActions(currentBusinessId);
      setJourneyActions(actions.filter((action) => action.flow_type === 'influencer'));
    } catch {
      setJourneyActions([]);
    }
  }, [currentBusinessId]);

  useEffect(() => {
    if (overview) void loadInfluencerJourneyActions();
  }, [overview, loadInfluencerJourneyActions]);

  const loadOverview = useCallback(async () => {
    if (!currentBusinessId || currentBusiness?.creator_promotion_available !== true) return;
    setLoading(true);
    setError('');
    try {
      const response = await request('/promotion/influencers/overview');
      if (scopeRef.current !== currentBusinessId) return;
      const nextOverview = response.overview || null;
      setOverview(nextOverview);
      if (nextOverview?.latest_search?.id) {
        const searchResponse = await request(`/promotion/influencers/searches/${nextOverview.latest_search.id}`);
        if (scopeRef.current !== currentBusinessId) return;
        setSearchJob(searchResponse.search || null);
      } else {
        setSearchJob(null);
      }
    } catch (loadError) {
      if (scopeRef.current !== currentBusinessId) return;
      setError(language === 'ru' && loadError instanceof Error ? loadError.message : loadFailed);
    } finally {
      if (scopeRef.current === currentBusinessId) setLoading(false);
    }
  }, [currentBusiness?.creator_promotion_available, currentBusinessId, language, loadFailed, request]);

  useEffect(() => { void loadOverview(); }, [loadOverview]);

  useEffect(() => { setVisibleResultLimit(resultsPageSize); }, [currentBusinessId, searchJob?.id]);

  useEffect(() => {
    if (!searchJob?.id || !['created', 'searching', 'enriching', 'checking'].includes(searchJob.status || '')) return undefined;
    const timer = window.setInterval(() => {
      void request(`/promotion/influencers/searches/${searchJob.id}`)
        .then((response) => setSearchJob(response.search || null))
        .catch(() => setError(refreshFailed));
    }, 2000);
    return () => window.clearInterval(timer);
  }, [refreshFailed, request, searchJob?.id, searchJob?.status]);

  const runSearch = async () => {
    if (!currentBusinessId) return;
    const minimumAudience = audienceMin === '' ? undefined : Math.max(0, Number(audienceMin));
    const maximumAudience = audienceMax === '' ? undefined : Math.max(0, Number(audienceMax));
    if (minimumAudience !== undefined && maximumAudience !== undefined && minimumAudience > maximumAudience) {
      setError(invalidRange);
      return;
    }
    setBusy('search');
    setError('');
    setNotice('');
    try {
      const response = await newAuth.makeRequest('/promotion/influencers/searches', {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          brief: {
            city,
            area,
            audience,
            service,
            formats: formats.split(',').map((item) => item.trim()).filter(Boolean),
            content_styles: contentStyle ? [contentStyle] : [],
            platforms: platform ? [platform] : [],
            result_limit: Math.max(1, Math.min(100, Number(resultLimit) || 30)),
            audience_min: minimumAudience,
            audience_max: maximumAudience,
            contact_required: contactRequired,
            budget: budget ? { maximum: Number(budget), currency: 'RUB' } : {},
            goal: 'Получить локальный охват и обращения',
          },
        }),
      });
      setSearchJob(response.search || null);
      if (response.search?.status !== 'failed') {
        setNotice(['ready', 'partial'].includes(response.search?.status) ? completed : started);
      }
    } catch (searchError) {
      setError(language === 'ru' && searchError instanceof Error ? searchError.message : searchFailed);
    } finally {
      setBusy('');
    }
  };

  const updateShortlist = async (result: CreatorResult, shortlistStatus: string) => {
    if (!currentBusinessId) return;
    setBusy(`result:${result.id}`);
    setError('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/search-results/${result.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ business_id: currentBusinessId, shortlist_status: shortlistStatus }),
      });
      setSearchJob(response.search || null);
    } catch (actionError) {
      setError(language === 'ru' && actionError instanceof Error ? actionError.message : feedback.shortlistError);
    } finally {
      setBusy('');
    }
  };

  const addManualCreator = async () => {
    if (!currentBusinessId || !manualName.trim() || !manualUrl.trim()) return;
    setBusy('manual-creator');
    setError('');
    try {
      const response = await newAuth.makeRequest('/promotion/influencers/creators/manual', {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          search_job_id: searchJob?.id,
          display_name: manualName.trim(),
          url: manualUrl.trim(),
          city,
          area,
          contactability: 'manual_only',
          formats: formats.split(',').map((item) => item.trim()).filter(Boolean),
        }),
      });
      if (response.search) setSearchJob(response.search);
      setManualName('');
      setManualUrl('');
      setNotice(searchJob ? feedback.manualAdded : feedback.manualSaved);
    } catch (manualError) {
      setError(language === 'ru' && manualError instanceof Error ? manualError.message : feedback.manualError);
    } finally {
      setBusy('');
    }
  };

  const importCreators = async (file: File) => {
    if (!currentBusinessId || !searchJob) return;
    setBusy('creator-import');
    setError('');
    try {
      const content = await file.text();
      const isJson = file.name.toLowerCase().endsWith('.json');
      const parsed = isJson ? JSON.parse(content) : null;
      const candidates = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.candidates)
          ? parsed.candidates
          : Array.isArray(parsed?.entities)
            ? parsed.entities
            : undefined;
      const response = await newAuth.makeRequest('/promotion/influencers/creators/import', {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          search_job_id: searchJob.id,
          format: isJson ? 'json' : 'csv',
          content: isJson ? undefined : content,
          candidates,
        }),
      });
      if (response.search) setSearchJob(response.search);
      setNotice(feedback.imported
        .replace('{added}', formatNumber(response.result?.imported_count))
        .replace('{failed}', formatNumber(response.result?.error_count)));
    } catch (importError) {
      setError(language === 'ru' && importError instanceof Error ? importError.message : feedback.importError);
    } finally {
      setBusy('');
    }
  };

  const createCampaign = async () => {
    if (!currentBusinessId || !searchJob) return;
    const shortlisted = (searchJob.results || []).filter((item) => item.shortlist_status === 'shortlisted');
    if (!shortlisted.length) {
      setError(feedback.shortlistNeeded);
      return;
    }
    setBusy('campaign');
    setError('');
    try {
      await newAuth.makeRequest('/promotion/influencers/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          search_job_id: searchJob.id,
          search_result_ids: shortlisted.map((item) => item.id),
          title: `Локальное продвижение · ${currentBusiness?.name || city || 'кампания'}`,
          goal: 'Получить локальный охват и обращения',
          sender_mode: 'localos_for_partner',
          geography: { city, area },
          audience: { description: audience },
          formats: formats.split(',').map((item) => item.trim()).filter(Boolean),
          budget: budget ? { maximum: Number(budget), currency: defaultCampaignCurrency(`${city} ${currentBusiness?.name || ''}`) } : { requires_creator_quote: true },
          offer: { service, mode: 'creator_terms_intake', compensation_requires_confirmation: true },
          period: { description: 'Конкретные сроки согласуются после подбора бизнеса и получения брифа.' },
          constraints: { usage_rights: { description: 'Права на материал согласуются отдельно для каждого конкретного предложения.' } },
        }),
      });
      setSection('campaigns');
      setNotice(feedback.campaignCreated);
      await loadOverview();
    } catch (campaignError) {
      setError(language === 'ru' && campaignError instanceof Error ? campaignError.message : feedback.campaignError);
    } finally {
      setBusy('');
    }
  };

  const approveCampaign = async (campaign: Campaign) => {
    if (!currentBusinessId) return;
    setBusy(`approve:${campaign.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/campaigns/${campaign.id}/approve`, {
        method: 'POST', body: JSON.stringify({ business_id: currentBusinessId }),
      });
      setNotice(termsApproved);
      await loadOverview();
    } catch (approvalError) {
      setError(language === 'ru' && approvalError instanceof Error ? approvalError.message : termsApprovalFailed);
    } finally {
      setBusy('');
    }
  };

  const startCampaignEdit = (campaign: Campaign) => {
    setEditingCampaignId(campaign.id);
    setCampaignOffer(String(campaign.offer?.service || campaign.offer?.details || ''));
    setCampaignBudget(campaign.budget?.maximum == null ? '' : String(campaign.budget.maximum));
    setCampaignCurrency(campaign.budget?.currency || defaultCampaignCurrency(`${currentBusiness?.city || city} ${currentBusiness?.name || ''}`));
    setCampaignPeriod(campaign.period?.description || '');
    setCampaignUsageRights(campaign.constraints?.usage_rights?.description || '');
  };

  const saveCampaignTerms = async (campaign: Campaign) => {
    if (!currentBusinessId) return;
    setBusy(`campaign-edit:${campaign.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/campaigns/${campaign.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          business_id: currentBusinessId,
          offer: { ...(campaign.offer || {}), details: campaignOffer.trim() },
          budget: campaignBudget ? { maximum: Number(campaignBudget), currency: campaignCurrency } : campaign.sender_mode === 'localos_for_partner' ? { requires_creator_quote: true } : {},
          period: { description: campaignPeriod.trim() },
          constraints: {
            ...(campaign.constraints || {}),
            usage_rights: { description: campaignUsageRights.trim() },
          },
        }),
      });
      setEditingCampaignId('');
      setNotice(feedback.termsUpdated);
      await loadOverview();
    } catch (campaignError) {
      setError(language === 'ru' && campaignError instanceof Error ? campaignError.message : feedback.termsError);
    } finally {
      setBusy('');
    }
  };

  const prepareOutreach = async (campaign: Campaign, candidate: CampaignCandidate) => {
    if (!currentBusinessId) return;
    setBusy(`outreach:${candidate.id}`);
    setError('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/campaigns/${campaign.id}/candidates/${candidate.id}/prepare-outreach`, {
        method: 'POST', body: JSON.stringify({ business_id: currentBusinessId }),
      });
      setNotice((language === 'ru' && response.prepared?.next_action) || feedback.prepared);
      await loadOverview();
    } catch (outreachError) {
      setError(language === 'ru' && outreachError instanceof Error ? outreachError.message : feedback.prepareError);
    } finally {
      setBusy('');
    }
  };

  const loadOutreachPreview = async (campaign: Campaign, candidate: CampaignCandidate) => {
    const previewKey = `${campaign.id}:${candidate.id}`;
    if (outreachPreviews[previewKey]) {
      setOutreachPreviews((current) => {
        const next = { ...current };
        delete next[previewKey];
        return next;
      });
      return;
    }
    setBusy(`preview:${candidate.id}`);
    setError('');
    try {
      const response = await request(`/promotion/influencers/campaigns/${campaign.id}/candidates/${candidate.id}/outreach-preview?language=${language}`);
      if (response.preview) setOutreachPreviews((current) => ({ ...current, [previewKey]: response.preview }));
    } catch (previewError) {
      setError(language === 'ru' && previewError instanceof Error ? previewError.message : feedback.previewError);
    } finally {
      setBusy('');
    }
  };

  const confirmContact = async (campaign: Campaign, candidate: CampaignCandidate, preview: OutreachPreview) => {
    if (!currentBusinessId) return;
    const previewKey = `${campaign.id}:${candidate.id}`;
    setBusy(`contact-confirm:${candidate.id}`);
    setError('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/campaigns/${campaign.id}/candidates/${candidate.id}/confirm-contact`, {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          confirmed: true,
          language,
          confirmation_note: 'Контакт вручную сопоставлен с автором, каналом или указанным представителем.',
          confirmation_source_url: preview.contact?.source_url || preview.personalization?.source_url || undefined,
        }),
      });
      if (response.preview) setOutreachPreviews((current) => ({ ...current, [previewKey]: response.preview }));
      setNotice(contactConfirmed);
    } catch (confirmationError) {
      setError(language === 'ru' && confirmationError instanceof Error ? confirmationError.message : contactConfirmationFailed);
    } finally {
      setBusy('');
    }
  };

  const createCollaboration = async (campaign: Campaign, candidate: CampaignCandidate) => {
    if (!currentBusinessId) return;
    setBusy(`collaboration:${candidate.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/campaigns/${campaign.id}/candidates/${candidate.id}/collaboration`, {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          status: 'negotiating',
          terms: { source: 'approved_campaign', requires_manual_confirmation: true },
        }),
      });
      setSection('collaborations');
      setNotice(feedback.collabCreated);
      await loadOverview();
    } catch (collaborationError) {
      setError(language === 'ru' && collaborationError instanceof Error ? collaborationError.message : feedback.collabError);
    } finally {
      setBusy('');
    }
  };

  const updateCollaborationStatus = async (collaboration: Collaboration, status: string) => {
    if (!currentBusinessId) return;
    setBusy(`collaboration-status:${collaboration.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/collaborations/${collaboration.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ business_id: currentBusinessId, status }),
      });
      setNotice(feedback.stageUpdated);
      await loadOverview();
    } catch (statusError) {
      setError(language === 'ru' && statusError instanceof Error ? statusError.message : feedback.stageError);
    } finally {
      setBusy('');
    }
  };

  const addDeliverable = async (collaboration: Collaboration) => {
    if (!currentBusinessId) return;
    const draft = deliverableDrafts[collaboration.id] || emptyDeliverableDraft();
    setBusy(`deliverable:${collaboration.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/collaborations/${collaboration.id}/deliverables`, {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          platform: draft.platform,
          deliverable_type: draft.deliverableType,
          publication_url: draft.publicationUrl.trim() || undefined,
          required_elements: [],
          usage_rights: { confirmed: false },
          tracking: {
            destination_url: draft.destinationUrl.trim() || undefined,
            promo_code: draft.promoCode.trim() || undefined,
            cta: draft.cta.trim() || undefined,
          },
        }),
      });
      setDeliverableDrafts((current) => ({ ...current, [collaboration.id]: emptyDeliverableDraft() }));
      setNotice(draft.publicationUrl.trim() ? savedLink : savedPlan);
      await loadOverview();
    } catch (deliverableError) {
      setError(language === 'ru' && deliverableError instanceof Error ? deliverableError.message : addPublicationFailed);
    } finally {
      setBusy('');
    }
  };

  const verifyDeliverable = async (deliverable: Deliverable) => {
    if (!currentBusinessId) return;
    setBusy(`verify:${deliverable.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/deliverables/${deliverable.id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify({
          business_id: currentBusinessId,
          verification_status: 'verified',
          proof: { publication_url: deliverable.publication_url },
        }),
      });
      setNotice(publicationVerified);
      await loadOverview();
    } catch (verificationError) {
      setError(language === 'ru' && verificationError instanceof Error ? verificationError.message : verifyPublicationFailed);
    } finally {
      setBusy('');
    }
  };

  const addMetrics = async (deliverable: Deliverable, checkpoint?: '24h' | '7d' | '14d') => {
    if (!currentBusinessId) return;
    const draft = metricDrafts[deliverable.id] || { reach: '', clicks: '', inquiries: '', bookings: '', placementCost: '' };
    setBusy(`metrics:${deliverable.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/promotion/influencers/deliverables/${deliverable.id}/metrics`, {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          source_type: 'business_reported',
          confidence: 1,
          reach: Number(draft.reach || 0),
          clicks: Number(draft.clicks || 0),
          inquiries: Number(draft.inquiries || 0),
          bookings: Number(draft.bookings || 0),
          placement_cost: draft.placementCost ? Number(draft.placementCost) : undefined,
          checkpoint,
        }),
      });
      setNotice(checkpoint ? savedCheckpoint.replace('{checkpoint}', () => checkpointLabel[checkpoint]) : savedMetrics);
      await loadOverview();
    } catch (metricsError) {
      setError(language === 'ru' && metricsError instanceof Error ? metricsError.message : saveMetricsFailed);
    } finally {
      setBusy('');
    }
  };

  const createCreatorRoom = async (collaboration: Collaboration) => {
    if (!currentBusinessId) return;
    setBusy(`room:${collaboration.id}`);
    setError('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/collaborations/${collaboration.id}/room`, {
        method: 'POST',
        body: JSON.stringify({ business_id: currentBusinessId }),
      });
      const publicUrl = String(response.room?.public_url || '');
      setRoomLinks((current) => ({ ...current, [collaboration.id]: publicUrl }));
      setNotice(feedback.linkCreated);
      await loadOverview();
    } catch (roomError) {
      setError(language === 'ru' && roomError instanceof Error ? roomError.message : feedback.linkError);
    } finally {
      setBusy('');
    }
  };

  const results = useMemo(() => searchJob?.results || [], [searchJob?.results]);
  const shortlistedCount = results.filter((item) => item.shortlist_status === 'shortlisted').length;
  const visibleResults = useMemo(() => [...results]
    .sort((first, second) => {
      const shortlistDifference = Number(second.shortlist_status === 'shortlisted') - Number(first.shortlist_status === 'shortlisted');
      if (shortlistDifference) return shortlistDifference;
      const firstGroupIndex = resultGroupOrder.indexOf(first.result_group || 'needs_review');
      const secondGroupIndex = resultGroupOrder.indexOf(second.result_group || 'needs_review');
      const groupDifference = (firstGroupIndex < 0 ? resultGroupOrder.length : firstGroupIndex) - (secondGroupIndex < 0 ? resultGroupOrder.length : secondGroupIndex);
      if (groupDifference) return groupDifference;
      return Number(second.score || 0) - Number(first.score || 0);
    })
    .slice(0, visibleResultLimit), [results, visibleResultLimit]);
  const groupedResults = useMemo(() => {
    const groups: Record<string, CreatorResult[]> = {};
    for (const result of visibleResults) {
      const key = result.result_group || 'needs_review';
      groups[key] = [...(groups[key] || []), result];
    }
    return groups;
  }, [visibleResults]);

  if (!currentBusinessId) {
    return <div className="py-16 text-center text-sm text-slate-500">{pickBusiness}</div>;
  }
  if (currentBusiness?.creator_promotion_available !== true) {
    return (
      <div className="space-y-6 pb-12 antialiased">
        <DashboardPageHeader
          eyebrow={promotion}
          title={title}
          description={lockedDescription}
        />
        <AccessBoundary
          access={{
            status: 'payment_required',
            reason: accessReason,
            cta_label: plan,
            cta_target: { screen: 'settings' },
          }}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            {[find, compare, track].map((label) => (
              <div key={label} className="min-h-28 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 shadow-sm">
                {label}
              </div>
            ))}
          </div>
        </AccessBoundary>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 antialiased">
      <Link to="/dashboard/promotion" className="inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />{back}
      </Link>
      <DashboardPageHeader
        eyebrow={promotion}
        title={title}
        description={description}
        icon={Megaphone}
        actions={<Button onClick={() => setSection('search')} className="h-auto max-w-full whitespace-normal min-h-11 rounded-xl bg-slate-950 px-5 text-white active:scale-[0.96] transition-transform"><Search className="mr-2 h-4 w-4" />{find}</Button>}
      />

      {journeyActions.length ? <section aria-label={journey} className="space-y-3">{journeyActions.slice(0, 2).map((action) => <JourneyActionCard key={action.id} action={action} businessId={currentBusinessId} onUpdated={() => void loadInfluencerJourneyActions()} />)}</section> : null}

      <section className="rounded-[28px] bg-slate-950 p-3 text-white shadow-[0_16px_44px_-26px_rgba(15,23,42,0.72)]">
        <div className="rounded-2xl bg-white/[0.07] px-5 py-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{next}</div>
            <div className="mt-2 text-balance text-xl font-semibold">{(overview?.latest_search?.results_count || results.length) > 0 ? review : start}</div>
            <p className="mt-2 text-pretty text-sm leading-6 text-slate-300">{approval}</p>
          </div>
          <div className="mt-4 flex shrink-0 items-center gap-3 sm:mt-0">
            <div className="text-right"><div className="text-2xl font-semibold tabular-nums">{formatNumber(results.length)}</div><div className="text-xs text-slate-400">{found}</div></div>
            <div className="h-10 w-px bg-white/10" />
            <div className="text-right"><div className="text-2xl font-semibold tabular-nums">{formatNumber(shortlistedCount)}</div><div className="text-xs text-slate-400">{shortlisted}</div></div>
          </div>
        </div>
      </section>

      <WorkspaceTabs section={section} onChange={setSection} />

      {error ? <div role="alert" className="flex flex-col gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800 shadow-[0_0_0_1px_rgba(225,29,72,0.12)] sm:flex-row sm:items-center"><div className="flex min-w-0 flex-1 gap-3"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /><span>{error}</span></div><Button variant="outline" onClick={() => void loadOverview()} disabled={loading} className="min-h-10 shrink-0 rounded-xl border-rose-200 bg-white text-rose-900 hover:bg-rose-100">{language === 'ru' ? 'Повторить' : t.dashboard.network.tryAgain}</Button></div> : null}
      {notice ? <div aria-live="polite" className="flex gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-[0_0_0_1px_rgba(5,150,105,0.12)]"><Check className="mt-0.5 h-4 w-4 shrink-0" /><span>{notice}</span></div> : null}

      {loading ? (
        <div className="grid min-h-64 place-items-center rounded-[28px] bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><div className="text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin motion-reduce:animate-none" />{loadingText}</div></div>
      ) : null}

      {!loading && section === 'search' ? (
        <div id="influencer-panel-search" role="tabpanel" aria-labelledby="influencer-tab-search" className="space-y-6">
          <section className="rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]">
            <h2 className="text-balance text-sm font-semibold text-slate-900">{searchCopy.known}</h2>
            <p className="mt-1 text-pretty text-xs leading-5 text-slate-500">{searchCopy.manualIntro}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]"><Input aria-label={searchCopy.name} value={manualName} onChange={(event) => setManualName(event.target.value)} placeholder={searchCopy.name} className="min-h-11 rounded-xl" /><Input aria-label={searchCopy.publicLink} value={manualUrl} onChange={(event) => setManualUrl(event.target.value)} placeholder="https://t.me/…" className="min-h-11 rounded-xl" /><Button variant="outline" onClick={() => void addManualCreator()} disabled={busy === 'manual-creator' || !manualName.trim() || !manualUrl.trim()} className="min-h-11 rounded-xl active:scale-[0.96] transition-transform">{busy === 'manual-creator' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}{searchCopy.add}</Button></div>
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3"><label className={cn('inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50', (!searchJob || busy === 'creator-import') && 'pointer-events-none opacity-50')}><input type="file" accept=".csv,.json,text/csv,application/json" className="sr-only" disabled={!searchJob || busy === 'creator-import'} onChange={(event) => { const file = event.target.files?.[0]; if (file) void importCreators(file); event.target.value = ''; }} />{busy === 'creator-import' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}{searchCopy.importFile}</label><span className="text-xs text-slate-500">{searchCopy.importHelp}</span></div>
          </section>

          <section className="rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_12px_36px_-24px_rgba(15,23,42,0.24)]">
            <div className="rounded-2xl bg-slate-50 p-5 sm:p-6">
              <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-slate-700 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><MapPin className="h-5 w-5" /></span><div><h2 className="text-balance text-xl font-semibold text-slate-950">{searchCopy.title}</h2><p className="mt-1 text-pretty text-sm leading-6 text-slate-500">{searchCopy.intro}</p></div></div>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">{searchCopy.city}<Input value={city} onChange={(event) => setCity(event.target.value)} placeholder={searchCopy.cityExample} className="mt-2 min-h-11 rounded-xl bg-white" /></label>
                <label className="text-sm font-medium text-slate-700">{searchCopy.area}<Input value={area} onChange={(event) => setArea(event.target.value)} placeholder={searchCopy.areaExample} className="mt-2 min-h-11 rounded-xl bg-white" /></label>
                <label className="text-sm font-medium text-slate-700 md:col-span-2">{searchCopy.audience}<Textarea value={audience} onChange={(event) => setAudience(event.target.value)} placeholder={searchCopy.audienceExample} className="mt-2 min-h-24 rounded-xl bg-white" /></label>
                <label className="text-sm font-medium text-slate-700 md:col-span-2">{searchCopy.service}<Input value={service} onChange={(event) => setService(event.target.value)} placeholder={searchCopy.serviceExample} className="mt-2 min-h-11 rounded-xl bg-white" /></label>
                <label className="text-sm font-medium text-slate-700">{searchCopy.channel}<select value={platform} onChange={(event) => setPlatform(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-900"><option value="">{searchCopy.anyChannel}</option><option value="instagram">Instagram</option><option value="telegram">Telegram</option><option value="threads">Threads</option><option value="youtube">YouTube</option><option value="tiktok">TikTok</option><option value="vk">VK</option></select></label>
                <label className="text-sm font-medium text-slate-700">{searchCopy.count}<Input value={resultLimit} onChange={(event) => setResultLimit(event.target.value)} type="number" min="1" max="100" inputMode="numeric" className="mt-2 min-h-11 rounded-xl bg-white tabular-nums" /></label>
                <fieldset className="md:col-span-2">
                  <legend className="text-sm font-medium text-slate-700">{searchCopy.followers}</legend>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <Input aria-label={searchCopy.min} value={audienceMin} onChange={(event) => setAudienceMin(event.target.value)} type="number" min="0" inputMode="numeric" placeholder={numbers.format(500)} className="min-h-11 rounded-xl bg-white tabular-nums" />
                    <Input aria-label={searchCopy.max} value={audienceMax} onChange={(event) => setAudienceMax(event.target.value)} type="number" min="0" inputMode="numeric" placeholder={numbers.format(10000)} className="min-h-11 rounded-xl bg-white tabular-nums" />
                  </div>
                  <p className="mt-2 text-pretty text-xs leading-5 text-slate-500">{searchCopy.verifiedFilters}</p>
                </fieldset>
              </div>
              <button type="button" aria-expanded={advancedSearchOpen} onClick={() => setAdvancedSearchOpen((current) => !current)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-white hover:text-slate-950"><ChevronRight className={cn('h-4 w-4 transition-transform', advancedSearchOpen && 'rotate-90')} />{searchCopy.advanced}</button>
              {advancedSearchOpen ? <div className="mt-3 grid gap-4 rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(15,23,42,0.06)] md:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">{searchCopy.style}<select value={contentStyle} onChange={(event) => setContentStyle(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-900"><option value="">{searchCopy.anyStyle}</option><option value="reviews">{searchCopy.reviews}</option><option value="guides_and_selections">{searchCopy.guides}</option><option value="expert">{searchCopy.expert}</option><option value="personal_lifestyle">{searchCopy.personal}</option><option value="visual_ugc">{searchCopy.visual}</option></select></label>
                <label className="text-sm font-medium text-slate-700">{searchCopy.formats}<Input value={formats} onChange={(event) => setFormats(event.target.value)} placeholder={searchCopy.formatsExample} className="mt-2 min-h-11 rounded-xl bg-white" /></label>
                <label className="text-sm font-medium text-slate-700">{searchCopy.budget} (RUB)<Input value={budget} onChange={(event) => setBudget(event.target.value)} inputMode="decimal" placeholder={searchCopy.optional} className="mt-2 min-h-11 rounded-xl bg-white tabular-nums" /></label>
                <label className="flex min-h-11 items-center gap-3 self-end rounded-xl bg-slate-50 px-3 text-sm font-medium text-slate-700"><input type="checkbox" checked={contactRequired} onChange={(event) => setContactRequired(event.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-slate-950" />{searchCopy.publicContact}</label>
              </div> : null}
              <div className="mt-6 flex flex-wrap items-center gap-3"><Button onClick={() => void runSearch()} disabled={busy === 'search' || !city.trim() || overview?.feature_state?.discovery === false} className="min-h-12 rounded-xl bg-slate-950 px-5 text-white active:scale-[0.96] transition-transform">{busy === 'search' ? <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Search className="mr-2 h-4 w-4" />}{busy === 'search' ? searchCopy.searching : overview?.feature_state?.discovery === false ? searchCopy.unavailable : searchCopy.submit}</Button><span className="text-pretty text-xs leading-5 text-slate-500">{searchCopy.source}</span></div>
            </div>
          </section>

          {results.length ? (
            <section className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-balance text-2xl font-semibold text-slate-950">{resultCopy.title}</h2><p className="mt-1 text-pretty text-sm text-slate-500">{resultCopy.order} <span className="tabular-nums">{resultCopy.count.replace('{visible}', formatNumber(visibleResults.length)).replace('{total}', formatNumber(results.length))}</span></p></div><Button onClick={() => void createCampaign()} disabled={!shortlistedCount || busy === 'campaign'} className="min-h-11 rounded-xl bg-amber-600 px-5 text-white hover:bg-amber-700 active:scale-[0.96] transition-transform">{busy === 'campaign' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}{resultCopy.campaign} · <span className="ml-1 tabular-nums">{formatNumber(shortlistedCount)}</span></Button></div>
              {Object.entries(groupedResults).map(([group, items]) => (
                <div key={group} className="space-y-3"><h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">{resultGroups[group] || group} · <span className="tabular-nums">{formatNumber(items.length)}</span></h3><div className="grid gap-3 lg:grid-cols-2">{items.map((result) => (
                  <article key={result.id} className="rounded-[24px] bg-white p-5 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_8px_24px_-20px_rgba(15,23,42,0.22)]">
                    <div className="flex items-start gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-lg font-semibold text-amber-900">{String(result.display_name || '?').slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-3"><div><h4 className="text-balance font-semibold text-slate-950">{result.display_name}</h4><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500"><span>{searchCopy.channel}: <span className="font-medium text-slate-700">{platformName(result.platform)}</span></span><span>{searchCopy.audience}: <span className="font-medium text-slate-700 tabular-nums">{audienceCount(result.public_metrics) ? formatNumber(audienceCount(result.public_metrics)) : resultCopy.audienceUnknown}</span></span>{result.home_city ? <span>{resultCopy.location}: {[result.home_city, result.home_district].filter(Boolean).join(', ')}</span> : <span>{resultCopy.locationUnknown}</span>}</div></div><span className="rounded-full bg-slate-950 px-3 py-1 text-sm font-semibold text-white tabular-nums">{result.score || 0}</span></div></div></div>
                    <div className="mt-4 flex flex-wrap gap-2">{result.primary_topic ? <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">{taxonomy[result.primary_topic] || result.primary_topic}</span> : null}{(result.content_styles || []).slice(0, 2).map((style) => <span key={style} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{resultStyles[style] || style}</span>)}<span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{audienceCount(result.public_metrics) ? `${searchCopy.audience}: ${formatNumber(audienceCount(result.public_metrics))}` : audienceBands[result.audience_size_band || 'unknown'] || resultCopy.audienceUnknown}</span></div>
                    {(geographyNames(result.content_geographies) || result.metro_stations?.length || geographyNames(result.audience_geography)) ? <div className="mt-3 grid gap-1 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">{geographyNames(result.content_geographies) ? <span><span className="font-semibold text-slate-800">{resultCopy.covers}:</span> {geographyNames(result.content_geographies)}</span> : null}{result.metro_stations?.length ? <span><span className="font-semibold text-slate-800">{resultCopy.stations}:</span> {result.metro_stations.join(', ')}</span> : null}{geographyNames(result.audience_geography) ? <span><span className="font-semibold text-slate-800">{searchCopy.audience}:</span> {geographyNames(result.audience_geography)}</span> : null}</div> : <p className="mt-3 text-xs leading-5 text-amber-700">{resultCopy.geographyUnknown}</p>}
                    <ul className="mt-4 space-y-2 text-sm leading-5 text-slate-600">{(result.reasons || []).slice(0, 4).map((reason) => <li key={reason} className="flex gap-2 text-pretty"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /><span>{localizeInfluencerReason(reason, language, numbers)}</span></li>)}</ul>
                    {result.taxonomy_evidence?.[0]?.observed || result.evidence?.[0]?.summary ? <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500"><span className="font-semibold text-slate-700">{resultCopy.evidence}:</span> {result.taxonomy_evidence?.[0]?.observed || result.evidence?.[0]?.summary}</div> : null}
                    {result.channel_verification_status ? <div className={cn('mt-3 text-xs leading-5', result.channel_verification_status === 'verified' ? 'text-emerald-700' : ['mismatch', 'inaccessible', 'excluded'].includes(result.channel_verification_status) ? 'text-rose-700' : 'text-amber-700')}>{resultCopy.source}: {verificationLabels[result.channel_verification_status] || resultCopy.pending}{result.channel_verification_note ? ` · ${localizeInfluencerReason(result.channel_verification_note, language, numbers)}` : ''}</div> : null}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">{result.canonical_url ? <a href={result.canonical_url} target="_blank" rel="noreferrer" aria-label={`${resultCopy.open}: ${result.display_name}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900">{resultCopy.open}<ExternalLink className="h-4 w-4" /></a> : <span className="text-xs text-slate-400">{resultCopy.missingLink}</span>}<div className="flex flex-wrap gap-2"><Button variant="outline" aria-label={`${resultCopy.reject}: ${result.display_name}`} onClick={() => void updateShortlist(result, 'rejected')} disabled={busy === `result:${result.id}`} className="min-h-10 rounded-xl active:scale-[0.96] transition-transform">{resultCopy.reject}</Button><Button aria-label={`${result.shortlist_status === 'shortlisted' ? resultCopy.unselect : resultCopy.select}: ${result.display_name}`} onClick={() => void updateShortlist(result, result.shortlist_status === 'shortlisted' ? 'suggested' : 'shortlisted')} disabled={busy === `result:${result.id}`} className={cn('min-h-10 rounded-xl active:scale-[0.96] transition-transform', result.shortlist_status === 'shortlisted' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-950 text-white')}>{result.shortlist_status === 'shortlisted' ? <Check className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}{resultCopy.shortlist}</Button></div></div>
                  </article>
                ))}</div></div>
              ))}
              {visibleResults.length < results.length ? <div className="flex justify-center"><Button variant="outline" onClick={() => setVisibleResultLimit((current) => current + resultsPageSize)} className="min-h-11 rounded-xl bg-white px-5">{resultCopy.more} <span className="tabular-nums">{Math.min(resultsPageSize, results.length - visibleResults.length)}</span></Button></div> : null}
            </section>
          ) : ['created', 'searching', 'enriching', 'checking'].includes(searchJob?.status || '') ? <EmptyState icon={Loader2} title={pendingTitle} description={pendingHelp} /> : <EmptyState icon={Search} title={searchJob?.status === 'failed' ? searchFailed : searchJob ? noMatches : initialTitle} description={searchJob?.status === 'failed' ? '' : searchJob ? noMatchesHelp : initialHelp} />}
        </div>
      ) : null}

      {!loading && section === 'campaigns' ? (
        <div id="influencer-panel-campaigns" role="tabpanel" aria-labelledby="influencer-tab-campaigns" className="space-y-4">{(overview?.campaigns || []).length ? (overview?.campaigns || []).map((campaign) => (
          <section key={campaign.id} className="rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_10px_30px_-24px_rgba(15,23,42,0.24)]">
            <div className="rounded-2xl bg-slate-50 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div><span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{campaignStatuses[campaign.status] || campaign.status}</span><h2 className="mt-2 text-balance text-xl font-semibold text-slate-950">{campaign.title}</h2><p className="mt-2 text-pretty text-sm text-slate-600">{campaign.goal}</p>{campaign.sender_mode === 'localos_for_partner' ? <p className="mt-2 text-xs leading-5 text-slate-500">{campaignCopy.firstContact}</p> : null}</div>
                <div className="flex gap-5 text-right"><div><div className="text-2xl font-semibold tabular-nums">{campaign.candidates_count || campaign.candidates?.length || 0}</div><div className="text-xs text-slate-500">{campaignCopy.creators}</div></div><div><div className="text-2xl font-semibold tabular-nums">{campaign.engaged_count || 0}</div><div className="text-xs text-slate-500">{campaignCopy.replied}</div></div></div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500"><span>{campaignCopy.version}: <span className="tabular-nums">{campaign.terms_version || 1}</span></span><Button variant="outline" onClick={() => startCampaignEdit(campaign)} className="min-h-9 rounded-xl bg-white">{campaignCopy.edit}</Button></div>
              {editingCampaignId === campaign.id ? <div className="mt-4 rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><div className="mb-4 flex flex-col gap-2 rounded-xl bg-amber-50 p-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-5 text-amber-950">{campaignCopy.suggestedHelp}</p><Button variant="outline" onClick={() => { if (!campaignPeriod.trim()) setCampaignPeriod(campaignCopy.suggestedPeriod); if (!campaignUsageRights.trim()) setCampaignUsageRights(campaignCopy.suggestedRights); }} className="min-h-10 shrink-0 rounded-xl bg-white">{campaignCopy.suggested}</Button></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">{campaignCopy.offer}<Input value={campaignOffer} onChange={(event) => setCampaignOffer(event.target.value)} placeholder={campaignCopy.offerExample} className="mt-2 min-h-11 rounded-xl" /></label><div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2"><label className="text-sm font-medium text-slate-700">{campaignCopy.budget}<Input value={campaignBudget} onChange={(event) => setCampaignBudget(event.target.value)} inputMode="decimal" placeholder={formatNumber(15000)} className="mt-2 min-h-11 rounded-xl" /></label><label className="text-sm font-medium text-slate-700">{campaignCopy.currency}<select aria-label={campaignCopy.budgetCurrency} value={campaignCurrency} onChange={(event) => setCampaignCurrency(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-900"><option value="RUB">RUB</option><option value="EUR">EUR</option></select></label></div><label className="text-sm font-medium text-slate-700">{campaignCopy.period}<Input value={campaignPeriod} onChange={(event) => setCampaignPeriod(event.target.value)} placeholder={campaignCopy.periodExample} className="mt-2 min-h-11 rounded-xl" /></label><label className="text-sm font-medium text-slate-700">{campaignCopy.rights}<Input value={campaignUsageRights} onChange={(event) => setCampaignUsageRights(event.target.value)} placeholder={campaignCopy.rightsExample} className="mt-2 min-h-11 rounded-xl" /></label></div><p className="mt-3 text-xs leading-5 text-slate-500">{campaignCopy.saveHelp}</p><div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => void saveCampaignTerms(campaign)} disabled={busy === `campaign-edit:${campaign.id}`} className="min-h-10 rounded-xl bg-slate-950 text-white">{busy === `campaign-edit:${campaign.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}{campaignCopy.save}</Button><Button variant="ghost" onClick={() => setEditingCampaignId('')} className="min-h-10 rounded-xl">{campaignCopy.cancel}</Button></div></div> : null}
              {campaign.status === 'draft' || campaign.status === 'needs_review' ? <div className="mt-5 rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><p className="text-pretty text-sm leading-6 text-slate-600">{campaignCopy.approveHelp}</p><Button onClick={() => void approveCampaign(campaign)} disabled={busy === `approve:${campaign.id}`} className="mt-4 min-h-11 rounded-xl bg-slate-950 text-white active:scale-[0.96] transition-transform">{busy === `approve:${campaign.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}{campaignCopy.approve}</Button></div> : null}
            </div>
            {(campaign.candidates || []).length ? <div className="divide-y divide-slate-100 px-3">{(campaign.candidates || []).map((candidate) => {
              const previewKey = `${campaign.id}:${candidate.id}`;
              const preview = outreachPreviews[previewKey];
              const contactLabel = contactStatuses[preview?.contact?.status || ''] || inviteCopy.unknown;
              const missingTerms = preview?.terms_review?.checks
                ? Object.entries(preview.terms_review.checks).filter(([, complete]) => !complete).map(([key]) => reviewedTerms[key] || key)
                : (preview?.terms_review?.missing || []).map(label => reviewedTerms[label] || label);
              return <div key={candidate.id} className="py-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="font-medium text-slate-950">{candidate.display_name}</div><div className="mt-1 text-xs text-slate-500">{[candidate.platform && platformName(candidate.platform), statusLabel[candidate.collaboration_status || candidate.status || ''] || candidate.collaboration_status || candidate.status].filter(Boolean).join(' · ')}</div></div><div className="flex flex-wrap items-center gap-2">{candidate.canonical_url ? <a href={candidate.canonical_url} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label={`${inviteCopy.open}: ${candidate.display_name}`}><ExternalLink className="h-4 w-4" /></a> : null}<Button variant="outline" aria-expanded={Boolean(preview)} aria-label={`${inviteCopy.draft}: ${candidate.display_name}`} onClick={() => void loadOutreachPreview(campaign, candidate)} disabled={busy === `preview:${candidate.id}`} className="min-h-10 rounded-xl bg-white">{busy === `preview:${candidate.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}{preview ? inviteCopy.hide : inviteCopy.draft}</Button>{candidate.collaboration_id ? <Button aria-label={`${inviteCopy.collaboration}: ${candidate.display_name}`} onClick={() => setSection('collaborations')} className="min-h-10 rounded-xl bg-emerald-700 text-white">{inviteCopy.collaboration}</Button> : candidate.workstream_id ? <Button aria-label={`${inviteCopy.reply}: ${candidate.display_name}`} onClick={() => void createCollaboration(campaign, candidate)} disabled={busy === `collaboration:${candidate.id}`} className="min-h-10 rounded-xl bg-amber-600 text-white hover:bg-amber-700">{busy === `collaboration:${candidate.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Users className="mr-2 h-4 w-4" />}{inviteCopy.reply}</Button> : <Button aria-label={`${inviteCopy.prepare}: ${candidate.display_name}`} onClick={() => void prepareOutreach(campaign, candidate)} disabled={campaign.status !== 'approved' || busy === `outreach:${candidate.id}` || overview?.feature_state?.outreach === false} className="min-h-10 rounded-xl bg-slate-950 text-white active:scale-[0.96] transition-transform">{busy === `outreach:${candidate.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}{overview?.feature_state?.outreach === false ? inviteCopy.unavailable : inviteCopy.prepare}</Button>}</div></div>{preview ? <div className="mt-4 rounded-2xl bg-slate-50 p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="text-sm font-semibold text-slate-950">{inviteCopy.pending}</div><div className={cn('mt-1 text-xs', preview.contact?.status === 'confirmed' ? 'text-emerald-700' : 'text-amber-700')}>{contactLabel}</div></div><Button variant="outline" onClick={() => void navigator.clipboard.writeText(preview.message)} className="min-h-10 shrink-0 rounded-xl bg-white"><Copy className="mr-2 h-4 w-4" />{inviteCopy.copy}</Button></div><p className="mt-4 whitespace-pre-line text-pretty text-sm leading-6 text-slate-700">{preview.message}</p>{preview.personalization?.summary ? <div className="mt-4 rounded-xl bg-white px-3 py-2 text-xs leading-5 text-slate-500"><span className="font-semibold text-slate-700">{inviteCopy.reason}:</span> {preview.personalization.summary}{preview.personalization.source_url ? <a href={preview.personalization.source_url} target="_blank" rel="noreferrer" className="ml-2 underline underline-offset-4">{inviteCopy.source}</a> : null}</div> : null}{preview.contact?.value && preview.contact.status !== 'confirmed' ? <div className="mt-4 rounded-xl bg-white p-3"><label className="flex items-start gap-3 text-xs leading-5 text-slate-600"><input type="checkbox" checked={Boolean(contactConfirmationChecks[previewKey])} onChange={(event) => setContactConfirmationChecks((current) => ({ ...current, [previewKey]: event.target.checked }))} className="mt-1 h-4 w-4 rounded border-slate-300" /><span>{inviteCopy.confirmation.replace('{contact}', () => preview.contact?.value || '')}</span></label><Button variant="outline" onClick={() => void confirmContact(campaign, candidate, preview)} disabled={!contactConfirmationChecks[previewKey] || busy === `contact-confirm:${candidate.id}`} className="mt-3 min-h-10 rounded-xl bg-white">{busy === `contact-confirm:${candidate.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}{inviteCopy.verify}</Button></div> : null}{missingTerms.length ? <div className="mt-3 text-xs leading-5 text-amber-800">{inviteCopy.missing}: {missingTerms.join(', ')}.</div> : <div className="mt-3 text-xs leading-5 text-emerald-700">{inviteCopy.complete}</div>}</div> : null}</div>;
            })}</div> : null}
          </section>
        )) : <EmptyState icon={Send} title={campaignCopy.empty} description={campaignCopy.emptyHelp} action={<Button onClick={() => setSection('search')} className="min-h-11 rounded-xl bg-slate-950 text-white"><ChevronRight className="mr-2 h-4 w-4" />{campaignCopy.search}</Button>} />}</div>
      ) : null}

      {!loading && section === 'collaborations' ? (
        <div id="influencer-panel-collaborations" role="tabpanel" aria-labelledby="influencer-tab-collaborations" className="space-y-4">{requestedCollaborationId && !loading && (!businessMatchesLink || !(overview?.collaborations || []).some((collaboration) => collaboration.id === requestedCollaborationId)) ? <p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-950">{collaborationCopy.unavailable}</p> : null}{(overview?.collaborations || []).length ? (overview?.collaborations || []).map((collaboration) => {
          const draft = deliverableDrafts[collaboration.id] || emptyDeliverableDraft();
          const nextStatus = nextCollaborationStatus[collaboration.status];
          return <section key={collaboration.id} id={`collaboration-${collaboration.id}`} tabIndex={-1} aria-label={`${collaborationCopy.title}: ${collaboration.display_name}`} className={cn('rounded-[24px] bg-white p-5 shadow-[0_0_0_1px_rgba(15,23,42,0.06)] focus-visible:outline focus-visible:outline-2', requestedCollaborationId === collaboration.id && businessMatchesLink && 'ring-2 ring-slate-900')}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div><div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{statusLabel[collaboration.status] || collaboration.status}</div><h2 className="mt-2 text-balance text-lg font-semibold text-slate-950">{collaboration.display_name}</h2></div>
              <div className="flex flex-wrap items-center gap-2"><div className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-600 tabular-nums">{collaborationCopy.materials}: {formatNumber(collaboration.deliverables?.length)}</div><Button variant="outline" onClick={() => void createCreatorRoom(collaboration)} disabled={busy === `room:${collaboration.id}`} className="h-auto max-w-full whitespace-normal min-h-10 rounded-xl">{busy === `room:${collaboration.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}{collaboration.public_room_ready ? collaborationCopy.refreshLink : collaborationCopy.createLink}</Button>{nextStatus ? <Button onClick={() => void updateCollaborationStatus(collaboration, nextStatus.status)} disabled={busy === `collaboration-status:${collaboration.id}`} className="h-auto max-w-full whitespace-normal min-h-10 rounded-xl bg-slate-950 text-white">{busy === `collaboration-status:${collaboration.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ChevronRight className="mr-2 h-4 w-4" />}{nextStatus.label}</Button> : null}</div>
            </div>
            {roomLinks[collaboration.id] ? <div className="mt-4 flex flex-col gap-2 rounded-2xl bg-amber-50 p-4 sm:flex-row sm:items-center"><Input readOnly aria-label={collaborationCopy.createLink} value={roomLinks[collaboration.id]} className="min-h-10 rounded-xl bg-white text-xs" /><Button variant="outline" onClick={() => void navigator.clipboard.writeText(roomLinks[collaboration.id])} className="min-h-10 shrink-0 rounded-xl bg-white"><Copy className="mr-2 h-4 w-4" />{collaborationCopy.copy}</Button></div> : null}
            {collaboration.deliverables?.length ? <div className="mt-4 divide-y divide-slate-100">{collaboration.deliverables.map((deliverable) => {
              const metricDraft = metricDrafts[deliverable.id] || { reach: '', clicks: '', inquiries: '', bookings: '', placementCost: '' };
              const updateMetric = (field: keyof MetricDraft, value: string) => setMetricDrafts((current) => ({ ...current, [deliverable.id]: { ...metricDraft, [field]: value } }));
              return <div key={deliverable.id} className="py-4 text-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><span>{platformName(deliverable.platform)} · {publicationFormats.get(deliverable.deliverable_type.toLowerCase()) || deliverable.deliverable_type}</span>{deliverable.publication_url ? <a href={deliverable.publication_url} target="_blank" rel="noreferrer" className="ml-3 text-slate-500 underline underline-offset-4">{deliverableCopy.open}</a> : null}<div className="mt-1 text-xs text-slate-500">{verificationLabels[deliverable.verification_status] || resultCopy.pending}</div></div>{deliverable.publication_url && deliverable.verification_status !== 'verified' ? <Button variant="outline" onClick={() => void verifyDeliverable(deliverable)} disabled={busy === `verify:${deliverable.id}`} className="min-h-10 rounded-xl">{busy === `verify:${deliverable.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}{deliverableCopy.verify}</Button> : null}</div>
                {deliverable.tracking?.tracked_url || deliverable.tracking?.promo_code || deliverable.tracking?.cta ? <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-xs leading-5 text-amber-950"><div className="font-semibold">{deliverableCopy.plan}</div>{deliverable.tracking.tracked_url ? <div className="mt-2 break-all">UTM: <a href={deliverable.tracking.tracked_url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{deliverable.tracking.tracked_url}</a></div> : null}{deliverable.tracking.promo_code ? <div className="mt-1">{deliverableCopy.promo}: <span className="font-semibold tabular-nums">{deliverable.tracking.promo_code}</span></div> : null}{deliverable.tracking.cta ? <div className="mt-1">{deliverableCopy.cta}: {deliverable.tracking.cta}</div> : null}</div> : null}
                {deliverable.verification_status === 'verified' && overview?.feature_state?.metrics !== false ? <div className="mt-4 rounded-2xl bg-slate-50 p-4"><div className="font-semibold text-slate-900">{deliverableCopy.stats}</div><p className="mt-1 text-xs leading-5 text-slate-500">{deliverableCopy.statsHelp}</p><div className="mt-3 grid gap-2 sm:grid-cols-5"><Input aria-label={deliverableCopy.reach} value={metricDraft.reach} onChange={(event) => updateMetric('reach', event.target.value)} inputMode="numeric" placeholder={deliverableCopy.reach} className="min-h-10 rounded-xl bg-white" /><Input aria-label={deliverableCopy.clicks} value={metricDraft.clicks} onChange={(event) => updateMetric('clicks', event.target.value)} inputMode="numeric" placeholder={deliverableCopy.clicks} className="min-h-10 rounded-xl bg-white" /><Input aria-label={deliverableCopy.inquiries} value={metricDraft.inquiries} onChange={(event) => updateMetric('inquiries', event.target.value)} inputMode="numeric" placeholder={deliverableCopy.inquiries} className="min-h-10 rounded-xl bg-white" /><Input aria-label={deliverableCopy.bookings} value={metricDraft.bookings} onChange={(event) => updateMetric('bookings', event.target.value)} inputMode="numeric" placeholder={deliverableCopy.bookings} className="min-h-10 rounded-xl bg-white" /><Input aria-label={deliverableCopy.cost} value={metricDraft.placementCost} onChange={(event) => updateMetric('placementCost', event.target.value)} inputMode="decimal" placeholder={`${deliverableCopy.cost} (RUB)`} className="min-h-10 rounded-xl bg-white" /></div><div className="mt-3 flex flex-wrap gap-2">{(deliverable.measurement_checkpoints || []).map((checkpoint) => <Button key={checkpoint.checkpoint} variant="outline" onClick={() => void addMetrics(deliverable, checkpoint.checkpoint)} disabled={checkpoint.status === 'completed' || busy === `metrics:${deliverable.id}`} className={cn('min-h-10 rounded-xl bg-white', checkpoint.status === 'completed' && 'border-emerald-200 text-emerald-800')}>{checkpoint.status === 'completed' ? <Check className="mr-2 h-4 w-4" /> : <BarChart3 className="mr-2 h-4 w-4" />}{checkpointLabel[checkpoint.checkpoint]}{checkpoint.status === 'completed' ? ` · ${deliverableCopy.saved}` : ''}</Button>)}<Button variant="ghost" onClick={() => void addMetrics(deliverable)} disabled={busy === `metrics:${deliverable.id}`} className="min-h-10 rounded-xl">{deliverableCopy.offSchedule}</Button></div></div> : null}
              </div>;
            })}</div> : <p className="mt-4 text-pretty text-sm text-slate-500">{deliverableCopy.empty}</p>}
            <div className="mt-5 rounded-2xl bg-slate-50 p-4"><div className="text-sm font-semibold text-slate-900">{deliverableCopy.add}</div><div className="mt-3 grid gap-3 sm:grid-cols-3"><Input aria-label={deliverableCopy.platform} value={draft.platform} onChange={(event) => setDeliverableDrafts((current) => ({ ...current, [collaboration.id]: { ...draft, platform: event.target.value } }))} placeholder="telegram" className="min-h-11 rounded-xl bg-white" /><Input aria-label={deliverableCopy.format} value={draft.deliverableType} onChange={(event) => setDeliverableDrafts((current) => ({ ...current, [collaboration.id]: { ...draft, deliverableType: event.target.value } }))} placeholder={deliverableCopy.formatExample} className="min-h-11 rounded-xl bg-white" /><Input aria-label={deliverableCopy.publication} value={draft.publicationUrl} onChange={(event) => setDeliverableDrafts((current) => ({ ...current, [collaboration.id]: { ...draft, publicationUrl: event.target.value } }))} placeholder={deliverableCopy.publicationHelp} className="min-h-11 rounded-xl bg-white" /></div><div className="mt-4 border-t border-slate-200 pt-4"><div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{deliverableCopy.measure}</div><div className="mt-3 grid gap-3 sm:grid-cols-3"><Input aria-label={deliverableCopy.destination} value={draft.destinationUrl} onChange={(event) => setDeliverableDrafts((current) => ({ ...current, [collaboration.id]: { ...draft, destinationUrl: event.target.value } }))} placeholder={deliverableCopy.destination} className="min-h-11 rounded-xl bg-white" /><Input aria-label={deliverableCopy.promo} value={draft.promoCode} onChange={(event) => setDeliverableDrafts((current) => ({ ...current, [collaboration.id]: { ...draft, promoCode: event.target.value } }))} placeholder={deliverableCopy.promoHelp} className="min-h-11 rounded-xl bg-white" /><Input aria-label={deliverableCopy.cta} value={draft.cta} onChange={(event) => setDeliverableDrafts((current) => ({ ...current, [collaboration.id]: { ...draft, cta: event.target.value } }))} placeholder={deliverableCopy.ctaExample} className="min-h-11 rounded-xl bg-white" /></div><p className="mt-2 text-xs leading-5 text-slate-500">{deliverableCopy.schedule}</p></div><Button onClick={() => void addDeliverable(collaboration)} disabled={busy === `deliverable:${collaboration.id}` || !draft.platform.trim() || !draft.deliverableType.trim()} className="mt-3 h-auto min-h-10 max-w-full whitespace-normal rounded-xl bg-slate-950 py-2 text-white">{busy === `deliverable:${collaboration.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}{deliverableCopy.save}</Button></div>
          </section>;
        }) : <EmptyState icon={Users} title={collaborationCopy.empty} description={collaborationCopy.emptyHelp} />}</div>
      ) : null}

      {!loading && section === 'results' ? (
        <div id="influencer-panel-results" role="tabpanel" aria-labelledby="influencer-tab-results" className="space-y-5"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[
          [metricCollaborations, overview?.metrics?.collaborations || 0],
          [metricVerified, overview?.metrics?.verified_deliverables || 0],
          [metricReach, overview?.metrics?.reach || 0],
          [metricInquiries, overview?.metrics?.inquiries || 0],
          [metricPending, overview?.metrics?.measurement_checkpoints?.pending || 0],
        ].map(([label, value]) => <div key={String(label)} className="rounded-2xl bg-white p-5 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_8px_24px_-20px_rgba(15,23,42,0.22)]"><div className="text-sm text-slate-500">{label}</div><div className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">{formatNumber(value)}</div></div>)}</div><section className="rounded-[28px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><h2 className="text-balance text-xl font-semibold text-slate-950">{metricPerformance}</h2><div className="mt-5 grid gap-4 sm:grid-cols-3"><div><div className="text-sm text-slate-500">CPM</div><div className="mt-1 text-xl font-semibold tabular-nums">{overview?.metrics?.calculated?.cpm == null ? '—' : `${formatNumber(overview.metrics.calculated.cpm)} ₽`}</div></div><div><div className="text-sm text-slate-500">{metricCost}</div><div className="mt-1 text-xl font-semibold tabular-nums">{overview?.metrics?.calculated?.cost_per_inquiry == null ? '—' : `${formatNumber(overview.metrics.calculated.cost_per_inquiry)} ₽`}</div></div><div><div className="text-sm text-slate-500">{metricRevenue}</div><div className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(overview?.metrics?.confirmed_revenue || 0)} ₽</div></div></div><p className="mt-6 text-pretty text-xs leading-5 text-slate-500">{metricHelp}</p>{overview?.metrics?.calculated?.cpm == null && overview?.metrics?.calculated?.cost_per_inquiry == null ? (
          <p className="mt-2 text-pretty text-xs leading-5 text-slate-500">{metricUnavailable}</p>
        ) : null}</section></div>
      ) : null}
    </div>
  );
};
