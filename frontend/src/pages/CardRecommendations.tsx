import { Link, useSearchParams } from 'react-router-dom';
import { DashboardPageHeader, DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';

const recommendations = [
  { title: 'Обновляйте фото', description: 'Покажите вход, интерьер и примеры работ. Замените снимки, если на них устарели вывеска или обстановка.' },
  { title: 'Публикуйте новости', description: 'Сообщайте об изменениях в графике, новых услугах и предложениях с понятными условиями.' },
  { title: 'Просите отзывы после визита', description: 'Дайте клиентам прямую ссылку на карточку и отвечайте на вопросы и замечания в отзывах.' },
];

export default function CardRecommendations() {
  const [search] = useSearchParams();
  const businessId = search.get('business_id');
  const cardHref = businessId ? `/dashboard/card?${new URLSearchParams({ business_id: businessId })}` : '/dashboard/card';

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title="Рекомендации по карточке" actions={
        <Button asChild><Link to={cardHref}>Открыть карточку компании</Link></Button>
      } />
      <DashboardSection title="Что проверить на картах" contentClassName="py-0">
        <ul className="divide-y divide-border">
          {recommendations.map(({ title, description }) => (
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
