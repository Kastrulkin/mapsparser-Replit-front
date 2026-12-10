import { miniAppChatActionCopy } from '@/i18n/miniAppChatActionCopy';
import { miniAppWorkspaceErrors } from '@/i18n/miniAppWorkspaceErrors';
import { miniAppDiagnosticsCopy } from '@/i18n/miniAppDiagnosticsCopy';
import { miniAppScopePickerCopy } from '@/i18n/miniAppScopePickerCopy';
import { miniAppServiceActionsCopy } from '@/i18n/miniAppServiceActionsCopy';
import { cardCompressionCopy } from '@/i18n/cardCompressionCopy';
import { miniReviewPreviewCopy } from '@/i18n/miniReviewPreviewCopy';
import { cardServiceDetailCopy } from '@/i18n/cardServiceDetailCopy';
import { miniAppServicesCopy } from '@/i18n/miniAppServicesCopy';
import { miniAppFinanceChatCopy } from '@/i18n/miniAppFinanceChatCopy';
import { miniAppChatContextCopy } from '@/i18n/miniAppChatContextCopy';
import { miniAppChatCopy, miniAppChatPromptCopy } from '@/i18n/miniAppChatCopy';
import { miniAppPaywallCopy, miniAppScreenIntroCopy } from '@/i18n/miniAppPaywallCopy';
import { miniAppReviewsCopy, miniReviewCardCopy, miniReviewErrorCopy } from '@/i18n/miniAppReviewsCopy';
import { todaySystemTaskCopy } from '@/i18n/todayTaskCopy';
import { describeTodayLocation } from '@/i18n/todayLocationAttention';
import { miniAppTasksCopy } from '@/i18n/miniAppTasksCopy';
import { miniAppModuleCopy } from '@/i18n/miniAppModuleCopy';
import { communityFeedMobileCopy } from '@/i18n/communityFeedMobileCopy';
import { miniAppSettingsLabels } from '@/i18n/miniAppSettingsLabels';
import { miniAppNotificationCopy } from '@/i18n/miniAppNotificationCopy';
import { urlWithLanguage } from '@/i18n/languagePreference';
import { miniAppMenuCopy, miniAppShellCopy } from '@/i18n/miniAppShellCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { miniAppEntryCopy } from '@/i18n/miniAppEntryCopy';
import { TodayChatEntry } from '@/components/telegram/TodayChatEntry';
import { useClientHandoffLaunch } from '@/features/telegram/useClientHandoffLaunch';
import { ClientHandoffInbox } from '@/pages/dashboard/agents/ClientHandoffInbox';
import { SavedPostDraft } from '@/features/telegram/SavedPostDraft';
import { Button } from '@/components/ui/button';
import MaxChannelConnection from "@/components/MaxChannelConnection";
import MaxNotificationDelivery from "@/components/telegram/MaxNotificationDelivery";
import { miniAppPlatform, miniAppPath, miniAppChannel, miniAppLabel, miniWebApp, miniAppLaunchParams, miniAppStartParam } from "@/lib/miniAppPlatform";
import MaxAccountLink from "@/components/MaxAccountLink";
import { workCoherenceCopy } from '@/i18n/workCoherenceCopy';
import { workDestinations, workNavigationCopy } from '@/lib/workNavigation';
import { LanguageContext, useLanguage, type Language } from '@/i18n/LanguageContext.logic';
import MiniAppLogo from '@/components/telegram/MiniAppLogo';
import { JourneyActionCard } from '@/components/journey/JourneyActionCard';
import { OperatorSpeech, OperatorVoiceInput, VoiceSubmission } from '@/components/operator/OperatorVoice';
import { waitForOperatorResult } from '@/components/operator/OperatorVoice.logic';
import ActionPreviewSheet, { type MobileActionPreview } from '@/components/telegram/ActionPreviewSheet';
import JobProgressSheet from '@/components/telegram/JobProgressSheet';
import MobileShell from '@/components/telegram/MobileShell';
import type { ProgressPayload } from '@/components/telegram/ProgressMobileModule';
import { ScopeProvider } from '@/components/telegram/ScopeProvider';
import { useMobileScope, type MobileScope } from '@/components/telegram/ScopeProvider.logic';
import type { TodayPayload } from '@/components/telegram/TodayMobileV2';
import { useMobileJobPolling } from '@/components/telegram/useMobileJobPolling';
import { CardsModule } from '@/features/telegram/CardsModule';
import { ContentModule } from '@/features/telegram/ContentModule';
import { AnalyticsModule, FinanceModule } from '@/features/telegram/FinanceModule';
import { dateLabel, isPreview, providerName } from '@/features/telegram/format';
import { spring } from '@/features/telegram/motion';
import { previewBootstrap, previewModules, previewProgress, previewReviews, previewToday } from '@/features/telegram/preview';
import { Empty, FilterSelect, InlineError, MetricMini, ReviewSkeleton, Screen, ScreenBackButton, Segments, StatusPill } from '@/features/telegram/shared';
import type { AttentionItem, Bootstrap, BusinessCatalogItem, Catalog, ModuleData, ModuleItem, ModuleScreenProps, NavigationItem, NetworkCatalogItem, NetworkLocationsResult, NotificationPreferences, OperatorActionDecision, OperatorMessage, Review, ReviewResult, ReviewsProps, Summary, Tab, TelegramWebApp, Workspace } from '@/features/telegram/types';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { clearLeadJourneyToken, saveLeadJourneyToken, type JourneyAction, type LeadJourneyKey } from '@/lib/leadJourney';
import { cancelMobileJob, confirmMobileAction, mobileAuthHeaders, mobileJsonHeaders, mobileScopeQuery, readMobileJson, MobileResponseError, retryMobileJob, type MobileJob } from '@/lib/mobileDataClient';
import { resolveMobileRoute } from '@/lib/mobileDeepLinkRouter';
import { resolveMobileAttentionScreen } from '@/lib/mobileTaskRouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
	ArrowLeft,
	Building2,
	Check,
	ChevronRight, CircleEllipsis,
	ClipboardCheck, Copy, CreditCard,
	LayoutGrid, Loader2, MapPinned,
	MessageCircle, Network, PackageCheck, Pencil, Radio,
	Search, Send,
	ShieldCheck,
	Sparkles, Star,
	TrendingUp,
	WandSparkles, X
} from 'lucide-react';
import { Fragment, FormEvent, Suspense, lazy, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

const BusinessInputSettings = lazy(() => import('@/components/operator/BusinessInputSettings').then((module) => ({ default: module.BusinessInputSettings })));
const ContentRules = lazy(() => import('@/components/operator/ContentRules').then((module) => ({ default: module.ContentRules })));
const BusinessKnowledge = lazy(() => import('@/components/business-knowledge/BusinessKnowledge').then(module => ({default:module.BusinessKnowledge})));
const WorkJournal = lazy(() => import('@/components/WorkJournal').then((module) => ({ default: module.WorkJournal })));
const OperatorWorkdayInput = lazy(() => import('@/components/operator/OperatorWorkdayInput').then((module) => ({ default: module.OperatorWorkdayInput })));
const PartnershipsMobileModule = lazy(() => import('@/components/telegram/PartnershipsMobileModule').then((module) => ({ default: module.PartnershipsMobileModule })));
const CompaniesMobileModule = lazy(() => import('@/components/telegram/CompaniesMobileModule').then((module) => ({ default: module.CompaniesMobileModule })));
const CommunitySourcesMobileModule = lazy(() => import('@/components/telegram/CommunitySourcesMobileModule').then((module) => ({ default: module.CommunitySourcesMobileModule })));
const CommunityFeedMobile = lazy(() => import('@/components/telegram/CommunityFeedMobile'));
const AgentsMobileModule = lazy(() => import('@/components/telegram/AgentsMobileModule'));
const DiagnosticsMobileModule = lazy(() => import('@/components/telegram/DiagnosticsMobileModule'));
const InfluencersMobileModule = lazy(() => import('@/components/telegram/InfluencersMobileModule'));
const ProgressMobileModule = lazy(() => import('@/components/telegram/ProgressMobileModule').then((module) => ({ default: module.ProgressMobileModule })));
const TodayMobileV2 = lazy(() => import('@/components/telegram/TodayMobileV2').then((module) => ({ default: module.TodayMobileV2 })));
const GrowthNavigation = lazy(() => import('@/components/telegram/GrowthNavigation'));
const LeadJourneyOnboarding = lazy(() => import('@/components/telegram/LeadJourneyOnboarding'));

declare global {
  interface Window { Telegram?: { WebApp?: TelegramWebApp } }
}


const webApp = miniWebApp;

const readJson = readMobileJson;
const scopeQuery = mobileScopeQuery;
const authHeaders = mobileJsonHeaders;
const authOnlyHeaders = mobileAuthHeaders;
const isTab = (value: string | null): value is Tab => Boolean(value && ['today', 'tasks', 'feed', 'reviews', 'progress', 'operator', 'more', 'menu'].includes(value));

export const TelegramControlWorkspace = () => {
  const { language } = useLanguage();
  const [chooseChatLocation, chatResultInTasks, chatDecisionError] = miniAppChatActionCopy[language];
  const [, chatDone, chatRejected] = miniAppChatCopy[language];
  const [
    editingNotice, todayError, locationsError, switchError, historyError, progressError,
    sectionError, serviceError, draftError, contentError, retryError, stopError, sendError,
  ] = miniAppWorkspaceErrors[language];
  const [partnerTitle, postTitle, backToPartner, backToPost, finishDiscussion] = miniAppChatContextCopy[language];
  const [feedTitle, feedDescription, reviewsDescription] = miniAppScreenIntroCopy[language];
  const preview = isPreview();
  const [linkRequired, setLinkRequired] = useState(false);
  const initData = webApp()?.initData || '';
  const launchParams = miniAppLaunchParams();
  const rawJourneyParam = launchParams.get('journey_token') || launchParams.get('tgWebAppStartParam') || webApp()?.initDataUnsafe?.start_param || '';
  const startParam = miniAppStartParam();
  const activation = startParam.startsWith('cabinet_')
    ? startParam : new URLSearchParams(window.location.hash.slice(1)).get('CabinetActivation') || '';
  const activated = useRef('');
  const [activationConsent, setActivationConsent] = useState(false);
  const journeyToken = rawJourneyParam.startsWith('connect_') || rawJourneyParam.startsWith('cabinet_') || activation ? '' : rawJourneyParam.startsWith('journey_') ? rawJourneyParam.slice(8) : /^[A-Za-z0-9_-]{32,}$/.test(rawJourneyParam) ? rawJourneyParam : '';
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(preview ? previewBootstrap : null);
  const [workspace, setWorkspace] = useState<Workspace | null>(preview ? { items: previewBootstrap.summary?.attention_items, summary: previewBootstrap.summary } : null);
  const [todayData, setTodayData] = useState<TodayPayload | null>(preview ? previewToday : null);
  const [todayLoading, setTodayLoading] = useState(!preview);
  const [todaySlowLoading, setTodaySlowLoading] = useState(false);
  const [progressData, setProgressData] = useState<ProgressPayload | null>(preview ? previewProgress : null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [tab, setTab] = useState<Tab>('today');
  const [module, setModule] = useState('');
  const moduleReturnTab = useRef<Tab>('today');
  const tabReturn = useRef<Partial<Record<Tab, Tab>>>({});
  const [contentEditing, setContentEditing] = useState(false);
  const closeModule = useCallback(() => { if (contentEditing) { setError(editingNotice); return; } setModule(''); setTab(moduleReturnTab.current); }, [contentEditing, editingNotice]);
  const [loading, setLoading] = useState(!preview);
  const [slowLoading, setSlowLoading] = useState(false);
  const [error, setError] = useState('');
  const onContentEditingChange = useCallback((editing: boolean) => { setContentEditing(editing); if (!editing) setError(current => Object.values(miniAppWorkspaceErrors).some(([notice]) => notice === current) ? '' : current); }, []);
  const [picker, setPicker] = useState(false);
  const [pickerNetwork, setPickerNetwork] = useState<NetworkCatalogItem | null>(null);
  const [networkLocations, setNetworkLocations] = useState<NetworkLocationsResult>({});
  const [networkLocationsLoading, setNetworkLocationsLoading] = useState(false);
  const [networkSearch, setNetworkSearch] = useState('');
  const [search, setSearch] = useState('');
  const [taskFilter, setTaskFilter] = useState('attention');
  const [reviewStatus, setReviewStatus] = useState('unanswered');
  const [reviewSource, setReviewSource] = useState('');
  const [reviewRating, setReviewRating] = useState('');
  const [reviewLocation, setReviewLocation] = useState('');
  const [deepLinkReviewId, setDeepLinkReviewId] = useState('');
  const [deepLinkItemId, setDeepLinkItemId] = useState('');
  const [journalInitialView, setJournalInitialView] = useState<'journal' | 'day_brief'>('journal');
  const [selectedReviews, setSelectedReviews] = useState<string[]>([]);
  const [actionPreview, setActionPreview] = useState<MobileActionPreview | null>(null);
  const [reviews, setReviews] = useState<ReviewResult>(preview ? { items: previewReviews, counts: { total: 164, unanswered: 50, drafts: 12 } } : {});
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [command, setCommand] = useState('');
  const [operatorBusy, setOperatorBusy] = useState(false);
  const [operatorActionBusy, setOperatorActionBusy] = useState<{ actionId: string; decision: OperatorActionDecision } | null>(null);
  const [reviewActionBusy, setReviewActionBusy] = useState('');
  const [messages, setMessages] = useState<OperatorMessage[]>([]);
  const [historyLoadedFor, setHistoryLoadedFor] = useState('');
  const [operatorConversationId, setOperatorConversationId] = useState<string | null>(null);
  const [selectedContent, setSelectedContent] = useState<(ModuleItem & { content_version?: string; selection_type?: 'content_item' | 'partner' }) | null>(null);
  const [clearWorkSelection, setClearWorkSelection] = useState(false);
  const [financeChatFor, setFinanceChatFor] = useState<string | null>(null);
  useEffect(() => { if (module === 'finance_import' || tab === 'today') window.scrollTo(0, 0); }, [module, tab]);
  const operatorSending = useRef(false);
  const operatorHistoryVersion = useRef(0);
  const pendingOperatorRequest = useRef({ businessId: "", text: "", id: "" });
  const [moduleResult, setModuleResult] = useState<{ key: string; data: ModuleData } | null>(null);
  const [moduleLoading, setModuleLoading] = useState(false);
  const moduleRequestVersion = useRef(0);
  const [moduleSaving, setModuleSaving] = useState(false);
  const [moduleActionBusy, setModuleActionBusy] = useState('');
  const [restoredJob, setRestoredJob] = useState<MobileJob | null>(null);
  const [restoredJobBusy, setRestoredJobBusy] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [paywall, setPaywall] = useState<NavigationItem | null>(null);
  const [journeyAction, setJourneyAction] = useState<JourneyAction | null>(null);
  const trackedTodayScope = useRef('');
  const scopeRequestVersion = useRef(0);
  const catalogSearchVersion = useRef(0);
  const networkLocationSearchVersion = useRef(0);

  const scope = bootstrap?.selected_scope || bootstrap?.summary?.scope;
  const moduleScopeKey = JSON.stringify([scope?.kind, scope?.id]);
  const moduleKey = moduleScopeKey + ':' + module;
  const moduleData = moduleResult?.key === moduleKey ? moduleResult.data : {};
  const { isDirectClientLaunch, reopenRevision } = useClientHandoffLaunch(bootstrap, scope, () => {
    setPicker(false); setPickerNetwork(null);
    setTab('more'); setModule('client_handoffs');
    setDeepLinkItemId(bootstrap?.resolved_deep_link?.item_id || '');
  });
  const summary = workspace?.summary || bootstrap?.summary;
  const tasks = workspace?.items?.length ? workspace.items : summary?.attention_items || [];
  const hasActiveTasks = tasks.some((item) => item.status === 'in_progress');
  const catalog = bootstrap?.catalog;
  const hasSwitcher = Boolean(scope?.can_switch || Number(catalog?.total_choices || 0) > 1);
  const visibleNavigation = (bootstrap?.navigation || []).filter((item) => item.status !== 'hidden' && item.key !== 'analytics');

  const onboardingKey = bootstrap?.user?.id ? `localos-mini-onboarding-v3:${bootstrap.user.id}` : '';
  const finishOnboarding = () => {
    if (onboardingKey) {
      try { window.localStorage.setItem(onboardingKey, 'completed'); } catch { /* WebView may block persistent storage. */ }
    }
    setShowOnboarding(false);
    trackMobileInteraction('onboarding_completed');
  };

  const loadWorkspace = async (nextScope?: MobileScope, requestVersion = scopeRequestVersion.current) => {
    if (preview) return;
    const params = scopeQuery(nextScope || scope);
    const result = await fetch(`/api/operator/mobile/workspace?${params.toString()}`, { headers: authHeaders() }).then(readJson<Workspace>);
    if (requestVersion !== scopeRequestVersion.current) return;
    setWorkspace(result);
  };

  const loadToday = async (nextScope?: MobileScope, enabled = bootstrap?.today_v2_enabled !== false, quietly = false, requestVersion = scopeRequestVersion.current) => {
    if (preview || !enabled) return;
    if (!quietly) setTodayLoading(true);
    const timer = window.setTimeout(() => { if (requestVersion === scopeRequestVersion.current) setTodaySlowLoading(true); }, 400);
    try {
      const params = scopeQuery(nextScope || scope);
      const result = await fetch(`/api/operator/mobile/today?${params.toString()}`, { headers: authHeaders() }).then(readJson<TodayPayload>);
      if (requestVersion !== scopeRequestVersion.current) return;
      setTodayData(result); setError('');
    } catch (requestError) {
      if (!quietly && requestVersion === scopeRequestVersion.current) setError(language === 'ru' && requestError instanceof Error ? requestError.message : todayError);
    } finally {
      window.clearTimeout(timer);
      if (requestVersion === scopeRequestVersion.current) {
        setTodaySlowLoading(false);
        if (!quietly) setTodayLoading(false);
      }
    }
  };

  const trackMobileInteraction = (eventName: string, target = '') => {
    if (preview) return;
    void fetch('/api/operator/mobile/interaction', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, event_name: eventName, screen: tab, target }),
    }).catch(() => undefined);
  };

  const trackProductEvent = (eventName: 'mission_open' | 'statistics_flow_opened' | 'statistics_preview_created' | 'statistics_preview_confirmed' | 'crm_request_created', objectId?: string) => {
    if (preview || scope?.kind !== 'business' || !scope.id) return;
    void fetch('/api/product/events', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ event_name: eventName, business_id: scope.id, surface: miniAppChannel(), object_type: objectId ? 'growth_action' : undefined, object_id: objectId }),
      keepalive: true,
    }).catch(() => undefined);
  };

  const loadJourneyAction = async (actionId: string, businessId: string) => {
    if (!actionId || !businessId) return;
    const requestVersion = scopeRequestVersion.current;
    const response = await fetch(`/api/journey-actions/${encodeURIComponent(actionId)}?business_id=${encodeURIComponent(businessId)}`, { headers: authHeaders() }).then(readJson<{ action?: JourneyAction }>);
    if (requestVersion === scopeRequestVersion.current) setJourneyAction(response.action || null);
  };

  const loadBootstrap = async (query = '', cursor = '', appendCatalog = false, catalogOnly = false, requestedVersion?: number) => {
    if (preview) return;
    if (!initData) { setLoading(false); return; }
    const requestVersion = catalogOnly ? requestedVersion ?? catalogSearchVersion.current + 1 : 0;
    if (catalogOnly && requestedVersion === undefined) catalogSearchVersion.current = requestVersion;
    const controller = new AbortController();
    const deadline = window.setTimeout(() => controller.abort(), 20000);
    const timer = catalogOnly ? undefined : window.setTimeout(() => setSlowLoading(true), 400);
    try {
      const deepLink = miniAppLaunchParams();
      const filters: Record<string, string> = {};
      deepLink.forEach((value, key) => {
        if (key.startsWith('filter_')) filters[key.slice(7)] = value;
      });
      const result = await fetch(`/api/operator/${miniAppPlatform()}/bootstrap`, {
        signal: controller.signal,
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          init_data: initData,
          ...(!catalogOnly && activation && activated.current !== activation ? { activation, personal_data_consent: activationConsent } : {}),
          q: query,
          cursor,
          scope_type: deepLink.get('scope_type'),
          scope_id: deepLink.get('scope_id'),
          screen: deepLink.get('screen'),
          item_type: deepLink.get('item_type'),
          item_id: deepLink.get('item_id'),
          filters,
        }),
      }).then(async (response) => {
        if (response.status === 401 && miniAppPlatform() === 'max') {
          const payload = await response.clone().json();
          window.sessionStorage.removeItem('localos_mini_session'); setBootstrap(null); setMessages([]); setSelectedContent(null); setWorkspace(null); setTodayData(null);
          if (payload.code === 'max_link_required') setLinkRequired(true);
        }
        return readJson<Bootstrap>(response);
      });
      if (catalogOnly && requestVersion !== catalogSearchVersion.current) return;
      if (!catalogOnly && activation) activated.current = activation;
      if (result.web_session_token) window.sessionStorage.setItem('localos_mini_session', result.web_session_token);
      if (!catalogOnly && journeyToken && result.selected_scope?.kind === 'business' && result.selected_scope.id) {
        saveLeadJourneyToken(journeyToken);
        try {
          const claimed = await fetch('/api/journeys/claim', {
            method: 'POST', headers: authHeaders(),
            body: JSON.stringify({ token: journeyToken, business_id: result.selected_scope.id, surface: miniAppChannel() }),
          }).then(readJson<{ action?: JourneyAction }>);
          setJourneyAction(claimed.action || null);
          if (claimed.action) result.resolved_deep_link = { screen: 'today', item_type: 'journey_action', item_id: claimed.action.id };
          clearLeadJourneyToken();
        } catch {
          // Keep the token so the same journey can be resumed in web or retried in Mini App.
        }
      }
      if (!catalogOnly && result.resolved_deep_link?.item_type === 'journey_action' && result.resolved_deep_link.item_id && result.selected_scope?.kind === 'business' && result.selected_scope.id) {
        await loadJourneyAction(result.resolved_deep_link.item_id, result.selected_scope.id);
      }
      if (appendCatalog) {
        setBootstrap((current) => ({
          ...current,
          catalog: {
            ...result.catalog,
            platform: current?.catalog?.platform || result.catalog?.platform,
            networks: current?.catalog?.networks || result.catalog?.networks,
            businesses: [...(current?.catalog?.businesses || []), ...(result.catalog?.businesses || [])],
          },
        }));
      } else if (catalogOnly) {
        setBootstrap((current) => ({ ...current, catalog: result.catalog }));
      } else {
        setBootstrap(result);
        const selectedWork = ['partner', 'content_item', 'news_draft', 'day_brief', 'team_task', 'finance_input'].includes(result.resolved_deep_link?.item_type || '');
        setRestoredJob(selectedWork ? null : result.active_job || null);
      }
      if (!catalogOnly && !query && !cursor) await Promise.all([loadWorkspace(result.selected_scope), loadToday(result.selected_scope, result.today_v2_enabled !== false)]);
      setError('');
    } catch (requestError) {
      if (!catalogOnly || requestVersion === catalogSearchVersion.current) setError(requestError instanceof Error ? requestError.message : 'Не удалось открыть ЛокалОС.');
    } finally {
      window.clearTimeout(deadline);
      if (timer !== undefined) window.clearTimeout(timer);
      if (!catalogOnly) { setSlowLoading(false); setLoading(false); }
    }
  };

  const loadBootstrapEffect = useLatestCallback(loadBootstrap);
  const loadTodayEffect = useLatestCallback(loadToday);
  const loadWorkspaceEffect = useLatestCallback(loadWorkspace);
  const trackMobileInteractionEffect = useLatestCallback(trackMobileInteraction);

  useEffect(() => {
    webApp()?.ready?.();
    webApp()?.expand?.();
    if (!activation) void loadBootstrapEffect();
  }, [activation, loadBootstrapEffect]);

  useEffect(() => {
    if (!onboardingKey) return;
    const forced = new URLSearchParams(window.location.search).get('onboarding') === '1';
    if (!forced && (preview || miniAppPlatform() === 'max')) return;
    let completed = false;
    try { completed = window.localStorage.getItem(onboardingKey) === 'completed'; } catch { completed = false; }
    const destination = miniAppLaunchParams().get('screen');
    setShowOnboarding(forced || (!completed && (!destination || destination === 'today')));
  }, [onboardingKey, preview]);

  useMobileJobPolling({ job: restoredJob, scope, onJob: setRestoredJob, onComplete: () => void loadWorkspaceEffect() });

  const retryRestoredJob = async () => {
    if (!restoredJob?.id) return;
    setRestoredJobBusy(true);
    try { const result = await retryMobileJob(restoredJob.id, scope); setRestoredJob(result.job || null); setError(''); }
    catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : retryError); }
    finally { setRestoredJobBusy(false); }
  };

  const cancelRestoredJob = async () => {
    if (!restoredJob?.id) return;
    setRestoredJobBusy(true);
    try { const result = await cancelMobileJob(restoredJob.id, scope); setRestoredJob(result.job || null); setError(''); }
    catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : stopError); }
    finally { setRestoredJobBusy(false); }
  };
  useEffect(() => {
    if (!picker || !initData) return;
    if (pickerNetwork) return;
    const requestVersion = catalogSearchVersion.current + 1;
    catalogSearchVersion.current = requestVersion;
    const timer = window.setTimeout(() => void loadBootstrapEffect(search.trim(), '', false, true, requestVersion), 250);
    return () => window.clearTimeout(timer);
  }, [initData, loadBootstrapEffect, picker, pickerNetwork, search]);

  const loadNetworkLocations = async (network: NetworkCatalogItem, query = '', cursor = '', append = false, requestedVersion?: number) => {
    if (!network.id) return;
    const requestVersion = requestedVersion ?? networkLocationSearchVersion.current + 1;
    if (requestedVersion === undefined) networkLocationSearchVersion.current = requestVersion;
    if (preview) {
      const items = (catalog?.businesses || []).filter((item) => item.network_id === network.id);
      setNetworkLocations({ items, counts: { total: items.length }, cursor: null });
      return;
    }
    setNetworkLocationsLoading(true);
    try {
      const params = new URLSearchParams({ network_id: network.id });
      if (query.trim()) params.set('q', query.trim());
      if (cursor) params.set('cursor', cursor);
      const result = await fetch(`/api/operator/mobile/network-locations?${params.toString()}`, { headers: authOnlyHeaders() }).then(readJson<NetworkLocationsResult>);
      if (requestVersion !== networkLocationSearchVersion.current) return;
      setNetworkLocations((current) => ({
        ...result,
        items: append ? [...(current.items || []), ...(result.items || [])] : result.items,
      }));
      setError('');
    } catch (requestError) {
      if (requestVersion === networkLocationSearchVersion.current) setError(language === 'ru' && requestError instanceof Error ? requestError.message : locationsError);
    } finally {
      if (requestVersion === networkLocationSearchVersion.current) setNetworkLocationsLoading(false);
    }
  };

  const loadNetworkLocationsEffect = useLatestCallback(loadNetworkLocations);

  useEffect(() => {
    if (!picker || !pickerNetwork?.id) return;
    const requestVersion = networkLocationSearchVersion.current + 1;
    networkLocationSearchVersion.current = requestVersion;
    const timer = window.setTimeout(() => void loadNetworkLocationsEffect(pickerNetwork, networkSearch, '', false, requestVersion), 200);
    return () => window.clearTimeout(timer);
  }, [loadNetworkLocationsEffect, picker, pickerNetwork, networkSearch]);

  const goBack = useCallback(() => {
    if (pickerNetwork) setPickerNetwork(null);
    else if (picker) setPicker(false);
    else if (module === 'client_handoffs' && isDirectClientLaunch && webApp()?.close) webApp()?.close?.();
    else if (module) closeModule();
    else setTab(tabReturn.current[tab] || (tab === 'more' ? 'menu' : 'today'));
  }, [pickerNetwork, picker, module, isDirectClientLaunch, closeModule, tab]);

  useEffect(() => {
    const back = webApp()?.BackButton;
    if (!back) return;
    if (showOnboarding) back.hide();
    else if (module || picker || tab !== 'today') { back.show(); back.onClick(goBack); } else back.hide();
    return () => back.offClick(goBack);
  }, [goBack, module, picker, showOnboarding, tab]);

  const chooseScope = async (kind: string, id?: string | null) => {
    if (preview) { setPicker(false); setPickerNetwork(null); return true; }
    const requestVersion = scopeRequestVersion.current + 1;
    scopeRequestVersion.current = requestVersion;
    setLoading(true);
    try {
      const result = await fetch(`/api/operator/${miniAppPlatform()}/scope`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ init_data: initData, scope_type: kind, scope_id: id || null }),
      }).then(readJson<Bootstrap>);
      if (requestVersion !== scopeRequestVersion.current) return false;
      const scopeChanged = result.selected_scope?.kind !== scope?.kind || (result.selected_scope?.id || null) !== (scope?.id || null);
      if (scopeChanged) {
        moduleReturnTab.current = 'today';
        tabReturn.current = {};
        setTodayData(null);
        setJourneyAction(null);
        setSelectedReviews([]);
        setActionPreview(null);
        setReviewLocation('');
        setDeepLinkReviewId('');
        setDeepLinkItemId('');
        setRestoredJob(result.active_job || null);
        setRestoredJobBusy(false);
      }
      setBootstrap((current) => ({ ...current, ...result, resolved_deep_link: result.resolved_deep_link, catalog: current?.catalog }));
      await Promise.all([
        loadWorkspace(result.selected_scope, requestVersion),
        loadToday(result.selected_scope, result.today_v2_enabled !== false, false, requestVersion),
      ]);
      if (requestVersion !== scopeRequestVersion.current) return false;
      setProgressData(null);
      setPicker(false); setPickerNetwork(null); setNetworkSearch(''); setTab('today'); setError('');
      return true;
    } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : switchError); return false; }
    finally { setLoading(false); }
  };

  const openScopeSwitcher = () => {
    if (contentEditing) { setError(editingNotice); return; }
    setSearch('');
    setNetworkSearch('');
    const parent = scope?.parent_scope;
    const networkId = scope?.kind === 'network' ? scope.id : parent?.id;
    const knownNetwork = (catalog?.networks || []).find((item) => item.id === networkId);
    if (networkId) {
      setPickerNetwork(knownNetwork || {
        id: networkId,
        name: scope?.kind === 'network' ? scope.name : parent?.name,
        locations_count: scope?.kind === 'network' ? scope.business_ids?.length : undefined,
      });
    } else {
      setPickerNetwork(null);
    }
    setPicker(true);
  };

  const [loadReviewError, previewReviewError, generateReviewError, saveReviewError, publishReviewError,
    reviewSignIn, reviewUnavailable, reviewCredits, reviewExpired] = miniReviewErrorCopy[language];
  const reviewErrorMessage = (failure: unknown, fallback: string) => {
    if (failure instanceof MobileResponseError) {
      if (failure.blockedReasons.includes('insufficient_balance')) return reviewCredits;
      if (failure.blockedReasons.includes('preview_expired')) return reviewExpired;
      if (failure.status === 401) return reviewSignIn;
      if (failure.status === 403 || failure.status === 404) return reviewUnavailable;
      if (language === 'ru' && failure.status < 500) return failure.message;
    }
    return fallback;
  };

  const loadReviews = async (status = reviewStatus, append = false, requestVersion = scopeRequestVersion.current) => {
    if (bootstrap?.navigation?.find((item) => item.key === 'reviews')?.status === 'read_only') return;
    if (preview) { setReviews({ items: previewReviews, counts: { total: 164, unanswered: 50, drafts: 12 } }); return; }
    setReviewsLoading(true);
    try {
      const params = scopeQuery(scope); params.set('status', status); params.set('limit', '20');
      if (reviewSource) params.set('source', reviewSource);
      if (reviewRating) params.set('rating', reviewRating);
      if (reviewLocation) params.set('location_id', reviewLocation);
      if (deepLinkReviewId) params.set('review_id', deepLinkReviewId);
      if (append && reviews.cursor) params.set('cursor', reviews.cursor);
      const result = await fetch(`/api/operator/mobile/reviews?${params.toString()}`, { headers: authHeaders() }).then(readJson<ReviewResult>);
      if (requestVersion !== scopeRequestVersion.current) return;
      setReviews((current) => ({ ...result, items: append ? [...(current.items || []), ...(result.items || [])] : result.items }));
      setError('');
    } catch (requestError) {
      if (requestVersion === scopeRequestVersion.current) setError(reviewErrorMessage(requestError, loadReviewError));
    } finally {
      if (requestVersion === scopeRequestVersion.current) setReviewsLoading(false);
    }
  };

  const loadReviewsEffect = useLatestCallback(loadReviews);

  useEffect(() => { if (tab === 'reviews') void loadReviewsEffect(reviewStatus); }, [loadReviewsEffect, tab, reviewStatus, reviewSource, reviewRating, reviewLocation, scope?.kind, scope?.id]);

  useEffect(() => {
    operatorHistoryVersion.current++;
    setMessages([]); setSelectedContent(null); setOperatorConversationId(null); setHistoryLoadedFor(''); setOperatorBusy(false);
  }, [scope?.kind, scope?.id]);
  const loadOperatorHistory = async () => {
    if (preview || scope?.kind !== 'business' || !scope.id) return;
    const scopeKey = `${scope.kind}:${scope.id}`;
    if (historyLoadedFor === scopeKey) return;
    const version = scopeRequestVersion.current;
    const historyVersion = operatorHistoryVersion.current;
    try {
      const params = scopeQuery(scope);
      const result = await fetch(`/api/operator/mobile/operator/history?${params}`, { headers: authHeaders() }).then(readJson<{ conversation?: { id?: string }; items?: Array<{ id?: string; role?: string; content?: string; status?: string; capability?: string; result_json?: { input_type?: string; mobile_route?: { screen?: string }; approval?: { action_id?: string } } }> }>);
      if (version !== scopeRequestVersion.current || historyVersion !== operatorHistoryVersion.current) return;
      setOperatorConversationId(result.conversation?.id || null);
      setMessages((result.items || []).map((item) => ({ id: item.id, role: item.role === 'user' ? 'user' : 'operator', text: item.content || '', status: item.status, capability: item.capability, screen: item.result_json?.mobile_route?.screen, action_id: item.result_json?.approval?.action_id })));
      setHistoryLoadedFor(scopeKey);
    } catch (failure) { if (version === scopeRequestVersion.current) setError(language === 'ru' && failure instanceof Error ? failure.message : historyError); }
  };
  const loadOperatorHistoryEffect = useLatestCallback(loadOperatorHistory);
  useEffect(() => { if (tab === 'operator') void loadOperatorHistoryEffect(); }, [loadOperatorHistoryEffect, tab, scope?.kind, scope?.id]);

  const loadModule = async (moduleKey = module, quietly = false, requestVersion = scopeRequestVersion.current) => {
    if (!moduleKey || preview) return;
    const key = moduleScopeKey + ':' + moduleKey;
    const version = ++moduleRequestVersion.current;
    const isCurrent = () => requestVersion === scopeRequestVersion.current && version === moduleRequestVersion.current;
    const store = (data: ModuleData) => setModuleResult({ key, data });
    const navigationKey = moduleKey === 'finance_import' || moduleKey === 'analytics' ? 'finance' : moduleKey;
    const navigationEntry = bootstrap?.navigation?.find((item) => item.key === navigationKey);
    if (navigationEntry?.status === 'read_only' && navigationEntry.preview_available && !['influencers', 'partnerships'].includes(navigationKey)) {
      store({ status: 'payment_required', access: navigationEntry, items: [], preview: { title: 'Посмотрите, как работает раздел', summary: navigationEntry.reason, skeleton_count: 3 } });
      setModuleLoading(false);
      setProgressLoading(false);
      setError('');
      return;
    }
    if (!quietly) {
      setModuleResult(current => current?.key === key ? current : null);
      setModuleLoading(true);
    }
    if (moduleKey === 'client_handoffs' || moduleKey === 'business_knowledge' || moduleKey === 'work_journal' || moduleKey === 'company' || moduleKey === 'companies' || moduleKey === 'community_sources' || moduleKey === 'influencers') { setModuleLoading(false); setError(''); return; }
    const params = scopeQuery(scope);
    if (moduleKey === 'progress') {
      if (!quietly) setProgressLoading(true);
      await fetch(`/api/operator/mobile/progress?${params.toString()}`, { headers: authHeaders() })
        .then(readJson<ProgressPayload>)
        .then((result) => { if (isCurrent()) { setProgressData(result); setError(''); } })
        .catch((requestError) => { if (isCurrent()) setError(language === 'ru' && requestError instanceof Error ? requestError.message : progressError); })
        .finally(() => { if (!quietly && isCurrent()) { setModuleLoading(false); setProgressLoading(false); } });
      return;
    }
    const load = (key: string) => fetch(`/api/operator/mobile/modules/${key}?${params.toString()}`, { headers: authHeaders() }).then(readJson<ModuleData>);
    await load(moduleKey === 'finance_import' ? 'finance' : moduleKey)
      .then((result) => { if (isCurrent()) { store(result); setError(''); } })
      .catch((requestError) => { if (isCurrent()) setError(language === 'ru' && requestError instanceof Error ? requestError.message : sectionError); })
      .finally(() => { if (!quietly && isCurrent()) setModuleLoading(false); });
  };

  const loadModuleEffect = useLatestCallback(loadModule);

  useEffect(() => {
    const destination = module || (tab === 'progress' ? 'progress' : '');
    if (!destination) { moduleRequestVersion.current++; return; }
    if (preview) { setModuleResult({ key: moduleScopeKey + ':' + destination, data: previewModules[destination] || {} }); return; }
    void loadModuleEffect(destination);
  }, [loadModuleEffect, module, preview, tab, moduleScopeKey]);

  useEffect(() => {
    if (tab !== 'today' || !bootstrap?.today_v2_enabled) return;
    const interval = todayData?.active_work?.length ? 20000 : 300000;
    const timer = window.setInterval(() => void loadTodayEffect(scope, true, true), interval);
    return () => window.clearInterval(timer);
  }, [loadTodayEffect, tab, bootstrap?.today_v2_enabled, scope, todayData?.active_work?.length]);

  useEffect(() => {
    if (tab !== 'tasks' || !hasActiveTasks) return;
    const timer = window.setInterval(() => void loadWorkspaceEffect(scope), 15000);
    return () => window.clearInterval(timer);
  }, [hasActiveTasks, loadWorkspaceEffect, scope, tab]);

  useEffect(() => {
    const scopeKey = `${scope?.kind || ''}:${scope?.id || ''}`;
    if (tab !== 'today' || !bootstrap?.today_v2_enabled || !todayData?.as_of || trackedTodayScope.current === scopeKey) return;
    trackedTodayScope.current = scopeKey;
    trackMobileInteractionEffect('today_open');
  }, [bootstrap?.today_v2_enabled, scope?.id, scope?.kind, tab, todayData?.as_of, trackMobileInteractionEffect]);

  const updateService = async (item: ModuleItem, values: { name: string; description: string; price: string; category: string }) => {
    if (!item.id || preview) return;
    setModuleActionBusy(item.id);
    try {
      await fetch(`/api/operator/mobile/services/${item.id}`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify({ ...values, scope_type: scope?.kind, scope_id: scope?.id || null }),
      }).then(readJson<{ item?: ModuleItem }>);
      await loadModule('services'); setError('');
    } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : serviceError); }
    finally { setModuleActionBusy(''); }
  };

  const generateContentDraft = async (item: ModuleItem) => {
    if (!item.id || preview) return;
    setModuleActionBusy(item.id);
    try {
      await fetch(`/api/operator/mobile/content/items/${item.id}/generate-draft`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null }),
      }).then(readJson<{ plan?: unknown }>);
      await loadModule('content', true);
      setError('');
    } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : draftError); }
    finally { setModuleActionBusy(''); }
  };

  const updateContentItem = async (item: ModuleItem, values: { theme: string; draft_text: string; scheduled_for: string; expected_version?: string }) => {
    if (!item.id || preview) return;
    setModuleActionBusy(item.id);
    try {
      await fetch(`/api/operator/mobile/content/items/${item.id}`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify({ ...values, scope_type: scope?.kind, scope_id: scope?.id || null }),
      }).then(readJson<{ plan?: unknown }>);
      await loadModule('content', true); setError('');
    } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : contentError); throw requestError; }
    finally { setModuleActionBusy(''); }
  };

  useLayoutEffect(() => {
    if (!bootstrap) return;
    const requestedScreen = bootstrap.resolved_deep_link?.screen === 'analytics' ? 'finance' : bootstrap.resolved_deep_link?.screen;
    const requestedEntry = bootstrap.navigation?.find((item) => item.key === requestedScreen);
    if (requestedEntry?.status === 'read_only' && !requestedEntry.preview_available && requestedEntry.reason?.toLowerCase().includes('тариф')) {
      setPaywall(requestedEntry);
      setTab('today');
      setModule('');
      return;
    }
    const route = resolveMobileRoute(bootstrap.resolved_deep_link, bootstrap.navigation || []);
    if (bootstrap.resolved_deep_link) {
      tabReturn.current = {};
      moduleReturnTab.current = 'today';
    }
    setTab(route.tab);
    setModule(route.module);
    if (route.tab === 'reviews') {
      const status = route.filters.status;
      const rating = route.filters.rating;
      if (status && ['unanswered', 'drafts', 'answered', 'all'].includes(status)) setReviewStatus(status);
      if (rating && ['1', '2', '3', '4', '5'].includes(rating)) setReviewRating(rating);
      setDeepLinkReviewId(route.reviewId);
    }
    setDeepLinkItemId(route.itemId);
  }, [bootstrap]);

  const linkedJourney = journeyAction && scope?.kind === 'business' && scope.id && (!journeyAction.business_id || journeyAction.business_id === scope.id)
    ? { ...journeyAction, business_id: scope.id }
    : null;
  const updateLinkedJourney = (nextAction?: JourneyAction) => {
    if (!linkedJourney?.business_id) return;
    if (nextAction) setJourneyAction(nextAction);
    else void loadJourneyAction(linkedJourney.id, linkedJourney.business_id);
    void loadToday(scope, true, true);
  };

  const openMobileTarget = (screen = 'tasks', targetScope?: { kind?: string; id?: string; itemId?: string }, journalView: 'journal' | 'day_brief' = 'journal') => {
    if (contentEditing) { setError(editingNotice); return; }
    const destination = screen === 'analytics' || screen === 'finance_import' || screen === 'finance_chat' ? 'finance' : screen;
    const navigationEntry = bootstrap?.navigation?.find((item) => item.key === destination);
    if (navigationEntry?.status === 'read_only' && !navigationEntry.preview_available && navigationEntry.reason?.toLowerCase().includes('тариф')) {
      setPaywall(navigationEntry);
      return;
    }
    const navigate = () => {
      if (screen === 'finance_chat') {
        if (navigationEntry?.status === 'read_only') { setTab('more'); setModule('finance_import'); return; }
        if (scope?.kind !== 'business' || !scope.id) { setPicker(true); return; }
        setFinanceChatFor(scope.id); setSelectedContent(null); setClearWorkSelection(true); setCommand(''); setModule(''); setTab('operator'); return;
      }
      if (screen === 'work_journal') setJournalInitialView(journalView);
      if (screen === 'content' || screen === 'partnerships') setDeepLinkItemId(targetScope?.itemId || '');
      if (isTab(screen)) {
        const origin = module ? moduleReturnTab.current : tab;
        if (screen !== origin && (screen === 'reviews' || screen === 'tasks' || screen === 'feed')) {
          tabReturn.current[screen] = origin;
        }
        setModule('');
        setTab(screen);
        return;
      }
      const moduleTarget = screen === 'analytics' ? 'finance' : screen;
      if (!module) moduleReturnTab.current = tab;
      setTab('more'); setModule(moduleTarget || 'tasks');
    };
    if (targetScope?.id && (targetScope.id !== scope?.id || targetScope.kind !== scope?.kind)) {
      void chooseScope(targetScope.kind || 'business', targetScope.id).then((changed) => { if (changed) navigate(); });
      return;
    }
    navigate();
  };

  const completeLeadJourneyOnboarding = (direction?: LeadJourneyKey) => {
    finishOnboarding();
    if (direction === 'maps') openMobileTarget('cards');
    else if (direction === 'content') openMobileTarget('content');
    else if (direction === 'partnerships') openMobileTarget('partnerships');
    else if (direction === 'influencers') openMobileTarget('influencers');
  };

  const createCrmRequest = async ({ crmName, crmUrl, contact, comment }: { crmName: string; crmUrl: string; contact: string; comment: string }) => {
    if (scope?.kind !== 'business' || !scope.id) throw new Error(chooseChatLocation);
    if (preview) return;
    await fetch(`/api/business/${scope.id}/crm-integration-requests`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ crm_name: crmName, crm_url: crmUrl, contact, note: comment, scope_type: scope.kind, scope_id: scope.id }),
    }).then(readJson<unknown>);
    trackProductEvent('crm_request_created', crmName);
  };

  const openTask = (item: AttentionItem) => {
    openMobileTarget(resolveMobileAttentionScreen(item), item.target_scope);
  };

  const discussContent = (item: ModuleItem, selectionType: 'content_item' | 'partner' = 'content_item') => {
    if (!item.id || scope?.kind !== 'business' || item.business_id && item.business_id !== scope.id) return;
    setFinanceChatFor(null);
    setSelectedContent({ ...item, business_id: scope.id, selection_type: selectionType }); setClearWorkSelection(false);
    setTab('operator'); setModule(''); setCommand('');
  };

  const sendOperator = async (text: string, source?: VoiceSubmission) => {
    if (!text.trim() || operatorSending.current) return;
    if (scope?.kind !== 'business' || !scope.id) { setPicker(true); setError(chooseChatLocation); return; }
    const version = scopeRequestVersion.current;
    if (pendingOperatorRequest.current.businessId !== scope.id || pendingOperatorRequest.current.text !== `${selectedContent?.selection_type || 'content_item'}:${selectedContent?.id || ''}:${text}`) pendingOperatorRequest.current = { businessId: scope.id, text: `${selectedContent?.selection_type || 'content_item'}:${selectedContent?.id || ''}:${text}`, id: crypto.randomUUID() };
    operatorHistoryVersion.current++;
    operatorSending.current = true; setOperatorBusy(true); setTab('operator');
    try {
      const result = await fetch('/api/operator/chat', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ business_id: scope.id, message: text, locale: language, channel: miniAppChannel(), conversation_id: operatorConversationId, request_id: pendingOperatorRequest.current.id, ...(clearWorkSelection ? { clear_input_context: true } : {}), ...(selectedContent?.business_id === scope.id ? { selected_object: { type: selectedContent.selection_type || 'content_item', id: selectedContent.id, ...(selectedContent.content_version ? { version: selectedContent.content_version } : { updated_at: selectedContent.updated_at }) } } : {}), ...source }),
      }).then(readJson<{ conversation_id?: string; operator_result?: { selected_partner?: { item_id: string; version: string }; selected_item?: { item_id: string; version: string }; async_job_id?: string; message_id?: string; input_type?: string; chat_response?: string; summary?: string; status?: string; capability?: string; mobile_route?: { screen?: string }; approval?: { action_id?: string } } }>);
      if (version !== scopeRequestVersion.current) return;
      if(result.operator_result)result.operator_result=await waitForOperatorResult(result.operator_result,scope.id,authOnlyHeaders,()=>version===scopeRequestVersion.current);
      if(version!==scopeRequestVersion.current)return;
      setClearWorkSelection(false);
      const selection = result.operator_result?.selected_partner || result.operator_result?.selected_item;
      if (result.operator_result?.status === 'cancelled') setSelectedContent(null);
      else if (selection) setSelectedContent(current => current?.id === selection.item_id ? { ...current, content_version: selection.version } : current);
      pendingOperatorRequest.current = { businessId: "", text: "", id: "" };
      setOperatorConversationId(result.conversation_id || null);
      setMessages((current) => [...current, { role: 'user', text }, { role: 'operator', id: result.operator_result?.message_id,
        input_type: result.operator_result?.input_type, text: result.operator_result?.chat_response || result.operator_result?.summary || chatResultInTasks,
        status: result.operator_result?.status, capability: result.operator_result?.capability, screen: result.operator_result?.mobile_route?.screen, action_id: result.operator_result?.approval?.action_id }]);
      setCommand(''); await loadWorkspace();
    } catch (failure) {
      if (version !== scopeRequestVersion.current) return;
      if (source) throw failure;
      setError(language === 'ru' && failure instanceof Error ? failure.message : sendError);
    } finally { operatorSending.current = false; if (version === scopeRequestVersion.current) setOperatorBusy(false); }
  };
  const askOperator = async (event: FormEvent) => { event.preventDefault(); await sendOperator(command); };

  const resolveOperatorAction = async (actionId: string, decision: OperatorActionDecision) => {
    if (scope?.kind !== 'business' || !scope.id || operatorActionBusy) return;
    setOperatorActionBusy({ actionId, decision });
    setMessages((current) => current.map((item) => item.action_id === actionId ? { ...item, action_error: undefined } : item));
    try {
      const result = await fetch(`/api/operator/actions/${encodeURIComponent(actionId)}/${decision === 'confirm' ? 'confirm' : 'reject'}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ business_id: scope.id }),
      }).then(readJson<{ operator_result?: { chat_response?: string; summary?: string; status?: string } }>);
      const operatorResult = result.operator_result;
      setMessages((current) => current.map((item) => item.action_id === actionId ? {
        ...item,
        text: operatorResult?.chat_response || operatorResult?.summary || (decision === 'confirm' ? chatDone : chatRejected),
        status: operatorResult?.status || (decision === 'confirm' ? 'completed' : 'rejected'),
        action_id: undefined,
        action_error: undefined,
      } : item));
      await loadWorkspace();
      if (financeChatFor === scope.id && decision === 'confirm') await loadToday(scope, bootstrap?.today_v2_enabled !== false, true);
    } catch (requestError) {
      const message = language === 'ru' && requestError instanceof Error ? requestError.message : chatDecisionError;
      setMessages((current) => current.map((item) => item.action_id === actionId ? { ...item, action_error: message } : item));
    } finally {
      setOperatorActionBusy(null);
    }
  };

  const prepareSelectedReviews = async (reviewIds: string[]) => {
    if (!reviewIds.length) return;
    if (preview) {
      setActionPreview({ action_id: 'preview-action', estimated_credits: reviewIds.length, is_mass_action: reviewIds.length > 1, external_effects: false, target_businesses: [{ id: 'preview', name: 'Весёлая расчёска' }], objects: previewReviews.filter((item) => reviewIds.includes(item.id)).map((item) => ({ id: item.id, author_name: item.author_name, business_name: item.location_name })) });
      return;
    }
    setReviewActionBusy('bulk');
    try {
      const result = await fetch('/api/operator/mobile/actions/preview', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, capability: 'review_replies.generate', input: { review_ids: reviewIds } }),
      }).then(readJson<{ preview?: MobileActionPreview }>);
      setActionPreview(result.preview || null); setError('');
    } catch (requestError) { setError(reviewErrorMessage(requestError, previewReviewError)); }
    finally { setReviewActionBusy(''); }
  };

  const confirmSelectedReviews = async () => {
    if (!actionPreview?.action_id) return;
    if (preview) { setActionPreview(null); setSelectedReviews([]); return; }
    setReviewActionBusy('bulk');
    try {
      await fetch(`/api/operator/mobile/actions/${actionPreview.action_id}/confirm`, { method: 'POST', headers: authHeaders(), body: '{}' }).then(readJson<{ operator_result?: unknown }>);
      setActionPreview(null); setSelectedReviews([]); await loadReviews(reviewStatus); await loadWorkspace(); setError('');
    } catch (requestError) { setError(reviewErrorMessage(requestError, generateReviewError)); }
    finally { setReviewActionBusy(''); }
  };

  const generateReviewReply = async (review: Review, confirmed: boolean) => {
    if (preview) return;
    if (!confirmed) await prepareSelectedReviews([review.id]);
    else await confirmSelectedReviews();
  };

  const updateReviewDraft = async (review: Review, replyText: string) => {
    if (preview || !review.reply_draft_id) return;
    setReviewActionBusy(review.id);
    try {
      await fetch(`/api/operator/mobile/review-drafts/${review.reply_draft_id}`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify({ reply_text: replyText, scope_type: scope?.kind, scope_id: scope?.id || null }),
      }).then(readJson<{ draft?: unknown }>);
      await loadReviews(reviewStatus);
      setError('');
    } catch (requestError) { setError(reviewErrorMessage(requestError, saveReviewError)); }
    finally { setReviewActionBusy(''); }
  };

  const markReviewPublished = async (review: Review) => {
    if (preview || !review.reply_draft_id) return;
    setReviewActionBusy(review.id);
    try {
      await fetch(`/api/operator/mobile/review-drafts/${review.reply_draft_id}/mark-manual-published`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null }),
      }).then(readJson<{ manual_publish?: unknown }>);
      await loadReviews(reviewStatus); await loadWorkspace(); setError('');
    } catch (requestError) { setError(reviewErrorMessage(requestError, publishReviewError)); }
    finally { setReviewActionBusy(''); }
  };

  const saveNotifications = async (preferences: NotificationPreferences) => {
    const applyPreferences = (next: NotificationPreferences) => setModuleResult(current =>
      current?.key === moduleKey ? { key: moduleKey, data: { ...current.data, preferences: next } } : current);
    if (preview) { applyPreferences(preferences); return; }
    setModuleSaving(true);
    try {
      const result = await fetch('/api/operator/mobile/settings/notifications', {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, notifications: preferences }),
      }).then(readJson<{ preferences?: NotificationPreferences } >);
      applyPreferences(result.preferences || preferences);
      setError('');
    } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : miniAppSettingsLabels[language][2]); }
    finally { setModuleSaving(false); }
  };

  if (!initData && !preview) return <TelegramGate />;
  if (activation && !bootstrap) return <main className="grid min-h-[100dvh] place-items-center bg-zinc-950 p-4 text-zinc-100">
    <section className="miniapp-panel w-full max-w-sm space-y-4 p-5">
      <h1 className="text-xl font-semibold">Доступ к кабинету</h1>
      <p className="text-sm text-stone-300">Примите приглашение, чтобы открыть кабинет в своём {miniAppLabel()}.</p>
      <label className="flex items-start gap-3 text-sm text-stone-300">
        <input type="checkbox" className="mt-1 size-4 shrink-0 accent-amber-400" checked={activationConsent} onChange={event => setActivationConsent(event.target.checked)} />
        <span>Я согласен на обработку персональных данных и принимаю <a href="/policy" target="_blank" rel="noreferrer" className="underline">политику сервиса</a>.</span>
      </label>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <Button type="button" className="miniapp-bronze-active min-h-11 w-full" variant="ghost" disabled={!activationConsent || loading && slowLoading} onClick={() => {
        if (!activationConsent || loading && slowLoading) return;
        setSlowLoading(true);
        setLoading(true);
        void loadBootstrap();
      }}>Принять приглашение</Button>
    </section>
  </main>;
  if (linkRequired) return <MaxAccountLink initData={initData} onLinked={() => { setLinkRequired(false); void loadBootstrap(); }} />;
  if (loading && !bootstrap) return <LoadingScreen slow={slowLoading} />;
  if (error && !bootstrap) return <main className="grid min-h-[100dvh] place-items-center bg-zinc-950 p-6 text-white"><section className="max-w-sm text-center"><h1 className="text-xl font-semibold">{miniAppEntryCopy[language][7]}</h1><p role="alert" className="mt-3 text-sm text-zinc-400">{miniAppEntryCopy[language][8]}</p><button type="button" className="mt-6 min-h-12 rounded-2xl bg-primary px-5 font-semibold" onClick={() => { setLoading(true); void loadBootstrap(); }}>{miniAppEntryCopy[language][6]}</button></section></main>;

  return (
    <Suspense fallback={<LoadingScreen slow={false} />}>
      <ScopeProvider value={{ scope, hasSwitcher, openSwitcher: openScopeSwitcher }}>
      <MobileShell
        header={<TopBar />}
        offlineLabel={miniAppShellCopy[language][6]}
        error={error}
        overlay={<><ActionPreviewSheet preview={actionPreview} busy={reviewActionBusy === 'bulk'} reviewLanguage={language} onConfirm={() => void confirmSelectedReviews()} onCancel={() => setActionPreview(null)} /><JobProgressSheet job={restoredJob} busy={restoredJobBusy} onClose={() => setRestoredJob(null)} onRetry={() => void retryRestoredJob()} onCancel={() => void cancelRestoredJob()} />{paywall ? <SubscriptionPaywall item={paywall} close={() => setPaywall(null)} /> : null}{showOnboarding ? <LeadJourneyOnboarding onFinish={completeLeadJourneyOnboarding} /> : null}</>}
        quiet={tab === 'today' || tab === 'operator' || tab === 'progress'}
        navigation={!picker && !showOnboarding ? <BottomNav current={tab === 'tasks' && tabReturn.current.tasks === 'menu' ? 'menu' : tab} setCurrent={(next) => openMobileTarget(next)} /> : null}
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.div key={`${tab}-${module}-${picker}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={spring}>
            {picker && pickerNetwork ? <NetworkScopePicker network={pickerNetwork} currentScope={scope} locations={networkLocations.items || []} total={networkLocations.counts?.total || 0} nextCursor={networkLocations.cursor} search={networkSearch} setSearch={setNetworkSearch} loading={networkLocationsLoading} choose={chooseScope} back={() => { setPickerNetwork(null); setNetworkSearch(''); }} loadMore={() => void loadNetworkLocations(pickerNetwork, networkSearch, networkLocations.cursor || '', true)} /> : null}
            {picker && !pickerNetwork ? <ScopePicker catalog={catalog} search={search} setSearch={setSearch} choose={chooseScope} openNetwork={(network) => { setPickerNetwork(network); setNetworkSearch(''); }} loadMore={() => void loadBootstrap(search.trim(), catalog?.next_business_cursor || '', true, true)} /> : null}
            {!picker && tab === 'today' && <>
              <TodayEntry openBriefing={scope?.kind === 'business' && bootstrap?.navigation?.some(item => item.key === 'work_journal' && item.status === 'available') ? () => openMobileTarget('work_journal', undefined, 'day_brief') : undefined} />
              {bootstrap?.today_v2_enabled !== false ? <TodayMobileV2
                data={todayData} viewerId={bootstrap?.user?.id} pulseAvailable={preview || visibleNavigation.some(item => item.key === 'feed')} loading={todayLoading} slowLoading={todaySlowLoading}
                command={command} setCommand={setCommand} ask={askOperator} openTarget={openMobileTarget}
                openProgress={() => openMobileTarget(scope?.kind === 'platform' ? 'tasks' : 'progress')}
                linkedJourney={linkedJourney} updateLinkedJourney={updateLinkedJourney}
                track={trackMobileInteraction} trackProduct={trackProductEvent} refresh={() => void loadToday(scope, true, Boolean(todayData))}
              /> : <>
                {linkedJourney?.business_id && <div className="px-4 pb-4"><JourneyActionCard action={linkedJourney} businessId={linkedJourney.business_id} surface={miniAppChannel()} dark onUpdated={updateLinkedJourney} /></div>}
                <Today summary={summary} tasks={tasks} command={command} setCommand={setCommand} ask={askOperator} openTask={openTask} openChat={() => openMobileTarget('operator')} />
              </>}
            </>}

            {!picker && tab === 'tasks' ? <Tasks back={goBack} items={tasks} filter={taskFilter} setFilter={setTaskFilter} openTask={openTask} /> : null}
            {!picker && tab === 'feed' ? bootstrap?.navigation?.find((item) => item.key === 'feed')?.status === 'read_only' ? <Screen title={feedTitle} action={<ScreenBackButton onClick={goBack} />} subtitle={feedDescription}><LockedModulePreview item={bootstrap.navigation.find((item) => item.key === 'feed')} /></Screen> : <CommunityFeedMobile back={goBack} scope={scope} preview={preview} openSources={scope?.kind === 'business' ? () => openMobileTarget('community_sources') : undefined} openTarget={openMobileTarget} /> : null}
            {!picker && tab === 'reviews' ? bootstrap?.navigation?.find((item) => item.key === 'reviews')?.status === 'read_only' ? <Screen title={miniAppReviewsCopy[language][0]} action={<ScreenBackButton onClick={goBack} />} subtitle={reviewsDescription}><LockedModulePreview item={bootstrap.navigation.find((item) => item.key === 'reviews')} /></Screen> : <Reviews back={goBack} result={reviews} summary={summary} status={reviewStatus} setStatus={setReviewStatus} source={reviewSource} setSource={setReviewSource} rating={reviewRating} setRating={setReviewRating} location={reviewLocation} setLocation={setReviewLocation} selected={selectedReviews} setSelected={setSelectedReviews} loading={reviewsLoading} actionBusy={reviewActionBusy} generate={generateReviewReply} updateDraft={updateReviewDraft} markPublished={markReviewPublished} prepareSelected={() => void prepareSelectedReviews(selectedReviews)} loadMore={() => void loadReviews(reviewStatus, true)} /> : null}
            {!picker && tab === 'progress' ? <Screen title={workNavigationCopy(language).label('progress')}>{bootstrap?.navigation?.find((item) => item.key === 'progress')?.status === 'read_only' ? <LockedModulePreview item={bootstrap.navigation.find((item) => item.key === 'progress')} /> : <ProgressMobileModule data={progressData} loading={progressLoading} openTarget={openMobileTarget} track={trackMobileInteraction} trackProduct={trackProductEvent} />}</Screen> : null}
            {!picker && tab === 'operator' && selectedContent && selectedContent.business_id === scope?.id && <div className="mb-3 rounded-xl border p-3"><p className="text-sm">{selectedContent.selection_type === 'partner' ? partnerTitle : postTitle}: {selectedContent.title}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1"><button type="button" className="min-h-11 underline" onClick={() => openMobileTarget(selectedContent.selection_type === 'partner' ? 'partnerships' : 'content')}>{selectedContent.selection_type === 'partner' ? backToPartner : backToPost}</button><button type="button" className="min-h-11 underline" disabled={operatorBusy} onClick={() => { setSelectedContent(null); setClearWorkSelection(true); setMessages([]); }}>{finishDiscussion}</button></div></div>}
            {!picker && tab === 'operator' ? bootstrap?.navigation?.find((item) => item.key === 'operator')?.status === 'read_only' ? <Screen title={workCoherenceCopy(language).chat} subtitle=""><LockedModulePreview item={bootstrap.navigation.find((item) => item.key === 'operator')} /></Screen> : <Operator workContext={selectedContent?.business_id === scope?.id ? selectedContent.selection_type === 'partner' ? 'partner' : 'content_item' : undefined} financeInput={Boolean(financeChatFor && financeChatFor === scope?.id)} businessId={scope?.kind === 'business' ? scope.id || '' : ''} conversationId={operatorConversationId} onConversation={setOperatorConversationId} sendVoice={sendOperator} messages={messages} busy={operatorBusy} actionBusy={operatorActionBusy} command={command} setCommand={setCommand} ask={askOperator} resolveAction={resolveOperatorAction} openScreen={openMobileTarget} /> : null}
            {!picker && tab === 'more' && !module ? <More back={goBack} navigation={visibleNavigation} onOpen={openMobileTarget} openProgress={() => openMobileTarget('progress')} onLocked={setPaywall} restartTour={() => setShowOnboarding(true)} scope={scope} /> : null}
            {!picker && tab === 'menu' ? <UtilityMenu navigation={visibleNavigation} onOpen={openMobileTarget} scope={scope} /> : null}
            {!picker && tab === 'more' && module ? <ModuleScreen settingsConnections={module === 'settings' && scope?.kind === 'business' && scope.id ? <>{bootstrap?.max_enabled ? <MaxChannelConnection key={`max-${scope.id}`} businessId={scope.id} headers={authOnlyHeaders} /> : null}<BusinessInputSettings key={scope.id} businessId={scope.id} headers={authOnlyHeaders} /><ContentRules key={`rules-${scope.id}`} businessId={scope.id} headers={authOnlyHeaders} /></> : null} handoffReopenRevision={reopenRevision} focusNewsDraftId={bootstrap?.resolved_deep_link?.item_type === 'news_draft' ? deepLinkItemId : undefined} onContentEditingChange={onContentEditingChange} journalInitialView={journalInitialView} module={module} focusItemId={selectedContent && selectedContent.business_id === scope?.id && module === (selectedContent.selection_type === 'partner' ? 'partnerships' : 'content') ? selectedContent.id : deepLinkItemId} scope={scope} access={bootstrap?.navigation?.find((item) => item.key === (module === 'finance_import' || module === 'analytics' ? 'finance' : module))} data={moduleData} loading={moduleLoading} progressData={progressData} progressLoading={progressLoading} saving={moduleSaving} actionBusy={moduleActionBusy} saveNotifications={saveNotifications} updateService={updateService} generateContentDraft={generateContentDraft} updateContentItem={updateContentItem} discussContent={discussContent} discussPartner={item => discussContent(item, 'partner')} reload={() => loadModule(module, module === 'finance' || module === 'finance_import')} openTarget={openMobileTarget} track={trackMobileInteraction} trackProduct={trackProductEvent} openTasks={() => openMobileTarget('tasks')} requestCrm={createCrmRequest} back={goBack} /> : null}
          </motion.div>
        </AnimatePresence>
      </MobileShell>
      </ScopeProvider>
    </Suspense>
  );
};

const TopBar = () => {
  const { language } = useLanguage();
  const [network, platform, location, business, online] = miniAppShellCopy[language];
  const { scope, hasSwitcher, openSwitcher } = useMobileScope();
  const Icon = scope?.kind === 'platform' ? ShieldCheck : scope?.kind === 'network' ? Network : Building2;
  const networkCount = scope?.business_ids?.length || 0;
  const meta = scope?.kind === 'network'
    ? network.replace('{count}', localizedNumberFormat(language).format(networkCount))
    : scope?.kind === 'platform'
      ? platform
      : scope?.parent_scope?.id
        ? location
        : business;
  return <header className="px-4 pb-4 pt-[calc(16px+env(safe-area-inset-top))]">
    <div className="mb-4 flex items-center justify-between"><MiniAppLogo className="h-12 w-auto shrink-0" /><span className="flex items-center gap-2 rounded-full bg-white/[0.05] px-3 py-2 text-[11px] text-zinc-400 ring-1 ring-inset ring-white/[0.07]"><i className="h-1.5 w-1.5 rounded-full bg-emerald-400" />{online}</span></div>
    <button type="button" onClick={openSwitcher} disabled={!hasSwitcher} className="flex min-h-14 w-full items-center gap-3 rounded-[20px] bg-white/[0.045] px-3 text-left ring-1 ring-inset ring-white/[0.075] transition-[background-color,transform] active:scale-[0.96] disabled:active:scale-100"><span className="grid h-11 w-11 place-items-center rounded-[14px] bg-secondary text-secondary-foreground"><Icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{scope?.name || 'LocalOS'}</b><small className="text-xs text-muted-foreground">{meta}</small></span>{hasSwitcher ? <ChevronRight className="h-5 w-5 text-muted-foreground" /> : null}</button>
  </header>;
};

const TodayEntry = ({ openBriefing }: { openBriefing?: () => void }) => {
  const { language } = useLanguage();
  return <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pb-4">
    <h1 className="text-2xl font-semibold">{workNavigationCopy(language).label('today')}</h1>
    {openBriefing && <Button variant="ghost" className="min-h-11 gap-1 px-2 text-zinc-300 hover:bg-white/10 hover:text-white" onClick={openBriefing}>
      Планёрка и журнал<ChevronRight aria-hidden="true" className="h-4 w-4" />
    </Button>}
  </header>;
};

const Today = ({ summary, tasks, command, setCommand, ask, openTask, openChat }: { summary?: Summary; tasks: AttentionItem[]; command: string; setCommand: (value: string) => void; ask: (event: FormEvent) => void; openTask: (item: AttentionItem) => void; openChat: () => void }) => {
  const primary = tasks[0];
  return <div className="px-4">
    <section className="rounded-[28px] bg-gradient-to-b from-zinc-900 to-zinc-900/70 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.28)] ring-1 ring-inset ring-white/[0.08]"><div className="flex items-center gap-2 text-xs text-zinc-500"><Sparkles className="h-4 w-4 text-primary" />Главное на сегодня</div><div className="mt-4 flex items-start gap-4"><div className="min-w-0 flex-1"><h2 className="text-balance text-[26px] font-semibold leading-8 tracking-[-0.045em]">{primary?.title || 'Новых задач нет'}</h2><p className="mt-2 text-pretty text-sm leading-6 text-zinc-400">{primary?.description || 'По последним загруженным данным решений от вас сейчас не требуется.'}</p></div>{primary?.count ? <b className="rounded-2xl bg-primary/15 px-3 py-2 text-xl tabular-nums text-primary">{primary.count}</b> : <Check className="h-8 w-8 text-emerald-400" />}</div>{primary ? <PrimaryButton onClick={() => openTask(primary)}>Открыть задачу</PrimaryButton> : null}</section>
    <TodayChatEntry command={command} setCommand={setCommand} ask={ask} openChat={openChat} />
    {tasks.slice(1, 3).map((item) => <TaskRow key={item.id || item.title} item={item} onClick={() => openTask(item)} />)}
    <section className="mt-6"><h2 className="text-lg font-semibold tracking-[-0.025em]">Что уже сделано</h2><div className="mt-3 grid grid-cols-2 gap-2">{(summary?.metrics || []).slice(0, 4).map((metric) => <div key={metric.key} className="rounded-[20px] bg-white/[0.035] p-4 ring-1 ring-inset ring-white/[0.06]"><small className="text-zinc-400">{metric.label}</small><b className="mt-1 block text-2xl tabular-nums">{metric.value ?? '—'}</b><span className="mt-1 block truncate text-[10px] text-zinc-700">{metric.source_label || metric.source || 'ЛокалОС'}</span></div>)}</div></section>
  </div>;
};

const Tasks = ({ items, filter, setFilter, openTask, back }: { back: () => void; items: AttentionItem[]; filter: string; setFilter: (value: string) => void; openTask: (item: AttentionItem) => void }) => {
  const { language } = useLanguage();
  const [title, , attention, working, done, noAttention, noWorking, noDone, attentionHint, updateHint] = miniAppTasksCopy[language];
  const visible = items.filter((item) => filter === 'done' ? item.status === 'completed' : filter === 'working' ? item.status === 'in_progress' : item.status === 'needs_attention' || !item.status);
  return <Screen title={title} action={<ScreenBackButton onClick={back} />}><Segments value={filter} setValue={setFilter} options={[['attention', attention], ['working', working], ['done', done]]} />{visible.length ? visible.map((item) => <TaskRow key={item.id || item.title} item={item} onClick={() => openTask(item)} />) : <Empty icon={ClipboardCheck} title={filter === 'attention' ? noAttention : filter === 'working' ? noWorking : noDone} text={filter === 'attention' ? attentionHint : updateHint} />}</Screen>;
};

const Reviews = ({ result, summary, status, setStatus, source, setSource, rating, setRating, location, setLocation, selected, setSelected, loading, actionBusy, generate, updateDraft, markPublished, prepareSelected, loadMore, back }: ReviewsProps & { back: () => void }) => {
  const { language } = useLanguage();
  const [title, onMaps, imported, unanswered, drafts, all, filters, sourceLabel, ratingLabel, locationLabel,
    selectedLabel, clear, prepare, empty, emptyHint, more] = miniAppReviewsCopy[language];
  const number = localizedNumberFormat(language);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const metrics = summary?.metrics || [];
  const mapTotal = metrics.find((item) => item.key === 'map_reviews_total' || item.key === 'map')?.value;
  const loadedTotal = result.counts?.total ?? metrics.find((item) => item.key === 'reviews_loaded' || item.key === 'loaded')?.value;
  const toggle = (id: string) => setSelected(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id].slice(0, 5));
  const activeFilters = [source, rating, location].filter(Boolean).length;
  return <Screen title={title} action={<ScreenBackButton onClick={back} />}>
    {mapTotal !== undefined || loadedTotal !== undefined ? <div className="mb-3 grid grid-cols-3 gap-2 rounded-[22px] bg-white/[0.035] p-3 ring-1 ring-inset ring-white/[0.06]"><MetricMini label={onMaps} value={mapTotal} /><MetricMini label={imported} value={loadedTotal} /><MetricMini label={unanswered} value={result.counts?.unanswered} accent /></div> : null}
    <Segments value={status} setValue={(value) => { setSelected([]); setStatus(value); }} options={[[ 'unanswered', `${unanswered} ${number.format(result.counts?.unanswered || 0)}` ], [ 'drafts', `${drafts} ${number.format(result.counts?.drafts || 0)}` ], [ 'all', all ]]} />
    <button type="button" onClick={() => setFiltersOpen((value) => !value)} className="mb-3 flex min-h-11 w-full items-center justify-between rounded-2xl bg-white/[0.035] px-4 text-xs font-semibold text-zinc-400 ring-1 ring-inset ring-white/[0.06] active:scale-[0.96]"><span>{filters}{activeFilters ? ` · ${number.format(activeFilters)}` : ''}</span><ChevronRight className={`h-4 w-4 transition-transform ${filtersOpen ? 'rotate-90' : ''}`} /></button>
    <AnimatePresence initial={false}>{filtersOpen ? <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} className="mb-3 overflow-hidden"><div className="grid grid-cols-2 gap-2 rounded-[22px] bg-white/[0.025] p-3 ring-1 ring-inset ring-white/[0.06]"><FilterSelect all={all} label={sourceLabel} value={source} setValue={setSource} options={(result.filters?.sources || []).map((item) => [item, item])} /><FilterSelect all={all} label={ratingLabel} value={rating} setValue={setRating} options={[1, 2, 3, 4, 5].map((item) => [String(item), `${item} ★`])} /><div className="col-span-2"><FilterSelect all={all} label={locationLabel} value={location} setValue={setLocation} options={(result.filters?.locations || []).map((item) => [item.id, item.name])} /></div></div></motion.div> : null}</AnimatePresence>
    {selected.length ? <div className="sticky top-2 z-10 mb-3 flex min-h-14 items-center gap-3 rounded-[20px] bg-zinc-900/95 px-3 shadow-2xl ring-1 ring-inset ring-primary/25 backdrop-blur-xl"><b className="flex-1 text-sm tabular-nums">{selectedLabel.replace('{n}', number.format(selected.length))}</b><button type="button" onClick={() => setSelected([])} className="min-h-11 px-3 text-xs text-zinc-500">{clear}</button><button type="button" disabled={actionBusy === 'bulk'} onClick={prepareSelected} className="min-h-11 rounded-[14px] bg-primary px-4 text-xs font-semibold disabled:opacity-50">{prepare}</button></div> : null}
    {loading ? <ReviewSkeleton /> : result.items?.length ? result.items.map((review) => <ReviewCard key={review.id} review={review} selected={selected.includes(review.id)} toggle={() => toggle(review.id)} busy={actionBusy === review.id || actionBusy === 'bulk'} generate={generate} updateDraft={updateDraft} markPublished={markPublished} />) : <Empty icon={MessageCircle} title={empty} text={emptyHint} />}
    {result.cursor ? <button onClick={loadMore} className="mt-3 min-h-12 w-full rounded-2xl bg-white/[0.05] text-sm font-semibold ring-1 ring-inset ring-white/[0.07] active:scale-[0.96]">{more}</button> : null}
  </Screen>;
};

