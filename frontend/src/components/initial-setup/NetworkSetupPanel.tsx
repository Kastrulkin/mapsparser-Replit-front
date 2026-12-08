import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { browserBearerToken } from '@/lib/browserSessionFetch';
import { HttpError } from '@/lib/auth_new';
import { api } from '@/services/api';

export type NetworkSetupRequest = { action: 'preview' | 'discover'; text?: string };
type ImportRow = {
  row: number; name: string; address: string; status: string; note?: string;
  links: { url: string; provider: string }[];
};
type Card = {
  key?: string; point_id?: string; url: string; provider: string; status: string; note?: string;
  checked_at?: string; capture_method?: string;
  reviews?: { status: string; count?: number; total?: number | null; note?: string };
};
type Point = { id: string; name: string; address?: string; cards: Card[]; partners: string };
type Partner = { id: string; name: string; point_name: string; distance_m: number; url?: string };
type Discovery = { id: string; status: string; state?: string; cities_checked?: number; cities_available?: number; rows?: ImportRow[] };
type Network = { name: string; can_manage: boolean; working: boolean; points: Point[]; partners: Partner[]; discovery?: Discovery | null };

const providers: Record<string, string> = { yandex: 'Яндекс Карты', '2gis': '2ГИС', google: 'Google Maps' };
const cardStates: Record<string, string> = {
  saved: 'Ссылка сохранена', queued: 'В очереди', running: 'Читаем карточку', ready: 'Карточка прочитана',
  unavailable: 'Нужна проверка', link_only: 'Данные карточки недоступны', added: 'Ожидает чтения',
};
const rowStates: Record<string, string> = { new: 'Новая точка', existing: 'Точка уже в сети', duplicate: 'Повтор в списке', invalid: 'Нужна правка', conflict: 'Нужно проверить совпадение' };
const reviewStates: Record<string, string> = {
  unsupported: 'Сбор отзывов в настройке недоступен', waiting_for_card: 'Отзывы после чтения карточки',
  queued: 'Отзывы в очереди', running: 'Загружаем отзывы', unavailable: 'Отзывы пока недоступны',
};

function canSelect(row: ImportRow) {
  return row.status === 'new' || row.status === 'existing';
}

function reviewLabel(review: Card['reviews']) {
  if (!review) return '';
  if (review.status === 'ready' && review.count === 0) return 'На карточке 0 отзывов';
  if (review.status === 'ready' || review.status === 'partial') {
    return 'Отзывов сохранено: ' + (review.count ?? 0) + (review.status === 'partial' && review.total != null ? ' из ' + review.total : '');
  }
  return reviewStates[review.status] || '';
}

function formatError(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось загрузить точки. Повторите попытку.';
}

export function networkChatRequest(message: string): NetworkSetupRequest | null {
  if (/(найди|найти|поищи|поискать|проверь|проверить|подбери).{0,65}(точк|филиал)/i.test(message) && !/https?:\/\//i.test(message)) {
    return { action: 'discover' };
  }
  if (/^конкурент(?:\s|:|$)/i.test(message)) return null;
  const links = message.match(/https?:\/\/[^\s<>]+/gi);
  if (links && links.every(url => /https?:\/\/(?:[\w-]+\.)?(?:yandex\.[\w.]+|ya\.ru|2gis\.[a-z]+|google\.[\w.]+|maps\.app\.goo\.gl)(?:\/|$)/i.test(url))) {
    return { action: 'preview', text: links.join('\n') };
  }
  return null;
}

