import { isBranchWorkspacePilot } from '@/lib/branchWorkspacePilot';
import { FunnelHint, type FunnelHintScope, type ListingReviewStage } from '@/components/dashboard/FunnelHint';
import { businessResultHref } from '@/components/operator/businessResultHref';
import { contentAccess, contentPlanOptions } from '@/lib/subscriptionAccess';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { TodayBranchSetup } from './TodayBranchSetup';
import { TodayMapWork, type MapWorkOverview } from './TodayMapWork';
import { registrationWorking, TodayRegistrationMapCheck, type RegistrationMapCheck } from './TodayRegistrationMapCheck';
import { todayPulseCopy, todayRecentResultsCopy, todayWorkCopy } from '@/i18n/todayActivityCopy';
import { workChatRoute, workNavigationCopy } from '@/lib/workNavigation';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { workCard, workTitle } from '@/components/dashboard/TodayWork';
import { ArrowRight, ChevronDown, RefreshCw, Sparkle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';

import type { ControlScope } from '@/components/DashboardLayout';
import { DashboardEmptyState, DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { featureFlags } from '@/config/featureFlags';
import { useLanguage, type Language } from '@/i18n/LanguageContext.logic';
import { fillTodayTemplate, getTodayOperationalCopy, getTodayPageCopy, type TodayPageCopy } from '@/i18n/todayPageCopy';
import { todayWorkActionLabel, todayWorkDescription } from '@/i18n/todayWorkCopy';
import { newAuth } from '@/lib/auth_new';
import { readLeadJourneyToken, resolveStoredLeadJourney } from '@/lib/leadJourney';
import { cn } from '@/lib/utils';
import { todayClarityCopy } from '@/i18n/todayClarityCopy';
import { hasFirstMapCheck, isInternalCreatorGap, isPreparedPost, todayResultHighlights, workSections, workRoute, statusKey, validDate, needsHuman } from './todayWorkModel';
import { localizedFocusAction, localizedGrowthText } from './progressPageCopy';

type DashboardContext = FunnelHintScope & {
  businesses?: Array<NonNullable<FunnelHintScope['currentBusiness']>>;
  controlScope?: ControlScope | null;
  onControlScopeChange?: (scope: ControlScope) => void;
  onBusinessChange?: (businessId: string) => void;
};

import type { Mission, TodayItem, TodayPreference, TodayOverview, PriorityProposal } from './todayWorkModel';

const isScopeAccessError = (error: unknown) => (
  typeof error === 'object'
  && error !== null
  && 'status' in error
  && (error.status === 401 || error.status === 403 || error.status === 404)
);

const screenRoute = (screen?: string) => ({
  cards: '/dashboard/card', reviews: '/dashboard/card?tab=reviews&review_filter=needs_reply', content: '/dashboard/content', services: '/dashboard/card?tab=services', finance: '/dashboard/finance', partnerships: '/dashboard/partnerships', influencers: '/dashboard/influencers', agents: '/dashboard/agents', settings: '/dashboard/settings', average_ticket: '/dashboard/average-ticket', progress: '/dashboard/progress', operator: '/dashboard/operator',
}[screen || ''] || '/dashboard/progress');

const missionRoute = (mission?: Mission | null) => {
  if (mission?.cta_url?.startsWith('/dashboard/')) return mission.cta_url;
  if (mission?.screen === 'content' && mission.item_id && mission.id?.startsWith('content_story_facts:')) {
    const params = new URLSearchParams();
    if (mission.plan_id) params.set('plan_id', mission.plan_id);
    params.set('item_id', mission.item_id);
    params.set('focus', 'story_facts');
    return `/dashboard/content?${params.toString()}`;
  }
  if (mission?.screen) return screenRoute(mission.screen);
  return '/dashboard/progress';
};

const missionCopy = (language: Language, mission: Mission | null | undefined, copy: TodayPageCopy) => {
  if (!mission) return null;
  if (mission.id === 'growth:finance' || mission.title === 'Обновите финансовые данные') {
    return {
      ...mission,
      title: copy.financeTitle,
      reason: copy.financeReason,
      expected_outcome: copy.financeOutcome,
      cta_label: copy.uploadData,
    };
  }
  return {
    ...mission,
    title: localizedFocusAction(language, mission.id, 'title', mission.title),
    reason: localizedFocusAction(language, mission.id, 'reason', mission.reason),
    expected_outcome: localizedFocusAction(language, mission.id, 'outcome', mission.expected_outcome),
    cta_label: localizedFocusAction(language, mission.id, 'cta', mission.cta_label),
  };
};

const analyticsModuleLabels: Record<Language, Record<string, string>> = {
  ru: { sales: 'Продажи и средний чек', services: 'Услуги и допродажи', capacity: 'Загрузка команды' },
  en: { sales: 'Sales and average sale', services: 'Services and upsells', capacity: 'Team capacity' },
  fr: { sales: 'Ventes et panier moyen', services: 'Services et ventes additionnelles', capacity: 'Charge de l’équipe' },
  es: { sales: 'Ventas y ticket medio', services: 'Servicios y ventas adicionales', capacity: 'Ocupación del equipo' },
  el: { sales: 'Πωλήσεις και μέση αξία συναλλαγής', services: 'Υπηρεσίες και πρόσθετες πωλήσεις', capacity: 'Φόρτος ομάδας' },
  de: { sales: 'Umsatz und Durchschnittsbon', services: 'Leistungen und Zusatzverkäufe', capacity: 'Teamauslastung' },
  th: { sales: 'ยอดขายและยอดเฉลี่ย', services: 'บริการและการขายเพิ่ม', capacity: 'ความหนาแน่นของทีม' },
  ar: { sales: 'المبيعات ومتوسط الفاتورة', services: 'الخدمات والمبيعات الإضافية', capacity: 'إشغال الفريق' },
  ha: { sales: 'Tallace-tallace da matsakaicin sayayya', services: 'Ayyuka da ƙarin sayarwa', capacity: 'Yawan aikin ma’aikata' },
  tr: { sales: 'Satışlar ve ortalama sepet', services: 'Hizmetler ve ek satışlar', capacity: 'Ekip kapasitesi' },

  hy: { sales: "Վաճառք և միջին չեկ", services: "Ծառայություններ և հավելյալ վաճառք", capacity: "Թիմի զբաղվածություն" },
  kk: { sales: "Сату және орташа чек", services: "Қызметтер және қосымша сатылым", capacity: "Команданың жұмыс жүктемесі" },};

const analyticsLabel = (language: Language, copy: TodayPageCopy, key?: string, fallback?: string) => {
  if (key === 'trend') return copy.trend;
  if (key && analyticsModuleLabels[language][key]) return analyticsModuleLabels[language][key];
  return fallback || copy.analytics;
};

const analyticsStatus = (copy: TodayPageCopy, status?: string) => {
  if (status === 'ready') return copy.ready;
  if (status === 'available') return copy.updateSummary;
  return copy.uploadSummary;
};

const resultSourceLabel = (copy: TodayPageCopy, source?: string) => {
  if (source === 'Прогресс LocalOS') return copy.resultHistory;
  return source;
};

const readResultVersions = (key: string) => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(stored) ? stored.filter((entry): entry is string => typeof entry === 'string').slice(-80) : [];
  } catch { return []; }
};

