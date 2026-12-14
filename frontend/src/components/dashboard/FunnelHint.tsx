import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Ellipsis } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { featureFlags } from '@/config/featureFlags';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { HttpError, newAuth } from '@/lib/auth_new';

type Surface = 'today' | 'progress' | 'reviews' | 'content' | 'partnerships' | 'influencers' | 'finance' | 'average_ticket' | 'automation' | 'growth';
type Kind = 'setup_sources' | 'review_first_results' | 'review_replies' | 'prepare_publication' | 'partner_offers' |
  'prepare_content_plan' | 'connect_publication_channels' | 'video_ideas' | 'creator_offers' | 'finance_summary' | 'service_packages' | 'review_monitoring' | 'plan_consultation';
type Offer = { kind: Kind; count: number; version: string; platform?: string; preview?: string };
type Status = 'ready' | 'in_progress' | 'blocked' | 'waiting' | 'completed' | 'cancelled';
type Order = { id: string; status: Status; revision: number; offer: Offer };
type Payload = { enabled?: boolean; offer: Offer | null; orders: Order[]; can_manage: boolean };
export type FunnelHintScope = {
  currentBusinessId?: string | null;
  controlScope?: { kind?: string; id?: string } | null;
  user?: { demo_mode?: boolean } | null;
  demoMode?: boolean;
};

const names: Record<Kind, [string, string, string, string]> = {
  setup_sources: [
    'Проверим источники карточки', 'Проверим сохранённую карточку и сообщим, какие данные удалось собрать и что потребуется от вас.',
    'Check the listing sources', 'We’ll check the saved listing and report what we can collect and what we need from you.',
  ],
  review_first_results: [
    'Разберём результаты проверки карточки', 'Проверим первые данные, выберем приоритетные правки и покажем, с чего начать.',
    'Review the first listing results', 'We’ll check the first results, identify the changes worth making and show where to start.',
  ],
  review_replies: [
    'Подготовим ответы на отзывы', 'Составим ответы на выбранные отзывы и покажем их вам перед публикацией.',
    'Draft replies to reviews', 'We’ll draft replies to the selected reviews and show them to you before publishing.',
  ],
  prepare_publication: [
    'Подготовим новость к публикации', 'Проверим текст и материалы для выбранной площадки и вернём новость на согласование.',
    'Prepare the post for publication', 'We’ll check the copy and media for this channel and return the post for your approval.',
  ],
  prepare_content_plan: [
    'Составить план на две недели?', 'Возьмём за основу согласованную новость. Предложим темы и даты, вы выберете подходящие.',
    'Plan the next two weeks?', 'We’ll use your approved post to suggest topics and dates for you to review.',
  ],
  connect_publication_channels: [
    'Подключить площадку из плана?', 'В плане есть согласованный пост. Поможем подключить площадку и проверить доступ. Расписание и публикации согласуем отдельно.',
    'Connect a channel from your plan?', 'Your plan has an approved post. We’ll help connect the channel. You approve scheduling and publishing separately.',
  ],
  video_ideas: [
    'Сделать из постов короткое видео?', 'У вас вышли три текстовых поста. Подберём один сюжет и покажем сценарий. Создание ролика и расходы согласуем отдельно.',
    'Turn your posts into a short video?', 'We’ll suggest a script based on three published text posts. Production and costs need separate approval.',
  ],
  partner_offers: [
    'Подготовим предложения партнёрам', 'Составим предложения для выбранных компаний. Вы сможете согласовать их перед отправкой.',
    'Draft partnership offers', 'We’ll prepare offers for the selected companies for you to review before sending.',
  ],
  creator_offers: [
    'Подготовим предложения авторам', 'Подготовим обращения к авторам из вашего списка и покажем их перед отправкой.',
    'Draft creator offers', 'We’ll prepare messages for the creators on your shortlist for you to review before sending.',
  ],
  finance_summary: [
    'Соберём финансовую сводку', 'Сведём уже внесённые данные за последние 30 дней и отметим, где нужно уточнение.',
    'Prepare a financial summary', 'We’ll summarize the last 30 days of available data and flag anything that needs clarification.',
  ],
  service_packages: [
    'Предложим сочетания услуг', 'Подберём сочетания из действующих услуг с ценами и покажем варианты, которые можно проверить.',
    'Suggest service combinations', 'We’ll use your active services and prices to draft combinations you can review.',
  ],
  review_monitoring: [
    'Поможем настроить проверку отзывов', 'Предложим расписание проверки и согласуем, когда сообщать о новых отзывах.',
    'Set up regular review checks', 'We’ll propose a schedule and agree when to notify you about new reviews.',
  ],
  plan_consultation: [
    'Сравнить стоимость регулярной работы?', 'Сверим выполненные поручения с текущим тарифом. Покажем, есть ли смысл менять условия. Тариф останется прежним до вашего решения.',
    'Find a plan for ongoing support', 'We’ll review your past requests and suggest a plan. You can decide whether to switch.',
  ],
};

