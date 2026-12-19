import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useInitialBusinessSetup } from '@/components/initial-setup/useInitialBusinessSetup';
import { counted } from '@/components/initial-setup/SetupRunProgress';
import { nextPriceItem } from './listingNextStep';

type Duration = { key: string; source: string; name: string; minutes: [number, number]; choice: number | 'later' | null };
type DecisionChoice = 'merge' | 'keep' | 'later' | 'price' | 'confirm';
type Decision = {
  source: string; names: string[]; choice: DecisionChoice | null; amount?: string;
  price?: string; kind: 'duplicate' | 'price'; title?: string; description?: string;
  conflicting?: boolean; suggestion?: string; origin?: 'map' | 'website';
};
type Issue = Decision | Duration;
export type PriceQuality = {
  duplicates: string[][]; prices: string[]; missing: string[]; search_titles: string[];
  durations: Duration[]; decisions?: Decision[];
};
type Props = { business: string; quality: PriceQuality; ru: boolean; onChanged: () => void; quiet?: boolean };

function timeLabel(minutes: number, ru: boolean) {
  if (minutes % 60) return ru ? counted(minutes, 'минута', 'минуты', 'минут') : minutes + ' min';
  return ru ? counted(minutes / 60, 'час', 'часа', 'часов') : minutes / 60 + ' h';
}

function decisionLabel(item: Decision, ru: boolean) {
  if (!item.choice) return ru ? 'Ждёт решения' : 'Pending';
  if (item.choice === 'later') return ru ? 'Отложено' : 'Deferred';
  if (item.choice === 'merge') return ru ? 'Объединить в «' + item.title + '»' : 'Combine into ' + item.title;
  if (item.choice === 'keep') return ru ? 'Оставить отдельно' : 'Keep separate';
  return item.choice === 'confirm' ? (ru ? item.price + ' · подтверждено' : 'Price confirmed') : item.price + ' → ' + item.amount;
}

const buttonStyle = 'min-h-11 h-auto whitespace-normal font-normal';

