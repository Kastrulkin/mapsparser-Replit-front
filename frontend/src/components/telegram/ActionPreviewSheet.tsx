import { communitySourceCardCopy } from '@/i18n/communitySourceCardCopy';
import { communityFeedCopy } from '@/i18n/communityFeedCopy';
import { miniAppDiagnosticsCopy } from '@/i18n/miniAppDiagnosticsCopy';
import { miniAppCardsPreviewCopy } from '@/i18n/miniAppCardsPreviewCopy';
import { miniAppCardsCopy } from '@/i18n/miniAppCardsCopy';
import { contentSettingsCopy } from '@/i18n/contentSettingsCopy';
import { miniAppServiceActionsCopy } from '@/i18n/miniAppServiceActionsCopy';
import { miniAppServicesCopy } from '@/i18n/miniAppServicesCopy';
import { miniAppDraftPreviewCopy } from '@/i18n/miniAppDraftPreviewCopy';
import { draftGenerationCopy } from '@/i18n/draftGenerationCopy';
import { calendarDeleteCopy } from '@/i18n/calendarDeleteCopy';
import { miniAppPostDeleteCopy } from '@/i18n/miniAppPostDeleteCopy';
import { miniAppContentPlanCopy } from '@/i18n/miniAppContentPlanCopy';
import { miniAppPlanSetupCopy } from '@/i18n/miniAppPlanSetupCopy';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Coins, Loader2, MapPin, ShieldCheck, X } from 'lucide-react';
import type { Language } from '@/i18n/LanguageContext.logic';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { miniReviewPreviewCopy } from '@/i18n/miniReviewPreviewCopy';
import { ruCountLabel } from '@/lib/ruPlural';

export type MobileActionPreview = {
  action_id?: string;
  capability?: string;
  target_businesses?: Array<{ id?: string; name?: string }>;
  objects?: Array<{ id?: string; author_name?: string; business_name?: string; theme?: string; name?: string; title?: string; items_count?: number; enabled?: boolean; interval_hours?: number; period_days?: number; density?: string }>;
  changes?: Array<{ object_id?: string; operation?: string; label?: string; items_count?: number; interval_hours?: number }>;
  estimated_credits?: number;
  external_effects?: boolean;
  is_mass_action?: boolean;
  expires_at?: string;
  analysis?: { before_count?: number; after_count?: number; groups?: unknown[] };
};

const spring = { duration: 0.3, bounce: 0 };

const externalEffectCopy = (capability?: string) => {
  if (capability === 'cards.refresh' || capability === 'diagnostics.retry') {
    return 'ЛокалОС обратится ко внешнему источнику и обновит собранные данные.';
  }
  return 'Действие изменит данные во внешней системе.';
};

