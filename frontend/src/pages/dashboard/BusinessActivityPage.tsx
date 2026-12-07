import { ClipboardList, RefreshCw } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useOutletContext } from 'react-router-dom';

import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { HttpError, newAuth } from '@/lib/auth_new';
import { readPartnership } from '@/components/prospecting/readPartnership';
import { PartnershipReadOnlyContext } from '@/components/prospecting/PartnershipReadOnly';

type ActivityContext = { currentBusinessId?: string | null };
type Area = 'all' | 'outreach' | 'operator' | 'automation' | 'content';
type Item = {
  id: string;
  kind: string;
  title: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  updated_at: string;
  counts: Record<string, number>;
};
type Page = { items: Item[]; next_offset: number | null; previous_offset: number | null };

const areas: { id: Area; label: string }[] = [
  { id: 'all', label: 'Все действия' },
  { id: 'outreach', label: 'Аутрич' },
  { id: 'operator', label: 'Команды' },
  { id: 'automation', label: 'Автоматизации' },
  { id: 'content', label: 'Контент' },
];
const statuses: Record<string, string> = {
  received: 'Получено', history: 'Записано', completed: 'Завершено', succeeded: 'Завершено',
  executed: 'Выполнено', success: 'Завершено', ready: 'Подготовлено', queued: 'В очереди',
  running: 'В работе', active: 'Активно', started: 'Запущено', processing: 'В работе',
  waiting_for_review: 'Ждёт проверки', waiting_approval: 'Ждёт подтверждения', pending_approval: 'Ждёт подтверждения',
  pending: 'Ожидает', approved: 'Подтверждено', draft: 'Черновик', planned: 'Запланировано',
  draft_generated: 'Черновик готов', edited: 'Отредактировано', needs_review: 'Ждёт проверки',
  needs_manual_publish: 'Ждёт ручной публикации', needs_supervised_publish: 'Ждёт публикации с участием человека',
  publishing: 'Публикуется', published: 'Опубликовано', skipped: 'Пропущено', cancelled: 'Отменено',
  rejected: 'Отклонено', stopped: 'Остановлено', paused: 'На паузе', failed: 'Ошибка выполнения',
  error: 'Ошибка выполнения', blocked: 'Заблокировано', shortage: 'Мало подходящих компаний',
  daily_limit_reached: 'Достигнут дневной лимит',
};
const metrics: Record<string, string> = {
  target: 'Цель', found: 'Найдено', prepared: 'Кампаний подготовлено',
  eligible: 'Подходят', selected: 'Отобрано', queued: 'В очереди',
  confirmed_sent: 'Отправки подтверждены', uncertain: 'Отправки не подтверждены',
  failed: 'Ошибки доставки', replies: 'Ответы в LocalOS', interested: 'Проявили интерес',
};
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });

function activityURL(businessId: string, query: Record<string, string>) {
  return '/operator/activity?' + new URLSearchParams({ business_id: businessId, ...query });
}

