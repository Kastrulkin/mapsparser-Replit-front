import { miniAppPaywallCopy } from '@/i18n/miniAppPaywallCopy';
import { dashboardAcquisitionPlanCopy } from '@/i18n/dashboardAcquisitionPlanCopy';
import { dashboardAutomationPlanCopy } from '@/i18n/dashboardAutomationPlanCopy';
import { dashboardChannelPlanCopy } from '@/i18n/dashboardChannelPlanCopy';
import { dashboardWebAnalyticsPlanCopy } from "@/i18n/dashboardWebAnalyticsPlanCopy";
import { dashboardContentPlanCopy } from "@/i18n/dashboardContentPlanCopy";
import { dashboardAverageTicketPlanCopy } from "@/i18n/dashboardAverageTicketPlanCopy";
import { dashboardFinancePlanCopy } from "@/i18n/dashboardFinancePlanCopy";
import { dashboardOperatorPlanCopy } from '@/i18n/dashboardOperatorPlanCopy';
import { dashboardProgressPlanCopy } from "@/i18n/dashboardProgressPlanCopy";
import { dashboardMapsPlanCopy } from "@/i18n/dashboardMapsPlanCopy";
import { dashboardPlanCopy } from "@/i18n/dashboardPlanCopy";
import { dashboardShellCopy } from "@/i18n/dashboardShellCopy";
import { PreparedCabinetPanel } from './PreparedCabinet';
import { usePreparedCabinet } from './usePreparedCabinet';
import logo from '@/assets/images/logo.png';
import { workCoherenceCopy } from '@/i18n/workCoherenceCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { workNavigationCopy } from '@/lib/workNavigation';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button } from '@/components/ui/button';
import { WorkReturnNotice } from '@/components/WorkReturnNotice';
import { demoScopedBusinesses, resolveDashboardBusinessScope } from '../lib/dashboardBusinessScope';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import type { BusinessRecord } from '@/types/business';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom';
import { HttpError, newAuth, type User } from '../lib/auth_new';
import { getCapabilityAccessForBusiness, type SubscriptionCapability } from '../lib/subscriptionAccess';
import { DashboardHeader } from './DashboardHeader';
import { DashboardSidebar } from './DashboardSidebar';
import { DemoModeBanner, GuidedTourProvider } from './guided-tour/GuidedTourProvider';

type DashboardBusiness = BusinessRecord;

const OperatorWorkspace = lazy(() => import('@/pages/dashboard/OperatorPage').then(module => ({
  default: module.OperatorWorkspace,
})));

const selectedBusinessStorageKey = (demoMode: boolean) => (
  demoMode ? 'demo_selectedBusinessId' : 'selectedBusinessId'
);

const controlScopeStorageKey = (demoMode: boolean) => (
  demoMode ? 'demo_dashboard_control_scope' : 'dashboard_control_scope'
);

const clearStoredDashboardScope = (demoMode: boolean) => {
  window.localStorage.removeItem(selectedBusinessStorageKey(demoMode));
  window.localStorage.removeItem(controlScopeStorageKey(demoMode));
};

export type ControlScope = {
  kind: 'business' | 'network' | 'platform';
  id: string;
  name: string;
};

type PaidDashboardSection = { path: string; capability: SubscriptionCapability; title: string; hint: string; previewItems: string[]; nextAction: string };

const russianAiPreview = dashboardAcquisitionPlanCopy('ru', 'ai');
const russianCreatorsPreview = dashboardAcquisitionPlanCopy('ru', 'creators');

