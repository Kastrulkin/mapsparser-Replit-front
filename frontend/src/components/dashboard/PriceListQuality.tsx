import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInitialBusinessSetup } from '@/components/initial-setup/useInitialBusinessSetup';
import { counted } from '@/components/initial-setup/SetupRunProgress';

type Choice = number | 'later';
type Duration = { key: string; source: string; name: string; minutes: [number, number]; choice: Choice | null };
export type PriceQuality = {
  duplicates: string[][];
  prices: string[];
  missing: string[];
  search_titles: string[];
  durations: Duration[];
};

function timeLabel(minutes: number, ru: boolean) {
  if (minutes % 60) return ru ? counted(minutes, 'минута', 'минуты', 'минут') : minutes + ' min';
  return ru ? counted(minutes / 60, 'час', 'часа', 'часов') : minutes / 60 + ' h';
}

export function PriceListQuality({ business, quality, ru, onChanged }: {
  business: string; quality: PriceQuality; ru: boolean; onChanged: () => void;
}) {
  const { duplicates, prices, durations, missing, search_titles: searches } = quality;
  const setup = useInitialBusinessSetup(business, durations.length > 0);
  const [editing, setEditing] = useState('');
  const summary = [
    duplicates.length > 0 && (ru ? 'Возможные дубли — ' + (duplicates.every(group => group.length === 2)
      ? counted(duplicates.length, 'пара', 'пары', 'пар') : counted(duplicates.length, 'группа', 'группы', 'групп'))
      : 'Possible duplicate groups — ' + duplicates.length),
    prices.length > 0 && (ru ? counted(prices.length, 'цена', 'цены', 'цен') + ' по 1 ₽' : 'Prices of ₽1 — ' + prices.length),
  ].filter(Boolean).join(' · ');
  const question = durations.find(item => item.source === editing) ?? durations.find(item => item.choice === null);
  const choose = async (item: Duration, choice: Choice) => {
    const saved = await setup.send({ action: 'service_duration', key: item.key, source: item.source, choice });
    if (saved) setEditing('');
    onChanged();
  };

  return <section aria-label={ru ? 'Проверка прайса' : 'Price list review'} className="min-w-0 space-y-2 border-t border-border pt-2">
    {(summary || missing.length > 0 || searches.length > 0) && <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 text-foreground hover:underline [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
        <span className="text-balance">{summary || (ru ? 'Что уточнить в прайсе' : 'Check these listings')}</span>
      </summary>
      <div className="space-y-3 border-l-2 border-border pl-3 text-sm">
        {duplicates.length > 0 && <div>
          <p>{ru ? 'Описания совпадают. Сохранили все позиции.' : 'Descriptions match. All entries were kept.'}</p>
          <ul className="divide-y divide-border">{duplicates.map(group =>
            <li className="py-2" key={group.join('|')}>{group.join(' · ')}</li>)}</ul>
        </div>}
        {prices.length > 0 && <div>
          <p>{ru ? 'В прайсе указана цена 1 ₽. Стоит сверить её с тарифами. Суммы оставили как есть.' : 'The listed price is ₽1. Check it against your rates. We left the amounts unchanged.'}</p>
          <ul className="list-disc pl-5">{prices.map(name => <li key={name}>{name}</li>)}</ul>
        </div>}
        {missing.length > 0 && <div><p>{ru ? 'Нет описания' : 'No description'}</p><p className="text-muted-foreground">{missing.join(' · ')}</p></div>}
        {searches.length > 0 && <div><p>{ru ? 'Названия похожи на поисковые запросы. Проверьте, есть ли у них отдельный тариф.' : 'These names look like searches. Check whether each has a separate rate.'}</p>
          <p className="text-muted-foreground">{searches.join(' · ')}</p></div>}
      </div>
    </details>}
    {question && <div className="space-y-2 rounded-xl bg-muted/50 p-3">
      <p className="flex items-center gap-2 text-base font-normal"><span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-warning" />{ru ? 'Сколько длится ' + question.name.toLocaleLowerCase('ru') + '?' : 'How long is ' + question.name + '?'}</p>
      <p className="text-pretty text-sm text-muted-foreground">{ru
        ? 'В описании — ' + timeLabel(question.minutes[0], ru) + ', в поле времени — ' + timeLabel(question.minutes[1], ru) + '. Ответ изменит только черновик.'
        : 'The description says ' + timeLabel(question.minutes[0], ru) + ', the time field says ' + timeLabel(question.minutes[1], ru) + '. Only the draft will change.'}</p>
      {setup.canEdit && setup.state && !setup.state.seo_dirty ? <div className="flex flex-wrap gap-2">
        {question.minutes.map(value => <Button key={value} type="button" variant="outline" disabled={setup.busy}
          className="min-h-11 font-normal" onClick={() => void choose(question, value)}>{timeLabel(value, ru)}</Button>)}
        <Button type="button" variant="ghost" disabled={setup.busy} className="min-h-11 font-normal" onClick={() => void choose(question, 'later')}>
          {ru ? 'Уточню позже' : 'Decide later'}
        </Button>
      </div> : !setup.error && <p className="text-muted-foreground" role="status">{setup.loading
        ? (ru ? 'Проверяем доступ…' : 'Checking access…')
        : (ru ? 'Для ответа нужен доступ к настройкам филиала.' : 'Branch settings access is required.')}</p>}
    </div>}
    {durations.filter(item => item.choice !== null && item.source !== question?.source).map(item =>
      <div key={item.source} className="flex flex-wrap items-center gap-x-2">
        <span role="status">{item.name} · {typeof item.choice === 'number'
          ? timeLabel(item.choice, ru) + (ru ? ' в черновике' : ' in the draft')
          : (ru ? 'время уточним позже' : 'duration deferred')}</span>
        {setup.canEdit && <Button variant="link" className="min-h-11 px-0 font-normal" type="button" disabled={setup.busy}
          onClick={() => setEditing(item.source)}>{ru ? item.choice === 'later' ? 'Уточнить' : 'Изменить' : 'Edit'}</Button>}
      </div>)}
    {setup.busy && <p role="status">{ru ? 'Сохраняем ответ…' : 'Saving…'}</p>}
    {setup.error && <div role="alert">{setup.error}
      <Button type="button" variant="link" className="min-h-11 font-normal" onClick={() => { void setup.refresh(); onChanged(); }}>{ru ? 'Обновить' : 'Refresh'}</Button>
    </div>}
  </section>;
}
