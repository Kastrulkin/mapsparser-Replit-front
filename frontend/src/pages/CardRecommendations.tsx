import { useLanguage } from '@/i18n/LanguageContext.logic';
import { cardRecommendationsCopy } from '@/i18n/cardRecommendationsCopy';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardPageHeader, DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';

export default function CardRecommendations() {
  const { language } = useLanguage();
  const [title, sectionTitle, openCard, ...recommendations] = cardRecommendationsCopy[language];
  const [search] = useSearchParams();
  const businessId = search.get('business_id');
  const params = new URLSearchParams();
  if (businessId) params.set('business_id', businessId);
  if (search.has('lang')) params.set('lang', language);
  const cardHref = params.size ? `/dashboard/card?${params}` : '/dashboard/card';

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title={title} actions={
        <Button asChild><Link to={cardHref}>{openCard}</Link></Button>
      } />
      <DashboardSection title={sectionTitle} contentClassName="py-0">
        <ul className="divide-y divide-border">
          {recommendations.map(([title, description]) => (
            <li key={title} className="space-y-1 py-4">
              <h3 className="text-sm font-medium text-foreground">{title}</h3>
              <p className="max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>
            </li>
          ))}
        </ul>
      </DashboardSection>
    </main>
  );
}
