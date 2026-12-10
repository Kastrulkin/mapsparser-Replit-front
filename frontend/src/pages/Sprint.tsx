import { localizeWeeklyTask } from '@/i18n/weeklyPlanTaskCopy';
import { type Language, useLanguage } from '@/i18n/LanguageContext.logic';
import { weeklyPlanCopy } from '@/i18n/weeklyPlanCopy';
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
function SprintTasks({ businessId, language }: { businessId: string; language: Language }) {
  const [, , openDashboard, , , loading, generating, signInTitle, signInHint, signIn,
    unavailable, unavailableHint, error, errorHint, retry, empty, emptyHint, generate, tasksTitle,
    taskHint, deadline, goal, done, postpone, help] = weeklyPlanCopy[language];
  const taskActions: { status: TaskAction; label: string }[] = [
    { status: 'done', label: done },
    { status: 'postponed', label: postpone },
    { status: 'help_needed', label: help },
  ];
  const languageQuery = new URLSearchParams({ lang: language });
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
    <DashboardSection><p role="status" className="text-sm text-muted-foreground">{state === 'loading' ? loading : generating}</p></DashboardSection>
  );
  if (state === 'sign-in') return <DashboardEmptyState title={signInTitle} description={signInHint} action={<Button asChild><Link to={`/login?${languageQuery}`}>{signIn}</Link></Button>} />;
  if (state === 'unavailable') return <DashboardEmptyState title={unavailable} description={unavailableHint} action={<Button asChild><Link to={`/dashboard/today?${languageQuery}`}>{openDashboard}</Link></Button>} />;
  if (state === 'error') return <DashboardEmptyState title={error} description={errorHint} action={<Button onClick={() => void load('GET')}>{retry}</Button>} />;
  if (!tasks.length) return <DashboardEmptyState title={empty} description={emptyHint} action={<Button onClick={() => void load('POST')}>{generate}</Button>} />;

  return (
    <DashboardSection title={tasksTitle} description={taskHint} contentClassName="py-0">
      <ul className="divide-y divide-border">
        {tasks.map(task => {
          const text = localizeWeeklyTask(task, language);
          return (
            <li key={task.id} className="space-y-3 py-4">
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-foreground">{text.title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{text.description}</p>
                <p className="text-xs text-muted-foreground">{text.deadline && `${deadline} — ${text.deadline}`}{text.deadline && text.expected_effect && ' · '}{text.expected_effect && `${goal} — ${text.expected_effect}`}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {taskActions.map(({ status, label }) => (
                  <Button key={status} type="button" size="sm" className="min-h-11" variant={task.status === status ? 'secondary' : 'outline'} aria-pressed={task.status === status}
                    onClick={() => setTasks(current => current.map(item => item.id === task.id ? { ...item, status } : item))}>{label}</Button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </DashboardSection>
  );
}

export default function Sprint() {
  const { language } = useLanguage();
  const [title, back, openDashboard, chooseBusiness, chooseBusinessHint] = weeklyPlanCopy[language];
  const languageQuery = new URLSearchParams({ lang: language });
  const [search] = useSearchParams();
  const businessId = search.get('business_id') || localStorage.getItem('selectedBusinessId');
  const dashboardQuery = new URLSearchParams(languageQuery);
  if (businessId) dashboardQuery.set('business_id', businessId);
  const dashboardHref = `/dashboard/today?${dashboardQuery}`;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <DashboardPageHeader title={title} actions={businessId ? <Button variant="outline" asChild><Link to={dashboardHref}>{back}</Link></Button> : undefined} />
      {businessId ? <SprintTasks key={businessId} businessId={businessId} language={language} /> : (
        <DashboardEmptyState title={chooseBusiness} description={chooseBusinessHint} action={<Button asChild><Link to={`/dashboard/today?${languageQuery}`}>{openDashboard}</Link></Button>} />
      )}
    </main>
  );
}