export default function ActionPreviewSheet({ preview, busy, confirmLabel = 'Подтвердить', onCancel, onConfirm, error, reviewLanguage, planLanguage, deleteLanguage, draftLanguage, serviceLanguage, cardsLanguage, diagnosticsLanguage, source }: { preview: MobileActionPreview | null; busy: boolean; error?: string; reviewLanguage?: Language; planLanguage?: Language; deleteLanguage?: Language; draftLanguage?: Language; serviceLanguage?: Language; cardsLanguage?: Language; diagnosticsLanguage?: Language; source?: { language: Language; name?: string }; confirmLabel?: string; onCancel: () => void; onConfirm: () => void }) {
  const review = reviewLanguage ? miniReviewPreviewCopy[reviewLanguage] : undefined;
  const plan = planLanguage && preview?.capability === 'content.plan.generate' ? miniAppPlanSetupCopy[planLanguage] : undefined;
  const deletion = deleteLanguage && (preview?.capability === 'content.plan.delete' || preview?.capability === 'content.item.delete') ? deleteLanguage : undefined;
  const deletionPlan = deletion && preview?.capability === 'content.plan.delete' ? calendarDeleteCopy[deletion] : undefined;
  const deletionPost = deletion && preview?.capability === 'content.item.delete' ? miniAppPostDeleteCopy[deletion] : undefined;
  const deletionObject = deletion ? preview?.objects?.[0] : undefined;
  const deletionTitle = deletionPlan?.[0] ?? (deletionObject?.theme ? deletionPost?.title.replace('{post}', deletionObject.theme) : deletionPost?.remove);
  const deletionDescription = deletionPlan?.[1].replace('{plan}', deletionObject?.title || deletionPlan[2]) ?? deletionPost?.description;
  const draftLocale = draftLanguage && preview?.capability === 'content.item.generate' ? draftLanguage : undefined;
  const draft = draftLocale ? miniAppDraftPreviewCopy[draftLocale] : undefined;
  const draftTheme = draft ? preview?.objects?.[0]?.theme : undefined;
  const serviceLocale = serviceLanguage && (preview?.capability === 'services.restore' || preview?.capability === 'services.archive') ? serviceLanguage : undefined;
  const service = serviceLocale ? miniAppServiceActionsCopy[serviceLocale] : undefined;
  const serviceName = service ? preview?.objects?.[0]?.name : undefined;
  const restore = preview?.capability === 'services.restore';
  const serviceConfirm = serviceLocale ? (restore ? miniAppServicesCopy[serviceLocale].restore : miniAppServicesCopy[serviceLocale].archive) : undefined;
  const cardsLocale = cardsLanguage && (preview?.capability === 'cards.refresh' || preview?.capability === 'cards.schedule.update') ? cardsLanguage : undefined;
  const cardsPreview = cardsLocale ? miniAppCardsPreviewCopy[cardsLocale] : undefined;
  const cards = cardsLocale ? miniAppCardsCopy[cardsLocale] : undefined;
  const refresh = preview?.capability === 'cards.refresh';
  const schedule = cards && !refresh ? preview?.objects?.[0] : undefined;
  const hours = schedule?.interval_hours;
  const scheduleLabel = cards && cardsLocale && cardsPreview && schedule
    ? schedule.enabled === false ? cards.off
      : schedule.enabled === true && typeof hours === 'number' && hours > 0
        ? ({ 24: cards.daily, 48: cards.twoDays, 168: cards.weekly, 336: cards.twoWeeks }[hours]
          ?? cardsPreview.interval.replace('{period}', new Intl.NumberFormat(cardsLocale, { style: 'unit', unit: 'hour', unitDisplay: 'long' }).format(hours)))
        : undefined
    : undefined;
  const diagnosticsLocale = diagnosticsLanguage && preview?.capability === 'diagnostics.retry' ? diagnosticsLanguage : undefined;
  const diagnostics = diagnosticsLocale ? miniAppDiagnosticsCopy[diagnosticsLocale] : undefined;
  const sourceLocale = preview?.capability === 'community_sources.unsubscribe' ? source?.language : undefined;
  const sourceCopy = sourceLocale ? communitySourceCardCopy[sourceLocale] : undefined;
  const sourceFallback = sourceLocale ? communityFeedCopy[sourceLocale][15] : undefined;
  const locale = sourceLocale ?? diagnosticsLocale ?? cardsLocale ?? serviceLocale ?? deletion ?? draftLocale ?? (plan ? planLanguage : reviewLanguage);
  const common = locale ? miniReviewPreviewCopy[locale] : review;
  const number = localizedNumberFormat(locale ?? 'ru');
  const planSettings = plan ? preview?.objects?.[0] : undefined;
  const planPeriod = planSettings?.period_days;
  const duration = planLanguage && planPeriod ? new Intl.NumberFormat(planLanguage, { style: 'unit', unit: 'day', unitDisplay: 'long' }).format(planPeriod) : '';
  const density = planSettings?.density;
  const frequency = density === 'light' ? 1 : density === 'standard' ? 2 : density === 'active' ? 3 : undefined;
  return <AnimatePresence initial={false}>
    {preview ? <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target && !busy) onCancel(); }}>
      <motion.section role="dialog" aria-modal="true" aria-labelledby="mobile-action-preview-title" initial={{ opacity: 0, y: 40, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }} transition={spring} className="w-full max-w-xl rounded-[28px] bg-zinc-900 p-5 text-zinc-100 shadow-[0_30px_100px_rgba(0,0,0,0.6)] ring-1 ring-inset ring-white/[0.09]">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[15px] bg-white/[0.08] text-zinc-200"><ShieldCheck className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1"><h2 id="mobile-action-preview-title" className="text-balance text-lg font-semibold tracking-[-0.025em]">{sourceCopy?.[21] ?? diagnostics?.confirm ?? (cardsPreview ? (refresh ? cardsPreview.refreshTitle : cardsPreview.scheduleTitle) : undefined) ?? (service ? (restore ? service.restoreTitle : service.archiveTitle) : undefined) ?? deletionTitle ?? draft?.title ?? plan?.reviewTitle ?? review?.[0] ?? 'Проверьте действие'}</h2><p className="mt-1 text-pretty text-xs leading-5 text-zinc-400">{sourceCopy?.[15] ?? diagnostics?.description ?? (cardsPreview ? (refresh ? cardsPreview.refreshDescription : cardsPreview.scheduleDescription) : undefined) ?? (service ? (restore ? service.restoreDescription : service.archiveDescription) : undefined) ?? deletionDescription ?? draft?.description ?? plan?.previewNote ?? review?.[1] ?? 'ЛокалОС выполнит только перечисленные изменения после вашего подтверждения.'}</p></div>
          <button type="button" aria-label={common?.[2] ?? "Закрыть проверку"} disabled={busy} onClick={onCancel} className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white/[0.05] text-zinc-400 ring-1 ring-inset ring-white/[0.07] transition-transform active:scale-[0.96] disabled:opacity-40"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 space-y-2">
          {sourceCopy && <p className="break-words text-sm font-semibold text-zinc-200">{source?.name || sourceFallback}</p>}
          {!sourceCopy && !diagnostics && !cards && !service && !draft && !deletion && !plan && preview.objects?.length ? <div className="flex min-h-11 items-center gap-2 rounded-[15px] bg-white/[0.04] px-3 ring-1 ring-inset ring-white/[0.06]"><Check className="h-4 w-4 shrink-0 text-emerald-300" /><span className="text-xs text-zinc-400">{review?.[3] ?? 'Объектов'}: <b className="tabular-nums text-zinc-200">{number.format(preview.objects.length)}</b></span></div> : null}
          {!deletion && preview.capability === 'content.item.delete' && preview.objects?.map(item => item.theme ? <p key={item.id} className="break-words text-sm font-semibold text-zinc-200">Удалить пост «{item.theme}»</p> : null)}
          {!deletion && preview.capability === 'content.item.delete' && <p className="text-xs text-zinc-400">Удаление без восстановления. Фотографии останутся в медиатеке.</p>}
          {preview.target_businesses?.map((business) => <div key={business.id} className="flex min-h-11 items-center gap-2 rounded-[15px] bg-white/[0.04] px-3 ring-1 ring-inset ring-white/[0.06]"><MapPin className="h-4 w-4 shrink-0 text-zinc-200" /><span className="min-w-0 flex-1 truncate text-xs font-medium">{business.name || common?.[4] || 'Выбранная точка'}</span></div>)}
          {scheduleLabel && <p className="text-sm text-zinc-300">{scheduleLabel}</p>}
          {(serviceName || draftTheme) && <p className="break-words text-sm font-semibold text-zinc-200">{serviceName || draftTheme}</p>}
          {deletion && deletionPlan && typeof deletionObject?.items_count === 'number' && <p className="text-xs text-zinc-400">{miniAppContentPlanCopy[deletion].count.replace('{count}', number.format(deletionObject.items_count))}</p>}
          {plan && duration && <div className="flex min-h-11 items-center gap-2 px-3 text-xs text-zinc-400"><Check className="h-4 w-4 shrink-0 text-emerald-300" /><span>{plan.create.replace('{period}', duration)}{frequency !== undefined && <> · {plan.weekly.replace('{count}', number.format(frequency))}</>}</span></div>}
          {!diagnostics && !cards && !service && !draft && !deletion && !plan && !review && !sourceCopy && preview.changes?.map((change, index) => <div key={change.object_id || `${change.operation}-${index}`} className="flex min-h-11 items-center gap-2 px-3 text-xs text-zinc-400"><Check className="h-4 w-4 shrink-0 text-emerald-300" /><span className="text-pretty">{change.label || 'Подготовленное изменение'}{change.items_count ? <> · <span className="tabular-nums">{ruCountLabel(change.items_count, 'публикация', 'публикации', 'публикаций')}</span></> : null}{change.interval_hours ? <> · каждые <span className="tabular-nums">{change.interval_hours}</span> ч.</> : null}</span></div>)}
        </div>
        {preview.external_effects && !diagnostics ? <div className="mt-4 flex gap-3 rounded-[16px] bg-amber-400/[0.07] p-3 text-xs leading-5 text-amber-100/80 ring-1 ring-inset ring-amber-400/15"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />{cards && refresh ? cards.intro : externalEffectCopy(preview.capability)}</div> : null}
        <div className="mt-4 flex min-h-11 items-center gap-2 border-t border-white/[0.06] pt-3 text-xs text-zinc-400"><Coins className="h-4 w-4" /><span>{common?.[5] ?? 'Стоимость'}</span><b className="ms-auto tabular-nums text-zinc-200">{common ? number.format(preview.estimated_credits ?? 0) : `${preview.estimated_credits || 0} кредитов`}</b></div>
        {error ? <p role="alert" className="mt-4 rounded-[16px] bg-rose-500/10 p-3 text-sm text-rose-100 ring-1 ring-inset ring-rose-400/20">{error}</p> : null}
        <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-2">
          <button type="button" disabled={busy} onClick={onCancel} className="min-h-12 rounded-[16px] bg-white/[0.05] px-5 text-sm font-semibold text-zinc-400 ring-1 ring-inset ring-white/[0.07] transition-transform active:scale-[0.96] disabled:opacity-40">{common?.[6] ?? 'Отмена'}</button>
          <button type="button" disabled={busy} onClick={onConfirm} className="flex min-h-12 items-center justify-center gap-2 rounded-[16px] bg-primary px-4 text-sm font-semibold text-primary-foreground ring-1 ring-inset ring-zinc-500 shadow-[0_12px_32px_rgba(255,92,51,0.24)] transition-[filter,transform] active:scale-[0.96] disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check className="h-4 w-4" />}{busy ? (sourceCopy?.[22] ?? diagnostics?.checking ?? (cardsLocale ? contentSettingsCopy[cardsLocale].saving : undefined) ?? service?.working ?? (deletion ? calendarDeleteCopy[deletion][5] : draftLocale ? draftGenerationCopy[draftLocale][0] : plan?.working ?? review?.[7] ?? 'Выполняем…')) : (serviceConfirm ?? deletionPlan?.[4] ?? deletionPost?.remove ?? plan?.confirm ?? review?.[8] ?? confirmLabel)}</button>
        </div>
      </motion.section>
    </motion.div> : null}
  </AnimatePresence>;
}
