import { CircleCheck } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { businessResultHref } from '@/components/operator/businessResultHref';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ListingReplies, type ReplyBatch } from './ListingReplies';

export type ReviewResult = {
  branch: string; address: string; url: string; latest: string; order_ids: string[];
  confirmed: number; remaining: number; recurring?: boolean; incomplete?: boolean; batch?: ReplyBatch;
  monitoring?: 'available' | 'requested' | 'enabled' | 'paused' | 'plan' | 'check_link';
  next_run?: string; version?: string; sync?: boolean; drafts?: boolean; estimated_credits?: number;
};

type Props = {
  result: ReviewResult; business: string; ru: boolean; busy: boolean; quiet: boolean; message: string;
  change: (command: Record<string, unknown>) => Promise<boolean>;
  later: (version: string) => void; children?: ReactNode;
};

export function ReviewFollowup({ result, business, ru, busy, quiet, message, change, later, children }: Props) {
  const [open, setOpen] = useState(false);
  const { confirmed, remaining, monitoring, next_run, batch, version, sync, drafts } = result;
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
  return <section className="space-y-2 py-4 text-sm leading-6">
    <p className="break-words text-muted-foreground">{result.branch} · {result.address}</p>
    <div role="status" className="space-y-1">
      <h3 className="flex items-start gap-2 text-base font-normal">
        <CircleCheck className="mt-1 size-4 shrink-0 text-success" aria-hidden />
        {ru ? 'Опубликовано · ' + counted(confirmed, 'ответ', 'ответа', 'ответов')
          : `Published · ${confirmed} replies`}
      </h3>
      {result.incomplete ? <p>{ru ? 'Часть отзывов исчезла из последней проверки. Сверим их перед следующим шагом.' : 'Some reviews were missing in the latest check.'}</p>
        : <p className="text-muted-foreground">{ru ? 'Проверили на Яндекс Картах.' : 'Verified on Yandex Maps.'}{!remaining && (ru ? ' Все отзывы с ответами.' : ' All reviews have replies.')}</p>}
      {result.recurring && <p>{ru ? 'Регулярное ведение включено' : 'Regular review management enabled'}</p>}
      {monitoring === 'enabled' && <>
        <p>{ru ? 'Регулярное ведение включено' : 'Regular review management enabled'}</p>
        <p className="text-muted-foreground">{ru ? 'Собираем новые отзывы и готовим черновики. Публикация только после вашего согласования.' : 'We’ll collect new reviews and draft replies. Publishing requires your approval.'}</p>
        {schedule && <p className="text-muted-foreground">{ru ? 'Следующая проверка' : 'Next check'} · {schedule}</p>}
      </>}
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
          <Button asChild variant="outline" className="min-h-11 font-normal"><Link to={reviews}>{ru ? 'Открыть отзывы' : 'View reviews'}</Link></Button>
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
    <details className="border-t border-border">
      <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">{ru ? 'Что опубликовали' : 'Published replies'}</summary>
      <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={result.url} target="_blank" rel="noreferrer">
        {ru ? 'Открыть карточку на Яндекс Картах' : 'View listing on Yandex Maps'}
      </a>
      {children}
    </details>
  </section>;
}
