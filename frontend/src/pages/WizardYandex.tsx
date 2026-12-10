import { useLanguage } from '@/i18n/LanguageContext.logic';
import { mapSetupPageCopy } from '@/i18n/mapSetupPageCopy';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardPageHeader, DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';

export default function WizardYandex() {
  const { language } = useLanguage();
  const [title, section, instructions, openChat, nav, week, recommendations] = mapSetupPageCopy[language];
  const [search] = useSearchParams();
  const businessId = search.get('business_id');
  const setupSearch = new URLSearchParams({ setup: '1' });
  const sprintSearch = new URLSearchParams();
  if (businessId) {
    setupSearch.set('business_id', businessId);
    sprintSearch.set('business_id', businessId);
  }
  if (search.has('lang')) {
    setupSearch.set('lang', language);
    sprintSearch.set('lang', language);
  }
  const sprintHref = sprintSearch.size ? `/sprint?${sprintSearch}` : '/sprint';
  const recommendationsHref = sprintSearch.size ? `/card-recs?${sprintSearch}` : '/card-recs';

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title={title} />
      <DashboardSection title={section}>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          {instructions}
        </p>
        <Button className="mt-4" asChild><Link to={`/dashboard/operator?${setupSearch}`}>{openChat}</Link></Button>
      </DashboardSection>
      <nav aria-label={nav} className="flex flex-wrap gap-x-6 gap-y-2">
        <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" to={sprintHref}>{week}</Link>
        <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" to={recommendationsHref}>{recommendations}</Link>
      </nav>
    </main>
  );
}
