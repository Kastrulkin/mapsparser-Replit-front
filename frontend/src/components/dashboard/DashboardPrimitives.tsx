import React from 'react';
import './WorkSurface.css';
import { LucideIcon } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type DashboardPageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  className?: string;
};

export const DashboardPageHeader: React.FC<DashboardPageHeaderProps> = ({
  eyebrow,
  title,
  description,
  icon: Icon,
  actions,
  className,
}) => (
  <header className={cn("localos-work-surface flex min-w-0 flex-wrap items-start justify-between gap-x-5 gap-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5", className)}>
    <div className="min-w-0 flex-1 basis-56">
      {eyebrow ? (
        <div className="mb-1 text-xs text-muted-foreground">
          {eyebrow}
        </div>
      ) : null}
      <div className="flex items-start gap-3">
        {Icon ? (
          <div aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="size-5" />
          </div>
        ) : null}
        <div className="min-w-0 space-y-1">
          <h1 className="text-balance break-words text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-pretty text-sm leading-5 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </div>
    </div>
    {actions ? (
      <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 sm:w-auto">
        {actions}
      </div>
    ) : null}
  </header>
);

export type DashboardMetricItem = {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: 'default' | 'positive' | 'warning';
};

export const DashboardCompactMetricsRow: React.FC<{
  items: DashboardMetricItem[];
  className?: string;
  hintPlacement?: 'inline' | 'tooltip';
}> = ({ items, className, hintPlacement = 'inline' }) => {
  const row = (
    <div className={cn("grid grid-cols-2 gap-3 xl:grid-cols-4", className)}>
      {items.map((item) => {
        const tooltip = hintPlacement === 'tooltip' ? item.hint : undefined;
        const card = (
          <div
            className={cn(
              "rounded-2xl border px-4 py-4 shadow-sm",
              item.tone === 'positive'
                ? "border-success/30 bg-success/10"
                : item.tone === 'warning'
                  ? "border-warning/40 bg-warning/10"
                  : "border-border/80 bg-card/90",
              tooltip && "cursor-help focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            )}
          >
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {item.label}
            </div>
            <div className="mt-2 text-xl font-semibold tabular-nums tracking-tight text-foreground">
              {item.value}
            </div>
            {hintPlacement === 'inline' && item.hint ? (
              <div className="mt-1 text-sm leading-6 text-foreground">
                {item.hint}
              </div>
            ) : null}
          </div>
        );

        return tooltip ? (
          <Tooltip key={item.label}>
            <TooltipTrigger asChild tabIndex={0}>{card}</TooltipTrigger>
            <TooltipContent className="max-w-xs">{tooltip}</TooltipContent>
          </Tooltip>
        ) : <React.Fragment key={item.label}>{card}</React.Fragment>;
      })}
    </div>
  );

  return hintPlacement === 'tooltip' ? <TooltipProvider delayDuration={200}>{row}</TooltipProvider> : row;
};

export const DashboardActionPanel: React.FC<{
  title: string;
  description?: React.ReactNode;
  status?: React.ReactNode;
  actions?: React.ReactNode;
  tone?: 'default' | 'sky' | 'amber' | 'indigo';
  className?: string;
}> = ({ title, description, status, actions, tone = 'default', className }) => {
  const toneClassName =
    tone === 'sky'
      ? "border-border bg-card"
      : tone === 'amber'
        ? "border-warning/40 bg-warning/10"
        : tone === 'indigo'
          ? "border-border bg-card"
          : "border-border/80 bg-card/90";

  return (
    <div className={cn("rounded-2xl border p-4 shadow-sm sm:p-5", toneClassName, className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 lg:basis-96 space-y-2">
          <h2 className="text-lg font-semibold text-foreground">
            {title}
          </h2>
          {description ? (
            <div className="max-w-3xl text-sm leading-7 text-foreground">
              {description}
            </div>
          ) : null}
          {status ? (
            <div className="rounded-2xl bg-card/70 px-4 py-3 text-sm text-foreground ring-1 ring-black/5">
              {status}
            </div>
          ) : null}
        </div>
        {actions ? (
          <div className="flex max-w-full lg:flex-1 lg:basis-96 flex-wrap gap-2 lg:justify-end">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
};

type DashboardSectionProps = {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  dataTourTarget?: string;
};

export const DashboardSection = React.forwardRef<HTMLElement, DashboardSectionProps>(
  ({ title, description, actions, children, className, contentClassName, dataTourTarget }, ref) => (
    <section ref={ref} className={cn("rounded-3xl border border-border/80 bg-card/92 shadow-sm", className)} data-tour-target={dataTourTarget}>
      {(title || description || actions) ? (
        <div className="flex flex-col gap-4 border-b border-border px-4 py-4 sm:px-6 sm:py-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            {title ? (
              <h2 className="text-lg font-medium text-foreground">{title}</h2>
            ) : null}
            {description ? (
              <p className="text-sm leading-6 text-foreground">{description}</p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              {actions}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className={cn("px-4 py-4 sm:px-6 sm:py-5", contentClassName)}>
        {children}
      </div>
    </section>
  ),
);

DashboardSection.displayName = 'DashboardSection';

export const DashboardEmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, description, action, className }) => (
  <div className={cn("rounded-3xl border border-dashed border-border bg-muted/80 px-6 py-10 text-center", className)}>
    <div className="mx-auto max-w-xl space-y-3">
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <p className="text-sm leading-7 text-foreground">{description}</p>
      {action ? (
        <div className="pt-2">{action}</div>
      ) : null}
    </div>
  </div>
);