export function NetworkSetupPanel({ businessId, request }: { businessId: string; request: NetworkSetupRequest | null }) {
  const path = '/operator/initial-setup/' + encodeURIComponent(businessId) + '/network-points';
  const [network, setNetwork] = useState<Network | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState(false);
  const [needsAttention, setNeedsAttention] = useState(false);
  const inFlight = useRef(false);
  const lastRequest = useRef<NetworkSetupRequest | null>(null);
  const presentedDiscovery = useRef('');
  const discoveryRequested = useRef(false);
  const pointsId = useId();
  const previewId = useId();
  const inputId = useId();
  const feedback = useRef<HTMLHeadingElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const result = await api.get(path, { signal });
      if (!signal?.aborted && !inFlight.current) {
        setNetwork(result.data.network);
        setError('');
      }
    } catch (issue) {
      if (!signal?.aborted) {
        if (issue instanceof HttpError && [401, 403, 404].includes(issue.status ?? 0)) {
          setNetwork(null);
          setRows(null);
          setText('');
        }
        setError(formatError(issue));
      }
    }
  }, [path]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  useEffect(() => {
    if (!network?.working) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => { if (!inFlight.current) void load(controller.signal); }, 6000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [network?.working, load]);

  const submit = useCallback(async (payload: Record<string, unknown>, file?: File) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    if (payload.action === 'discover') {
      presentedDiscovery.current = '';
      discoveryRequested.current = true;
    }
    try {
      let result;
      if (file) {
        const form = new FormData();
        form.append('file', file);
        const token = browserBearerToken();
        const response = await fetch('/api' + path, {
          method: 'POST', body: form, headers: token ? { Authorization: 'Bearer ' + token } : {},
        });
        result = await response.json();
        if (!response.ok) throw new Error(result.error);
      } else {
        result = (await api.post(path, payload)).data;
      }
      if (Array.isArray(result.rows)) {
        setEditing(true);
        setRows(result.rows);
        setSelected(result.rows.filter(canSelect).map((row: ImportRow) => row.row));
        if (!result.rows.length) setNotice('В реестре LocalOS пока нет дополнительных точек сети. Можно вставить ссылки вручную.');
        requestAnimationFrame(() => feedback.current?.focus());
      }
      if (result.network) setNetwork(result.network);
      if (typeof result.added === 'number') {
        setNotice('Точек принято: ' + result.added + '. Ход чтения виден в списке.');
        setRows(null);
        setSelected([]);
        setEditing(false);
        setText('');
      }
    } catch (issue) {
      setError(formatError(issue));
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }, [path]);

  useEffect(() => {
    if (!request || lastRequest.current === request || !network?.can_manage || busy) return;
    lastRequest.current = request;
    if (request.text) setText(request.text);
    void submit(request);
  }, [request, network?.can_manage, busy, submit]);

  const discovery = network?.discovery;
  useEffect(() => {
    if (!discovery || !network?.can_manage) return;
    if (['queued', 'running'].includes(discovery.status)) {
      discoveryRequested.current = true;
      return;
    }
    if (!discoveryRequested.current || presentedDiscovery.current === discovery.id) return;
    presentedDiscovery.current = discovery.id;
    discoveryRequested.current = false;
    if (discovery.state !== 'ready') {
      setNotice('Поиск точек прервался. Можно повторить.');
      return;
    }
    const found = discovery.rows ?? [];
    setRows(found);
    setSelected(found.filter(canSelect).map(row => row.row));
    setEditing(true);
    setNotice((discovery.cities_checked ? 'Проверено городов на Яндекс Картах: ' + discovery.cities_checked + '. '
      : discovery.cities_available ? 'Яндекс Карты не ответили, проверен реестр LocalOS. '
      : 'Проверен реестр LocalOS. Для поиска на картах нужна хотя бы одна точка с городом и координатами. ')
      + (found.length ? 'Проверьте найденные точки.' : 'Дополнительные точки пока не найдены.'));
    requestAnimationFrame(() => feedback.current?.focus());
  }, [discovery, network?.can_manage]);

  if (!network) return error ? <div className="flex flex-wrap items-center gap-2">
    <p role="alert" className="text-sm text-destructive">{error}</p>
    <Button size="sm" variant="outline" onClick={() => void load()}>Повторить</Button>
  </div> : null;
  const points = network.points;
  const cards = points.flatMap(point => point.cards);
  const read = cards.filter(card => card.status === 'ready').length;
  const reading = cards.filter(card => card.status === 'running').length;
  const waiting = cards.filter(card => card.status === 'queued').length;
  const requiresAttention = (card: Card) => ['link_only', 'unavailable'].includes(card.status) ||
    ['unavailable', 'partial'].includes(card.reviews?.status ?? '');
  const reviewCount = cards.reduce((total, card) => total + (card.reviews?.count || 0), 0);
  const failed = cards.filter(requiresAttention).length;
  const recentPoints = points.map(point => {
    const ready = point.cards.filter(card => card.status === 'ready');
    const checkedAt = ready.reduce((latest, card) => card.checked_at && card.checked_at > latest ? card.checked_at : latest, '');
    return { point, cards: ready, checkedAt };
  }).filter(item => item.cards.length)
    .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))
    .slice(0, 3);
  const partnersChecked = points.filter(point => point.partners === 'ready').length;
  const partnersWorking = points.filter(point => ['queued', 'running'].includes(point.partners)).length;
  const partnersFailed = points.filter(point => point.partners === 'failed').length;
  const findingPoints = ['queued', 'running'].includes(discovery?.status ?? '');
  const showPoints = needsAttention ? points.filter(point => point.cards.some(requiresAttention)) : points;
  const confirm = () => {
    const chosen = rows?.filter(row => selected.includes(row.row)) ?? [];
    void submit({
      action: 'apply', confirmed: true, selected: chosen.map((_, index) => index + 1),
      rows: chosen.map(row => ({ name: row.name, address: row.address, links: row.links.map(link => link.url) })),
    });
  };

  return <section aria-label="Первичная настройка сети" className="space-y-3 rounded-xl border p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="font-semibold">Точки сети</h3>
        <p className="text-sm text-muted-foreground break-words">{network.name}</p>
      </div>
      {network.can_manage && <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => { setEditing(true); requestAnimationFrame(() => editor.current?.focus()); }}>Добавить список</Button>
        <Button size="sm" variant="outline" disabled={busy || findingPoints} onClick={() => void submit({ action: 'discover' })}>Найти остальные точки</Button>
        {Boolean(discovery?.rows?.length) && !rows && <Button size="sm" variant="ghost" onClick={() => {
          setRows(discovery?.rows ?? []);
          setSelected([]);
          setEditing(true);
          requestAnimationFrame(() => feedback.current?.focus());
        }}>Открыть последний поиск</Button>}
      </div>}
    </div>
    {recentPoints.length > 0 && <section aria-label="Последние результаты" className="space-y-1 text-sm">
        <h4 className="font-semibold">Последние результаты</h4>
        <ul className="divide-y">{recentPoints.map(({ point, cards }) => <li key={point.id} className="py-1.5">
          <p className="break-words">{point.address || point.name}</p>
          {cards.map(card => <p className="text-muted-foreground" key={card.url}>
            {providers[card.provider] || card.provider} · {card.capture_method === 'registry' ? 'Взяли данные из базы' : 'Карточка прочитана'}
            {card.reviews && card.reviews.status !== 'unsupported' && reviewLabel(card.reviews) && ' · ' + reviewLabel(card.reviews)}
          </p>)}
        </li>)}</ul>
    </section>}
    <section aria-label="Партнёрства" className="space-y-1 border-y py-3 text-sm">
      <h4 className="font-semibold">Партнёрства</h4>
      <p role="status">
        {partnersWorking ? 'Ищем рядом с точками · ' + partnersWorking
          : !partnersChecked && !partnersFailed ? 'Ждём координаты точек с карт.' : 'Точек проверено · ' + partnersChecked + ' из ' + points.length}
        {partnersFailed ? ' · Не завершилось · ' + partnersFailed : ''}
      </p>
      {network.partners.length > 0 && <details>
        <summary className="min-h-10 cursor-pointer py-2 underline">Открыть подборку · {network.partners.length}</summary>
        <ul className="divide-y">{network.partners.map(partner => <li key={partner.id} className="py-2">
          {partner.url ? <a className="underline" href={partner.url} target="_blank" rel="noreferrer">{partner.name}</a> : partner.name}
          <span className="text-muted-foreground"> · {partner.point_name} · {partner.distance_m} м</span>
        </li>)}</ul>
      </details>}
      {partnersChecked > 0 && !network.partners.length && <p className="text-muted-foreground">В реестре LocalOS рядом с проверенными точками кандидаты пока не найдены.</p>}
    </section>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {findingPoints && <p role="status" className="text-sm">Ищем остальные точки…</p>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {editing && network.can_manage && <div className="space-y-3 rounded-lg border p-3">
      <label htmlFor={inputId} className="block text-sm font-medium">Ссылки на точки</label>
      <Textarea id={inputId} ref={editor} value={text} onChange={event => setText(event.target.value)}
        placeholder="По одной прямой ссылке на строку" rows={4} maxLength={75000} disabled={busy} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={busy || !text.trim()} onClick={() => void submit({ action: 'preview', text })}>Проверить список</Button>
        <label className="text-sm">Файл XLSX, CSV или TXT
          <Input type="file" accept=".xlsx,.csv,.tsv,.txt" disabled={busy}
            onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void submit({ action: 'preview' }, file);
            }} />
        </label>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => { setEditing(false); setRows(null); }}>Закрыть список</Button>
      </div>
      {rows !== null && <section aria-labelledby={previewId} className="space-y-2">
        <h4 id={previewId} ref={feedback} tabIndex={-1} className="text-sm font-semibold">Проверка списка · {rows.length}</h4>
        <ul className="max-h-72 divide-y overflow-auto">{rows.map(row => <li key={row.row} className="py-2 text-sm">
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={selected.includes(row.row)} disabled={busy || !canSelect(row)}
              onChange={event => setSelected(previous => event.target.checked ? [...previous, row.row] : previous.filter(id => id !== row.row))} />
            <span className="min-w-0 break-words">
              <span className="font-medium">{row.name || 'Точка ' + row.row}</span> · {rowStates[row.status]}
              {row.address && <span className="block">{row.address}</span>}
              {row.note && <span className="block text-muted-foreground">{row.note}</span>}
              {row.links.map(link => <span className="block break-all text-xs" key={link.url}>{link.url}</span>)}
            </span>
          </label>
        </li>)}</ul>
        {selected.length > 0 && <Button size="sm" disabled={busy} onClick={confirm}>Добавить и собрать данные · {selected.length}</Button>}
      </section>}
    </div>}
    {points.length > 0 && <details id={pointsId} open={needsAttention || undefined}>
      <summary className="min-h-10 cursor-pointer py-2 text-sm font-medium">Показать точки · {points.length}</summary>
      {failed > 0 && <label className="flex min-h-10 items-center gap-2 text-sm">
        <input type="checkbox" checked={needsAttention} onChange={event => setNeedsAttention(event.target.checked)} />Только требующие внимания
      </label>}
      <ul className="divide-y">{showPoints.map(point => <li key={point.id} className="space-y-2 py-2 text-sm">
        <p className="font-medium break-words">{point.name}{point.address ? ' · ' + point.address : ''}</p>
        {point.cards.map(card => <div className="space-y-1" key={card.url}>
          <p><a className="underline" href={card.url} target="_blank" rel="noreferrer">{providers[card.provider] || card.provider}</a>
            {' · ' + (cardStates[card.status] || 'Ожидаем результат')}{reviewLabel(card.reviews) && ' · ' + reviewLabel(card.reviews)}</p>
          {card.note && card.status !== 'ready' && <p className="text-muted-foreground">{card.note}</p>}
          <div className="flex flex-wrap gap-2">
            {Boolean(card.reviews?.count) && <Button size="sm" variant="outline" asChild>
              <Link to={'/dashboard/card?tab=reviews&business_id=' + encodeURIComponent(card.point_id ?? point.id)}>Открыть отзывы</Link>
            </Button>}
            {network.can_manage && card.key && (card.status === 'unavailable' || ['partial', 'unavailable'].includes(card.reviews?.status ?? '')) &&
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void submit({
                action: 'retry', point_id: card.point_id ?? point.id, key: card.key, kind: card.status === 'unavailable' ? 'card' : 'reviews',
              })}>{card.status === 'unavailable' ? 'Повторить чтение' : 'Дочитать отзывы'}</Button>}
          </div>
        </div>)}
      </li>)}</ul>
    </details>}
    {points.length > 0 && <div role="status" className="space-y-1 border-t pt-3 text-sm tabular-nums">
      <p className="font-medium">Карточки прочитаны · {read} из {cards.length}</p>
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
        <span>Точки · {points.length}</span><span>Сохранено отзывов · {reviewCount}</span>
        {reading > 0 && <span>Читаем сейчас · {reading}</span>}
        {waiting > 0 && <span>В очереди · {waiting}</span>}
        {failed > 0 && <a href={'#' + pointsId} onClick={() => setNeedsAttention(true)} className="font-medium underline">Требуют внимания · {failed}</a>}
      </p>
    </div>}
  </section>;
}