const ReviewCard = ({ review, selected, toggle, busy, generate, updateDraft, markPublished }: { review: Review; selected: boolean; toggle: () => void; busy: boolean; generate: (review: Review, confirmed: boolean) => Promise<void>; updateDraft: (review: Review, text: string) => Promise<void>; markPublished: (review: Review) => Promise<void> }) => {
  const { language } = useLanguage();
  const [noDate, deselect, select, guest, noText, published, draft, cancel, edit, copy,
    saving, save, mark, checking, prepare] = miniReviewCardCopy[language];
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(review.reply_draft_text || '');
  useEffect(() => setDraftText(review.reply_draft_text || ''), [review.reply_draft_text]);
  const publishedAt = review.published_at ? new Date(review.published_at) : null;
  const publishedAtLabel = publishedAt && !Number.isNaN(publishedAt.getTime())
    ? publishedAt.toLocaleString(language, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : noDate;
  return <article className={`mb-3 rounded-[24px] p-4 ring-1 ring-inset transition-[background-color,box-shadow] ${selected ? 'bg-primary/[0.075] ring-primary/30' : 'bg-white/[0.04] ring-white/[0.07]'}`}><div className="flex items-start gap-3"><button type="button" aria-label={selected ? deselect : select} aria-pressed={selected} onClick={toggle} className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-sm font-bold active:scale-[0.96] ${selected ? 'bg-primary text-white' : 'bg-amber-400/10 text-amber-300'}`}>{selected ? <Check className="h-5 w-5" /> : review.rating || '—'}</button><div className="min-w-0 flex-1"><b className="block truncate">{review.author_name || guest}</b><small className="block truncate text-zinc-400">{[review.source, review.location_name].filter(Boolean).join(' · ')}</small><small className="mt-1 block text-[11px] font-medium text-zinc-400">{publishedAtLabel}</small></div></div><p className="mt-4 whitespace-pre-wrap text-pretty text-sm leading-6 text-zinc-300">{review.text || noText}</p>{review.response_text ? <ResponseBox label={published} text={review.response_text} /> : review.reply_draft_text ? <div className="mt-4 rounded-[18px] bg-black/20 p-3 ring-1 ring-inset ring-white/[0.06]"><div className="flex min-h-11 items-center justify-between"><small className="font-semibold text-zinc-200">{draft}</small><div className="flex"><button type="button" onClick={() => setEditing((value) => !value)} className="min-h-11 px-3 text-xs font-semibold text-zinc-400">{editing ? cancel : edit}</button><button type="button" aria-label={copy} onClick={() => void navigator.clipboard.writeText(draftText)} className="grid h-11 w-11 place-items-center text-zinc-400 active:scale-[0.96]"><Copy className="h-4 w-4" /></button></div></div>{editing ? <><textarea value={draftText} onChange={(event) => setDraftText(event.target.value)} className="min-h-32 w-full resize-none rounded-2xl bg-white/[0.04] p-3 text-sm leading-6 outline-none ring-1 ring-inset ring-white/[0.07] focus:ring-ring" /><button disabled={busy} onClick={() => void updateDraft(review, draftText)} className="mt-2 min-h-11 w-full rounded-2xl bg-primary text-sm font-semibold disabled:opacity-50">{busy ? saving : save}</button></> : <><p className="text-sm leading-6 text-zinc-300">{draftText}</p><button type="button" disabled={busy} onClick={() => void markPublished(review)} className="mt-3 min-h-11 w-full rounded-2xl bg-white/[0.045] text-xs font-semibold text-zinc-300 ring-1 ring-inset ring-white/[0.07] active:scale-[0.96] disabled:opacity-50">{busy ? saving : mark}</button></>}</div> : <button disabled={busy} onClick={() => void generate(review, false)} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary/12 text-sm font-semibold text-zinc-200 ring-1 ring-inset ring-primary/20 active:scale-[0.96] disabled:opacity-50"><WandSparkles className="h-4 w-4" />{busy ? checking : prepare}</button>}</article>;
};

const ResponseBox = ({ label, text }: { label: string; text: string }) => <div className="mt-4 rounded-[18px] bg-black/20 p-3 ring-1 ring-inset ring-white/[0.06]"><div className="flex items-center justify-between"><small className="font-semibold text-zinc-200">{label}</small><button type="button" aria-label="Скопировать" onClick={() => void navigator.clipboard.writeText(text)} className="grid h-11 w-11 place-items-center text-zinc-400 active:scale-[0.96]"><Copy className="h-4 w-4" /></button></div><p className="text-sm leading-6 text-zinc-300">{text}</p></div>;

const Operator = ({ workContext, financeInput = false, businessId, conversationId, onConversation, sendVoice, messages, busy, actionBusy, command, setCommand, ask, resolveAction, openScreen }: {
  workContext?: 'partner' | 'content_item'; financeInput?: boolean; businessId: string; conversationId: string | null; onConversation: (id: string) => void; sendVoice: (text: string, source?: VoiceSubmission) => Promise<void>;
  messages: OperatorMessage[];
  busy: boolean;
  actionBusy: { actionId: string; decision: OperatorActionDecision } | null;
  command: string;
  setCommand: (value: string) => void;
  ask: (event: FormEvent) => void;
  resolveAction: (actionId: string, decision: OperatorActionDecision) => void;
  openScreen: (screen: string) => void;
}) => {
  const { language } = useLanguage();
  const [, , rejected, approval, reject, confirm, result, waiting, placeholder, send] = miniAppChatCopy[language];
  const [conversation, attachments, suggestedTasks, reviews, listings] = miniAppChatPromptCopy[language];
  const attachmentMenu = useRef<HTMLDetailsElement>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const closeAttachments = () => {
    if (attachmentMenu.current) attachmentMenu.current.open = false;
  };
  const lastMessage = messages.at(-1);
  useEffect(() => {
    const list = messageList.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, lastMessage?.id, lastMessage?.text, busy]);

  const [, , , , , showPost, shortenPost, showEmail, draftEmail] = miniAppChatContextCopy[language];
  const suggestions = workContext === 'content_item' ? [showPost, shortenPost]
    : workContext === 'partner' ? [showEmail, draftEmail]
    : [reviews, listings];

  const [financeTitle, , example, otherMethods, , , photoPrompt, financePlaceholder, reviewTotals] = miniAppFinanceChatCopy[language];
  return <Screen title={workCoherenceCopy(language).chat} subtitle={financeInput ? financeTitle : ''}>
  <div className="miniapp-chat-pattern flex h-[calc(100dvh-14rem)] min-h-56 flex-col">
  {financeInput && <button type="button" className="mb-3 min-h-11 text-sm font-medium underline underline-offset-4" onClick={() => openScreen('finance_import')}>{otherMethods}</button>}
  <div ref={messageList} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]" role="log" aria-label={conversation}>
    <div className="flex min-h-full flex-col justify-end gap-3 pb-3">
    {messages.length ? messages.map((message, index) => {
      const resolving = Boolean(message.action_id && actionBusy?.actionId === message.action_id);
      return <div key={message.id || `${message.role}-${index}`} className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'ml-auto self-end rounded-br-md bg-zinc-800 text-zinc-100' : 'self-start rounded-bl-md border border-white/10 bg-zinc-950/90 text-zinc-100'}`}>
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
        {businessId && message.role === 'operator' && message.id && <OperatorSpeech key={`${businessId}:${message.id}`} businessId={businessId} messageId={message.id} prepare={message.input_type === 'voice'} headers={authOnlyHeaders} />}
        {message.role === 'operator' && message.status === 'rejected' ? <small className="mt-2 flex items-center gap-1 text-[10px] text-zinc-400"><X className="h-3 w-3" />{rejected}</small> : null}
        {message.role === 'operator' && message.status === 'approval_required' && message.action_id ? <div className="mt-3 rounded-[18px] bg-black/20 p-2 ring-1 ring-inset ring-amber-300/15">
          <div className="flex items-center gap-2 px-1 pb-2 text-[11px] leading-4 text-amber-200/80"><ShieldCheck className="h-4 w-4 shrink-0" />{approval}</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={Boolean(actionBusy)} onClick={() => resolveAction(message.action_id || '', 'reject')} className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-white/[0.055] px-3 text-xs font-semibold text-zinc-300 ring-1 ring-inset ring-white/[0.08] transition-[background-color,transform] active:scale-[0.96] disabled:opacity-50 disabled:active:scale-100">{resolving && actionBusy?.decision === 'reject' ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <X className="h-4 w-4" />}{reject}</button>
            <button type="button" disabled={Boolean(actionBusy)} onClick={() => resolveAction(message.action_id || '', 'confirm')} className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-primary px-3 text-xs font-semibold text-white transition-[filter,transform] active:scale-[0.96] disabled:opacity-50 disabled:active:scale-100">{resolving && actionBusy?.decision === 'confirm' ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check className="h-4 w-4" />}{confirm}</button>
          </div>
          {message.action_error ? <p role="alert" className="mt-2 px-1 text-pretty text-[11px] leading-4 text-red-300">{message.action_error}</p> : null}
        </div> : null}
        {message.role === 'operator' && message.screen ? <button type="button" onClick={() => openScreen(message.screen || 'tasks')} className="mt-3 min-h-11 w-full rounded-[14px] bg-white/[0.05] text-xs font-semibold text-zinc-200 ring-1 ring-inset ring-white/[0.07] transition-[background-color,transform] active:scale-[0.96]">{result}</button> : null}
      </div>;
    }) : null}
    {busy && <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />{waiting}</div>}
    </div>
  </div>
  <div className="z-10 shrink-0 bg-zinc-950 pb-1 pt-2">
    <div className="miniapp-bronze-field relative flex items-center gap-1 rounded-2xl border p-1">
      {businessId && <details ref={attachmentMenu} className="group">
        <summary aria-label={attachments} className="grid size-11 cursor-pointer list-none place-items-center rounded-xl text-muted-foreground hover:bg-white/10 focus-visible:outline focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <span className="sr-only">{attachments}</span><span className="grid size-6 place-items-center rounded-full border border-current text-lg leading-none group-open:rotate-45" aria-hidden="true">+</span>
        </summary>
        <div className="absolute inset-x-0 bottom-full mb-2 max-h-[45dvh] space-y-2 overflow-auto rounded-2xl border border-white/15 bg-zinc-950 p-3 shadow-xl">
        <OperatorVoiceInput key={businessId} businessId={businessId} channel={miniAppChannel()} conversationId={conversationId} onSubmit={(text, source) => { closeAttachments(); return sendVoice(text, source); }} disabled={busy} headers={authOnlyHeaders} />
        <OperatorWorkdayInput key={`inputs:${businessId}`} businessId={businessId} channel={miniAppChannel()} conversationId={conversationId} disabled={busy} headers={authOnlyHeaders} onConversation={id => { closeAttachments(); onConversation(id); if (financeInput && !command.trim()) setCommand(photoPrompt); }} />
        </div>
      </details>}
      <form onSubmit={event => { closeAttachments(); ask(event); }} className="flex min-w-0 flex-1 gap-1">
        <input id="miniapp-chat-input" aria-label={financeInput ? financePlaceholder : placeholder} value={command} onChange={(event) => setCommand(event.target.value)} placeholder={financeInput ? financePlaceholder : placeholder} className="min-h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-base text-zinc-100 placeholder:text-stone-400 focus-visible:outline focus-visible:outline-amber-300" />
        <button aria-label={financeInput ? reviewTotals : send} disabled={busy || !command.trim()} className="grid size-11 shrink-0 place-items-center rounded-xl text-zinc-100 hover:bg-white/10 disabled:opacity-40 focus-visible:outline focus-visible:outline-ring"><Send aria-hidden="true" className="size-4" /></button>
      </form>
    </div>
    {!messages.length && !busy && (financeInput ? <p className="px-2 pt-2 text-xs text-muted-foreground">{example}</p> :
      <div aria-label={suggestedTasks} role="region" className="flex flex-wrap gap-x-3 px-2">{suggestions.map(suggestion =>
        <button key={suggestion} type="button" className="min-h-11 text-left text-xs text-muted-foreground hover:underline focus-visible:outline focus-visible:outline-ring" onClick={() => {
          setCommand(suggestion);
          document.getElementById('miniapp-chat-input')?.focus();
        }}>{suggestion}</button>)}</div>)}
  </div>
  </div>
  </Screen>;
};

