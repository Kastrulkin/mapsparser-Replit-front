import { AlertTriangle, BarChart3, Building2, CalendarClock, ChevronRight, DatabaseZap } from 'lucide-react';

export type AnalyticsLevel = { level?: string; label?: string; next_unlock?: string | null };
export type GrowthRhythm = { active_weeks?: number; status?: string; label?: string };

export type DataHealth = {
  status?: 'fresh' | 'due' | 'stale' | 'missing' | string;
  source?: string;
  source_updated_at?: string | null;
  age_days?: number | null;
  record_count?: number;
  coverage?: string[];
  missing?: string[];
};

export type LocationHealth = DataHealth & {
  business_id?: string;
  location_name?: string;
  analytics_level?: AnalyticsLevel | null;
  rhythm?: GrowthRhythm | null;
};

export type LocationSummary = { total?: number; fresh?: number; due?: number; stale?: number; missing?: number };

export type AnalyticsModule = {
  key?: string;
  label?: string;
  status?: 'ready' | 'available' | 'locked' | string;
  next_unlock?: string | null;
  missing_inputs?: string[];
  ready_locations?: number;
  total_locations?: number;
};

export type LocationBreakdown = {
  business_id?: string;
  business_name?: string;
  data_health?: DataHealth | null;
  analytics_level?: AnalyticsLevel | null;
  rhythm?: GrowthRhythm | null;
  analytics_modules?: AnalyticsModule[];
};

export type ProblemLocation = {
  business_id?: string;
  business_name?: string;
  data_health_status?: string;
  problem_areas?: string[];
  target_scope?: { kind?: string; id?: string };
  focus_action?: { screen?: string; cta_url?: string } | null;
};

export type NetworkSummary = {
  locations_count?: number;
  problem_locations_count?: number;
  healthy_locations_count?: number;
  finance?: LocationSummary | null;
};

export type GrowthLoop = {
  mission_id?: string;
  status?: string;
  data_health_status?: string;
  analytics_level?: AnalyticsLevel;
  rhythm?: GrowthRhythm;
};

type GrowthLoopPanelProps = {
  growthLoop?: GrowthLoop | null;
  dataHealth?: DataHealth | null;
  analyticsLevel?: AnalyticsLevel | null;
  rhythm?: GrowthRhythm | null;
  scopeKind?: string;
  analyticsModules?: AnalyticsModule[];
  networkSummary?: NetworkSummary | null;
  problemLocations?: ProblemLocation[];
  locationBreakdown?: LocationBreakdown[];
  onOpenImport: () => void;
  onOpenDetails?: () => void;
  onOpenLocation?: (businessId: string, screen: string) => void;
  showImportAction?: boolean;
};

const freshnessCopy = (health?: DataHealth | null) => {
  switch (health?.status) {
    case 'fresh': return { label: 'Данные актуальны', detail: 'Расчёты сделаны по последним загруженным показателям.', tone: 'text-emerald-300' };
    case 'due': return { label: 'Добавьте показатели за новую неделю', detail: 'Обновите показатели, чтобы видеть текущую картину.', tone: 'text-amber-300' };
    case 'stale': return { label: 'Обновите показатели бизнеса', detail: 'Последние данные относятся к прошлому периоду.', tone: 'text-amber-300' };
    default: return { label: 'Показателей пока нет', detail: 'Добавьте выручку, средний чек и загрузку за неделю.', tone: 'text-zinc-300' };
  }
};

const historyCopy = (rhythm?: GrowthRhythm | null) => {
  if (rhythm?.status === 'active') return 'Можно сравнивать недели';
  if (rhythm?.status === 'forming' || Number(rhythm?.active_weeks || 0) > 0) return 'История показателей собирается';
  return 'Нет данных за последние 8 недель';
};

const analyticsCopy = (analytics?: AnalyticsLevel | null, health?: DataHealth | null) => {
  if (health?.status === 'missing') return { label: 'Сначала внесите показатели', detail: 'После загрузки появятся выручка, средний чек и первые подсказки.' };
  if (health?.status === 'stale') return { label: 'Расчёты нужно обновить', detail: 'Добавьте данные за последнюю неделю, чтобы рекомендации были актуальными.' };
  if (analytics?.level === 'advanced') return { label: 'Доступно сравнение периодов', detail: 'Можно проверить динамику и влияние выполненных действий.' };
  return { label: 'Основные показатели готовы', detail: 'Можно посмотреть выручку, средний чек и загрузку.' };
};

const moduleStatusCopy = (module: AnalyticsModule) => {
  if (module.status === 'ready') return 'Можно смотреть';
  if (module.status === 'available') return module.total_locations ? `${module.ready_locations || 0} из ${module.total_locations}` : 'Обновите показатели';
  return 'Не хватает данных';
};