function ActivityJournal({ businessId, outreachOnly }: { businessId: string; outreachOnly: boolean }) {
  const [area, setArea] = useState<Area>(outreachOnly ? 'outreach' : 'all');
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; data?: Page; denied?: boolean } | null>(null);
  const key = [area, offset, attempt].join(':');
  const page = state?.key === key ? state : null;

  useEffect(() => {
    const controller = new AbortController();
    void newAuth.makeRequest(activityURL(businessId, { area, offset: String(offset) }), { signal: controller.signal })
      .then((data: Page) => {
        if (!controller.signal.aborted) setState({ key, data });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ key, denied: error instanceof HttpError && error.status === 403 });
      });
    return () => controller.abort();
  }, [businessId, area, offset, key]);

  return (
    <div className="space-y-5 pb-10">
      <DashboardPageHeader
        icon={ClipboardList}
        title={outreachOnly ? 'Журнал аутрича' : 'Журнал выполнения'}
        description={outreachOnly
          ? 'Запуски, подтверждённые отправки и ответы, записанные в LocalOS.'
          : 'Статусы и время выполнения команд, автоматизаций, аутрича и подготовки материалов.'}
        actions={<>
          {outreachOnly && <Button asChild variant="outline"><Link to="/dashboard/activity">Все действия</Link></Button>}
          <Button type="button" variant="outline" disabled={!page} onClick={() => setAttempt(current => current + 1)}>
            <RefreshCw aria-hidden="true" />Обновить
          </Button>
        </>}
      />
      {!outreachOnly && <div role="group" aria-label="Виды действий" className="flex flex-wrap gap-2">
        {areas.map(({ id, label }) => <Button key={id} type="button" aria-pressed={id === area}
          variant={id === area ? 'default' : 'outline'} onClick={() => { setOffset(0); setArea(id); }}>{label}</Button>)}
      </div>}
      {!page ? <p role="status" className="text-sm text-muted-foreground">Загружаем журнал…</p>
        : !page.data ? <p role="alert" className="text-sm text-destructive">
          {page.denied ? 'Нет доступа к журналу этого бизнеса.' : 'Не удалось загрузить журнал. Нажмите «Обновить».'}
        </p>
        : page.data.items.length === 0 ? <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
          В этой части журнала пока нет записей.
        </p>
        : <ol className="divide-y rounded-xl border bg-card">
          {page.data.items.map(item => <li key={item.kind + ':' + item.id} className="space-y-2 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="break-words font-medium">{item.title}</h2>
              <span className="rounded-md bg-muted px-2 py-1 text-xs">{statuses[item.status] || 'Статус не определён'}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-muted-foreground">
              <span>Создано <time dateTime={item.started_at}>{dateFormat.format(new Date(item.started_at))}</time></span>
              {item.finished_at
                ? <span>Завершено <time dateTime={item.finished_at}>{dateFormat.format(new Date(item.finished_at))}</time></span>
                : <span>Обновлено <time dateTime={item.updated_at}>{dateFormat.format(new Date(item.updated_at))}</time></span>}
            </div>
            {Object.keys(item.counts).length > 0 && <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {Object.entries(item.counts).filter(([id]) => metrics[id]).map(([id, value]) => (
                <div key={id} className="flex items-baseline gap-1">
                  <dt className="text-muted-foreground">{metrics[id]}</dt><dd className="font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>}
          </li>)}
        </ol>}
      {page?.data && (page.data.previous_offset !== null || page.data.next_offset !== null) && <div className="flex flex-wrap gap-2">
        {page.data.previous_offset !== null && <Button type="button" variant="outline" onClick={() => setOffset(page.data?.previous_offset ?? offset)}>Новее</Button>}
        {page.data.next_offset !== null && <Button type="button" variant="outline" onClick={() => setOffset(page.data?.next_offset ?? offset)}>Старее</Button>}
      </div>}
    </div>
  );
}

export function BusinessActivityPage({ outreachOnly = false }: { outreachOnly?: boolean }) {
  const { currentBusinessId } = useOutletContext<ActivityContext>();
  return currentBusinessId
    ? <ActivityJournal key={currentBusinessId} businessId={currentBusinessId} outreachOnly={outreachOnly} />
    : <p className="text-sm text-muted-foreground">Выберите бизнес, чтобы открыть журнал.</p>;
}

export function PartnershipActivityBoundary({ children }: { children: ReactNode }) {
  const { currentBusinessId } = useOutletContext<ActivityContext>();
  const [access, setAccess] = useState<{ businessId: string; canOperate?: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!currentBusinessId) return;
    const controller = new AbortController();
    void readPartnership(activityURL(currentBusinessId, { access_only: '1' }), { signal: controller.signal })
      .then((data: { can_operate: boolean }) => {
        if (!controller.signal.aborted) setAccess({ businessId: currentBusinessId, canOperate: data.can_operate });
      })
      .catch(() => {
        if (!controller.signal.aborted) setAccess({ businessId: currentBusinessId });
      });
    return () => controller.abort();
  }, [currentBusinessId, attempt]);

  if (!currentBusinessId) return children;
  if (access?.businessId !== currentBusinessId) return <p role="status">Загружаем партнёрства…</p>;
  if (access.canOperate === true) return children;
  if (access.canOperate === false) return <PartnershipReadOnlyContext.Provider value={true}>
    <p role="status" className="text-sm text-muted-foreground">Режим наблюдения: доступны списки, история и сохранённые черновики. Изменения и отправка недоступны.</p>
    {children}
  </PartnershipReadOnlyContext.Provider>;
  return <div role="alert" className="space-y-2">
    <p>Не удалось проверить доступ к этому бизнесу.</p>
    <Button type="button" variant="outline" onClick={() => { setAccess(null); setAttempt(value => value + 1); }}>Повторить</Button>
  </div>;
}
