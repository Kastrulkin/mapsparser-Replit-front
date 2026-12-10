import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Link2, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { miniAppLaunchParams } from '@/lib/miniAppPlatform';
import { teamWorkJson } from '@/lib/teamWorkRequest';

type Member = { id: string; name: string; platforms: string[] };
type Photo = { id: string; name: string };
type Task = {
  id: string;
  version: number;
  title: string;
  status: string;
  due_at: string;
  expected: string;
  assignee_name: string;
  owner_name: string;
  platform: string;
  review_platform: string;
  reminder: boolean;
  assigned_to_me: boolean;
  assigned_by_me: boolean;
  result?: { text: string; attachments: Photo[] };
  feedback: string;
};
type Data = { can_manage: boolean; can_submit: boolean; members: Member[]; review_platforms: string[]; tasks: Task[] };
type TaskRequest = (path?: string, body?: object | FormData) => Promise<Task>;

const platforms: Record<string, string> = { max: 'MAX', telegram: 'Telegram' };
const statuses: Record<string, string> = { in_progress: 'В работе', waiting: 'На проверке', completed: 'Принято' };
const statusClasses: Record<string, string> = {
  in_progress: 'bg-white/10 text-zinc-200',
  waiting: 'miniapp-bronze-active',
  completed: 'bg-emerald-500/10 text-emerald-300',
};
const selectClass = 'min-h-11 w-full rounded-lg border border-white/15 bg-background px-3 text-base text-foreground';
const accent = 'miniapp-primary-action min-h-11';
const INTEGRATIONS_URL = 'https://localos.pro/dashboard/settings/integrations';

function ChannelField({ label, options, value, onChange }: {
  label: string; options: string[]; value: string; onChange: (value: string) => void;
}) {
  return <label className="block space-y-1.5 text-sm">
    <span>{label}</span>
    <select value={value} onChange={event => onChange(event.target.value)} className={selectClass}>
      <option value="">Только в LocalOS</option>
      {options.map(channel => <option value={channel} key={channel}>{platforms[channel]}</option>)}
    </select>
  </label>;
}

function NewTask({ data, channel, request, created, cancel }: {
  data: Data; channel: string; request: TaskRequest; created: (task: Task) => void; cancel: () => void;
}) {
  const [assignee, setAssignee] = useState('');
  const [platform, setPlatform] = useState('');
  const preferred = channel.startsWith('max') ? 'max' : channel.startsWith('telegram') ? 'telegram' : '';
  const [reviewPlatform, setReviewPlatform] = useState(data.review_platforms.includes(preferred) ? preferred : data.review_platforms[0] || '');
  const [reminder, setReminder] = useState(false);
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(crypto.randomUUID());
  const member = data.members.find(person => person.id === assignee);
  const canRemind = Boolean(platform && due && new Date(due).getTime() > Date.now() + 7_200_000);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const task: Task = await request('', {
        request_id: requestId.current, title: fields.get('title'), expected: fields.get('expected'),
        due_at: new Date(due).toISOString(), assignee, platform, reminder, review_platform: reviewPlatform,
      });
      created(task);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось поставить задачу.');
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} aria-label="Новое поручение" className="space-y-3">
    <fieldset disabled={busy} className="space-y-3">
      <label className="block space-y-1.5 text-sm">
        <span>Что сделать</span><Textarea name="title" required autoFocus maxLength={300} rows={2} />
      </label>
      <label className="block space-y-1.5 text-sm">
        <span>Ответственный</span>
        <select required value={assignee} onChange={event => {
          const id = event.target.value;
          const options = data.members.find(person => person.id === id)?.platforms || [];
          setAssignee(id); setPlatform(options.includes(preferred) ? preferred : options[0] || ''); setReminder(false);
        }} className={selectClass}>
          <option value="">Выбрать сотрудника</option>
          {data.members.map(person => <option value={person.id} key={person.id}>{person.name}</option>)}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm">
        <span>Срок</span>
        <Input type="datetime-local" required value={due} className="min-h-11 min-w-0 bg-background text-base"
          onChange={event => { setDue(event.target.value); setReminder(false); }} />
      </label>
      <label className="block space-y-1.5 text-sm">
        <span>Что прислать на проверку</span><Textarea name="expected" maxLength={500} rows={2} placeholder="Например, три фото работ" />
      </label>
      {!!member?.platforms.length && <ChannelField label="Уведомить сотрудника" options={member.platforms} value={platform}
        onChange={value => { setPlatform(value); setReminder(false); }} />}
      {canRemind && <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" checked={reminder} onChange={event => setReminder(event.target.checked)} className="size-4 accent-amber-600" />
        Напоминать каждые 2 часа до срока
      </label>}
      {!!data.review_platforms.length && <ChannelField label="Когда результат на проверке, сообщить мне" options={data.review_platforms}
        value={reviewPlatform} onChange={setReviewPlatform} />}
    </fieldset>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex gap-2">
      <Button className={accent} disabled={busy}>{busy ? 'Назначаем…' : 'Назначить задачу'}</Button>
      <Button type="button" variant="ghost" className="min-h-11" onClick={cancel} disabled={busy}>Отмена</Button>
    </div>
  </form>;
}