const moduleDetailCopy = (module: AnalyticsModule) => {
  if (module.status === 'ready') return null;
  if (module.status === 'available') return module.total_locations ? 'Расчёт готов не по всем точкам.' : 'Добавьте данные за последнюю неделю.';
  if (module.missing_inputs?.length) return `Нужно добавить: ${module.missing_inputs.join(', ')}.`;
  return 'Добавьте данные, чтобы открыть этот расчёт.';
};

const locationStatus = (status?: string) => {
  if (status === 'stale') return { label: 'Нужно обновить', tone: 'text-amber-300 bg-amber-400/10' };
  if (status === 'due') return { label: 'Пора обновить', tone: 'text-amber-200 bg-amber-400/10' };
  if (status === 'fresh') return { label: 'Актуально', tone: 'text-emerald-300 bg-emerald-400/10' };
  return { label: 'Нет показателей', tone: 'text-zinc-400 bg-white/[0.05]' };
};

const problemScreen = (problem: ProblemLocation) => {
  if (problem.focus_action?.screen) return problem.focus_action.screen;
  const url = `${problem.focus_action?.cta_url || ''}`;
  if (url.includes('/card') || url.includes('/profile')) return 'cards';
  if (url.includes('/content')) return 'content';
  if (url.includes('/partnership')) return 'partnerships';
  if (url.includes('/agent')) return 'agents';
  if (url.includes('/average-ticket')) return 'finance';
  if (url.includes('/finance')) return 'finance_import';
  const area = problem.problem_areas?.[0];
  if (area === 'maps') return 'cards';
  if (area === 'content') return 'content';
  if (area === 'partnerships') return 'partnerships';
  if (area === 'automation') return 'agents';
  if (area === 'upsells') return 'finance';
  return ['missing', 'stale', 'due'].includes(problem.data_health_status || '') ? 'finance_import' : 'tasks';
};

