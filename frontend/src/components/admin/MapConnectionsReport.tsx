import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { HttpError, newAuth } from '@/lib/auth_new';

type Provider = 'yandex' | '2gis' | 'google' | 'apple';
type Status = 'connected' | 'sync_error' | 'choose_listing' | 'disabled' | 'listing_only' | 'unknown';
type Connection = { status: Status; link_saved: boolean; last_sync_at: string | null };
type Business = {
  id: string; name: string; city: string | null; address: string | null;
  entity_group: string; network_name: string | null; maps: Record<Provider, Connection>;
};

const platforms: { id: Provider; name: string }[] = [
  { id: 'yandex', name: 'Яндекс Карты' }, { id: '2gis', name: '2ГИС' },
  { id: 'google', name: 'Google Карты' }, { id: 'apple', name: 'Apple Карты' },
];
const statusCopy: Record<Status, { text: string; tone: string }> = {
  connected: { text: 'Подключено', tone: 'text-emerald-700 dark:text-emerald-300' },
  sync_error: { text: 'Ошибка синхронизации', tone: 'text-destructive' },
  choose_listing: { text: 'Выберите карточку', tone: 'text-amber-700 dark:text-amber-300' },
  disabled: { text: 'Доступ отключён', tone: 'text-muted-foreground' },
  listing_only: { text: 'Только карточка', tone: 'text-foreground' },
  unknown: { text: 'Нет данных', tone: 'text-muted-foreground' },
};
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const selectStyle = 'h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground';
const pageSize = 25;

function MapStatus({ connection }: { connection: Connection }) {
  const { status, link_saved, last_sync_at } = connection;
  const copy = statusCopy[status];
  const synced = last_sync_at ? new Date(last_sync_at) : null;
  return <>
    <span className={copy.tone}>{copy.text}</span>
    {synced && Number.isFinite(synced.getTime()) && <span className="mt-1 block whitespace-nowrap text-xs text-muted-foreground">
      Обновлено <time dateTime={last_sync_at || undefined}>{dateFormat.format(synced)}</time>
    </span>}
    {status === 'disabled' && link_saved && <span className="mt-1 block text-xs text-muted-foreground">Ссылка сохранена</span>}
  </>;
}

export function MapConnectionsReport() {
  const [businesses, setBusinesses] = useState<Business[] | null>(null);
  const [search, setSearch] = useState('');
  const [provider, setProvider] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setPending(true);
      setError(false);
      try {
        const result: { businesses: Business[] } = await newAuth.makeRequest('/superadmin/map-connections', { signal: controller.signal });
        if (!controller.signal.aborted) setBusinesses(result.businesses);
      } catch (failure) {
        if (controller.signal.aborted) return;
        if (failure instanceof HttpError && [401, 403].includes(failure.status)) setBusinesses(null);
        setError(true);
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [refresh]);

  const shownPlatforms = provider ? platforms.filter(platform => platform.id === provider) : platforms;
  const query = search.trim().toLocaleLowerCase('ru');
  const rows = (businesses || []).filter(business => {
    const nameAndAddress = [business.name, business.city, business.address, business.network_name].join(' ').toLocaleLowerCase('ru');
    return nameAndAddress.includes(query) && (!status || shownPlatforms.some(platform => business.maps[platform.id].status === status));
  });
  const lastPage = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);
  const pageRows = rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  return <div className="space-y-4" aria-busy={pending}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      {businesses && <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div><dt className="text-muted-foreground">Филиалов</dt><dd className="text-lg tabular-nums">{businesses.length}</dd></div>
        {platforms.map(platform => <div key={platform.id}>
          <dt className="text-muted-foreground">{platform.name}</dt>
          <dd className="text-lg tabular-nums">{businesses.filter(business => business.maps[platform.id].status === 'connected').length}
            <span className="ml-1 text-xs text-muted-foreground">подключено</span></dd>
        </div>)}
      </dl>}
      <Button variant="outline" onClick={() => setRefresh(value => value + 1)} disabled={pending}>Обновить</Button>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{businesses ? 'Не удалось обновить отчёт. Показаны предыдущие данные.' : 'Не удалось загрузить отчёт. Попробуйте обновить.'}</p>}
    {pending && !businesses && <p role="status" className="text-sm text-muted-foreground">Загружаем подключения…</p>}
    {businesses && <>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-52 flex-1 space-y-1 text-sm"><span>Найти филиал</span>
          <Input className="h-11" value={search} placeholder="Название, сеть или адрес" onChange={event => { setSearch(event.target.value); setPage(0); }} />
        </label>
        <label className="grid gap-1 text-sm"><span>Площадка</span>
          <select value={provider} className={selectStyle} onChange={event => { setProvider(event.target.value); setPage(0); }}>
            <option value="">Все площадки</option>
            {platforms.map(platform => <option key={platform.id} value={platform.id}>{platform.name}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm"><span>Статус</span>
          <select value={status} className={selectStyle} onChange={event => { setStatus(event.target.value); setPage(0); }}>
            <option value="">Все статусы</option>
            {Object.entries(statusCopy).map(([value, copy]) => <option key={value} value={value}>{copy.text}</option>)}
          </select>
        </label>
      </div>
      <p role="status" className="text-sm text-muted-foreground">{rows.length ? `Найдено филиалов: ${rows.length}` : 'По этим условиям филиалов нет.'}</p>
      {rows.length > 0 && <div role="region" aria-label="Подключения карт по филиалам" tabIndex={0} className="overflow-x-auto rounded-xl border border-border focus-visible:outline focus-visible:outline-ring">
        <table className="w-full text-left text-sm">
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead scope="col" className="sticky left-0 z-10 min-w-40 bg-muted px-3">Бизнес и филиал</TableHead>
              {shownPlatforms.map(platform => <TableHead scope="col" className="min-w-32 px-3" key={platform.id}>{platform.name}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.map(business => <TableRow key={business.id}>
              <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-3 align-top font-normal">
                <div className="max-w-64 break-words text-foreground">{business.name}</div>
                <div className="mt-1 max-w-64 break-words text-xs text-muted-foreground">{[business.city, business.address].filter(Boolean).join(', ')}</div>
                {(business.network_name || business.entity_group !== 'client') && <div className="mt-1 max-w-64 break-words text-xs text-muted-foreground">
                  {[business.network_name, business.entity_group === 'demo' ? 'Демо' : business.entity_group === 'internal' ? 'Внутренний' : null].filter(Boolean).join(' · ')}
                </div>}
              </th>
              {shownPlatforms.map(platform => <TableCell className="px-3 py-3 align-top" key={platform.id}><MapStatus connection={business.maps[platform.id]} /></TableCell>)}
            </TableRow>)}
          </TableBody>
        </table>
      </div>}
      {lastPage > 0 && <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0}>Назад</Button>
        <span className="text-sm tabular-nums text-muted-foreground">Страница {currentPage + 1} из {lastPage + 1}</span>
        <Button variant="outline" onClick={() => setPage(currentPage + 1)} disabled={currentPage === lastPage}>Далее</Button>
      </div>}
    </>}
  </div>;
}
