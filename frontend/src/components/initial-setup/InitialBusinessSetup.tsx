import { SetupRunProgress, setupRunState } from './SetupRunProgress';
import { LocalOSChatAvatar } from '@/components/operator/LocalOSChatAvatar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/services/api';
import { SetupFollowUp, type PreparationTask, type SetupPhotos } from './SetupFollowUp';

type Keyword = { text: string; views: number | null; source: string; dated: string };
type Proposal = {
  key: string;
  original: string;
  description: string;
  proposed: string;
  proposed_description: string;
  keywords: Keyword[];
  source_url?: string;
  source_quote?: string;
  source_origin?: string;
  price_conflict?: boolean;
  source_variants?: { url: string; description?: string; price_text?: string }[];
  accepted?: boolean;
};
type Source = {
  key: string;
  url: string;
  kind: 'website' | 'map' | 'social';
  provider: string;
  status: string;
  note?: string;
  found_on?: string;
  extraction?: { status: string };
  connection_required?: string;
  competitor: boolean;
  service_count: number;
  website_audit?: { status: string };
};
type Finding = { key: string; text: string; url: string; accepted?: boolean; observed_at?: string; quote?: string; origin?: string };
type Comparison = {
  url: string;
  name: string;
  platform: string;
  checked_at: string;
  our_checked_at: string;
  ours?: { rating?: string; reviews?: string };
  theirs?: { rating?: string; reviews?: string };
  our_services: string[];
  their_services: string[];
};
type Setup = {
  business_id: string;
  revision: number;
  can_edit: boolean;
  origin: string;
  provisional: boolean;
  profile: Record<string, string | null>;
  sources: Source[];
  services: Proposal[];
  seo_dirty: boolean;
  seo_prepared: boolean;
  saved: boolean;
  started: boolean;
  activity_type?: string;
  draft_status?: string | null;
  draft_ready?: boolean;
  report_ready?: boolean;
  preparation_progress?: PreparationTask[];
  photo_report?: SetupPhotos | null;
  category_keywords: Keyword[];
  facts: Finding[];
  profile_choices: (Finding & { field: string })[];
  comparisons: Comparison[];
  activity: { message: string; reply: string; at: string }[];
};
type SetupResponse = { available: boolean; can_edit?: boolean; setup?: Setup | null; message?: string };
type Action = { action: string; category?: string; key?: string; message?: string; name?: string; description?: string; text?: string };
type Invite = { email: string; invite_url?: string; login_path?: string; existing_account: boolean };

const fieldNames: Record<string, string> = {
  name: 'Название', city: 'Город', address: 'Адрес', website: 'Сайт', contact_phone: 'Телефон', contact_email: 'Email',
};
const platforms: Record<string, string> = { yandex: 'Яндекс Карты', '2gis': '2ГИС', google: 'Google Maps', telegram: 'Telegram', vk: 'ВКонтакте' };
const statuses: Record<string, string> = {
  added: 'Добавлен', queued: 'В очереди', running: 'Читаем', ready: 'Прочитан',
  unavailable: 'Не удалось прочитать', link_only: 'Есть ссылка',
};

const setupUrl = (id: string) => '/operator/initial-setup/' + encodeURIComponent(id);
const companyUrl = (path: string, businessId: string) => path + (path.includes('?') ? '&' : '?') + 'business_id=' + encodeURIComponent(businessId);

function visibleError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object' && 'response' in error) {
    const response = error.response;
    if (response && typeof response === 'object' && 'data' in response) {
      const data = response.data;
      if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') return data.error;
    }
  }
  return 'Не удалось загрузить или сохранить настройку. Попробуйте ещё раз.';
}

