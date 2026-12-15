import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export type ReplyItem = { id: string; text: string; rating: number | null; reply: string };
export type ReplyBatch = {
  state: 'pending' | 'preparing' | 'ready' | 'failed';
  items: ReplyItem[]; version?: string; access?: boolean;
};

export function ListingReplies({ batch, branch, ru, busy, requested, onPublish }: {
  batch: ReplyBatch; branch: string; ru: boolean; busy: boolean; requested: boolean;
  onPublish: (selected: string[], version: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const [manual, setManual] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [version, setVersion] = useState<string>();
  const { items, state, access } = batch;
  const pending = state === 'pending' || state === 'preparing';
  const count = items.length;
  const title = ru ? `Подготовили ${counted(count, 'ответ', 'ответа', 'ответов')} на отзывы` : `Draft replies ready · ${count}`;
  const action = access ? (ru ? 'Поручить публикацию' : 'Request publication')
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
  return <section className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
    <h3 className="text-base font-normal">{title}</h3>
    <p role="status" className="text-muted-foreground">{pending
      ? (ru ? 'Эти ответы уже можно копировать. Остальные дописываем.' : 'You can copy these while we finish the others.')
      : requested
      ? (ru ? 'Поручение на публикацию уже есть. Тексты можно скопировать.' : 'Publication requested. You can still copy the drafts.')
      : (ru ? 'Скопируйте ответы или выберите, какие из них опубликуем за вас.' : 'Copy the drafts or choose the replies you want us to publish.')}</p>
    {state === 'failed' && <p className="text-muted-foreground">{ru ? 'Часть ответов пока не готова.' : 'Some replies are unavailable.'}</p>}
    <Dialog open={open} onOpenChange={value => {
      if (busy) return;
      setOpen(value);
      if (!value) { setConfirm(false); setSelected([]); setVersion(undefined); setCopied(''); setManual(''); }
    }}>
      <DialogTrigger asChild><Button type="button" className="min-h-11 font-normal">
        {ru ? 'Посмотреть ответы' : 'View replies'}
      </Button></DialogTrigger>
      <DialogContent closeLabel={ru ? 'Закрыть' : 'Close'} className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-3 overflow-hidden p-4 sm:p-6">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="text-base font-normal">{confirm ? action : title}</DialogTitle>
          <DialogDescription className="break-words">{branch} · {ru ? 'Яндекс Карты' : 'Yandex Maps'}</DialogDescription>
        </DialogHeader>
        {changed && <p role="alert" className="text-sm text-muted-foreground">{ru ? 'Данные изменились. Откройте ответы снова и проверьте выбор.' : 'Details changed. Reopen replies to review your selection.'}</p>}
        {!confirm && canRequest && <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" className="size-4 accent-foreground" checked={selected.length === count}
            onChange={event => { setVersion(batch.version); setSelected(event.target.checked ? items.map(item => item.id) : []); }} />
          {ru ? 'Выбрать все для публикации' : 'Select all for publication'}
        </label>}
        <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain pr-1 text-sm" key={confirm ? 'confirm' : 'read'}>
          {confirm && <p className="leading-6" role="status">{access
            ? (ru ? 'По последней проверке доступ есть. Перед публикацией ещё раз проверим карточку.' : 'We have access on file. We’ll verify it before publishing.')
            : (ru ? 'Согласуем с вами время и сами запросим доступ. Подтвердите запрос по СМС или звонку Яндекса. Не отправляйте код в Чат. Если доступ уже есть, повторно его не запросим.'
              : 'We’ll agree on a time and request access if needed. Confirm via Yandex SMS or phone call. Never send a code in Chat.')}</p>}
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
          {confirm && <Button type="button" variant="ghost" className="min-h-11 font-normal" disabled={busy} onClick={() => setConfirm(false)}>{ru ? 'Назад' : 'Back'}</Button>}
          <Button type="button" className="h-auto min-h-11 whitespace-normal font-normal" disabled={busy || !selected.length}
            onClick={async () => {
              if (!confirm) { setConfirm(true); return; }
              if (!version) return;
              await onPublish(selected, version);
              setOpen(false);
              setConfirm(false);
              setSelected([]);
            }}>
            {confirm ? (ru ? 'Поручить публикацию' : 'Request publication') : action}{selected.length > 0 && ` · ${selected.length}`}
          </Button>
        </div>}
      </DialogContent>
    </Dialog>
  </section>;
}
