import { Link, useSearchParams } from 'react-router-dom';
import { DashboardPageHeader, DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';

export default function WizardYandex() {
  const [search] = useSearchParams();
  const businessId = search.get('business_id');
  const setupSearch = new URLSearchParams({ setup: '1' });
  const sprintSearch = new URLSearchParams();
  if (businessId) {
    setupSearch.set('business_id', businessId);
    sprintSearch.set('business_id', businessId);
  }
  const sprintHref = businessId ? `/sprint?${sprintSearch}` : '/sprint';
  const recommendationsHref = businessId ? `/card-recs?${sprintSearch}` : '/card-recs';

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title="Оптимизация карточки" />
      <DashboardSection title="Первичная настройка в чате">
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          Пришлите ссылку на карточку на картах. LocalOS соберёт данные компании, услуги и фото и покажет, что можно улучшить.
        </p>
        <Button className="mt-4" asChild><Link to={`/dashboard/operator?${setupSearch}`}>Открыть настройку в чате</Link></Button>
      </DashboardSection>
      <nav aria-label="Работа с карточкой" className="flex flex-wrap gap-x-6 gap-y-2">
        <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" to={sprintHref}>План на неделю</Link>
        <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" to={recommendationsHref}>Рекомендации по карточке</Link>
      </nav>
    </main>
  );
}
