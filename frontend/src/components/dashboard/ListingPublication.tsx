import { useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck, Clock3, ExternalLink } from 'lucide-react';
import { businessResultHref } from '@/components/operator/businessResultHref';
import { contentPlanOptions, type ContentAccess } from '@/lib/subscriptionAccess';
import { listingTime } from './listingTime';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { NewsPreview } from './ListingNews';
import { ListingPlanDrafts, type ListingPlan, type ReviewControls } from './ListingPlanDrafts';
import { AccessNext, MapAccessChoice, type AccessChoice } from './MapAccessChoice';

type Draft = {
  branch?: string; address?: string; access?: boolean; pending_access?: string;
  preview?: string;
};

export type Publication = {
  timezone?: string;
  branch: string; address: string; access?: boolean; pending_access?: boolean; confirmation?: AccessChoice;
  id: string; revision: number; status: string; text: string; listing_url: string; verified_at?: string;
  plan?: ListingPlan;
};

export function NewsApproval({ draft, ru, busy, message, close, submit }: {
  draft: Draft; ru: boolean; busy: boolean; message: string; close: () => void;
  submit: (text: string, choice?: AccessChoice) => Promise<void>;
}) {
  const [text, setText] = useState(draft.preview ?? '');
  const [step, setStep] = useState<'preview' | 'edit' | 'approve'>('preview');
  const [choice, setChoice] = useState<AccessChoice>('arrange');
  const [copied, setCopied] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const needsAccess = draft.access === false && !draft.pending_access;
  const valid = Boolean(text.trim()) && text.trim().length <= 3000;
  function go(next: typeof step) {
    setCopied('');
    setStep(next);
    requestAnimationFrame(() => {
      panel.current?.scrollIntoView({ block: 'start' });
      if (next === 'edit') panel.current?.querySelector('textarea')?.focus();
      else panel.current?.focus();
    });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopied(ru ? 'Текст скопирован. Новость осталась в черновиках.' : 'Copied. The post remains a draft.');
    } catch {
      setCopied(ru ? 'Выделите текст и скопируйте его вручную.' : 'Select and copy the text manually.');
    }
  }
  return <div tabIndex={-1} ref={panel} className="min-w-0 scroll-mt-6 space-y-4 outline-none [overflow-wrap:anywhere]">
    {step === 'preview' ? <>
      <NewsPreview text={text} fallback={ru ? 'Новость для Яндекс Карт' : 'Yandex Maps post'} ru={ru} />
      {copied && <p role="status" className="text-sm text-muted-foreground">{copied}</p>}
      <div className="sticky -bottom-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-background py-2">
        {draft.access !== undefined && <Button type="button" disabled={!valid || busy} className="min-h-11 font-normal" onClick={() => go('approve')}>
          {ru ? 'Согласовать текст' : 'Review approval'} <ArrowRight aria-hidden className="text-warning" />
        </Button>}
        <Button type="button" variant="ghost" className="min-h-11 px-1 font-normal" onClick={() => go('edit')}>{ru ? 'Изменить' : 'Edit'}</Button>
        <Button type="button" variant="ghost" className="min-h-11 px-1 font-normal" onClick={copy}>{ru ? 'Скопировать текст' : 'Copy text'}</Button>
        {draft.access === undefined && <Button type="button" variant="ghost" onClick={close} className="min-h-11 font-normal">{ru ? 'Закрыть просмотр' : 'Close preview'}</Button>}
      </div>
    </> : <>
      <DialogHeader className="pr-6 text-left">
        <DialogTitle className="text-xl font-normal tracking-tight">{step === 'edit'
          ? (ru ? 'Изменить новость' : 'Edit post') : (ru ? 'Поручить нам публикацию?' : 'Ask us to publish?')}</DialogTitle>
        <DialogDescription>{ru ? 'Яндекс Карты' : 'Yandex Maps'} · {draft.branch} · {draft.address}</DialogDescription>
      </DialogHeader>
      {step === 'edit' ? <>
        <Textarea aria-label={ru ? 'Текст новости' : 'Post text'} value={text} rows={10}
          className="max-h-[48dvh] resize-y text-base leading-relaxed" onChange={event => setText(event.target.value)} />
        <p className="text-sm text-muted-foreground">{text.trim().length} / 3000 · {ru ? 'Правки сохраним вместе с поручением.' : 'We’ll save the changes with your request.'}</p>
        <Button type="button" className="min-h-11 font-normal" disabled={!valid} onClick={() => { setText(text.trim()); go('preview'); }}>
          {ru ? 'Посмотреть результат' : 'Preview changes'}
        </Button>
      </> : <>
        <details className="border-y border-border text-sm">
          <summary className="cursor-pointer py-3 leading-5">{text.split('\n')[0].slice(0, 85)}</summary>
          <p className="whitespace-pre-wrap pb-3 leading-6">{text}</p>
        </details>
        {needsAccess ? <>
          <p className="text-sm leading-6">{ru
            ? 'Можем запросить доступ за вас. Если придёт код, введите его в Яндексе за минуту. В Чат его не отправляйте.'
            : 'We can request access to the listing for you. If Yandex sends a code, enter it in Yandex within one minute. Never send codes in Chat.'}</p>
          <MapAccessChoice ru={ru} value={choice} onChange={setChoice} />
        </> : <p className="text-sm leading-6">{draft.access
          ? (ru ? 'Доступ к карточке есть. Передадим команде только этот текст.' : 'We have access to this listing. Only this text will be handed to our team.')
          : (ru ? 'Доступ уже согласуем. Повторный запрос не нужен.' : 'Access is already being arranged. No need to request it again.')}</p>}
        <p className="text-sm leading-6 text-muted-foreground">{ru ? 'Проверим публикацию и покажем контент-план.' : 'Once we see the post on Maps, we’ll show the content plan.'}</p>
        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        <div className="sticky -bottom-6 flex flex-wrap gap-x-3 border-t border-border bg-background py-2">
          <Button type="button" className="min-h-11 font-normal" disabled={busy || !valid} onClick={() => void submit(text.trim(), needsAccess ? choice : undefined)}>
            {ru ? 'Поручить публикацию' : 'Request publication'}
          </Button>
          <Button type="button" variant="ghost" className="min-h-11 px-1 font-normal" disabled={busy} onClick={() => go('preview')}>
            {ru ? 'Назад' : 'Back'}
          </Button>
        </div>
      </>}
    </>}
  </div>;
}