const localeByLanguage: Record<Language, string> = { ru: 'ru-RU', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', el: 'el-GR', de: 'de-DE', th: 'th-TH', ar: 'ar', ha: 'ha-NG', tr: 'tr-TR' ,
  hy: 'hy-AM',
  kk: 'kk-KZ',};

const validTimezone = (value?: string) => {
  if (!value) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: value }).format(); return true; } catch { return false; }
};

const formatDate = (language: Language, value?: string | null, timeZone?: string) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  try { return new Intl.DateTimeFormat(localeByLanguage[language], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...(timeZone ? { timeZone, timeZoneName: 'short' } : {}) }).format(date); } catch { return new Intl.DateTimeFormat(localeByLanguage[language], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date); }
};

const flowRoute: Record<TodayPreference['primary_flow'], string> = { overview: '/dashboard/today', content: '/dashboard/content', influencers: '/dashboard/influencers', partnerships: '/dashboard/partnerships', maps: '/dashboard/card', upsells: '/dashboard/average-ticket', automation: '/dashboard/agents' };
const flowOrder: TodayPreference['primary_flow'][] = ['overview', 'content', 'influencers', 'partnerships', 'maps', 'upsells', 'automation'];
const flowLabels: Record<Language, Record<TodayPreference['primary_flow'], string>> = {
  ru: { overview: 'Обзор', content: 'Контент', influencers: 'Инфлюенсеры', partnerships: 'Партнёрства', maps: 'Карты', upsells: 'Допродажи', automation: 'Автоматизация' },
  en: { overview: 'Overview', content: 'Content', influencers: 'Creators', partnerships: 'Partnerships', maps: 'Maps', upsells: 'Upsells', automation: 'Automation' },
  fr: { overview: 'Aperçu', content: 'Contenu', influencers: 'Créateurs', partnerships: 'Partenariats', maps: 'Cartes', upsells: 'Ventes additionnelles', automation: 'Automatisation' },
  es: { overview: 'Resumen', content: 'Contenido', influencers: 'Creadores', partnerships: 'Alianzas', maps: 'Mapas', upsells: 'Ventas adicionales', automation: 'Automatización' },
  el: { overview: 'Επισκόπηση', content: 'Περιεχόμενο', influencers: 'Δημιουργοί', partnerships: 'Συνεργασίες', maps: 'Χάρτες', upsells: 'Πρόσθετες πωλήσεις', automation: 'Αυτοματοποίηση' },
  de: { overview: 'Übersicht', content: 'Inhalte', influencers: 'Creator', partnerships: 'Partnerschaften', maps: 'Karten', upsells: 'Zusatzverkäufe', automation: 'Automatisierung' },
  th: { overview: 'ภาพรวม', content: 'คอนเทนต์', influencers: 'ครีเอเตอร์', partnerships: 'พาร์ทเนอร์', maps: 'แผนที่', upsells: 'การขายเพิ่ม', automation: 'งานอัตโนมัติ' },
  ar: { overview: 'نظرة عامة', content: 'المحتوى', influencers: 'صناع المحتوى', partnerships: 'الشراكات', maps: 'الخرائط', upsells: 'المبيعات الإضافية', automation: 'الأتمتة' },
  ha: { overview: 'Bayani', content: 'Abun ciki', influencers: 'Masu ƙirƙira', partnerships: 'Haɗin gwiwa', maps: 'Taswira', upsells: 'Ƙarin tallace-tallace', automation: 'Aiki ta atomatik' },
  tr: { overview: 'Genel bakış', content: 'İçerik', influencers: 'İçerik üreticileri', partnerships: 'Ortaklıklar', maps: 'Haritalar', upsells: 'Ek satışlar', automation: 'Otomasyon' },

  hy: { overview: "Ընդհանուր ակնարկ", content: "Բովանդակություն", influencers: "Ստեղծողներ", partnerships: "Գործընկերություններ", maps: "Քարտեզներ", upsells: "Հավելյալ վաճառք", automation: "Ավտոմատացում" },
  kk: { overview: "Шолу", content: "Контент", influencers: "Блогерлер", partnerships: "Серіктестік", maps: "Карталар", upsells: "Қосымша сатылым", automation: "Автоматтандыру" },};