export const GrowthLoopPanel = ({ growthLoop, dataHealth, analyticsLevel, rhythm: suppliedRhythm, scopeKind, analyticsModules = [], networkSummary, problemLocations = [], locationBreakdown = [], onOpenImport, onOpenDetails, onOpenLocation, showImportAction = true }: GrowthLoopPanelProps) => {
  const analytics = analyticsLevel || growthLoop?.analytics_level || (dataHealth?.status === 'fresh' || dataHealth?.status === 'due'
    ? { label: 'Базовая аналитика', next_unlock: 'Регулярно добавляйте продажи и расходы, чтобы видеть больше точек роста.' }
    : { label: 'Нужны данные', next_unlock: 'Добавьте показатели бизнеса, чтобы открыть аналитику.' });
  const rhythm = suppliedRhythm || growthLoop?.rhythm;
  if (!analytics && !rhythm && !dataHealth) return null;
  const freshness = freshnessCopy(dataHealth);
  const analyticsText = analyticsCopy(analytics, dataHealth);
  const isNetwork = scopeKind === 'network' || Number(networkSummary?.locations_count || 0) > 1;
  const financeSummary = networkSummary?.finance;
  const problems = problemLocations.slice(0, 5).map((problem) => ({
    problem,
    detail: locationBreakdown.find((item) => item.business_id === problem.business_id),
  }));

  if (onOpenDetails) {
    const canEnter = showImportAction && !isNetwork && dataHealth?.status !== 'fresh';
    const availableLocations = financeSummary?.fresh || 0;
    const totalLocations = financeSummary?.total || networkSummary?.locations_count || 0;
    return <section aria-labelledby="today-metrics-title" className="mt-6 rounded-[22px] border border-border bg-zinc-900 p-4 text-zinc-100">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.08] text-zinc-200">
          <BarChart3 aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id="today-metrics-title" className="text-sm font-semibold">Показатели бизнеса</h2>
          <p className={`mt-1 text-xs ${isNetwork ? 'text-zinc-300' : freshness.tone}`}>
            {isNetwork ? (totalLocations ? `Актуальные данные по ${availableLocations} из ${totalLocations} точек` : 'Показатели по точкам') : freshness.label}
          </p>
        </div>
      </div>
      {!isNetwork && (!dataHealth?.status || dataHealth.status === 'missing') &&
        <p className="mt-3 text-sm text-zinc-300">Добавьте выручку, средний чек и загрузку за неделю.</p>}
      <button type="button" onClick={canEnter ? onOpenImport : onOpenDetails} className="mt-3 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-white/[0.05] px-3 text-left text-sm font-medium hover:bg-white/10 focus-visible:outline focus-visible:outline-ring">
        {canEnter ? 'Внести показатели' : isNetwork ? 'Показатели по точкам' : 'Смотреть показатели'}
        <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
      </button>
    </section>;
  }

  return (
    <section className="mt-4 overflow-hidden rounded-[22px] bg-white/[0.035] shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
      <div className="p-4">
        <div className="flex items-center gap-2"><DatabaseZap className="h-4 w-4 text-muted-foreground" /><h2 className="text-balance text-sm font-semibold">Показатели бизнеса</h2></div>
        {showImportAction && !isNetwork ? <button type="button" onClick={onOpenImport} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-white/[0.06] px-3 text-xs font-semibold text-zinc-100 shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-[background-color,transform] active:scale-[0.96]">Внести показатели<ChevronRight className="h-4 w-4" /></button> : null}
        {isNetwork ? <div className="mt-3 rounded-[14px] bg-black/20 p-3">
          <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" /><b className="text-xs text-zinc-200">Данные по точкам</b><span className="ml-auto text-xs tabular-nums text-muted-foreground">{networkSummary?.locations_count || financeSummary?.total || 0} точек</span></div>
          <div className="mt-3 grid grid-cols-4 gap-1 text-center">
            {[[financeSummary?.fresh, 'Актуальны'], [financeSummary?.due, 'Пора обновить'], [financeSummary?.stale, 'Просрочены'], [financeSummary?.missing, 'Без данных']].map(([value, label]) => <div key={label} className="min-w-0"><b className="block tabular-nums text-zinc-200">{value || 0}</b><small className="block truncate text-[9px] text-muted-foreground">{label}</small></div>)}
          </div>
        </div> : null}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="min-w-0 rounded-[14px] bg-black/20 p-3">
            <small className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><DatabaseZap className="h-3.5 w-3.5" />Обновление показателей</small>
            <b className={`mt-2 block text-pretty text-xs ${freshness.tone}`}>{freshness.label}</b>
            <small className="mt-1 block text-pretty text-[10px] leading-4 text-muted-foreground">
              {dataHealth?.age_days !== null && dataHealth?.age_days !== undefined ? `${dataHealth.age_days} дн. с обновления` : freshness.detail}
            </small>
          </div>
          <div className="min-w-0 rounded-[14px] bg-black/20 p-3">
            <small className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><CalendarClock className="h-3.5 w-3.5" />За последние 8 недель</small>
            <b className="mt-2 block text-pretty text-xs text-zinc-200">{historyCopy(rhythm)}</b>
            <small className="mt-1 block text-pretty text-[10px] leading-4 text-muted-foreground">{rhythm?.active_weeks ? `Данные есть за ${rhythm.active_weeks} из 8 недель` : 'Добавьте показатели за неделю.'}</small>
          </div>
        </div>
        <div className="mt-3 rounded-[14px] bg-primary/[0.08] p-3">
          <small className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><BarChart3 className="h-3.5 w-3.5" />Что уже можно увидеть</small>
          <b className="mt-1 block text-xs text-zinc-200">{analyticsText.label}</b>
          <p className="mt-1 text-pretty text-[10px] leading-4 text-muted-foreground">{analyticsText.detail}</p>
        </div>
        {analyticsModules.length ? <div className="mt-3 grid gap-2">
          {analyticsModules.map((module) => <div key={module.key || module.label} className="flex min-h-11 items-center gap-3 rounded-[14px] bg-black/20 px-3 py-2">
            <span className="min-w-0 flex-1"><b className="block truncate text-[11px] text-zinc-300">{module.label || 'Показатели бизнеса'}</b>{moduleDetailCopy(module) ? <small className="mt-0.5 block truncate text-[9px] text-muted-foreground">{moduleDetailCopy(module)}</small> : null}</span>
            <small className={`shrink-0 rounded-full px-2 py-1 text-[9px] ${module.status === 'ready' ? 'bg-emerald-400/10 text-emerald-300' : module.status === 'available' ? 'bg-amber-400/10 text-amber-200' : 'bg-white/[0.05] text-muted-foreground'}`}>{moduleStatusCopy(module)}</small>
          </div>)}
        </div> : null}
        {isNetwork && problems.length ? <div className="mt-4">
          <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-300" /><b className="text-xs text-zinc-300">Где не хватает данных</b></div>
          <div className="mt-2 divide-y divide-white/[0.055]">
            {problems.map(({ problem, detail }) => {
              const status = locationStatus(problem.data_health_status || detail?.data_health?.status);
              const businessId = problem.target_scope?.id || problem.business_id;
              const content = <><span className="min-w-0 flex-1"><span className="flex items-center gap-2"><b className="truncate text-xs text-zinc-200">{problem.business_name || detail?.business_name || 'Точка'}</b><small className={`shrink-0 rounded-full px-2 py-1 text-[9px] ${status.tone}`}>{status.label}</small></span><small className="mt-1 block text-pretty text-[10px] leading-4 text-muted-foreground">{detail?.data_health?.status === 'missing' ? 'Добавьте показатели за неделю.' : 'Добавьте данные за последнюю неделю.'}</small></span>{businessId && onOpenLocation ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /> : null}</>;
              return businessId && onOpenLocation ? <button key={businessId} type="button" onClick={() => onOpenLocation(businessId, problemScreen(problem))} className="flex min-h-14 w-full items-center gap-3 py-3 text-left transition-transform active:scale-[0.96]">{content}</button> : <div key={businessId || problem.business_name} className="flex min-h-14 items-center gap-3 py-3">{content}</div>;
            })}
          </div>
        </div> : null}

      </div>
    </section>
  );
};
