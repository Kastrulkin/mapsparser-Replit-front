import { Newspaper, Scissors } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useId } from 'react';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

function NewsMark({ haircut }: { haircut: boolean }) {
  const grid = useId();
  const SymbolIcon = haircut ? Scissors : Newspaper;
  return <div aria-hidden className="pointer-events-none absolute right-0 top-1/2 hidden w-56 -translate-y-1/2 place-items-center [@container(min-width:38rem)]:grid">
    <svg viewBox="0 0 224 224" className="w-full" fill="none" strokeWidth="1.25">
      <defs>
        <pattern id={grid} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" className="fill-muted-foreground/20" />
        </pattern>
      </defs>
      <circle cx="112" cy="112" r="96" fill={`url(#${grid})`} />
      <g className="stroke-border">
        <circle cx="112" cy="112" r="72" />
        <circle cx="112" cy="112" r="54" className="fill-warning/5" />
        <path d="M0 112h58m108 0h58M112 22v36m0 108v36M61 61H29L10 42H0m163 121 29 29h32" />
      </g>
      <g className="stroke-warning">
        <path d="M112 40a72 72 0 0 1 72 72m-72 72a72 72 0 0 1-51-21M163 61h27l20-20h14" />
        <circle cx="184" cy="112" r="3" className="fill-card" />
        <circle cx="61" cy="163" r="3" className="fill-card" />
        <circle cx="163" cy="61" r="3" className="fill-card" />
      </g>
    </svg>
    <SymbolIcon strokeWidth={1} className={haircut ? 'absolute size-16 -rotate-12' : 'absolute size-14'} />
  </div>;
}

function newsParts(text: string) {
  const [first, ...lines] = text.trim().split(/\r?\n/);
  const body = lines.join('\n').trim();
  if (!body || first.length > 120) return { title: '', body: text.trim() };
  return { title: first.trim(), body };
}

export function ListingNews({ preview, ru, compact, inChat }: { preview: string; ru: boolean; compact: boolean; inChat: boolean }) {
  const { title, body } = newsParts(preview);
  return <>
    {!compact && <NewsMark haircut={/стрижк|стрижек|haircut/i.test(title)} />}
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