export const TodayPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const copy = getTodayPageCopy(language);
  const operationalCopy = getTodayOperationalCopy(language);
  const { currentBusinessId, currentBusiness, businesses, controlScope, onControlScopeChange, onBusinessChange, demoMode, user } = useOutletContext<DashboardContext>();
  const [cachedOverview, setOverview] = useState<TodayOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [accessError, setAccessError] = useState(false);
  const [preferenceSaving, setPreferenceSaving] = useState(false);
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const requestSequence = useRef(0);
  const hintRefresh = useRef(0);
  const preferenceRequestSequence = useRef(0);
  const loadedScope = useRef<string | null>(null);
  const scopeKey = currentBusinessId ? `${controlScope?.kind || 'business'}:${controlScope?.id || currentBusinessId}` : null;
  const viewerId = newAuth.getCurrentUserSync?.()?.id;
  const seenKey = scopeKey && viewerId ? `localos:today-seen:v1:${viewerId}:${scopeKey}` : '';
  const [viewed, setViewed] = useState<{ key: string; versions: string[] }>({ key: '', versions: [] });
  const seenResults = viewed.key === seenKey ? viewed.versions : [];
  const currentScopeKey = useRef(scopeKey);
  currentScopeKey.current = scopeKey;
  // Guard the first render of a new scope, before effects clear cached state.
  const overview = loadedScope.current === scopeKey ? cachedOverview : null;
  const focusNewCheck = useRef(false);
  const registrationCheck = controlScope?.kind !== 'network' ? overview?.registration_map_check : null;

  const checkingRegistration = registrationWorking(registrationCheck);
  const loadOverview = useLatestCallback((refreshHint: boolean) => {
    const requestId = requestSequence.current + 1;
    requestSequence.current = requestId;
    if (refreshHint) hintRefresh.current = requestId;
    const requestedScopeKey = scopeKey;
    if (!currentBusinessId) {
      setOverview(null);
      loadedScope.current = null;
      setLoading(false);
      return;
    }
    if (loadedScope.current !== scopeKey) {
      setOverview(null);
      loadedScope.current = scopeKey;
    }
    setLoading(true);
    setError(false);
    setAccessError(false);
    const params = new URLSearchParams({ scope_type: controlScope?.kind || 'business', scope_id: controlScope?.id || currentBusinessId });
    let request: Promise<TodayOverview>;
    try {
      request = newAuth.makeRequest(`/operator/today?${params.toString()}`, { method: 'GET' });
    } catch (requestError) {
      if (isScopeAccessError(requestError)) { setOverview(null); setAccessError(true); }
      if (requestSequence.current === requestId) {
        setError(true);
        setLoading(false);
      }
      return;
    }
    void request
      .then((data: TodayOverview) => {
        if (requestSequence.current === requestId && currentScopeKey.current === requestedScopeKey) {
          setOverview(current => {
            const currentCheck = current?.registration_map_check;
            const nextCheck = data.registration_map_check;
            return currentCheck && nextCheck?.id === currentCheck.id
              && Date.parse(currentCheck.updated_at) > Date.parse(nextCheck.updated_at)
              ? { ...data, registration_map_check: currentCheck } : data;
          });
        }
      })
      .catch((requestError: unknown) => {
        // Keep the last confirmed summary visible during a transient refresh error.
        if (requestSequence.current === requestId && currentScopeKey.current === requestedScopeKey) {
          if (isScopeAccessError(requestError)) { setOverview(null); setAccessError(true); }
          setError(true);
        }
      })
      .finally(() => {
        if (requestSequence.current === requestId && currentScopeKey.current === requestedScopeKey) setLoading(false);
      });
  });

  const load = useLatestCallback(() => loadOverview(true));
  useEffect(() => { load(); }, [currentBusinessId, controlScope?.id, controlScope?.kind, load]);

  const updateRegistrationCheck = useLatestCallback((check: RegistrationMapCheck | null, requestedScopeKey: string | null) => {
    if (currentScopeKey.current !== requestedScopeKey || loadedScope.current !== requestedScopeKey) return;
    setOverview(current => current ? { ...current, registration_map_check: check } : current);
  });

  useEffect(() => {
    if (!currentBusinessId || !checkingRegistration) return;
    const controller = new AbortController();
    const requestedScopeKey = scopeKey;
    const url = `/operator/today/registration-map-check?business_id=${encodeURIComponent(currentBusinessId)}`;
    let timer: number;
    const poll = async () => {
      try {
        const response = await newAuth.makeRequest(url, { signal: controller.signal });
        if (controller.signal.aborted) return;
        const check = response.registration_map_check;
        updateRegistrationCheck(check, requestedScopeKey);
        if (!registrationWorking(check)) {
          if (currentScopeKey.current === requestedScopeKey) load();
          return;
        }
      } catch (caught) {
        if (controller.signal.aborted) return;
        if (isScopeAccessError(caught)) {
          if (currentScopeKey.current === requestedScopeKey) load();
          return;
        }
      }
      timer = window.setTimeout(poll, 8000);
    };
    timer = window.setTimeout(poll, 8000);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [currentBusinessId, registrationCheck?.id, checkingRegistration, scopeKey, load, updateRegistrationCheck]);

  const workspacePilot = controlScope?.kind !== 'network' && Boolean(currentBusinessId && (
    isBranchWorkspacePilot(currentBusinessId) || overview?.branch_workspace_id === currentBusinessId
  ));
  const [reviewState, setReviewState] = useState<{ scope: string | null; stage: ListingReviewStage; hasReportWork: boolean; hintsEnabled: boolean }>();
  const lastPlan = useRef<{ scope: string | null; version?: string }>();
  const onListingReview = useLatestCallback((stage: ListingReviewStage, hasReportWork: boolean, hintsEnabled: boolean, planVersion?: string) => {
    // Refresh the history after a local edit or a Chat update without remounting the open editor.
    const previous = lastPlan.current;
    lastPlan.current = { scope: scopeKey, version: planVersion };
    if (previous?.scope === scopeKey && planVersion && previous.version !== planVersion) loadOverview(false);
    setReviewState(previous => previous?.scope === scopeKey && previous.stage === stage && previous.hasReportWork === hasReportWork && previous.hintsEnabled === hintsEnabled ? previous : { scope: scopeKey, stage, hasReportWork, hintsEnabled });
  });
  const reviewStage = reviewState?.scope === scopeKey ? reviewState.stage : null;
  const branchSetup = workspacePilot && !registrationCheck ? overview?.branch_setup : undefined;
  const onboardingInProgress = Boolean(branchSetup || checkingRegistration || (registrationCheck && registrationCheck.status !== 'completed'));

  function onBranchStart(check: RegistrationMapCheck, selectedNow: boolean) {
    if (currentScopeKey.current !== scopeKey || loadedScope.current !== scopeKey) return;
    // A summary requested before the selection may still describe an empty cabinet.
    requestSequence.current += 1;
    setLoading(false);
    focusNewCheck.current = selectedNow;
    setOverview(current => current ? { ...current, branch_setup: undefined, registration_map_check: check } : current);
  }

  useEffect(() => {
    if (!focusNewCheck.current || !registrationCheck) return;
    focusNewCheck.current = false;
    document.getElementById('today-map-check-heading')?.focus();
  }, [registrationCheck]);

  useEffect(() => { setViewed({ key: seenKey, versions: seenKey ? readResultVersions(seenKey) : [] }); }, [seenKey]);

  useEffect(() => {
    preferenceRequestSequence.current += 1;
    setPreferenceSaving(false);
    setExpandedSections([]);
  }, [scopeKey]);

  useEffect(() => {
    if (!featureFlags.journeyPostAuthRedirect || !currentBusinessId) return;
    const token = readLeadJourneyToken();
    const requestedScope = scopeKey;
    if (!token) return;
    void resolveStoredLeadJourney(currentBusinessId)
      .then((resolved) => {
        if (resolved && currentScopeKey.current === requestedScope) {
          navigate(resolved.route, { replace: true });
        }
      })
      .catch(() => {
        // Keep the token so a temporary API or connectivity failure can be retried.
      });
  }, [currentBusinessId, scopeKey, navigate]);

  const openItem = (itemMission?: Mission | null, businessId?: string, businessName?: string, url?: string) => {
    if (businessId && controlScope?.kind === 'network') {
      onBusinessChange?.(businessId);
      onControlScopeChange?.({ kind: 'business', id: businessId, name: businessName || copy.locationName });
    }
    navigate(url?.startsWith('/dashboard/') ? url : missionRoute(itemMission));
  };

  const openMission = (selectedMission?: Mission | null) => {
    const target = selectedMission?.target_scope;
    if (target?.kind === 'business' && target.id) {
      onBusinessChange?.(target.id);
      onControlScopeChange?.({ kind: 'business', id: target.id, name: copy.locationName });
    }
    navigate(missionRoute(selectedMission));
  };

  const observedAt = validDate(overview?.as_of) ? Date.parse(overview?.as_of || '') : Date.now();
  const duplicateCheck = workspacePilot && overview?.focus_action?.id === 'growth:cards'
    && hasFirstMapCheck(overview, observedAt);
  const mission = duplicateCheck || isInternalCreatorGap(overview?.focus_action) ? null : missionCopy(language, overview?.focus_action, copy);
  const emptyPrimaryMissions: Partial<Record<TodayPreference['primary_flow'], Mission>> = {
    content: { ...operationalCopy.emptyMissions.content, expected_outcome: '', cta_label: operationalCopy.emptyMissions.content.cta, screen: 'content' },
    influencers: { ...operationalCopy.emptyMissions.influencers, expected_outcome: '', cta_label: operationalCopy.emptyMissions.influencers.cta, screen: 'influencers' },
    automation: { ...operationalCopy.emptyMissions.automation, expected_outcome: '', cta_label: operationalCopy.emptyMissions.automation.cta, screen: 'agents' },
  };
  const preferredFlow = overview?.preference?.primary_flow;
  const hasPreferredWork = [...(overview?.work_sections?.needs_decision || []), ...(overview?.work_sections?.continue_work || overview?.active_work || [])]
    .some((item) => item.flow === preferredFlow);
  const hasPreferredMission = preferredFlow && mission && missionRoute(mission).split('?')[0] === flowRoute[preferredFlow];
  const emptyPrimaryMission = preferredFlow && !hasPreferredWork && !hasPreferredMission
    ? emptyPrimaryMissions[preferredFlow]
    : null;
  const ui = todayClarityCopy(language);
  const sections = workSections(overview || {}, observedAt, workspacePilot);
  const primaryItem = sections.primary;
  const journeyAction = overview?.journey_actions?.find(action => action.business_id === currentBusinessId && controlScope?.kind !== 'network' && !isInternalCreatorGap(action) && !['completed', 'superseded', 'cancelled'].includes(action.status));
  const journeyMission: Mission | null = journeyAction ? {
    id: journeyAction.id, title: journeyAction.title, reason: journeyAction.access?.allowed === false ? journeyAction.access.reason || ui.unavailable : journeyAction.description,
    expected_outcome: '', cta_label: journeyAction.access?.allowed === false ? journeyAction.access.cta_label || ui.setup : journeyAction.cta_label,
    cta_url: journeyAction.access?.allowed === false ? journeyAction.access.cta_target?.url || '/dashboard/profile' : `${screenRoute(journeyAction.cta_target?.screen || ({ maps: 'cards', content: 'content', partnership: 'partnerships', influencer: 'influencers', automation: 'agents', average_ticket: 'average_ticket', upgrade: 'settings' }[journeyAction.flow_type]))}${screenRoute(journeyAction.cta_target?.screen || ({ maps: 'cards', average_ticket: 'average_ticket' }[journeyAction.flow_type])).includes('?') ? '&' : '?'}journey_action=${encodeURIComponent(journeyAction.id)}`,
  } : null;
  const availableFlows = overview?.preference?.available_flows || flowOrder;
  const unavailableSources = Object.entries(overview?.work_source_states || {}).filter(([flow, state]) => state?.status === 'error' || (state?.status === 'unavailable' && availableFlows.some(available => available === flow)));
  const starterFlow = availableFlows.find(flow => emptyPrimaryMissions[flow]);
  const highlights = todayResultHighlights(overview || {}, sections.results, observedAt, primaryItem?.title || journeyMission?.title || mission?.title);
  const mapWork = reviewState?.scope === scopeKey && reviewState.hasReportWork ? undefined : workspacePilot && (onboardingInProgress || reviewStage === 'pending' || reviewStage === 'next') && overview?.map_work
    ? { ...overview.map_work, offers: [] }
    : overview?.map_work;
  const hasMapWork = Boolean(mapWork?.offers.length || mapWork?.orders.length);
  const starterMission = !(workspacePilot && registrationCheck) && !hasMapWork && !unavailableSources.length && !sections.decisions.length && !sections.continuing.length && !highlights.items.length && starterFlow ? emptyPrimaryMissions[starterFlow] : null;
  const suggestedStart = workspacePilot && (hasMapWork || registrationCheck) ? null : emptyPrimaryMission || starterMission;
  const nextMission = workspacePilot && onboardingInProgress
    ? null : journeyMission || (!onboardingInProgress ? mission || suggestedStart : null);
  const starterIsFallback = Boolean(suggestedStart && !journeyMission && !mission && !primaryItem && !onboardingInProgress);
  const primaryStatus = primaryItem ? statusKey(primaryItem, observedAt) : 'unknown';
  const primaryDue = formatDate(language, primaryItem?.due_at, primaryItem?.timezone || overview?.timezone);
  const pulse = overview?.community_pulse?.[0];
  const isRussian = language === 'ru';
  const attentionTitle = isRussian ? 'Требует внимания' : ui.decisions;
  const [, recentResults, otherTasks] = todayWorkCopy[language];
  const [, openFeed, noTopics] = todayPulseCopy[language];
  const [noRecentResults, preparedPost] = todayRecentResultsCopy[language];
  const mapWorkNeedsAttention = mapWork?.orders.some(order => order.status === 'blocked');
  const mapWorkHasResult = mapWork?.offers.some(offer => offer.kind === 'update_yandex_services') || mapWork?.orders.some(order => order.status === 'completed');
  const mapWorkQuery = new URLSearchParams({ scope_type: controlScope?.kind || 'business', scope_id: controlScope?.id || currentBusinessId || '' }).toString();
  const onMapWorkChange = (value: MapWorkOverview) => {
    if (currentScopeKey.current !== scopeKey || loadedScope.current !== scopeKey) return;
    setOverview(current => current ? { ...current, map_work: value } : current);
    load();
  };
  const changes = overview?.changes_24h || [];
  const problemLocations = overview?.problem_locations || [];
  const dataHealth = overview?.data_health;
  const dataRhythm = overview?.data_rhythm;
  const analyticsModules = overview?.analytics_modules || [];
  const preferenceCopy = operationalCopy.preference;
  const sourceName = (source?: string) => ({ demo_grooming_network: ui.sourceDemo, manual: ui.sourceManual, yclients: 'YCLIENTS', YCLIENTS: 'YCLIENTS', 'Прогресс LocalOS': ui.sourceHistory, LocalOS: 'LocalOS' }[source || ''] || ui.sourceUnknown);
  const expand = (key: string) => setExpandedSections(current => current.includes(key) ? current.filter(value => value !== key) : [...current, key]);
  const itemLabel = (item: TodayItem) => item.action?.label && item.action.label !== 'Открыть'
    ? todayWorkActionLabel(language, item.action.label_code, item.action.label)
    : needsHuman(item) ? ui.review : ui.open;
  const openWork = (item: TodayItem) => {
    const route = workRoute(item);
    if (!route) return;
    openItem(undefined, item.business_id, item.business_name, route);
  };
  const resultRow = (item: TodayItem) => {
    const version = JSON.stringify([item.id, item.business_id, item.occurred_at, item.status]);
    const seen = seenResults.includes(version);
    const date = formatDate(language, item.occurred_at, overview?.timezone);
    const detail = item.description || item.stage || (isPreparedPost(item) ? (preparedPost) : '');
    const route = workRoute(item) || '';
    const branch = item.business_id || currentBusinessId || '';
    const target = currentBusiness?.id === branch ? currentBusiness : businesses?.find(record => record.id === branch);
    const access = /^\/dashboard\/content(?:[/?#]|$)/.test(route) && !demoMode && !user?.demo_mode
      ? contentAccess(branch, target, user?.is_superadmin) : 'open';
    const button = <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-sm py-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" onClick={() => {
        if (access !== 'open') return;
        const versions = [...seenResults.filter(value => value !== version), version].slice(-80);
        setViewed({ key: seenKey, versions });
        try { if (seenKey) localStorage.setItem(seenKey, JSON.stringify(versions)); } catch { /* Local storage is optional. */ }
        openWork(item);
      }}>
        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full bg-primary', seen && 'opacity-30')} />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-normal">{localizedGrowthText(language, item.title)}</span>
          <span className="block break-words text-xs font-normal text-muted-foreground">{[controlScope?.kind === 'network' && item.business_name, detail, (highlights.recent || !detail) && date].filter(Boolean).join(' · ')}</span>
        </span>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </button>;
    return <h3 key={version} className="min-w-0">
      {access === 'open' ? button : <Dialog>
        <DialogTrigger asChild>{button}</DialogTrigger>
        <DialogContent closeLabel={isRussian ? 'Закрыть' : 'Close'} className="w-[calc(100%-1.5rem)] max-w-md rounded-2xl">
          <DialogTitle className="pr-6 text-lg font-normal [overflow-wrap:anywhere]">{item.title}</DialogTitle>
          <DialogDescription className="leading-6">{access === 'restricted'
            ? (isRussian ? 'Попросите владельца кабинета открыть вам доступ к разделу «Контент».' : 'Ask the account owner for access to Content.')
            : access === 'unknown'
              ? (isRussian ? 'Не удалось проверить доступ к «Контенту». Обновите страницу и попробуйте ещё раз.' : 'Could not verify access to Content. Refresh the page and try again.')
              : (isRussian ? 'Для работы в разделе «Контент» нужен активный тариф. Результат сохранён на «Сегодня».' : 'Content requires an active plan. Your result stays on Today.')}
          </DialogDescription>
          <div className="flex flex-wrap gap-2">
            {access !== 'restricted' && access !== 'unknown' && <Button asChild className="min-h-11 font-normal">
              <Link to={contentPlanOptions(access, branch, businessResultHref(route, branch))}>{isRussian ? 'Посмотреть тарифы' : 'View plans'}</Link>
            </Button>}
            <DialogClose asChild><Button variant="ghost" className="min-h-11 font-normal">{isRussian ? 'Остаться на «Сегодня»' : 'Stay on Today'}</Button></DialogClose>
          </div>
        </DialogContent>
      </Dialog>}
    </h3>;
  };
  const row = (item: TodayItem) => {
    const route = workRoute(item);
    const status = statusKey(item, observedAt);
    return <div key={item.id} className="min-w-0 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56"><h3 className="break-words text-sm font-normal text-foreground">{localizedGrowthText(language, item.title)}</h3>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {item.business_name ? <span>{item.business_name}</span> : null}
            <span className={cn(needsHuman(item) && 'font-normal text-amber-800')}>{ui[status === 'completed' ? 'completedStatus' : status]}</span>
            {formatDate(language, item.due_at, item.timezone || overview?.timezone) ? <span>{ui.due} {formatDate(language, item.due_at, item.timezone || overview?.timezone)}{!validTimezone(item.timezone || overview?.timezone) ? ` · ${ui.deviceTime}` : ''}</span> : null}
          </div>
        </div>
        {route ? <Button type="button" variant="outline" className="min-h-11 max-w-full whitespace-normal text-left" onClick={() => openWork(item)} aria-label={`${itemLabel(item)}: ${item.title}`}>{itemLabel(item)}<ArrowRight className="ml-2 h-4 w-4 shrink-0" /></Button> : null}
        {route && item.business_id ? <Button variant="ghost" onClick={() => navigate(workChatRoute(route, item.business_id || '', item.entity_type === 'journey_action' ? item.entity_id : undefined))}>{workNavigationCopy(language).discuss}</Button> : null}
      </div>
      {!route ? <p className="mt-2 text-sm text-muted-foreground">{ui.blockedAction}</p> : null}
      {item.description || item.preview || item.source ? <details className="mt-2 text-sm"><summary className="min-h-10 cursor-pointer py-2 text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">{ui.details}</summary>
        {item.description || item.stage ? <p className="break-words leading-6 text-muted-foreground">{todayWorkDescription(language, item.message_code, localizedGrowthText(language, item.description || item.stage))}</p> : null}
        {item.preview ? <p className="mt-2 whitespace-pre-wrap break-words text-foreground">{item.preview}</p> : null}
        {item.source ? <p className="mt-2 text-xs text-muted-foreground">{copy.source} {sourceName(item.source)}</p> : null}
      </details> : null}
    </div>;
  };
  const continuing = sections.continuing.filter(item => item.id !== primaryItem?.id && item.id !== `parse:${registrationCheck?.id}`);
  const expandedWork = expandedSections.includes('continuing');

  const updatePreference = async (action: 'set' | 'accept' | 'decline' | 'snooze' | 'opt_out' | 'enable' | 'undo', options: { primary_flow?: TodayPreference['primary_flow']; proposal_id?: string } = {}) => {
    const preference = overview?.preference;
    if (!preference || preferenceSaving) return;
    const preferenceRequestId = preferenceRequestSequence.current + 1;
    preferenceRequestSequence.current = preferenceRequestId;
    const requestedScopeKey = `${preference.scope_type}:${preference.scope_id}`;
    setPreferenceSaving(true);
    try {
      const params = new URLSearchParams({ scope_type: preference.scope_type, scope_id: preference.scope_id });
      const response = await newAuth.makeRequest(`/operator/today/preference?${params.toString()}`, {
        method: 'POST',
        body: JSON.stringify({ action, expected_revision: preference.revision, ...options }),
      });
      const payload: { preference?: TodayPreference; priority_proposal?: PriorityProposal | null } = response;
      if (currentScopeKey.current !== requestedScopeKey || preferenceRequestSequence.current !== preferenceRequestId) return;
      const hasPriorityProposal = Object.prototype.hasOwnProperty.call(payload, 'priority_proposal');
      setOverview((current) => current && current.preference?.scope_type === preference.scope_type && current.preference.scope_id === preference.scope_id
        ? { ...current, preference: payload.preference || current.preference, priority_proposal: hasPriorityProposal ? payload.priority_proposal : current.priority_proposal }
        : current);
      load();
    } catch (caught) {
      if (currentScopeKey.current === requestedScopeKey && isScopeAccessError(caught)) setOverview(null);
      // A revision conflict or transient error leaves the confirmed view intact; refresh resolves it.
      if (currentScopeKey.current === requestedScopeKey && preferenceRequestSequence.current === preferenceRequestId) setError(true);
    } finally {
      if (currentScopeKey.current === requestedScopeKey && preferenceRequestSequence.current === preferenceRequestId) setPreferenceSaving(false);
    }
  };

  if (!currentBusinessId) return <div className="space-y-5"><DashboardPageHeader title={copy.title} /><DashboardEmptyState title={copy.selectBusiness} description={copy.selectBusinessHint} /></div>;

  if (loading && !overview) {
    return <div className="space-y-6" aria-busy="true" data-tour-target="today-overview"><DashboardPageHeader title={copy.title} description={copy.loading} /><div className="h-44 animate-pulse rounded-3xl bg-slate-100" /><div className="h-72 animate-pulse rounded-3xl bg-slate-100" /></div>;
  }

  if (error && !overview) {
    return <div className="space-y-6" data-tour-target="today-overview"><DashboardPageHeader title={copy.title} description={copy.loadError} /><DashboardEmptyState title={copy.unavailable} description={accessError ? ui.accessUnavailable : copy.retryHint} action={<Button type="button" onClick={load} className="min-h-11 gap-2 transition-transform active:scale-[0.96]"><RefreshCw className="h-4 w-4" />{copy.retry}</Button>} /></div>;
  }

  const attention = (primaryItem || nextMission || mapWorkNeedsAttention || sections.decisions.length > 0) && (
    <section aria-labelledby="today-attention-title" className={workCard}>
    <h2 id="today-attention-title" className="flex items-center gap-2 text-sm font-normal text-muted-foreground"><Sparkle aria-hidden className="size-4 text-warning" />{attentionTitle}</h2>
    {primaryItem || nextMission ? <h3 className={workTitle + " break-words"}>{primaryItem ? localizedGrowthText(language, primaryItem.title) : nextMission?.title}</h3> : null}
    {primaryItem ? <>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
        {primaryItem.urgency === 'urgent' && primaryStatus !== 'overdue' ? <span className="font-normal text-amber-800">{isRussian ? 'Срочно' : copy.now}</span> : null}
        <span className={cn(primaryStatus === 'overdue' && 'font-normal text-amber-800')}>{ui[primaryStatus]}</span>
        {primaryItem.business_name ? <span>{primaryItem.business_name}</span> : null}
        {primaryDue ? <span>{ui.due}: {primaryDue}{!validTimezone(primaryItem.timezone || overview?.timezone) ? ` · ${ui.deviceTime}` : ''}</span> : null}
      </div>
      {primaryItem.description || primaryItem.stage ? <p className="mt-2 break-words text-sm leading-6 text-muted-foreground">{todayWorkDescription(language, primaryItem.message_code, localizedGrowthText(language, primaryItem.description || primaryItem.stage))}</p> : null}
      {workRoute(primaryItem) ? <Button type="button" onClick={() => openWork(primaryItem)} className="mt-4 h-auto min-h-11 w-full whitespace-normal font-normal sm:w-auto">{itemLabel(primaryItem)}<ArrowRight className="ml-2 h-4 w-4 shrink-0" /></Button> : <><p className="mt-3 text-sm text-muted-foreground">{ui.blockedAction}</p><Button type="button" className="mt-4 min-h-11" onClick={() => navigate('/dashboard/operator')}>{ui.openManagement}<ArrowRight className="ml-2 h-4 w-4" /></Button></>}
      {workRoute(primaryItem) && primaryItem.business_id ? <Button variant="ghost" className="mt-2" onClick={() => navigate(workChatRoute(workRoute(primaryItem) || '', primaryItem.business_id || '', primaryItem.entity_type === 'journey_action' ? primaryItem.entity_id : undefined))}>{workNavigationCopy(language).discuss}</Button> : null}
    </> : nextMission ? <>
      {nextMission.reason ? <p className="mt-2 break-words text-sm leading-6 text-muted-foreground">{nextMission.reason}</p> : null}
      <Button type="button" onClick={() => openMission(nextMission)} className="mt-4 h-auto min-h-11 w-full whitespace-normal font-normal sm:w-auto">{(nextMission.cta_url?.startsWith('/dashboard/profile') || nextMission.screen === 'settings') && journeyAction?.access?.allowed !== false ? ui.setup : nextMission.cta_label || ui.open}<ArrowRight className="ml-2 h-4 w-4 shrink-0" /></Button>
    </> : null}
    {mapWork && <TodayMapWork part="attention" data={mapWork} scopeQuery={mapWorkQuery} ru={isRussian} onChange={onMapWorkChange} refresh={load} />}
    {sections.decisions.some(item => item.id !== primaryItem?.id) ? <details className="mt-4 border-t border-border pt-2"><summary className="min-h-11 cursor-pointer py-2 text-sm font-normal">{otherTasks}</summary><div className="divide-y divide-border">{sections.decisions.filter(item => item.id !== primaryItem?.id).map(item => row(item))}</div></details> : null}
  </section>
  );

  const urgent = Boolean(mapWorkNeedsAttention || sections.decisions.length || primaryItem?.urgency === 'urgent' ||
    ['overdue', 'blocked', 'failed'].includes(primaryStatus));
  const checkingReport = featureFlags.funnelHints && !demoMode && !user?.demo_mode &&
    (!controlScope?.kind || (controlScope.kind === 'business' && controlScope.id === currentBusinessId)) &&
    registrationCheck?.status === 'completed' && registrationCheck.result?.analysis?.price_quality &&
    reviewState?.scope !== scopeKey;
  const hasReport = reviewStage === 'next' || reviewStage === 'done';
  const showCheckSummary = !checkingReport && (!workspacePilot || registrationCheck?.status === 'completed') && (!reviewStage || reviewStage === 'pending');
  const checkPanel = registrationCheck && <TodayRegistrationMapCheck key={`${scopeKey}:${registrationCheck.id}`} check={registrationCheck}
    businessId={currentBusinessId} ru={isRussian} quiet={urgent || (reviewState?.scope === scopeKey && (!reviewState.hintsEnabled || reviewState.hasReportWork))} workspacePilot={workspacePilot} reviewPending={reviewStage === 'pending'} onUpdate={next => updateRegistrationCheck(next, scopeKey)} refresh={load} />;

  const history = (showCheckSummary || highlights.items.length > 0 || mapWorkHasResult) && <section aria-labelledby="today-highlights" className={hasReport ? 'pb-2' : 'rounded-2xl border border-border bg-card px-5 py-4 sm:px-6'}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="today-highlights" className={hasReport ? 'sr-only' : 'text-lg font-normal'}>{isRussian ? 'Что сделали' : ui.completed}</h2>
          {highlights.recent ? <span className="text-xs text-muted-foreground">{recentResults}</span> : null}
        </div>
        {showCheckSummary && checkPanel}
        {highlights.items.length ? <div className="mt-2 divide-y divide-border">{highlights.items.slice(0, 4).map(resultRow)}</div> : !mapWorkHasResult && !registrationCheck && <p className="mt-3 text-sm text-muted-foreground">{unavailableSources.length ? ui.unavailable : noRecentResults}</p>}
        {mapWork && <TodayMapWork discuss={workspacePilot} part="services" data={mapWork} scopeQuery={mapWorkQuery} ru={isRussian} onChange={onMapWorkChange} refresh={load} />}
        {!registrationCheck &&
          <Button type="button" variant="ghost" className="mt-2 min-h-11" onClick={() => navigate('/dashboard/progress')}>{highlights.items.length && isRussian ? 'Все результаты' : copy.openProgress}<ArrowRight aria-hidden="true" className="ml-2 size-4" /></Button>}
      </section>;

  return (
    <div key={scopeKey} className="mx-auto w-full max-w-4xl space-y-4 pb-10" data-tour-target="today-overview">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-normal tracking-tight text-foreground sm:text-3xl">{copy.title}</h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <time dateTime={new Date(observedAt).toISOString()}>
            {new Intl.DateTimeFormat(localeByLanguage[language], {
              day: 'numeric', month: 'long', ...(validTimezone(overview?.timezone) ? { timeZone: overview?.timezone } : {}),
            }).format(observedAt)}
          </time>
          {!(workspacePilot && onboardingInProgress) && <Button type="button" variant="ghost" size="icon"
            aria-label={copy.refresh} title={copy.refresh} onClick={load} disabled={loading} className="size-11 text-muted-foreground">
            <RefreshCw aria-hidden className={cn('size-4', loading && 'animate-spin motion-reduce:animate-none')} />
          </Button>}
        </div>
      </header>
      {error && overview ? <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-950"><span>{copy.retryHint}</span><Button type="button" variant="outline" onClick={load} disabled={loading}>{copy.retry}</Button></div> : null}
      {unavailableSources.length ? <p role="status" className="text-sm text-muted-foreground">{ui.sourceUnavailable}: {unavailableSources.map(([flow]) => { const knownFlow = flowOrder.find(value => value === flow); return knownFlow ? flowLabels[language][knownFlow] : ui.data; }).join(', ')}</p> : null}
      {branchSetup && <TodayBranchSetup setup={branchSetup} businessId={currentBusinessId} ru={isRussian} onStart={onBranchStart} />}
      {workspacePilot && registrationCheck?.status !== 'completed' && checkPanel}
      {urgent && attention}
      {checkingReport && <p role="status" className="text-sm text-muted-foreground">
        {isRussian ? 'Загружаем разбор филиала…' : 'Loading the branch report…'}
      </p>}
      <FunnelHint surface="today" history={hasReport && !mapWorkHasResult && history} registration={registrationCheck} attention={urgent} automaticReview={Boolean(registrationCheck?.result?.analysis)} onListingReview={onListingReview} listingShown={Boolean(registrationCheck?.branch)} refreshKey={`${registrationCheck?.status}:${hintRefresh.current}`} fallback={starterIsFallback ? attention : undefined}
        suppressOffer={Boolean(mapWork?.offers.length || mapWork?.orders.some(order => order.status !== 'completed') || primaryItem || (nextMission && !starterIsFallback) || onboardingInProgress)} />
      {(!hasReport || mapWorkHasResult) && history}
      {!checkingReport && !urgent && !starterIsFallback && attention && (hasReport
        ? <details className="text-sm"><summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">{primaryItem ? localizedGrowthText(language, primaryItem.title) : isRussian ? 'Другие рекомендации' : 'Other suggestions'}</summary>{attention}</details>
        : attention)}
      {mapWork && <TodayMapWork discuss={workspacePilot} part="other" data={mapWork} scopeQuery={mapWorkQuery} ru={isRussian} onChange={onMapWorkChange} refresh={load} quiet={Boolean(primaryItem || nextMission || mapWorkNeedsAttention)} />}
      {overview?.map_work_unavailable && <p role="status" className="text-sm text-muted-foreground">{isRussian ? 'Подсказки по картам временно недоступны.' : 'Map suggestions are temporarily unavailable.'}</p>}
      {(pulse || (!workspacePilot && !hasReport)) && <section aria-labelledby="today-pulse" className="rounded-2xl border border-border bg-card px-5 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 id="today-pulse" className="text-lg font-normal">{copy.pulseTitle}</h2>
          <Button type="button" variant="ghost" className="min-h-11" onClick={() => navigate('/dashboard/feed')}>{openFeed}<ArrowRight aria-hidden="true" className="ml-2 size-4" /></Button>
        </div>
        {pulse ? <div className="border-t border-border py-2"><p className="break-words text-sm font-normal">{pulse.title}</p><p className="text-xs text-muted-foreground">{[pulse.source_name, formatDate(language, pulse.last_discussed_at || pulse.occurred_at, overview?.timezone)].filter(Boolean).join(' · ')}</p></div> : <p className="pb-2 text-sm text-muted-foreground">{noTopics}</p>}
      </section>}
      {continuing.length ? <section aria-labelledby="today-continuing" className="border-t border-border pt-5">
        <h2 id="today-continuing" className="mb-4 text-lg font-normal">{ui.continue}</h2>
        <div className="divide-y divide-border">{(expandedWork ? continuing : continuing.slice(0, 3)).map(row)}</div>
        {continuing.length > 3 ? <Button type="button" variant="ghost" className="mt-3 min-h-11" onClick={() => expand('continuing')} aria-expanded={expandedWork}>{expandedWork ? ui.details : ui.more} ({continuing.length})</Button> : null}
      </section> : null}
      <div className="space-y-3 border-t border-border pt-4 empty:hidden">
        {changes.length ? <details className="group rounded-xl border border-border p-4"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-normal">{copy.changesTitle}<ChevronDown className="h-4 w-4 group-open:rotate-180" /></summary><p className="mb-3 text-sm text-muted-foreground">{copy.changesHint}</p><div className="divide-y divide-border">{changes.map(item => row(item))}</div></details> : null}
        {controlScope?.kind === 'network' ? <details className="group rounded-xl border border-border p-4"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-normal">{ui.locations} · {overview?.network_summary?.locations_count ?? '—'}<ChevronDown className="h-4 w-4 group-open:rotate-180" /></summary><p className="mt-2 text-sm text-muted-foreground">{ui.networkHint}</p><div className="mt-3 divide-y divide-border">{(expandedSections.includes('locations') ? problemLocations : problemLocations.slice(0, 3)).map(location => <button key={location.business_id} type="button" onClick={() => openItem(location.focus_action, location.business_id, location.business_name)} className="flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"><span className="min-w-0"><span className="block break-words text-sm">{location.business_name}</span><span className="block text-sm text-muted-foreground">{localizedGrowthText(language, location.problem || copy.locationAttention)}</span></span><ArrowRight className="h-4 w-4 shrink-0" /></button>)}</div>{problemLocations.length > 3 ? <Button type="button" variant="ghost" className="min-h-11" onClick={() => expand('locations')} aria-expanded={expandedSections.includes('locations')}>{ui.more} ({problemLocations.length})</Button> : null}</details> : null}
        {dataHealth || dataRhythm || analyticsModules.length ? <details className="group rounded-xl border border-border p-4"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-normal">{ui.data}<ChevronDown className="h-4 w-4 group-open:rotate-180" /></summary><div className="mt-3 space-y-3 text-sm text-muted-foreground"><p>{copy.dataHint}</p><p>{copy.financeSource} {sourceName(dataHealth?.source_label || dataHealth?.source)}{formatDate(language, dataHealth?.source_updated_at || dataHealth?.updated_at || dataHealth?.last_updated_at) ? ` · ${formatDate(language, dataHealth?.source_updated_at || dataHealth?.updated_at || dataHealth?.last_updated_at)}` : ''}</p>
          {dataRhythm?.completed_periods_8w != null ? <p>{fillTodayTemplate(copy.summaries, { count: dataRhythm.completed_periods_8w })}</p> : null}
          {formatDate(language, dataRhythm?.next_due_at) ? <p>{validDate(dataRhythm?.next_due_at) && Date.parse(dataRhythm?.next_due_at || '') < observedAt ? `${ui.overdue}: ${formatDate(language, dataRhythm?.next_due_at)}` : fillTodayTemplate(copy.nextSummary, { date: formatDate(language, dataRhythm?.next_due_at) || '' })} · {ui.deviceTime}</p> : null}
          {analyticsModules.map(module => <p key={module.key || module.label}>{analyticsLabel(language, copy, module.key, module.label)}: {analyticsStatus(copy, module.status)}</p>)}
          {dataHealth?.missing?.length ? <p>{fillTodayTemplate(copy.add, { items: dataHealth.missing.map(item => localizedGrowthText(language, item)).join(', ') })}</p> : null}
          {<Button type="button" variant="outline" className="min-h-11 whitespace-normal" onClick={() => navigate('/dashboard/finance')}>{ui.importData}</Button>}
        </div></details> : null}
      {overview?.preference ? <details className="group rounded-2xl border border-border bg-card px-4 py-3"><summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-sm font-normal text-foreground marker:hidden [&::-webkit-details-marker]:hidden"><span>{preferenceCopy.configure}: {flowLabels[language][overview.preference.primary_flow]}</span><ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary><div className="mt-3 border-t border-slate-100 pt-3"><div className="flex flex-wrap gap-2">{availableFlows.map((flow) => <Button key={flow} type="button" size="sm" variant={flow === overview.preference?.primary_flow ? 'default' : 'outline'} disabled={preferenceSaving} onClick={() => updatePreference('set', { primary_flow: flow })}>{flowLabels[language][flow]}</Button>)}</div><div className="mt-3 flex flex-wrap gap-2">{emptyPrimaryMission && primaryItem ? <Button type="button" variant="outline" className="min-h-11" onClick={() => openMission(emptyPrimaryMission)}>{emptyPrimaryMission.cta_label}</Button> : null}{overview.preference.can_undo ? <Button type="button" size="sm" variant="outline" disabled={preferenceSaving} onClick={() => updatePreference('undo')}>{preferenceCopy.undo}</Button> : null}{overview.preference.suggestions_enabled ? <Button type="button" size="sm" variant="ghost" disabled={preferenceSaving} onClick={() => updatePreference('opt_out')}>{preferenceCopy.disableSuggestions}</Button> : <Button type="button" size="sm" variant="outline" disabled={preferenceSaving} onClick={() => updatePreference('enable')}>{preferenceCopy.enableSuggestions}</Button>}</div></div></details> : null}

      {overview?.priority_proposal && overview.preference?.suggestions_enabled ? <section className="rounded-2xl border border-border bg-card p-4"><p className="text-sm font-normal text-foreground">{preferenceCopy.proposalTitle} «{flowLabels[language][overview.priority_proposal.flow]}»</p><p className="mt-1 text-sm text-muted-foreground">{preferenceCopy.proposalDescription}</p><div className="mt-3 flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" disabled={preferenceSaving} onClick={() => updatePreference('accept', { proposal_id: overview.priority_proposal?.id })}>{preferenceCopy.accept}</Button><Button type="button" size="sm" variant="outline" disabled={preferenceSaving} onClick={() => updatePreference('decline', { proposal_id: overview.priority_proposal?.id })}>{preferenceCopy.decline}</Button><Button type="button" size="sm" variant="ghost" disabled={preferenceSaving} onClick={() => updatePreference('snooze', { proposal_id: overview.priority_proposal?.id })}>{preferenceCopy.snooze}</Button></div></section> : null}

      </div>
    </div>
  );
};
