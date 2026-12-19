import { NewsApproval, NewsReceipt, type Publication } from './ListingPublication';
import { contentAccess, type ContentAccess } from '@/lib/subscriptionAccess';
import type { BusinessRecord } from '@/types/business';
import { ListingNews } from './ListingNews';
import { ReviewFollowup, ReviewHistory, type ReviewResult } from './ReviewFollowup';
import { listingNextStep } from './listingNextStep';
import { RegistrationPreview } from '@/pages/dashboard/RegistrationResult';
import { AccessNext, type AccessChoice } from './MapAccessChoice';
import { registrationWorking, TodayRegistrationMapCheck, type RegistrationMapCheck } from '@/pages/dashboard/TodayRegistrationMapCheck';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { ListingReplies, type ReplyBatch, type ReplyItem } from './ListingReplies';
import { TodayMapWork, type MapWorkOverview } from '@/pages/dashboard/TodayMapWork';
import { FirstListingReport, type ListingReport } from './FirstListingReport';
import { businessResultHref } from '@/components/operator/businessResultHref';
import { TodayPriceReview, TodayReportReceipt } from './TodayPriceReview';
import { WorkRow, workCard, workTitle, WorkLabel } from './TodayWork';
import { ArrowRight, Ellipsis, History, MapPin, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { featureFlags } from '@/config/featureFlags';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { HttpError, newAuth } from '@/lib/auth_new';

type Surface = 'today' | 'progress' | 'reviews' | 'content' | 'partnerships' | 'influencers' | 'finance' | 'average_ticket' | 'automation' | 'growth';
type Kind = 'setup_sources' | 'review_first_results' | 'review_replies' | 'prepare_publication' | 'partner_offers' |
  'prepare_content_plan' | 'connect_publication_channels' | 'video_ideas' | 'creator_offers' | 'finance_summary' | 'service_packages' | 'review_monitoring' | 'plan_consultation';
type Offer = { kind: Kind; draft_id?: string; matched?: boolean | null; followup?: boolean; priorityReview?: boolean; pending_access?: string; confirmation?: AccessChoice; listing_url?: string; publication?: boolean; access?: boolean; count: number; version: string; platform?: string; preview?: string; remaining?: number; branch?: string; address?: string };
type Status = 'ready' | 'in_progress' | 'blocked' | 'waiting' | 'completed' | 'cancelled';
type Order = {
  id: string; status: Status; revision: number; offer: Offer; requires_report?: boolean;
  verified_count?: number; replies?: ReplyBatch; approved_replies?: ReplyItem[];
  result?: ListingReport & { confirmed_at: string };
  preview?: { report: ListingReport; proof: string } | null;
};
export type ListingReviewStage = 'pending' | 'next' | 'done' | null;
type ReviewListener = (stage: ListingReviewStage, hasReportWork: boolean, hintsEnabled: boolean, planVersion?: string) => void;
type Payload = { publication?: Publication; review_followup?: ReviewResult; map_work?: MapWorkOverview; enabled?: boolean; offer: Offer | null; orders: Order[]; can_manage: boolean };
export type FunnelHintScope = {
  currentBusinessId?: string | null;
  currentBusiness?: Pick<BusinessRecord, 'id' | 'subscription_access' | 'subscription_tier' | 'subscription_status' | 'subscription_ends_at'> | null;
  controlScope?: { kind?: string; id?: string } | null;
  user?: { demo_mode?: boolean; is_superadmin?: boolean } | null;
  demoMode?: boolean;
};

const names: Record<Kind, [string, string, string, string]> = {
  setup_sources: [
    'Проверим источники карточки', 'Проверим сохранённую карточку и сообщим, какие данные удалось собрать и что потребуется от вас.',
    'Check the listing sources', 'We’ll check the saved listing and report what we can collect and what we need from you.',
  ],
  review_first_results: [
    'Разберём результаты проверки карточки', 'Проверим карточку и подготовим до 10 ответов на отзывы. Публикацию согласуем отдельно.',
    'Review the first listing results', 'We’ll review the listing and draft up to 10 replies to unanswered reviews. Publishing requires separate approval.',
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

function offerTitle(offer: Offer, ru: boolean) {
  if (offer.draft_id) return ru ? 'Подготовили новость для Яндекс Карт' : 'Your Yandex Maps post is ready';
  if (offer.priorityReview) return ru ? 'С каких отзывов начать?' : 'Which reviews should you answer first?';
  if (offer.publication) return ru ? `Публикация ответов на Яндекс Картах · ${offer.count}` : `Publishing replies on Yandex Maps · ${offer.count}`;
  if (offer.kind === 'review_replies' && offer.branch) {
    return ru ? `Подготовим ${counted(offer.count, 'ответ', 'ответа', 'ответов')} на отзывы`
      : `Draft replies to ${offer.count} reviews`;
  }
  return names[offer.kind][ru ? 0 : 2];
}

function offerDescription(offer: Offer, ru: boolean) {
  if (offer.draft_id && offer.matched == null) return ru ? 'Черновик сохранён в разделе «Контент».' : 'Your draft is saved in Content.';
  if (offer.draft_id) return offer.matched
    ? (ru ? 'Тему выбрали по прайсу и отзывам филиала.' : 'We chose a service mentioned in reviews and saved a draft.')
    : (ru ? 'Взяли за основу прайс вашего филиала.' : 'We used the service list for this location and saved a draft.');
  if (offer.priorityReview) return ru
    ? 'Отберём 10 отзывов с готовыми ответами. Сначала покажем низкие оценки, затем самые свежие отзывы.'
    : 'We’ll shortlist 10 reviews with drafts, starting with low ratings and then the most recent reviews.';
  if (offer.kind === 'review_first_results' && offer.remaining !== undefined) {
    if (!offer.remaining) return ru
      ? 'Отзывов без ответа не нашли. Проверим оформление и покажем, что можно улучшить в услугах.'
      : 'No unanswered reviews found. We’ll check your listing and suggest service improvements.';
    const count = Math.min(10, offer.remaining);
    return ru
      ? `Проверим услуги и подготовим ${counted(count, 'ответ на отзыв', 'ответа на отзывы', 'ответов на отзывы')}. Публикацию согласуем отдельно.`
      : `We’ll check your services and draft ${count} ${count === 1 ? 'reply' : 'replies'}. Publishing requires separate approval.`;
  }
  if (offer.kind === 'review_replies' && offer.branch && offer.remaining) {
    return ru
      ? `Сейчас ${counted(offer.remaining, 'отзыв', 'отзыва', 'отзывов')} без ответа. Покажем вам черновики. Публикацию согласуем отдельно.`
      : `${offer.branch} · ${offer.remaining} unanswered. We’ll draft ${offer.count} replies for you to review. Nothing will be posted without approval.`;
  }
  return names[offer.kind][ru ? 1 : 3];
}

function ChatCheck({ business, ru, children }: {
  business: string; ru: boolean; children: (showing: boolean, check?: RegistrationMapCheck | null, listener?: ReviewListener) => ReactNode;
}) {
  const [check, setCheck] = useState<RegistrationMapCheck | null>();
  const [revision, setRevision] = useState(0);
  const working = registrationWorking(check);
  const [reported, setReported] = useState<boolean>();
  const [quiet, setQuiet] = useState(false);
  const onReport = useCallback<ReviewListener>((stage, _hasWork, enabled) => {
    setReported(stage === 'next' || stage === 'done');
    setQuiet(!enabled);
  }, []);
  useEffect(() => {
    if (check !== undefined && !working) return;
    const controller = new AbortController();
    let timer: number;
    const read = async () => {
      try {
        const response = await newAuth.makeRequest('/operator/today/registration-map-check?business_id=' +
          encodeURIComponent(business), { signal: controller.signal });
        if (controller.signal.aborted) return;
        const next = response.registration_map_check;
        setCheck(next?.business_id === business ? next : null);
        if (!registrationWorking(next) || next.business_id !== business) return;
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof HttpError && [401, 403, 404].includes(error.status ?? 0)) { setCheck(null); return; }
        if (check === undefined) { setCheck(null); return; }
      }
      timer = window.setTimeout(read, 8000);
    };
    if (check === undefined) void read();
    else timer = window.setTimeout(read, 8000);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [business, check, working, revision]);
  return <>
    {check && (reported === false || !featureFlags.funnelHints || check.status !== 'completed'
      || (working && (reported !== true || check.result?.details_status !== 'ready'))
      || (reported === undefined && !check.result?.analysis?.price_quality)) && <TodayRegistrationMapCheck key={check.id} inChat quiet={quiet} check={check} businessId={business} ru={ru}
      onUpdate={setCheck} refresh={() => { setCheck(undefined); setRevision(n => n + 1); }} />}
    {children(Boolean(check) || check === undefined, check, onReport)}
  </>;
}

export function FunnelHint({ surface, history, automaticReview = false, registrationChat = false, registration, attention = false, suppressOffer = false, refreshKey, fallback, scope: panelScope, onListingReview, compact = false, active = true, listingShown = false }: {
  history?: ReactNode; automaticReview?: boolean;
  registrationChat?: boolean; registration?: RegistrationMapCheck | null; attention?: boolean;
  listingShown?: boolean;
  active?: boolean;
  compact?: boolean;
  onListingReview?: ReviewListener;
  scope?: FunnelHintScope;
  surface: Surface; suppressOffer?: boolean; refreshKey?: string; fallback?: ReactNode;
}) {
  const routeScope = useOutletContext<FunnelHintScope>();
  const scope = panelScope ?? routeScope;
  const { language } = useLanguage();
  const business = scope?.currentBusinessId;
  if (!active || !business || scope.demoMode || scope.user?.demo_mode
      || scope.controlScope?.kind && (scope.controlScope.kind !== 'business' || scope.controlScope.id !== business)) return <>{fallback}</>;
  const renderHint = (showing: boolean, check?: RegistrationMapCheck | null, listener?: ReviewListener) => !featureFlags.funnelHints ? (showing ? null : fallback) :
    <ScopedFunnelHint history={history} automaticReview={automaticReview || showing} welcome={check ?? registration} attention={attention} calendar={contentAccess(business, scope.currentBusiness, scope.user?.is_superadmin)}
      key={`${business}:${surface}:${refreshKey || ''}:${check?.id || ''}:${registrationWorking(check) ? 'working' : 'ready'}`} business={business} surface={surface}
    compact={compact} listingShown={listingShown} onListingReview={listener || onListingReview} inChat={Boolean(panelScope)} ru={language === 'ru'} suppressOffer={suppressOffer} fallback={showing ? undefined : fallback} />;
  return registrationChat ? <ChatCheck key={business} business={business} ru={language === 'ru'}>{renderHint}</ChatCheck> : renderHint(false);
}

function ScopedFunnelHint({ history, automaticReview, welcome, attention, business, surface, ru, suppressOffer, fallback, inChat, onListingReview, compact, listingShown, calendar }: {
  history?: ReactNode; calendar: ContentAccess;
  automaticReview: boolean;
  welcome?: RegistrationMapCheck | null; attention: boolean;
  listingShown: boolean;
  compact: boolean;
  onListingReview?: ReviewListener;
  inChat: boolean; business: string; surface: Surface; ru: boolean; suppressOffer: boolean; fallback?: ReactNode;
}) {
  const [data, setData] = useState<Payload | null>();
  const [review, setReview] = useState<Offer | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [dismissal, setDismissal] = useState<{ offer: Offer; action: 'later' | 'hide' } | null>(null);
  const lifetime = useRef<AbortController | null>(null);
  const polling = useRef<AbortController | null>(null);
  const listingChannel = useRef<BroadcastChannel | null>(null);
  const queue = useRef<HTMLDivElement | null>(null);
  const undo = useRef<HTMLButtonElement | null>(null);
  const reviewButton = useRef<HTMLButtonElement | null>(null);
  const url = '/operator/funnel-hints?' + new URLSearchParams({ business_id: business, surface });
  const labelIndex = ru ? 0 : 1;

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    // A request accepted in the chat panel or a separate tab can finish before the first read.
    if ((surface === 'today' || surface === 'progress' || surface === 'reviews') && typeof BroadcastChannel !== 'undefined') {
      listingChannel.current = new BroadcastChannel(`localos:listing:${business}`);
    }
    void newAuth.makeRequest(url, { signal: controller.signal })
      .then((next: Payload) => { if (!controller.signal.aborted) setData(current => current === undefined ? next : current); })
      .catch(() => { if (!controller.signal.aborted) setData(current => current === undefined ? null : current); });
    return () => {
      controller.abort();
      listingChannel.current?.close();
      listingChannel.current = null;
    };
  }, [url, surface, business]);

  const first = data?.orders.find(order => order.requires_report && (order.result || order.status !== 'completed'));
  // Keep the next step attached to its verified report even when Today has a higher priority.
  const reportFollowup = surface === 'today' && first?.result && data?.offer?.kind === 'review_replies';
  const redundant = automaticReview && data?.offer?.kind === 'review_first_results';
  const analysis = !welcome?.business_id || welcome.business_id === business ? welcome?.result?.analysis : undefined;
  // When the welcome check has already supplied drafts, offer only the existing
  // priority report. Never prompt the owner to rerun setup or write the same replies.
  const priorityReview = redundant && inChat && surface === 'progress' && !suppressOffer && !first
    && welcome?.result?.details_status === 'ready' && analysis && !registrationWorking(welcome)
    && analysis.drafts > 10 && analysis.drafts === analysis.unanswered && data?.offer?.branch
    && data.offer.remaining === analysis.unanswered && !data.orders.some(order => order.offer.publication);
  // A saved post is a result. Keep it accessible below urgent work with a secondary action.
  const offer = data?.offer?.draft_id && data.enabled === false ? null
    : priorityReview && data?.offer ? { ...data.offer, priorityReview: true }
    : redundant || (suppressOffer && !reportFollowup && !data?.offer?.draft_id) ? null : data?.offer;
  const pending = Boolean(first && first.status !== 'completed');
  const batch = first?.replies;
  const drafting = batch?.state === 'pending' || batch?.state === 'preparing';
  const serviceCheck = first?.result?.service_ai?.state;
  const trackingMaps = data?.map_work?.orders.some(item => !['completed', 'cancelled'].includes(item.status));
  const verifiedIds = data?.orders.filter(order => order.offer.publication && order.status === 'completed')
    .map(order => order.id).sort().join(',');
  const previousVerified = useRef<string>();
  useEffect(() => {
    if (verifiedIds === undefined) return;
    if (verifiedIds && previousVerified.current !== undefined && previousVerified.current !== verifiedIds) {
      window.dispatchEvent(new CustomEvent('localos:publication-verified', { detail: business }));
    }
    previousVerified.current = verifiedIds;
  }, [business, verifiedIds]);
  const followup = data?.review_followup;
  const publication = data?.publication;
  const watchStatus = Boolean(publication && !publication.verified_at) || followup?.checks?.[0]?.state === 'queued' || data?.orders.some(order => order.verified_count !== undefined) || trackingMaps || (pending && !first?.preview) || drafting || serviceCheck === 'queued' || serviceCheck === 'pending';
  const hasResult = Boolean(first?.result);
  const requested = data?.orders.some(order => order.offer.publication && order.status !== 'completed') ?? false;
  const phase = (requested || publication?.plan || (publication && !publication.verified_at)) && !pending ? 'next'
    : followup ? (offer?.draft_id || followup.remaining || followup.monitoring === 'available' ? 'next' : 'done')
    : !first ? null : pending ? 'pending'
    : drafting || batch?.items.length || data?.offer?.kind === 'review_replies' || data?.orders.some(order => order.offer.kind === 'review_replies' && order.status !== 'completed') ? 'next' : 'done';

  useEffect(() => {
    if (data !== undefined) onListingReview?.(phase, Boolean(data?.map_work || followup || requested || publication), data?.enabled !== false, publication?.plan?.version);
  }, [onListingReview, phase, data, followup, requested, publication]);

  const refresh = useCallback(async (changed = false) => {
    if (changed) polling.current?.abort();
    else if (document.hidden || polling.current) return;
    const controller = new AbortController();
    polling.current = controller;
    try {
      const next: Payload = await newAuth.makeRequest(url, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setData(next);
        if (next.offer) setDismissal(null);
      }
    } catch (error) {
      if (!controller.signal.aborted && error instanceof HttpError && [401, 403, 404].includes(error.status ?? 0)) {
        setData(null);
      }
    } finally {
      if (polling.current === controller) polling.current = null;
    }
  }, [url]);

  useEffect(() => {
    if ((!watchStatus && !requested && surface !== 'today' && surface !== 'progress' && !hasResult && !followup) || busy || review) return;
    const channel = listingChannel.current;
    const onAccepted = () => void refresh(true);
    const onWelcome = (event: Event) => {
      if (event instanceof CustomEvent && event.detail === business) void refresh(true);
    };
    window.addEventListener('localos:welcome-order', onWelcome);
    const onVisible = () => void refresh();
    const timer = watchStatus ? window.setInterval(onVisible, 12000)
      : requested || followup ? window.setInterval(onVisible, 60000) : undefined;
    channel?.addEventListener('message', onAccepted);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      polling.current?.abort();
      polling.current = null;
      window.clearInterval(timer);
      window.removeEventListener('localos:welcome-order', onWelcome);
      channel?.removeEventListener('message', onAccepted);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh, business, surface, watchStatus, busy, review, hasResult, requested, followup]);

  async function change(command: Record<string, unknown>) {
    const controller = lifetime.current;
    if (!controller || controller.signal.aborted || busy) return false;
    polling.current?.abort();
    setBusy(true);
    setMessage('');
    try {
      const next: Payload = await newAuth.makeRequest(url, {
        method: 'POST', body: JSON.stringify(command), signal: controller.signal,
      });
      if (controller.signal.aborted) return false;
      setData(next);
      if (command.followup || command.action === 'set_status' || command.action === 'report_map_work' || command.action === 'request_publication' || (command.action === 'accept' && command.kind === 'review_first_results')) {
        listingChannel.current?.postMessage('accepted');
      }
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
    if (await change({ action, kind: current.kind, version: current.version, followup: current.followup })) {
      setDismissal({ offer: current, action });
      requestAnimationFrame(() => undo.current?.focus());
    }
  }

  if (data === undefined) return null;
  if (!data) return <>{fallback}{message && <p role="alert" className="text-sm text-destructive">{message}</p>}</>;
  if (!offer && !publication && !followup && !data.map_work && !data.orders.length && !message && !dismissal) {
    if (surface === 'today' && data.enabled === false && fallback) {
      return <p className="rounded-xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
        {ru ? 'Сегодня ничего не ждёт вашего решения.' : 'Nothing needs your decision today.'}
      </p>;
    }
    return <>{fallback}</>;
  }

  const reviewing = Boolean(followup || requested || publication);
  const priceOffer = data.map_work?.offers.find(item => item.kind === 'update_yandex_services');
  const pricePlan = priceOffer?.kind === 'update_yandex_services' ? priceOffer.price_plan : undefined;
  const priceOrder = data.map_work?.orders.find(item => item.offer.kind === 'update_yandex_services'
    && item.offer.price_plan && item.status !== 'cancelled');
  const lockedPrice = Boolean(priceOrder && !priceOffer && (priceOrder.status !== 'completed'
    || !first?.result?.price_quality || (priceOrder.offer.kind === 'update_yandex_services'
      && priceOrder.offer.registration_id === welcome?.id)));
  const priceReady = Boolean(pricePlan && !pricePlan.pending && !pricePlan.blocked);
  const verifiedPrice = lockedPrice && priceOrder?.status === 'completed' && Boolean(priceOrder.verified_at);
  const sameCheck = !lockedPrice || (priceOrder?.offer.kind === 'update_yandex_services'
    && priceOrder.offer.registration_id === welcome?.id);
  // The registration check can keep processing SEO after the confirmed price.
  // Its draft count is independently checked against the branch's current reviews.
  const allDrafts = sameCheck && (!analysis?.working || verifiedPrice) && welcome?.status === 'completed'
    ? analysis?.drafts || 0 : 0;
  const showAll = Boolean(allDrafts && (!batch?.items.length || allDrafts > batch.items.length));
  const nextReplies = verifiedPrice && Boolean(batch?.items.length || allDrafts) && !requested && data.enabled !== false;
  const step = listingNextStep({
    blocked: attention || data.orders.some(order => order.status === 'blocked') ||
      data.map_work?.orders.some(order => order.status === 'blocked'),
    working: trackingMaps || requested || pending,
    hints: data.enabled, quality: lockedPrice ? undefined : first?.result?.price_quality,
    mapOffer: !nextReplies && Boolean(data.map_work?.offers.length),
    changes: lockedPrice || pricePlan?.pending || pricePlan?.blocked ? 0 : first?.result?.changes,
    replies: allDrafts || batch?.items.length,
  });
  const today = surface === 'today';
  const quality = first?.result?.price_quality;
  const deferred = quality && (quality.decisions?.some(item => item.choice === 'later')
    || quality.durations?.some(item => item.choice === 'later'));
  const focusPrice = today && !reviewing && !priceReady && !lockedPrice && data.enabled !== false
    && (step === 'price' || deferred && step !== 'tracking' && step !== 'attention') && quality;
  const guided = today && !reviewing && Boolean(first?.result && (focusPrice || priceReady || lockedPrice || data.map_work?.offers.length));
  const showPrevious = guided && lockedPrice;
  const replyCount = allDrafts || batch?.items.length || 0;
  const replyLabel = drafting ? (ru ? 'Готовим ответы на отзывы' : 'Preparing replies')
    : !replyCount ? (ru ? 'Ответы на отзывы' : 'Review replies')
    : !ru ? 'Draft replies · ' + replyCount
    : replyCount === 1 ? 'Готов 1 ответ на отзыв' : 'Готовы ' + counted(replyCount, 'ответ', 'ответа', 'ответов') + ' на отзывы';
  const priceWork = first?.result && <>
    {data.map_work && <TodayMapWork featured={today} part="report" quiet={Boolean(focusPrice) || step !== 'services'} data={data.map_work} ru={ru}
      submit={request => change({ action: 'report_map_work', report_id: first.id, request })} />}
  </>;
  const replyWork = first?.result && !reviewing && <>
    {!today && nextReplies && step === 'replies' && <p className="mt-4 flex items-center gap-2 text-sm">
      <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
      {ru ? 'Следующий шаг · Ответы на отзывы' : 'Next step · Review replies'}
    </p>}
    {batch && <ListingReplies key={first.id} featured={guided && step === 'replies'} batch={batch} totalDrafts={allDrafts} secondary={step !== 'replies'} branch={first.result.title} ru={ru} busy={busy}
      requested={requested} onPublish={(selected, version, confirmation) => change({
        action: 'request_publication', kind: 'review_replies', version, selected, confirmation,
      })} />}
    {showAll && welcome && <div className="pt-2">
      <RegistrationPreview businessId={business} inChat={inChat} ru={ru} id={welcome.id}
        endpoint={'/operator/today/registration-map-check?business_id=' + encodeURIComponent(business)}
        branch={first.result.title} secondary={Boolean(batch?.items.length) || step !== 'replies'}
        label={ru ? allDrafts === 1 ? 'Посмотреть ответ' : 'Все ' + counted(allDrafts, 'ответ', 'ответа', 'ответов') : 'All draft replies · ' + allDrafts} />
    </div>}
  </>;
  const otherResults = <>{priceWork}{replyWork}</>;
  const servicesChanged = () => {
    void refresh(true).then(() => {
      requestAnimationFrame(() => {
        const target = queue.current?.querySelector<HTMLElement>('[data-price-ready]');
        if (target && !document.querySelector('[role="dialog"]')) {
          target.focus({ preventScroll: true });
          target.scrollIntoView?.({ block: 'nearest' });
        }
      });
    });
    listingChannel.current?.postMessage('services');
  };
  const initialReport = first?.result && <FirstListingReport key={first.id} report={lockedPrice || focusPrice ? { ...first.result, price_quality: undefined } : first.result} confirmedAt={first.result.confirmed_at} business={business} ru={ru}
    quietQuality={data.enabled === false || step === 'attention' || step === 'tracking'} inlineReplies={allDrafts}
    onServicesChanged={servicesChanged}
    servicePreview={!focusPrice && data.map_work?.offers.some(item => item.kind === 'update_yandex_services')
      || data.map_work?.orders.some(item => item.offer.kind === 'update_yandex_services' && item.status !== 'cancelled')} />;
  const hasChecks = Boolean(followup?.checks?.length);
  const draft = Boolean(offer?.draft_id);
  const chatSummary = inChat && surface === 'progress';
  const compactChat = compact && chatSummary;
  const publishedReplies = followup && data.orders.filter(order => followup.order_ids.includes(order.id)).map(order =>
    <details className="text-muted-foreground" key={order.id}>
      <summary className="min-h-11 cursor-pointer py-3">{offerTitle(order.offer, ru)}</summary>
      {order.approved_replies?.map(item => <article key={item.id} className="mb-3 [overflow-wrap:anywhere]">
        <p>{item.text}</p><p className="text-foreground">{item.reply}</p>
      </article>)}
    </details>);
  const firstReport = first?.result && reviewing && <details className="text-sm">
    <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">
      {ru ? 'Первый разбор и работа с карточкой' : 'First report and listing work'}
    </summary>
    {!trackingMaps && priceWork}
    {initialReport}
  </details>;
  const receipt = publication && <NewsReceipt result={publication} ru={ru} business={business} calendar={calendar} compact={chatSummary} showBranch={!hasChecks}
    controls={{ busy, message, change, quiet: data.enabled === false }}>
    {data.can_manage && surface !== 'progress' && !publication.verified_at && <Button type="button" variant="outline"
      className="min-h-11 font-normal" disabled={busy || (publication.status === 'in_progress' && !publication.access)}
      onClick={() => void change({ action: 'set_status', kind: 'prepare_publication', id: publication.id,
        revision: publication.revision, status: publication.status === 'in_progress' ? 'waiting' : 'in_progress' })}>
      {publication.status === 'in_progress' ? (ru ? 'Ждать проверки на картах' : 'Wait for verification')
        : (ru ? 'Взять в работу' : 'Start work')}
    </Button>}
  </NewsReceipt>;
  const urgentReviews = followup?.remaining || followup?.incomplete || followup?.checks?.[0]?.state === 'failed';
  const content = <div className={today || hasChecks || draft || publication
    ? compactChat ? 'mx-auto w-full max-w-3xl space-y-2'
      : chatSummary ? 'mx-auto w-full max-w-4xl space-y-2' : 'mx-auto w-full max-w-4xl space-y-4'
    : 'space-y-3'} aria-label={ru ? 'Следующий шаг' : 'Next step'}>
    {hasChecks && followup && <p className="flex items-start gap-2 text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">
      <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />{followup.branch} · {followup.address}
    </p>}
    {!urgentReviews && receipt}
    {(data.orders.length > 0 || followup) && <div ref={queue} tabIndex={-1} className={guided || today && followup && !hasChecks ? 'min-w-0 space-y-4' : 'min-w-0 divide-y divide-border rounded-2xl border border-border bg-card px-4 sm:px-5'}
      aria-label={ru ? 'Поручения LocalOS' : 'LocalOS requests'}>
      {followup && <ReviewFollowup featured={today && !hasChecks} key={followup.latest + (followup.version ?? '')} result={followup} business={business} compact={chatSummary}
        ru={ru} busy={busy} quiet={data.enabled === false || step === 'attention' || step === 'tracking'} message={message} change={change}
        later={version => void dismiss({ kind: 'review_monitoring', count: followup.confirmed, version, followup: true }, 'later')}>
        {!hasChecks && publishedReplies}
      </ReviewFollowup>}
      {first?.result && reviewing && trackingMaps && priceWork}
      {guided && first?.result && <>
        {!showPrevious && <TodayReportReceipt report={first.result} ru={ru}>
          {priceReady && <p className="mb-2 text-sm">{ru ? 'Проверить или изменить решения' : 'Review or edit decisions'}</p>}
          {initialReport}
        </TodayReportReceipt>}
        {focusPrice && <TodayPriceReview key={first.id} business={business} quality={focusPrice} ru={ru} onChanged={servicesChanged} />}
        {focusPrice && data.map_work?.offers.some(item => item.kind !== 'update_yandex_services' || !item.price_plan?.pending)
          ? <WorkRow icon={MapPin} label={ru ? 'Карточки на картах' : 'Map listings'}>{priceWork}</WorkRow>
          : priceWork}
        {batch?.items.length || showAll || drafting || batch?.state === 'failed' ? step === 'replies' || verifiedPrice
          ? replyWork
          : <WorkRow icon={MessageCircle} label={replyLabel}>{replyWork}</WorkRow> : null}
      </>}
      {!guided && first?.result && !reviewing && <div className="py-4">
        {lockedPrice || priceReady ? <>
          {priceWork}
          {verifiedPrice && replyWork}
          <details key={lockedPrice ? 'history' : 'decisions'} className="mt-3 border-t border-border">
            <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground">
              {priceReady ? (ru ? 'Проверить или изменить решения' : 'Review or edit decisions')
                : (ru ? 'Что сделали при первом разборе' : 'Initial report')}
            </summary>
            {initialReport}
          </details>
          {!verifiedPrice && (batch?.items.length || allDrafts || drafting) ? <details className="border-t border-border">
            <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground">
              {ru ? 'Ответы на отзывы' : 'Review replies'}{Boolean(allDrafts || batch?.items.length) && ' · ' + (allDrafts || batch?.items.length)}
            </summary>
            {replyWork}
          </details> : null}
        </> : <>
          {initialReport}
        {step === 'price' && Boolean((!pricePlan?.pending && data.map_work?.offers.length) || batch?.items.length || showAll) && !data.map_work?.orders.length
          ? <details className="mt-3 border-t border-border text-sm">
            <summary className="min-h-11 cursor-pointer py-3">{ru
              ? 'Также готовы' + (!pricePlan?.pending && data.map_work?.offers.some(item => item.kind === 'update_yandex_services') ? ' · правки услуг' : '')
                + (data.map_work?.offers.some(item => item.kind !== 'update_yandex_services') ? ' · карты' : '')
                + (allDrafts || batch?.items.length ? ' · ответы на отзывы' : '')
              : 'More results'}</summary>
            {otherResults}
          </details> : otherResults}
        </>}
      </div>}
      {data.orders.filter(order => !order.result && !followup?.order_ids.includes(order.id)
        && !(requested && order.offer.publication && order.status === 'completed')).map(order => <div key={order.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
        <div className="min-w-0">
          <p>{offerTitle(order.offer, ru)}</p>
          {order.offer.address && !order.preview && !listingShown && <p className="break-words text-muted-foreground">{order.offer.branch} · {order.offer.address}</p>}
          <p role="status" className="text-muted-foreground">{order.offer.publication && order.status === 'completed'
            ? (ru ? 'Опубликовано · проверили на Яндекс Картах' : 'Published · verified on Yandex Maps')
            : statuses[order.status][labelIndex]}</p>
          {order.verified_count !== undefined && <div className="my-2 space-y-1" role="status">
            <p>{ru ? `Проверили на Яндекс Картах · ${order.verified_count} из ${order.offer.count}`
              : `Verified on Yandex Maps · ${order.verified_count} of ${order.offer.count}`}</p>
            <progress value={order.verified_count} max={order.offer.count} aria-label={ru ? 'Подтверждено ответов' : 'Verified replies'}
              className="h-1 w-full max-w-sm accent-foreground" />
          </div>}
          {order.offer.publication && order.status === 'completed' && order.offer.listing_url &&
            <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={order.offer.listing_url}
              target="_blank" rel="noreferrer">{ru ? 'Открыть карточку на Яндекс Картах' : 'View listing on Yandex Maps'}</a>}
          {order.offer.publication && order.status === 'ready' && !order.verified_count && order.offer.confirmation &&
            <AccessNext choice={order.offer.confirmation} ru={ru} />}
          {order.offer.publication && order.status === 'ready' && !order.verified_count && !order.offer.confirmation && <p className="mt-1 text-muted-foreground">
            {order.offer.pending_access
              ? (ru ? 'Доступ к этой карточке уже согласуем.' : 'Access is already being arranged.')
              : order.offer.access
              ? (ru ? 'Проверим доступ и опубликуем выбранные ответы. Результат появится здесь.' : 'We’ll verify access and publish your selection. Check back here.')
              : (ru ? 'Если нужен доступ, согласуем время для подтверждения. Пока от вас ничего не требуется.' : 'If access is needed, we’ll arrange a time for confirmation. No action needed now.')}
          </p>}
          {order.requires_report && !data.can_manage && (order.status === 'ready' || order.status === 'in_progress') &&
            <p className="mt-1 text-muted-foreground">{surface === 'today'
              ? (ru ? 'Здесь появится разбор отзывов и услуг. От вас пока ничего не требуется.' : 'Your report will appear here. No action is needed yet.')
              : (ru ? 'Разбор отзывов и услуг появится здесь и на «Сегодня».' : 'The review and services report will appear here and on Today.')}</p>}
          <details className="mt-1">
            <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">{ru ? 'Что поручили' : 'Request details'}</summary>
            {order.approved_replies ? <div className="space-y-3">
              {!order.offer.access && order.status !== 'completed' && <p className="text-muted-foreground">
                {ru ? 'Перед публикацией проверим доступ. Если он нужен, согласуем время и сами отправим запрос.' : 'We’ll check access and agree on a time if a request is needed.'}
              </p>}
              {order.approved_replies.map(item => <div key={item.id} className="break-words">
                <p className="text-muted-foreground">{item.text}</p><p>{item.reply}</p>
              </div>)}
            </div> : <p className="mb-2 text-muted-foreground">{offerDescription(order.offer, ru)}</p>}
            {order.offer.branch && <p className="mb-2 text-muted-foreground">{order.offer.branch} · {platform.yandex_maps[labelIndex]}{order.offer.address && ` · ${order.offer.address}`}</p>}
            {order.offer.preview && <p className="mb-2 whitespace-pre-wrap break-words">{order.offer.preview}</p>}
            {!order.offer.branch && evidenceLabel(order.offer, ru) && <p className="mb-2 text-muted-foreground">{evidenceLabel(order.offer, ru)}</p>}
          </details>
        </div>
        {data.can_manage && order.requires_report && order.status === 'ready' && <Button type="button"
          className="min-h-11 font-normal" disabled={busy}
          onClick={() => void change({ action: 'set_status', kind: order.offer.kind, id: order.id, revision: order.revision, status: 'in_progress' })}>
          {ru ? 'Взять в работу' : 'Start review'}
        </Button>}
        {data.can_manage && transitions[order.status] && <select className="min-h-11 rounded-md border border-border bg-background px-2 text-sm"
          aria-label={ru ? 'Статус поручения' : 'Request status'} value={order.status} disabled={busy} onChange={event => {
            void change({ action: 'set_status', kind: order.offer.kind, id: order.id, revision: order.revision, status: event.target.value });
          }}>
          <option value={order.status}>{statuses[order.status][labelIndex]}</option>
          {transitions[order.status]?.filter(status => !order.requires_report || status !== 'completed').map(status => <option key={status} value={status}>{statuses[status][labelIndex]}</option>)}
        </select>}
        {data.can_manage && order.requires_report && (order.status === 'in_progress' || order.status === 'waiting') &&
          <div className="w-full space-y-3 border-t border-border pt-3">
            {order.preview ? <>
              <FirstListingReport key={order.preview.proof} report={order.preview.report} business={business} ru={ru} />
              <Button type="button" className="h-auto min-h-11 whitespace-normal font-normal" disabled={busy}
                onClick={() => void change({ action: 'set_status', kind: order.offer.kind, id: order.id, revision: order.revision,
                  status: 'completed', proof: order.preview?.proof })}>
                {ru ? 'Подтвердить разбор для клиента' : 'Confirm report for client'}
              </Button>
            </> : <p role="status" className="text-muted-foreground">
              {ru ? 'Пока нельзя подтвердить разбор. Проверьте филиал, загрузку отзывов и подготовку услуг.' : 'Check the branch, review import and service drafts before confirming.'}
            </p>}
          </div>}
      </div>)}
      {!hasChecks && firstReport}
      {first && inChat && !reviewing && <Button asChild variant="link" className="min-h-11 px-0 font-normal">
        <Link to={businessResultHref('/dashboard/today', business)}>{ru ? 'Перейти на «Сегодня»' : 'Go to Today'}</Link>
      </Button>}
    </div>}
    {data.map_work && !first?.result && <TodayMapWork featured={today} part="report" data={data.map_work} ru={ru}
      submit={request => change({ action: 'report_map_work', request })} />}
    {urgentReviews && receipt}
    {offer && <section className={draft
      ? chatSummary
        ? 'relative isolate space-y-2 overflow-hidden rounded-2xl border border-border bg-card px-4 py-3 [container-type:inline-size]'
        : workCard
      : today ? workCard : 'space-y-2 rounded-2xl border border-border border-l-2 border-l-amber-600/70 bg-card px-5 py-4'}>
      <div className="flex min-w-0 items-center justify-between gap-2">
        {draft ? <WorkLabel>{offerTitle(offer, ru)}</WorkLabel>
          : <h3 className={today ? workTitle : 'min-w-0 break-words text-base font-normal text-foreground'}>{offerTitle(offer, ru)}</h3>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" disabled={busy}
            className={draft ? 'relative z-10 -my-2 -mr-2 size-11 shrink-0 text-muted-foreground' : 'size-11 shrink-0'} aria-label={ru ? 'Настройки подсказки' : 'Suggestion options'}>
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void dismiss(offer, 'hide')}>{ru ? 'Скрыть это предложение' : 'Hide this suggestion'}</DropdownMenuItem>
            <DropdownMenuItem asChild><Link to="/dashboard/profile?section=account#map-hints">{ru ? 'Все настройки подсказок' : 'Suggestion settings'}</Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {!offer.draft_id && offer.platform && platform[offer.platform] && <p className="text-sm">{offer.branch && `${offer.branch} · `}{platform[offer.platform][labelIndex]}</p>}
      {!offer.draft_id && offer.address && !listingShown && <p className="break-words text-sm text-muted-foreground">{offer.address}</p>}
      {draft && offer.preview ? <ListingNews preview={offer.preview} ru={ru} inChat={chatSummary} compact={compactChat} /> : <>
        {offer.preview && <p className="whitespace-pre-line break-words border-l-2 border-border pl-3 text-sm leading-6">
          {offer.preview.length > 200 ? offer.preview.slice(0, 200).trimEnd() + '…' : offer.preview}
        </p>}
        <p className={inChat && !offer.priorityReview && offer.kind === 'review_first_results'
          ? 'hidden text-sm leading-6 text-muted-foreground sm:block'
          : 'text-sm leading-6 text-muted-foreground'}>{offerDescription(offer, ru)}</p>
      </>}
      <div className={draft ? 'flex flex-wrap items-center gap-1 pt-1 sm:gap-2' : 'flex flex-wrap gap-2'}>
        <Dialog open={Boolean(review)} onOpenChange={open => { if (open) { setMessage(''); setReview(offer); } else if (!busy) setReview(null); }}>
          <DialogTrigger asChild><Button ref={reviewButton} type="button" variant={attention || (suppressOffer && !offer.draft_id) ? 'outline' : 'default'}
            className={draft ? 'h-auto min-h-11 gap-2 whitespace-normal rounded-lg px-3 font-normal sm:gap-3 sm:px-5' : 'h-auto min-h-11 whitespace-normal font-normal'} disabled={busy}>
            {offer.draft_id ? <>{ru ? 'Посмотреть новость' : 'Preview post'}<ArrowRight aria-hidden className="hidden text-warning [@container(min-width:17rem)]:block" /></> : offer.priorityReview ? (ru ? 'Выбрать первые 10' : 'Prioritize 10 reviews')
              : offer.kind === 'review_replies' && offer.branch
              ? (ru ? 'Поручить ответы' : 'Request draft replies')
              : (ru ? 'Посмотреть и поручить' : 'Review and request')}
          </Button></DialogTrigger>
          {review && <DialogContent className="max-h-[90dvh] w-11/12 max-w-lg overflow-y-auto rounded-2xl" closeLabel={ru ? 'Закрыть' : 'Close'}
            onCloseAutoFocus={event => {
              if (queue.current && !offer) { event.preventDefault(); queue.current.focus(); }
            }}>
            {review.draft_id && review.preview ? <NewsApproval draft={review} ru={ru} busy={busy} message={message}
              close={() => setReview(null)} submit={async (text, confirmation) => {
                if (await change({ kind: review.kind, followup: true, action: 'request_publication',
                  version: review.version, confirmed: true, text, confirmation })) {
                  setReview(null);
                  requestAnimationFrame(() => queue.current?.focus());
                }
              }} /> : <>
              <DialogHeader className="pr-6 text-left">
                <DialogTitle className="font-normal">{offerTitle(review, ru)}</DialogTitle>
                <DialogDescription>{offerDescription(review, ru)}</DialogDescription>
              </DialogHeader>
              {review.platform && platform[review.platform] && <p className="text-sm text-muted-foreground">{review.branch && (review.branch + ' · ')}{platform[review.platform][labelIndex]}</p>}
              {review.address && <p className="break-words text-sm">{review.address}</p>}
              {review.preview && <p className="whitespace-pre-wrap break-words rounded-xl border border-border p-3 text-sm">{review.preview}</p>}
            {!review.branch && evidenceLabel(review, ru) && <p className="text-sm text-muted-foreground">{evidenceLabel(review, ru)}</p>}
            {review.kind === 'plan_consultation'
              ? <p className="text-sm text-muted-foreground">{ru ? 'Можно сравнить цены и условия прямо сейчас или попросить нас подобрать тариф.' : 'Compare prices and terms now, or ask us to suggest a plan.'}</p>
              : review.kind === 'review_first_results' && review.branch
              ? <p className="text-sm text-muted-foreground">{ru
                ? 'Разбор появится здесь и на «Сегодня». На карте ничего не изменим.'
                : 'The report will appear here and on Today. Your listing will stay unchanged.'}</p>
              : <p className="text-sm text-muted-foreground">{surface === 'today'
                ? (ru ? 'Статус поручения появится на «Сегодня».' : 'Follow the request on Today.')
                : (ru ? 'Статус поручения появится здесь и на «Сегодня».' : 'Follow the request here and on Today.')}</p>}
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
            </>}
          </DialogContent>}
        </Dialog>
        <Button type="button" variant="ghost" className="min-h-11 px-2 font-normal sm:px-4" disabled={busy}
          onClick={() => void dismiss(offer, 'later')}>
          {ru ? 'Позже' : 'Later'}
        </Button>
      </div>
    </section>}
    {dismissal && <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
      <p role="status">{dismissal.action === 'hide' ? (ru ? 'Предложение скрыто.' : 'Suggestion hidden.') : (ru ? 'Напомним через неделю.' : 'We’ll show this again in a week.')}</p>
      <Button ref={undo} type="button" variant="ghost" className="min-h-11 font-normal" disabled={busy} onClick={async () => {
        const { kind, version } = dismissal.offer;
        if (await change({ action: 'restore', kind, version, followup: dismissal.offer.followup })) {
          setDismissal(null);
          requestAnimationFrame(() => reviewButton.current?.focus());
        }
      }}>{ru ? 'Вернуть подсказку' : 'Restore suggestion'}</Button>
    </div>}
    {hasChecks && followup && <ReviewHistory result={followup} ru={ru}>
      {publishedReplies}
      {firstReport}
      {history}
    </ReviewHistory>}
    {!hasChecks && (history || showPrevious) && <WorkRow icon={History} label={ru ? 'История работы' : 'Work history'}>
      {showPrevious && initialReport}
      {history}
    </WorkRow>}
    {message && !review && <p role="alert" className="text-sm text-destructive">{message}</p>}
  </div>;
  if (!compact || reviewing || lockedPrice || priceReady || (!first && (data.map_work || data.orders.some(order => order.offer.publication)))) return content;
  return <details className="mx-auto max-w-3xl">
    <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground">
      {batch?.items.length && !drafting ? (ru ? `Ответы готовы · ${batch.items.length}` : `Replies ready · ${batch.items.length}`)
        : first?.result ? (ru ? 'Разбор карточки готов' : 'Listing report ready')
        : first ? statuses[first.status][labelIndex] : offer && offerTitle(offer, ru)}
    </summary>
    {content}
  </details>;
}