function CalendarLink({ planId, business, calendar, ru }: {
  planId: string; business: string; calendar: ContentAccess; ru: boolean;
}) {
  const destination = businessResultHref('/dashboard/content?section=calendar&plan_id=' + encodeURIComponent(planId), business);
  if (calendar === 'open') return <Button asChild variant="link" className="min-h-11 font-normal">
    <Link to={destination}>{ru ? 'Открыть план в Контенте' : 'Open in Content'}</Link>
  </Button>;
  if (calendar === 'unknown') return null;
  if (calendar === 'restricted') return <p className="text-muted-foreground">
    {ru ? 'Чтобы работать с календарём, попросите владельца кабинета открыть вам доступ к «Контенту».'
      : 'Ask the account owner for access to Content to work with the calendar.'}
  </p>;
  return <div className="text-muted-foreground">
    <p>{ru ? 'Темы доступны здесь бесплатно. Для работы с календарём в «Контенте» нужен активный тариф.'
      : 'You can view the topics here for free. The calendar in Content requires an active plan.'}</p>
    <Button asChild variant="link" className="min-h-11 px-0 font-normal">
      <Link to={contentPlanOptions(calendar, business, destination)}>
        {ru ? 'Посмотреть тарифы' : 'View plans'} <ArrowRight aria-hidden className="size-4 text-warning" />
      </Link>
    </Button>
  </div>;
}