const paidDashboardSections: PaidDashboardSection[] = [
  { path: '/dashboard/progress', capability: 'progress', title: dashboardProgressPlanCopy.ru[0], hint: dashboardProgressPlanCopy.ru[1], previewItems: dashboardProgressPlanCopy.ru.slice(2, 5), nextAction: dashboardProgressPlanCopy.ru[5] },
  { path: '/dashboard/card', capability: 'maps', title: dashboardMapsPlanCopy.ru[0], hint: dashboardMapsPlanCopy.ru[1], previewItems: dashboardMapsPlanCopy.ru.slice(2, 5), nextAction: dashboardMapsPlanCopy.ru[5] },
  { path: '/dashboard/web-analytics', capability: 'web_analytics', title: dashboardWebAnalyticsPlanCopy.ru[0], hint: dashboardWebAnalyticsPlanCopy.ru[1], previewItems: dashboardWebAnalyticsPlanCopy.ru.slice(2, 5), nextAction: dashboardWebAnalyticsPlanCopy.ru[5] },
  { path: '/dashboard/finance', capability: 'finance', title: dashboardFinancePlanCopy.ru[0], hint: dashboardFinancePlanCopy.ru[1], previewItems: dashboardFinancePlanCopy.ru.slice(2, 5), nextAction: dashboardFinancePlanCopy.ru[5] },
  { path: '/dashboard/work-journal', capability: 'operator', title: dashboardOperatorPlanCopy.ru.journal[0], hint: dashboardOperatorPlanCopy.ru.journal[1], previewItems: dashboardOperatorPlanCopy.ru.journal.slice(2, 5), nextAction: dashboardOperatorPlanCopy.ru.journal[5] },
  { path: '/dashboard/average-ticket', capability: 'average_ticket', title: dashboardAverageTicketPlanCopy.ru[0], hint: dashboardAverageTicketPlanCopy.ru[1], previewItems: dashboardAverageTicketPlanCopy.ru.slice(2, 5), nextAction: dashboardAverageTicketPlanCopy.ru[5] },
  { path: '/dashboard/content', capability: 'social_content', title: dashboardContentPlanCopy.ru[0], hint: dashboardContentPlanCopy.ru[1], previewItems: dashboardContentPlanCopy.ru.slice(2, 5), nextAction: dashboardContentPlanCopy.ru[5] },
  { path: '/dashboard/ai-chat-promotion', capability: 'ai_visibility', title: russianAiPreview[0], hint: russianAiPreview[1], previewItems: russianAiPreview.slice(2, 5), nextAction: russianAiPreview[5] },
  { path: '/dashboard/influencers/operations', capability: 'influencers', title: russianCreatorsPreview[0], hint: russianCreatorsPreview[1], previewItems: russianCreatorsPreview.slice(2, 5), nextAction: russianCreatorsPreview[5] },
  { path: '/dashboard/operator', capability: 'operator', title: dashboardOperatorPlanCopy.ru.operator[0], hint: dashboardOperatorPlanCopy.ru.operator[1], previewItems: dashboardOperatorPlanCopy.ru.operator.slice(2, 5), nextAction: dashboardOperatorPlanCopy.ru.operator[5] },
  { path: '/dashboard/telegram-radar', capability: 'telegram_radar', title: dashboardChannelPlanCopy.ru.radar[0], hint: dashboardChannelPlanCopy.ru.radar[1], previewItems: dashboardChannelPlanCopy.ru.radar.slice(2, 5), nextAction: dashboardChannelPlanCopy.ru.radar[5] },
  { path: '/dashboard/agents', capability: 'agents', title: dashboardAutomationPlanCopy.ru[0], hint: dashboardAutomationPlanCopy.ru[1], previewItems: dashboardAutomationPlanCopy.ru.slice(2, 5), nextAction: dashboardAutomationPlanCopy.ru[5] },
  { path: '/dashboard/chats', capability: 'chats', title: dashboardChannelPlanCopy.ru.chats[0], hint: dashboardChannelPlanCopy.ru.chats[1], previewItems: dashboardChannelPlanCopy.ru.chats.slice(2, 5), nextAction: dashboardChannelPlanCopy.ru.chats[5] },
];