function PriceQuestion({ item, ru, busy, answer }: {
  item: Issue; ru: boolean; busy: boolean;
  answer: (choice: DecisionChoice | number, amount?: string) => void;
}) {
  const [amount, setAmount] = useState('kind' in item ? item.amount || item.suggestion || '' : '');
  const errorId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const later = <Button type="button" variant="ghost" disabled={busy} className={buttonStyle}
    onClick={() => answer('later')}>{ru ? 'Уточню позже' : 'Decide later'}</Button>;
  if ('minutes' in item) return <>
    <h4 className="text-lg font-normal leading-snug tracking-tight">{ru ? 'Сколько длится ' + item.name.toLocaleLowerCase('ru') + '?' : 'How long is ' + item.name + '?'}</h4>
    <p className="text-sm text-muted-foreground">{ru
      ? 'В описании — ' + timeLabel(item.minutes[0], ru) + ', в поле времени — ' + timeLabel(item.minutes[1], ru) + '.'
      : 'The description says ' + timeLabel(item.minutes[0], ru) + ', the time field says ' + timeLabel(item.minutes[1], ru) + '.'}</p>
    <div className="flex flex-wrap gap-2">{item.minutes.map(value =>
      <Button key={value} type="button" variant="outline" disabled={busy} className={buttonStyle}
        onClick={() => answer(value)}>{timeLabel(value, ru)}</Button>)}{later}</div>
  </>;
  if (item.kind === 'duplicate') return <>
    <h4 className="text-lg font-normal leading-snug tracking-tight">{ru ? 'Это одна и та же услуга?' : 'Are these the same service?'}</h4>
    <ul className="space-y-1 text-muted-foreground">{item.names.map((name, i) => <li key={i}>{name}</li>)}</ul>
    <div className="border-l-2 border-border pl-3">
      <p>{ru ? 'Если объединить, в черновике будет «' + item.title + '»' : 'Suggested listing · ' + item.title}</p>
      <p className="text-sm">{item.description}</p>
    </div>
    <p className="text-sm text-muted-foreground">{ru
      ? 'Описания совпадают. Если названия рассчитаны на разные поисковые запросы, оставьте услуги отдельно.'
      : 'The descriptions match. Keep both listings if their titles target different searches.'}</p>
    <div className="flex flex-wrap gap-2">
      <Button type="button" className={buttonStyle} disabled={busy} onClick={() => answer('keep')}>{ru ? 'Оставить отдельно' : 'Keep separate'}</Button>
      <Button type="button" className={buttonStyle} variant="outline" disabled={busy} onClick={() => answer('merge')}>{ru ? 'Объединить в черновике' : 'Combine in draft'}</Button>
      {later}
    </div>
  </>;
  const submitPrice = () => {
    if (!amount.trim() || busy) return;
    const text = amount.trim().replace(/\s+/g, ' ');
    const match = /^(?:от )?([1-9]\d{0,7}|[1-9]\d{0,2}(?: \d{3}){1,2})(?:[.,](\d{1,2}))?(?: ?(?:₽|руб\.?|RUB))?$/i.exec(text);
    if (!match || match[1].replaceAll(' ', '').length > 8 || (match[1] === '1' && (!match[2] || /^00?$/.test(match[2])))) {
      setError(ru ? 'Введите стоимость в рублях или подтвердите цену 1 ₽ отдельно.' : 'Enter a price or confirm ₽1 separately.');
      input.current?.focus();
      return;
    }
    answer('price', text);
  };
  return <form className="space-y-3" onSubmit={event => { event.preventDefault(); submitPrice(); }}>
    <h4 className="text-lg font-normal leading-snug tracking-tight">{item.names[0]}</h4>
    <p>{ru ? 'В прайсе указано ' : 'Listed price · '}{item.price}</p>
    <p className="text-sm text-muted-foreground">{item.suggestion
      ? (ru ? (item.origin === 'website' ? 'На сайте нашли ' : 'В другой карточке нашли ') : 'Another source lists ') + item.suggestion + (ru ? '. Проверьте сумму.' : '. Check the amount.')
      : item.conflicting ? (ru ? 'Цены в источниках различаются. Уточните стоимость.' : 'Sources disagree. Check the price.')
      : (ru ? 'В сохранённых данных филиала другой цены не нашли.' : 'No other price found in this branch’s saved data.')}</p>
    <label className="block space-y-1">
      <span>{ru ? 'Стоимость в рублях' : 'Price in rubles'}</span>
      <Input ref={input} aria-invalid={!!error} aria-describedby={error ? errorId : undefined}
        className="min-h-11 max-w-xs bg-background text-base md:text-sm" value={amount} disabled={busy} maxLength={32}
        placeholder={ru ? 'Например, 2500 или от 2500' : 'Example: 2500'} onChange={e => { setError(''); setAmount(e.target.value); }} />
    </label>
    {error && <p role="alert" id={errorId} className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="submit" className={buttonStyle} disabled={busy || !amount.trim()}>{ru ? 'Сохранить цену в черновике' : 'Save draft price'}</Button>
      <Button type="button" className={buttonStyle} variant="outline" disabled={busy} onClick={() => answer('confirm')}>{ru ? 'Оставить ' + item.price : 'Keep ' + item.price}</Button>
      {later}
    </div>
  </form>;
}

export function PriceListQuality(props: Props) {
  const all = [...(props.quality.decisions || []), ...props.quality.durations];
  const version = all.map(item => [item.source, item.choice, 'amount' in item && item.amount].join(':')).join('|');
  const focusNext = useRef('');
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusNext.current === props.business) panel.current?.focus();
    focusNext.current = '';
  }, [props.business, version]);
  return <div tabIndex={-1} ref={panel} className="scroll-mt-24 rounded-xl focus-visible:ring-1 focus-visible:ring-ring">
    <PriceReview key={props.business + version} {...props} items={all} afterSave={() => { focusNext.current = props.business; }} />
  </div>;
}

