import { useLanguage } from '@/i18n/LanguageContext.logic';
import { servicePhrasesPageCopy } from '@/i18n/servicePhrasesPageCopy';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardPageHeader, DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';

export default function ServicePhrases() {
  const { language } = useLanguage();
  const [title, examplesHeading, openServices, ...examples] = servicePhrasesPageCopy[language];
  const [search] = useSearchParams();
  const params = new URLSearchParams({ tab: 'services' });
  const businessId = search.get('business_id');
  if (businessId) params.set('business_id', businessId);
  if (search.has('lang')) params.set('lang', language);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title={title} actions={
        <Button asChild><Link to={`/dashboard/card?${params}`}>{openServices}</Link></Button>
      } />
      <DashboardSection title={examplesHeading} contentClassName="py-0">
        <ul className="divide-y divide-border">
          {examples.map(([name, text]) => (
            <li key={name} className="space-y-1 py-4">
              <h3 className="text-sm font-medium text-foreground">{name}</h3>
              <p className="max-w-xl text-sm leading-6 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </DashboardSection>
    </main>
  );
}