const platform: Record<string, [string, string]> = {
  yandex_maps: ['Яндекс Карты', 'Yandex Maps'], two_gis: ['2ГИС', '2GIS'],
  google_business: ['Google Карты', 'Google Maps'], telegram: ['Telegram', 'Telegram'], vk: ['ВКонтакте', 'VK'],
};

const statuses: Record<Status, [string, string]> = {
  ready: ['Поручение принято', 'Request accepted'],
  in_progress: ['В работе у LocalOS', 'In progress at LocalOS'],
  waiting: ['Ожидаем результат', 'Waiting for a result'],
  blocked: ['Нужно уточнение', 'Needs clarification'],
  completed: ['Готово', 'Completed'],
  cancelled: ['Отменено', 'Cancelled'],
};
const transitions: Partial<Record<Status, Status[]>> = {
  ready: ['in_progress', 'cancelled'],
  in_progress: ['waiting', 'blocked', 'completed', 'cancelled'],
  waiting: ['in_progress', 'completed', 'cancelled'],
  blocked: ['in_progress', 'cancelled'],
};

const evidenceLabels: Partial<Record<Kind, [string, string]>> = {
    review_replies: ['Отзывов к разбору', 'Reviews to answer'],
    partner_offers: ['Партнёров в подборке', 'Partners selected'],
    creator_offers: ['Авторов в подборке', 'Creators selected'],
    finance_summary: ['Дней с данными', 'Days with data'],
    service_packages: ['Услуг с ценами', 'Services with prices'],
    review_monitoring: ['Недель с новыми отзывами', 'Weeks with new reviews'],
    plan_consultation: ['Выполненных поручений', 'Completed requests'],
};
const evidenceLabel = (offer: Offer, ru: boolean) => {
  const label = evidenceLabels[offer.kind];
  return label ? `${label[ru ? 0 : 1]} · ${offer.count}` : '';
};

export function FunnelHint({ surface, suppressOffer = false, refreshKey, fallback, scope: panelScope }: {
  scope?: FunnelHintScope;
  surface: Surface; suppressOffer?: boolean; refreshKey?: string; fallback?: ReactNode;
}) {
  const routeScope = useOutletContext<FunnelHintScope>();
  const scope = panelScope ?? routeScope;
  const { language } = useLanguage();
  const business = scope?.currentBusinessId;
  if (!featureFlags.funnelHints || !business || scope.demoMode || scope.user?.demo_mode
      || scope.controlScope?.kind && (scope.controlScope.kind !== 'business' || scope.controlScope.id !== business)) return <>{fallback}</>;
  return <ScopedFunnelHint key={`${business}:${surface}:${refreshKey || ''}`} business={business} surface={surface}
    inChat={Boolean(panelScope)} ru={language === 'ru'} suppressOffer={suppressOffer} fallback={fallback} />;
}