const billingHref = (language: Language, item?: NavigationItem) => {
  const target = item?.billing_url || '/dashboard/profile?focus=subscription#subscription';
  const [base, fragment] = target.split('#', 2);
  const [path, search] = base.split('?', 2);
  const params = new URLSearchParams(search);
  const returnParams = new URLSearchParams({ screen: item?.key || 'today' });
  params.set('return_to', urlWithLanguage(miniAppPath(), returnParams.toString(), '', language));
  return urlWithLanguage(path, params.toString(), fragment ? `#${fragment}` : '', language);
};

const useMiniPaywallCopy = (item?: NavigationItem) => {
  const { language } = useLanguage();
  const [required, preview, fallbackDescription, choose, close, maps, acquisition, management] = miniAppPaywallCopy[language];
  const plan = item?.required_tier === 'starter' ? maps : item?.required_tier === 'professional' ? acquisition : management;
  return {
    title: required.replace('{plan}', plan),
    preview,
    description: (language === 'ru' ? item?.reason : undefined) || fallbackDescription,
    choose,
    close,
    href: billingHref(language, item),
  };
};

const SubscriptionPaywall = ({ item, close }: { item: NavigationItem; close: () => void }) => {
  const copy = useMiniPaywallCopy(item);
  return <div className="fixed inset-0 z-50 flex items-end bg-black/70 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={copy.title}><div className="w-full rounded-[28px] bg-zinc-900 p-5 shadow-2xl ring-1 ring-inset ring-white/[0.08]"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.08] text-zinc-200"><CreditCard className="h-5 w-5" /></span><h2 className="mt-4 text-xl font-semibold">{copy.title}</h2><p className="mt-2 text-sm leading-6 text-zinc-400">{copy.description}</p><a href={copy.href} className="mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl bg-primary px-4 text-sm font-semibold text-white transition-transform duration-150 active:scale-[0.96]">{copy.choose}</a><button type="button" onClick={close} className="mt-2 min-h-12 w-full rounded-2xl bg-white/[0.04] text-sm font-semibold text-zinc-400 transition-transform duration-150 active:scale-[0.96]">{copy.close}</button></div></div>;
};

