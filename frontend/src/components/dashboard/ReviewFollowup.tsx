import { Check, ChevronDown, CircleAlert, CircleCheck, Clock3, History } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { businessResultHref } from '@/components/operator/businessResultHref';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ListingReplies, type ReplyBatch } from './ListingReplies';

type Check = { state: 'completed' | 'queued' | 'failed'; at: string; new?: number; draft_error?: boolean };

function checkTime(at: string, ru: boolean) {
  return new Date(at).toLocaleString(ru ? 'ru-RU' : 'en', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

function checkResult(check: Check, ru: boolean) {
  if (check.state === 'failed') return ru ? 'Не удалось проверить отзывы' : 'Could not check reviews';
  if (check.state === 'queued') return ru ? 'Проверка отзывов в очереди' : 'Review check queued';
  if (check.new === undefined) return ru ? 'Проверили отзывы' : 'Reviews checked';
  if (!check.new) return ru ? 'Новых отзывов нет' : 'No new reviews';
  return ru ? 'Нашли ' + counted(check.new, 'новый отзыв', 'новых отзыва', 'новых отзывов') : `New reviews · ${check.new}`;
}

export type ReviewResult = {
  checks?: Check[];
  branch: string; address: string; url: string; latest: string; order_ids: string[];
  confirmed: number; remaining: number; recurring?: boolean; incomplete?: boolean; batch?: ReplyBatch;
  monitoring?: 'available' | 'requested' | 'enabled' | 'paused' | 'plan' | 'check_link';
  next_run?: string; version?: string; sync?: boolean; drafts?: boolean; estimated_credits?: number;
};

type Props = {
  result: ReviewResult; business: string; compact: boolean; ru: boolean; busy: boolean; quiet: boolean; message: string;
  change: (command: Record<string, unknown>) => Promise<boolean>;
  later: (version: string) => void; children?: ReactNode;
};

function CheckSummary({ result, latest, previous, schedule, ru, reviews, compact }: {
  result: ReviewResult; compact: boolean; latest: Check; previous?: Check; schedule: string | null; ru: boolean; reviews: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const { confirmed, remaining, incomplete, monitoring, recurring } = result;
  const completed = latest.state === 'completed';
  const showTotal = completed && latest.new === 0 && confirmed > 0 && !remaining && !incomplete && !latest.draft_error;
  const checked = new Date(latest.at);
  const today = checked.toDateString() === new Date().toDateString();
  const time = today
    ? checked.toLocaleTimeString(ru ? 'ru-RU' : 'en', { hour: '2-digit', minute: '2-digit' })
    : checkTime(latest.at, ru);
  const summary = ru ? 'Опубликовали ' + counted(confirmed, 'ответ', 'ответа', 'ответов') + (confirmed === 1 ? ' на отзыв' : ' на отзывы')
    : `Published ${confirmed} ${confirmed === 1 ? 'reply' : 'replies'} to reviews`;
  const problem = latest.state === 'failed' || incomplete || latest.draft_error;
  return <>
    <div className="flex items-start gap-3 sm:gap-4">
      {problem ? <CircleAlert aria-hidden className="mt-1 size-6 shrink-0 text-warning" />
        : !completed ? <Clock3 aria-hidden className="mt-1 size-6 shrink-0 text-muted-foreground" />
        : <span aria-hidden className="relative grid size-9 shrink-0 place-items-center rounded-full bg-warning/10 sm:size-11">
          <svg className="absolute inset-0 size-full" viewBox="0 0 44 44" fill="none" strokeWidth="1.5">
            <circle cx="22" cy="22" r="20" className="stroke-border" />
            <path d="M2 22A20 20 0 0 1 36 7.7" className="stroke-warning" />
            <circle cx="36" cy="7.7" r="2.5" className="fill-warning" />
          </svg>
          <Check className="size-5" />
        </span>}
      <div className={compact ? 'flex min-w-0 flex-1 items-center gap-1' : 'flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4'}>
        <div role="status" className="min-w-0 flex-1 basis-72 space-y-1">
          <h3 className="text-pretty text-base font-normal leading-snug tracking-tight tabular-nums sm:text-lg">
            {showTotal ? summary : checkResult(latest, ru)}
          </h3>
          <p className="text-pretty leading-5 tabular-nums text-muted-foreground">
            {compact && showTotal ? checkResult(latest, ru) : <>
            {completed && ru && today ? <>В <time dateTime={latest.at}>{time}</time> проверили Яндекс Карты</> : <>
              {completed ? (ru ? 'Проверили Яндекс Карты' : 'Checked Yandex Maps') : (ru ? 'Яндекс Карты' : 'Yandex Maps')}
              {' · '}<time dateTime={latest.at}>{time}</time>
            </>}
            {showTotal && <>. <span>{checkResult(latest, ru)}</span>.</>}
            </>}
          </p>
          {!completed && previous && <p>{ru ? 'Последняя успешная проверка' : 'Last successful check'} · {checkTime(previous.at, ru)}</p>}
          {latest.state === 'failed' && <p>{ru ? 'Сохранили предыдущие данные. ' : 'Previous results are still available. '}
            <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to={reviews}>{ru ? 'Открыть отзывы' : 'View reviews'}</Link></p>}
          {latest.draft_error && remaining > 0 && <p>{ru ? 'Не удалось подготовить все ответы. Сохранённые черновики доступны.' : 'Some replies could not be drafted. Saved drafts are still available.'}</p>}
        </div>
        <Button type="button" variant="ghost" aria-expanded={expanded} aria-controls={detailsId}
          className="min-h-11 min-w-11 gap-1 px-1 font-normal text-muted-foreground" onClick={() => setExpanded(value => !value)}>
          <span className={compact ? 'sr-only sm:not-sr-only' : undefined}>{ru ? 'Подробнее' : 'Details'}</span><ChevronDown aria-hidden className={expanded ? 'rotate-180' : undefined} />
        </Button>
      </div>
    </div>
    <div hidden={!expanded} id={detailsId} className="space-y-1 border-t border-border pt-3 text-muted-foreground">
      {compact && showTotal && <p>{ru ? 'Проверили Яндекс Карты' : 'Checked Yandex Maps'} · {checkTime(latest.at, ru)}</p>}
      {(monitoring === 'enabled' || recurring) && <p>{ru ? 'Регулярное ведение включено' : 'Regular review management enabled'}
        {schedule && (ru ? ' · следующая проверка ' : ' · next check ') + schedule}</p>}
      {confirmed > 0 && <p>{ru ? 'За всё время опубликовано ' + counted(confirmed, 'ответ', 'ответа', 'ответов') + '.' : `Total replies published · ${confirmed}`}</p>}
      <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={result.url} target="_blank" rel="noreferrer">
        {ru ? 'Открыть карточку на Яндекс Картах' : 'View listing on Yandex Maps'}
      </a>
    </div>
  </>;
}

export function ReviewHistory({ result, ru, children }: { result: ReviewResult; ru: boolean; children: ReactNode }) {
  return <details className="group/history text-sm text-muted-foreground">
    <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-md focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
      <History aria-hidden className="size-4" />{ru ? 'История работы' : 'Work history'}
      <ChevronDown aria-hidden className="size-4 group-open/history:rotate-180" />
    </summary>
    <div className="divide-y divide-border rounded-2xl border border-border bg-card px-4 text-foreground sm:px-5">
      <ul className="space-y-2 py-4">
        {result.checks?.map(check => <li key={check.at + check.state} className="tabular-nums">
          <time className="text-muted-foreground" dateTime={check.at}>{checkTime(check.at, ru)}</time>
          {' · '}{checkResult(check, ru)}
        </li>)}
      </ul>
      {children}
    </div>
  </details>;
}

export function ReviewFollowup({ result, business, compact, ru, busy, quiet, message, change, later, children }: Props) {
  const [open, setOpen] = useState(false);
  const { confirmed, remaining, monitoring, next_run, batch, version, sync, drafts } = result;
  const [latest, ...history] = result.checks ?? [];
  const previous = history.find(check => check.state === 'completed');
  const reviews = businessResultHref('/dashboard/card?tab=reviews&review_filter=needs_reply', business);
  const next = next_run && new Date(next_run);
  const schedule = next && next.getTime() > Date.now()
    ? next.toLocaleString(ru ? 'ru-RU' : 'en', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    : null;
  const prompt = sync ? (ru ? 'Готовить ответы на новые отзывы?' : 'Draft replies to new reviews?')
    : drafts ? (ru ? 'Проверять новые отзывы каждый день?' : 'Check for new reviews daily?')
    : (ru ? 'Возьмём новые отзывы на себя?' : 'Want us to keep up with new reviews?');
  const plan = sync
    ? (ru ? 'Уже собираем отзывы. Сохраним расписание и после каждой проверки будем готовить ответы.' : 'We’ll keep your schedule and draft replies after each check.')
    : drafts ? (ru ? 'Будем проверять отзывы раз в сутки. Сохраним ваше расписание подготовки ответов.' : 'We’ll check daily and keep your drafting schedule.')
    : (ru ? 'Раз в сутки проверим отзывы и подготовим ответы. Вам останется их согласовать.' : 'We’ll check daily and draft replies for your review.');
  const published = confirmed > 0 && <details className="border-t border-border">
    <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">{ru ? 'Что опубликовали' : 'Published replies'}</summary>
    <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={result.url} target="_blank" rel="noreferrer">
      {ru ? 'Открыть карточку на Яндекс Картах' : 'View listing on Yandex Maps'}
    </a>
    {children}
  </details>;
  return <section className={compact && latest ? 'space-y-2 py-2 text-sm leading-5' : 'space-y-2 py-3 text-sm leading-6 sm:py-4'}>
    {latest ? <CheckSummary result={result} compact={compact} latest={latest} previous={previous} schedule={schedule} ru={ru} reviews={reviews} />
      : <p className="break-words text-muted-foreground">{result.branch} · {result.address}</p>}
    <div role="status" className="space-y-1 empty:hidden">
      {confirmed > 0 && !latest && <h3 className="flex items-start gap-2 text-base font-normal">
        <CircleCheck className="mt-1 size-4 shrink-0 text-success" aria-hidden />
        {ru ? 'Опубликовано · ' + counted(confirmed, 'ответ', 'ответа', 'ответов')
          : `Published · ${confirmed} replies`}
      </h3>}
      {result.incomplete ? <p>{ru ? 'Часть отзывов исчезла из последней проверки. Сверим их перед следующим шагом.' : 'Some reviews were missing in the latest check.'}</p>
        : !latest && <p className="text-muted-foreground">{ru ? 'Проверили на Яндекс Картах.' : 'Verified on Yandex Maps.'}{!remaining && (ru ? ' Все отзывы с ответами.' : ' All reviews have replies.')}</p>}
      {!latest && result.recurring && <p>{ru ? 'Регулярное ведение включено' : 'Regular review management enabled'}</p>}
      {monitoring === 'enabled' && <>
        {!latest && <p>{ru ? 'Регулярное ведение включено' : 'Regular review management enabled'}</p>}
        {!latest && <p className="text-muted-foreground">{ru ? 'Собираем новые отзывы и готовим черновики. Публикация только после вашего согласования.' : 'We’ll collect new reviews and draft replies. Publishing requires your approval.'}</p>}
      </>}
      {!latest && (monitoring === 'enabled' || result.recurring) && schedule && <p className="text-muted-foreground">{ru ? 'Следующая проверка' : 'Next check'} · {schedule}</p>}
      {monitoring === 'requested' && <p>{ru ? 'Поручение принято. Настраиваем регулярную проверку отзывов.' : 'Review monitoring setup requested.'}</p>}
      {monitoring === 'paused' && <p>{ru ? 'Регулярное ведение приостановлено.' : 'Regular review management is paused.'}</p>}
    </div>
    {remaining > 0 && !result.incomplete && (batch?.items.length
      ? <ListingReplies batch={batch} recurring={result.recurring} remaining={remaining} branch={result.branch} ru={ru} busy={busy}
          requested={false} secondary={quiet} onPublish={(selected, revision, confirmation) => change({
            action: 'request_publication', kind: 'review_replies', remaining: true, selected, version: revision, confirmation,
          })} />
      : <div>
          <p>{ru ? 'Без ответа · ' + counted(remaining, 'отзыв', 'отзыва', 'отзывов') + '. Готовых текстов пока нет.' : `Unanswered reviews · ${remaining}. No drafts available yet.`}</p>
          {latest?.state !== 'failed' && <Button asChild variant="outline" className="min-h-11 font-normal"><Link to={reviews}>{ru ? 'Открыть отзывы' : 'View reviews'}</Link></Button>}
        </div>)}
    {!quiet && monitoring === 'available' && version && <div className="space-y-2 border-t border-border pt-4">
      <h3 className="text-base font-normal">{prompt}</h3>
      <p className="text-muted-foreground">{plan}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
          <DialogTrigger asChild><Button className="h-auto min-h-11 whitespace-normal font-normal" disabled={busy}>
            {sync ? (ru ? 'Включить подготовку ответов' : 'Set up drafts') : (ru ? 'Включить регулярное ведение' : 'Set up regular reviews')}
          </Button></DialogTrigger>
          <DialogContent closeLabel={ru ? 'Закрыть' : 'Close'} className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
            <DialogHeader className="pr-6 text-left">
              <DialogTitle className="text-base font-normal">{ru ? 'Регулярное ведение отзывов' : 'Regular review management'}</DialogTitle>
              <DialogDescription>{result.branch} · {result.address} · {ru ? 'Яндекс Карты' : 'Yandex Maps'}</DialogDescription>
            </DialogHeader>
            <p className="text-sm leading-6">{plan}</p>
            {!sync && result.estimated_credits !== undefined && <p className="text-sm text-muted-foreground">{ru
              ? 'Ориентир за одну проверку · ' + counted(result.estimated_credits, 'кредит', 'кредита', 'кредитов')
              : `Estimated credits per check · ${result.estimated_credits}`}</p>}
            <p className="text-sm">{ru ? 'Ответы останутся в черновиках. Каждый раз вы сами выбираете, какие опубликовать.' : 'No automatic posting. You choose the replies to publish.'}</p>
            {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
            <Button className="min-h-11 font-normal" disabled={busy} onClick={async () => {
              if (await change({ action: 'enable_monitoring', kind: 'review_monitoring', followup: true, version, confirmed: true })) setOpen(false);
            }}>{ru ? 'Подтвердить и включить' : 'Confirm and enable'}</Button>
          </DialogContent>
        </Dialog>
        <Button variant="ghost" className="min-h-11 font-normal" disabled={busy} onClick={() => later(version)}>{ru ? 'Позже' : 'Later'}</Button>
      </div>
    </div>}
    {!quiet && monitoring === 'plan' && <p className="text-muted-foreground">
      {ru ? 'Для регулярной проверки и подготовки ответов нужен активный тариф.' : 'Regular checks and drafts require an active plan.'}{' '}
      <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to={businessResultHref('/dashboard/profile?focus=subscription#subscription', business)}>
        {ru ? 'Посмотреть тарифы' : 'View plans'}
      </Link>
    </p>}
    {!quiet && monitoring === 'check_link' && <p>{ru ? 'Перед настройкой проверок нужно сверить карточку филиала.' : 'Check the listing before scheduling reviews.'}{' '}
      <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to={businessResultHref('/dashboard/card', business)}>{ru ? 'Открыть карты' : 'View maps'}</Link>
    </p>}
    {!latest && published}
  </section>;
}
