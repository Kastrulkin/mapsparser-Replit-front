import { counted } from '@/components/initial-setup/SetupRunProgress';
import { MapAccessChoice, AccessNext, type AccessChoice } from '@/components/dashboard/MapAccessChoice';
import { PricePreview, PriceSummary, type ServiceLine, type ServicePriceSummary } from '@/components/dashboard/ServicePricePlan';
import { ServiceChangeReason } from '@/components/initial-setup/ServiceChangeReason';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PriceTag, WorkCheck, WorkLabel, WorkMark, workBody, workCard, workTitle } from '@/components/dashboard/TodayWork';
import { ArrowRight, Ellipsis, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { HttpError, newAuth } from '@/lib/auth_new';

type CreateKind = 'create_2gis' | 'create_yandex' | 'create_google';
type AccessKind = 'access_yandex' | 'access_2gis' | 'access_google';
type Kind = CreateKind | AccessKind | 'update_yandex_services';
type Status = 'ready' | 'in_progress' | 'blocked' | 'waiting' | 'completed' | 'cancelled';
type Branch = { business_id: string; business_name: string; address: string; version: string };
type CreateOffer = Branch & { kind: CreateKind; fields: Record<string, string> };
type AccessOffer = Branch & { kind: AccessKind; listing_url: string };
type Offer = CreateOffer | AccessOffer | (Branch & {
  kind: 'update_yandex_services'; registration_id?: string; listing_url: string; pending_access?: string; access_verified_at?: string;
  changes: ServiceLine[]; price_plan?: ServicePriceSummary;
});
type Order = { id: string; confirmation?: AccessChoice; revision: number; status: Status; verified_at?: string; result_url?: string; next_step?: string; offer: Offer };
export type MapWorkOverview = { offers: Offer[]; orders: Order[]; can_manage: boolean };

const serviceCount = new Intl.PluralRules('ru');
const countEndings: Record<string, string> = { one: 'услуги', few: 'услуг', many: 'услуг', other: 'услуги' };

const COPY = {
  ru: {
    offerLabel: 'Можем сделать за вас', add: 'Добавить ваш филиал в 2ГИС?', prepared: 'Карточки филиала в 2ГИС пока нет. Мы уже заполнили заявку. Если 2ГИС позвонит, подтвердите данные филиала.',
    what: 'Что отправим', self: 'Добавлю сам', yes: 'Да, добавьте', later: 'Позже', hide: 'Скрыть это предложение',
    options: 'Настройки подсказки', review: 'Посмотреть изменения',
    serviceTitle: (count: number) => `Подготовили новые описания для ${count} ${countEndings[serviceCount.select(count)]}`, services: 'Обновление услуг на Яндекс Картах',
    hire: 'Поручить обновление', old: 'Сейчас в LocalOS', next: 'После обновления', twoGis: 'Добавление филиала в 2ГИС',
    draft: 'Проверьте данные, которые мы передадим площадке.', compare: 'Проверьте описания, которые команда LocalOS перенесёт в карточку.',
    selfHelp: 'Используйте данные ниже, чтобы подать заявку. Когда карточка появится, откройте «Управление доступом» в 2ГИС, чтобы пригласить LocalOS.',
    selfOther: 'Используйте данные ниже, чтобы подать заявку на площадке.',
    profile: 'Исправить данные профиля', guide: 'Инструкция 2ГИС', fail: 'Не удалось сохранить. Обновите «Сегодня» или попробуйте ещё раз.',
    result: 'Открыть на карте', work: 'Поручения по картам', access: 'Подробнее о доступе', claim: 'Управление карточкой в 2ГИС', manage: 'Обновить статус',
    verification: 'Проверил, что результат виден на карте', link: 'Ссылка на карточку', save: 'Сохранить статус', cancel: 'Отменено', step: 'Что нужно сделать владельцу',
    status: { ready: 'Поручение принято', in_progress: 'В работе у LocalOS', blocked: 'Нужно ваше участие', waiting: 'На проверке площадки', completed: 'Результат проверен', cancelled: 'Поручение отменено' },
    fields: { name: 'Название', city: 'Город', address: 'Адрес', business_type: 'Категория', phone: 'Телефон', website: 'Сайт', working_hours: 'Часы работы' },
    twoGisConfirmation: 'Мы отправим заявку и при необходимости запросим доступ к карточке. Если 2ГИС свяжется с вами, подтвердите данные филиала или запрос на доступ.',
    yandexConfirmation: 'При необходимости запросим доступ. Держите телефон компании под рукой. Если Яндекс пришлёт код, подтвердите запрос в срок из СМС. Не отправляйте код в Чат. После получения доступа обновим услуги.',
    yandexAccessReady: 'По последней сверке у нас есть доступ к карточке в Яндекс Бизнесе. После вашего согласия обновим услуги.',
    updatedServices: 'Посмотреть, что обновили', cancelDialog: 'Отмена', close: 'Закрыть', saved: 'Поручение сохранено.',
    groupTitle: 'Подготовили заявки для недостающих карт', groupReview: 'Посмотреть заявки', groupApprove: 'Поручить подачу',
    groupHint: 'Выберите площадки. Мы отправим заявки по данным филиала и сообщим, если понадобится ваше подтверждение.',
    selfGuide: 'Инструкция',
    settings: 'Подсказки', enabled: 'Показывать подсказки LocalOS', maps: 'Показывать подсказки в Картах',
    preferences: 'Личные настройки действуют на всех устройствах. Статусы поручений остаются доступны.',
  },
  en: {
    offerLabel: 'We can do this for you', add: 'Add your location to 2GIS?', prepared: 'This location has no 2GIS listing yet. The application is ready. If 2GIS calls, please confirm your location details.',
    what: 'What we’ll send', self: 'I’ll add it myself', yes: 'Yes, add it', later: 'Later', hide: 'Hide this suggestion',
    options: 'Suggestion options', review: 'Review changes',
    serviceTitle: (count: number) => `Prepared new descriptions for ${count} ${count === 1 ? 'service' : 'services'}`, services: 'Update services on Yandex Maps',
    hire: 'Ask LocalOS to update', old: 'Current in LocalOS', next: 'After update', twoGis: 'Add a location to 2GIS',
    draft: 'Review the details we’ll send to the platform.', compare: 'Review the descriptions LocalOS will transfer to the listing.',
    selfHelp: 'Use the details below to apply. Once the listing is live, use access management in 2GIS to invite LocalOS.',
    selfOther: 'Use the details below to submit your application on the platform.',
    profile: 'Edit business details', guide: '2GIS instructions', fail: 'Could not save. Refresh Today or try again.',
    result: 'Open on the map', work: 'Map requests', access: 'About listing access', claim: 'Managing your listing in 2GIS', manage: 'Update status',
    verification: 'I verified the result is visible on the map', link: 'Public listing URL', save: 'Save status', cancel: 'Cancelled', step: 'What the owner needs to do',
    status: { ready: 'Request accepted', in_progress: 'LocalOS is working on it', blocked: 'Your help is needed', waiting: 'Under platform review', completed: 'Result verified', cancelled: 'Request cancelled' },
    fields: { name: 'Name', city: 'City', address: 'Address', business_type: 'Category', phone: 'Phone', website: 'Website', working_hours: 'Hours' },
    twoGisConfirmation: 'We’ll submit the application and request listing access if needed. If 2GIS contacts you, confirm your location details or the access request.',
    yandexConfirmation: 'If we need access, we’ll request it. If Yandex texts or calls your business number, confirm the request. We’ll update your services once we have access.',
    yandexAccessReady: 'Our latest check confirmed access to the listing in Yandex Business. We’ll update the services after you approve.',
    updatedServices: 'See what changed', cancelDialog: 'Cancel', close: 'Close', saved: 'Request saved.',
    groupTitle: 'Applications are ready for missing map listings', groupReview: 'Review applications', groupApprove: 'Ask LocalOS to submit',
    groupHint: 'Choose the platforms. We’ll submit the details for this location and let you know if you need to verify anything.',
    selfGuide: 'Instructions',
    settings: 'Suggestions', enabled: 'Show LocalOS suggestions', maps: 'Show Maps suggestions',
    preferences: 'Personal settings apply on all devices. Request statuses remain available.',
  },
};

const transitions: Record<Status, string[]> = {
  ready: ['in_progress', 'blocked', 'cancelled'], blocked: ['in_progress', 'cancelled'], in_progress: ['waiting', 'blocked', 'completed', 'cancelled'],
  waiting: ['blocked', 'in_progress', 'completed', 'cancelled'], completed: [], cancelled: [],
};
const addGuides: Record<CreateKind, string> = {
  create_2gis: 'https://help.2gis.ru/question/kak-dobavit-kompaniyu-v-2gis',
  create_yandex: 'https://yandex.ru/support/business-priority/ru/troubleshooting/feedback-company',
  create_google: 'https://support.google.com/business/answer/2911778?hl=ru',
};
const accessGuides: Record<Kind, string> = {
  access_2gis: 'https://help.2gis.ru/question/kak-vnesti-izmeneniya-vnbspkartochku-kompanii',
  access_yandex: 'https://yandex.ru/support/business-priority/ru/manage/accesses',
  access_google: 'https://support.google.com/business/answer/7107242?hl=ru',
  create_2gis: 'https://help.2gis.ru/question/kak-vnesti-izmeneniya-vnbspkartochku-kompanii',
  create_yandex: 'https://yandex.ru/support/business-priority/ru/manage/verify',
  create_google: 'https://support.google.com/business/answer/7107242?hl=ru',
  update_yandex_services: 'https://yandex.ru/support/business-priority/ru/manage/accesses',
};
const additionalPlacements = {
  ru: {
    create_yandex: { name: 'Яндекс Карты', add: 'Добавить ваш филиал на Яндекс Карты?', title: 'Добавление филиала на Яндекс Карты',
      prepared: 'Карточки филиала пока нет. Мы подготовили заявку.', confirmation: 'Мы подадим заявку. Если Яндекс пришлёт СМС или позвонит, подтвердите запрос.' },
    create_google: { name: 'Google Карты', add: 'Добавить ваш филиал на Google Карты?', title: 'Добавление филиала на Google Карты',
      prepared: 'Карточки филиала пока нет. Мы подготовили данные для профиля.', confirmation: 'Мы займёмся добавлением карточки и сообщим, какое подтверждение предложит Google.' },
  },
  en: {
    create_yandex: { name: 'Yandex Maps', add: 'Add your location to Yandex Maps?', title: 'Add a location to Yandex Maps',
      prepared: 'The location is missing from Yandex Maps. The application is ready.', confirmation: 'We’ll submit the application. If Yandex texts or calls, confirm the request.' },
    create_google: { name: 'Google Maps', add: 'Add your location to Google Maps?', title: 'Add a location to Google Maps',
      prepared: 'The location is missing from Google Maps. The profile details are ready.', confirmation: 'We’ll help add the listing and tell you which verification method Google offers.' },
  },
};
const createsListing = (offer: Offer): offer is CreateOffer => offer.kind.startsWith('create_');
const accessOnly = (offer: Offer): offer is AccessOffer => offer.kind.startsWith('access_');
const accessName = (kind: AccessKind, ru: boolean) => ({
  access_2gis: ru ? '2ГИС' : '2GIS', access_yandex: ru ? 'Яндекс Карты' : 'Yandex Maps', access_google: 'Google Maps',
})[kind];
const actionStyle = 'h-auto min-h-11 max-w-full whitespace-normal font-normal';
const dialogStyle = 'max-h-[90dvh] w-11/12 max-w-2xl overflow-y-auto break-words rounded-2xl font-normal sm:w-full';

type MapWorkProps = { data: MapWorkOverview; ru: boolean; featured?: boolean } & ({
  scopeQuery: string; part: 'services' | 'attention' | 'other';
  onChange: (data: MapWorkOverview) => void; refresh: () => void; quiet?: boolean; discuss?: boolean;
} | { part: 'report'; quiet?: boolean; submit: (request: Record<string, unknown>) => Promise<boolean> });

export function TodayMapWork(props: MapWorkProps) {
  const { data, part, ru } = props;
  const discuss = part !== 'report' && props.discuss;
  const quiet = props.quiet;
  const featured = props.featured && !quiet;
  const copy = ru ? COPY.ru : COPY.en;
  const placements = { create_2gis: { name: ru ? '2ГИС' : '2GIS', add: copy.add, title: copy.twoGis, prepared: copy.prepared,
    confirmation: copy.twoGisConfirmation }, ...additionalPlacements[ru ? 'ru' : 'en'] };
  const [detail, setDetail] = useState<{ offer: Offer; self?: boolean; readOnly?: boolean } | null>(null);
  const [batch, setBatch] = useState<{ offers: CreateOffer[]; selected: CreateKind[] } | null>(null);
  const [managing, setManaging] = useState<Order | null>(null);
  const [status, setStatus] = useState('');
  const [url, setUrl] = useState('');
  const [confirmPrice, setConfirmPrice] = useState(false);
  const priceHeading = useRef<HTMLHeadingElement>(null);
  const [choice, setChoice] = useState<AccessChoice>('arrange');
  const [verified, setVerified] = useState(false);
  const [nextStep, setNextStep] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const opener = useRef<HTMLElement | null>(null);
  const confirmation = useRef<HTMLParagraphElement | null>(null);
  const readyPrice = data.orders.find(item => item.status === 'ready'
    && item.offer.kind === 'update_yandex_services' && item.offer.price_plan);
  const readyHeading = useRef<HTMLHeadingElement>(null);
  const service = data.offers.find(offer => offer.kind === 'update_yandex_services');
  const plan = service?.kind === 'update_yandex_services' ? service.price_plan : undefined;
  const preview = detail?.offer.kind === 'update_yandex_services' ? detail.offer.price_plan : undefined;
  const stale = Boolean(preview && detail && !detail.readOnly && service?.version !== detail.offer.version);
  const access = data.offers.find(accessOnly);
  const places = data.offers.filter(createsListing);
  const place = places[0];
  const grouped = places.length > 1;
  const chat = (branch: Branch) => discuss && <Button variant="link" className={actionStyle} asChild>
    <Link to={'/dashboard/operator?map_work=1&business_id=' + encodeURIComponent(branch.business_id)}>
      {ru ? 'Обсудить в Чате' : 'Discuss in Chat'}
    </Link>
  </Button>;
  const active = data.orders.filter(order => part === 'report' ? order.status !== 'completed' : part === 'attention' ? order.status === 'blocked' : order.status !== 'completed' && order.status !== 'blocked');
  const results = data.orders.filter(order => order.status === 'completed');
  const orderTitle = (offer: Offer) => offer.kind === 'update_yandex_services' && offer.price_plan
    ? (ru ? 'Прайс для Яндекс Карт' : 'Price list for Yandex Maps')
    : createsListing(offer) ? placements[offer.kind].title
    : accessOnly(offer) ? (ru ? 'Доступ к карточке · ' : 'Listing access · ') + accessName(offer.kind, ru) : copy.services;

  async function mutate(offer: Offer | CreateOffer[], action: string, extra: Record<string, unknown> = {}) {
    if (busy) return false;
    setBusy(true);
    setError('');
    setNotice('');
    const ids = Array.isArray(offer)
      ? { business_id: offer[0].business_id, offers: offer.map(({ kind, version }) => ({ kind, version })) }
      : { business_id: offer.business_id, kind: offer.kind, version: offer.version };
    try {
      const request = { action, ...ids, ...extra };
      if (props.part === 'report') {
        if (!await props.submit(request)) {
          setDetail(null);
          setBatch(null);
          setManaging(null);
          return false;
        }
      } else {
        const response: { map_work: MapWorkOverview } = await newAuth.makeRequest(`/operator/today/map-work?${props.scopeQuery}`, {
          method: 'POST', body: JSON.stringify(request),
        });
        props.onChange(response.map_work);
      }
      if (action === 'accept') {
        if (preview) requestAnimationFrame(() => readyHeading.current?.focus());
        else {
          setNotice(copy.saved);
          requestAnimationFrame(() => confirmation.current?.focus());
        }
      }
      return true;
    } catch (caught) {
      setError(ru && caught instanceof Error && caught.message ? caught.message : copy.fail);
      if (props.part !== 'report' && caught instanceof HttpError && [401, 403, 404, 409].includes(caught.status || 0)) props.refresh();
      return false;
    } finally {
      setBusy(false);
    }
  }

  const offerMenu = (offer: Offer | CreateOffer[]) => <DropdownMenu>
    <DropdownMenuTrigger asChild><Button type="button" className="size-11 font-normal" variant="ghost" size="icon" disabled={busy} aria-label={copy.options}><Ellipsis aria-hidden="true" className="size-4" /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={() => void mutate(offer, 'hide')}>{copy.hide}</DropdownMenuItem>
      <DropdownMenuItem asChild><Link to="/dashboard/profile?section=account#map-hints">{copy.settings}</Link></DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>;

  function openDetail(value: NonNullable<typeof detail>, trigger: HTMLElement) {
    setConfirmPrice(false);
    setChoice('arrange');
    opener.current = trigger;
    setError('');
    setNotice('');
    setDetail(value);
  }

  function showPriceStep(confirm: boolean) {
    setConfirmPrice(confirm);
    requestAnimationFrame(() => {
      priceHeading.current?.focus({ preventScroll: true });
      priceHeading.current?.scrollIntoView?.({ block: 'nearest' });
    });
  }

  const renderFields = (offer: CreateOffer) => <>
    <dl className="divide-y divide-border text-sm">{Object.entries(copy.fields).map(([key, label]) => offer.fields[key] ? <div key={key} className="grid gap-x-3 gap-y-1 py-2 sm:grid-cols-3"><dt className="text-muted-foreground">{label}</dt><dd className="break-words sm:col-span-2">{offer.fields[key]}</dd></div> : null)}</dl>
    <Button asChild variant="link" className={`${actionStyle} justify-self-start px-0`}><Link to={`/dashboard/profile?business_id=${encodeURIComponent(offer.business_id)}`}>{copy.profile}</Link></Button>
  </>;

  function openStatus(order: Order, trigger: HTMLElement) {
    opener.current = trigger;
    setError('');
    setNotice('');
    setStatus('');
    setUrl(createsListing(order.offer) ? '' : order.offer.listing_url);
    setVerified(false);
    setNextStep('');
    setManaging(order);
  }

  async function updateStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (managing && await mutate(managing.offer, 'set_status', { id: managing.id, revision: managing.revision, status, result_url: url, verified, next_step: nextStep })) setManaging(null);
  }

  function restoreFocus(event: Event) {
    const target = confirmation.current || readyHeading.current || opener.current;
    if (!target?.isConnected) return;
    event.preventDefault();
    target.focus();
  }

  const showReceipt = props.featured && part === 'report';
  const featureMap = (featured || part === 'other' && !quiet) && !service && !access;
  return <>
    {(part === 'services' || part === 'report') && <>
      {service?.kind === 'update_yandex_services' && plan && !plan.pending && <section data-price-ready tabIndex={-1} className={featured ? workCard + ' scroll-mt-24 focus-visible:ring-2 focus-visible:ring-ring' : 'min-w-0 scroll-mt-24 space-y-3 rounded-xl py-2 focus-visible:ring-1 focus-visible:ring-ring'}>
        {featured && <><WorkMark icon={PriceTag} /><WorkLabel>{ru ? 'Яндекс Карты' : 'Yandex Maps'}</WorkLabel></>}
        <div className={featured ? workBody : 'space-y-3'}>
        <h3 className={featured ? workTitle : 'text-lg font-normal'}>{plan.blocked ? (ru ? 'Нужно уточнить прайс' : 'Check the price list')
          : plan.changed ? (ru ? 'Прайс готов к обновлению' : 'Price list ready to review')
          : (ru ? 'Проверили прайс. Изменений нет' : 'Checked the price list. No changes needed.')}</h3>
        {!featured && <p className="break-words text-sm text-muted-foreground">{service.business_name} · {service.address}</p>}
        <PriceSummary plan={plan} ru={ru} />
        {!plan.blocked && <>
          <p className="text-sm text-muted-foreground">{ru ? 'На Яндекс Картах пока ничего не меняли.' : 'No changes have been made on Yandex Maps.'}</p>
          <div className="flex flex-wrap items-center gap-1">
            <Button type="button" className="h-auto min-h-11 flex-auto whitespace-normal font-normal sm:flex-initial" variant={quiet ? 'outline' : 'default'}
              onClick={event => openDetail({ offer: service, readOnly: !plan.changed }, event.currentTarget)}>
              {ru ? 'Посмотреть готовый прайс' : 'Review price list'}{featured && <ArrowRight aria-hidden className="text-warning" />}
            </Button>
            <Button type="button" variant="ghost" className={actionStyle} disabled={busy} onClick={() => void mutate(service, 'later')}>{copy.later}</Button>
            {chat(service)}{offerMenu(service)}
          </div>
        </>}
        </div>
      </section>}
      {service?.kind === 'update_yandex_services' && !plan && <div className={featured ? workCard : "mt-2 flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border py-3 font-normal"}>
        <div className="min-w-0 flex-1 basis-56">
          <h3 className={featured ? workTitle : "text-balance font-normal"}>{part === 'report'
            ? (ru ? 'Обновим услуги на Яндекс Картах?' : 'Update your services on Yandex Maps?')
            : copy.serviceTitle(service.changes.length)}</h3>
          {part === 'report'
            ? <p className="text-sm text-muted-foreground">{ru ? 'Покажем названия и описания. Обновим их после вашего согласия.' : 'Review names and descriptions before approving the update.'}</p>
            : <p className="break-words text-sm text-muted-foreground">{[service.business_name, service.address].filter(Boolean).join(' · ')}</p>}
          {part !== 'report' && service.changes[0] && <p className="mt-2 break-words text-sm leading-6">
            {ru ? 'Пример' : 'Example'} · {service.changes[0].after.length > 170
              ? service.changes[0].after.slice(0, 170).trimEnd() + '…' : service.changes[0].after}
          </p>}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button type="button" variant={quiet ? 'outline' : 'default'} className={actionStyle} onClick={event => openDetail({ offer: service }, event.currentTarget)}>{copy.review}</Button>
          {part === 'report' && <Button type="button" variant="ghost" className={actionStyle} disabled={busy}
            onClick={() => void mutate(service, 'later')}>{copy.later}</Button>}
          {chat(service)}
          {offerMenu(service)}
        </div>
      </div>}
      {results.map(order => <div key={order.id} className={showReceipt
        ? 'flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-border bg-card px-4 py-4 sm:px-5'
        : 'mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border py-3 font-normal'}>
        {showReceipt && order.verified_at && <WorkCheck />}
        {order.offer.kind === 'update_yandex_services' && order.offer.price_plan && order.verified_at
          ? <div className="min-w-0 flex-1 basis-52 space-y-1" role="status">
            <h3 className="text-base font-normal tracking-tight sm:text-lg">{ru ? 'Прайс обновлён на Яндекс Картах' : 'Price list updated on Yandex Maps'}</h3>
            <p className="break-words text-sm">{order.offer.business_name} · {order.offer.address}</p>
            <p className="text-sm text-muted-foreground">{ru
              ? 'Сверили с карточкой ' + counted(order.offer.price_plan.total, 'позицию', 'позиции', 'позиций')
              : 'Verified listing entries · ' + order.offer.price_plan.total} · <time dateTime={order.verified_at}>{new Date(order.verified_at).toLocaleString(ru ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></p>
          </div> : <div><p>{orderTitle(order.offer)}</p><p className="text-sm text-muted-foreground">{order.offer.business_name} · {copy.status.completed}</p></div>}
        <div className="flex flex-wrap gap-1">
          {order.offer.kind === 'update_yandex_services' && <Button type="button" variant="ghost" className={actionStyle}
            onClick={event => openDetail({ offer: order.offer, readOnly: true }, event.currentTarget)}>{copy.updatedServices}</Button>}
          {order.result_url && <Button asChild variant="ghost" className={actionStyle}><a href={order.result_url} target="_blank" rel="noreferrer">{copy.result}</a></Button>}
          {order.offer.kind === 'create_2gis' && <Button asChild variant="ghost" className={actionStyle}><a href={accessGuides.create_2gis} target="_blank" rel="noreferrer">{copy.claim}</a></Button>}
        </div>
      </div>)}
    </>}
    {part === 'report' && access && <section className={featured && !service ? workCard : 'space-y-2 border-t border-border py-3'}>
      <div className="flex items-center justify-between gap-3">
        <h3 className={featured && !service ? workTitle : "text-base font-normal"}>{accessName(access.kind, ru)} · {ru ? 'Запросим доступ к карточке?' : 'Request listing access?'}</h3>
        {offerMenu(access)}
      </div>
      <p className="break-words text-sm text-muted-foreground">{access.business_name} · {access.address}</p>
      <p className="text-sm text-muted-foreground">{ru ? 'Карточка уже есть. С доступом мы сможем обновлять её после вашего согласия.' : 'Your listing exists. Access lets us make changes after you approve them.'}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant={quiet || service ? 'outline' : 'default'} className={actionStyle} disabled={busy} onClick={event => openDetail({ offer: access }, event.currentTarget)}>
          {ru ? 'Посмотреть, как подключить' : 'Review access'}</Button>
        <Button variant="ghost" type="button" className={actionStyle} disabled={busy} onClick={() => void mutate(access, 'later')}>{copy.later}</Button>
      </div>
    </section>}
    {part !== 'services' && <>
      {(part === 'other' || part === 'report') && place && (!discuss || !data.orders.some(order => order.status !== 'completed')) && <section aria-labelledby="today-map-offer" className={featureMap ? workCard : "rounded-2xl border border-border bg-card px-5 py-4 font-normal sm:px-6"}>
        <div className="flex items-center justify-between gap-3">
          <WorkLabel>{copy.offerLabel}</WorkLabel>
          {offerMenu(grouped ? places : place)}
        </div>
        {featureMap && <WorkMark icon={MapPin} />}
        <div className={featureMap ? workBody : undefined}>
        <h3 id="today-map-offer" className={featureMap ? workTitle : 'text-balance text-lg font-normal'}>{grouped ? copy.groupTitle : placements[place.kind].add}</h3>
        <p className="mt-1 text-pretty text-sm leading-6 text-muted-foreground">{grouped
          ? places.map(offer => placements[offer.kind].name).join(' · ') : placements[place.kind].prepared}</p>
        <div className="flex flex-wrap items-center gap-x-3">
          <p className="break-words text-sm text-muted-foreground">{[place.business_name, place.address].filter(Boolean).join(' · ')}</p>
          {!grouped && <Button type="button" variant="link" className={`${actionStyle} px-0`} onClick={event => openDetail({ offer: place }, event.currentTarget)}>{copy.what}</Button>}
        </div>
        <div className="mt-1 flex flex-wrap gap-2">
          <Button type="button" variant={quiet || service || access ? 'outline' : 'default'} className={actionStyle} disabled={busy} onClick={event => {
            if (!grouped) { void mutate(place, 'accept'); return; }
            opener.current = event.currentTarget;
            setError('');
            setNotice('');
            setBatch({ offers: places, selected: places.map(offer => offer.kind) });
          }}>{grouped ? copy.groupReview : copy.yes}</Button>
          {!service && chat(place)}
          {!grouped && <Button type="button" variant="ghost" className={actionStyle} onClick={event => openDetail({ offer: place, self: true }, event.currentTarget)}>{copy.self}</Button>}
          <Button type="button" variant="ghost" className={actionStyle} disabled={busy} onClick={() => void mutate(grouped ? places : place, 'later')}>{copy.later}</Button>
        </div>
        </div>
      </section>}
      {active.length > 0 && <section aria-labelledby={part === 'other' ? 'today-map-orders' : undefined} className={part === 'other' || showReceipt ? 'rounded-2xl border border-border bg-card px-4 py-2 font-normal sm:px-5' : 'mt-4 border-t border-border font-normal'}>
        {part === 'other' && <h3 id="today-map-orders" className="text-lg font-normal">{copy.work}</h3>}
        <ul className="mt-2 divide-y divide-border">
          {active.map(order => <li key={order.id} className="flex flex-wrap items-center gap-2 py-2">
            <div className="min-w-0 flex-1 basis-56">{order.offer.kind === 'update_yandex_services' && order.offer.price_plan
              ? <div className="space-y-1" role="status">
                <h3 ref={readyPrice?.id === order.id ? readyHeading : undefined} tabIndex={-1} className="text-base font-normal">{orderTitle(order.offer)} · {order.offer.price_plan.total}</h3>
                <p className="text-sm">{order.status === 'ready'
                  ? (ru ? 'Получили ваше согласие. Прайс передан команде LocalOS.' : 'Approved price list sent to the LocalOS team.')
                  : order.status === 'in_progress'
                  ? (ru ? 'Работаем с согласованным прайсом. После переноса сверим его с карточкой.' : 'Working on your price list. We will verify the listing afterwards.')
                  : order.status === 'waiting'
                  ? (ru ? 'Ждём, когда на карте появятся все согласованные изменения.' : 'Waiting for every approved change to appear on the listing.')
                  : null}</p>
              </div> : <p>{orderTitle(order.offer)}</p>}<p className="break-words text-sm text-muted-foreground">{[order.offer.business_name, order.offer.address, copy.status[order.status]].filter(Boolean).join(' · ')}</p>{order.status === 'ready' && <AccessNext choice={order.confirmation} ru={ru} />}{order.next_step && <p className="mt-1 break-words text-sm">{order.next_step}</p>}</div>
            {order.status === 'blocked' && <Button asChild variant="outline" className={actionStyle}><a href={accessGuides[order.offer.kind]} target="_blank" rel="noreferrer">{copy.access}</a></Button>}
            <Button type="button" variant="ghost" className={actionStyle} onClick={event => openDetail({ offer: order.offer, readOnly: true }, event.currentTarget)}>{createsListing(order.offer) ? copy.what : copy.review}</Button>
            {data.can_manage && transitions[order.status].length > 0 && <Button type="button" variant="outline" className={actionStyle} onClick={event => openStatus(order, event.currentTarget)}>{copy.manage}</Button>}
          </li>)}
        </ul>
      </section>}
    </>}
    {notice && <p ref={confirmation} tabIndex={-1} role="status" className="text-sm text-muted-foreground">{notice}</p>}
    {error && !detail && !batch && !managing && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Dialog open={Boolean(detail)} onOpenChange={open => { if (!open && !busy) setDetail(null); }}>
      {detail && <DialogContent className={dialogStyle} closeLabel={copy.close} onCloseAutoFocus={restoreFocus}
        onOpenAutoFocus={event => {
          if (!preview || !priceHeading.current) return;
          event.preventDefault();
          priceHeading.current.focus();
        }}>
        <DialogHeader className="pr-7 text-left"><DialogTitle ref={priceHeading} tabIndex={-1} className="text-balance font-normal outline-none">{preview && confirmPrice
          ? (ru ? 'Подтвердите обновление прайса' : 'Confirm price list update') : orderTitle(detail.offer)}</DialogTitle>
          <DialogDescription>{preview
            ? (detail.readOnly ? (ru ? 'Сохранённый вариант прайса.' : 'Saved price list.')
              : confirmPrice
                ? (ru ? 'Передадим команде весь прайс. После обновления сверим его с карточкой.' : 'We’ll send the full list to the team and verify the listing afterwards.')
                : (ru ? 'Проверьте цены и объединения. Подтверждение на следующем шаге.' : 'Check prices and merges. You can approve on the next step.'))
            : accessOnly(detail.offer)
            ? (ru ? 'Проверьте филиал. Подключение само по себе ничего не публикует.' : 'Check your listing. Connecting does not publish anything.')
            : createsListing(detail.offer)
            ? detail.self ? detail.offer.kind === 'create_2gis' ? copy.selfHelp : copy.selfOther : copy.draft
            : part === 'report' ? (ru ? 'Сравните названия и описания услуг перед обновлением.' : 'Compare service names and descriptions before updating.') : copy.compare}</DialogDescription></DialogHeader>
        <p className="text-sm text-muted-foreground">{[detail.offer.business_name, detail.offer.address].filter(Boolean).join(' · ')}</p>
        {preview && confirmPrice && <PriceSummary plan={preview} ru={ru} />}
        {(!preview || confirmPrice) && !detail.readOnly && !detail.self && <p className="text-sm text-muted-foreground">
          {accessOnly(detail.offer) ? (detail.offer.kind === 'access_google'
            ? (ru ? 'Подскажем, как подтвердить права на профиль Google. Способ проверки предложит Google.' : 'We’ll help you confirm ownership using the options Google offers.')
            : (ru ? 'Согласуем время и сами запросим доступ. Подтвердите запрос на площадке по СМС или звонку. Не передавайте код в Чат.' : 'We’ll arrange access. Confirm directly with the platform. Never send a code in Chat.'))
            : createsListing(detail.offer) ? placements[detail.offer.kind].confirmation
            : detail.offer.pending_access ? (ru ? 'Уже согласуем доступ к этой карточке. После подтверждения сможем обновить услуги.' : 'Access is already being arranged for this listing.')
            : detail.offer.access_verified_at ? copy.yandexAccessReady : copy.yandexConfirmation}
        </p>}
        {(!preview || confirmPrice) && !detail.readOnly && (detail.offer.kind === 'access_yandex' || detail.offer.kind === 'update_yandex_services'
          && !detail.offer.access_verified_at && !detail.offer.pending_access) &&
          <MapAccessChoice ru={ru} value={choice} onChange={setChoice} />}
        {accessOnly(detail.offer) ? <div className="flex flex-wrap gap-4 text-sm">
          <a className="inline-flex min-h-11 items-center underline" href={detail.offer.listing_url} target="_blank" rel="noreferrer">
            {ru ? 'Открыть карточку' : 'Open listing'}</a>
          <a className="inline-flex min-h-11 items-center underline" href={accessGuides[detail.offer.kind]} target="_blank" rel="noreferrer">
            {ru ? 'Подключу самостоятельно' : 'Connect myself'}</a>
        </div> : createsListing(detail.offer) ? renderFields(detail.offer) : preview ? !confirmPrice && <PricePreview lines={detail.offer.changes} ru={ru} verified={results.some(order => order.verified_at && order.offer.version === detail.offer.version)} /> : <ul className="divide-y divide-border">{detail.offer.changes.map(change => <li key={change.id} className="space-y-2 py-3">
          <h4 className="font-normal">{change.name}</h4><dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">{part === 'report' ? (ru ? 'В карточке при проверке' : 'Listing when checked') : copy.old}</dt><dd className="break-words">{change.proposed && change.proposed !== change.name && <p>{change.name}</p>}{change.before || '—'}</dd></div>
            <div><dt className="text-muted-foreground">{copy.next}</dt><dd className="break-words">{change.proposed && change.proposed !== change.name && <p>{change.proposed}</p>}{change.after || '—'}</dd></div>
          </dl>
          <ServiceChangeReason item={change} ru={ru} />
        </li>)}</ul>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="sticky -bottom-6 -mx-6 -mb-6 flex flex-wrap gap-2 border-t border-border bg-background px-4 py-3 sm:px-6">
          {stale && <p role="alert" className="basis-full text-sm text-destructive">{ru ? 'Прайс изменился. Откройте его заново перед согласованием.' : 'Price list changed. Reopen it before approval.'}</p>}
          {detail.self && createsListing(detail.offer) ? <Button asChild className={actionStyle}><a href={addGuides[detail.offer.kind]} target="_blank" rel="noreferrer">{detail.offer.kind === 'create_2gis' ? copy.guide : placements[detail.offer.kind].name}</a></Button>
            : preview && !confirmPrice && !detail.readOnly ? <Button type="button" className={actionStyle} disabled={busy || stale}
              onClick={() => showPriceStep(true)}>{ru ? 'К согласованию' : 'Continue to approval'}</Button>
            : !detail.readOnly && <Button type="button" className={actionStyle} disabled={busy || stale} onClick={async () => { if (await mutate(detail.offer, 'accept', choice === 'arrange' ? {} : { confirmation: choice })) setDetail(null); }}>{createsListing(detail.offer) ? copy.yes : accessOnly(detail.offer) ? (ru ? 'Поручить подключение' : 'Request access assistance') : copy.hire}</Button>}
          <Button type="button" variant="ghost" className={actionStyle} disabled={busy} onClick={() => preview && confirmPrice && !stale ? showPriceStep(false) : setDetail(null)}>
            {preview && confirmPrice && !stale ? (ru ? 'Назад' : 'Back') : detail.readOnly ? (ru ? 'Готово' : 'Done') : copy.cancelDialog}</Button>
        </div>
      </DialogContent>}
    </Dialog>
    <Dialog open={Boolean(batch)} onOpenChange={open => { if (!open && !busy) setBatch(null); }}>
      {batch && <DialogContent className={dialogStyle} closeLabel={copy.close} onCloseAutoFocus={restoreFocus}>
        <DialogHeader className="pr-7 text-left">
          <DialogTitle className="text-balance font-normal">{copy.groupTitle}</DialogTitle>
          <DialogDescription>{copy.groupHint}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{[batch.offers[0].business_name, batch.offers[0].address].filter(Boolean).join(' · ')}</p>
        <div className="divide-y divide-border">
          {batch.offers.map(offer => <div key={offer.kind} className="py-2">
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-sm text-sm">
              <input type="checkbox" className="mt-1" disabled={busy} checked={batch.selected.includes(offer.kind)}
                onChange={event => {
                  const selected = event.target.checked;
                  setBatch(current => current && { ...current, selected: selected
                    ? [...current.selected, offer.kind] : current.selected.filter(kind => kind !== offer.kind) });
                }} />
              <span className="min-w-0"><span className="block">{placements[offer.kind].name}</span>
                <span className="block text-muted-foreground">{placements[offer.kind].confirmation}</span></span>
            </label>
            <Button asChild variant="link" className={`${actionStyle} ml-6 px-0`}>
              <a href={addGuides[offer.kind]} target="_blank" rel="noreferrer" aria-label={`${copy.selfGuide} · ${placements[offer.kind].name}`}>{copy.selfGuide}</a>
            </Button>
          </div>)}
        </div>
        {renderFields(batch.offers[0])}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="sticky -bottom-6 -mx-6 -mb-6 flex flex-wrap gap-2 border-t border-border bg-background px-6 py-4">
          <Button type="button" className={actionStyle} disabled={busy || !batch.selected.length} onClick={async () => {
            if (await mutate(batch.offers.filter(offer => batch.selected.includes(offer.kind)), 'accept')) setBatch(null);
          }}>{copy.groupApprove}{batch.selected.length > 0 && ' · ' + batch.selected.map(kind => placements[kind].name).join(', ')}</Button>
          <Button type="button" variant="ghost" className={actionStyle} disabled={busy} onClick={() => setBatch(null)}>{copy.cancelDialog}</Button>
        </div>
      </DialogContent>}
    </Dialog>
    <Dialog open={Boolean(managing)} onOpenChange={open => { if (!open && !busy) setManaging(null); }}>
      {managing && <DialogContent className={dialogStyle} closeLabel={copy.close} onCloseAutoFocus={restoreFocus}>
        <DialogHeader className="pr-7 text-left"><DialogTitle className="font-normal">{copy.manage}</DialogTitle><DialogDescription>{orderTitle(managing.offer)}</DialogDescription></DialogHeader>
        <form onSubmit={updateStatus} className="space-y-4 text-sm">
          <label className="grid gap-2">{copy.manage}<select value={status} onChange={event => setStatus(event.target.value)} required className="min-h-11 rounded-lg border border-input bg-background px-3">
            <option value="">—</option>{transitions[managing.status].filter(item => item !== 'completed' || managing.status === 'waiting'
              || managing.offer.kind !== 'update_yandex_services' || !managing.offer.price_plan).map(item => <option key={item} value={item}>{item === 'cancelled' ? copy.cancel : Object.entries(copy.status).find(([key]) => key === item)?.[1]}</option>)}
          </select></label>
          {status === 'waiting' && managing.offer.kind === 'update_yandex_services' && managing.offer.price_plan &&
            <p className="text-muted-foreground">{ru ? 'Выберите этот статус после переноса прайса. Сверим его со следующей загрузкой карточки.' : 'Use this status after submission. The next listing snapshot will be checked against the approved prices.'}</p>}
          {status === 'blocked' && <label className="grid gap-2">{copy.step}<textarea value={nextStep} onChange={event => setNextStep(event.target.value)} required maxLength={300} className="min-h-20 rounded-lg border border-input bg-background px-3 py-2" /></label>}
          {status === 'waiting' && createsListing(managing.offer) && <label className="grid gap-2">
            {ru ? 'Ссылка на карточку для автоматической сверки, если уже известна' : 'Listing URL for automatic verification, if known'}
            <input type="url" value={url} onChange={event => setUrl(event.target.value)} className="min-h-11 rounded-lg border border-input px-3" />
          </label>}
          {status === 'completed' && <><label className="grid gap-2">{copy.link}<input type="url" value={url} onChange={event => setUrl(event.target.value)} required className="min-h-11 rounded-lg border border-input px-3" /></label>
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={verified} required onChange={event => setVerified(event.target.checked)} />{copy.verification}</label></>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button className={actionStyle} type="submit" disabled={busy || !status || status === 'completed' && (!url.trim() || !verified)}>{copy.save}</Button>
        </form>
      </DialogContent>}
    </Dialog>
  </>;
}

export function CardMapWork({ businessId, ru, highlight = false }: { businessId: string; ru: boolean; highlight?: boolean }) {
  const query = new URLSearchParams({ scope_type: 'business', scope_id: businessId }).toString();
  const [data, setData] = useState<MapWorkOverview | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void newAuth.makeRequest(`/operator/today/map-work?${query}`, { signal: controller.signal })
      .then((response: { map_work?: MapWorkOverview }) => {
        if (!controller.signal.aborted) setData(response.map_work || null);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted && caught instanceof HttpError &&
          [401, 403, 404].includes(caught.status || 0)) setData(null);
      });
    return () => controller.abort();
  }, [query, refreshVersion]);

  if (!data) return null;
  const refresh = () => setRefreshVersion(current => current + 1);
  const requests = <>
    <TodayMapWork data={data} scopeQuery={query} part="services" ru={ru} onChange={setData} refresh={refresh} />
    <TodayMapWork data={data} scopeQuery={query} part="attention" ru={ru} onChange={setData} refresh={refresh} />
    <TodayMapWork data={data} scopeQuery={query} part="other" ru={ru} onChange={setData} refresh={refresh} />
  </>;
  if (!highlight || !data.offers.length) return requests;
  return <section aria-labelledby="card-map-work-heading" className="space-y-2">
    <h2 id="card-map-work-heading" className="text-lg font-normal">{ru ? 'Можно поручить LocalOS' : 'Request help from LocalOS'}</h2>
    {requests}
  </section>;
}