const LockedModulePreview = ({ item }: { item?: NavigationItem }) => {
  const copy = useMiniPaywallCopy(item);
  return <section className="overflow-hidden rounded-[24px] bg-gradient-to-b from-primary/[0.10] to-white/[0.035] p-5 shadow-[0_18px_54px_rgba(0,0,0,0.24),0_0_0_1px_rgba(255,92,51,0.14)]"><h2 className="text-balance text-lg font-semibold">{copy.title}</h2><p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground">{copy.description}</p><a href={copy.href} className="mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl bg-primary px-4 text-center text-sm font-semibold text-white shadow-[0_12px_32px_rgba(255,92,51,0.22)] transition-transform duration-150 active:scale-[0.96]">{copy.choose}</a></section>;
};

const More = ({ navigation, onOpen, openProgress, onLocked, restartTour, scope, back }: { back: () => void; navigation: NavigationItem[]; onOpen: (key: string) => void; openProgress: () => void; onLocked: (item: NavigationItem) => void; restartTour: () => void; scope?: { kind?: string; id?: string } | null }) => {
  const { language } = useLanguage(); const copy = workNavigationCopy(language);
  return <Screen title={copy.label('more')} action={<ScreenBackButton onClick={back} />}>
    <GrowthNavigation navigation={navigation} onOpen={onOpen} onOpenProgress={openProgress} onLocked={onLocked} onRestartTour={restartTour} language={language} scope={scope} />
  </Screen>;
};

