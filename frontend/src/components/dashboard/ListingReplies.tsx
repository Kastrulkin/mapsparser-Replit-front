import { MapAccessChoice, type AccessChoice } from './MapAccessChoice';
import { useState } from 'react';
import { WorkLabel, WorkMark, workCard, workTitle } from './TodayWork';
import { ArrowRight, Check, Copy, MessageCircle } from 'lucide-react';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export type ReplyItem = { id: string; text: string; rating: number | null; reply: string };
export type ReplyBatch = {
  state: 'pending' | 'preparing' | 'ready' | 'failed';
  items: ReplyItem[]; pending_access?: string; version?: string; access?: boolean;
};

export function ListingReplies({ batch, branch, ru, busy, requested, onPublish, totalDrafts, secondary, remaining, recurring, inline = false, featured = false }: {
  batch: ReplyBatch; branch: string; ru: boolean; busy: boolean; requested: boolean;
  featured?: boolean; inline?: boolean; totalDrafts?: number; secondary?: boolean; remaining?: number; recurring?: boolean;
  onPublish: (selected: string[], version: string, confirmation?: AccessChoice) => Promise<boolean>;
}) {
  const [choice, setChoice] = useState<AccessChoice>('arrange');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const [manual, setManual] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [version, setVersion] = useState<string>();
  const { items, state, access } = batch;
  const pending = state === 'pending' || state === 'preparing';
  const count = items.length;
  const allRemaining = remaining === count;
  const subset = totalDrafts && totalDrafts > count;
  const title = recurring && count === 1 ? (ru ? 'Подготовили ответ на новый отзыв' : 'Reply to a new review ready') : subset ? (ru ? 'Сначала ' + count + ' из ' + totalDrafts + ' готовых ответов' : 'First ' + count + ' of ' + totalDrafts + ' drafts') : ru ? `Подготовили ${counted(count, 'ответ', 'ответа', 'ответов')} на отзывы` : `Draft replies ready · ${count}`;
  const action = remaining !== undefined
    ? count === 1 ? (ru ? 'Проверить ответ' : 'Review reply') : (ru ? 'Проверить выбранные ответы' : 'Review selection')
    : access || batch.pending_access ? (ru ? 'Поручить публикацию' : 'Request publication')
    : (ru ? 'Дать доступ для публикации' : 'Arrange access for publishing');
  async function copy(item: ReplyItem) {
    setManual('');
    setCopied('');
    try {
      await navigator.clipboard.writeText(item.reply);
      setCopied(item.id);
    } catch {
      setManual(item.id);
    }
  }
  const changed = selected.length > 0 && version !== batch.version;
  const canRequest = !pending && !requested && !changed;
  if (pending && !count) return <p role="status" className="pt-3 text-sm text-muted-foreground">
    {ru ? 'Пишем ответы на отзывы. Они появятся здесь автоматически.' : 'Writing replies. They will appear here automatically.'}
  </p>;
  if (!count) return state === 'failed' ? <p role="status" className="pt-3 text-sm text-muted-foreground">
    {ru ? 'Не удалось подготовить ответы. Отзывы можно открыть по ссылке выше.' : 'Drafting failed. You can still open the reviews above.'}
  </p> : null;
  const body = <>
        {changed && <p role="alert" className="text-sm text-muted-foreground">{ru ? 'Данные изменились. Откройте ответы снова и проверьте выбор.' : 'Details changed. Reopen replies to review your selection.'}</p>}
        {!confirm && canRequest && count > 1 && <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" className="size-4 accent-foreground" checked={selected.length === count}
            onChange={event => { setVersion(batch.version); setSelected(event.target.checked ? items.map(item => item.id) : []); }} />
          {ru ? 'Выбрать все для публикации' : 'Select all for publication'}
        </label>}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1 text-sm" key={confirm ? 'confirm' : 'read'}>
          {confirm && <p className="leading-6" role="status">{batch.pending_access
            ? (ru ? 'Уже согласуем доступ к этой карточке. Повторное подтверждение не понадобится.' : 'Access is being arranged for this listing.')
            : access
            ? (ru ? 'По последней проверке доступ есть. Перед публикацией ещё раз проверим карточку.' : 'We have access on file. We’ll verify it before publishing.')
            : remaining !== undefined
            ? (ru ? 'Сверим доступ к этой же карточке. Свяжемся с вами, только если Яндекс снова запросит подтверждение.'
              : 'We’ll check the same listing and contact you only if Yandex needs confirmation again.')
            : (ru ? 'Сначала проверим доступ. Если нужен запрос, подтвердите его по СМС или звонку Яндекса в указанный срок. Не отправляйте код в Чат.'
              : 'We’ll agree on a time and request access if needed. Confirm via Yandex SMS or phone call. Never send a code in Chat.')}</p>}
          {confirm && !access && !batch.pending_access && (remaining === undefined
            ? <MapAccessChoice ru={ru} value={choice} onChange={setChoice} />
            : <details><summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">
              {ru ? 'Как подтвердить доступ, если потребуется' : 'Access confirmation options'}
            </summary><MapAccessChoice ru={ru} value={choice} onChange={setChoice} /></details>)}
          {items.map((item, index) => confirm && !selected.includes(item.id) ? null :
            <article key={item.id} className="space-y-2 break-words rounded-xl border border-border p-3 leading-6">
              <p className="text-xs text-muted-foreground">{ru ? 'Отзыв' : 'Review'} {index + 1}{item.rating ? ` · ${item.rating} ★` : ''}</p>
              <p className="whitespace-pre-wrap text-muted-foreground">{item.text}</p>
              <p className="whitespace-pre-wrap border-l-2 border-border pl-3">{item.reply}</p>
              {!confirm && <div className="flex flex-wrap items-center justify-between gap-x-2">
                <Button type="button" variant="outline" className="min-h-11 gap-2 font-normal" onClick={() => void copy(item)}
                  aria-label={copied === item.id ? (ru ? 'Скопировано' : 'Copied') : (ru ? 'Скопировать' : 'Copy')}>
                  {copied === item.id ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
                  <span role="status">{copied === item.id ? (ru ? 'Скопировано' : 'Copied') : (ru ? 'Скопировать' : 'Copy')}</span>
                </Button>
                {canRequest && <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" className="size-4 accent-foreground" checked={selected.includes(item.id)}
                    aria-label={ru ? `Опубликовать ответ ${index + 1}` : `Publish reply ${index + 1}`}
                    onChange={event => { setVersion(batch.version); setSelected(event.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id)); }} />
                  {ru ? 'Для публикации' : 'For publication'}
                </label>}
              </div>}
              {manual === item.id && <label className="block">{ru ? 'Скопируйте текст вручную' : 'Copy the text manually'}
                <textarea className="w-full rounded-md border border-border bg-background p-2" readOnly value={item.reply} onFocus={event => event.currentTarget.select()} />
              </label>}
            </article>)}
        </div>
        {canRequest && <div className="flex flex-wrap items-center gap-2">
          {selected.length > 100 && <p role="alert">{ru ? 'Выберите до 100 ответов за раз.' : 'Select up to 100 replies.'}</p>}
          {confirm && <Button type="button" variant="ghost" className="min-h-11 font-normal" disabled={busy} onClick={() => setConfirm(false)}>{ru ? 'Назад' : 'Back'}</Button>}
          <Button type="button" className="h-auto min-h-11 whitespace-normal font-normal" disabled={busy || !selected.length || selected.length > 100}
            onClick={async () => {
              if (!confirm) { setConfirm(true); return; }
              if (!version) return;
              if (!await onPublish(selected, version, access || batch.pending_access ? undefined : choice)) return;
              setOpen(false);
              setConfirm(false);
              setSelected([]);
            }}>
            {confirm ? (ru ? 'Поручить публикацию' : 'Request publication') : action}{selected.length > 0 && (count > 1 || remaining === undefined) && ` · ${selected.length}`}
          </Button>
        </div>}
  </>;
  if (inline) return <div className="flex min-h-0 flex-1 flex-col gap-2">
    {requested && <p role="status" className="text-sm">{ru ? 'Поручение на публикацию уже есть. Тексты можно скопировать.' : 'Publication requested. You can still copy the drafts.'}</p>}
    {body}
  </div>;
  return <section className={featured ? workCard : 'mt-4 space-y-2 border-t border-border pt-4 text-sm'}>
    {featured && <>
      <WorkMark icon={MessageCircle} />
      <WorkLabel>{ru ? 'Следующий шаг · Ответы на отзывы' : 'Next step · Review replies'}</WorkLabel>
    </>}
    <h3 className={featured ? workTitle + ' [@container(min-width:38rem)]:pr-52' : 'text-base font-normal'}>{recurring && allRemaining ? title : remaining !== undefined && ru
      ? `Без ответа · ${counted(remaining, 'отзыв', 'отзыва', 'отзывов')}`
      : remaining !== undefined ? `Unanswered reviews · ${remaining}` : title}</h3>
    <p role="status" className={featured ? "leading-relaxed [@container(min-width:38rem)]:pr-52" : "text-muted-foreground"}>{pending
      ? (ru ? 'Эти ответы уже можно копировать. Остальные дописываем.' : 'You can copy these while we finish the others.')
      : requested
      ? (ru ? 'Поручение на публикацию уже есть. Тексты можно скопировать.' : 'Publication requested. You can still copy the drafts.')
      : recurring && allRemaining
      ? (ru ? 'Проверьте текст. Вы сами решаете, что опубликовать.' : 'Review the drafts and choose what to publish.')
      : remaining !== undefined
      ? (ru ? (allRemaining ? 'Все тексты готовы.' : `Готово · ${counted(count, 'ответ', 'ответа', 'ответов')}.`) + ' Скопируйте их или выберите, какие опубликовать за вас.'
        : `${count} drafts ready. Copy them or choose which ones to publish.`)
      : (ru ? 'Скопируйте ответы или выберите, какие из них опубликуем за вас.' : 'Copy the drafts or choose the replies you want us to publish.')}</p>
    {state === 'failed' && <p className="text-muted-foreground">{ru ? 'Часть ответов пока не готова.' : 'Some replies are unavailable.'}</p>}
    <Dialog open={open} onOpenChange={value => {
      if (busy) return;
      setOpen(value);
      if (!value) { setChoice('arrange'); setConfirm(false); setSelected([]); setVersion(undefined); setCopied(''); setManual(''); }
    }}>
      <DialogTrigger asChild><Button type="button" variant={secondary ? 'outline' : 'default'} className="h-auto min-h-11 max-w-full whitespace-normal font-normal">
        {count === 1 && remaining !== undefined ? (ru ? 'Посмотреть ответ' : 'View reply')
          : remaining === undefined || recurring ? (ru ? 'Посмотреть ответы' : 'View replies')
          : allRemaining && count > 1 ? (ru ? `Посмотреть остальные ${count}` : `View remaining ${count}`)
          : ru ? 'Посмотреть ' + counted(count, 'ответ', 'ответа', 'ответов') : `View drafts · ${count}`}
        {featured && <ArrowRight aria-hidden className="text-warning" />}
      </Button></DialogTrigger>
      <DialogContent closeLabel={ru ? 'Закрыть' : 'Close'} className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-3 overflow-hidden p-4 sm:p-6">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="text-base font-normal">{confirm && remaining !== undefined
            ? count === 1 ? (ru ? 'Подтвердите ответ' : 'Confirm reply')
            : (ru ? 'Подтвердите выбранные ответы' : 'Confirm selected replies') : confirm ? action : title}</DialogTitle>
          <DialogDescription className="break-words">{branch} · {ru ? 'Яндекс Карты' : 'Yandex Maps'}</DialogDescription>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  </section>;
}
