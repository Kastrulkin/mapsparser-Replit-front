import { Link, useOutletContext } from 'react-router-dom';

import { TelegramOpportunityRadar } from '@/components/TelegramOpportunityRadar';
import { TelegramResearchSetup } from '@/components/TelegramResearchSetup';
import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { getDemoWorkspaceCopy } from '@/i18n/demoWorkspaceCopy';

export const TelegramRadarPage = () => {
  const { currentBusinessId, demoMode } = useOutletContext<{ currentBusinessId?: string | null; demoMode?: boolean }>();
  const { language } = useLanguage();
  const copy = getDemoWorkspaceCopy(language).telegram;

  return (
    <div data-tour-target="radar-overview" className="space-y-6 pb-10">
      <DashboardPageHeader
        title={copy.pageTitle}
        description={copy.manualTitle}
        actions={(
          <Button type="button" variant="outline" className="min-h-12 rounded-2xl px-4" asChild>
            <Link to="/dashboard/settings?focus=telegram">{copy.connect}</Link>
          </Button>
        )}
      />

      <TelegramResearchSetup businessId={currentBusinessId || null} mode="sources" demoMode={demoMode} />
      <TelegramOpportunityRadar businessId={currentBusinessId || null} mode="work" demoMode={demoMode} />
    </div>
  );
};