const UtilityMenu = ({ navigation, onOpen, scope }: { navigation: NavigationItem[]; onOpen: (key: string) => void; scope?: { kind?: string; id?: string } | null }) => {
  const { language } = useLanguage();
  const copy = workNavigationCopy(language);
  const mapTools = navigation.filter(item => ['reviews', 'services'].includes(item.key) && item.status !== 'hidden');
  const tasks = navigation.find(item => item.key === 'tasks' && item.status !== 'hidden');
  const params = new URLSearchParams();
  if (scope?.id) {
    params.set('business_id', scope.id);
    params.set('scope_type', scope.kind || 'business');
  }
  const [readOnly, limited, settings, chooseBusiness] = miniAppMenuCopy[language];
  const [, , services] = miniAppModuleCopy[language];
  const rowClass = 'flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium hover:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring';
  return <Screen title={copy.menu}><div className="space-y-5">
    {(['directions', 'control', 'service'] satisfies Array<(typeof workDestinations)[number]['group']>).map(group => (
      <section key={group}>
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">{copy.groups[group]}</h2>
        <div className="divide-y divide-white/[0.07] rounded-2xl bg-white/[0.04] ring-1 ring-inset ring-white/[0.08]">
          {group === 'control' && tasks && <button type="button" className={rowClass} onClick={() => onOpen(tasks.key)}>{miniAppTasksCopy[language][0]}<ChevronRight aria-hidden="true" className="ml-auto h-4 w-4 text-muted-foreground" /></button>}
          {workDestinations.filter(destination => destination.group === group && destination.id !== 'progress').map(destination => {
            const item = navigation.find(entry => entry.key === destination.mobileKey && entry.status !== 'hidden');
            const local = Boolean(item) || destination.id === 'more';
            const label = destination.id === 'maps' && language === 'ru' ? 'Карты' : copy.label(destination.id);
            const reason = !item?.reason ? '' : language === 'ru' ? item.reason
              : item.key === 'settings' ? (item.status === 'read_only' ? chooseBusiness : settings)
              : item.status === 'read_only' ? readOnly
              : item.available_actions?.includes('shortlist') ? limited : '';
            const row = <><span className="min-w-0 flex-1">{label}{reason && <small className="mt-1 block text-muted-foreground">{reason}</small>}</span>{!local && <small className="shrink-0 text-muted-foreground">{workCoherenceCopy(language).openWeb}</small>}<ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" /></>;
            return <Fragment key={destination.id}>
              {local ? <button type="button" className={rowClass} onClick={() => onOpen(destination.mobileKey)}>{row}</button> : <a className={rowClass} href={urlWithLanguage(destination.path, params.toString(), '', language)}>{row}</a>}
              {destination.id === 'maps' && mapTools.map(tool => <button key={tool.key} type="button" className={rowClass} onClick={() => onOpen(tool.key)}>{tool.key === 'reviews' ? miniAppReviewsCopy[language][0] : services}<ChevronRight aria-hidden="true" className="ml-auto h-4 w-4 text-muted-foreground" /></button>)}
            </Fragment>;
          })}
        </div>
      </section>
    ))}
  </div></Screen>;
};

