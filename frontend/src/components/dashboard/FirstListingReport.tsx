import { ServiceAnalysisNote, ServiceChangeReason, type ServiceAnalysis, type ServiceExplanation } from '@/components/initial-setup/ServiceChangeReason';
import { CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { businessResultHref } from '@/components/operator/businessResultHref';

export type ListingReport = {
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

export function FirstListingReport({ report, confirmedAt, business, ru, servicePreview }: {
  report: ListingReport; servicePreview?: boolean; confirmedAt?: string; business: string; ru: boolean;
}) {
  const { title, address, texts, unanswered, priority, services, changes, example } = report;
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
      {priority > 0
        ? (ru ? `Рекомендуем начать с оценок от 1 до 3 звёзд. Таких отзывов — ${priority}.`
          : `Start with the ${priority} reviews rated 1 to 3 stars.`)
        : unanswered > 0 && (ru ? 'Предлагаем начать с самых свежих.' : 'We suggest starting with the latest reviews.')}
    </p>}
    {services > 0 && <p>{ru ? `Проверили ${counted(services, 'услугу', 'услуги', 'услуг')}. ${changes ? `Подготовили ${counted(changes, 'правку', 'правки', 'правок')}.` : 'Новых правок нет.'}`
      : `Services checked · ${services}. Suggested edits · ${changes}.`}</p>}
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
    {!servicePreview && confirmedAt && !unanswered && services > 0 && <Link
      className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground"
      to={businessResultHref('/dashboard/card?tab=services', business)}>
      {ru ? 'Посмотреть услуги' : 'View services'}
    </Link>}
    {confirmedAt && unanswered > 0 && <Link
      className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground"
      to={businessResultHref('/dashboard/card?tab=reviews&review_filter=needs_reply', business)}>
      {ru ? 'Открыть отзывы без ответа' : 'View unanswered reviews'}
    </Link>}
  </section>;
}
