import { Check, ChevronRight, RussianRuble, Sparkle, type LucideIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';

export function PriceTag({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <g transform="rotate(15 32 32)">
      <path d="M12 30 24 10a10 10 0 0 1 16 0l12 20v24a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5Z" className="fill-card" />
      <circle cx="32" cy="15" r="3.5" />
      <path d="M22 47h20M22 52h17" />
    </g>
    <RussianRuble x="21" y="25" width="20" height="20" strokeWidth={1.8} />
  </svg>;
}

export function WorkMark({ icon: SymbolIcon, tilted }: { icon: LucideIcon | typeof PriceTag; tilted?: boolean }) {
  const grid = useId();
  return <div aria-hidden className="pointer-events-none absolute right-4 top-1/2 hidden w-56 -translate-y-1/2 place-items-center [@container(min-width:38rem)]:grid">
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
    <SymbolIcon strokeWidth={1} className={SymbolIcon === PriceTag ? 'absolute size-20' : tilted ? 'absolute size-16 -rotate-12' : 'absolute size-14'} />
  </div>;
}

export function WorkCheck() {
  return <span aria-hidden className="relative grid size-9 shrink-0 place-items-center rounded-full bg-warning/10 sm:size-11">
    <svg className="absolute inset-0 size-full" viewBox="0 0 44 44" fill="none" strokeWidth="1.5">
      <circle cx="22" cy="22" r="20" className="stroke-border" />
      <path d="M2 22A20 20 0 0 1 36 7.7" className="stroke-warning" />
      <circle cx="36" cy="7.7" r="2.5" className="fill-warning" />
    </svg>
    <Check className="size-5" />
  </span>;
}

export function WorkRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return <details className="group/row min-w-0 border-t border-border text-sm">
    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-sm px-2 py-2 text-foreground hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
      <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
      {label}
      <ChevronRight aria-hidden className="ml-auto size-4 shrink-0 text-muted-foreground group-open/row:rotate-90" />
    </summary>
    <div className="pb-4">{children}</div>
  </details>;
}

export const workTitle = 'text-balance text-xl font-normal leading-tight tracking-tight text-foreground [@container(min-width:18rem)]:text-2xl [@container(min-width:38rem)]:text-3xl';
export const workCard = 'relative isolate min-w-0 space-y-4 overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm [container-type:inline-size] sm:p-8';
export const workBody = 'space-y-4 [overflow-wrap:anywhere] [@container(min-width:38rem)]:pr-52';

export function WorkLabel({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-2 text-sm text-muted-foreground">
    <Sparkle aria-hidden className="size-4 shrink-0 text-warning" />{children}
  </p>;
}