export function useInitialBusinessSetup(businessId: string | null, active: boolean) {
  const [data, setData] = useState<SetupResponse | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const context = active ? businessId : null;
  const generation = useRef(0);
  const mutation = useRef(0);
  const scope = useRef<string | null>(null);
  const inFlight = useRef(false);
  scope.current = context;
  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!context) return;
    const issued = ++generation.current;
    try {
      const response = await api.get(setupUrl(context), { signal });
      if (scope.current === context && generation.current === issued && !signal?.aborted) {
        setData(response.data);
        setError('');
      }
    } catch (err) {
      if (scope.current === context && generation.current === issued && !signal?.aborted) setError(visibleError(err));
    }
  }, [context]);
  useEffect(() => {
    mutation.current += 1;
    setData(null);
    setNotice('');
    setError('');
    setBusy(false);
    inFlight.current = false;
    if (!context) return;
    const controller = new AbortController();
    setLoading(true);
    void refresh(controller.signal).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [context, refresh]);

  const state = context && data?.setup?.business_id === context ? data.setup : null;
  const { reading, working: polling } = setupRunState(state);
  useEffect(() => {
    if (!context || !polling || busy) return;
    const controller = new AbortController();
    const interval = window.setInterval(() => {
      if (!inFlight.current) void refresh(controller.signal);
    }, 2500);
    return () => { window.clearInterval(interval); controller.abort(); };
  }, [context, polling, busy, refresh]);

  const send = async (action: Action) => {
    if (!context || inFlight.current) return false;
    inFlight.current = true;
    generation.current += 1;
    const issued = ++mutation.current;
    const isCurrent = () => scope.current === context && mutation.current === issued;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api.post(setupUrl(context), { ...action, revision: state?.revision });
      if (!isCurrent()) return false;
      setData(result.data);
      setNotice(result.data.message || '');
      return result.data.available;
    } catch (err) {
      if (!isCurrent()) return false;
      await refresh();
      if (isCurrent()) setError(visibleError(err));
      return false;
    } finally {
      if (isCurrent()) {
        inFlight.current = false;
        setBusy(false);
      }
    }
  };
  return { state, available: data?.available, canEdit: state?.can_edit ?? data?.can_edit ?? false, error, busy, loading, notice, reading, send, refresh };
}

function ViewLinks({ businessId }: { businessId: string }) {
  return <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Данные в кабинете">
    {[
      ['/dashboard/profile', 'Профиль компании'],
      ['/dashboard/card?tab=services', 'Услуги'],
      ['/dashboard/card?tab=keywords', 'Семантическое ядро'],
      ['/dashboard/profile?section=knowledge', 'Факты о компании'],
      ['/dashboard/card?tab=competitors', 'Конкуренты'],
    ].map(([path, text]) => <Link className="font-medium underline underline-offset-4" key={path} to={companyUrl(path, businessId)}>{text}</Link>)}
  </nav>;
}

function Services({ items, send, disabled }: { items: Proposal[]; send?: (action: Action) => Promise<boolean>; disabled: boolean }) {
  return <div className="space-y-2">
    {items.map(item => <details key={item.key} className="rounded-lg border p-3">
      <summary className="cursor-pointer font-medium">{item.original}{item.accepted ? ' · Сохранено' : ''}</summary>
      <div className="my-3 grid gap-4 text-sm sm:grid-cols-2">
        <div><h4 className="font-medium">Исходный вариант</h4><p>{item.original}</p><p className="text-muted-foreground">{item.description || 'Описание отсутствует'}</p></div>
        <div><h4 className="font-medium">Предлагаем</h4><p>{item.proposed}</p><p className="text-muted-foreground">{item.proposed_description || 'Описание пока не подготовлено'}</p></div>
      </div>
      <p className="mb-2 text-sm">Запросы по услуге · {item.keywords.map(keyword => keyword.text).join(', ')}</p>
      {item.price_conflict && !item.accepted && <div className="mb-2 rounded-md border p-2 text-sm" role="note">
        <p className="font-medium">В источниках разные цены. Проверьте и подтвердите описание услуги.</p>
        <ul>{item.source_variants?.map((variant, index) => <li key={variant.url + index}><a className="underline" href={variant.url} target="_blank" rel="noreferrer">Источник</a> · {variant.price_text || variant.description}</li>)}</ul>
      </div>}
      {item.source_quote && <blockquote className="mb-2 border-l-2 pl-2 text-sm text-muted-foreground">{item.source_origin === 'owner_text' ? 'Из предоставленного текста: ' : 'В источнике: '}{item.source_quote}</blockquote>}
      {item.source_url && <a className="text-sm underline" href={item.source_url} rel="noreferrer" target="_blank">Источник услуги</a>}
      {send && !item.accepted && <ServiceEdit key={item.key + item.proposed + item.proposed_description} item={item} send={send} disabled={disabled} />}
    </details>)}
  </div>;
}