function TaskDetails({ task, canSubmit, channel, request, updated, open, changeOpen, headers, businessId, compact }: {
  task: Task; canSubmit: boolean; channel: string; request: TaskRequest; updated: (task: Task) => void;
  open: boolean; changeOpen: () => void; headers: () => Record<string, string>; businessId: string; compact: boolean;
}) {
  const [report, setReport] = useState('');
  const [feedback, setFeedback] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(crypto.randomUUID());

  async function change(action: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const fields = { action, request_id: requestId.current, version: String(task.version), channel };
      const body = new FormData();
      Object.entries(fields).forEach(([key, value]) => body.set(key, value));
      body.set('report', report);
      photos.forEach(photo => body.append('photos', photo));
      const next: Task = await request('/' + task.id + '/result', action === 'submit' ? body : { ...fields, feedback });
      requestId.current = crypto.randomUUID();
      setReport(''); setPhotos([]); setFeedback('');
      updated(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось обновить задачу.');
    } finally {
      setBusy(false);
    }
  }

  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const photoRequest = useRef<AbortController | null>(null);
  useEffect(() => () => photoRequest.current?.abort(), []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  async function viewPhoto(photo: Photo) {
    photoRequest.current?.abort();
    const controller = new AbortController();
    photoRequest.current = controller;
    setPhotoLoading(true);
    setError('');
    try {
      const path = '/api/operator/team-tasks/' + task.id + '/attachments/' + photo.id;
      const response = await fetch(path + '?business_id=' + encodeURIComponent(businessId), { headers: headers(), signal: controller.signal });
      if (!response.ok) throw new Error('Не удалось открыть фото.');
      const image = await response.blob();
      controller.signal.throwIfAborted();
      setPreview({ url: URL.createObjectURL(image), name: photo.name });
    } catch {
      if (!controller.signal.aborted) setError('Не удалось открыть фото.');
    } finally {
      if (!controller.signal.aborted) setPhotoLoading(false);
    }
  }

  return <li className="border-t border-current/10">
    <button type="button" aria-expanded={open} onClick={changeOpen} className="flex min-h-14 w-full items-center gap-3 py-2.5 text-left">
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-medium">{task.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {compact && <span className={`rounded-md px-1.5 py-0.5 font-medium ${statusClasses[task.status] || ''}`}>{statuses[task.status] || task.status}</span>}
          <span className="min-w-0 break-words">{task.assigned_by_me ? task.assignee_name : task.owner_name}</span>
          {!compact && <><span aria-hidden="true">·</span> {statuses[task.status] || task.status}</>}
        </span>
      </span>
      <ChevronDown aria-hidden="true" className={open ? 'size-4 shrink-0 rotate-180' : 'size-4 shrink-0'} />
    </button>
    {open && <div className="space-y-3 pb-4 text-sm">
      <p className="text-muted-foreground">До {new Date(task.due_at).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}{task.reminder && task.status === 'in_progress' ? ` · каждые 2 часа в ${platforms[task.platform]}` : ''}</p>
      {task.expected && <p className="whitespace-pre-wrap break-words"><strong>{compact ? 'Что сдать' : 'На проверку'}</strong><br />{task.expected}</p>}
      {task.feedback && <p className="whitespace-pre-wrap break-words"><strong>Что исправить</strong><br />{task.feedback}</p>}
      {task.result && <div className="space-y-2">
        {task.result.text && <p className="whitespace-pre-wrap break-words">{task.result.text}</p>}
        {task.result.attachments.map(photo => <Button type="button" variant="outline" className="min-h-11 max-w-full" key={photo.id} disabled={photoLoading} onClick={() => void viewPhoto(photo)}>
          <span className="truncate">{photo.name}</span>
        </Button>)}
        {preview && <figure className="space-y-2">
          <img src={preview.url} alt={preview.name} className="max-h-96 w-full rounded-lg object-contain" />
          <Button type="button" variant="ghost" className="min-h-11" onClick={() => setPreview(null)}>Свернуть фото</Button>
        </figure>}
      </div>}
      {canSubmit && task.assigned_to_me && task.status === 'in_progress' && <div className="space-y-2">
        <Textarea aria-label="Результат задачи" value={report} onChange={event => setReport(event.target.value)} maxLength={2000} placeholder="Короткий отчёт" />
        <label className="block text-muted-foreground">Фото (до 10 МБ суммарно)
          <Input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event => setPhotos(Array.from(event.target.files || []))} className="mt-1 min-h-11 text-sm" />
        </label>
        <Button className={accent} disabled={busy || (!report.trim() && !photos.length)} onClick={() => void change('submit')}>
          {task.review_platform ? `Сдать и уведомить в ${platforms[task.review_platform]}` : 'Сдать на проверку'}
        </Button>
      </div>}
      {canSubmit && task.assigned_by_me && task.status === 'waiting' && <div className="space-y-2">
        <Textarea aria-label="Что исправить" value={feedback} onChange={event => setFeedback(event.target.value)} maxLength={500} placeholder={compact ? 'Что исправить?' : 'Если нужна доработка, напишите что исправить'} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} className={accent} onClick={() => void change('accept')}>Принять</Button>
          <Button disabled={busy || !feedback.trim()} variant="outline" className="min-h-11" onClick={() => void change('return')}>Вернуть</Button>
        </div>
      </div>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>}
  </li>;
}

