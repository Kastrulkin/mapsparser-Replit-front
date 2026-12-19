import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { workTitle } from '@/components/dashboard/TodayWork';
import { WorkStatusPanel } from '@/components/dashboard/WorkStatusPanel';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { HttpError, newAuth } from '@/lib/auth_new';
import { branchAddressLabel, type BranchAddress, type RegistrationBranch } from '@/lib/registrationBranch';
import type { RegistrationMapCheck } from './TodayRegistrationMapCheck';

export type BranchSetup = { status: 'needs_selection'; name: string; city: string }
  | (BranchAddress & { status: 'selected' });

const labels = {
  ru: {
    title: 'Начнём с вашего филиала', intro: 'Выберите филиал. Мы проверим его карточку на Яндекс Картах и покажем результат здесь.',
    find: 'Найти филиал', dialog: 'Выберите свой филиал', guidance: 'Проверьте адрес. Как только выберете филиал, мы начнём проверку.',
    name: 'Название бизнеса', city: 'Город (необязательно)', search: 'Искать', searching: 'Ищем филиалы…',
    empty: 'По этому запросу филиалов не нашли. Уточните название или попробуйте поискать без города.',
    searchError: 'Поиск временно недоступен. Попробуйте ещё раз.', chooseError: 'Не удалось выбрать филиал. Попробуйте ещё раз.',
    expired: 'Результаты устарели. Запустите поиск ещё раз.', selecting: 'Сохраняем филиал…',
    resume: 'Запускаем проверку карточки на Яндекс Картах', resumeError: 'Не удалось запустить проверку карточки', retry: 'Повторить проверку',
  },
  en: {
    title: 'Start with your location', intro: 'Choose your location. We’ll check its Yandex Maps listing and show the results here.',
    find: 'Find a location', dialog: 'Choose your location', guidance: 'Check the address. We’ll start as soon as you choose a location.',
    name: 'Business name', city: 'City (optional)', search: 'Search', searching: 'Finding locations…',
    empty: 'No locations found. Try a different name or search without a city.',
    searchError: 'Search is temporarily unavailable. Try again.', chooseError: 'We couldn’t select the location. Try again.',
    expired: 'These results have expired. Search again.', selecting: 'Saving your location…',
    resume: 'Starting your Yandex Maps listing check', resumeError: 'We couldn’t start checking the listing', retry: 'Retry check',
  },
};

export function TodayBranchSetup({ setup, businessId, ru, onStart }: {
  setup: BranchSetup; businessId: string; ru: boolean; onStart: (check: RegistrationMapCheck, selectedNow: boolean) => void;
}) {
  const text = ru ? labels.ru : labels.en;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(setup.name);
  const [city, setCity] = useState(setup.city);
  const [results, setResults] = useState<RegistrationBranch[] | null>(null);
  const [activity, setActivity] = useState<'search' | 'select' | null>(null);
  const [error, setError] = useState('');
  const [resumeFailed, setResumeFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const endpoint = `/operator/today/branch?business_id=${encodeURIComponent(businessId)}`;

  const run = useLatestCallback(async (action: 'search' | 'select' | 'resume', token?: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError('');
    if (action === 'resume') setResumeFailed(false);
    else setActivity(action);
    if (action === 'search') setResults(null);
    try {
      const body = action === 'search' ? { action, name: name.trim(), city: city.trim() } : { action, token };
      const response = await newAuth.makeRequest(endpoint, {
        method: 'POST', body: JSON.stringify(body), signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (action === 'search') setResults(response.branches);
      else onStart(response.registration_map_check, action === 'select');
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (action === 'resume') setResumeFailed(true);
      else if (action === 'select' && caught instanceof HttpError && caught.status === 409) {
        setResults(null);
        setError(text.expired);
      } else {
        setError(action === 'search' ? text.searchError : text.chooseError);
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setActivity(null);
      }
    }
  });

  useEffect(() => {
    if (setup.status === 'selected') void run('resume');
    return () => request.current?.abort();
  }, [setup.status, run]);

  function clearResults() {
    request.current?.abort();
    request.current = null;
    setActivity(null);
    setResults(null);
    setError('');
  }

  function openChanged(next: boolean) {
    setOpen(next);
    if (!next) clearResults();
    else if (name.trim().length >= 2) void run('search');
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length >= 2) void run('search');
  }

  if (setup.status === 'selected') {
    return (
      <WorkStatusPanel featured headingId="today-branch-heading" working={!resumeFailed}>
        <div role="status">
          <h2 id="today-branch-heading" className="text-lg font-normal text-foreground">{resumeFailed ? text.resumeError : text.resume}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{setup.name} · {branchAddressLabel(setup)}</p>
        </div>
        {resumeFailed && <Button variant="outline" className="mt-4 min-h-11 font-normal" onClick={() => void run('resume')}>{text.retry}</Button>}
      </WorkStatusPanel>
    );
  }

  return (
    <WorkStatusPanel featured headingId="today-branch-heading">
      <h2 id="today-branch-heading" className={workTitle}>{text.title}</h2>
      <p className="max-w-lg text-pretty leading-relaxed">{text.intro}</p>
      <Dialog open={open} onOpenChange={openChanged}>
        <DialogTrigger asChild>
          <Button type="button" className="mt-4 min-h-11 gap-2 font-normal">{text.find}<ArrowRight aria-hidden="true" className="size-4 text-warning" /></Button>
        </DialogTrigger>
        <DialogContent closeLabel={ru ? 'Закрыть' : 'Close'} className="max-h-[88dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-xl">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="font-normal">{text.dialog}</DialogTitle>
            <DialogDescription>{text.guidance}</DialogDescription>
          </DialogHeader>
          <form onSubmit={search} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="min-w-0">
              <label htmlFor="today-branch-name" className="mb-1 block text-sm">{text.name}</label>
              <Input className="min-h-11" id="today-branch-name" required minLength={2} maxLength={120} value={name} disabled={activity === 'select'} onChange={event => { setName(event.target.value); clearResults(); }} />
            </div>
            <div className="min-w-0">
              <label htmlFor="today-branch-city" className="mb-1 block text-sm">{text.city}</label>
              <Input className="min-h-11" id="today-branch-city" maxLength={120} value={city} disabled={activity === 'select'} onChange={event => { setCity(event.target.value); clearResults(); }} />
            </div>
            <Button type="submit" variant="outline" className="min-h-11 font-normal" disabled={activity !== null || name.trim().length < 2}>{text.search}</Button>
          </form>
          <div role="status" className="text-sm text-muted-foreground empty:hidden">
            {activity === 'search' ? text.searching : activity === 'select' ? text.selecting : results?.length === 0 ? text.empty : null}
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!!results?.length && <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
            {results.map(branch => (
              <li key={branch.token}>
                <button type="button" disabled={activity !== null} onClick={() => void run('select', branch.token)} className="flex min-h-14 w-full items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-60">
                  <span className="min-w-0 break-words text-sm">{branch.name}<span className="mt-0.5 block text-muted-foreground">{branchAddressLabel(branch)}</span></span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>}
        </DialogContent>
      </Dialog>
    </WorkStatusPanel>
  );
}