function ServiceEdit({ item, send, disabled }: { item: Proposal; send: (action: Action) => Promise<boolean>; disabled: boolean }) {
  const [name, setName] = useState(item.proposed);
  const [description, setDescription] = useState(item.proposed_description);
  return <form className="mt-3 space-y-2" onSubmit={event => {
    event.preventDefault();
    void send({ action: 'service', key: item.key, name, description });
  }}>
    <label className="block space-y-1 text-sm">Название варианта<Input value={name} maxLength={240} onChange={event => setName(event.target.value)} required /></label>
    <label className="block space-y-1 text-sm">Описание варианта<textarea className="block w-full rounded-md border bg-background px-3 py-2" value={description} maxLength={1200} onChange={event => setDescription(event.target.value)} /></label>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" type="submit" disabled={disabled || !name.trim()}>Сохранить вариант</Button>
      <Button size="sm" type="button" variant="outline" disabled={disabled} onClick={() => void send({ action: 'service', key: item.key, name: item.original, description: item.description })}>Оставить исходный</Button>
    </div>
  </form>;
}

function Keywords({ state }: { state: Setup }) {
  return <div className="space-y-3">
    <p className="text-sm text-muted-foreground">Город компании · {state.profile.city || 'не указан'}. Частотность Wordstat — из сохранённых данных. Регион частотности источника может отличаться.</p>
    {[...(state.category_keywords?.length ? [{ key: 'activity-type', original: state.activity_type ?? 'Вид деятельности', keywords: state.category_keywords }] : []), ...state.services].map(item => <details className="rounded-lg border p-3" key={item.key}>
      <summary className="cursor-pointer font-medium">{item.original}</summary>
      <ul className="mt-2 space-y-2 text-sm">
        {item.keywords.map(keyword => <li key={keyword.text}>
          <span>{keyword.text}</span>
          <p className="text-muted-foreground">{[keyword.source, keyword.dated, typeof keyword.views === 'number' ? keyword.views.toLocaleString('ru-RU') + ' показов' : 'частотность не подтверждена'].filter(Boolean).join(' · ')}</p>
        </li>)}
      </ul>
    </details>)}
  </div>;
}

function Comparisons({ rows }: { rows: Comparison[] }) {
  return <div className="space-y-3">{rows.map(row => <details key={row.url} className="rounded-lg border p-3">
    <summary className="cursor-pointer font-medium">{row.name} · {platforms[row.platform] || row.platform}</summary>
    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
      <div><h4 className="font-medium">Ваша компания</h4>
        {row.ours ? <p>Оценка {row.ours.rating || '—'} · Отзывы {row.ours.reviews || '—'}</p> : <p>Нужен снимок вашей карточки на той же площадке.</p>}
        {row.our_checked_at && <p className="text-muted-foreground">Снимок от {row.our_checked_at.slice(0, 10)}</p>}
        {row.our_services.length > 0 && <p className="text-muted-foreground">{row.our_services.join(', ')}</p>}
      </div>
      <div><h4 className="font-medium">Конкурент</h4><p>Оценка {row.theirs?.rating || '—'} · Отзывы {row.theirs?.reviews || '—'}</p>
        {row.checked_at && <p className="text-muted-foreground">Снимок от {row.checked_at.slice(0, 10)}</p>}
        {row.their_services.length > 0 && <p className="text-muted-foreground">{row.their_services.join(', ')}</p>}
      </div>
    </div>
    <a className="mt-2 inline-block text-sm underline" href={row.url} rel="noreferrer" target="_blank">Открыть источник</a>
  </details>)}</div>;
}