const moduleNames: Record<string, string> = {
  client_handoffs: 'Сообщения клиентов',
  progress: 'Результаты',
  cards: 'Карты',
  content: 'Контент',
  services: 'Услуги',
  business_knowledge: 'Знания о бизнесе',
  work_journal: 'Планёрка и журнал',
  finance: 'Финансы',
  finance_import: 'Внести показатели',
  analytics: 'Финансы',
  partnerships: 'Партнёрства',
  company: 'Моя компания',
  companies: 'Компании',
  agents: 'Работа ЛокалОС',
  settings: 'Настройки и подключения',
  diagnostics: 'Диагностика',
  community_sources: 'Источники ленты',
  influencers: 'Инфлюенсеры',
};

const ModuleScreen = ({ settingsConnections, handoffReopenRevision, focusNewsDraftId, onContentEditingChange, journalInitialView, module, focusItemId, scope, access, data, loading, progressData, progressLoading, saving, actionBusy, saveNotifications, updateService, generateContentDraft, updateContentItem, discussContent, discussPartner, reload, openTarget, track, trackProduct, openTasks, requestCrm, back }: ModuleScreenProps) => {
  const { language } = useLanguage();
  const destination = workDestinations.find(item => item.mobileKey === module);
  const settingsLabels = miniAppSettingsLabels[language];
  const screenTitles: Record<string, string> = {
    client_handoffs: settingsLabels[7],
    business_knowledge: settingsLabels[8],
    companies: settingsLabels[9],
    community_sources: communityFeedMobileCopy[language][0],
    analytics: workNavigationCopy(language).label('finance'),
  };
  const [settingsHint, cardsHint, services, servicesHint, financeImport, financeImportHint] = miniAppModuleCopy[language];
  const hints: Record<string, string> = {settings: settingsHint, cards: cardsHint, services: servicesHint, finance_import: financeImportHint};
  const localizedTitle = module === 'services' ? services : module === 'finance_import' ? financeImport : screenTitles[module];
  const title = localizedTitle || (module === 'cards' && language === 'ru' ? moduleNames.cards : destination ? workNavigationCopy(language).label(destination.id) : moduleNames[module] || workNavigationCopy(language).menu);
  return <Screen title={title} subtitle={hints[module]} action={<ScreenBackButton onClick={back} />}>
    {module === 'company' && (scope?.kind==='business'||scope?.kind==='network') && <button type="button" onClick={()=>openTarget('business_knowledge')} className="mb-4 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-input p-4 text-start focus-visible:ring-2 focus-visible:ring-ring"><span>{settingsLabels[8]}</span><ChevronRight className="h-4 w-4 shrink-0 rtl:rotate-180" /></button>}
    {module === 'client_handoffs' ? (scope?.kind==='business'?<ClientHandoffInbox key={scope.id+':'+focusItemId} businessId={scope.id} initialConversationId={focusItemId} reopenRevision={handoffReopenRevision} headers={authOnlyHeaders}/>:<Empty icon={MessageCircle} title={settingsLabels[5]} text={settingsLabels[6]}/>) : module === 'companies' || module === 'company' ? <CompaniesMobileModule businessId={module === 'company' && scope?.kind === 'business' ? scope.id : null} /> : module === 'community_sources' ? <CommunitySourcesMobileModule businessId={scope?.kind === 'business' ? scope.id : null} /> : module === 'influencers' ? <InfluencersMobileModule scope={scope} focusItemId={focusItemId} /> : module === 'partnerships' ? <PartnershipsMobileModule scope={scope} focusItemId={focusItemId} onDiscuss={lead => discussPartner?.({id:lead.id,title:lead.name,business_id:scope?.id || undefined,updated_at:lead.updated_at})} openBusiness={id => openTarget('partnerships', { kind: 'business', id })} /> : access?.status === 'read_only' || data.status === 'payment_required' ? <LockedModulePreview item={access || data.access} /> : module === 'progress' ? <ProgressMobileModule data={progressData} loading={progressLoading} openTarget={openTarget} track={track} trackProduct={trackProduct} /> : loading ? <ReviewSkeleton /> : module === 'settings' ? <div className="space-y-5">
      <section aria-labelledby="mini-notifications-title">
        <h2 id="mini-notifications-title" className="mb-3 text-lg font-semibold">{settingsLabels[0]}</h2>
        {miniAppPlatform() === 'max' && !isPreview() && <MaxNotificationDelivery />}
        <NotificationSettings preferences={data.preferences || {}} saving={saving} save={saveNotifications} />
      </section>
      {settingsConnections && <details className="rounded-2xl bg-white/[0.04] ring-1 ring-inset ring-white/[0.07]">
        <summary className="min-h-12 cursor-pointer px-4 py-3 text-sm font-medium">{settingsLabels[1]}</summary>
        <div className="space-y-3 px-4 pb-4">{settingsConnections}</div>
      </details>}
    </div> : module === 'cards' ? <CardsModule scope={scope} items={data.items || []} reload={reload} /> : module === 'content' && focusNewsDraftId ? <SavedPostDraft draftId={focusNewsDraftId} scope={scope} language={language} /> : module === 'content' ? <ContentModule onEditingChange={onContentEditingChange} key={`${scope?.kind}:${scope?.id}`} focusItemId={focusItemId} scope={scope} items={data.items || []} filters={data.filters} busy={actionBusy} generate={generateContentDraft} update={updateContentItem} reload={reload} onDiscuss={discussContent} openKnowledge={() => openTarget('business_knowledge')} /> : module === 'services' ? <ServicesModule focusItemId={focusItemId} scope={scope} items={data.items || []} busy={actionBusy} update={updateService} reload={reload} /> : module === 'business_knowledge' ? <BusinessKnowledge embedded focusRecordId={focusItemId} headers={authOnlyHeaders} scope={scope?.kind==='business'||scope?.kind==='network'?{type:scope.kind,id:scope.id}:null} onBusinessChange={id=>openTarget('business_knowledge',{kind:'business',id})} /> : module === 'work_journal' ? <WorkJournal key={`${scope?.id}:${journalInitialView}`} initialView={journalInitialView} embedded businessId={scope?.kind === 'business' ? scope.id : null} headers={authOnlyHeaders} /> : module === 'finance' || module === 'finance_import' ? <FinanceModule scope={scope} items={data.items || []} reload={reload} openTasks={openTasks} requestCrm={requestCrm} initialSection={module === 'finance_import' ? 'import' : 'overview'} trackProduct={trackProduct} openChat={() => openTarget('finance_chat')} /> : module === 'agents' ? <AgentsMobileModule items={data.items || []} scope={scope} reload={reload} canRun={Boolean(data.available_actions?.some((action) => action.key === 'agents.run'))} canManage={Boolean(data.available_actions?.some((action) => action.key === 'agents.lifecycle'))} /> : module === 'diagnostics' ? <DiagnosticsMobileModule items={data.items || []} scope={scope} reload={reload} /> : module === 'analytics' ? <AnalyticsModule items={data.items || []} /> : <ModuleUnavailable />}
  </Screen>;
};

