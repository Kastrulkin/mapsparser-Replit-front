import type { FormEvent } from 'react';
import { MessageCircle, Send } from 'lucide-react';

export function TodayChatEntry({ command, setCommand, ask, openChat, onFocus }: {
  command: string;
  setCommand: (value: string) => void;
  ask: (event: FormEvent) => void;
  openChat: () => void;
  onFocus?: () => void;
}) {
  return <section aria-labelledby="today-chat-title" className="mt-5 rounded-[22px] border border-border bg-card p-4 text-card-foreground">
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
        <MessageCircle aria-hidden="true" className="size-5" />
      </span>
      <h2 id="today-chat-title" className="min-w-0 flex-1 text-sm font-semibold">Чат с ЛокалОС</h2>
      <button type="button" onClick={openChat} className="min-h-11 shrink-0 px-1 text-xs font-medium text-card-foreground focus-visible:outline focus-visible:outline-ring">
        Открыть чат
      </button>
    </div>
    <form onSubmit={ask} className="mt-3 flex gap-2">
      <input aria-label="Сообщение в чат" onFocus={onFocus} value={command} onChange={(event) => setCommand(event.target.value)} placeholder="Например, подготовь ответы на отзывы" className="min-h-12 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline focus-visible:outline-ring" />
      <button aria-label="Отправить в чат" disabled={!command.trim()} className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground ring-1 ring-inset ring-zinc-500 disabled:opacity-50 focus-visible:outline focus-visible:outline-ring"><Send aria-hidden="true" className="size-4" /></button>
    </form>
  </section>;
}