export function InitialSetupMenuResult({ businessId, section }: { businessId: string | null | undefined; section: 'services' | 'keywords' | 'competitors' | 'profile' }) {
  const setup = useInitialBusinessSetup(businessId || null, Boolean(businessId) && import.meta.env.VITE_LOCALOS_INITIAL_SETUP_ENABLED === 'true');
  const state = setup.state;
  if (!state) return null;
  if (section === 'services' && state.services.length) return <section className="space-y-3 rounded-lg border bg-card p-4">
    <h3 className="font-semibold">Предложения первичной настройки</h3>
    {setup.error && <p role="alert" className="text-sm text-destructive">{setup.error}</p>}
    {setup.notice && <p role="status" className="text-sm">{setup.notice}</p>}
    <Services items={state.services} send={state.can_edit ? setup.send : undefined} disabled={setup.busy || state.seo_dirty} />
  </section>;
  if (section === 'keywords' && (state.services.length || state.category_keywords?.length)) return <section className="space-y-3 rounded-lg border bg-card p-4">
    <h3 className="font-semibold">Семантическое ядро компании</h3><Keywords state={state} />
  </section>;
  if (section === 'competitors' && state.comparisons.length) return <section className="space-y-3 rounded-lg border bg-card p-4">
    <h3 className="font-semibold">Сравнение по добавленным карточкам</h3><Comparisons rows={state.comparisons} />
  </section>;
  const savedSocial = state.sources.filter(source => source.kind === 'social' && !source.competitor);
  if (section === 'profile') return <section className="space-y-2 rounded-lg border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-semibold">Первичная настройка</h3><p className="text-sm text-muted-foreground">{state.saved && !state.seo_dirty ? 'Кабинет сохранён' : 'Подготовка продолжается'}</p></div>
      <Button variant="outline" size="sm" asChild><Link to={companyUrl('/dashboard/operator?setup=1', state.business_id)}>Открыть в чате</Link></Button>
    </div>
    {savedSocial.length > 0 && <><h4 className="text-sm font-medium">Публичные соцсети и мессенджеры</h4>
      <ul className="space-y-1">{savedSocial.map(source => <li key={source.key}><a className="text-sm underline" href={source.url} rel="noreferrer" target="_blank">{platforms[source.provider] || source.provider}</a>{source.found_on && <span className="ml-2 text-sm text-muted-foreground">Найдено на сайте</span>}</li>)}</ul></>}
  </section>;
  return null;
}

function Handoff({ state }: { state: Setup }) {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<Invite | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = result?.invite_url || (result?.login_path ? window.location.origin + result.login_path : '');
  return <details className="rounded-lg border p-3">
    <summary className="cursor-pointer font-medium">Подготовить доступ владельцу</summary>
    <form className="mt-3 space-y-2" onSubmit={async event => {
      event.preventDefault();
      setPending(true);
      setError('');
      setResult(null);
      setCopied(false);
      try {
        const response = await api.post(setupUrl(state.business_id) + '/owner', { email, revision: state.revision });
        setResult(response.data);
      } catch (err) { setError(visibleError(err)); }
      finally { setPending(false); }
    }}>
      <label className="block space-y-1 text-sm">Почта для входа владельца<Input type="email" required value={email} onChange={event => { setEmail(event.target.value); setResult(null); }} /></label>
      <p className="text-sm text-muted-foreground">Проверьте получателя. Ссылку можно скопировать после подготовки доступа.</p>
      <Button size="sm" disabled={pending || !email.trim()}>Подтвердить получателя</Button>
    </form>
    {error && <p className="mt-2 text-sm text-destructive" role="alert">{error}</p>}
    {result && <div className="mt-2 space-y-2" role="status">
      <p>{result.existing_account ? 'Владелец может войти с существующим паролем.' : 'Ссылка для первого входа подготовлена.'} {result.email}</p>
      <div className="flex flex-wrap gap-2">
        <Input readOnly value={link} className="min-w-0 flex-1" aria-label="Ссылка для владельца" onFocus={event => event.target.select()} />
        <Button size="sm" variant="outline" onClick={() => void navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => setError('Выделите ссылку и скопируйте её вручную.'))}>{copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}</Button>
      </div>
    </div>}
  </details>;
}


