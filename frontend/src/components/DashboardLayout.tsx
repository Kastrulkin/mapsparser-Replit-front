import { isBranchWorkspacePilot, isJourneyShell } from '@/lib/branchWorkspacePilot';
import { ThemeProvider } from '@/components/theme-provider';
import './dashboard/DashboardTheme.css';
import { PreparedCabinetPanel } from './PreparedCabinet';
import { usePreparedCabinet } from './usePreparedCabinet';
import { LocalOSLogo } from './LocalOSLogo';
import { workCoherenceCopy } from '@/i18n/workCoherenceCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { workDestinations, workNavigationCopy } from '@/lib/workNavigation';
import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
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

const paidDashboardSections: PaidDashboardSection[] = [
  { path: '/dashboard/progress', capability: 'progress', title: 'Прогресс входит в тариф «Карты»', hint: 'Недельные задачи, повторная проверка и сравнение результата открываются на тарифе «Карты».', previewItems: ['Одна приоритетная задача', 'Прогресс недели', 'Сравнение до и после'], nextAction: 'После оплаты вы вернётесь к текущей задаче.' },
  { path: '/dashboard/card', capability: 'maps', title: 'Работа с картами входит в тариф «Карты»', hint: 'Аудит, услуги, отзывы, фото и новости для карточки открываются на тарифе «Карты».', previewItems: ['Проверка заполненности и свежести карточки', 'Сводка отзывов и услуг', 'План первых улучшений'], nextAction: 'После выбора тарифа здесь можно будет запустить аудит карточки. Сохранённую ссылку повторно добавлять не нужно.' },
  { path: '/dashboard/web-analytics', capability: 'web_analytics', title: 'Аналитика сайта входит в тариф «Карты»', hint: 'Установите tracker-скрипт и получите первые события поведения пользователей.', previewItems: ['Посещения и источники трафика', 'Звонки, формы и переходы в мессенджеры', 'Статус подключения tracker-скрипта'], nextAction: 'После подключения главным шагом будет установка скрипта на сайт.' },
  { path: '/dashboard/finance', capability: 'finance', title: 'Финансы входят в тариф «Управление»', hint: 'Импорт, показатели и рекомендации по выручке доступны на старшем тарифе.', previewItems: ['Выручка, расходы и маржа', 'Динамика по периодам', 'Точки, где бизнес теряет деньги'], nextAction: 'После оплаты вы вернётесь сюда и загрузите первые продажи.' },
  { path: '/dashboard/work-journal', capability: 'operator', title: 'Рабочий журнал', hint: 'Работа команды через Оператора', previewItems: ['Наблюдения', 'Рекомендации', 'Правила владельца'], nextAction: 'Выберите доступный тариф управления.' },
  { path: '/dashboard/average-ticket', capability: 'average_ticket', title: 'Средний чек входит в тариф «Управление»', hint: 'Пакеты услуг и сценарии допродажи доступны на старшем тарифе.', previewItems: ['Пары основных и дополнительных услуг', 'Пакеты с прозрачной выгодой', 'Метрики роста среднего чека'], nextAction: 'После оплаты LocalOS соберёт первую матрицу из текущих услуг.' },
  { path: '/dashboard/content', capability: 'social_content', title: 'Контент для соцсетей входит в тариф «Управление»', hint: 'Контент-планы, адаптация под каналы и контролируемое размещение доступны на тарифе «Управление». Новости для карточек входят в тариф «Карты» и открываются в разделе «Карты и отзывы».', previewItems: ['Календарь публикаций по каналам', 'Черновики в формате каждой площадки', 'Проверка и ручное подтверждение размещения'], nextAction: 'После оплаты вы вернётесь к контент-плану и выберете первый канал.' },
  { path: '/dashboard/ai-chat-promotion', capability: 'ai_visibility', title: 'AI-видимость входит в тариф «Привлечение»', hint: 'Проверки и рекомендации по AI-выдаче входят в контур привлечения.', previewItems: ['Проверка упоминаний бизнеса', 'Недостающие факты для AI-ответов', 'План роста видимости'], nextAction: 'После оплаты вернём вас к первой проверке AI-выдачи.' },
  { path: '/dashboard/influencers/operations', capability: 'influencers', title: 'Полная работа с инфлюенсерами входит в тариф «Привлечение»', hint: 'Откроются сообщения, каналы, размещения и подтверждённая отправка.', previewItems: ['Подбор локальных авторов', 'Предложение и черновики сообщений', 'Статусы размещений'], nextAction: 'Откройте тариф, чтобы продолжить работу с выбранными авторами.' },
  { path: '/dashboard/operator', capability: 'operator', title: 'Оператор входит в тариф «Управление»', hint: 'Единый рабочий центр задач и запусков доступен на старшем тарифе.', previewItems: ['Единая очередь задач', 'Черновики с ручным подтверждением', 'Журнал запусков и ошибок'], nextAction: 'После оплаты Оператор покажет первую задачу, которая требует вашего решения.' },
  { path: '/dashboard/telegram-radar', capability: 'telegram_radar', title: 'Telegram-радар входит в тариф «Карты»', hint: 'Сбор отраслевых публикаций доступен вместе с работой над карточкой.', previewItems: ['Темы, которые обсуждают в вашей отрасли', 'Новые возможности и риски', 'Краткая ежедневная сводка'], nextAction: 'После оплаты сохраним ваши ключевые темы и запустим сбор.' },
  { path: '/dashboard/agents', capability: 'agents', title: 'Автоматизация входит в тариф «Управление»', hint: 'Настройка и запуск автоматизаций доступны на старшем тарифе.', previewItems: ['Задачи по расписанию', 'Результаты и статусы', 'Ручные подтверждения важных шагов'], nextAction: 'После оплаты выберите первую повторяющуюся задачу для настройки.' },
  { path: '/dashboard/chats', capability: 'chats', title: 'Рабочие чаты входят в тариф «Управление»', hint: 'Подключение и обработка сообщений доступны на старшем тарифе.', previewItems: ['Входящие диалоги в одной очереди', 'Черновики ответов', 'Статус канала и ручная отправка'], nextAction: 'После оплаты подключите первый канал и проверьте тестовый диалог.' },
];