const LockedSectionPreview = ({ section, currentTierName, paywallHref, copy }: { section: PaidDashboardSection; currentTierName: string; paywallHref: string; copy: (typeof dashboardPlanCopy)[keyof typeof dashboardPlanCopy] }) => (
  <section className="mx-auto max-w-4xl py-4 sm:py-8" aria-labelledby="locked-section-title">
    <div className="rounded-[28px] bg-white p-5 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_2px_5px_rgba(15,23,42,0.05),0_18px_48px_rgba(15,23,42,0.08)] sm:p-8">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
        <span className="rounded-full bg-slate-100 px-3 py-1.5">{copy[0]} · {currentTierName}</span>
        <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-800">{copy[1]}</span>
      </div>
      <h1 id="locked-section-title" className="mt-5 max-w-2xl text-balance text-2xl font-bold tracking-[-0.025em] text-slate-950 sm:text-3xl">{section.title}</h1>
      <p className="mt-3 max-w-2xl text-pretty text-sm leading-6 text-slate-600 sm:text-base">{section.hint}</p>

      <div className="mt-7 grid gap-3 sm:grid-cols-3" aria-label={copy[2]}>
        {section.previewItems.map((item, index) => (
          <div key={item} className="rounded-2xl bg-slate-50 p-4 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.05)]">
            <span className="tabular-nums text-xs font-bold text-slate-400">0{index + 1}</span>
            <p className="mt-2 text-pretty text-sm font-semibold leading-5 text-slate-800">{item}</p>
          </div>
        ))}
      </div>

      <div className="relative mt-4 overflow-hidden rounded-2xl bg-slate-50 p-4" aria-hidden="true">
        <div className="space-y-3 opacity-45 blur-[3px]">
          <div className="h-4 w-2/3 rounded-full bg-slate-300" />
          <div className="h-16 rounded-xl bg-slate-200" />
          <div className="h-16 rounded-xl bg-slate-200" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent to-white/80" />
      </div>

      <div className="mt-6 rounded-2xl bg-slate-950 p-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <p className="text-sm font-semibold">{copy[3]}</p>
          <p className="mt-1 max-w-xl text-pretty text-sm leading-6 text-slate-300">{section.nextAction}</p>
        </div>
        <a href={paywallHref} className="mt-4 inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-slate-950 transition-[background-color,scale] duration-150 hover:bg-slate-100 active:scale-[0.96] sm:mt-0">
          {copy[4]}
        </a>
      </div>
    </div>
  </section>
);

