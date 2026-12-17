import { useState } from 'react';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { ServiceChangeReason, type ServiceExplanation } from '@/components/initial-setup/ServiceChangeReason';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type ServiceLine = ServiceExplanation & {
  id: string; name: string; proposed?: string; before: string; after: string;
  price_before?: string; price_after?: string; minutes?: number; category?: string;
  merged_names?: string[]; separate?: boolean; price_confirmed?: boolean; changed?: boolean;
};

export type ServicePriceSummary = {
  blocked?: boolean; original: number; total: number; pending: number; edits: number;
  merges: number; kept: number; prices: number; corrected: number; durations: number; changed: number;
};

export function PriceSummary({ plan, ru }: { plan: ServicePriceSummary; ru: boolean }) {
  if (plan.blocked) return <p role="status" className="text-sm text-muted-foreground">{ru
    ? 'Есть неоднозначные позиции. Проверьте услуги и решения по дублям перед согласованием.'
    : 'Some items are ambiguous. Review the service details and duplicate decisions before approval.'}</p>;
  const counts = [
    [ru ? 'Названия и описания' : 'Names and descriptions', plan.edits],
    [ru ? 'Групп к объединению' : 'Groups to merge', plan.merges],
    [ru ? 'Оставить раздельно' : 'Groups kept separate', plan.kept],
    [ru ? 'Новые цены' : 'Prices to change', plan.corrected],
    [ru ? 'Цены без изменений' : 'Prices confirmed', plan.prices - plan.corrected],
    [ru ? 'Уточнили длительность' : 'Durations clarified', plan.durations],
  ].filter(([, count]) => count);
  return <div className="space-y-2 text-sm">
    <p className="text-muted-foreground">{ru
      ? 'Проверили ' + counted(plan.original, 'услугу', 'услуги', 'услуг') + '. В итоговом прайсе ' + counted(plan.total, 'позиция', 'позиции', 'позиций') + '.'
      : 'Checked ' + plan.original + ' services · Final price list · ' + plan.total}</p>
    <dl className="grid gap-x-8 sm:grid-cols-2">
      {counts.map(([label, value]) => <div key={label} className="flex justify-between gap-2 border-b border-border/60 py-1.5">
        <dt>{label}</dt><dd className="tabular-nums">{value}</dd>
      </div>)}
    </dl>
  </div>;
}

function decision(line: ServiceLine) {
  return Boolean(line.merged_names || line.separate || line.price_confirmed || line.minutes);
}

export function PricePreview({ lines, ru, verified }: { lines: ServiceLine[]; ru: boolean; verified?: boolean }) {
  const [search, setSearch] = useState('');
  const [onlyDecisions, setOnlyDecisions] = useState(false);
  const term = search.trim().toLocaleLowerCase();
  const visible = lines.filter(line => (!onlyDecisions || decision(line))
    && [line.name, line.proposed, line.category, line.price_after, ...line.merged_names || []]
      .some(text => text?.toLocaleLowerCase().includes(term)));
  const rank = (line: ServiceLine) => line.merged_names ? 0 : line.price_confirmed ? 1 : line.minutes ? 2 : line.separate ? 3 : line.changed ? 4 : 5;
  visible.sort((a, b) => rank(a) - rank(b));
  return <section aria-label={ru ? 'Итоговый прайс' : 'Final price list'} className="min-w-0 space-y-2 text-sm">
    <div className="flex flex-wrap items-center gap-2">
      <Input type="search" value={search} onChange={event => setSearch(event.target.value)}
        aria-label={ru ? 'Найти услугу' : 'Find a service'} placeholder={ru ? 'Найти услугу' : 'Find a service'}
        className="h-11 min-w-0 flex-1 basis-44" />
      <Button type="button" className="min-h-11 font-normal" variant={onlyDecisions ? 'secondary' : 'outline'}
        aria-pressed={onlyDecisions} onClick={() => setOnlyDecisions(value => !value)}>
        {ru ? 'Только мои решения' : 'My decisions only'}
      </Button>
    </div>
    <p role="status" className="text-xs tabular-nums text-muted-foreground">{ru ? 'Показано ' + visible.length + ' из ' + lines.length : visible.length + ' of ' + lines.length}</p>
    <ul className="divide-y divide-border">{visible.map(line => <li key={line.id} className="space-y-2 break-words py-3">
      <h4 className="text-base font-normal">{line.proposed || line.name}</h4>
      {line.merged_names && <p>{verified ? (ru ? 'Объединили услуги' : 'Merged services') : (ru ? 'Объединить в одну услугу' : 'Combine into one service')} · {line.merged_names.join(' · ')}</p>}
      {line.separate && <p>{verified ? (ru ? 'Оставили отдельно' : 'Kept separate') : (ru ? 'Оставить отдельно' : 'Keep separate')}</p>}
      {line.price_after && <p className="tabular-nums">{ru ? 'Цена' : 'Price'} · {line.price_before !== line.price_after && <>{line.price_before} → </>}{line.price_after}
        {line.price_confirmed && line.price_before === line.price_after && (ru ? ' · подтверждено' : ' · confirmed')}</p>}
      {line.minutes && <p>{ru ? 'Длительность · ' + counted(line.minutes, 'минута', 'минуты', 'минут') : 'Duration · ' + line.minutes + ' min'}</p>}
      {(line.name !== line.proposed || line.before !== line.after) ? <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt className="text-muted-foreground">{ru ? 'При проверке' : 'When checked'}</dt>
          <dd>{line.name !== line.proposed && <p>{line.name}</p>}{line.before || '—'}</dd></div>
        <div><dt className="text-muted-foreground">{verified ? (ru ? 'Сейчас на карте' : 'Now on the listing') : (ru ? 'После обновления' : 'Proposed version')}</dt>
          <dd>{line.name !== line.proposed && <p>{line.proposed}</p>}{line.after || '—'}</dd></div>
      </dl> : <p className="text-muted-foreground">{line.after || (ru ? 'Без описания' : 'No description')}</p>}
      <ServiceChangeReason item={line} ru={ru} />
    </li>)}</ul>
  </section>;
}
