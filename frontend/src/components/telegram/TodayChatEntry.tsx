import { useLanguage } from '@/i18n/LanguageContext.logic';
import { todayMobileChatCopy, todayOpenChatCopy } from '@/i18n/todayMobileChatCopy';
import type { FormEvent } from 'react';
import { MessageCircle, Send } from 'lucide-react';

export function TodayChatEntry({ command, setCommand, ask, openChat, onFocus }: {
  command: string;
  setCommand: (value: string) => void;
  ask: (event: FormEvent) => void;
  openChat: () => void;
  onFocus?: () => void;
}) {
  const { language } = useLanguage();
  const [title, example, send] = todayMobileChatCopy[language];
  return <section aria-labelledby="today-chat-title" className="miniapp-panel miniapp-chat-pattern p-3.5 text-card-foreground">
    <div className="flex items-center gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
        <MessageCircle aria-hidden="true" className="size-4" />
      </span>
      <h2 id="today-chat-title" className="min-w-0 flex-1 text-sm font-semibold">{title}</h2>
      <button type="button" onClick={openChat} className="min-h-11 shrink-0 px-1 text-xs font-medium text-card-foreground focus-visible:outline focus-visible:outline-ring">
        {todayOpenChatCopy[language]}
      </button>
    </div>
    <form onSubmit={ask} className="mt-1 flex gap-2">
      <input aria-label={title} onFocus={onFocus} value={command} onChange={(event) => setCommand(event.target.value)} placeholder={example} className="miniapp-bronze-field min-h-12 min-w-0 flex-1 rounded-xl border px-3 text-sm text-foreground placeholder:text-stone-400 focus-visible:outline focus-visible:outline-amber-300" />
      <button aria-label={send} disabled={!command.trim()} className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground ring-1 ring-inset ring-zinc-500 disabled:opacity-50 focus-visible:outline focus-visible:outline-ring"><Send aria-hidden="true" className="size-4" /></button>
    </form>
  </section>;
}
