import { MapPin, ScanLine } from 'lucide-react';
import { WorkMark, workBody, workCard } from './TodayWork';
import type { ReactNode } from 'react';

export function WorkStatusPanel({ children, headingId, working = false, featured }: {
  children: ReactNode;
  headingId: string;
  working?: boolean; featured?: boolean;
}) {
  if (featured) return <section aria-labelledby={headingId} className={workCard}>
    <WorkMark icon={working ? ScanLine : MapPin} />
    <div className={workBody}>
      {children}
      {working && <div aria-hidden className="h-0.5 w-20 rounded-full bg-warning motion-safe:animate-pulse" />}
    </div>
  </section>;
  return (
    <section aria-labelledby={headingId} className="relative isolate overflow-hidden rounded-xl border border-border bg-card px-5 py-5 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-foreground/30 via-border to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 -z-10 h-20 w-32 bg-[linear-gradient(to_right,hsl(var(--foreground)/.06)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--foreground)/.06)_1px,transparent_1px)] bg-[size:12px_12px] [mask-image:linear-gradient(225deg,black,transparent_75%)]" />
      {children}
      {working && <div aria-hidden="true" className="mt-4 h-px w-24 bg-gradient-to-r from-muted-foreground/70 to-transparent motion-safe:animate-pulse" />}
    </section>
  );
}
