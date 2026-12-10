import { financeDailyReportCopy } from '@/i18n/financeDailyReportCopy';
import { financeDailyHistoryCopy } from '@/i18n/financeDailyHistoryCopy';
import { financeDailyMetricsCopy, financeMetricKeys } from '@/i18n/financeDailyMetricsCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { financeDailyHeaderCopy } from '@/i18n/financeDailyHeaderCopy';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { newAuth } from '@/lib/auth_new';

type Values = Record<string, number | null>;
type Daily = { date: string; currency: string; values: Values; summary_id?: string; version?: number; notes?: string;
  sources: Record<string, string>; reconciliation_status: string; discrepancies: Record<string, { reported: string; detail: string }>;
  operations: { id: string; amount: string; description?: string; transaction_type?: string }[] };
type PeriodTotal = { id: string; period_start: string; period_end: string; currency: string; version: number; values_json: Record<string,string | null> };
type Report = { reported_period_totals?: PeriodTotal[]; enabled: boolean; settings?: { currency?: string; timezone?: string; today?: string }; days: Daily[];
  voided_summaries?: { id: string; date: string; currency: string }[]; currencies: Record<string, Values>; period_aggregates?: unknown[]; coverage?: { observed_days: number; requested_days: number } };
type Event = { kind: string; created_at: string; channel: string; after_json: { values_json?: Record<string, string>; amount?: string; currency?: string; is_voided?: boolean } };
const channelNames: Record<string,string> = {telegram:'Telegram',telegram_mini_app:'Telegram',max_bot:'MAX',max_mini_app:'MAX'};
export function FinanceDailyPanel({ businessId, onActive, requestHeaders, openOperator }: { businessId?: string | null; onActive: (active: boolean) => void; requestHeaders?: () => Record<string,string>; openOperator?: () => void }) {
  const { language } = useLanguage();
  const [region, title, intro, refreshLabel, currency, timezone, unset, setup, openChat, from, to] = financeDailyHeaderCopy[language];
  const [confirmed, fromTransactions, needsReview, reported, editHint, changeHistory,
    periodHistory, transactionHistory, voided, voidedSummary, noChanges] = financeDailyHistoryCopy[language];
  const [web, loadingText, loadError, historyError, coverage, imported, periods,
    periodsHint, reportedSource, transactionSource, transaction] = financeDailyReportCopy[language];
  const channelLabel = (value: string) => value === 'web' ? web : channelNames[value] || 'LocalOS';
  const metrics = financeDailyMetricsCopy[language];
  const [, , , , , , , , daily, unknownCurrency, missing, noDailyData] = metrics;
  const labels = Object.fromEntries(financeMetricKeys.map((key, index) => [key, metrics[index]]));
  const number = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  const valueText = (value: number | string | null | undefined) => {
    if (value == null || (typeof value === 'string' && !value.trim())) return missing;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? number.format(numeric) : missing;
  };
  const [report, setReport] = useState<Report | null>(null);
  const dateFormat = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' });
  const dateText = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
  };
  const historyText = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    try {
      return new Intl.DateTimeFormat(language, {
        dateStyle: 'medium', timeStyle: 'short', timeZone: report?.settings?.timezone || 'UTC',
      }).format(date);
    } catch {
      return value;
    }
  };
  const [start, setStart] = useState(''); const [end, setEnd] = useState('');
  const [error, setError] = useState<'' | 'load' | 'history'>(''); const [loading, setLoading] = useState(false);
  const [refresh, setRefresh] = useState(0); const [history, setHistory] = useState<Record<string, Event[]>>({});
  const scope = useRef(businessId); scope.current = businessId;
  useEffect(() => { setReport(null); setStart(''); setEnd(''); setHistory({}); setError(''); onActive(false); }, [businessId, onActive]);
  useEffect(() => {
    if (!businessId) return;
    const controller = new AbortController(); const business = businessId;
    setLoading(true); setError('');
    const params = new URLSearchParams({ business_id: business });
    if (start) params.set('start', start); if (end) params.set('end', end);
    void (requestHeaders ? fetch(`/api/finance/daily?${params}`, { headers: requestHeaders(), signal: controller.signal }).then((response) => { if (!response.ok) throw new Error('load'); return response.json(); }) : newAuth.makeRequest(`/finance/daily?${params}`, { method: 'GET', signal: controller.signal }))
      .then((data: Report) => { if (!controller.signal.aborted) { setReport(data); onActive(data.enabled || data.days.length > 0 || !!data.reported_period_totals?.length || !!data.voided_summaries?.length); } })
      .catch(() => { if (!controller.signal.aborted) setError('load'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [businessId, start, end, refresh, onActive, requestHeaders]);
  const loadHistory = async (id: string) => {
    const business = businessId;
    try {
      const result: { items: Event[] } = await (requestHeaders ? fetch(`/api/finance/daily/${encodeURIComponent(id)}/history?business_id=${encodeURIComponent(business || '')}`, { headers: requestHeaders() }).then((response) => { if (!response.ok) throw new Error('history'); return response.json(); }) : newAuth.makeRequest(`/finance/daily/${encodeURIComponent(id)}/history?business_id=${encodeURIComponent(business || '')}`, { method: 'GET' }));
      if (scope.current === business) setHistory((previous) => ({ ...previous, [id]: result.items }));
    } catch { if (scope.current === business) setError('history'); }
  };
  if (!businessId || (!report?.enabled && !report?.days.length && !report?.reported_period_totals?.length && !report?.voided_summaries?.length && !error)) return null;
  return <section className="space-y-4 rounded-xl border bg-card p-4 text-card-foreground" aria-label={region}>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{intro}</p></div>
      <Button type="button" variant="outline" onClick={() => setRefresh((value) => value + 1)} disabled={loading}>{refreshLabel}</Button></div>
    <p className="text-sm">{currency}: {report?.settings?.currency || unset} · {timezone}: {report?.settings?.timezone || unset}</p>
    {!report?.settings?.timezone && <p className="text-sm">{setup}</p>}
    {openOperator ? <Button variant="outline" onClick={openOperator}>{openChat}</Button> : <Button variant="outline" asChild><Link to="/dashboard/operator">{openChat}</Link></Button>}
    <div className="flex flex-wrap gap-3"><label className="text-sm">{from}<Input type="date" value={start} onChange={(event) => setStart(event.target.value)} /></label>
      <label className="text-sm">{to}<Input type="date" value={end} onChange={(event) => setEnd(event.target.value)} /></label></div>
    {loading && <p role="status">{loadingText}</p>}{error && <p role="alert">{error === 'history' ? historyError : loadError}</p>}
    {report?.coverage && <p className="text-sm text-muted-foreground">{coverage.replace('{seen}', number.format(report.coverage.observed_days)).replace('{total}', number.format(report.coverage.requested_days))}</p>}
    {Object.entries(report?.currencies || {}).map(([currency, values]) => <div key={currency} className="space-y-2"><h3 className="font-medium">{daily} · {currency === 'UNKNOWN' ? unknownCurrency : currency}</h3>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">{Object.entries(labels).map(([key, label]) => <div key={key}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-medium">{valueText(values[key])}</dd></div>)}</dl></div>)}
    {!report?.days.length && <p>{noDailyData}</p>}
    {!!report?.period_aggregates?.length && <p role="status">{imported}</p>}
    {!!report?.reported_period_totals?.length && <section className="space-y-3" aria-label={periods}><h3 className="font-medium">{periods}</h3><p className="text-sm text-muted-foreground">{periodsHint}</p>{report.reported_period_totals.map((period) => <details key={period.id} className="rounded-lg border p-3"><summary className="cursor-pointer font-medium">{dateText(period.period_start)} — {dateText(period.period_end)} · {period.currency}</summary><dl className="mt-3 grid grid-cols-2 gap-3">{Object.entries(labels).filter(([key]) => key in period.values_json).map(([key,label]) => <div key={key}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{valueText(period.values_json[key])}</dd></div>)}</dl><Button type="button" variant="outline" className="mt-3" onClick={() => void loadHistory(period.id)}>{periodHistory}</Button>{history[period.id]?.map((event,index) => <p key={index} className="text-sm">{historyText(event.created_at)} · {channelLabel(event.channel)} · {Object.entries(event.after_json.values_json || {}).map(([key,value]) => `${labels[key] || key}: ${valueText(value)}`).join('; ')}</p>)}</details>)}</section>}
    {report?.days.map((day) => <details key={`${day.date}:${day.currency}`} className="rounded-lg border p-3"><summary className="cursor-pointer font-medium">{dateText(day.date)} · {day.currency} · {day.summary_id ? confirmed : fromTransactions}{day.reconciliation_status === 'needs_review' ? ` · ${needsReview}` : ''}</summary>
      <div className="mt-3 space-y-3"><dl className="grid grid-cols-2 gap-3">{Object.entries(labels).map(([key, label]) => <div key={key}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{valueText(day.values[key])}{day.sources[key] === 'daily_summary' ? ` · ${reportedSource}` : day.sources[key] === 'operations' ? ` · ${transactionSource}` : ''}</dd></div>)}</dl>
        {day.notes && <p>{day.notes}</p>}
        {Object.entries(day.discrepancies).map(([key, value]) => <p key={key}>{labels[key] || key}: {reported} {valueText(value.reported)} · {fromTransactions} {valueText(value.detail)}</p>)}
        {day.reconciliation_status === 'needs_review' && <p>{editHint}</p>}
        {!!day.operations.length && <ul className="space-y-1 text-sm">{day.operations.map((operation) => <li key={operation.id}>{operation.description || transaction} · {valueText(operation.amount)}<Button type="button" variant="ghost" onClick={() => void loadHistory(operation.id)}>{transactionHistory}</Button>{history[operation.id]?.map((event, index) => <p key={index}>{historyText(event.created_at)} · {channelLabel(event.channel)} · {event.after_json.is_voided ? voided : `${valueText(event.after_json.amount)} ${event.after_json.currency || ''}`}</p>)}{history[operation.id]?.length === 0 && <p>{noChanges}</p>}</li>)}</ul>}
        {day.summary_id && <Button type="button" variant="outline" onClick={() => void loadHistory(day.summary_id || '')}>{changeHistory}</Button>}
        {day.summary_id && history[day.summary_id]?.map((event, index) => <p className="text-sm" key={`${event.created_at}:${index}`}>{historyText(event.created_at)} · {channelLabel(event.channel)} · {event.after_json.is_voided ? voided : Object.entries(event.after_json.values_json || {}).map(([key, value]) => `${labels[key] || key}: ${valueText(value)}`).join('; ')}</p>)}
      </div></details>)}
    {report?.voided_summaries?.map((day) => <details key={day.id} className="rounded-lg border p-3"><summary>{dateText(day.date)} · {day.currency} · {voidedSummary}</summary><Button variant="outline" onClick={() => void loadHistory(day.id)}>{changeHistory}</Button>{history[day.id]?.map((event, index) => <p key={index}>{historyText(event.created_at)} · {event.after_json.is_voided ? voided : Object.entries(event.after_json.values_json || {}).map(([key,value]) => `${labels[key] || key}: ${valueText(value)}`).join('; ')}</p>)}</details>)}
  </section>;
}