const LockedSectionPreview = ({ section, currentTierName, paywallHref }: { section: PaidDashboardSection; currentTierName: string; paywallHref: string }) => {
  const { language } = useLanguage();
  const destination = workDestinations.find(item => item.path === section.path);
  return (
  <section className="space-y-5" aria-labelledby="locked-section-title">
    <DashboardPageHeader title={destination ? workNavigationCopy(language).label(destination.id) : section.title} />
    <div className="max-w-4xl rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
        <span className="rounded-full bg-slate-100 px-3 py-1.5">Сейчас: {currentTierName}</span>
        <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-800">Откроется после повышения</span>
      </div>
      <h2 id="locked-section-title" className="mt-4 text-balance text-lg font-medium text-foreground">{section.title}</h2>
      <p className="mt-3 max-w-2xl text-pretty text-sm leading-6 text-slate-600 sm:text-base">{section.hint}</p>

      <div className="mt-7 grid gap-3 sm:grid-cols-3" aria-label="Пример результата">
        {section.previewItems.map(item => (
          <div key={item} className="rounded-2xl bg-slate-50 p-4 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.05)]">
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
          <p className="text-sm font-semibold">Следующий шаг</p>
          <p className="mt-1 max-w-xl text-pretty text-sm leading-6 text-slate-300">{section.nextAction}</p>
        </div>
        <a href={paywallHref} className="mt-4 inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-slate-950 transition-[background-color,scale] duration-150 hover:bg-slate-100 active:scale-[0.96] sm:mt-0">
          Выбрать подходящий тариф
        </a>
      </div>
    </div>
  </section>
  );
};

const DashboardWorkspace = () => {
  const location = useLocation();
  const chatRoute = Boolean(useMatch('/dashboard/operator'));
  const { language } = useLanguage();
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

          if (isJourneyShell() && (!isBranchWorkspacePilot(businessToSelect.id) || currentUser.demo_mode)) {
            window.location.replace(currentUser.demo_mode ? '/dashboard/today' : '/dashboard/today?business_id=' + encodeURIComponent(businessToSelect.id));
            return;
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

  // A direct refresh must keep the same isolated release and cabinet.
  useEffect(() => {
    if (!isJourneyShell() || !isBranchWorkspacePilot(currentBusinessId) || !currentBusinessId) return;
    const params = new URLSearchParams(location.search);
    if (params.has('business_id')) return;
    params.set('business_id', currentBusinessId);
    navigate({ pathname: location.pathname, search: '?' + params, hash: location.hash }, { replace: true });
  }, [currentBusinessId, location.pathname, location.search, location.hash, navigate]);

  const handleBusinessChange = useCallback(async (businessId: string, requestedKind?: 'business' | 'network') => {
    const business = businesses.find(b => b.id === businessId);
    if (business) {
      scopeRevisionRef.current += 1;
      if (isJourneyShell() && !isBranchWorkspacePilot(businessId)) {
        window.location.replace('/dashboard/today?business_id=' + encodeURIComponent(businessId));
        return;
      }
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
          <p className="mt-4 text-sm font-medium text-slate-600">Загрузка кабинета...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={location.pathname === "/dashboard/max" ? "/login?return_to=%2Fdashboard%2Fmax" : "/login"} replace />;
  }

  const lockedPaidSection = paidDashboardSections.find((section) => (
    (chatRoute && section.capability === 'operator' && section.path === '/dashboard/operator') ||
      location.pathname === section.path || location.pathname.startsWith(`${section.path}/`)
  ));
  const ownsBlockAccess = location.pathname === '/dashboard/influencers'
    || location.pathname === '/dashboard/partnerships'
    || location.pathname === '/dashboard/promotion/partnerships'
    || location.pathname === '/dashboard/promotion';
  const sectionAccess = lockedPaidSection ? getCapabilityAccessForBusiness(currentBusiness, lockedPaidSection.capability) : null;
  const shouldLockPaidSection = Boolean(lockedPaidSection && !ownsBlockAccess && !user.demo_mode && !user.is_superadmin && !sectionAccess?.allowed);
  const canOpenChat = canUseOperator && Boolean(currentBusinessId || controlScope?.kind === 'platform');
  const fullChat = chatRoute && canUseOperator;
  const dockedChat = !chatRoute && canOpenChat && chatOpen;
  const chatVisible = fullChat || dockedChat;
  const chatLauncherLabel = workCoherenceCopy(language).chat;
  const scopeKey = `${currentBusinessId || 'none'}:${controlScope?.kind || 'none'}:${controlScope?.id || 'none'}`;
  const operatorContext = { user, currentBusinessId, currentBusiness, controlScope };
  const paywallReturnTo = `${location.pathname}${location.search}`;
  const paywallHref = `/dashboard/profile?focus=subscription&tier=${encodeURIComponent(sectionAccess?.requiredTier || 'starter')}&return_to=${encodeURIComponent(paywallReturnTo)}#subscription`;

  return (
    <GuidedTourProvider user={user}>
      <div className="min-h-screen bg-background text-foreground">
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
        <main className="dashboard-workspace flex-1 p-3 pb-24 sm:p-4 sm:pb-24 md:pb-4 lg:p-6"><WorkReturnNotice />
          <div className="mx-auto w-full max-w-[1600px]">
            <div className="relative min-h-[60vh]">
              {membershipReloadError ? (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
                  <span>Не удалось обновить доступ. Текущий бизнес сохранён — повторите попытку.</span>
                  <button type="button" onClick={() => void reloadBusinesses()} className="min-h-10 rounded-lg border border-amber-300 bg-white px-3 font-semibold transition-[background-color] hover:bg-amber-100">
                    Повторить
                  </button>
                </div>
              ) : null}
              {prepared.failed && <div role="status" className="mb-4 text-sm">
                Не удалось обновить подготовленные материалы. <button className="underline" onClick={prepared.retry}>Повторить</button>
              </div>}
              {(prepared.active || location.pathname === '/dashboard/today') && (
                <PreparedCabinetPanel businessId={currentBusinessId} sections={prepared.sections} active={prepared.active} />
              )}
              {shouldLockPaidSection && prepared.active ? null : shouldLockPaidSection && lockedPaidSection ? (
                <LockedSectionPreview
                  section={lockedPaidSection}
                  currentTierName={sectionAccess?.tierName || 'Без тарифа'}
                  paywallHref={paywallHref}
                />
              ) : (
                <Outlet key={scopeKey} context={{ ...operatorContext, demoMode: Boolean(user.demo_mode), businesses, onControlScopeChange: selectControlScope, updateBusiness, reloadBusinesses, setBusinesses, onBusinessChange: handleBusinessChange }} />
              )}
              {(fullChat || canOpenChat) && <div
                id="dashboard-chat-panel"
                hidden={!chatVisible}
                role={fullChat ? undefined : 'region'}
                aria-label={fullChat ? undefined : language === 'ru' ? 'Боковой чат' : 'Chat panel'}
                className={fullChat ? 'min-w-0' : dockedChat ? 'fixed inset-y-0 right-0 z-40 hidden w-96 border-l border-border bg-background shadow-xl md:block' : 'hidden'}
                onKeyDown={event => {
                  if (dockedChat && event.key === 'Escape' && !event.defaultPrevented) {
                    event.stopPropagation();
                    closeChat();
                  }
                }}
              >
                {(fullChat || chatStarted) && <ErrorBoundary key={`${scopeKey}:${chatRetry}`} fallback={<div className="space-y-3 p-4">
                  <p role="alert">{language === 'ru' ? 'Не удалось открыть чат.' : 'Could not open chat.'}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => setChatRetry(value => value + 1)}>{workCoherenceCopy(language).retry}</Button>
                    {dockedChat && <Button size="sm" variant="ghost" onClick={closeChat}>{language === 'ru' ? 'Свернуть чат' : 'Collapse chat'}</Button>}
                  </div>
                </div>}>
                  <Suspense fallback={<div className="flex items-center justify-between gap-2 p-4 text-sm text-muted-foreground">
                    <p role="status">{language === 'ru' ? 'Открываем чат…' : 'Opening chat…'}</p>
                    {dockedChat && <Button size="sm" variant="ghost" onClick={closeChat}>{language === 'ru' ? 'Свернуть чат' : 'Collapse chat'}</Button>}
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
          <LocalOSLogo mark alt="" />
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

export const DashboardLayout = () => <ThemeProvider><DashboardWorkspace /></ThemeProvider>;