function SourceTextForm({ source, send, disabled }: { source: Source; send: (action: Action) => Promise<boolean>; disabled: boolean }) {
  const [text, setText] = useState('');
  const id = 'source-text-' + source.key;
  return <details className="mt-2 rounded-md border p-2">
    <summary className="cursor-pointer text-sm font-medium">Вставить данные из источника</summary>
    <form className="mt-2 space-y-2" onSubmit={async event => {
      event.preventDefault();
      if (await send({ action: 'source_text', key: source.key, text })) setText('');
    }}>
      <p className="text-xs text-muted-foreground">Вставьте описание компании, перечень услуг или прайс. После разбора проверьте предложенные значения. Текст будет отмечен как предоставленный вами.</p>
      <label className="block text-sm" htmlFor={id}>Текст из источника</label>
      <textarea id={id} className="block min-h-32 w-full rounded-md border bg-background px-3 py-2 text-sm" maxLength={12000} value={text} disabled={disabled} onChange={event => setText(event.target.value)} />
      <Button size="sm" disabled={disabled || text.trim().length < 15}>Разобрать текст</Button>
    </form>
  </details>;
}

export function InitialSetupChat({ setup, isStaff, onExit }: { setup: ReturnType<typeof useInitialBusinessSetup>; isStaff: boolean; onExit: () => void }) {
  const { state, send, available, loading, canEdit, error, notice, busy } = setup;
  if (loading || available === undefined && !error) return <div role="status" className="flex items-center gap-2"><LocalOSChatAvatar />Открываем настройку компании…</div>;
  if (available !== true) return <div className="space-y-3"><p role="status">{error || 'Первичная настройка пока недоступна для этой компании.'}</p>
    {error && <Button variant="outline" onClick={() => void setup.refresh()}>Повторить</Button>}
    <Button variant="ghost" onClick={onExit}>Вернуться к рабочему чату</Button></div>;
  const sourceGroups: { kind: Source['kind']; label: string }[] = [
    { kind: 'website', label: 'Сайт' }, { kind: 'map', label: 'Карты' }, { kind: 'social', label: 'Соцсети и мессенджеры' },
  ];
  const run = setupRunState(state);
  return <section className="mx-auto max-w-4xl space-y-4 rounded-xl border bg-card p-4" aria-labelledby="initial-setup-title">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><h2 id="initial-setup-title" className="text-lg font-semibold">Первичная настройка компании</h2>
        <p className="text-sm text-muted-foreground">{state?.profile.name || 'Подготовьте профиль, услуги и сведения для контента.'}</p></div>
      <Button size="sm" variant="ghost" onClick={onExit}>Рабочий чат</Button>
    </div>
    {state && <SetupRunProgress state={state} />}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {!state ? canEdit && <Button onClick={() => void send({ action: 'start' })} disabled={busy}>Начать настройку</Button> : <>
      {!state.sources.length && !state.saved && <p className="text-sm">Пришлите ссылку на карты, сайт или соцсеть. LocalOS соберёт данные и подготовит черновик кабинета.</p>}
      <details className="text-sm"><summary className="cursor-pointer">Как дополнить данные</summary><p className="pt-1 text-muted-foreground">Для сравнения добавьте «Конкурент:» перед ссылкой на карту. Напишите «Вид деятельности: …» или «Услуга: название | описание». Для контактов используйте «Телефон: …» и «Почта: …».</p></details>
      {state.activity.slice(-2).map(item => <div key={item.at} className="space-y-1 text-sm">
        <p className="text-muted-foreground">{item.message}</p><p>{item.reply}</p>
      </div>)}
      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer font-medium">Данные компании</summary>
        <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
          {state.activity_type && <div><dt className="text-muted-foreground">Вид деятельности</dt><dd className="font-medium">{state.activity_type}</dd></div>}
          {Object.entries(fieldNames).filter(([key]) => Boolean(state.profile[key])).map(([key, label]) => <div key={key} className="min-w-0">
            <dt className="text-muted-foreground">{label}</dt><dd className="break-words font-medium">{state.profile[key]}</dd></div>)}
        </dl>
      </details>
      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer font-medium">Сайт, карты и соцсети · {state.sources.length}</summary>
        {sourceGroups.map(group => <section key={group.kind} className="mt-3 border-t pt-2">
          <h3 className="text-sm font-medium">{group.label}</h3>
          <ul className="divide-y">
          {state.sources.filter(source => source.kind === group.kind).map(source => <li key={source.key} className="space-y-1 py-2 text-sm">
            <div className="flex flex-wrap justify-between gap-x-2">
              <a href={source.url} target="_blank" rel="noreferrer" className="min-w-0 break-all underline">{source.competitor ? 'Конкурент · ' : ''}{platforms[source.provider] || (source.kind === 'website' ? 'Сайт' : source.provider)}</a>
              <span>{statuses[source.status] || source.status}{source.service_count > 0 ? ' · Услуг: ' + source.service_count : ''}</span>
            </div>
            {source.found_on && <p className="text-muted-foreground">Найдено на сайте</p>}
            {source.note && <p className="text-muted-foreground">{source.note}</p>}
              {source.extraction?.status === 'ready' && <p className="text-xs text-muted-foreground">Данные разобраны. Проверьте найденные поля и услуги перед сохранением.</p>}
              {source.connection_required === 'vk' && <Link className="text-sm underline" to={companyUrl('/dashboard/settings', state.business_id)}>Подключить VK в настройках</Link>}
              {state.can_edit && source.kind !== 'map' && !source.competitor && source.status === 'ready' && <Button size="sm" variant="outline" disabled={busy} onClick={() => void send({ action: 'source_refresh', key: source.key })}>Перечитать источник</Button>}
              {state.can_edit && source.kind !== 'map' && !source.competitor && <SourceTextForm key={source.key} source={source} send={send} disabled={busy || source.status === 'queued' || source.status === 'running'} />}

            {state.can_edit && <div className="flex flex-wrap gap-1">
              {(source.status === 'unavailable' || (source.status === 'link_only' && source.provider === 'vk') || (source.status === 'ready' && source.extraction?.status === 'unavailable')) && <Button size="sm" variant="outline" disabled={busy} onClick={() => void send({ action: 'retry', key: source.key })}>Повторить сбор</Button>}
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void send({ action: 'remove', key: source.key })}>Исключить из подготовки</Button>
            </div>}
          </li>)}
          </ul>
          {!state.sources.some(source => source.kind === group.kind) && <p className="text-sm text-muted-foreground">Ссылок пока нет.</p>}
        </section>)}
        {!state.sources.length && <p className="mt-2 text-sm text-muted-foreground">Можно продолжить с текущим каталогом и профилем.</p>}
      </details>
      {state.profile_choices.length > 0 && <details className="rounded-lg border p-3">
        <summary className="cursor-pointer font-medium">Проверить найденные контакты и адрес</summary>
        <ul className="mt-2 space-y-2 text-sm">{state.profile_choices.map(item => <li key={item.key} className="space-y-1">
          <p><strong>{fieldNames[item.field] || item.field}</strong> · {item.text}</p><p className="text-muted-foreground">Сейчас · {state.profile[item.field] || 'не заполнено'}</p>
          {item.quote && <blockquote className="border-l-2 pl-2 text-sm text-muted-foreground">{item.origin === 'owner_text' ? 'Из предоставленного текста: ' : 'В источнике: '}{item.quote}</blockquote>}
          {item.url && <a className="mr-2 underline" href={item.url} target="_blank" rel="noreferrer">Источник</a>}
          {state.can_edit && item.text !== state.profile[item.field] && <Button size="sm" variant="outline" disabled={busy} onClick={() => void send({ action: 'profile', key: item.key })}>Использовать это значение</Button>}
        </li>)}</ul>
      </details>}
      {state.services.length > 0 && <details className="rounded-lg border p-3"><summary className="mb-2 cursor-pointer font-medium">Услуги и предложенные изменения · {state.services.length}</summary>
        {state.services.some(item => item.price_conflict && !item.accepted) && <p className="mb-2 text-sm" role="status">Перед сохранением выберите цены в услугах с разными данными источников.</p>}
        <Services items={state.services} send={state.can_edit ? send : undefined} disabled={busy || state.seo_dirty} /></details>}
      {state.seo_prepared && (state.services.length > 0 || Boolean(state.category_keywords?.length)) && <details className="space-y-2 rounded-lg border p-3">
        <summary className="cursor-pointer font-medium">Семантическое ядро</summary>
        <Keywords state={state} />
      </details>}
      {state.facts.length > 0 && <details className="rounded-lg border p-3">
        <summary className="cursor-pointer font-medium">Факты для контента · {state.facts.length}</summary>
        <ul className="mt-2 space-y-3 text-sm">{state.facts.map(fact => <li key={fact.key}>
          <p>{fact.text}</p><a className="mr-2 underline" href={fact.url} target="_blank" rel="noreferrer">Источник · {fact.observed_at?.slice(0, 10)}</a>
          {fact.accepted ? <span>Сохранено</span> : state.can_edit && <Button size="sm" variant="outline" disabled={busy} onClick={() => void send({ action: 'fact', key: fact.key })}>Подтвердить факт</Button>}
        </li>)}</ul>
      </details>}
      {state.comparisons.length > 0 && <Comparisons rows={state.comparisons} />}
      {state.can_edit && !state.started && <Button disabled={busy} onClick={() => void send({ action: 'start' })}>Начать настройку</Button>}
      {state.can_edit && state.started && !run.working && (state.sources.some(source => source.status === 'added') ?
        <Button disabled={busy} onClick={() => void send({ action: 'read' })}>Собрать данные</Button> :
        run.preparingFailed ?
          <Button disabled={busy} onClick={() => void send({ action: 'draft_retry' })}>Повторить подготовку</Button> :
        run.review && !state.saved ?
          <Button disabled={busy} onClick={() => void send({ action: 'save' })}>Сохранить кабинет</Button> :
        !run.waitingForSource && (!state.seo_prepared || state.seo_dirty) &&
          <Button disabled={busy} onClick={() => void send({ action: 'prepare' })}>Разобрать услуги и подобрать запросы</Button>)}
      {run.review && !state.services.length && <p className="text-sm text-muted-foreground">Услуг пока не найдено. Добавьте услугу в каталоге или пришлите ссылку на источник.</p>}
      {state.started && !run.working && (state.saved || run.review || state.photo_report || state.sources.some(source => source.status === 'ready')) && <SetupFollowUp key={'follow-up:' + state.business_id} businessId={state.business_id} revision={state.revision}
        saved={state.saved && !state.seo_dirty} canEdit={state.can_edit} busy={busy}
        reportReady={state.report_ready} tasks={state.preparation_progress} photos={state.photo_report} send={send} refresh={setup.refresh} />}
      {isStaff && state.saved && !run.working && !state.seo_dirty && <Handoff key={'handoff:' + state.business_id} state={state} />}
      <ViewLinks businessId={state.business_id} />
    </>}
  </section>;
}