export function TeamTasks({ businessId, channel, headers, compact = false }: {
  businessId: string; channel: string; headers: () => Record<string, string>; compact?: boolean;
}) {
  const launch = miniAppLaunchParams();
  const selected = launch.get('item_type') === 'team_task' ? launch.get('item_id') || '' : '';
  const [openTask, setOpenTask] = useState(selected);
  const [data, setData] = useState<Data | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const auth = useRef(headers); auth.current = headers;
  const lifetime = useRef<AbortController | null>(null);

  async function request(path = '', body?: object | FormData) {
    const signal = lifetime.current?.signal;
    const query = new URLSearchParams({ business_id: businessId });
    if (selected && !path && body === undefined) query.set('item_id', selected);
    const multipart = body instanceof FormData;
    const { response, body: value } = await teamWorkJson('/api/operator/team-tasks' + path + '?' + query, {
      signal, method: body === undefined ? 'GET' : 'POST',
      headers: { ...auth.current(), ...(multipart ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
    });
    signal?.throwIfAborted();
    if (!response.ok) {
      if ([401, 403].includes(response.status)) { setData(null); setShowForm(false); }
      throw new Error(value.error || 'Не удалось открыть поручения.');
    }
    return value;
  }

  async function reload() {
    setError('');
    try {
      const value: Data = await request();
      setData(value);
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
        setError(reason instanceof Error ? reason.message : 'Не удалось открыть поручения.');
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    setOpenTask(selected);
    void reload();
    return () => controller.abort();
    // The parent keys the component by business and channel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  function updated(task: Task) {
    setData(current => current && ({ ...current, tasks: current.tasks.some(row => row.id === task.id)
      ? current.tasks.map(row => row.id === task.id ? task : row)
      : [task, ...current.tasks] }));
  }

  const tasks = data?.tasks || [];
  const archived = (task: Task) => compact && task.status === 'completed' && task.id !== openTask;
  const accepted = tasks.filter(archived);
  const visible = tasks.filter(task => !archived(task));
  const renderTask = (task: Task) => <TaskDetails key={task.id + ':' + task.version} task={task}
    canSubmit={Boolean(data?.can_submit)} channel={channel} businessId={businessId} open={openTask === task.id}
    changeOpen={() => setOpenTask(openTask === task.id ? '' : task.id)} headers={headers} request={request}
    updated={updated} compact={compact} />;

  return <section aria-label="Отдельные поручения" className={compact
    ? "miniapp-panel space-y-3 p-4" : "space-y-3 rounded-2xl border border-current/10 bg-black/5 p-3 sm:p-4"}>
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <div className="flex min-w-0 items-center gap-1">
        <h3 className="font-semibold">Поручения</h3>
        {compact && (error || tasks.length > 0) && <Button type="button" variant="ghost" size="icon"
          className="size-11 shrink-0 text-muted-foreground" aria-label="Обновить поручения" onClick={() => void reload()}>
          <RefreshCw aria-hidden="true" className="size-4" />
        </Button>}
      </div>
      {data?.can_manage && !showForm && !!data.members.length && <Button variant={compact ? "ghost" : "outline"}
        className={compact ? "miniapp-bronze-active min-h-11 rounded-xl px-3" : "min-h-11"}
        onClick={() => { setShowForm(true); setNotice(''); }}>
        <Plus aria-hidden="true" className="mr-1 size-4" />Поставить задачу
      </Button>}
    </div>
    {!compact && data?.can_manage && <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2"><Link2 aria-hidden="true" className="size-4" />YouGile или Trello</span>
      <a className="inline-flex min-h-10 items-center text-foreground underline underline-offset-4" href={INTEGRATIONS_URL} target="_blank" rel="noreferrer">Настроить подключение</a>
    </div>}
    {data?.can_manage && !data.members.length && <p className="text-sm text-muted-foreground">Добавьте сотрудника в «Бизнес и команда».</p>}
    {showForm && data && <NewTask data={data} channel={channel} request={request} cancel={() => setShowForm(false)} created={task => {
      updated(task); setOpenTask(task.id); setShowForm(false); setNotice('Задача назначена.');
    }} />}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {!data && !error && <p className="text-sm text-muted-foreground">Загрузка поручений…</p>}
    {data && !tasks.length && !showForm && <p className="text-sm text-muted-foreground">Поручений пока нет.</p>}
    {visible.length > 0 && <ul>{visible.map(renderTask)}</ul>}
    {accepted.length > 0 && <details className="group border-t border-white/10">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 py-2 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
        Принятые · {accepted.length}
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <ul>{accepted.map(renderTask)}</ul>
    </details>}
    {compact && data?.can_manage && !showForm && <a
      className="flex min-h-11 items-center gap-2 border-t border-white/10 pt-2 text-xs text-muted-foreground hover:text-foreground"
      href={INTEGRATIONS_URL} target="_blank" rel="noreferrer">
      <Link2 aria-hidden="true" className="size-4 shrink-0" />Подключить YouGile или Trello
    </a>}
    {!compact && (error || tasks.length > 0) && <Button variant="ghost" className="min-h-11" onClick={() => void reload()}>Обновить поручения</Button>}
  </section>;
}