const ServicesModule = ({ focusItemId, scope, items, busy, update, reload }: { focusItemId?: string; scope?: MobileScope; items: ModuleItem[]; busy: string; update: (item: ModuleItem, values: { name: string; description: string; price: string; category: string }) => Promise<void>; reload: () => Promise<void> }) => {
  const { language } = useLanguage();
  const copy = miniAppServicesCopy[language];
  const actions = miniAppServiceActionsCopy[language];
  const number = new Intl.NumberFormat(language);
  const [editing, setEditing] = useState('');
  const [analysis, setAnalysis] = useState<(MobileActionPreview & { mode: string; service_count?: number }) | null>(null);
  const [running, setRunning] = useState('');
  const [error, setError] = useState('');
  const [itemPreview, setItemPreview] = useState<MobileActionPreview | null>(null);
  useEffect(() => {
    if (!focusItemId || !items.some((item) => item.id === focusItemId)) return;
    setEditing(focusItemId);
    window.requestAnimationFrame(() => document.getElementById(`service-item-${focusItemId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, [focusItemId, items]);
  const run = async (mode: string, confirmed = false) => { setRunning(mode); try { if (confirmed) { if (!analysis?.action_id) throw new Error('Проверка устарела. Подготовьте её заново.'); await fetch(`/api/operator/mobile/actions/${analysis.action_id}/confirm`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null }) }).then(readJson); setAnalysis(null); await reload(); } else { const result = await fetch('/api/operator/mobile/actions/preview', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, capability: `services.${mode}`, input: { business_id: scope?.kind === 'business' ? scope.id : null, request_id: window.crypto.randomUUID() } }) }).then(readJson<{ preview?: MobileActionPreview }>); if (!result.preview?.action_id) throw new Error('Не удалось подготовить проверку.'); setAnalysis({ mode, ...result.preview, service_count: result.preview.objects?.length || 0 }); } setError(''); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : actions.failed); } finally { setRunning(''); } };
  const changeActiveState = async (item: ModuleItem) => { if (!item.id) return; setRunning(item.id); try { const capability = item.status === 'archived' ? 'services.restore' : 'services.archive'; const result = await fetch('/api/operator/mobile/actions/preview', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, capability, input: { service_id: item.id } }) }).then(readJson<{ preview?: MobileActionPreview }>); setItemPreview(result.preview || null); setError(''); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : actions.stateFailed); } finally { setRunning(''); } };
  const confirmActiveState = async () => { if (!itemPreview?.action_id) return; setRunning(itemPreview.action_id); try { await confirmMobileAction(itemPreview.action_id, scope); setItemPreview(null); await reload(); setError(''); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : actions.stateFailed); } finally { setRunning(''); } };
  return <div><div className="mb-3 grid grid-cols-2 gap-2"><button type="button" disabled={Boolean(running) || scope?.kind !== 'business'} onClick={() => void run('optimize')} className="min-h-20 rounded-[20px] bg-primary/[0.1] p-3 text-left ring-1 ring-inset ring-primary/20 active:scale-[0.96] disabled:opacity-45"><WandSparkles className="h-5 w-5 text-zinc-200" /><b className="mt-2 block text-xs">{copy.optimize}</b><small className="mt-1 block text-[10px] leading-4 text-zinc-400">{copy.names}</small></button><button type="button" disabled={Boolean(running) || scope?.kind !== 'business'} onClick={() => void run('compress')} className="min-h-20 rounded-[20px] bg-white/[0.04] p-3 text-left ring-1 ring-inset ring-white/[0.07] active:scale-[0.96] disabled:opacity-45"><PackageCheck className="h-5 w-5 text-zinc-200" /><b className="mt-2 block text-xs">{copy.compress}</b><small className="mt-1 block text-[10px] leading-4 text-zinc-400">{copy.duplicates}</small></button></div>{scope?.kind !== 'business' ? <p className="mb-3 text-xs text-zinc-400">{copy.pickLocation}</p> : null}{error ? <InlineError text={error} /> : null}{analysis ? <section className="mb-3 rounded-[22px] bg-zinc-900 p-4 ring-1 ring-inset ring-primary/25"><b className="text-sm">{analysis.mode === 'compress' ? actions.compressTitle : actions.optimizeTitle}</b><p className="mt-2 text-xs leading-5 text-zinc-400">{analysis.mode === 'compress' ? actions.compressSummary.replace('{before}', number.format(analysis.analysis?.before_count ?? items.length)).replace('{after}', number.format(analysis.analysis?.after_count ?? items.length)) : actions.optimizeSummary.replace('{count}', number.format(analysis.service_count ?? items.length)).replace('{credits}', number.format(analysis.estimated_credits ?? 0))}</p><p className="mt-2 text-[11px] text-zinc-400">{actions.localOnly}</p><div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => setAnalysis(null)} className="min-h-11 rounded-[14px] bg-white/[0.05] text-xs font-semibold ring-1 ring-inset ring-white/[0.07]">{miniReviewPreviewCopy[language][6]}</button><button type="button" disabled={Boolean(running)} onClick={() => void run(analysis.mode, true)} className="min-h-11 rounded-[14px] bg-primary text-xs font-semibold">{running ? actions.working : cardCompressionCopy[language][7]}</button></div></section> : null}{items.length ? <div className="space-y-2">{items.map((item) => <ServiceItemCard key={item.id} item={item} editing={editing === item.id} busy={busy === item.id || running === item.id} setEditing={() => setEditing(editing === item.id ? '' : item.id || '')} update={async (values) => { await update(item, values); setEditing(''); }} changeActive={() => void changeActiveState(item)} />)}</div> : <Empty icon={LayoutGrid} title={copy.empty} text={copy.emptyHelp} />}<ActionPreviewSheet preview={itemPreview} busy={Boolean(running)} serviceLanguage={language} error={error || undefined} onCancel={() => setItemPreview(null)} onConfirm={() => void confirmActiveState()} /></div>;
};

const ServiceItemCard = ({ item, editing, busy, setEditing, update, changeActive }: { item: ModuleItem; editing: boolean; busy: boolean; setEditing: () => void; update: (values: { name: string; description: string; price: string; category: string }) => Promise<void>; changeActive: () => void }) => {
  const { language } = useLanguage();
  const copy = miniAppServicesCopy[language];
  const updatedLabel = cardServiceDetailCopy[language][2];
  const updated = item.updated_at ? new Date(item.updated_at) : null;
  const formattedUpdate = updated && Number.isFinite(updated.getTime())
    ? `${updatedLabel} ${updated.toLocaleString(language, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`
    : copy.notUpdated;
  const provider = item.source ? providerName(item.source) : '';
  const providerLabel = language === 'ru' ? provider : provider === 'Яндекс' ? 'Yandex' : provider === '2ГИС' ? '2GIS' : provider;
  const [name, setName] = useState(item.title || '');
  const [description, setDescription] = useState(item.subtitle || '');
  const [price, setPrice] = useState(item.price || '');
  const [category, setCategory] = useState(item.category || '');
  return <article id={`service-item-${item.id || ''}`} className={`scroll-mt-24 rounded-[22px] p-4 ring-1 ring-inset ${item.status === 'archived' ? 'bg-white/[0.02] opacity-70 ring-white/[0.05]' : 'bg-white/[0.04] ring-white/[0.07]'}`}><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><b className="block text-sm leading-5">{item.title}</b><small className="mt-1 block truncate text-zinc-400">{[item.business_name, item.category].filter(Boolean).join(' · ')}</small><small className="mt-1 block text-[10px] text-zinc-700">{providerLabel ? copy.imported.replace('{source}', providerLabel) : copy.added} · {formattedUpdate}</small></div><StatusPill value={item.status} label={item.status === 'active' ? copy.active : item.status === 'archived' ? copy.archived : undefined} /></div>{editing ? <div className="mt-4 space-y-2"><input value={name} onChange={(event) => setName(event.target.value)} aria-label={copy.name} className="min-h-11 w-full rounded-[14px] bg-black/20 px-3 text-sm outline-none ring-1 ring-inset ring-white/[0.07] focus:ring-ring" /><div className="grid grid-cols-2 gap-2"><input value={category} onChange={(event) => setCategory(event.target.value)} aria-label={copy.categoryLabel} placeholder={copy.category} className="min-h-11 min-w-0 rounded-[14px] bg-black/20 px-3 text-sm outline-none ring-1 ring-inset ring-white/[0.07]" /><input value={price} onChange={(event) => setPrice(event.target.value)} aria-label={copy.priceLabel} placeholder={copy.price} className="min-h-11 min-w-0 rounded-[14px] bg-black/20 px-3 text-sm outline-none ring-1 ring-inset ring-white/[0.07]" /></div><textarea value={description} onChange={(event) => setDescription(event.target.value)} aria-label={copy.description} rows={4} className="w-full rounded-[14px] bg-black/20 p-3 text-sm leading-6 outline-none ring-1 ring-inset ring-white/[0.07] focus:ring-ring" /><button type="button" disabled={busy} onClick={() => void update({ name, description, price, category })} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-primary text-xs font-semibold active:scale-[0.96] disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check className="h-4 w-4" />}{copy.save}</button></div> : <><p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-zinc-400">{item.subtitle}</p><div className="mt-3 flex items-center justify-between"><b className="text-sm tabular-nums text-zinc-200">{item.price || copy.noPrice}</b><div className="flex gap-1"><button type="button" disabled={busy} onClick={changeActive} className="min-h-11 rounded-[14px] px-3 text-xs font-semibold text-zinc-400 transition-transform active:scale-[0.96] disabled:opacity-50">{item.status === 'archived' ? copy.restore : copy.archive}</button>{item.status !== 'archived' ? <button type="button" onClick={setEditing} className="flex min-h-11 items-center gap-2 rounded-[14px] bg-white/[0.055] px-3 text-xs font-semibold ring-1 ring-inset ring-white/[0.08] active:scale-[0.96]"><Pencil className="h-4 w-4" />{copy.edit}</button> : null}</div></div></>}</article>;
};

const ModuleUnavailable = () => {
  const { language } = useLanguage();
  const [, , , title, text] = miniAppSettingsLabels[language];
  return <Empty icon={CircleEllipsis} title={title} text={text} />;
};

const NotificationSettings = ({ preferences, saving, save }: { preferences: NotificationPreferences; saving: boolean; save: (preferences: NotificationPreferences) => Promise<void> }) => {
  const { language } = useLanguage();
  const [digest, digestHint, publications, publicationsHint, finance, financeHint, reviews, reviewsHint,
    tasks, tasksHint, errors, errorsHint, results, resultsHint, leadDays, time, fullPack, delivery,
    savingLabel, saveLabel] = miniAppNotificationCopy[language];
  const [value, setValue] = useState<NotificationPreferences>(preferences);
  useEffect(() => setValue(preferences), [preferences]);
  const rows: Array<[keyof NotificationPreferences, string, string]> = [
    ['daily_digest', digest, digestHint], ['content_publications', publications, publicationsHint],
    ['finance_rhythm', finance, financeHint], ['reviews', reviews, reviewsHint],
    ['tasks', tasks, tasksHint], ['errors', errors, errorsHint], ['agent_results', results, resultsHint],
  ];
  return <div><div className="space-y-2">{rows.map(([key, title, description]) => <label key={key} className="flex min-h-16 items-center gap-3 rounded-[20px] bg-white/[0.04] px-4 ring-1 ring-inset ring-white/[0.07]"><span className="min-w-0 flex-1"><b className="block text-sm">{title}</b><small className="mt-1 block text-zinc-400">{description}</small></span><input type="checkbox" checked={Boolean(value[key])} onChange={(event) => setValue((current) => ({ ...current, [key]: event.target.checked }))} className="h-6 w-6 accent-primary" /></label>)}</div>{value.content_publications && <div className="mt-3 space-y-3 rounded-[20px] bg-white/[0.04] p-4">
    <label className="block text-sm">{leadDays}<input type="number" min={0} max={7} value={value.content_publications_lead_days ?? 0} onChange={event => setValue(current => ({ ...current, content_publications_lead_days: Number(event.target.value) }))} className="mt-2 min-h-11 w-full rounded-[14px] bg-black/20 px-3" /></label>
    <label className="block text-sm">{time}<input type="time" value={value.content_publications_time || ''} onChange={event => setValue(current => ({ ...current, content_publications_time: event.target.value }))} className="mt-2 min-h-11 w-full rounded-[14px] bg-black/20 px-3" /></label>
    <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={(value.content_publications_platforms || []).length === 3} onChange={event => setValue(current => ({ ...current, content_publications_platforms: event.target.checked ? ['vk', 'telegram', 'max'] : [] }))} className="h-6 w-6 accent-primary" />{fullPack}</label>
    <p className="text-xs text-zinc-400">{delivery}</p>
  </div>}<button disabled={saving} onClick={() => void save(value)} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-semibold active:scale-[0.96] disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check className="h-4 w-4" />}{saving ? savingLabel : saveLabel}</button></div>;
};

const locationCountLabel = (count: number, language: Language) => {
  if (language !== 'ru') return miniAppScopePickerCopy[language].count.replace('{count}', localizedNumberFormat(language).format(count));
  const remainder100 = count % 100;
  const remainder10 = count % 10;
  if (remainder100 >= 11 && remainder100 <= 14) return `${count} точек`;
  if (remainder10 === 1) return `${count} точка`;
  if (remainder10 >= 2 && remainder10 <= 4) return `${count} точки`;
  return `${count} точек`;
};

export const NetworkScopePicker = ({ network, currentScope, locations, total, nextCursor, search, setSearch, loading, choose, back, loadMore }: { network: NetworkCatalogItem; currentScope?: MobileScope; locations: BusinessCatalogItem[]; total: number; nextCursor?: string | null; search: string; setSearch: (value: string) => void; loading: boolean; choose: (kind: string, id?: string | null) => void; back: () => void; loadMore: () => void }) => {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const copy = miniAppScopePickerCopy[language];
  const currentIsNetwork = currentScope?.kind === 'network' && currentScope.id === network.id;
  const currentIsNetworkLocation = currentScope?.kind === 'business' && currentScope.parent_scope?.id === network.id;
  const displayedTotal = search.trim() ? total : total || network.locations_count || locations.length;
  const networkCount = network.locations_count ?? displayedTotal;
  return <Screen
    title={network.name || copy.network}
    subtitle={copy.intro}
    action={<button type="button" onClick={back} aria-label={copy.back} className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white/[0.05] text-zinc-400 shadow-[0_0_0_1px_rgba(255,255,255,0.07)] transition-[background-color,transform] active:scale-[0.96]"><ArrowLeft className="h-5 w-5 rtl:rotate-180" /></button>}
  >
    <button type="button" onClick={() => void choose('network', network.id)} className={`flex min-h-[76px] w-full items-center gap-3 rounded-[22px] px-4 text-left shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-[background-color,transform] active:scale-[0.96] ${currentIsNetwork ? 'bg-secondary' : 'bg-white/[0.045]'}`}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-secondary text-secondary-foreground"><Network className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1"><b className="block text-sm">{currentIsNetworkLocation ? copy.summaryBack : copy.summary}</b><small className="mt-1 block text-pretty text-muted-foreground">{locationCountLabel(networkCount, language)}</small></span>
      {currentIsNetwork ? <Check className="h-5 w-5 text-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
    </button>
    <div className="mb-3 mt-6 flex items-end justify-between gap-3"><div><h2 className="text-balance text-lg font-semibold">{copy.locations}</h2><p className="mt-1 text-xs text-muted-foreground">{copy.scopeHint}</p></div><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{localizedNumberFormat(language).format(displayedTotal)}</span></div>
    <label className="relative block"><Search className="absolute start-4 top-4 h-4 w-4 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} aria-label={copy.searchLocation} placeholder={copy.searchLocation} className="min-h-12 w-full rounded-2xl bg-white/[0.05] ps-11 pe-4 text-sm outline-none ring-1 ring-inset ring-white/[0.08] placeholder:text-muted-foreground focus:ring-ring" /></label>
    <div className="mt-3 space-y-2">
      {locations.map((item) => <ScopeRow key={item.id} icon={Building2} label={item.name || copy.location} meta={item.address || copy.noAddress} selected={currentScope?.kind === 'business' && currentScope.id === item.id} onClick={() => void choose('business', item.id)} />)}
      {loading ? <div className="space-y-2" aria-label={copy.loading}><div className="h-16 animate-pulse rounded-[20px] bg-white/[0.04] motion-reduce:animate-none" /><div className="h-16 animate-pulse rounded-[20px] bg-white/[0.04] motion-reduce:animate-none" /></div> : null}
      {!loading && !locations.length ? <Empty icon={MapPinned} title={copy.empty} text={search ? copy.emptySearch : copy.emptyNetwork} /> : null}
      {nextCursor ? <button type="button" onClick={loadMore} className="min-h-12 w-full rounded-2xl bg-white/[0.05] text-sm font-semibold text-zinc-300 shadow-[0_0_0_1px_rgba(255,255,255,0.07)] transition-transform active:scale-[0.96]">{copy.more}</button> : null}
    </div>
  </Screen>;
};

const ScopePicker = ({ catalog, search, setSearch, choose, openNetwork, loadMore }: { catalog?: Catalog; search: string; setSearch: (value: string) => void; choose: (kind: string, id?: string | null) => void; openNetwork: (network: NetworkCatalogItem) => void; loadMore: () => void }) => {
  const { language } = useLanguage();
  const copy = miniAppScopePickerCopy[language];
  return <Screen title={copy.chooseTitle} subtitle={copy.chooseHint}><label className="relative block"><Search className="absolute start-4 top-4 h-4 w-4 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} aria-label={copy.searchAll} placeholder={copy.searchAll} className="min-h-12 w-full rounded-2xl bg-white/[0.05] ps-11 pe-4 text-sm outline-none ring-1 ring-inset ring-white/[0.08] placeholder:text-muted-foreground focus:ring-ring" /></label><div className="mt-4 space-y-2">{catalog?.platform ? <ScopeRow icon={ShieldCheck} label={miniAppShellCopy[language][1]} meta={copy.platformHint} onClick={() => void choose('platform')} /> : null}{catalog?.networks?.map((item) => <ScopeRow key={item.id} icon={Network} label={item.name || copy.network} meta={`${locationCountLabel(item.locations_count ?? 0, language)} · ${copy.select}`} onClick={() => openNetwork(item)} />)}{catalog?.businesses?.filter((item) => Boolean(search.trim()) || !item.network_id).map((item) => <ScopeRow key={item.id} icon={Building2} label={item.name || copy.business} meta={[item.network_name, item.address].filter(Boolean).join(' · ') || copy.independent} onClick={() => void choose('business', item.id)} />)}{catalog?.has_more_businesses ? <button type="button" onClick={loadMore} className="min-h-12 w-full rounded-2xl bg-white/[0.05] text-sm font-semibold text-zinc-300 shadow-[0_0_0_1px_rgba(255,255,255,0.07)] transition-transform active:scale-[0.96]">{copy.more}</button> : null}</div></Screen>;
};

const BottomNav = ({ current, setCurrent }: { current: Tab; setCurrent: (tab: Tab) => void }) => {
  const { language } = useLanguage(); const copy = workNavigationCopy(language);
  const activeKey: Tab = current === 'tasks' ? 'today' : current === 'more' || current === 'reviews' || current === 'feed' ? 'menu' : current;
  const items: Array<[Tab, string, typeof Sparkles]> = [['today', copy.label('today'), Sparkles], ['operator', language === 'ru' ? 'Чат' : workCoherenceCopy(language).chat, MessageCircle], ['progress', copy.label('progress'), TrendingUp], ['menu', copy.menu, CircleEllipsis]];
  return <nav aria-label={miniAppShellCopy[language][5]} className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-xl border-t border-white/[0.07] bg-zinc-950/90 px-2 pb-[calc(8px+env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl"><div className="grid grid-cols-4">{items.map(([key, label, Icon]) => <button key={key} type="button" aria-current={activeKey === key ? 'page' : undefined} onClick={() => setCurrent(key)} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-[16px] text-[10px] transition-[color,transform,background-color] duration-150 active:scale-[0.96] focus-visible:outline focus-visible:outline-amber-300 ${activeKey === key ? 'miniapp-bronze-active' : 'text-muted-foreground'}`}><Icon className="h-5 w-5" /><span>{label}</span></button>)}</div></nav>;
};
const PrimaryButton = ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => <button onClick={onClick} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(255,92,51,0.24)] transition-[filter,transform] active:scale-[0.96]">{children}<ChevronRight className="h-4 w-4" /></button>;
const TaskRow = ({ item, onClick }: { item: AttentionItem; onClick: () => void }) => {
  const { language } = useLanguage();
  const task = todaySystemTaskCopy(language, item.id, resolveMobileAttentionScreen(item));
  const reason = describeTodayLocation(language, item.location_attention) || task?.reason || item.description;
  return <button type="button" onClick={onClick} className="mt-2 flex min-h-16 w-full items-center gap-3 rounded-[20px] bg-white/[0.035] px-4 py-3 text-left ring-1 ring-inset ring-white/[0.06] active:scale-[0.98]"><span className={`h-2.5 w-2.5 rounded-full ${item.severity === 'high' ? 'bg-rose-400' : item.severity === 'medium' ? 'bg-amber-400' : 'bg-emerald-400'}`} /><span className="min-w-0 flex-1"><b className="block truncate text-sm">{task?.title || item.title || miniAppTasksCopy[language][0]}</b><small className="mt-1 block truncate text-zinc-400">{reason}</small>{item.progress !== undefined && item.progress !== null ? <span className="mt-2 block h-1 overflow-hidden rounded-full bg-white/[0.06]"><i className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(item.progress, 100))}%` }} /></span> : item.action_unavailable_reason ? <small className="mt-1 block truncate text-amber-300/70">{item.action_unavailable_reason}</small> : null}</span>{item.count ? <b className="tabular-nums text-zinc-400">{localizedNumberFormat(language).format(item.count)}</b> : null}<ChevronRight className="h-4 w-4 text-zinc-700" /></button>;
};
const ScopeRow = ({ icon: Icon, label, meta, selected = false, onClick }: { icon: typeof Star; label: string; meta: string; selected?: boolean; onClick: () => void }) => <button onClick={onClick} className={`flex min-h-16 w-full items-center gap-3 rounded-[20px] px-3 text-left shadow-[0_0_0_1px_rgba(255,255,255,0.07)] transition-[background-color,transform] active:scale-[0.96] ${selected ? 'bg-secondary' : 'bg-white/[0.04]'}`}><span className="grid h-10 w-10 place-items-center rounded-[14px] bg-secondary text-secondary-foreground"><Icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><b className="block truncate text-sm">{label}</b><small className="block truncate text-muted-foreground">{meta}</small></span>{selected ? <Check className="h-4 w-4 text-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}</button>;
const LoadingScreen = ({ slow }: { slow: boolean }) => {
  const { language } = useLanguage();
  const [loading, slowLabel] = miniAppEntryCopy[language];
  return <main className="grid min-h-[100dvh] place-items-center bg-zinc-950 px-8 text-center text-white"><div><span className="relative mx-auto grid h-20 w-20 place-items-center rounded-[26px] bg-zinc-900 ring-1 ring-inset ring-white/[0.08]"><Sparkles className="h-7 w-7 text-zinc-200" /></span><h1 className="mt-6 text-xl font-semibold tracking-[-0.03em]">{loading}</h1>{slow ? <p className="mt-3 text-sm text-zinc-500">{slowLabel}</p> : null}</div></main>;
};
const TelegramGate = () => {
  const { language } = useLanguage();
  const [, , openIn, instructions, max, bot, retry] = miniAppEntryCopy[language];
  return <main className="grid min-h-[100dvh] place-items-center bg-zinc-950 p-6 text-center text-white"><div className="max-w-sm"><MiniAppLogo className="mx-auto h-16 w-auto" /><h1 className="mt-6 text-balance text-2xl font-semibold tracking-[-0.04em]">{openIn.replace('{app}', miniAppLabel())}</h1><p className="mt-3 text-pretty text-sm leading-6 text-zinc-500">{instructions}</p><a href={miniAppPlatform() === "max" ? urlWithLanguage("/dashboard/max", "", "", language) : "https://t.me/LocalOspro_bot"} className="mt-6 flex min-h-12 items-center justify-center rounded-2xl bg-primary px-5 text-sm font-semibold text-white active:scale-[0.96]">{miniAppPlatform() === "max" ? max : bot}</a><button type="button" className="mt-4 min-h-11 text-sm underline" onClick={() => window.location.reload()}>{retry}</button></div></main>;
};

export default TelegramControlWorkspace;
