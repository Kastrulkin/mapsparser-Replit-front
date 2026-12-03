import { Link, useSearchParams } from 'react-router-dom';
import { DashboardPageHeader, DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';

const examples = [
  { name: 'Мужская стрижка', text: 'Обсудим длину и форму стрижки и подскажем, как укладывать волосы дома.' },
  { name: 'Окрашивание', text: 'Подберём оттенок с учётом исходного цвета и обсудим уход после окрашивания.' },
  { name: 'Маникюр', text: 'Подберём форму ногтей и согласуем покрытие перед началом работы.' },
];

export default function ServicePhrases() {
  const [search] = useSearchParams();
  const params = new URLSearchParams({ tab: 'services' });
  const businessId = search.get('business_id');
  if (businessId) params.set('business_id', businessId);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title="Формулировки услуг" actions={
        <Button asChild><Link to={`/dashboard/card?${params}`}>Открыть услуги компании</Link></Button>
      } />
      <DashboardSection title="Примеры описаний" contentClassName="py-0">
        <ul className="divide-y divide-border">
          {examples.map(({ name, text }) => (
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
