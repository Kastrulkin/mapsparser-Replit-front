import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { Building2, Mail, Send, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { getPartnershipWorkspaceCopy } from '@/i18n/partnershipWorkspaceCopy';

type PartnershipWorkspaceOverviewProps = {
  workspaceView: string; currentBusinessId?: string | null;
  companyCount?: number; rawLeadCount: number; pipelineLeadCount: number; visibleDraftsCount?: number;
  visibleBatchesCount?: number; visibleReactionsCount?: number; sendCount?: number;
  onWorkspaceChange: (value: string) => void;
  part?: 'header' | 'navigation' | 'both';
};

export function PartnershipWorkspaceOverview({ workspaceView, companyCount, rawLeadCount, pipelineLeadCount,
  visibleDraftsCount, visibleBatchesCount, visibleReactionsCount, sendCount, onWorkspaceChange,
  part = 'both' }: PartnershipWorkspaceOverviewProps) {
  const { language } = useLanguage();
  const copy = getPartnershipWorkspaceCopy(language);
  const stages = [
    { value: 'raw', label: language === 'ru' ? 'Компании' : 'Companies', count: companyCount ?? rawLeadCount + pipelineLeadCount, Icon: Building2 },
    { value: 'drafts', label: copy.drafts, count: visibleDraftsCount, Icon: Mail },
    { value: 'queue', label: copy.sending, count: sendCount ?? visibleBatchesCount, Icon: Send },
    { value: 'sent', label: copy.replies, count: visibleReactionsCount, Icon: MessageSquare },
  ];
  return <>
    {part !== 'navigation' && <DashboardPageHeader title={language === 'ru' ? 'Партнёрства' : copy.title} actions={(
      <div className="flex flex-wrap gap-2" aria-label={language === 'ru' ? 'Дополнительные представления' : 'Additional views'}>
        {[{ value: 'overview', label: copy.overview }, { value: 'analytics', label: copy.report }].map(view =>
          <Button key={view.value} size="sm" variant={workspaceView === view.value ? 'secondary' : 'ghost'} aria-pressed={workspaceView === view.value} onClick={() => onWorkspaceChange(view.value)}>{view.label}</Button>)}
      </div>
    )} />}
    {part !== 'header' && <nav aria-label={language === 'ru' ? 'Этапы аутрича' : 'Outreach stages'} className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1.5 sm:grid-cols-4">
      {stages.map(({ value, label, count, Icon }) => {
        const active = workspaceView === value || value === 'raw' && workspaceView === 'pipeline';
        return <Button key={value} variant={active ? "default" : "ghost"} aria-current={active ? 'page' : undefined} onClick={() => onWorkspaceChange(value)} className={`min-h-11 justify-center gap-2 rounded-lg ${active ? 'shadow-sm' : 'text-muted-foreground'}`}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{label}</span>{count !== undefined && <span className="min-w-[3ch] shrink-0 rounded bg-muted px-1.5 text-center text-xs text-foreground tabular-nums">{count}</span>}
        </Button>;
      })}
    </nav>}
  </>;
}