function PriceReview({ business, quality, ru, onChanged, items, quiet, afterSave }: Props & { items: Issue[]; afterSave: () => void }) {
  const { duplicates, prices, durations, missing, search_titles: searches, decisions = [] } = quality;
  const [editing, setEditing] = useState('');
  const [showList, setShowList] = useState(false);
  const currentQuestion = useRef<HTMLDivElement>(null);
  const setup = useInitialBusinessSetup(business, items.length > 0);
  const question = items.find(item => item.source === editing) || (!quiet ? nextPriceItem(quality) : undefined);
  const remaining = items.filter(item => item.choice === null).length;
  const deferred = items.find(item => 'kind' in item && item.kind === 'price' && item.choice === 'later')
    ?? items.find(item => item.choice === 'later');
  const answered = items.filter(item => item.choice !== null && item.choice !== 'later').length;
  const summary = [
    duplicates.length > 0 && (ru ? 'Возможные дубли — ' + (duplicates.every(group => group.length === 2)
      ? counted(duplicates.length, 'пара', 'пары', 'пар') : counted(duplicates.length, 'группа', 'группы', 'групп'))
      : 'Possible duplicate groups — ' + duplicates.length),
    prices.length > 0 && (ru ? counted(prices.length, 'цена', 'цены', 'цен') + ' по 1 ₽' : 'Prices of ₽1 — ' + prices.length),
  ].filter(Boolean).join(' · ');
  const choose = async (item: Issue, choice: DecisionChoice | number, amount?: string) => {
    const saved = await setup.send('minutes' in item
      ? { action: 'service_duration', key: item.key, source: item.source, choice }
      : { action: 'price_decision', source: item.source, choice, amount });
    if (saved) { afterSave(); setEditing(''); setShowList(false); }
    onChanged();
  };
  const edit = (item: Issue) => {
    setEditing(item.source); setShowList(false);
    requestAnimationFrame(() => currentQuestion.current?.focus());
  };
  const canEdit = setup.canEdit && setup.state && !setup.state.seo_dirty && !setup.state.saved;
  const action = (item: Issue) => canEdit && <Button type="button" variant="link" className="min-h-11 px-0 font-normal"
    disabled={setup.busy} onClick={() => edit(item)}>
    {ru ? item.choice === 'later' || item.choice === null ? 'Уточнить' : 'Изменить' : 'Edit'}
  </Button>;
  return <section aria-label={ru ? 'Проверка прайса' : 'Price list review'} className="min-w-0 space-y-2 border-t border-border pt-2">
    {(summary || missing.length > 0 || searches.length > 0) && <details className="group" open={showList} onToggle={event => setShowList(event.currentTarget.open)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 text-foreground hover:underline [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
        <span className="text-pretty">{summary || (ru ? 'Что уточнить в прайсе' : 'Check these listings')}</span>
      </summary>
      <div className="space-y-3 border-l-2 border-border pl-3 text-sm">
        {decisions.length > 0 && <ul className="divide-y divide-border">{decisions.map(item =>
          <li key={item.source} className="flex flex-wrap items-center justify-between gap-x-3 py-2">
            <div><p>{item.names.join(' · ')}</p><p className="text-muted-foreground">{decisionLabel(item, ru)}</p></div>
            {action(item)}
          </li>)}</ul>}
        {duplicates.filter(group => !decisions.some(d => d.kind === 'duplicate' && d.names.join('|') === group.join('|'))).map((group, i) => <p key={i}>{group.join(' · ')}</p>)}
        {prices.filter(name => !decisions.some(d => d.kind === 'price' && d.names.includes(name))).map((name,i) => <p key={i}>{name}</p>)}
        {missing.length > 0 && <div><p>{ru ? 'Нет описания' : 'No description'}</p><p className="text-muted-foreground">{missing.join(' · ')}</p></div>}
        {searches.length > 0 && <div><p>{ru ? 'Названия похожи на поисковые запросы. Проверьте, есть ли у них отдельный тариф.' : 'These names look like searches. Check for a separate rate.'}</p>
          <p className="text-muted-foreground">{searches.join(' · ')}</p></div>}
      </div>
    </details>}
    {decisions.length > 0 && <p role="status" className="text-sm text-muted-foreground">
      {ru ? 'Решено ' + answered + ' из ' + items.length : 'Draft decisions · ' + answered + '/' + items.length}
      {items.length - answered - remaining > 0 && (ru ? ' · Отложено ' : ' · Deferred · ') + (items.length - answered - remaining)}
    </p>}
    {!question && !quiet && deferred && canEdit && decisions.length > 0 &&
      <Button variant="outline" type="button" className={buttonStyle} disabled={setup.busy}
        onClick={() => edit(deferred)}>{ru ? 'Вернуться к отложенным' : 'Review deferred items'}</Button>}
    {question && <div ref={currentQuestion} tabIndex={-1} className="scroll-mt-24 space-y-3 border-t border-border pt-4">
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-warning" />
        {ru ? 'Только для черновика · На картах ничего не изменится' : 'Draft only · Listings will not change'}
      </p>
      {canEdit ? <PriceQuestion key={question.source} item={question} ru={ru} busy={setup.busy} answer={(choice, amount) => void choose(question, choice, amount)} />
        : !setup.error && <p className="text-muted-foreground" role="status">{setup.loading
          ? (ru ? 'Проверяем доступ…' : 'Checking access…')
          : (ru ? 'Для ответа нужен доступ к настройкам филиала.' : 'Branch settings access is required.')}</p>}
      {editing && <Button variant="ghost" type="button" disabled={setup.busy} className={buttonStyle} onClick={() => setEditing('')}>{ru ? 'Отмена' : 'Cancel'}</Button>}
    </div>}
    {durations.filter(item => item.source !== question?.source && (!decisions.length || !question)).map(item =>
      <div key={item.source} className="flex flex-wrap items-center gap-x-2">
        <span role="status">{item.name} · {typeof item.choice === 'number'
          ? timeLabel(item.choice, ru) + (ru ? ' в черновике' : ' in the draft')
          : item.choice === null ? (ru ? 'уточнить длительность' : 'check duration') : (ru ? 'время уточним позже' : 'duration deferred')}</span>
        {action(item)}
      </div>)}
    {!question && decisions.some(item => item.choice === 'price' || item.choice === 'merge') &&
      <p className="text-sm text-muted-foreground">{ru ? 'Сохранили ваши решения в черновике. Прайс на картах не меняли.' : 'Saved your decisions in the draft. Listings are unchanged.'}</p>}
    {setup.busy && <p role="status">{ru ? 'Сохраняем ответ…' : 'Saving…'}</p>}
    {setup.error && <div role="alert">{setup.error}
      <Button type="button" variant="link" className={buttonStyle} onClick={() => { void setup.refresh(); onChanged(); }}>{ru ? 'Обновить' : 'Refresh'}</Button>
    </div>}
  </section>;
}
