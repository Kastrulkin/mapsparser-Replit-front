import { ArrowRight, ChevronDown, Clock3, Copy, Ellipsis, MapPin } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { ListingReport } from './FirstListingReport';
import { PriceListQuality, type PriceQuality } from './PriceListQuality';
import { nextPriceItem } from './listingNextStep';
import { PriceTag, WorkCheck, WorkLabel, WorkMark, workBody, workCard, workTitle } from './TodayWork';

export function TodayReportReceipt({ report, ru, children }: { report: ListingReport; ru: boolean; children: ReactNode }) {
  const { services, changes, title, address } = report;
  return <>
    <p className="flex items-start gap-2 text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">
      <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />{[title, address].filter(Boolean).join(' · ')}
    </p>
    <details className="group/receipt rounded-2xl border border-border bg-card">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-4 focus-visible:ring-2 focus-visible:ring-ring sm:gap-4 sm:px-5 [&::-webkit-details-marker]:hidden">
        <WorkCheck />
        <span className="min-w-0 flex-1 space-y-1 [overflow-wrap:anywhere]">
          <span className="block text-base leading-snug tracking-tight text-foreground sm:text-lg">
            {services ? ru ? 'Проверили ' + counted(services, 'услугу', 'услуги', 'услуг') : 'Services checked · ' + services
              : ru ? 'Проверили карточку' : 'Listing reviewed'}
          </span>
          <span className="block text-sm text-muted-foreground">
            {changes ? ru ? 'Подготовили ' + counted(changes, 'правку', 'правки', 'правок') + ' для Яндекс Карт'
              : 'Suggested edits for Yandex Maps · ' + changes : ru ? 'Яндекс Карты' : 'Yandex Maps'}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
          <span className="sr-only sm:not-sr-only">{ru ? 'Подробнее' : 'Details'}</span>
          <ChevronDown aria-hidden className="size-4 group-open/receipt:rotate-180" />
        </span>
      </summary>
      <div className="border-t border-border p-4 sm:p-5">{children}</div>
    </details>
  </>;
}

export function TodayPriceReview({ quality, ru, business, onChanged }: {
  quality: PriceQuality; ru: boolean; business: string; onChanged: () => void;
}) {
  const [view, setView] = useState<'intro' | 'review' | 'later'>('intro');
  const focus = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) focus.current?.focus();
  }, [view]);
  function show(next: typeof view) {
    moved.current = true;
    setView(next);
  }
  const issue = nextPriceItem(quality);
  const questions = <PriceListQuality business={business} quality={quality} ru={ru} onChanged={onChanged} />;
  if (!issue) return <section className={workCard}>
    <WorkLabel>{ru ? 'Отложенные вопросы о прайсе' : 'Deferred price questions'}</WorkLabel>
    {questions}
  </section>;
  const duration = 'minutes' in issue;
  const prices = quality.decisions?.filter(item => item.kind === 'price' && item.choice === null).length || 0;
  const priceText = prices === 1 ? 'одна цена' : prices === 2 ? 'две цены' : prices === 3 ? 'три цены'
    : counted(prices, 'цена', 'цены', 'цен');
  const title = duration ? (ru ? 'Уточните длительность услуги' : 'Check the service duration')
    : prices ? (ru ? 'В прайсе ' + priceText + ' по 1 ₽' : 'Prices listed at ₽1 · ' + prices)
    : (ru ? 'У нескольких услуг совпадают описания' : 'Some services have matching descriptions');
  const intro = duration ? (ru ? issue.name + ' — в карточке указаны два варианта времени.' : 'Two durations are listed for ' + issue.name + '.')
    : prices ? (ru ? 'Покажем, у каких услуг стоит 1 ₽. Вы сможете оставить цену или указать другую.'
      : 'Check which services cost ₽1. Keep the price or enter a new one.')
    : (ru ? 'Сравните названия. Для разных поисковых запросов можно сохранить обе услуги.' : 'Compare names and keep separate listings for distinct searches.');
  const label = ru ? 'Проверка прайса' : 'Price list review';
  return <div ref={focus} tabIndex={-1} className="scroll-mt-24 rounded-2xl focus-visible:ring-2 focus-visible:ring-ring">
    {view === 'later' ? <Button variant="ghost" className="h-auto min-h-12 w-full justify-start gap-3 whitespace-normal border-t px-2 text-left font-normal"
      onClick={() => show('review')}><Clock3 aria-hidden />{ru ? 'Продолжить проверку прайса' : 'Continue price review'}</Button>
    : <section className={workCard}>
      <div className="flex items-center justify-between gap-2">
        <WorkLabel>{label}</WorkLabel>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="-my-2 -mr-2 size-11 shrink-0 text-muted-foreground" aria-label={ru ? 'Настройки подсказки' : 'Suggestion options'}>
              <Ellipsis aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild><Link className="min-h-11" to="/dashboard/profile?section=account#map-hints">
              {ru ? 'Все настройки подсказок' : 'Suggestion settings'}
            </Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {view === 'review' ? questions : <>
        <WorkMark icon={duration ? Clock3 : prices ? PriceTag : Copy} />
        <div className={workBody}>
          <h2 className={workTitle}>{title}</h2>
          <p className="max-w-md text-pretty leading-relaxed">{intro}</p>
          <div className="flex flex-wrap items-center gap-x-2 pt-1">
            <Button className="h-auto min-h-11 gap-3 whitespace-normal rounded-lg px-5 font-normal" onClick={() => show('review')}>
              {duration ? (ru ? 'Уточнить время' : 'Check duration') : prices ? (ru ? 'Проверить цены' : 'Review prices')
                : (ru ? 'Сравнить услуги' : 'Compare services')}<ArrowRight aria-hidden className="text-warning" />
            </Button>
            <Button variant="ghost" className="min-h-11 font-normal" onClick={() => show('later')}>{ru ? 'Позже' : 'Later'}</Button>
          </div>
          <p className="text-sm text-muted-foreground">{ru ? 'Сохраним в черновике. На картах ничего не изменится.' : 'Saved to your draft only. Your listings will stay unchanged.'}</p>
        </div>
      </>}
    </section>}
  </div>;
}
