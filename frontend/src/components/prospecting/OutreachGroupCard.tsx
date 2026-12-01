import { outreachOutcomeLabel } from '@/i18n/outreachOutcomeCopy';
import { outreachResultsCopy } from '@/i18n/outreachResultsCopy';
import { outreachStepCopy, outreachStepDetail } from '@/i18n/outreachStepCopy';
import { outreachGroupOperationsCopy } from '@/i18n/outreachGroupOperationsCopy';
import { outreachGroupCopy } from '@/i18n/outreachGroupCopy';
import { outreachChatSummaryCopy } from '@/i18n/outreachChatSummaryCopy';
import { operatorTaskPickerCopy, operatorTaskStatusLabel } from '@/i18n/operatorTaskPickerCopy';
import { useContext } from 'react';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { outreachActionLabel } from '@/i18n/outreachActionCopy';
import { AlertCircle, BadgeCheck, Coins, Loader2, Mail, MessageSquare, Search, Send, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type GroupAction = { kind: 'link' | 'control' | 'draft_resume'; label: string; href?: string; action?: string; job_id?: string };
export type GroupPresentation = {
  phase: 'companies' | 'letters' | 'sending' | 'replies';
  status: string; label: string; reason?: string | null; active: boolean;
  next_action: GroupAction; send_mode?: string; updated_at?: string;
  achievements?: { id: string; label: string; count: number }[];
  substeps?: { id: string; label: string; status: string; processed: number; remaining?: number; total?: number; detail?: string }[];
  reply_sync?: { configured: boolean; needs_attention: boolean; last_checked_at?: string | null };
  metrics: { found: number; eligible: number; target?: number | null; needs_decision: number; awaiting_check?: number; prepared: number; queued: number; sent: number; replies: number };
  expenses: { charged?: number | null; estimate?: number | null; estimate_only?: boolean };
};

export function OutreachGroupCard({ name, presentation, busy, onAction, compact = false }: {
  name: string; presentation?: GroupPresentation; busy?: boolean; onAction?: (action: GroupAction) => void; compact?: boolean;
}) {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [businesses, emails, sending, replies, candidates, confirmed, suitable, decision, drafts, sent, stages, companySteps, progressDetails] = outreachGroupCopy[language];
  const [loading, , , , found, , , charged, pending, credits, search, contacts, checking] = outreachChatSummaryCopy[language];
  const [estimate, limit, automatic, manual, queued, syncOff, syncAttention, syncOn, lastCheck, updated] = outreachGroupOperationsCopy[language];
  const formatCredits = (amount: number) => `${amount.toLocaleString(language)} ${credits}`;
  const [running, completed, queuedStep, paused, pendingStep, , , , qualified] = outreachStepCopy[language];
  const stepStatuses: Record<string, string> = { running, completed, queued: queuedStep, paused };
  const stepLabels: Record<string, string> = { search, enrichment: contacts, qualification: checking };
  const stepLabel = (step: { id: string; label: string }) => language === 'ru' ? step.label : stepLabels[step.id] ?? step.label;
  if (!presentation) return <div role="status"><strong>{name}</strong><p className="text-sm text-muted-foreground">{loading}</p></div>;
  const p = presentation;
  const reason = outreachOutcomeLabel(p.reason, language);
  const phases = [{ id: 'companies', label: businesses, Icon: Users }, { id: 'letters', label: emails, Icon: Mail }, { id: 'sending', label: sending, Icon: Send }, { id: 'replies', label: replies, Icon: MessageSquare }];
  const [results, awaitingCheck, received, confirmedSent, review, prepared, enriched, duplicates] = outreachResultsCopy[language];
  const achievementLabels: Record<string, string> = {
    replies: received, sent: confirmedSent, letters: prepared, qualified, enriched, found: candidates, duplicates,
  };
  const achievementLabel = (item: { id: string; label: string }) => {
    if (language === 'ru') return item.label;
    if (item.id === 'letters' && item.label === 'Черновики требуют проверки') return review;
    return achievementLabels[item.id] ?? item.label;
  };
  const currentStep = p.phase === "companies" && p.status === "running" ? p.substeps?.find(step => step.status === "running") : undefined;
  const counters = p.phase === 'companies'
    ? [{ label: compact ? found : candidates, value: p.metrics.found, Icon: Search }, { label: compact ? suitable : confirmed, value: p.metrics.target == null ? String(p.metrics.eligible) : `${p.metrics.eligible} / ${p.metrics.target}`, Icon: BadgeCheck }, { label: decision, value: p.metrics.needs_decision, Icon: AlertCircle }]
    : [{ label: drafts, value: p.metrics.prepared, Icon: Mail }, { label: sent, value: p.metrics.sent, Icon: Send }, { label: replies, value: p.metrics.replies, Icon: MessageSquare }];
  return <div className="space-y-3">
    <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-semibold">{name}</h3><span role="status" aria-live="polite" className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">{p.active && p.status === 'running' && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}{operatorTaskStatusLabel(p.label, language) ?? operatorTaskPickerCopy[language][4]}</span></div>
    {!compact && <ol className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4" aria-label={stages}>{phases.map(({ id, label, Icon }) => <li key={id} aria-current={id === p.phase ? 'step' : undefined} className={id === p.phase ? 'flex items-center gap-2 rounded-md bg-muted px-2 py-2 font-semibold' : 'flex items-center gap-2 px-2 py-2 text-muted-foreground'}><Icon className="h-4 w-4" aria-hidden="true" />{label}</li>)}</ol>}
    {currentStep && <div className="rounded-md border-l-2 border-primary bg-muted/50 px-3 py-2" role="status" aria-live="polite"><p className="flex items-center gap-2 text-sm font-medium"><Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />{stepLabel(currentStep)}</p><p className="mt-1 text-xs text-muted-foreground">{outreachStepDetail(currentStep.detail, language) || running}{currentStep.total ? ` · ${currentStep.processed} / ${currentStep.total}` : ''}</p></div>}
    {!compact && !!p.substeps?.length && p.phase === 'companies' && <details><summary className="cursor-pointer text-sm text-muted-foreground">{companySteps}</summary><ol aria-label={companySteps} className="grid gap-2 sm:grid-cols-3">{p.substeps.map(step => <li key={step.id} className={step.status === "running" ? "rounded-md border border-primary/40 bg-muted/50 p-3 motion-safe:animate-in motion-safe:fade-in" : "rounded-md border p-3"}>
      <div className="flex items-center gap-2 text-sm font-medium">{step.status === 'running' ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : step.status === 'completed' ? <BadgeCheck className="h-4 w-4" aria-hidden="true" /> : <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}{stepLabel(step)}</div>
      <p className="mt-1 text-xs text-muted-foreground">{stepStatuses[step.status] ?? pendingStep}{step.total ? ` · ${step.processed} / ${step.total}` : step.processed ? ` · ${step.processed}` : ''}</p>
      {step.detail && <p className="mt-1 text-xs text-muted-foreground">{outreachStepDetail(step.detail, language)}</p>}
    </li>)}</ol></details>}
    <dl className={compact ? "grid grid-cols-3 gap-3" : "grid grid-cols-1 gap-3 sm:grid-cols-3"}>{counters.map(({ label, value, Icon }) => <div key={label} className={compact ? "flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3" : "flex items-center gap-3"}><Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" /><div><dt className="text-xs text-muted-foreground">{label}</dt><dd key={value} className="text-xl font-semibold tabular-nums motion-safe:animate-in motion-safe:fade-in">{value}</dd></div></div>)}</dl>
    {!compact && !!p.achievements?.length && <ul aria-label={results} className="space-y-1.5 border-t pt-3">{p.achievements.map(item => <li key={item.id} className="flex items-center gap-2 text-sm"><BadgeCheck className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span>{achievementLabel(item)}</span><strong key={item.count} className="ml-auto font-medium tabular-nums motion-safe:animate-in motion-safe:fade-in">{item.count.toLocaleString(language)}</strong></li>)}</ul>}
    {!compact && p.phase === 'companies' && !!p.metrics.awaiting_check && <p className="text-sm text-muted-foreground">{awaitingCheck}: {p.metrics.awaiting_check.toLocaleString(language)}.</p>}
    {compact && <details><summary className="min-h-10 cursor-pointer py-2 text-sm text-muted-foreground">{progressDetails}</summary><div className="space-y-2 py-2 text-sm text-muted-foreground">
      {p.substeps?.map(step => <p key={step.id}>{stepLabel(step)}: {stepStatuses[step.status] ?? pendingStep} · {step.processed}{step.total ? ` / ${step.total}` : ''}{step.detail ? ` · ${outreachStepDetail(step.detail, language)}` : ''}</p>)}
      {p.achievements?.map(item => <p key={item.id}>{achievementLabel(item)}: {item.count.toLocaleString(language)}</p>)}
      {p.updated_at && <p>{updated}: {new Date(p.updated_at).toLocaleTimeString(language)}</p>}
    </div></details>}
    {reason && <p className="flex items-start gap-2 text-sm" role="note"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{reason}</p>}
    {p.phase === 'sending' && <p className="text-sm text-muted-foreground">{p.send_mode === 'automatic_authorized' ? automatic : manual} · {queued}: {p.metrics.queued.toLocaleString(language)}</p>}
    <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"><Coins className="h-4 w-4" aria-hidden="true" /><span>{charged}: {p.expenses.charged == null ? pending : formatCredits(p.expenses.charged)}</span>{p.expenses.estimate != null && <span>· {p.expenses.estimate_only ? estimate : limit}: {formatCredits(p.expenses.estimate)}</span>}</p>
    {p.reply_sync && (p.phase === 'sending' || p.phase === 'replies') && <p className="text-xs text-muted-foreground" role="status">{!p.reply_sync.configured ? syncOff : p.reply_sync.needs_attention ? syncAttention : syncOn}{p.reply_sync.last_checked_at && ` · ${lastCheck}: ${new Date(p.reply_sync.last_checked_at).toLocaleString(language)}`}</p>}
    {!compact && p.updated_at && <p className="text-xs text-muted-foreground">{updated}: {new Date(p.updated_at).toLocaleTimeString(language)}</p>}
    {p.next_action.kind === 'link' && p.next_action.href ? <Button asChild><a href={p.next_action.href}>{outreachActionLabel(p.next_action.label, language)}</a></Button> : onAction && <Button disabled={busy} onClick={() => onAction(p.next_action)}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}{outreachActionLabel(p.next_action.label, language)}</Button>}
  </div>;
}
