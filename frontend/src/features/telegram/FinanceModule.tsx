import { financeDailyMetricsCopy, financeMetricKeys } from '@/i18n/financeDailyMetricsCopy';
import { miniAppAnalyticsCopy } from '@/i18n/miniAppAnalyticsCopy';
import { financeImportRowErrors } from '@/i18n/financeImportRowErrors';
import { financeDesktopImportCopy } from '@/i18n/financeDesktopImportCopy';
import { financeImportDisplay } from '@/i18n/miniAppFinanceImportFields';
import { financeSalesCopy } from '@/i18n/miniAppFinanceSalesCopy';
import { financeRecordsCopy } from '@/i18n/miniAppFinanceRecordsCopy';
import { financeManualFieldLabels, financeManualFormCopy } from '@/i18n/miniAppFinanceManualCopy';
import { getFinanceWorkspaceCopy } from '@/i18n/financeWorkspaceCopy';
import { financeRecommendationMetric } from '@/i18n/financeRecommendationMetric';
import { financeRecommendationAdvice, financeRecommendationTitle } from '@/i18n/financeRecommendationTitles';

import { financeActionImpactCopy, financeAttentionCopy, financeOverviewRecommendationsCopy, miniAppFinanceOverviewCopy } from '@/i18n/miniAppFinanceOverviewCopy';
import { miniAppFinanceNavigationCopy } from '@/i18n/miniAppFinanceNavigationCopy';
import { financeDailyHeaderCopy } from '@/i18n/financeDailyHeaderCopy';
import { financeTransactionErrors, financeTransactionsCopy } from '@/i18n/financeTransactionsCopy';
import { financeRoiCopy } from '@/i18n/financeRoiCopy';
import { financeThresholdCopy, financeThresholdMetricLabel } from '@/i18n/financeThresholdCopy';
import { financeCrmConnectionIntro } from '@/i18n/financeCrmRequestCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { useLanguage, type Language } from '@/i18n/LanguageContext.logic';
import { miniAppFinanceChatCopy } from '@/i18n/miniAppFinanceChatCopy';
import { financeImportPreviewCopy, financeImportResultCopy, financeImportSectionsCopy, miniAppFinanceImportCopy } from '@/i18n/miniAppFinanceImportCopy';
import FinanceCrmPanel from '@/components/FinanceCrmPanel';
import { WorkDiscussion } from '@/components/telegram/WorkDiscussion';
import { spring } from './motion';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { type MobileActionPreview } from '@/components/telegram/ActionPreviewSheet';
import { type MobileScope } from '@/components/telegram/ScopeProvider.logic';
import { mobileAuthHeaders,mobileJsonHeaders,mobileScopeQuery,readMobileJson } from '@/lib/mobileDataClient';
import { AnimatePresence,motion } from 'framer-motion';
import {
BarChart3,
Building2,
Camera,Check,
ChevronRight,
CreditCard,FileText,LayoutGrid,Loader2,
RefreshCw,Search,
Settings,
Sparkles,
TrendingDown,TrendingUp,Upload,Users
} from 'lucide-react';
import { lazy,useEffect,useState } from 'react';
import { isPreview } from './format';
import { previewFinanceDashboard } from './preview';
import { Empty,InlineError,MetricMini,ReviewSkeleton } from './shared';
import type { FinanceDashboardMobile,FinanceImportPreview,FinanceManualMode,FinanceThreshold,FinanceTransaction,FinanceValue,ModuleItem,RecognizedSale } from './types';
const readJson = readMobileJson;
const scopeQuery = mobileScopeQuery;
const authHeaders = mobileJsonHeaders;
const authOnlyHeaders = mobileAuthHeaders;

const financeDate = (date: Date) => date.toISOString().slice(0, 10);

const defaultFinancePeriod = () => { const end = new Date(); const start = new Date(end); start.setMonth(start.getMonth() - 3); start.setDate(1); return { start: financeDate(start), end: financeDate(end) }; };

const financePeriod = (preset: string) => { const end = new Date(); const start = new Date(end); if (preset === 'last_30_days') start.setDate(start.getDate() - 29); else if (preset === 'current_month') start.setDate(1); else if (preset === 'previous_month') { start.setMonth(start.getMonth() - 1, 1); end.setDate(1); end.setDate(0); } else if (preset === 'last_year') { start.setFullYear(start.getFullYear() - 1); start.setDate(start.getDate() + 1); } else return defaultFinancePeriod(); return { start: financeDate(start), end: financeDate(end) }; };

const financeNumeric = (value: FinanceValue) => { const numeric = Number(value); return Number.isFinite(numeric) ? numeric : 0; };

const financeValueFormatters = (language: Language) => {
  const number = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  const money = localizedNumberFormat(language, { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
  const percent = localizedNumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });
  const { noData } = getFinanceWorkspaceCopy(language);
  const format = (value: FinanceValue, formatter: typeof number, scale = 1) => {
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return noData;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? formatter.format(numeric / scale) : noData;
  };

  return {
    number,
    displayNumber: (value: FinanceValue) => format(value, number),
    displayMoney: (value: FinanceValue) => format(value, money),
    displayPercent: (value: FinanceValue) => format(value, percent, 100),
  };
};

const financeText = (row: Record<string, FinanceValue>, keys: string[], fallback = '—') => { for (const key of keys) { const value = row[key]; if (value !== null && value !== undefined && String(value).trim()) return String(value); } return fallback; };

