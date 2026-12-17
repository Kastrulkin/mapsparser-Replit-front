import type { BusinessRecord } from '@/types/business';
import { getCapabilityAccessForBusiness } from '@/lib/subscriptionAccess';
import { ServiceAnalysisNote, ServiceChangeReason, type ServiceAnalysis, type ServiceExplanation } from '@/components/initial-setup/ServiceChangeReason';
import { ServiceProposals, type SaveServiceProposal } from '@/components/initial-setup/ServiceProposals';
import { useInitialBusinessSetup } from '@/components/initial-setup/useInitialBusinessSetup';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useState } from 'react';
import { hasServiceEdit } from './cardServicesLogic';
import { CircleCheck } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { businessResultHref } from '@/components/operator/businessResultHref';
import { PriceListQuality, type PriceQuality } from './PriceListQuality';

export type ListingReport = {
  price_quality?: PriceQuality;
  service_ai?: ServiceAnalysis;
  automatic?: boolean;
  title: string;
  address: string;
  listing_date?: string | null;
  texts: number;
  unanswered: number;
  priority: number;
  services: number;
  changes: number;
  example?: ServiceExplanation & { name: string; before: string; proposed: string; after: string } | null;
};

function ServiceChanges({ business, report, ru, onChanged, canOpenServices }: {
  business: string; report: ListingReport; ru: boolean; onChanged: () => void; canOpenServices: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState(false);
  const setup = useInitialBusinessSetup(business, open);
  const { state, available, loading, error, busy } = setup;
  const edits = state?.services.filter(hasServiceEdit) ?? [];
  const save: SaveServiceProposal = async action => {
    const saved = await setup.send(action);
    if (saved) setChanged(true);
    return saved;
  };

  return <Dialog open={open} onOpenChange={next => {
    if (busy) return;
    if (!next && (changed || (state && edits.length !== report.changes))) onChanged();
    setChanged(false);
    setOpen(next);
  }}>
    <DialogTrigger asChild>
      <Button type="button" size="sm" variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal font-normal">
        {ru ? 'Посмотреть все изменения' : 'View all changes'}
      </Button>
    </DialogTrigger>
    <DialogContent closeLabel={ru ? 'Закрыть' : 'Close'} className="max-h-[90dvh] w-11/12 max-w-4xl overflow-y-auto break-words rounded-2xl p-4 sm:p-6">
      <DialogHeader className="min-w-0 pr-7 text-left">
        <DialogTitle className="font-normal">{ru ? 'Изменения в услугах' : 'Service changes'}</DialogTitle>
        <DialogDescription>{[report.title, report.address].filter(Boolean).join(' · ')}</DialogDescription>
      </DialogHeader>
      {loading || (available === undefined && !error)
        ? <p role="status">{ru ? 'Загружаем правки…' : 'Loading changes…'}</p>
        : !available || !state || state.seo_dirty
          ? <div className="space-y-3 text-sm">
            <p role="alert">{ru ? 'Не удалось загрузить правки. Попробуйте ещё раз.' : 'Current edits are unavailable. Try again.'}</p>
            <Button type="button" variant="outline" onClick={() => void setup.refresh()}>{ru ? 'Повторить' : 'Retry'}</Button>
            {canOpenServices && <Link className="block underline" to={businessResultHref('/dashboard/card?tab=services', business)}>
              {ru ? 'Открыть услуги' : 'Open services'}
            </Link>}
          </div>
          : edits.length ? <>
            <p className="text-sm text-muted-foreground">{ru ? 'Сравните варианты. На карте ничего не меняли.' : 'Compare drafts. The listing is unchanged.'}</p>
            <ServiceProposals items={edits.map(item => ({ ...item, has_original: item.has_original ?? Boolean(item.original) }))}
              send={state.can_edit ? save : undefined} disabled={busy} error={error} />
          </> : <p role="status">{ru ? 'Новых правок нет.' : 'No pending changes.'}</p>}
    </DialogContent>
  </Dialog>;
}

export function FirstListingReport({ report, confirmedAt, business, ru, servicePreview, onServicesChanged, quietQuality, inlineReplies }: {
  report: ListingReport; servicePreview?: boolean; confirmedAt?: string; business: string; ru: boolean;
  onServicesChanged?: () => void; quietQuality?: boolean; inlineReplies?: number;
}) {
  const { title, address, texts, unanswered, priority, services, changes, example } = report;
  const context = useOutletContext<{ currentBusiness?: BusinessRecord; user?: { is_superadmin?: boolean } }>();
  const canOpen = (section: 'maps.services' | 'maps.reviews') => !context?.currentBusiness || context.user?.is_superadmin
    || getCapabilityAccessForBusiness(context.currentBusiness, section).allowed;
  const showChanges = confirmedAt && !servicePreview && services > 0 && changes > 0 && onServicesChanged;
  const timestamp = confirmedAt && new Date(confirmedAt).toLocaleString(ru ? 'ru-RU' : 'en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });

  return <section className="min-w-0 space-y-2 break-words text-sm leading-6">
    {confirmedAt && <div role="status" className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
      <CircleCheck aria-hidden="true" className="size-4 text-foreground" />
      {report.automatic
        ? (ru ? 'Разбор готов' : 'Report ready')
        : (ru ? 'Разбор подтверждён' : 'Review confirmed')}
      <time dateTime={confirmedAt}>{timestamp}</time>
    </div>}
    <h3 className="text-base font-normal text-foreground">
      {confirmedAt
        ? (ru ? `Разобрали карточку «${title}» на Яндекс Картах` : `Reviewed ${title} on Yandex Maps`)
        : (ru ? `Проверьте разбор карточки «${title}»` : `Check the report for ${title}`)}
    </h3>
    <p className="text-muted-foreground">{address}</p>
    {report.listing_date && <p className="text-xs text-muted-foreground">
      {ru ? 'Карточка от ' : 'Listing dated '}{new Date(report.listing_date).toLocaleDateString(ru ? 'ru-RU' : 'en-GB')}
    </p>}
    {texts > 0 && <p>{ru
      ? !unanswered ? `Проверили ${counted(texts, 'отзыв', 'отзыва', 'отзывов')}. Все с ответами.` : `Из ${counted(texts, 'отзыва', 'отзывов', 'отзывов')} без ответа — ${unanswered}.`
      : `Reviews checked · ${texts}. Unanswered · ${unanswered}.`}{' '}
      {inlineReplies ? (ru ? 'Подготовили ' + counted(inlineReplies, 'ответ', 'ответа', 'ответов') + '.' : 'Draft replies · ' + inlineReplies)
        : priority > 0
        ? (ru ? `Рекомендуем начать с оценок от 1 до 3 звёзд. Таких отзывов — ${priority}.`
          : `Start with the ${priority} reviews rated 1 to 3 stars.`)
        : unanswered > 0 && (ru ? 'Предлагаем начать с самых свежих.' : 'We suggest starting with the latest reviews.')}
    </p>}
    {services > 0 && <p>{ru ? `Проверили ${counted(services, 'услугу', 'услуги', 'услуг')}. ${changes ? `Подготовили ${counted(changes, 'правку', 'правки', 'правок')}.` : 'Новых правок нет.'}`
      : `Services checked · ${services}. Suggested edits · ${changes}.`}</p>}
    {confirmedAt && onServicesChanged && report.price_quality && <PriceListQuality
      quiet={quietQuality}
      business={business} quality={report.price_quality} ru={ru} onChanged={onServicesChanged} />}
    {showChanges && <ServiceChanges business={business} canOpenServices={canOpen('maps.services')} report={report} ru={ru} onChanged={onServicesChanged} />}
    {services > 0 && <ServiceAnalysisNote analysis={report.service_ai} ru={ru} />}
    {!servicePreview && example && <details open={confirmedAt ? undefined : true}>
      <summary className="min-h-11 cursor-pointer py-2 text-foreground underline decoration-border underline-offset-4">
        {ru ? `Пример правки · ${example.name}` : `Example edit · ${example.name}`}
      </summary>
      <dl className="space-y-2 border-l-2 border-border pl-3">
        <dt className="text-muted-foreground">{ru ? 'В карточке' : 'In the listing'}</dt>
        <dd>{example.name} · {example.before || (ru ? 'Без описания' : 'No description')}</dd>
        <dt className="text-muted-foreground">{ru ? 'Предлагаем' : 'Suggested'}</dt>
        <dd>{example.proposed}{example.after && ` · ${example.after}`}</dd>
      </dl>
      <div className="mt-3"><ServiceChangeReason item={example} ru={ru} /></div>
      <p className="mt-2 text-muted-foreground">{ru ? 'Это черновик. На карте ничего не меняли.' : 'Draft only. The listing is unchanged.'}</p>
    </details>}
    {!servicePreview && !showChanges && canOpen('maps.services') && confirmedAt && !unanswered && services > 0 && <Link
      className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground"
      to={businessResultHref('/dashboard/card?tab=services', business)}>
      {ru ? 'Посмотреть услуги' : 'View services'}
    </Link>}
    {!inlineReplies && canOpen('maps.reviews') && confirmedAt && unanswered > 0 && <Link
      className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground"
      to={businessResultHref('/dashboard/card?tab=reviews&review_filter=needs_reply', business)}>
      {ru ? 'Открыть отзывы без ответа' : 'View unanswered reviews'}
    </Link>}
  </section>;
}