export function NewsReceipt({ result, business, ru, compact, showBranch, children, calendar, controls }: {
  controls: ReviewControls;
  calendar: ContentAccess;
  result: Publication; business: string; ru: boolean; compact: boolean; showBranch: boolean; children?: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const list = useId();
  const verified = result.status === 'completed' && Boolean(result.verified_at);
  const plan = verified && result.plan;
  const locale = ru ? 'ru-RU' : 'en';
  const date = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  const headline = verified ? (ru ? 'Новость опубликована на Яндекс Картах' : 'Your post is live on Yandex Maps')
    : result.status === 'blocked' ? (ru ? 'Нужно уточнить детали публикации' : 'Publication needs attention')
    : result.access ? (ru ? 'Публикация у нас в работе' : 'We’re taking care of publication')
    : (ru ? 'Поручение принято. Ждём доступ к карточке' : 'Request received. Waiting for access');
  const Icon = verified ? CircleCheck : Clock3;
  if (plan && plan.version && plan.items.some(item => item.primary && item.text)) {
    return <section aria-live="polite" className={compact ? 'min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4 text-sm [overflow-wrap:anywhere] sm:px-6'
      : 'min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5 text-sm shadow-sm [overflow-wrap:anywhere] [container-type:inline-size] sm:p-8'}>
      {showBranch && <p className="text-muted-foreground">{result.branch} · {result.address}</p>}
      <ListingPlanDrafts key={plan.id} plan={plan} publicationId={result.id} branch={result.branch + ' · ' + result.address}
        date={date} ru={ru} compact={compact} controls={controls}>
        <CalendarLink planId={plan.id} business={business} calendar={calendar} ru={ru} />
      </ListingPlanDrafts>
      <details className="border-t border-border text-muted-foreground">
        <summary className="min-h-11 cursor-pointer py-3">{ru ? 'Первая новость опубликована на Яндекс Картах' : 'First post live on Yandex Maps'}</summary>
        {result.verified_at && <p>{ru ? 'Проверили ' : 'Verified '}<time dateTime={result.verified_at}>{listingTime(result.verified_at, ru, result.timezone)}</time></p>}
        <p className="whitespace-pre-wrap py-3 leading-6 text-foreground">{result.text}</p>
        <a href={result.listing_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4">
          {ru ? 'Открыть карточку' : 'View listing'} <ExternalLink aria-hidden className="size-3" />
        </a>
      </details>
    </section>;
  }
  return <section aria-live="polite" className={compact ? 'min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4 text-sm [overflow-wrap:anywhere] sm:px-6'
      : 'min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5 text-sm shadow-sm [overflow-wrap:anywhere] [container-type:inline-size] sm:p-8'}>
    {showBranch && <p className="text-muted-foreground">{result.branch} · {result.address}</p>}
    <div className="flex items-start gap-2">
      <Icon aria-hidden className="mt-1 size-4 shrink-0 text-warning" />
      <h3 className="text-balance text-lg font-normal leading-snug tracking-tight">{headline}</h3>
    </div>
    {verified && result.verified_at && <p className="text-muted-foreground">
      {ru ? 'Проверили ' : 'Verified '}<time dateTime={result.verified_at}>{listingTime(result.verified_at, ru, result.timezone)}</time>
    </p>}
    {result.status === 'blocked' && <p>{ru ? 'Сохранили согласованный текст. Свяжемся с вами перед продолжением.' : 'Your approved text is saved. We’ll contact you before continuing.'}</p>}
    {!verified && result.status !== 'blocked' && (result.access
      ? <p>{ru ? 'Доступ подтверждён. Проверим, когда согласованный текст появится на картах.' : 'Access confirmed. We’ll check when the approved text appears on Maps.'}</p>
      : !result.pending_access && !result.confirmation ? <p>{ru ? 'Проверим доступ ещё раз и свяжемся с вами, если нужно подтверждение.' : 'We’ll recheck access and contact you if needed.'}</p>
      : result.pending_access ? <p>{ru ? 'Доступ уже согласуем. Новость сохранили.' : 'We’ve saved your post while access is arranged.'}</p>
      : <AccessNext choice={result.confirmation} ru={ru} />)}
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-muted-foreground">
      <details className="min-w-0 grow basis-48">
        <summary className="cursor-pointer py-3">{ru ? 'Согласованный текст' : 'Approved post'}</summary>
        <p className="whitespace-pre-wrap pb-3 leading-6 text-foreground">{result.text}</p>
      </details>
      {verified && <a href={result.listing_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4">
        {ru ? 'Открыть карточку' : 'View listing'} <ExternalLink aria-hidden className="size-3" />
      </a>}
    </div>
    {children}
    {plan && <div className="space-y-3 border-t border-border pt-4">
      <h3 className={compact ? 'text-lg font-normal tracking-tight' : 'text-xl font-normal tracking-tight sm:text-2xl'}>
        {plan.existing ? (ru ? 'У вас уже есть контент-план' : 'Your current content plan')
          : (ru ? 'Подготовили контент-план на две недели' : 'Your two-week content plan is ready')}
      </h3>
      <p className="text-muted-foreground">{date(plan.start)} – {date(plan.end)}{!plan.existing && (ru ? ' · Черновик. Публикации согласуем отдельно.' : ' · Draft. Publishing needs separate approval.')}</p>
      {plan.needs_rules_check && <p>{ru ? 'У филиала есть правила для публикаций. Подготовить тексты с их проверкой можно в «Контенте».'
        : 'This location has editorial rules. Use Content to prepare and check the posts.'}</p>}
      {plan.items.length > 0 && <>
        <ol id={list} className="divide-y divide-border">
          {plan.items.slice(0, expanded ? 4 : 1).map(item => <li key={item.id} className="flex flex-wrap gap-x-4 gap-y-1 py-2 leading-6">
            <time dateTime={item.date} className="w-24 text-muted-foreground">{date(item.date)}</time>
            <span className="min-w-0 flex-1 basis-44">{item.theme}</span>
          </li>)}
        </ol>
        {plan.items.length > 1 && <Button className="min-h-11 font-normal" variant={expanded ? 'ghost' : 'default'}
          aria-controls={list} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? (ru ? 'Свернуть' : 'Collapse') : (ru ? 'Посмотреть темы' : 'Review topics')}
        </Button>}
      </>}
      {(expanded || plan.items.length < 2) && <CalendarLink planId={plan.id} business={business} calendar={calendar} ru={ru} />}
    </div>}
  </section>;
}