export const DashboardLayout = () => {
  const location = useLocation();
  const chatRoute = Boolean(useMatch('/dashboard/operator'));
  const { language } = useLanguage();
  const planCopy = dashboardPlanCopy[language];
  const [loadingLabel, , chatPanel, chatError, collapseChat, openingChat] = dashboardShellCopy[language];
  const chatLauncherLabel = workCoherenceCopy(language).chat;
  const [chatOpen, setChatOpen] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);
  const [chatRetry, setChatRetry] = useState(0);
  const chatTrigger = useRef<HTMLButtonElement>(null);
  const restoreChatFocus = useRef(false);
  const closeChat = () => {
    restoreChatFocus.current = true;
    setChatOpen(false);
  };
  useEffect(() => {
    if (!chatOpen && restoreChatFocus.current) {
      restoreChatFocus.current = false;
      chatTrigger.current?.focus();
    }
  }, [chatOpen]);
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState<DashboardBusiness[]>([]);
  const [currentBusinessId, setCurrentBusinessId] = useState<string | null>(null);
  const [currentBusiness, setCurrentBusiness] = useState<DashboardBusiness | null>(null);
  const [controlScope, setControlScope] = useState<ControlScope | null>(null);
  const [membershipReloadError, setMembershipReloadError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.localStorage.getItem('dashboard_sidebar_collapsed') === 'true';
  });
  const prepared = usePreparedCabinet(
    user && !user.demo_mode && controlScope?.kind === 'business' ? currentBusinessId : null,
    location.pathname, location.search,
  );
  const scopeRevisionRef = useRef(0);
  const isLeadBusiness = useCallback((business: DashboardBusiness) => {
    const moderationStatus = String(business?.moderation_status || '').trim().toLowerCase();
    const entityGroup = String(business?.entity_group || '').trim().toLowerCase();
    const description = String(business?.description || '').trim().toLowerCase();
    return (
      business?.is_lead_business === true ||
      moderationStatus === 'lead_outreach' ||
      entityGroup === 'lead' ||
      description.startsWith('lead shadow business for outreach lead')
    );
  }, []);
  const filterOutLeads = useCallback((items: DashboardBusiness[]) => (items || []).filter((business) => !isLeadBusiness(business)), [isLeadBusiness]);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await newAuth.getCurrentUser();
        if (!currentUser) {
          setLoading(false);
          return;
        }

        setUser(currentUser);

        // Проверяем, есть ли бизнес, выбранный из админской страницы
        const adminSelectedBusinessId = currentUser.demo_mode
          ? null
          : localStorage.getItem('admin_selected_business_id');
        if (adminSelectedBusinessId) {
          localStorage.removeItem('admin_selected_business_id');
        }

        // Используем данные, полученные из newAuth.getCurrentUser(), вместо повторного запроса
        const businessesData = demoScopedBusinesses(filterOutLeads(currentUser.businesses || []), Boolean(currentUser.demo_mode), currentUser.demo_scope_business_id);

        if (businessesData.length > 0) {
          setBusinesses(businessesData);

          // An authenticated deep link selects its business before child APIs run.
          let businessToSelect;
          const linkedBusinessId = new URLSearchParams(window.location.search).get('business_id');
          if (linkedBusinessId) {
            businessToSelect = businessesData.find((business) => business.id === linkedBusinessId);
          }
          if (!businessToSelect && adminSelectedBusinessId) {
            businessToSelect = businessesData.find((business) => business.id === adminSelectedBusinessId);
          }

          if (!businessToSelect) {
            const businessStorageKey = selectedBusinessStorageKey(Boolean(currentUser.demo_mode));
            const savedBusinessId = localStorage.getItem(businessStorageKey);
            businessToSelect = savedBusinessId
              ? businessesData.find((business) => business.id === savedBusinessId) || businessesData[0]
              : businessesData[0];
          }

          setCurrentBusinessId(businessToSelect.id);
          setCurrentBusiness(businessToSelect);
          const restoredScope = resolveDashboardBusinessScope(businessToSelect, linkedBusinessId ? (new URLSearchParams(window.location.search).get('scope_type') === 'network' ? 'network' : 'business') : undefined, Boolean(currentUser.demo_mode));
          setControlScope(restoredScope);
          localStorage.setItem(controlScopeStorageKey(Boolean(currentUser.demo_mode)), JSON.stringify(restoredScope));
          localStorage.setItem(selectedBusinessStorageKey(Boolean(currentUser.demo_mode)), businessToSelect.id);
        } else {
          setBusinesses([]);
          setCurrentBusinessId(null);
          setCurrentBusiness(null);
          setControlScope(null);
          clearStoredDashboardScope(Boolean(currentUser.demo_mode));
        }
      } catch (error) {
        console.error('Ошибка загрузки пользователя:', error);
      } finally {
        setLoading(false);
      }
    };

    void fetchUser();
  }, [filterOutLeads]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem('dashboard_sidebar_collapsed', sidebarCollapsed ? 'true' : 'false');
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (typeof window === 'undefined' || location.pathname === '/dashboard/profile') return;
    window.sessionStorage.setItem('localos_checkout_return_to', `${location.pathname}${location.search}`);
  }, [location.pathname, location.search]);

  const handleBusinessChange = useCallback(async (businessId: string, requestedKind?: 'business' | 'network') => {
    const business = businesses.find(b => b.id === businessId);
    if (business) {
      scopeRevisionRef.current += 1;
      setCurrentBusinessId(businessId);
      setCurrentBusiness(business);
      const nextScope = resolveDashboardBusinessScope(business, requestedKind, Boolean(user?.demo_mode));
      setControlScope(nextScope);
      if (!requestedKind) {
        const params = new URLSearchParams(location.search);
        for (const key of ['journey_action','work_ref','return_to','item_id','plan_id','lead','lead_id','campaign_id','collaboration_id','creator_id','run_id','draft_id','entry','search_task_id','company_filter','field','rule','document','source_entry']) params.delete(key);
        params.set('business_id', businessId); params.set('scope_type', nextScope.kind);
        navigate({pathname: location.pathname, search: '?' + params, hash: ''}, {replace:true});
      }
      localStorage.setItem(controlScopeStorageKey(Boolean(user?.demo_mode)), JSON.stringify(nextScope));
      localStorage.setItem(selectedBusinessStorageKey(Boolean(user?.demo_mode)), businessId);
    }
  }, [businesses, user?.demo_mode, location.pathname, location.search, navigate]);

  const appliedBusinessLink = useRef('');
  useEffect(() => {
    const requestedBusiness = new URLSearchParams(location.search).get('business_id');
    const linkKey = `${location.pathname}${location.search}`;
    if (!requestedBusiness) { appliedBusinessLink.current = ''; return; }
    if (appliedBusinessLink.current === linkKey || !businesses.some((business) => business.id === requestedBusiness)) return;
    // Resolve only against the authenticated list, once per link. A later manual
    // business switch is not overwritten by a query parameter left in the URL.
    appliedBusinessLink.current = linkKey;
    void handleBusinessChange(requestedBusiness, new URLSearchParams(location.search).get('scope_type') === 'network' ? 'network' : 'business');
  }, [location.pathname, location.search, businesses, handleBusinessChange]);

  const updateBusiness = (businessId: string, updates: Partial<DashboardBusiness>) => {
    const updatedBusinesses = businesses.map(b =>
      b.id === businessId ? { ...b, ...updates } : b
    );
    setBusinesses(updatedBusinesses);

    // Обновляем текущий бизнес, если он был изменен
    if (currentBusinessId === businessId) {
      const updatedBusiness = updatedBusinesses.find(b => b.id === businessId);
      if (updatedBusiness) {
        setCurrentBusiness(updatedBusiness);
      }
    }
  };

  const selectControlScope = (nextScope: ControlScope) => {
    if (nextScope.kind === 'platform' && user?.is_superadmin) {
      scopeRevisionRef.current += 1;
      setControlScope(nextScope);
      localStorage.setItem(controlScopeStorageKey(Boolean(user?.demo_mode)), JSON.stringify(nextScope));
      return;
    }
    const target = businesses.find((business) => business.id === nextScope.id);
    if (target) void handleBusinessChange(target.id, nextScope.kind === 'network' ? 'network' : 'business');
  };

  const reloadBusinesses = async () => {
    scopeRevisionRef.current += 1;
    const requestScopeRevision = scopeRevisionRef.current;
    const demoMode = Boolean(user?.demo_mode);
    setMembershipReloadError(false);
    try {
      const data: { businesses?: DashboardBusiness[] } = await newAuth.makeRequest('/auth/me');
      if (scopeRevisionRef.current !== requestScopeRevision) return;

      const businessesData = demoScopedBusinesses(filterOutLeads(data.businesses || []), demoMode, user?.demo_scope_business_id);
      if (Array.isArray(businessesData) && businessesData.length > 0) {
        setBusinesses(businessesData);
        const updatedBusiness = businessesData.find((business) => business.id === currentBusinessId);
        if (updatedBusiness) {
          setCurrentBusinessId(updatedBusiness.id);
          setCurrentBusiness(updatedBusiness);
          if (controlScope?.kind === 'network' && controlScope.id !== updatedBusiness.network_id) {
            const nextScope: ControlScope = { kind: 'business', id: updatedBusiness.id, name: updatedBusiness.name };
            setControlScope(nextScope);
            localStorage.setItem(controlScopeStorageKey(demoMode), JSON.stringify(nextScope));
          }
        } else {
          const replacementBusiness = businessesData[0];
          const nextScope = resolveDashboardBusinessScope(replacementBusiness, undefined, Boolean(user?.demo_mode));
          setCurrentBusinessId(replacementBusiness.id);
          setCurrentBusiness(replacementBusiness);
          setControlScope(nextScope);
          localStorage.setItem(selectedBusinessStorageKey(demoMode), replacementBusiness.id);
          localStorage.setItem(controlScopeStorageKey(demoMode), JSON.stringify(nextScope));
        }
      } else {
        setBusinesses([]);
        setCurrentBusinessId(null);
        setCurrentBusiness(null);
        setControlScope(null);
        clearStoredDashboardScope(demoMode);
      }
    } catch (error) {
      if (scopeRevisionRef.current !== requestScopeRevision) return;
      if (error instanceof HttpError && error.status === 403) {
        setBusinesses([]);
        setCurrentBusinessId(null);
        setCurrentBusiness(null);
        setControlScope(null);
        clearStoredDashboardScope(demoMode);
        return;
      }
      console.error('Ошибка перезагрузки бизнесов:', error);
      setMembershipReloadError(true);
    }
  };

  const canUseOperator = Boolean(user && !user.demo_mode &&
    (user.is_superadmin || getCapabilityAccessForBusiness(currentBusiness, 'operator').allowed));
  useEffect(() => {
    if (chatRoute && canUseOperator) setChatStarted(true);
  }, [chatRoute, canUseOperator]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.08),_transparent_32%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)]">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-slate-900"></div>
          <p className="mt-4 text-sm font-medium text-slate-600" role="status">{loadingLabel}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    const loginParams = new URLSearchParams({ lang: language });
    if (location.pathname === "/dashboard/max") loginParams.set("return_to", "/dashboard/max");
    return <Navigate to={`/login?${loginParams}`} replace />;
  }

  const lockedPaidSection = paidDashboardSections.find((section) => (
    (chatRoute && section.capability === 'operator' && section.path === '/dashboard/operator') ||
      location.pathname === section.path || location.pathname.startsWith(`${section.path}/`)
  ));
  const ownsBlockAccess = location.pathname === '/dashboard/influencers'
    || location.pathname === '/dashboard/partnerships'
    || location.pathname === '/dashboard/promotion/partnerships'
    || location.pathname === '/dashboard/promotion';
  const sectionCopy = lockedPaidSection?.capability === 'maps' ? dashboardMapsPlanCopy[language]
    : lockedPaidSection?.capability === 'progress' ? dashboardProgressPlanCopy[language]
    : lockedPaidSection?.capability === 'finance' ? dashboardFinancePlanCopy[language]
    : lockedPaidSection?.capability === 'average_ticket' ? dashboardAverageTicketPlanCopy[language]
    : lockedPaidSection?.capability === 'social_content' ? dashboardContentPlanCopy[language]
    : lockedPaidSection?.capability === 'web_analytics' ? dashboardWebAnalyticsPlanCopy[language]
    : lockedPaidSection?.capability === 'ai_visibility' ? dashboardAcquisitionPlanCopy(language, 'ai')
    : lockedPaidSection?.capability === 'influencers' ? dashboardAcquisitionPlanCopy(language, 'creators')
    : lockedPaidSection?.capability === 'agents' ? dashboardAutomationPlanCopy[language]
    : lockedPaidSection?.capability === 'telegram_radar' ? dashboardChannelPlanCopy[language].radar
    : lockedPaidSection?.capability === 'chats' ? dashboardChannelPlanCopy[language].chats
    : lockedPaidSection?.path === '/dashboard/operator' ? dashboardOperatorPlanCopy[language].operator
    : lockedPaidSection?.path === '/dashboard/work-journal' ? dashboardOperatorPlanCopy[language].journal : undefined;
  const localizedPaidSection = lockedPaidSection && sectionCopy ? {
    ...lockedPaidSection, title: sectionCopy[0], hint: sectionCopy[1],
    previewItems: sectionCopy.slice(2, 5), nextAction: sectionCopy[5],
  } : lockedPaidSection;
  const sectionAccess = lockedPaidSection ? getCapabilityAccessForBusiness(currentBusiness, lockedPaidSection.capability) : null;
  const [, , , , , mapsPlan, acquisitionPlan, managementPlan] = miniAppPaywallCopy[language];
  const currentTierName = sectionAccess?.tier === 'starter' ? mapsPlan
    : sectionAccess?.tier === 'professional' ? acquisitionPlan
    : sectionAccess?.tier === 'concierge' ? managementPlan
    : sectionAccess?.tier && sectionAccess.tier !== 'none' ? sectionAccess.tierName
    : planCopy[5];
  const shouldLockPaidSection = Boolean(lockedPaidSection && !ownsBlockAccess && !user.demo_mode && !user.is_superadmin && !sectionAccess?.allowed);
  const canOpenChat = canUseOperator && Boolean(currentBusinessId || controlScope?.kind === 'platform');
  const fullChat = chatRoute && canUseOperator;
  const dockedChat = !chatRoute && canOpenChat && chatOpen;
  const chatVisible = fullChat || dockedChat;
  const scopeKey = `${currentBusinessId || 'none'}:${controlScope?.kind || 'none'}:${controlScope?.id || 'none'}`;
  const operatorContext = { user, currentBusinessId, currentBusiness, controlScope };
  const paywallReturnTo = `${location.pathname}${location.search}`;
  const paywallHref = `/dashboard/profile?focus=subscription&tier=${encodeURIComponent(sectionAccess?.requiredTier || 'starter')}&return_to=${encodeURIComponent(paywallReturnTo)}#subscription`;

  return (
    <GuidedTourProvider user={user}>
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.06),_transparent_30%),linear-gradient(180deg,_#f8fafc_0%,_#f6f8fc_100%)] text-slate-900">
      <DashboardSidebar
        isMobile={false}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        unreadMenus={prepared.unreadMenus}
        webTrackingAvailable={currentBusiness?.web_tracking_available === true}
      />
      <div className={`flex flex-col min-h-screen transition-all duration-300 ${sidebarCollapsed ? 'md:pl-24' : 'md:pl-72'} ${dockedChat ? 'min-[1440px]:pr-96' : ''}`}>
        <DashboardHeader
          businesses={businesses}
          currentBusinessId={currentBusinessId}
          currentBusiness={currentBusiness}
          onBusinessChange={handleBusinessChange}
          controlScope={controlScope}
          onControlScopeChange={selectControlScope}
          isSuperadmin={user.is_superadmin}
          user={user}
        />
        {user.demo_mode ? <DemoModeBanner /> : null}
        <main className="flex-1 p-3 pb-24 sm:p-4 sm:pb-24 md:pb-4 lg:p-6"><WorkReturnNotice />
          <div className="mx-auto w-full max-w-[1600px]">
            <div className="relative min-h-[60vh]">
              {membershipReloadError ? (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
                  <span>{planCopy[6]}</span>
                  <button type="button" onClick={() => void reloadBusinesses()} className="min-h-10 rounded-lg border border-amber-300 bg-white px-3 font-semibold transition-[background-color] hover:bg-amber-100">
                    {planCopy[8]}
                  </button>
                </div>
              ) : null}
              {prepared.failed && <div role="status" className="mb-4 text-sm">
                {planCopy[7]} <button className="underline" onClick={prepared.retry}>{planCopy[8]}</button>
              </div>}
              {(prepared.active || location.pathname === '/dashboard/today') && (
                <PreparedCabinetPanel businessId={currentBusinessId} sections={prepared.sections} active={prepared.active} />
              )}
              {shouldLockPaidSection && prepared.active ? null : shouldLockPaidSection && localizedPaidSection ? (
                <LockedSectionPreview
                  section={localizedPaidSection}
                  currentTierName={currentTierName}
                  copy={planCopy}
                  paywallHref={paywallHref}
                />
              ) : (
                <Outlet key={scopeKey} context={{ ...operatorContext, demoMode: Boolean(user.demo_mode), businesses, onControlScopeChange: selectControlScope, updateBusiness, reloadBusinesses, setBusinesses, onBusinessChange: handleBusinessChange }} />
              )}
              {(fullChat || canOpenChat) && <div
                id="dashboard-chat-panel"
                hidden={!chatVisible}
                role={fullChat ? undefined : 'region'}
                aria-label={fullChat ? undefined : chatPanel}
                className={fullChat ? 'mt-4' : dockedChat ? 'fixed inset-y-0 right-0 z-40 hidden w-96 border-l border-border bg-background shadow-xl md:block' : 'hidden'}
                onKeyDown={event => {
                  if (dockedChat && event.key === 'Escape' && !event.defaultPrevented) {
                    event.stopPropagation();
                    closeChat();
                  }
                }}
              >
                {(fullChat || chatStarted) && <ErrorBoundary key={`${scopeKey}:${chatRetry}`} fallback={<div className="space-y-3 p-4">
                  <p role="alert">{chatError}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => setChatRetry(value => value + 1)}>{workCoherenceCopy(language).retry}</Button>
                    {dockedChat && <Button size="sm" variant="ghost" onClick={closeChat}>{collapseChat}</Button>}
                  </div>
                </div>}>
                  <Suspense fallback={<div className="flex items-center justify-between gap-2 p-4 text-sm text-muted-foreground">
                    <p role="status">{openingChat}</p>
                    {dockedChat && <Button size="sm" variant="ghost" onClick={closeChat}>{collapseChat}</Button>}
                  </div>}>
                    <OperatorWorkspace context={operatorContext} panel={!fullChat} visible={chatVisible} onCollapse={closeChat} />
                  </Suspense>
                </ErrorBoundary>}
              </div>}
            </div>
          </div>
        </main>
      </div>
      {!chatRoute && canOpenChat && !dockedChat && (
        <button
          ref={chatTrigger}
          type="button"
          aria-label={chatLauncherLabel}
          aria-controls="dashboard-chat-panel"
          aria-expanded={false}
          onClick={() => {
            setChatStarted(true);
            setChatOpen(true);
          }}
          className="group fixed bottom-24 right-0 z-40 hidden h-14 w-16 items-center justify-center rounded-l-full border border-r-0 border-border bg-card text-card-foreground shadow-lg transition-shadow hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none md:flex"
        >
          <span className="relative size-10 overflow-hidden rounded-full bg-white" aria-hidden="true">
            <img src={logo} alt="" className="absolute left-1/2 top-1/2 size-[4.5rem] max-w-none -translate-x-1/2 -translate-y-[42%] [clip-path:inset(0_0_33%_0)]" />
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-full mr-2 whitespace-nowrap rounded-md border border-border bg-popover px-3 py-2 text-sm font-medium text-popover-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
          >
            {chatLauncherLabel}
          </span>
        </button>
      )}
      {/* Mobile sidebar overlay */}
      <MobileWorkNavigation />
      <div className="fixed bottom-0 right-0 z-40 flex min-h-14 w-16 items-center justify-center pb-[env(safe-area-inset-bottom)] md:hidden">
      <DashboardSidebar
        isMobile={true}
        onClose={() => setSidebarOpen(false)}
        unreadMenus={prepared.unreadMenus}
        webTrackingAvailable={currentBusiness?.web_tracking_available === true}
      />
      </div>
      </div>
    </GuidedTourProvider>
  );
};

const MobileWorkNavigation = () => {
 const { language } = useLanguage(); const copy = workNavigationCopy(language); const location = useLocation();
 return <nav aria-label={copy.groups.daily} className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-background pb-[env(safe-area-inset-bottom)] pr-16 md:hidden">{['today','operator','progress'].map(id => { const path = '/dashboard/' + (id === 'progress' ? 'progress' : id); return <Link key={id} to={path} aria-current={location.pathname === path ? 'page' : undefined} className="flex min-h-14 flex-1 items-center justify-center px-2 text-center text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring">{id === 'operator' ? workCoherenceCopy(language).chat : copy.label(id)}</Link>; })}</nav>;
};
