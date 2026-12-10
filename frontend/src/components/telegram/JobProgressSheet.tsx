import { useContext } from 'react';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { miniAppJobCopy } from '@/i18n/miniAppJobCopy';
import { contentSettingsCopy } from '@/i18n/contentSettingsCopy';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Loader2, RefreshCw, Square, X } from 'lucide-react';
import type { MobileJob } from '@/lib/mobileDataClient';

const spring = { duration: 0.3, bounce: 0 };

const jobTitle = (copy: typeof miniAppJobCopy[Language], job?: MobileJob | null) => {
  if (job?.kind === 'content_plan_generate') return copy.plan;
  if (job?.kind === 'content_draft_generate') return copy.draft;
  if (job?.kind === 'finance_document_recognize') return copy.finance;
  if (job?.kind === 'card_refresh') return copy.card;
  if (job?.kind === 'agent_run') return copy.agent;
  return copy.generic;
};

export default function JobProgressSheet({ job, busy = false, onClose, onRetry, onCancel }: { job: MobileJob | null; busy?: boolean; onClose: () => void; onRetry?: () => void; onCancel?: () => void }) {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const copy = miniAppJobCopy[language];
  const completed = job?.status === 'completed';
  const waiting = job?.status === 'waiting_for_review';
  const failed = job?.status === 'failed';
  const cancelled = job?.status === 'cancelled';
  const title = waiting ? copy.review : completed ? copy.complete : failed ? copy.fail : cancelled ? copy.cancel : jobTitle(copy, job);
  const statusColor = completed ? 'text-emerald-300' : failed ? 'text-rose-300' : waiting ? 'text-amber-300' : 'text-zinc-200';
  const progress = Math.max(0, Math.min(100, Number(job?.progress || 0)));
  const canRetry = Boolean(onRetry && job?.available_actions?.includes('retry'));
  const canCancel = Boolean(onCancel && job?.available_actions?.includes('cancel'));
  const detail = language === 'ru' ? job?.error || job?.stage || copy.saved : failed && canRetry ? copy.retryHint : undefined;
  const percent = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });

  return <AnimatePresence initial={false}>
    {job ? <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      <motion.section role="dialog" aria-modal="true" aria-labelledby="mobile-job-title" initial={{ opacity: 0, y: 40, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }} transition={spring} className="w-full max-w-xl rounded-[28px] bg-zinc-900 p-5 text-zinc-100 shadow-[0_30px_100px_rgba(0,0,0,0.6)] ring-1 ring-inset ring-white/[0.09]">
        <div className="flex items-start gap-3">
          <motion.span animate={completed ? { scale: [0.86, 1.05, 1] } : { scale: 1 }} transition={spring} className={`grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-white/[0.08] ${statusColor}`}>
            {completed ? <Check className="h-5 w-5" /> : <Loader2 className={`h-5 w-5 ${failed || cancelled || waiting ? '' : 'animate-spin motion-reduce:animate-none'}`} />}
          </motion.span>
          <div className="min-w-0 flex-1">
            <small className={`font-semibold uppercase tracking-[0.13em] ${statusColor}`}>{completed ? copy.completeBadge : failed ? copy.failBadge : cancelled ? copy.cancelBadge : waiting ? copy.reviewBadge : copy.runningBadge}</small>
            <h2 id="mobile-job-title" className="mt-1 text-balance text-xl font-semibold tracking-[-0.035em]">{title}</h2>
            {detail && <p className="mt-2 text-pretty text-xs leading-5 text-zinc-400">{detail}</p>}
          </div>
          <button type="button" aria-label={contentSettingsCopy[language].close} onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white/[0.05] text-zinc-400 ring-1 ring-inset ring-white/[0.07] transition-transform active:scale-[0.96]"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5">
          <div className="flex items-center justify-between text-[11px] text-zinc-400"><span>{completed ? copy.resultSaved : waiting ? copy.reviewPending : copy.progress}</span><b className="tabular-nums text-zinc-300">{percent.format(progress / 100)}</b></div>
          <div role="progressbar" aria-labelledby="mobile-job-title" aria-valuenow={progress} className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><motion.div className={`h-full rounded-full ${failed ? 'bg-rose-400' : completed ? 'bg-emerald-400' : 'bg-zinc-300'}`} initial={false} animate={{ width: `${progress}%` }} transition={spring} /></div>
        </div>
        {!completed && !failed && !cancelled && !waiting ? <p className="mt-4 text-pretty text-[11px] leading-5 text-zinc-400">{copy.background}</p> : null}
        {waiting ? <p className="mt-4 text-pretty text-xs leading-5 text-zinc-300">{copy.paused}</p> : null}
        <div className="mt-5 grid gap-2">
          {canRetry ? <button type="button" disabled={busy} onClick={onRetry} className="flex min-h-12 items-center justify-center gap-2 rounded-[16px] bg-primary px-4 text-sm font-semibold text-primary-foreground ring-1 ring-inset ring-zinc-500 shadow-[0_12px_32px_rgba(255,92,51,0.24)] transition-[filter,transform] active:scale-[0.96] disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin motion-reduce:animate-none' : ''}`} />{copy.retry}</button> : null}
          {canCancel ? <button type="button" disabled={busy} onClick={onCancel} className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-white/[0.05] px-4 text-xs font-semibold text-zinc-400 ring-1 ring-inset ring-white/[0.07] transition-transform active:scale-[0.96] disabled:opacity-50"><Square className="h-3.5 w-3.5" />{copy.stop}</button> : null}
          {waiting ? <button type="button" onClick={onClose} className="min-h-12 rounded-[16px] bg-primary px-4 text-sm font-semibold text-primary-foreground ring-1 ring-inset ring-zinc-500">{copy.returnApp}</button> : null}
          {completed || cancelled ? <button type="button" onClick={onClose} className="min-h-12 rounded-[16px] bg-primary px-4 text-sm font-semibold text-primary-foreground ring-1 ring-inset ring-zinc-500 transition-transform active:scale-[0.96]">{copy.returnResult}</button> : null}
        </div>
      </motion.section>
    </motion.div> : null}
  </AnimatePresence>;
}
