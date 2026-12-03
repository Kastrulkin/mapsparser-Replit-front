import { useEffect, useId, useState } from 'react';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type TeamBusiness = { id: string; name: string };
type SearchResults = { businesses: TeamBusiness[]; has_more: boolean };
type SearchState = {
  query: string;
  results: SearchResults | null;
};

export function TeamBusinessPicker({ businessId, businesses, hasMore, selected, onToggle, isRu }: {
  businessId: string;
  businesses: readonly TeamBusiness[];
  hasMore: boolean;
  selected: readonly TeamBusiness[];
  onToggle: (business: TeamBusiness, checked: boolean) => void;
  isRu: boolean;
}) {
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [showSelected, setShowSelected] = useState(false);
  const [search, setSearch] = useState<SearchState | null>(null);
  const [retry, setRetry] = useState(0);
  const term = query.trim();
  const canFilter = hasMore || businesses.length > 1;

  useEffect(() => {
    if (!term || showSelected) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ business_id: businessId, team_business_query: term });
      void newAuth.makeRequest(`/operator/business-management?${params}`, { signal: controller.signal })
        .then((results: SearchResults) => {
          if (!Array.isArray(results.businesses)) throw new Error('Invalid business search results');
          if (!controller.signal.aborted) setSearch({ query: term, results });
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearch({ query: term, results: null });
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [businessId, term, showSelected, retry]);

  const currentSearch = search?.query === term ? search : null;
  const searching = !showSelected && Boolean(term) && !currentSearch;
  const searchError = !showSelected && Boolean(term) && currentSearch?.results === null;
  const visible = showSelected ? selected : term ? currentSearch?.results?.businesses ?? [] : businesses;
  const truncated = !showSelected && (term ? currentSearch?.results?.has_more : hasMore);
  return <fieldset className="min-w-0 space-y-2">
    <legend className="mb-2 text-sm">{isRu ? 'Бизнесы' : 'Businesses'}</legend>
    {canFilter && <div className="flex flex-wrap gap-2">
      <Button type="button" variant={showSelected ? 'outline' : 'default'} aria-pressed={!showSelected} onClick={() => setShowSelected(false)}>
        {isRu ? 'Все' : 'All'}
      </Button>
      <Button type="button" variant={showSelected ? 'default' : 'outline'} aria-pressed={showSelected} onClick={() => setShowSelected(true)}>
        {isRu ? 'Выбранные' : 'Selected'} ({selected.length})
      </Button>
    </div>}
    {canFilter && !showSelected && <label htmlFor={searchId} className="block text-sm">
      {isRu ? 'Поиск по названию бизнеса' : 'Search by business name'}
      <Input id={searchId} type="search" maxLength={160} value={query} className="mt-1"
        onChange={event => {
          if (event.target.value.trim() !== term) setSearch(null);
          setQuery(event.target.value);
        }} onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault(); }} />
    </label>}
    {searching && <p role="status" className="text-sm text-muted-foreground">{isRu ? 'Ищем бизнесы…' : 'Searching for businesses…'}</p>}
    {searchError && <div className="space-y-2">
      <p role="status" className="text-sm text-muted-foreground">{isRu ? 'Не удалось найти бизнесы. Выбор сохранён.' : 'Business search failed. Your selection is saved.'}</p>
      <Button type="button" variant="outline" onClick={() => { setSearch(null); setRetry(value => value + 1); }}>
        {isRu ? 'Повторить поиск' : 'Retry search'}
      </Button>
    </div>}
    {!searching && !searchError && visible.length === 0 && <p role="status" className="text-sm text-muted-foreground">
      {showSelected ? (isRu ? 'Пока ничего не выбрано.' : 'No businesses selected yet.')
        : (isRu ? 'Бизнесы не найдены.' : 'No businesses found.')}
    </p>}
    {visible.length > 0 && <div className="max-h-64 overflow-y-auto rounded-md border border-input px-3">
      {visible.map(business => <label key={business.id} className="flex min-h-10 items-center gap-2 py-1 text-sm">
        <input type="checkbox" className="accent-amber-700" checked={selected.some(item => item.id === business.id)}
          onChange={event => onToggle(business, event.target.checked)} />
        <span className="min-w-0 break-words">{business.name}</span>
      </label>)}
    </div>}
    {truncated && <p className="text-sm text-muted-foreground">
      {term ? (isRu ? 'Найдено больше результатов. Уточните название.' : 'More results are available. Refine the name.')
        : (isRu ? 'Введите название, чтобы найти бизнесы за пределами списка.' : 'Enter a name to find businesses beyond this list.')}
    </p>}
  </fieldset>;
}
