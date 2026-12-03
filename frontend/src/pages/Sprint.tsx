import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardEmptyState, DashboardPageHeader, DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { browserBearerToken } from '@/lib/browserSessionFetch';

type TaskAction = 'done' | 'postponed' | 'help_needed';
type SprintTask = {
  id: string;
  title: string;
  description: string;
  expected_effect: string;
  deadline: string;
  status: 'pending' | TaskAction;
};
type SprintResponse = { success?: boolean; sprint?: { tasks?: SprintTask[] } | null };
type RequestState = 'loading' | 'ready' | 'generating' | 'sign-in' | 'unavailable' | 'error';
const taskActions: { status: TaskAction; label: string }[] = [
  { status: 'done', label: 'Сделано' },
  { status: 'postponed', label: 'Отложить' },
  { status: 'help_needed', label: 'Нужна помощь' },
];

function SprintTasks({ businessId }: { businessId: string }) {
  const [tasks, setTasks] = useState<SprintTask[]>([]);
  const [state, setState] = useState<RequestState>('loading');
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async (method: 'GET' | 'POST') => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setState(method === 'POST' ? 'generating' : 'loading');
    try {
      const token = browserBearerToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const response = await fetch(`/api/business/${encodeURIComponent(businessId)}/sprint`, {
        method, headers, signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) return setState('sign-in');
      if (response.status === 403 || response.status === 404) return setState('unavailable');
      if (!response.ok) return setState('error');
      const data: SprintResponse = await response.json();
      if (controller.signal.aborted) return;
      if (data.success !== true || (data.sprint !== null && !Array.isArray(data.sprint?.tasks))) return setState('error');
      setTasks(data.sprint?.tasks ?? []);
      setState('ready');
    } catch {
      if (!controller.signal.aborted) setState('error');
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [businessId]);

  useEffect(() => {
    void load('GET');
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [load]);

  if (state === 'loading' || state === 'generating') return (
    <DashboardSection><p role="status" className="text-sm text-muted-foreground">{state === 'loading' ? 'Загружаем план…' : 'Готовим задачи на неделю…'}</p></DashboardSection>
  );
  if (state === 'sign-in') return <DashboardEmptyState title="Войдите в LocalOS" description="План доступен в кабинете компании." action={<Button asChild><Link to="/login">Войти</Link></Button>} />;
  if (state === 'unavailable') return <DashboardEmptyState title="План недоступен" description="Проверьте доступ к компании или выберите другой кабинет." action={<Button asChild><Link to="/dashboard/today">Открыть кабинет</Link></Button>} />;
  if (state === 'error') return <DashboardEmptyState title="Не удалось открыть план" description="Обновите данные и попробуйте ещё раз." action={<Button onClick={() => void load('GET')}>Обновить</Button>} />;
  if (!tasks.length) return <DashboardEmptyState title="На эту неделю пока нет плана" description="LocalOS предложит задачи для выбранной компании." action={<Button onClick={() => void load('POST')}>Сформировать план</Button>} />;

  return (
    <DashboardSection title="Задачи" description="Отметки действуют до обновления страницы." contentClassName="py-0">
      <ul className="divide-y divide-border">
        {tasks.map(task => (
          <li key={task.id} className="space-y-3 py-4">
            <div className="space-y-1">
              <h3 className="text-sm font-medium text-foreground">{task.title}</h3>
              <p className="text-sm leading-6 text-muted-foreground">{task.description}</p>
              <p className="text-xs text-muted-foreground">{task.deadline && `Срок — ${task.deadline}`}{task.deadline && task.expected_effect && ' · '}{task.expected_effect && `Цель — ${task.expected_effect}`}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {taskActions.map(({ status, label }) => (
                <Button key={status} type="button" size="sm" className="min-h-11" variant={task.status === status ? 'secondary' : 'outline'} aria-pressed={task.status === status}
                  onClick={() => setTasks(current => current.map(item => item.id === task.id ? { ...item, status } : item))}>{label}</Button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </DashboardSection>
  );
}

export default function Sprint() {
  const [search] = useSearchParams();
  const businessId = search.get('business_id') || localStorage.getItem('selectedBusinessId');
  const dashboardHref = businessId ? `/dashboard/today?${new URLSearchParams({ business_id: businessId })}` : '/dashboard/today';

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title="План на неделю" actions={businessId ? <Button variant="outline" asChild><Link to={dashboardHref}>Вернуться в кабинет</Link></Button> : undefined} />
      {businessId ? <SprintTasks key={businessId} businessId={businessId} /> : (
        <DashboardEmptyState title="Выберите компанию" description="Выберите компанию в кабинете и вернитесь к плану на неделю." action={<Button asChild><Link to="/dashboard/today">Открыть кабинет</Link></Button>} />
      )}
    </main>
  );
}