export const FinanceModule = ({ scope, items, reload, openTasks, requestCrm, initialSection = 'overview', trackProduct, openChat }: { scope?: MobileScope; items: ModuleItem[]; reload: () => Promise<void>; openTasks: () => void; requestCrm: (values: { crmName: string; crmUrl: string; contact: string; comment: string }) => Promise<void>; initialSection?: string; openChat?: () => void; trackProduct: (eventName: 'mission_open' | 'statistics_flow_opened' | 'statistics_preview_created' | 'statistics_preview_confirmed' | 'crm_request_created', objectId?: string) => void }) => {
  const { language } = useLanguage();
  const [tabsLabel, overview, entry, services, staff, workplaces, importTab, periodLabel,
    last30, last3Months, thisMonth, lastMonth, year, allTime, custom, refresh, chooseLocation, locationHint] =
    miniAppFinanceNavigationCopy[language];
  const [, , , , , , , , , from, to] = financeDailyHeaderCopy[language];
  const [chatTitle, chatIntro, dateHint] = miniAppFinanceImportCopy[language];
  const example = miniAppFinanceChatCopy[language][2];
  const preview = isPreview();
  const [section, setSection] = useState(initialSection);
  const [dailyActive, setDailyActive] = useState(false);
  const [dashboard, setDashboard] = useState<FinanceDashboardMobile | null>(preview ? previewFinanceDashboard : null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [periodPreset, setPeriodPreset] = useState('last_3_months');
  const [period, setPeriod] = useState(defaultFinancePeriod);
  const businessId = scope?.kind === 'business' ? scope.id || '' : '';
  const loadDashboard = useLatestCallback(async () => {
    if (preview) return;
    if (!businessId) return;
    setDashboardLoading(true);
    try {
      const params = new URLSearchParams({ business_id: businessId });
      if (periodPreset === 'all_time') params.set('range', 'all'); else { params.set('from', period.start); params.set('to', period.end); }
      const result = await fetch(`/api/finance/dashboard?${params.toString()}`, { headers: authOnlyHeaders() }).then(readJson<FinanceDashboardMobile>);
      setDashboard(result); setDashboardError('');
    } catch (requestError) { setDashboardError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить финансовый обзор.'); }
    finally { setDashboardLoading(false); }
  });
  // Dashboard reload is intentionally keyed only by the selected business and period.
  useEffect(() => { void loadDashboard(); }, [businessId, period.start, period.end, periodPreset, loadDashboard]);
  useEffect(() => setSection(initialSection), [initialSection]);
  const changePeriod = (preset: string) => { setPeriodPreset(preset); if (preset !== 'all_time' && preset !== 'custom') setPeriod(financePeriod(preset)); };
  const refreshAll = async () => { await Promise.all([loadDashboard(), reload()]); };
  if (!businessId) return <Empty icon={Building2} title={chooseLocation} text={locationHint} />;
  const tabs = [['overview', overview], ['entry', entry], ['services', services], ['staff', staff], ['workplaces', workplaces], ['import', importTab]];
  return <div>
    {initialSection !== 'import' && <div className="-mx-4 mb-4 overflow-x-auto px-4 [scrollbar-width:none]"><div role="tablist" aria-label={tabsLabel} className="flex w-max gap-1 rounded-[18px] bg-white/[0.04] p-1 ring-1 ring-inset ring-white/[0.07]">{tabs.map(([key, label]) => <button type="button" role="tab" key={key} aria-selected={section === key} onClick={() => setSection(key)} className={`min-h-11 rounded-[14px] px-4 text-xs font-semibold transition-[background-color,color,transform,box-shadow] active:scale-[0.96] ${section === key ? 'bg-white/[0.11] text-white shadow-[0_5px_16px_rgba(0,0,0,0.24)]' : 'text-zinc-600'}`}>{label}</button>)}</div></div>}
    {!preview && section !== 'import' && <FinanceDailyPanel businessId={businessId} onActive={setDailyActive} requestHeaders={authOnlyHeaders} openOperator={openChat || openTasks} />}
    {section === 'overview' && !dailyActive ? <><div className="mb-3 flex items-center gap-2 rounded-[18px] bg-white/[0.035] p-2 ring-1 ring-inset ring-white/[0.06]"><select aria-label={periodLabel} value={periodPreset} onChange={(event) => changePeriod(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-[13px] bg-zinc-900 px-3 text-xs text-zinc-300 outline-none"><option value="last_30_days">{last30}</option><option value="last_3_months">{last3Months}</option><option value="current_month">{thisMonth}</option><option value="previous_month">{lastMonth}</option><option value="last_year">{year}</option><option value="all_time">{allTime}</option><option value="custom">{custom}</option></select><button type="button" aria-label={refresh} disabled={dashboardLoading} onClick={() => void refreshAll()} className="grid h-11 w-11 shrink-0 place-items-center rounded-[13px] text-zinc-400 ring-1 ring-inset ring-white/[0.07] active:scale-[0.96]"><RefreshCw className={`h-4 w-4 ${dashboardLoading ? 'animate-spin motion-reduce:animate-none' : ''}`} /></button></div>{periodPreset === 'custom' ? <div className="mb-3 grid grid-cols-2 gap-2"><input type="date" aria-label={from} value={period.start} onChange={(event) => setPeriod((current) => ({ ...current, start: event.target.value }))} className="min-h-11 rounded-[14px] bg-zinc-900 px-3 text-xs ring-1 ring-inset ring-white/[0.07]" /><input type="date" aria-label={to} value={period.end} onChange={(event) => setPeriod((current) => ({ ...current, end: event.target.value }))} className="min-h-11 rounded-[14px] bg-zinc-900 px-3 text-xs ring-1 ring-inset ring-white/[0.07]" /></div> : null}{dashboardError ? <InlineError text={dashboardError} /> : null}{dashboardLoading && !dashboard ? <ReviewSkeleton /> : <FinanceOverview dashboard={dashboard} openTasks={openTasks} openEntry={() => setSection('entry')} />}</> : null}
    {section === 'entry' ? <div className="space-y-4"><FinanceManualForm mode="entry" businessId={businessId} dashboard={dashboard} reload={refreshAll} /><FinanceSalesModule scope={scope} items={items} reload={refreshAll} /></div> : null}
    {section === 'services' ? <FinanceRecordsSection mode="service" title={services} rows={dashboard?.services || []} businessId={businessId} dashboard={dashboard} reload={refreshAll} /> : null}
    {section === 'staff' ? <FinanceRecordsSection mode="staff" title={staff} rows={dashboard?.staff || []} businessId={businessId} dashboard={dashboard} reload={refreshAll} /> : null}
    {section === 'workplaces' ? <FinanceRecordsSection mode="workplace" title={workplaces} rows={dashboard?.workplaces || []} businessId={businessId} dashboard={dashboard} reload={refreshAll} /> : null}
    {section === 'import' ? <div className="space-y-4"><section className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><h2 className="text-base font-semibold">{chatTitle}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{chatIntro}</p><p className="my-3 rounded-xl bg-black/20 p-3 text-sm leading-6 text-muted-foreground">{example} {dateHint}</p><WorkDiscussion itemType="finance_input" businessId={businessId} itemId={businessId} onDiscuss={openChat} /></section><FinanceTools businessId={businessId} dashboard={dashboard} reload={refreshAll} requestCrm={requestCrm} trackProduct={trackProduct} /></div> : null}
  </div>;
};

const FinanceOverview = ({ dashboard, openTasks, openEntry }: { dashboard: FinanceDashboardMobile | null; openTasks: () => void; openEntry: () => void }) => {
  const { language } = useLanguage();
  const [quality, revenue, ticket, profit, margin, expenses, occupancy, hours, idle, rebooking,
    nextVisit, trend, period, noChart, empty, emptyHint] = miniAppFinanceOverviewCopy[language];
  const { number, displayMoney, displayPercent } = financeValueFormatters(language);
  const [impactTitle, impactCount, impactEmpty] = financeActionImpactCopy[language];
  const deltaNumber = localizedNumberFormat(language, { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const [attentionTitle, attentionIntro, tasks, nextStep, addData, addHint, openTasksLabel] = financeOverviewRecommendationsCopy[language];
  const entryLabel = miniAppFinanceNavigationCopy[language][2];
  const [impactOpen, setImpactOpen] = useState(false);
  if (!dashboard) return <Empty icon={BarChart3} title={empty} text={emptyHint} />;
  const kpis = dashboard.kpis || {};
  const history = dashboard.period_history || [];
  const maxRevenue = Math.max(...history.map((item) => financeNumeric(item.revenue)), 1);
  const recommendations = dashboard.recommendations || [];
  const [noShow, noShowImpact, rebookingProblem, rebookingImpact, occupancyProblem, occupancyImpact] = financeAttentionCopy[language];
  const attention = [
    [financeThresholdMetricLabel(language, 'no_show_rate'), displayPercent(kpis.no_show_rate), noShow, noShowImpact],
    [financeThresholdMetricLabel(language, 'rebooking_rate'), displayPercent(kpis.rebooking_rate), rebookingProblem, rebookingImpact],
    [financeThresholdMetricLabel(language, 'workplace_occupancy'), displayPercent(kpis.workplace_occupancy), occupancyProblem, occupancyImpact],
  ];
  const deltas = (dashboard.action_impact?.deltas || []).filter((item) =>
    item.delta !== null && item.delta !== undefined && item.delta !== '' && Number.isFinite(Number(item.delta)));
  const next = recommendations[0];
  const nextMetric = financeRecommendationMetric(language, next?.target_metric, kpis, dashboard.thresholds);
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2 text-[10px]"><span className="rounded-full bg-white/[0.05] px-3 py-2 text-zinc-400 ring-1 ring-inset ring-white/[0.06]">{dashboard.period?.start_date || '—'} — {dashboard.period?.end_date || '—'}</span><span className="rounded-full bg-white/[0.05] px-3 py-2 tabular-nums text-zinc-400 ring-1 ring-inset ring-white/[0.06]">{quality} {dashboard.data_quality?.score ?? '—'}/100</span></div>
    <section className="rounded-[24px] bg-gradient-to-br from-primary/[0.12] to-white/[0.035] p-5 ring-1 ring-inset ring-primary/15"><small className="font-semibold uppercase tracking-[0.13em] text-primary">{revenue}</small><b className="mt-2 block text-3xl tracking-[-0.045em] tabular-nums">{displayMoney(kpis.revenue)}</b><p className="mt-2 text-xs text-zinc-500">{ticket}: <span className="tabular-nums text-zinc-300">{displayMoney(kpis.average_ticket)}</span></p></section>
    <div className="grid grid-cols-3 gap-2"><FinanceKpi label={profit} value={displayMoney(kpis.operating_profit)} hint={kpis.operating_margin === null || kpis.operating_margin === undefined ? expenses : `${margin} ${displayPercent(kpis.operating_margin)}`} status={dashboard.statuses?.operating_margin} /><FinanceKpi label={occupancy} value={displayPercent(kpis.workplace_occupancy)} hint={kpis.idle_workplace_hours === null || kpis.idle_workplace_hours === undefined ? hours : idle.replace('{hours}', number.format(financeNumeric(kpis.idle_workplace_hours)))} status={dashboard.statuses?.workplace_occupancy} /><FinanceKpi label={rebooking} value={displayPercent(kpis.rebooking_rate)} hint={nextVisit} status={dashboard.statuses?.rebooking_rate} /></div>
    <section className="rounded-[24px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><div className="flex items-start justify-between"><div><b className="text-sm">{trend}</b><small className="mt-1 block text-zinc-600">{period}</small></div><BarChart3 className="h-5 w-5 text-primary" /></div>{history.length ? <><div className="mt-5 flex h-32 items-end gap-2">{history.map((item) => { const value = financeNumeric(item.revenue); const height = value ? Math.max(8, value / maxRevenue * 100) : 3; return <div key={`${item.period_start}-${item.label}`} className="flex h-full min-w-0 flex-1 items-end" title={`${item.label || ''}: ${displayMoney(item.revenue)}`}><motion.span initial={{ height: 3 }} animate={{ height: `${height}%` }} transition={spring} className="w-full rounded-t-[6px] bg-gradient-to-t from-primary/45 to-primary" /></div>; })}</div><div className="mt-2 flex justify-between text-[10px] text-zinc-700"><span>{history[0]?.label}</span><span>{history[history.length - 1]?.label}</span></div></> : <p className="mt-4 rounded-[16px] bg-black/20 p-4 text-center text-xs leading-5 text-zinc-600">{noChart}</p>}</section>
    <section className="rounded-[24px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><div className="flex items-start justify-between gap-3"><div><b className="text-sm">{attentionTitle}</b><p className="mt-1 text-xs leading-5 text-zinc-600">{attentionIntro}</p></div><button type="button" onClick={openTasks} className="min-h-11 rounded-[14px] bg-white/[0.05] px-3 text-xs font-semibold ring-1 ring-inset ring-white/[0.07] active:scale-[0.96]">{tasks}</button></div><div className="mt-3 divide-y divide-white/[0.06]">{attention.map(([title, value, problem, impact]) => <div key={title} className="py-3"><div className="flex items-baseline justify-between gap-3"><b className="text-xs">{title}</b><span className="text-xs tabular-nums text-primary">{value}</span></div><p className="mt-1 text-xs text-zinc-400">{problem}</p><small className="mt-1 block leading-4 text-zinc-700">{impact}</small></div>)}</div></section>
    <section className="rounded-[20px] bg-white/[0.035] ring-1 ring-inset ring-white/[0.07]"><button type="button" aria-expanded={impactOpen} onClick={() => setImpactOpen((value) => !value)} className="flex min-h-16 w-full items-center gap-3 px-4 text-left"><span className="min-w-0 flex-1"><b className="block text-sm">{impactTitle}</b><small className="mt-1 block text-zinc-600">{impactCount}: {number.format(dashboard.action_impact?.completed_actions_count || 0)}</small></span><ChevronRight className={`h-4 w-4 text-zinc-600 transition-transform ${impactOpen ? 'rotate-90' : ''}`} /></button><AnimatePresence initial={false}>{impactOpen ? <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden"><div className="space-y-2 border-t border-white/[0.06] p-4">{deltas.length ? deltas.map((item) => <div key={item.metric} className="flex items-center justify-between rounded-[14px] bg-black/20 p-3 text-xs"><span className="text-zinc-400">{item.metric === 'revenue' ? revenue : financeThresholdMetricLabel(language, item.metric || '')}</span><b className="tabular-nums">{deltaNumber.format(Number(item.delta))}</b></div>) : <p className="text-xs leading-5 text-zinc-600">{impactEmpty}</p>}</div></motion.div> : null}</AnimatePresence></section>
    <section className="rounded-[24px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><small className="font-semibold uppercase tracking-[0.13em] text-primary">{nextStep}</small><b className="mt-2 block text-balance text-sm">{financeRecommendationTitle(language, next?.code, next?.title) || addData}</b>{nextMetric ? <p className="mt-2 text-xs leading-5 text-zinc-400">{nextMetric.label}: <bdi>{nextMetric.value}</bdi>{nextMetric.target ? <> · {nextMetric.targetLabel}: <bdi dir="ltr">{nextMetric.target}</bdi></> : null}</p> : null}<p className="mt-2 text-pretty text-xs leading-5 text-zinc-500">{financeRecommendationAdvice(language, next?.code, next?.text) || addHint}</p><button type="button" onClick={next ? openTasks : openEntry} className="mt-4 min-h-12 w-full rounded-[15px] bg-primary text-sm font-semibold shadow-[0_10px_28px_rgba(255,92,51,0.2)] active:scale-[0.96]">{next ? openTasksLabel : entryLabel}</button></section>
  </div>;
};

const FinanceKpi = ({ label, value, hint, status }: { label: string; value: string; hint: string; status?: string }) => <article className={`min-w-0 rounded-[18px] bg-white/[0.04] p-3 ring-1 ring-inset ${status === 'red' ? 'ring-rose-400/20' : status === 'green' ? 'ring-emerald-400/20' : 'ring-white/[0.07]'}`}><small className="block truncate text-[9px] font-semibold uppercase tracking-[0.09em] text-zinc-600">{label}</small><b className="mt-3 block truncate text-sm tabular-nums">{value}</b><small className="mt-1 block truncate text-[9px] text-zinc-700">{hint}</small></article>;

export const FinanceSalesModule = ({ scope, items, reload }: { scope?: MobileScope; items: ModuleItem[]; reload: () => Promise<void> }) => {
  const { language } = useLanguage();
  const [chooseBusiness, title, hint, example, photo, document, fileLabel, recognizing, recognizeLabel,
    noResults, recognizeError, prepareError, saveError, saved, found, review, undated,
    service, upsell, product, pending, scopeNote, saving, confirmLabel, recent, amountLabel,
    itemName, kind] = financeSalesCopy[language];
  const number = localizedNumberFormat(language);
  const saleTypes = { service, upsell, cross_sell: product };
  const [text, setText] = useState(''); const [file, setFile] = useState<File | null>(null); const [sales, setSales] = useState<RecognizedSale[]>([]); const [busy, setBusy] = useState(''); const [error, setError] = useState<'empty' | 'recognize' | 'prepare' | 'save' | ''>(''); const [savedCount, setSavedCount] = useState<number | null>(null); const [actionId, setActionId] = useState('');
  const recognize = async () => { setBusy('recognize'); setSavedCount(null); try { let options: RequestInit; if (file) { const body = new FormData(); body.append('file', file); body.append('scope_type', scope?.kind || 'business'); body.append('scope_id', scope?.id || ''); if (scope?.kind === 'business' && scope.id) body.append('business_id', scope.id); options = { method: 'POST', headers: authOnlyHeaders(), body }; } else options = { method: 'POST', headers: authHeaders(), body: JSON.stringify({ text, scope_type: scope?.kind, scope_id: scope?.id || null, business_id: scope?.kind === 'business' ? scope.id : null }) }; const result = await fetch('/api/operator/mobile/finance/recognize', options).then(readJson<{ transactions?: RecognizedSale[] }>); const recognized = (result.transactions || []).map((item, index) => ({ ...item, id: item.id || `sale-${index}` })); setSales(recognized); setActionId(recognized.length ? 'ready' : ''); setError(recognized.length ? '' : 'empty'); } catch { setError('recognize'); } finally { setBusy(''); } };
  const confirm = async () => { if (!sales.length) return; setBusy('confirm'); try { const previewResult = await fetch('/api/operator/mobile/actions/preview', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: scope?.kind, scope_id: scope?.id || null, capability: 'finance.sales_import', input: { business_id: scope?.kind === 'business' ? scope.id : null, transactions: sales } }) }).then(readJson<{ preview?: MobileActionPreview }>); const nextActionId = previewResult.preview?.action_id || ''; if (!nextActionId) { setError('prepare'); return; } const result = await fetch(`/api/operator/mobile/actions/${nextActionId}/confirm`, { method: 'POST', headers: authHeaders(), body: '{}' }).then(readJson<{ operator_result?: { created_count?: number } }>); const createdCount = Number(result.operator_result?.created_count ?? sales.length); setSales([]); setText(''); setFile(null); setActionId(''); setError(''); setSavedCount(createdCount); await reload(); } catch { setError('save'); } finally { setBusy(''); } };
  const prepare = confirm;
  return <div>{scope?.kind !== 'business' ? <InlineError text={chooseBusiness} /> : <section className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><b className="text-sm">{title}</b><p className="mt-1 text-pretty text-xs leading-5 text-zinc-500">{hint}</p><textarea value={text} onChange={(event) => { setText(event.target.value); setFile(null); setSavedCount(null); }} rows={5} aria-label={title} placeholder={example} className="mt-3 w-full resize-none rounded-[16px] bg-black/20 p-3 text-sm leading-6 outline-none ring-1 ring-inset ring-white/[0.07] placeholder:text-zinc-700 focus:ring-primary/50" /><div className="mt-2 grid grid-cols-2 gap-2"><label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-white/[0.05] text-xs font-semibold ring-1 ring-inset ring-white/[0.07]"><Camera className="h-4 w-4" />{photo}<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => { setFile(event.target.files?.[0] || null); setText(''); setSavedCount(null); }} /></label><label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-white/[0.05] text-xs font-semibold ring-1 ring-inset ring-white/[0.07]"><Upload className="h-4 w-4" />{document}<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,image/*" className="sr-only" onChange={(event) => { setFile(event.target.files?.[0] || null); setText(''); setSavedCount(null); }} /></label></div>{file ? <p className="mt-2 truncate text-xs text-primary">{fileLabel} · {file.name}</p> : null}<button type="button" disabled={busy !== '' || (!text.trim() && !file)} onClick={() => void recognize()} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-semibold transition-transform active:scale-[0.96] disabled:opacity-45">{busy === 'recognize' ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Sparkles className="h-4 w-4" />}{busy === 'recognize' ? recognizing : recognizeLabel}</button></section>}{savedCount !== null ? <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-emerald-500/10 p-4 text-sm font-medium text-emerald-200 ring-1 ring-inset ring-emerald-400/20"><Check className="h-5 w-5 shrink-0" />{saved.replace('{count}', number.format(savedCount))}</div> : null}{error ? <InlineError text={{ empty: noResults, recognize: recognizeError, prepare: prepareError, save: saveError }[error]} /> : null}{sales.length ? <section className="mt-3 rounded-[22px] bg-zinc-900 p-4 ring-1 ring-inset ring-primary/25"><div className="flex items-center justify-between"><b className="text-sm">{found} · <span className="tabular-nums text-primary">{number.format(sales.length)}</span></b><small className="text-zinc-600">{review}</small></div><div className="mt-3 space-y-2">{sales.map((sale, index) => <div key={sale.id || index} className="rounded-[16px] bg-black/20 p-3"><div className="flex gap-2"><input aria-label={itemName} value={sale.title || ''} onChange={(event) => setSales((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item))} className="min-h-11 min-w-0 flex-1 rounded-[12px] bg-white/[0.04] px-3 text-xs ring-1 ring-inset ring-white/[0.06]" /><input aria-label={amountLabel} inputMode="decimal" value={sale.amount || ''} onChange={(event) => setSales((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, amount: Number(event.target.value) } : item))} className="min-h-11 w-24 rounded-[12px] bg-white/[0.04] px-3 text-right text-xs tabular-nums ring-1 ring-inset ring-white/[0.06]" /></div><select aria-label={kind} value={sale.sale_type || 'service'} onChange={(event) => setSales((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, sale_type: event.target.value === 'upsell' ? 'upsell' : event.target.value === 'cross_sell' ? 'cross_sell' : 'service' } : item))} className="mt-2 min-h-11 w-full rounded-[12px] bg-zinc-900 px-3 text-xs ring-1 ring-inset ring-white/[0.06]"><option value="service">{service}</option><option value="upsell">{upsell}</option><option value="cross_sell">{product}</option></select><small className="mt-1 block text-zinc-700">{sale.transaction_date || undated} · {saleTypes[sale.sale_type || 'service']}</small></div>)}</div>{actionId ? <div className="mt-3 rounded-[16px] bg-primary/[0.08] p-3 text-xs leading-5 text-zinc-400">{pending} · <span className="tabular-nums">{number.format(sales.length)}</span>{' '}{scopeNote}<button type="button" disabled={busy !== ''} onClick={() => void confirm()} className="mt-3 min-h-11 w-full rounded-[14px] bg-primary font-semibold text-white transition-transform active:scale-[0.96]">{busy === 'confirm' ? saving : confirmLabel}</button></div> : <button type="button" disabled={busy !== ''} onClick={() => void prepare()} className="mt-3 min-h-12 w-full rounded-2xl bg-primary text-sm font-semibold transition-transform active:scale-[0.96]">{review}</button>}</section> : null}{items.length ? <div className="mt-5"><h2 className="mb-2 text-sm font-semibold">{recent}</h2><FinanceHistoryList items={items} /></div> : null}</div>;
};

const financeManualFields: Record<FinanceManualMode, Array<[string, boolean]>> = {
  entry: [['revenue', true], ['rent', true], ['payroll', true], ['materials', true], ['marketing', true], ['taxes', true]],
  service: [['service_name', false], ['category', false], ['revenue', true], ['visits_count', false], ['avg_price', true], ['duration_minutes', false], ['material_cost', true], ['staff_payout', true]],
  staff: [['staff_name', false], ['role', false], ['revenue', true], ['visits_count', false], ['booked_hours', false], ['available_hours', false], ['no_show_count', false], ['rebooking_count', false]],
  workplace: [['name', false], ['available_hours', false], ['booked_hours', false], ['revenue', true], ['gross_profit', true]],
};

const FinanceManualForm = ({ mode, businessId, dashboard, reload }: { mode: FinanceManualMode; businessId: string; dashboard: FinanceDashboardMobile | null; reload: () => Promise<void> }) => {
  const { language } = useLanguage();
  const [entry, service, staffTitle, workplace, serviceHint, entryHint, recalculate, dateLabel,
    chooseService, kind, chair, room, table, other, saved, failed, saving, saveDay, saveLabel] = financeManualFormCopy[language];
  const [revenue, rent, payroll, materials, marketing, taxes, serviceName, category, visits,
    price, duration, payout, staffName, role, booked, available, noShows, rebookings,
    workplaceName, grossProfit] = financeManualFieldLabels[language];
  const fieldLabels: Record<string, string> = {
    revenue, rent, payroll, materials, marketing, taxes, service_name: serviceName, category,
    visits_count: visits, avg_price: price, duration_minutes: duration, staff_payout: payout,
    material_cost: materials, staff_name: staffName, role, booked_hours: booked, available_hours: available,
    no_show_count: noShows, rebooking_count: rebookings, name: workplaceName, gross_profit: grossProfit,
  };
  const labels = { entry, service, staff: staffTitle, workplace };
  const { period: periodLabel } = getFinanceWorkspaceCopy(language);
  const [values, setValues] = useState<Record<string, string>>({});
  const [entryDate, setEntryDate] = useState(financeDate(new Date()));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<'saved' | 'failed' | ''>('');
  const periodStart = dashboard?.period?.start_date || defaultFinancePeriod().start;
  const periodEnd = dashboard?.period?.end_date || defaultFinancePeriod().end;
  const serviceOptions = dashboard?.services || [];
  const save = async () => {
    setBusy(true); setMessage('');
    const entries = mode === 'entry' ? [['revenue', 'revenue', 'sales'], ['rent', 'expense', 'rent'], ['payroll', 'expense', 'payroll'], ['materials', 'expense', 'materials'], ['marketing', 'expense', 'marketing'], ['taxes', 'expense', 'taxes']].filter(([key]) => financeNumeric(values[key]) > 0).map(([key, type, category]) => ({ date: entryDate, type, category, amount: financeNumeric(values[key]), comment: `Статистика за день ${entryDate}` })) : [];
    const services = mode === 'service' ? [{ service_name: values.service_name || 'Услуга', category: values.category || '', revenue: financeNumeric(values.revenue), visits_count: financeNumeric(values.visits_count), avg_price: financeNumeric(values.avg_price), duration_minutes: financeNumeric(values.duration_minutes), material_cost: financeNumeric(values.material_cost), staff_payout: financeNumeric(values.staff_payout) }] : [];
    const staff = mode === 'staff' ? [{ staff_name: values.staff_name || 'Сотрудник', role: values.role || '', revenue: financeNumeric(values.revenue), visits_count: financeNumeric(values.visits_count), booked_minutes: financeNumeric(values.booked_hours) * 60, available_minutes: financeNumeric(values.available_hours) * 60, no_show_count: financeNumeric(values.no_show_count), rebooking_count: financeNumeric(values.rebooking_count) }] : [];
    const workplaces = mode === 'workplace' ? [{ client_key: values.name || 'workplace', name: values.name || 'Рабочее место', type: values.type || 'other', is_active: true }] : [];
    const workplaceMetrics = mode === 'workplace' ? [{ workplace_client_key: values.name || 'workplace', period_start: periodStart, period_end: periodEnd, available_minutes: financeNumeric(values.available_hours) * 60, booked_minutes: financeNumeric(values.booked_hours) * 60, revenue: financeNumeric(values.revenue), gross_profit: financeNumeric(values.gross_profit) }] : [];
    try {
      await fetch('/api/finance/manual-entry', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ business_id: businessId, period_start: mode === 'entry' ? entryDate : periodStart, period_end: mode === 'entry' ? entryDate : periodEnd, entries, services, staff, workplaces, workplace_metrics: workplaceMetrics }) }).then(readJson);
      setValues({}); setMessage('saved'); await reload();
    } catch { setMessage('failed'); }
    finally { setBusy(false); }
  };
  const selectService = (name: string) => { const selected = serviceOptions.find((item) => String(item.service_name || '') === name); setValues((current) => ({ ...current, service_name: name, category: String(selected?.category || ''), avg_price: selected?.catalog_price === null || selected?.catalog_price === undefined ? current.avg_price || '' : String(selected.catalog_price) })); };
  return <section className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><b className="text-sm">{labels[mode]}</b><p className="mt-1 text-xs leading-5 text-zinc-600">{mode === 'service' ? serviceHint + ' ' : ''}{mode === 'entry' ? entryHint : `${periodLabel} · ${periodStart} — ${periodEnd}`}{' '}{recalculate}</p>{mode === 'entry' ? <label className="mt-4 block text-[10px] text-zinc-600"><span className="mb-1 block px-1">{dateLabel}</span><input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} className="min-h-11 w-full rounded-[14px] bg-zinc-900 px-3 text-xs text-zinc-200 outline-none ring-1 ring-inset ring-white/[0.07] focus:ring-primary/50" /></label> : null}<div className="mt-4 grid grid-cols-2 gap-2">{financeManualFields[mode].map(([key, money], index) => <label key={key} className={`${index < 2 && mode !== 'entry' ? 'col-span-2' : ''} text-[10px] text-zinc-600`}><span className="mb-1 block px-1">{fieldLabels[key]}</span>{mode === 'service' && key === 'service_name' ? <select value={values.service_name || ''} onChange={(event) => selectService(event.target.value)} className="min-h-11 w-full rounded-[14px] bg-zinc-900 px-3 text-xs text-zinc-200 outline-none ring-1 ring-inset ring-white/[0.07] focus:ring-primary/50"><option value="">{chooseService}</option>{serviceOptions.map((item, serviceIndex) => <option key={`${item.service_id || item.service_name}-${serviceIndex}`} value={String(item.service_name || '')}>{String(item.service_name || serviceName)}</option>)}</select> : <input inputMode={['service_name', 'category', 'staff_name', 'role', 'name'].includes(key) ? 'text' : 'decimal'} value={values[key] || ''} placeholder={money ? '₽' : undefined} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} className="min-h-11 w-full rounded-[14px] bg-black/20 px-3 text-xs text-zinc-200 outline-none ring-1 ring-inset ring-white/[0.07] focus:ring-primary/50" />}</label>)}{mode === 'workplace' ? <label className="col-span-2 text-[10px] text-zinc-600"><span className="mb-1 block px-1">{kind}</span><select value={values.type || 'other'} onChange={(event) => setValues((current) => ({ ...current, type: event.target.value }))} className="min-h-11 w-full rounded-[14px] bg-zinc-900 px-3 text-xs ring-1 ring-inset ring-white/[0.07]"><option value="hair_chair">{chair}</option><option value="beauty_room">{room}</option><option value="table">{table}</option><option value="other">{other}</option></select></label> : null}</div>{message ? <p className={`mt-3 text-xs ${message === 'saved' ? 'text-emerald-300' : 'text-rose-300'}`}>{message === 'saved' ? saved : failed}</p> : null}<button type="button" disabled={busy || !entryDate || !Object.values(values).some((value) => value.trim()) || (mode === 'service' && !values.service_name)} onClick={() => void save()} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-[15px] bg-primary text-sm font-semibold active:scale-[0.96] disabled:opacity-45">{busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check className="h-4 w-4" />}{busy ? saving : mode === 'entry' ? saveDay : saveLabel}</button></section>;
};

const FinanceRecordsSection = ({ mode, title, rows, businessId, dashboard, reload }: { mode: Exclude<FinanceManualMode, 'entry'>; title: string; rows: Array<Record<string, FinanceValue>>; businessId: string; dashboard: FinanceDashboardMobile | null; reload: () => Promise<void> }) => {
  const { language } = useLanguage();
  const [catalog, metrics, catalogPrice, noSalesPeriod, sales, service, workstation,
    noCategory, noRole, noType, noSales, calculated, source, updated, empty,
    catalogHint, metricsHint] = financeRecordsCopy[language];
  const { revenue, occupancy, idle, hours } = getFinanceWorkspaceCopy(language);
  const [, , , , , , , , visits, price, , , staff] = financeManualFieldLabels[language];
  const [, , , , , , , , , , chair, room, table, other] = financeManualFormCopy[language];
  const workplaceTypes: Record<string, string> = { hair_chair: chair, beauty_room: room, table, other };
  const { number, displayNumber, displayMoney, displayPercent } = financeValueFormatters(language);
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', calendar: 'gregory', timeZone: 'UTC' });

  const details = (row: Record<string, FinanceValue>) => {
    if (mode === 'service' && row.has_finance_data === false) return [`${catalogPrice} · ${displayMoney(row.catalog_price)}`, noSalesPeriod];
    const revenueDetail = `${revenue} · ${displayMoney(row.revenue)}`;
    const occupancyDetail = `${occupancy} · ${displayPercent(row.occupancy)}`;
    if (mode === 'service') return [revenueDetail, `${sales} · ${displayNumber(row.visits_count)}`, `${price} · ${displayMoney(row.avg_price)}`];
    if (mode === 'staff') return [revenueDetail, `${visits} · ${displayNumber(row.visits_count)}`, occupancyDetail];
    return [revenueDetail, occupancyDetail, `${idle} · ${displayNumber(row.idle_hours)} ${hours}`];
  };
  const rowTitle = (row: Record<string, FinanceValue>) => mode === 'service' ? financeText(row, ['service_name', 'name'], service) : mode === 'staff' ? financeText(row, ['staff_name', 'name'], staff) : financeText(row, ['name', 'workplace_name'], workstation);
  const rowSubtitle = (row: Record<string, FinanceValue>) => {
    if (mode === 'service') return financeText(row, ['category'], noCategory);
    if (mode === 'staff') return financeText(row, ['role'], noRole);
    const type = financeText(row, ['type'], noType);
    return Object.prototype.hasOwnProperty.call(workplaceTypes, type) ? workplaceTypes[type] : type;
  };
  const serviceSource = (row: Record<string, FinanceValue>) => {
    const name = financeText(row, ['source'], 'LocalOS');
    const timestamp = Date.parse(String(row.updated_at || ''));
    const label = `${source} · ${name.toLowerCase() === 'localos' ? 'LocalOS' : name}`;
    return Number.isFinite(timestamp) ? `${label} · ${updated} ${date.format(timestamp)}` : label;
  };
  return <div className="space-y-4"><section><div className="mb-3 flex items-end justify-between px-1"><div><small className="text-[10px] font-semibold uppercase tracking-[0.13em] text-primary">{mode === 'service' ? catalog : metrics}</small><h2 className="mt-1 text-lg font-semibold">{title}</h2></div><span className="text-xs tabular-nums text-zinc-600">{number.format(rows.length)}</span></div>{rows.length ? <div className="space-y-2">{rows.map((row, index) => <article key={`${rowTitle(row)}-${index}`} className="rounded-[20px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><b className="block text-sm">{rowTitle(row)}</b><small className="mt-1 block text-zinc-600">{rowSubtitle(row)}</small></div>{mode === 'service' ? <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${row.has_finance_data === false ? 'bg-zinc-800 text-zinc-500' : 'bg-emerald-500/10 text-emerald-300'}`}>{row.has_finance_data === false ? noSales : calculated}</span> : null}</div><div className="mt-3 flex flex-wrap gap-2">{details(row).map((detail) => <span key={detail} className="rounded-full bg-black/20 px-3 py-2 text-[10px] tabular-nums text-zinc-400 ring-1 ring-inset ring-white/[0.05]">{detail}</span>)}</div>{mode === 'service' ? <small className="mt-3 block text-[10px] text-zinc-700">{serviceSource(row)}</small> : null}</article>)}</div> : <Empty icon={mode === 'staff' ? Users : mode === 'workplace' ? Building2 : LayoutGrid} title={empty} text={mode === 'service' ? catalogHint : metricsHint} />}</section><FinanceManualForm mode={mode} businessId={businessId} dashboard={dashboard} reload={reload} /></div>;
};

const FinanceImport = ({ businessId, dashboard, reload, preferredProfile, trackProduct }: { businessId: string; dashboard: FinanceDashboardMobile | null; reload: () => Promise<void>; preferredProfile?: string; trackProduct: (eventName: 'statistics_preview_created' | 'statistics_preview_confirmed', objectId?: string) => void }) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<FinanceImportPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [mappingDirty, setMappingDirty] = useState(false);
  const [templateProfile, setTemplateProfile] = useState(preferredProfile || 'manual');
  const { language } = useLanguage();
  const [inspectLabel, inspecting, previewTitle, rowsTotal, rowsValid, rowsErrors, columnMapping,
    importing, recheck, confirmImport] = financeImportPreviewCopy[language];
  const number = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  const display = financeImportDisplay(language);
  const [, , , , , , , , , , , , , firstErrors, rowLabel] = financeDesktopImportCopy[language];
  const previewValue = (key: string, value: FinanceValue) => {
    const raw = String(value ?? '');
    if (key === 'record_type') return display.recordTypes.get(raw) ?? raw;
    if (key === 'type') return display.transactionTypes.get(raw) ?? raw;
    if (key === 'workplace_type') return display.workplaceTypes.get(raw) ?? raw;
    return typeof value === 'number' && key !== 'external_id' ? number.format(value) : raw;
  };
  const [, , , historyTitle, unnamedImport] = financeImportSectionsCopy[language];
  const [historyError, previewError, importError, recheckHint, totals] = financeImportResultCopy[language];
  const formatTotals = (imported = 0, skipped = 0, failed = 0) => totals
    .replace('{imported}', number.format(imported))
    .replace('{skipped}', number.format(skipped))
    .replace('{failed}', number.format(failed));
  const [, , , fileTitle, fileIntro, templateType, template, chooseFile] = miniAppFinanceImportCopy[language];
  const [templates, setTemplates] = useState<Record<string, { label?: string }>>({});
  const [imports, setImports] = useState<Array<{ id?: string; file_name?: string; status?: string; rows_total?: number; rows_imported?: number; rows_skipped?: number; rows_failed?: number; created_at?: string }>>([]);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [importSucceeded, setImportSucceeded] = useState(false);
  const loadMetadata = useLatestCallback(async () => { try { const [templateResult, importResult] = await Promise.all([fetch('/api/finance/import-templates').then(readJson<{ templates?: Record<string, { label?: string }> }>), fetch(`/api/finance/imports?business_id=${businessId}`, { headers: authOnlyHeaders() }).then(readJson<{ imports?: typeof imports }>) ]); setTemplates(templateResult.templates || {}); setImports(importResult.imports || []); } catch (requestError) { setImportSucceeded(false); setMessage(language === 'ru' && requestError instanceof Error ? requestError.message : historyError); } });
  useEffect(() => { void loadMetadata(); }, [businessId, loadMetadata]);
  useEffect(() => { if (preferredProfile) setTemplateProfile(preferredProfile); }, [preferredProfile]);
  const request = async (endpoint: string) => { if (!file) return null; const body = new FormData(); body.append('file', file); body.append('business_id', businessId); body.append('mapping', JSON.stringify(mapping)); body.append('period_start', dashboard?.period?.start_date || defaultFinancePeriod().start); body.append('period_end', dashboard?.period?.end_date || defaultFinancePeriod().end); return fetch(endpoint, { method: 'POST', headers: authOnlyHeaders(), body }).then(readJson<FinanceImportPreview>); };
  const inspect = async () => { setBusy('preview'); setMessage(''); try { const result = await request('/api/finance/import-preview'); setPreview(result); setMapping(result?.mapping || {}); setMappingDirty(false); trackProduct('statistics_preview_created', file?.name); } catch (requestError) { setImportSucceeded(false); setMessage(language === 'ru' && requestError instanceof Error ? requestError.message : previewError); } finally { setBusy(''); } };
  const confirm = async () => { if (mappingDirty) { setImportSucceeded(false); setMessage(recheckHint); return; } setBusy('confirm'); setMessage(''); try { const result = await request('/api/finance/import-file'); trackProduct('statistics_preview_confirmed', file?.name); setImportSucceeded(true); setMessage(formatTotals(result?.rows_imported, result?.rows_skipped, result?.rows_failed)); setPreview(null); setFile(null); await Promise.all([reload(), loadMetadata()]); } catch (requestError) { setImportSucceeded(false); setMessage(language === 'ru' && requestError instanceof Error ? requestError.message : importError); } finally { setBusy(''); } };
  return <div id="finance-file-import" className="scroll-mt-24"><section className="rounded-[24px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><span className="grid h-11 w-11 place-items-center rounded-[15px] bg-primary/15 text-primary"><Upload className="h-5 w-5" /></span><b className="mt-4 block text-base">{fileTitle}</b><p className="mt-1 text-pretty text-xs leading-5 text-zinc-500">{fileIntro}</p><div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2"><select aria-label={templateType} value={templateProfile} onChange={(event) => setTemplateProfile(event.target.value)} className="min-h-11 min-w-0 rounded-[14px] bg-zinc-900 px-3 text-xs ring-1 ring-inset ring-white/[0.07]">{Object.entries(templates).map(([key, value]) => <option key={key} value={key}>{display.templates.get(key) ?? value.label ?? key}</option>)}</select><a href={`/api/finance/import-template?${new URLSearchParams({ profile: templateProfile, lang: language })}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center rounded-[14px] bg-white/[0.05] px-3 text-xs font-semibold ring-1 ring-inset ring-white/[0.07]">{template}</a></div><label className="mt-3 flex min-h-14 cursor-pointer items-center justify-center rounded-[16px] bg-black/20 px-4 text-center text-xs font-semibold ring-1 ring-inset ring-white/[0.07] active:scale-[0.96]"><FileText className="mr-2 h-4 w-4" />{file?.name || chooseFile}<input type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" className="sr-only" onChange={(event) => { setFile(event.target.files?.[0] || null); setPreview(null); setMapping({}); setMessage(''); }} /></label><button type="button" disabled={!file || Boolean(busy)} onClick={() => void inspect()} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-[15px] bg-primary text-sm font-semibold active:scale-[0.96] disabled:opacity-45">{busy === 'preview' ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Search className="h-4 w-4" />}{busy === 'preview' ? inspecting : inspectLabel}</button></section>{message ? <p className={`mt-3 rounded-[16px] p-3 text-xs ${importSucceeded ? 'bg-emerald-500/10 text-emerald-200' : 'bg-rose-500/10 text-rose-200'}`}>{message}</p> : null}{preview ? <section className="mt-3 rounded-[24px] bg-zinc-900 p-4 ring-1 ring-inset ring-primary/25"><b className="text-sm">{previewTitle}</b><div className="mt-3 grid grid-cols-3 gap-2"><MetricMini label={rowsTotal} value={preview.rows_total == null ? undefined : number.format(preview.rows_total)} /><MetricMini label={rowsValid} value={preview.valid_rows == null ? undefined : number.format(preview.valid_rows)} accent /><MetricMini label={rowsErrors} value={preview.failed_rows == null ? undefined : number.format(preview.failed_rows)} /></div>{Object.keys(mapping).length ? <div className="mt-3 rounded-[16px] bg-black/20 p-3"><small className="font-semibold text-zinc-400">{columnMapping}</small><div className="mt-2 space-y-2">{Object.entries(mapping).map(([target, source]) => <label key={target} className="flex items-center gap-2 text-[10px] text-zinc-600"><span className="min-w-0 flex-1 truncate">{display.fields.get(target) ?? target}</span><input value={source} onChange={(event) => { setMapping((current) => ({ ...current, [target]: event.target.value })); setMappingDirty(true); }} className="min-h-11 w-36 rounded-[12px] bg-white/[0.04] px-3 text-xs text-zinc-300 ring-1 ring-inset ring-white/[0.06]" /></label>)}</div></div> : null}{preview.preview?.length ? <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">{preview.preview.map((row, index) => <div key={index} className="rounded-[14px] bg-black/20 p-3 text-[10px] leading-4 text-zinc-500">{Object.entries(row).slice(0, 5).map(([key, value]) => <div key={key} className="flex justify-between gap-3"><span>{display.fields.get(key) ?? key}</span><span className="max-w-[60%] truncate text-zinc-300">{previewValue(key, value)}</span></div>)}</div>)}</div> : null}{preview.errors?.length ? <div className="mt-3 rounded-[16px] bg-amber-500/10 p-3 text-xs leading-5 text-amber-200"><b>{firstErrors}</b><ul className="mt-1 space-y-1">{preview.errors.slice(0, 5).map((item, index) => <li key={item.row ?? index}>{item.row == null ? null : <>{rowLabel} {number.format(item.row)} · </>}{financeImportRowErrors(language, item.errors).join(' ')}</li>)}</ul></div> : null}<button type="button" disabled={Boolean(busy) || (!mappingDirty && !preview.valid_rows)} onClick={() => void (mappingDirty ? inspect() : confirm())} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-[15px] bg-primary text-sm font-semibold active:scale-[0.96] disabled:opacity-45">{busy === 'confirm' ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check className="h-4 w-4" />}{busy === 'confirm' ? importing : busy === 'preview' ? inspecting : mappingDirty ? recheck : confirmImport.replace('{count}', number.format(preview.valid_rows || 0))}</button></section> : null}{imports.length ? <section className="mt-4 rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><b className="text-sm">{historyTitle}</b><div className="mt-3 space-y-2">{imports.slice(0, 5).map((item) => <div key={item.id} className="rounded-[14px] bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><span className="truncate text-xs text-zinc-300">{item.file_name || unnamedImport}</span><span className="shrink-0 rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] text-zinc-500 ring-1 ring-inset ring-white/[0.06]">{display.statuses.get(item.status || '') ?? item.status ?? '—'}</span></div><small className="mt-1 block tabular-nums text-zinc-700">{formatTotals(item.rows_imported, item.rows_skipped, item.rows_failed)}</small></div>)}</div></section> : null}</div>;
};

const FinanceTools = ({ businessId, dashboard, reload, requestCrm, trackProduct }: { businessId: string; dashboard: FinanceDashboardMobile | null; reload: () => Promise<void>; requestCrm: (values: { crmName: string; crmUrl: string; contact: string; comment: string }) => Promise<void>; trackProduct: (eventName: 'mission_open' | 'statistics_flow_opened' | 'statistics_preview_created' | 'statistics_preview_confirmed' | 'crm_request_created', objectId?: string) => void }) => {
  const { language } = useLanguage();
  const [connectCrm, uploadFile, financeSettings] = financeImportSectionsCopy[language];
  const [preferredProfile, setPreferredProfile] = useState('');
  const [crmRequest, setCrmRequest] = useState<{ crm_name?: string; status?: string } | null>(null);
  useEffect(() => { void fetch(`/api/business/${businessId}/crm-integration-requests`, { headers: authOnlyHeaders() }).then(readJson<{ requests?: Array<{ crm_name?: string; status?: string }> }>).then((result) => setCrmRequest(result.requests?.[0] || null)).catch(() => setCrmRequest(null)); }, [businessId]);
  const openYclientsImport = () => {
    setPreferredProfile('yclients_stats');
    window.requestAnimationFrame(() => document.getElementById('finance-file-import')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const submitCrm = async (values: { crmName: string; crmUrl: string; contact: string; comment: string }) => { await requestCrm(values); setCrmRequest({ crm_name: values.crmName, status: 'open' }); };
  return <div className="space-y-4"><details className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">{connectCrm}</summary><p className="mb-3 text-sm text-muted-foreground">{financeCrmConnectionIntro[language]}</p><FinanceCrmPanel key={businessId} currentBusinessId={businessId} surface="embedded" providerFilter={['yclients', 'altegio']} requestHeaders={authOnlyHeaders} onSynced={() => void reload()} /><FinanceCrmMobilePanel language={language} requestOnly onOpenFileImport={openYclientsImport} onRequestCrm={submitCrm} currentRequest={crmRequest} /></details><details className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">{uploadFile}</summary><FinanceImport businessId={businessId} dashboard={dashboard} reload={reload} preferredProfile={preferredProfile} trackProduct={trackProduct} /></details><details className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">{financeSettings}</summary><div className="space-y-4"><FinanceThresholds businessId={businessId} reload={reload} /><FinanceRoi businessId={businessId} /><FinanceTransactions businessId={businessId} reload={reload} /></div></details></div>;
};

const FinanceThresholds = ({ businessId, reload }: { businessId: string; reload: () => Promise<void> }) => {
  const { language } = useLanguage();
  const [title, count, customized, custom, standard, greenMin, greenMax, yellowMin, yellowMax, red,
    resetLabel, saving, saveLabel, saved, resetDone, loadError, saveError, resetError] = financeThresholdCopy[language];
  const number = localizedNumberFormat(language);
  const [thresholds, setThresholds] = useState<Record<string, FinanceThreshold>>({});
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const load = useLatestCallback(async () => { try { const result = await fetch(`/api/finance/thresholds?business_id=${businessId}`, { headers: authOnlyHeaders() }).then(readJson<{ thresholds?: Record<string, FinanceThreshold> }>); setThresholds(result.thresholds || {}); } catch (requestError) { setMessage(language === 'ru' && requestError instanceof Error ? requestError.message : loadError); } });
  useEffect(() => { void load(); }, [businessId, load]);
  const keys = Object.keys(thresholds);
  const update = (key: string, field: keyof FinanceThreshold, value: string) => setThresholds((current) => ({ ...current, [key]: { ...(current[key] || {}), metric_key: key, [field]: value.trim() === '' ? null : field === 'red_rule' ? value : Number(value) } }));
  const save = async () => { setBusy(true); try { const result = await fetch('/api/finance/thresholds', { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ business_id: businessId, thresholds: keys.map((key) => ({ ...(thresholds[key] || {}), metric_key: key })) }) }).then(readJson<{ thresholds?: Record<string, FinanceThreshold> }>); setThresholds(result.thresholds || {}); setMessage(saved); await reload(); } catch (requestError) { setMessage(language === 'ru' && requestError instanceof Error ? requestError.message : saveError); } finally { setBusy(false); } };
  const reset = async () => { setBusy(true); try { const result = await fetch('/api/finance/thresholds/reset', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ business_id: businessId }) }).then(readJson<{ thresholds?: Record<string, FinanceThreshold> }>); setThresholds(result.thresholds || {}); setMessage(resetDone); await reload(); } catch (requestError) { setMessage(language === 'ru' && requestError instanceof Error ? requestError.message : resetError); } finally { setBusy(false); } };
  return <section className="rounded-[22px] bg-white/[0.04] ring-1 ring-inset ring-white/[0.07]"><button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex min-h-20 w-full items-center gap-3 p-4 text-left"><span className="grid h-11 w-11 place-items-center rounded-[14px] bg-primary/12 text-primary"><Settings className="h-5 w-5" /></span><span className="min-w-0 flex-1"><b className="block text-sm">{title}</b><small className="mt-1 block text-zinc-600">{count}: {number.format(keys.length)} · {customized}: {number.format(keys.filter((key) => thresholds[key]?.source === 'custom').length)}</small></span><ChevronRight className={`h-4 w-4 text-zinc-600 transition-transform ${open ? 'rotate-90' : ''}`} /></button><AnimatePresence initial={false}>{open ? <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden"><div className="space-y-3 border-t border-white/[0.06] p-4">{keys.map((key) => { const item = thresholds[key] || {}; return <div key={key} className="rounded-[16px] bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><b className="text-xs">{financeThresholdMetricLabel(language, key, item.label)}</b><small className="text-zinc-700">{item.source === 'custom' ? custom : standard}</small></div><div className="mt-3 grid grid-cols-2 gap-2">{[['green_min', greenMin], ['green_max', greenMax], ['yellow_min', yellowMin], ['yellow_max', yellowMax]].map(([field, label]) => <label key={field} className="text-[9px] text-zinc-600">{label}<input inputMode="decimal" value={String(item[field === 'green_min' ? 'green_min' : field === 'green_max' ? 'green_max' : field === 'yellow_min' ? 'yellow_min' : 'yellow_max'] ?? '')} onChange={(event) => update(key, field === 'green_min' ? 'green_min' : field === 'green_max' ? 'green_max' : field === 'yellow_min' ? 'yellow_min' : 'yellow_max', event.target.value)} className="mt-1 min-h-11 w-full rounded-[12px] bg-white/[0.04] px-3 text-xs ring-1 ring-inset ring-white/[0.06]" /></label>)}</div><label className="mt-2 block text-[9px] text-zinc-600">{red}<input value={item.red_rule || ''} onChange={(event) => update(key, 'red_rule', event.target.value)} className="mt-1 min-h-11 w-full rounded-[12px] bg-white/[0.04] px-3 text-xs ring-1 ring-inset ring-white/[0.06]" /></label></div>; })}{message ? <p className="text-xs text-zinc-400">{message}</p> : null}<div className="grid grid-cols-2 gap-2"><button type="button" disabled={busy} onClick={() => void reset()} className="min-h-11 rounded-[14px] bg-white/[0.05] text-xs font-semibold ring-1 ring-inset ring-white/[0.07]">{resetLabel}</button><button type="button" disabled={busy} onClick={() => void save()} className="min-h-11 rounded-[14px] bg-primary text-xs font-semibold">{busy ? saving : saveLabel}</button></div></div></motion.div> : null}</AnimatePresence></section>;
};

const FinanceRoi = ({ businessId }: { businessId: string }) => {
  const { language } = useLanguage();
  const [title, period, investment, returns, from, to, calculating, saveLabel, edit, loadError, saveError] = financeRoiCopy[language];
  const percent = localizedNumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });
  const today = financeDate(new Date());
  const [values, setValues] = useState({ investment_amount: '', returns_amount: '', period_start: today, period_end: today });
  const [roi, setRoi] = useState(0);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const load = useLatestCallback(async () => { try { const params = new URLSearchParams({ business_id: businessId }); const result = await fetch(`/api/finance/roi?${params.toString()}`, { headers: authOnlyHeaders() }).then(readJson<{ roi?: { investment_amount?: number; returns_amount?: number; roi_percentage?: number; period_start?: string | null; period_end?: string | null } }>); const value = result.roi; if (value) { setValues({ investment_amount: String(value.investment_amount || ''), returns_amount: String(value.returns_amount || ''), period_start: value.period_start || today, period_end: value.period_end || today }); setRoi(value.roi_percentage || 0); } } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : loadError); } });
  useEffect(() => { void load(); }, [businessId, load]);
  const save = async () => { setBusy(true); try { const result = await fetch('/api/finance/roi', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ business_id: businessId, investment_amount: financeNumeric(values.investment_amount), returns_amount: financeNumeric(values.returns_amount), period_start: values.period_start, period_end: values.period_end }) }).then(readJson<{ roi?: { roi_percentage?: number } }>); setRoi(result.roi?.roi_percentage || 0); setOpen(false); setError(''); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : saveError); } finally { setBusy(false); } };
  return <section className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><div className="flex items-center justify-between"><div><b className="text-sm">{title}</b><p className="mt-1 text-xs text-zinc-600">{period}</p></div><b className={`text-xl tabular-nums ${roi >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{percent.format(roi / 100)}</b></div>{open ? <div className="mt-4 grid grid-cols-2 gap-2"><FinanceSmallInput label={investment} value={values.investment_amount} setValue={(value) => setValues((current) => ({ ...current, investment_amount: value }))} /><FinanceSmallInput label={returns} value={values.returns_amount} setValue={(value) => setValues((current) => ({ ...current, returns_amount: value }))} /><label className="text-[10px] text-zinc-600">{from}<input type="date" value={values.period_start} onChange={(event) => setValues((current) => ({ ...current, period_start: event.target.value }))} className="mt-1 min-h-11 w-full rounded-[12px] bg-zinc-900 px-2 text-xs ring-1 ring-inset ring-white/[0.06]" /></label><label className="text-[10px] text-zinc-600">{to}<input type="date" value={values.period_end} onChange={(event) => setValues((current) => ({ ...current, period_end: event.target.value }))} className="mt-1 min-h-11 w-full rounded-[12px] bg-zinc-900 px-2 text-xs ring-1 ring-inset ring-white/[0.06]" /></label><button type="button" disabled={busy} onClick={() => void save()} className="col-span-2 min-h-11 rounded-[14px] bg-primary text-xs font-semibold">{busy ? calculating : saveLabel}</button></div> : <button type="button" onClick={() => setOpen(true)} className="mt-3 min-h-11 w-full rounded-[14px] bg-white/[0.05] text-xs font-semibold ring-1 ring-inset ring-white/[0.07]">{edit}</button>}{error ? <p className="mt-2 text-xs text-rose-300">{error}</p> : null}</section>;
};

const FinanceSmallInput = ({ label, value, setValue }: { label: string; value: string; setValue: (value: string) => void }) => <label className="text-[10px] text-zinc-600">{label}<input inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} className="mt-1 min-h-11 w-full rounded-[12px] bg-black/20 px-3 text-xs ring-1 ring-inset ring-white/[0.06]" /></label>;

const FinanceTransactions = ({ businessId, reload }: { businessId: string; reload: () => Promise<void> }) => {
  const { language } = useLanguage();
  const [title, limit, services, notes, cancel, saveLabel, deletePrompt, cost, business, current,
    keep, confirm, transaction, undated, editLabel, removeLabel, empty, dateLabel, amountLabel] = financeTransactionsCopy[language];
  const [loadError, saveError, previewError, removeError] = financeTransactionErrors[language];
  const number = localizedNumberFormat(language);
  const amountFormat = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  const formatTransactionAmount = ({ amount, currency }: FinanceTransaction) => {
    if (typeof amount !== 'number' || !Number.isFinite(amount)) return '—';
    const code = currency?.trim().toUpperCase();
    if (!code || !/^[A-Z]{3}$/.test(code) || code === 'XXX') return amountFormat.format(amount);
    return localizedNumberFormat(language, { style: 'currency', currency: code }).format(amount);
  };
  const [rows, setRows] = useState<FinanceTransaction[]>([]);
  const [editing, setEditing] = useState('');
  const [deleting, setDeleting] = useState('');
  const [deletePreview, setDeletePreview] = useState<MobileActionPreview | null>(null);
  const [form, setForm] = useState({ transaction_date: '', amount: '', services: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useLatestCallback(async () => { try { const result = await fetch(`/api/finance/transactions?business_id=${businessId}&limit=100`, { headers: authOnlyHeaders() }).then(readJson<{ transactions?: FinanceTransaction[] }>); setRows(result.transactions || []); setError(''); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : loadError); } });
  useEffect(() => { void load(); }, [businessId, load]);
  const edit = (row: FinanceTransaction) => { setEditing(row.id || ''); setDeleting(''); setDeletePreview(null); setForm({ transaction_date: row.transaction_date || '', amount: String(row.amount ?? ''), services: row.services?.join(', ') || '', notes: row.notes || '' }); };
  const save = async () => { if (!editing) return; setBusy(true); try { await fetch(`/api/finance/transaction/${editing}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ transaction_date: form.transaction_date || null, amount: financeNumeric(form.amount), services: form.services.split(',').map((item) => item.trim()).filter(Boolean), notes: form.notes }) }).then(readJson); setEditing(''); await Promise.all([load(), reload()]); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : saveError); } finally { setBusy(false); } };
  const prepareDelete = async (row: FinanceTransaction) => { if (!row.id) return; setBusy(true); try { const result = await fetch('/api/operator/mobile/actions/preview', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: 'business', scope_id: businessId, capability: 'finance.transaction.delete', input: { business_id: businessId, transaction_id: row.id } }) }).then(readJson<{ preview?: MobileActionPreview }>); if (!result.preview?.action_id) throw new Error(previewError); setDeletePreview(result.preview); setDeleting(row.id); setEditing(''); setError(''); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : previewError); } finally { setBusy(false); } };
  const remove = async () => { if (!deleting || !deletePreview?.action_id) return; setBusy(true); try { await fetch(`/api/operator/mobile/actions/${deletePreview.action_id}/confirm`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ scope_type: 'business', scope_id: businessId }) }).then(readJson); setDeleting(''); setDeletePreview(null); await Promise.all([load(), reload()]); } catch (requestError) { setError(language === 'ru' && requestError instanceof Error ? requestError.message : removeError); } finally { setBusy(false); } };
  return <section className="rounded-[22px] bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.07]"><div className="flex items-end justify-between"><div><b className="text-sm">{title}</b><p className="mt-1 text-xs text-zinc-600">{limit}</p></div><span className="text-xs tabular-nums text-zinc-600">{number.format(rows.length)}</span></div>{error ? <p role="alert" className="mt-3 text-xs text-rose-300">{error}</p> : null}<div className="mt-3 space-y-2">{rows.length ? rows.map((row) => <article key={row.id} className="rounded-[16px] bg-black/20 p-3">{editing === row.id ? <div className="space-y-2"><div className="grid grid-cols-2 gap-2"><input type="date" aria-label={dateLabel} value={form.transaction_date} onChange={(event) => setForm((current) => ({ ...current, transaction_date: event.target.value }))} className="min-h-11 rounded-[12px] bg-white/[0.04] px-2 text-xs ring-1 ring-inset ring-white/[0.06]" /><input inputMode="decimal" aria-label={amountLabel} value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} className="min-h-11 rounded-[12px] bg-white/[0.04] px-3 text-xs ring-1 ring-inset ring-white/[0.06]" /></div><input value={form.services} onChange={(event) => setForm((current) => ({ ...current, services: event.target.value }))} placeholder={services} className="min-h-11 w-full rounded-[12px] bg-white/[0.04] px-3 text-xs ring-1 ring-inset ring-white/[0.06]" /><input value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} placeholder={notes} className="min-h-11 w-full rounded-[12px] bg-white/[0.04] px-3 text-xs ring-1 ring-inset ring-white/[0.06]" /><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setEditing('')} className="min-h-11 rounded-[12px] bg-white/[0.05] text-xs">{cancel}</button><button type="button" disabled={busy} onClick={() => void save()} className="min-h-11 rounded-[12px] bg-primary text-xs font-semibold">{saveLabel}</button></div></div> : deleting === row.id ? <div><p className="text-xs leading-5 text-rose-200">{deletePrompt.replace('{amount}', () => formatTransactionAmount(row))}</p><p className="mt-2 text-[10px] text-zinc-600">{cost}: {number.format(deletePreview?.estimated_credits || 0)} · {business}: {deletePreview?.target_businesses?.[0]?.name || current}</p><div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => { setDeleting(''); setDeletePreview(null); }} className="min-h-11 rounded-[12px] bg-white/[0.05] text-xs">{keep}</button><button type="button" disabled={busy} onClick={() => void remove()} className="min-h-11 rounded-[12px] bg-rose-500 text-xs font-semibold">{confirm}</button></div></div> : <><div className="flex items-start justify-between gap-3"><div className="min-w-0"><b className="block truncate text-xs">{row.services?.join(', ') || row.notes || transaction}</b><small className="mt-1 block text-zinc-700">{row.transaction_date || undated}</small></div><b className="shrink-0 text-sm tabular-nums">{formatTransactionAmount(row)}</b></div><div className="mt-2 flex justify-end"><button type="button" onClick={() => edit(row)} className="min-h-11 px-3 text-xs text-zinc-400">{editLabel}</button><button type="button" disabled={busy} onClick={() => void prepareDelete(row)} className="min-h-11 px-3 text-xs text-rose-300">{removeLabel}</button></div></>}</article>) : <p className="rounded-[14px] bg-black/20 p-4 text-center text-xs text-zinc-600">{empty}</p>}</div></section>;
};

export const AnalyticsModule = ({ items }: { items: ModuleItem[] }) => {
  const { language } = useLanguage();
  const [revenue, orders, pending, comparison, daily, period, empty, setup] = miniAppAnalyticsCopy[language];
  const labels = financeDailyMetricsCopy[language];
  const number = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  const percent = localizedNumberFormat(language, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 2 });
  const formatTitle = (item: ModuleItem) => {
    if (item.id === 'analytics-revenue') return revenue;
    if (item.metric_key === 'orders') return orders;
    if (item.metric_key === 'average_ticket') return labels[5];
    const index = financeMetricKeys.indexOf(item.metric_key || '');
    if (index < 0) return item.title;
    const currency = /^daily-([A-Z]{3})-/.exec(item.id || '')?.[1];
    return currency ? `${labels[index]} · ${currency}` : labels[index];
  };
  const metrics = items.filter((item) => item.kind === 'analytics_metric');
  const days = items.filter((item) => item.kind === 'analytics_day');
  const maxRevenue = Math.max(...days.map((item) => Number(item.amount || 0)), 1);
  const formatValue = (item: ModuleItem) => {
    if (item.amount === null || item.amount === undefined) return labels[10];
    const value = Number(item.amount);
    if (item.unit === '%') return localizedNumberFormat(language, { style: 'percent', maximumFractionDigits: 2 }).format(value / 100);
    const currency = item.unit === '₽' ? 'RUB' : item.unit;
    if (currency && /^[A-Z]{3}$/.test(currency)) return localizedNumberFormat(language, { style: 'currency', currency }).format(value);
    return number.format(value) + (item.unit ? ` ${item.unit}` : '');
  };
  const change = (item: ModuleItem) => {
    const current = Number(item.amount || 0);
    const previous = Number(item.previous_amount || 0);
    if (!previous) return null;
    return Math.round(((current - previous) / previous) * 100);
  };

  return metrics.length ? (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {metrics.map((item, index) => {
          const delta = change(item);
          const DeltaIcon = delta !== null && delta < 0 ? TrendingDown : TrendingUp;
          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring, delay: index * 0.08 }}
              className={`${index === 0 ? 'col-span-2' : ''} rounded-[22px] bg-white/[0.04] p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.07)]`}
            >
              <small className="text-pretty text-zinc-600">{formatTitle(item)}</small>
              <b className="mt-2 block text-balance text-2xl tracking-[-0.04em] tabular-nums text-zinc-100">{formatValue(item)}</b>
              <div className="mt-2 flex min-h-5 items-center gap-1.5 text-[11px]">
                {delta === null ? <span className="text-zinc-700">{pending}</span> : <><DeltaIcon className={`h-3.5 w-3.5 ${delta < 0 ? 'text-rose-300' : 'text-emerald-300'}`} /><span className={`tabular-nums ${delta < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>{percent.format(delta / 100)}</span><span className="text-zinc-700">{comparison}</span></>}
              </div>
            </motion.article>
          );
        })}
      </div>
      {days.length > 0 && <section className="mt-3 rounded-[24px] bg-zinc-900 p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <div className="flex items-start justify-between gap-3">
          <div><b className="block text-sm">{daily}</b><small className="mt-1 block text-pretty text-zinc-600">{period}</small></div>
          <BarChart3 className="h-5 w-5 shrink-0 text-primary" />
        </div>
        <div className="mt-5 flex h-32 items-end gap-1.5" aria-label={daily}>
          {days.map((item) => {
            const value = Number(item.amount || 0);
            const height = value > 0 ? Math.max(12, Math.round((value / maxRevenue) * 100)) : 4;
            const label = item.day ? new Date(`${item.day}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' }) : '';
            return <div key={item.id} className="flex h-full min-w-0 flex-1 items-end" title={`${label}: ${formatValue({ ...item, unit: '₽' })}`}><motion.div initial={{ height: 4, opacity: 0.35 }} animate={{ height: `${height}%`, opacity: value > 0 ? 1 : 0.35 }} transition={spring} className="w-full min-w-1 rounded-t-[5px] bg-primary" /></div>;
          })}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-zinc-700"><span>{days[0]?.day ? new Date(`${days[0].day}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' }) : ''}</span><span>{days[days.length - 1]?.day ? new Date(`${days[days.length - 1].day}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' }) : ''}</span></div>
      </section>}
      {Number(metrics[0]?.amount || 0) === 0 ? <p className="mt-3 rounded-[18px] bg-primary/[0.08] p-4 text-pretty text-xs leading-5 text-zinc-400 ring-1 ring-inset ring-primary/15">{setup}</p> : null}
    </div>
  ) : <Empty icon={BarChart3} title={empty} text={setup} />;
};

const FinanceHistoryList = ({ items }: { items: ModuleItem[] }) => {
  const { language } = useLanguage();
  const transaction = financeTransactionsCopy[language][12];
  const { displayMoney } = financeValueFormatters(language);
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', calendar: 'gregory', timeZone: 'UTC' });

  return <div className="space-y-2">{items.map((item) => <article key={item.id} className="flex min-h-16 items-center gap-3 rounded-[20px] bg-white/[0.04] px-4 ring-1 ring-inset ring-white/[0.07]"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] ${item.transaction_type === 'income' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/[0.05] text-zinc-400'}`}><CreditCard className="h-4 w-4" /></span><div className="min-w-0 flex-1"><b className="block truncate text-sm">{item.title || item.subtitle || transaction}</b><small className="mt-1 block truncate text-zinc-600">{item.updated_at && Number.isFinite(Date.parse(item.updated_at)) ? date.format(Date.parse(item.updated_at)) : item.business_name}</small></div>{item.amount !== undefined ? <b className={`shrink-0 text-sm tabular-nums ${item.transaction_type === 'income' ? 'text-emerald-300' : 'text-zinc-300'}`}>{item.transaction_type === 'income' ? '+' : '−'}{displayMoney(item.amount)}</b> : null}</article>)}</div>;
};

const FinanceDailyPanel = lazy(() => import('@/components/FinanceDailyPanel').then((module) => ({ default: module.FinanceDailyPanel })));

const FinanceCrmMobilePanel = lazy(() => import('@/components/telegram/FinanceCrmMobilePanel'));
