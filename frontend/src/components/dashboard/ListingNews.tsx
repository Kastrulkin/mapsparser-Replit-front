import { Newspaper, Scissors } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WorkMark } from './TodayWork';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

function newsParts(text: string) {
  const [first, ...lines] = text.trim().split(/\r?\n/);
  const body = lines.join('\n').trim();
  if (!body || first.length > 120) return { title: '', body: text.trim() };
  return { title: first.trim(), body };
}

export function ListingNews({ preview, ru, compact, inChat }: { preview: string; ru: boolean; compact: boolean; inChat: boolean }) {
  const { title, body } = newsParts(preview);
  const haircut = /стрижк|стрижек|haircut/i.test(title);
  return <>
    {!compact && <WorkMark icon={haircut ? Scissors : Newspaper} tilted={haircut} />}
    <div className={cn('[overflow-wrap:anywhere]', inChat ? 'space-y-1' : 'space-y-3', !compact && '[@container(min-width:38rem)]:pr-52')}>
      <h3 className={compact ? 'text-balance text-lg font-normal leading-snug tracking-tight'
        : 'max-w-xl text-balance text-xl font-normal leading-tight tracking-tight text-slate-950 dark:text-foreground [@container(min-width:18rem)]:text-2xl [@container(min-width:38rem)]:text-3xl'}>
        {title || (ru ? 'Черновик новости' : 'Draft post')}
      </h3>
      <p className={inChat ? 'line-clamp-2 max-w-lg text-sm leading-5' : 'line-clamp-3 max-w-lg text-pretty text-sm leading-5 [@container(min-width:18rem)]:text-base [@container(min-width:18rem)]:leading-relaxed'}>{body.split('\n')[0]}</p>
    </div>
  </>;
}

export function NewsPreview({ text, fallback, ru }: { text: string; fallback: string; ru: boolean }) {
  const { title, body } = newsParts(text);
  return <>
    <DialogHeader className="space-y-3 pr-6 text-left [overflow-wrap:anywhere]">
      <DialogDescription>{ru ? 'Черновик · Яндекс Карты' : 'Draft · Yandex Maps'}</DialogDescription>
      <DialogTitle className="text-balance text-2xl font-normal leading-tight tracking-tight">
        {title || fallback}
      </DialogTitle>
    </DialogHeader>
    <p className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">{body}</p>
  </>;
}