function ScopedFunnelHint({ business, surface, ru, suppressOffer, fallback, inChat }: {
  inChat: boolean; business: string; surface: Surface; ru: boolean; suppressOffer: boolean; fallback?: ReactNode;
}) {
  const [data, setData] = useState<Payload | null>();
  const [review, setReview] = useState<Offer | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [dismissal, setDismissal] = useState<{ offer: Offer; action: 'later' | 'hide' } | null>(null);
  const lifetime = useRef<AbortController | null>(null);
  const queue = useRef<HTMLDivElement | null>(null);
  const undo = useRef<HTMLButtonElement | null>(null);
  const reviewButton = useRef<HTMLButtonElement | null>(null);
  const url = '/operator/funnel-hints?' + new URLSearchParams({ business_id: business, surface });
  const language = ru ? 0 : 2;
  const labelIndex = ru ? 0 : 1;
  const offer = suppressOffer ? null : data?.offer;

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    void newAuth.makeRequest(url, { signal: controller.signal })
      .then((next: Payload) => { if (!controller.signal.aborted) setData(next); })
      .catch(() => { if (!controller.signal.aborted) setData(null); });
    return () => controller.abort();
  }, [url]);

  async function change(command: Record<string, unknown>) {
    const controller = lifetime.current;
    if (!controller || controller.signal.aborted || busy) return false;
    setBusy(true);
    setMessage('');
    try {
      const next: Payload = await newAuth.makeRequest(url, {
        method: 'POST', body: JSON.stringify(command), signal: controller.signal,
      });
      if (controller.signal.aborted) return false;
      setData(next);
      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        setMessage(ru && error instanceof Error ? error.message : 'We couldn’t save this. Try again.');
        if (error instanceof HttpError && [401, 403, 404].includes(error.status ?? 0)) {
          setReview(null);
          setDismissal(null);
          setData(null);
        } else if (error instanceof HttpError && error.status === 409) {
          setReview(null);
          try {
            const next: Payload = await newAuth.makeRequest(url, { signal: controller.signal });
            if (!controller.signal.aborted) setData(next);
          } catch {
            // Keep the last visible state and the conflict message if refreshing fails.
          }
        }
      }
      return false;
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  async function dismiss(current: Offer, action: 'later' | 'hide') {
    if (await change({ action, kind: current.kind, version: current.version })) {
      setDismissal({ offer: current, action });
      requestAnimationFrame(() => undo.current?.focus());
    }
  }

  if (data === undefined) return null;
  if (!data) return <>{fallback}{message && <p role="alert" className="text-sm text-destructive">{message}</p>}</>;
  if (!offer && !data.orders.length && !message && !dismissal) {
    if (surface === 'today' && data.enabled === false && fallback) {
      return <p className="rounded-xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
        {ru ? 'Сегодня ничего не ждёт вашего решения.' : 'Nothing needs your decision today.'}
      </p>;
    }
    return <>{fallback}</>;
  }

  return <div className="space-y-3" aria-label={ru ? 'Следующий шаг' : 'Next step'}>
    {offer && <section className="space-y-2 rounded-2xl border border-border border-l-2 border-l-amber-600/70 bg-card px-5 py-4">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <h3 className="min-w-0 break-words text-base font-normal text-foreground">{names[offer.kind][language]}</h3>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" disabled={busy}
            className="size-11 shrink-0" aria-label={ru ? 'Настройки подсказки' : 'Suggestion options'}>
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void dismiss(offer, 'hide')}>{ru ? 'Скрыть это предложение' : 'Hide this suggestion'}</DropdownMenuItem>
            <DropdownMenuItem asChild><Link to="/dashboard/profile?section=account#map-hints">{ru ? 'Все настройки подсказок' : 'Suggestion settings'}</Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {offer.platform && platform[offer.platform] && <p className="text-sm">{platform[offer.platform][labelIndex]}</p>}
      {offer.preview && <p className="break-words border-l-2 border-border pl-3 text-sm leading-6">
        {offer.preview.length > 200 ? offer.preview.slice(0, 200).trimEnd() + '…' : offer.preview}
      </p>}
      <p className={inChat && offer.kind === 'review_first_results'
        ? 'hidden text-sm leading-6 text-muted-foreground sm:block'
        : 'text-sm leading-6 text-muted-foreground'}>{names[offer.kind][language + 1]}</p>
      <div className="flex flex-wrap gap-2">
        <Dialog open={Boolean(review)} onOpenChange={open => { if (open) setReview(offer); else if (!busy) setReview(null); }}>
          <DialogTrigger asChild><Button ref={reviewButton} type="button" className="min-h-11 font-normal" disabled={busy}>
            {ru ? 'Посмотреть и поручить' : 'Review and request'}
          </Button></DialogTrigger>
          {review && <DialogContent className="max-h-[90dvh] w-11/12 max-w-lg overflow-y-auto rounded-2xl" closeLabel={ru ? 'Закрыть' : 'Close'}
            onCloseAutoFocus={event => {
              if (queue.current && !offer) { event.preventDefault(); queue.current.focus(); }
            }}>
            <DialogHeader className="pr-6 text-left">
              <DialogTitle className="font-normal">{names[review.kind][language]}</DialogTitle>
              <DialogDescription>{names[review.kind][language + 1]}</DialogDescription>
            </DialogHeader>
            {review.platform && platform[review.platform] && <p className="text-sm text-muted-foreground">{platform[review.platform][labelIndex]}</p>}
            {review.preview && <p className="whitespace-pre-wrap break-words rounded-xl border border-border p-3 text-sm">{review.preview}</p>}
            {evidenceLabel(review, ru) && <p className="text-sm text-muted-foreground">{evidenceLabel(review, ru)}</p>}
            {review.kind === 'plan_consultation'
              ? <p className="text-sm text-muted-foreground">{ru ? 'Можно сравнить цены и условия прямо сейчас или попросить нас подобрать тариф.' : 'Compare prices and terms now, or ask us to suggest a plan.'}</p>
              : <p className="text-sm text-muted-foreground">{ru ? 'Статус поручения появится здесь и на «Сегодня».' : 'Follow the request here and on Today.'}</p>}
            {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
            <div className="flex flex-wrap gap-2">
              {review.kind === 'plan_consultation' && <Button asChild className="min-h-11 font-normal">
                <Link to="/dashboard/profile?section=subscription#subscription" onClick={() => setReview(null)}>{ru ? 'Сравнить тарифы' : 'Compare plans'}</Link>
              </Button>}
              <Button type="button" variant={review.kind === 'plan_consultation' ? 'outline' : 'default'} className="min-h-11 font-normal" disabled={busy} onClick={async () => {
                if (await change({ action: 'accept', kind: review.kind, version: review.version })) {
                  setReview(null);
                  requestAnimationFrame(() => queue.current?.focus());
                }
              }}>{review.kind === 'plan_consultation' ? (ru ? 'Попросить подобрать тариф' : 'Ask for a recommendation') : (ru ? 'Поручить LocalOS' : 'Ask LocalOS')}</Button>
              <Button type="button" variant="ghost" className="min-h-11 font-normal" disabled={busy} onClick={() => setReview(null)}>
                {ru ? 'Отмена' : 'Cancel'}
              </Button>
            </div>
          </DialogContent>}
        </Dialog>
        <Button type="button" variant="ghost" className="min-h-11 font-normal" disabled={busy}
          onClick={() => void dismiss(offer, 'later')}>
          {ru ? 'Позже' : 'Later'}
        </Button>
      </div>
    </section>}
    {dismissal && <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
      <p role="status">{dismissal.action === 'hide' ? (ru ? 'Предложение скрыто.' : 'Suggestion hidden.') : (ru ? 'Напомним через неделю.' : 'We’ll show this again in a week.')}</p>
      <Button ref={undo} type="button" variant="ghost" className="min-h-11 font-normal" disabled={busy} onClick={async () => {
        const { kind, version } = dismissal.offer;
        if (await change({ action: 'restore', kind, version })) {
          setDismissal(null);
          requestAnimationFrame(() => reviewButton.current?.focus());
        }
      }}>{ru ? 'Вернуть подсказку' : 'Restore suggestion'}</Button>
    </div>}
    {data.orders.length > 0 && <div ref={queue} tabIndex={-1} className="divide-y divide-border rounded-2xl border border-border bg-card px-5"
      aria-label={ru ? 'Поручения LocalOS' : 'LocalOS requests'}>
      {data.orders.map(order => <div key={order.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
        <div className="min-w-0">
          <p>{names[order.offer.kind][language]}</p>
          <p className="text-muted-foreground">{statuses[order.status][labelIndex]}</p>
          <details className="mt-1">
            <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">{ru ? 'Что поручили' : 'Request details'}</summary>
            <p className="mb-2 text-muted-foreground">{names[order.offer.kind][language + 1]}</p>
            {order.offer.preview && <p className="mb-2 whitespace-pre-wrap break-words">{order.offer.preview}</p>}
            {evidenceLabel(order.offer, ru) && <p className="mb-2 text-muted-foreground">{evidenceLabel(order.offer, ru)}</p>}
          </details>
        </div>
        {data.can_manage && transitions[order.status] && <select className="min-h-11 rounded-md border border-border bg-background px-2 text-sm"
          aria-label={ru ? 'Статус поручения' : 'Request status'} value={order.status} disabled={busy} onChange={event => {
            void change({ action: 'set_status', kind: order.offer.kind, id: order.id, revision: order.revision, status: event.target.value });
          }}>
          <option value={order.status}>{statuses[order.status][labelIndex]}</option>
          {transitions[order.status]?.map(status => <option key={status} value={status}>{statuses[status][labelIndex]}</option>)}
        </select>}
      </div>)}
    </div>}
    {message && !review && <p role="alert" className="text-sm text-destructive">{message}</p>}
  </div>;
}
