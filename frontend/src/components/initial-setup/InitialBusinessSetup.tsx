import { ServiceAnalysisNote, ServiceChangeReason, type ServiceAnalysis, type ServiceExplanation } from '@/components/initial-setup/ServiceChangeReason';
import { SetupReply, SetupRunProgress, counted, setupRunState, setupSourceLabel, type SetupOpportunitySummary, type SetupProgressSource } from './SetupRunProgress';
import { hasServiceEdit } from '@/components/dashboard/cardServicesLogic';
import { ServiceProposals } from './ServiceProposals';
import type { WebsiteAudit } from './useInitialBusinessSetup';
import { FunnelHint, type FunnelHintScope, type ListingReviewStage } from '@/components/dashboard/FunnelHint';
import { branchAddressLabel } from '@/lib/registrationBranch';
import { registrationProgress, reviewTexts, type RegistrationMapCheck } from '@/pages/dashboard/TodayRegistrationMapCheck';
import { LocalOSChatAvatar } from '@/components/operator/LocalOSChatAvatar';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { api } from '@/services/api';
import { SetupNextStep, SetupReportDownload, SetupPhotoResults, type PreparationTask, type SetupPhotos } from './SetupFollowUp';
import { NetworkSetupPanel, networkChatRequest, type NetworkSetupRequest } from './NetworkSetupPanel';

type Keyword = { match_type?: 'direct' | 'variant' | 'broader'; region?: string; region_id?: string; text: string; views: number | null; source: string; dated: string };
type Proposal = ServiceExplanation & {
  seo_revision?: number;
  has_original?: boolean;
  key: string;
  original: string;
  description: string;
  proposed: string;
  proposed_description: string;
  keywords: Keyword[];
  related_query?: Keyword;
  source_url?: string;
  source_quote?: string;
  source_origin?: string;
  price_conflict?: boolean;
  source_variants?: { url: string; description?: string; price_text?: string }[];
  accepted?: boolean;
};
type Source = SetupProgressSource & {
  website_audit?: WebsiteAudit;
  connection_required?: string;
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
type OwnerBotLinks = { telegram?: string; max?: string };
type Setup = {
  service_ai?: ServiceAnalysis;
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
  owner_bot_links?: OwnerBotLinks;
  viewer_is_owner?: boolean;
  started: boolean;
  activity_type?: string;
  draft_status?: string | null;
  draft_ready?: boolean;
  report_ready?: boolean;
  preparation_progress?: PreparationTask[];
  opportunities?: SetupOpportunitySummary | null;
  photo_report?: SetupPhotos | null;
  category_keywords: Keyword[];
  facts: Finding[];
  profile_choices: (Finding & { field: string })[];
  comparisons: Comparison[];
  activity: { message: string; reply: string; at: string }[];
};
type SetupResponse = { available: boolean; registration_map_check?: RegistrationMapCheck; can_edit?: boolean; setup?: Setup | null; message?: string; network_business_id?: string | null; can_enable_network?: boolean };
type Action = { action: string; category?: string; key?: string; message?: string; name?: string; description?: string; text?: string; auto?: boolean; confirmed?: boolean };
type Invite = { email: string; invite_url?: string; login_path?: string; existing_account: boolean };

const fieldNames: Record<string, string> = {
  name: 'Название', city: 'Город', address: 'Адрес', website: 'Сайт', contact_phone: 'Телефон', contact_email: 'Email',
};
const platforms: Record<string, string> = { yandex: 'Яндекс Карты', '2gis': '2ГИС', google: 'Google Maps', telegram: 'Telegram', vk: 'ВКонтакте' };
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
  const [networkRequest, setNetworkRequest] = useState<NetworkSetupRequest | null>(null);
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
    setNetworkRequest(null);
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
  const { reading, working, searchingOpportunities } = setupRunState(state);
  const registrationCheck = context && data?.registration_map_check?.business_id === context
    ? data.registration_map_check : undefined;
  const polling = working || searchingOpportunities || registrationCheck?.status === 'running' || registrationCheck?.result?.details_status === 'running';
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
    if (data?.network_business_id === context && (state?.can_edit ?? data.can_edit) && action.message) {
      const request = networkChatRequest(action.message);
      if (request) {
        setNetworkRequest(request);
        return true;
      }
    }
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
      setData(current => ({ ...result.data, registration_map_check: current?.registration_map_check }));
      const submittedMessage = action.action === 'message' || action.action === 'start';
      if (!submittedMessage) setNotice(result.data.message || '');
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
  return { state, registrationCheck, available: data?.available, canEdit: state?.can_edit ?? data?.can_edit ?? false, error, busy, loading, notice, reading, send, refresh,
    networkBusinessId: data?.network_business_id === context ? context : null,
    canEnableNetwork: data?.can_enable_network === true, networkRequest };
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
        {hasServiceEdit(item) || item.accepted
          ? <div><h4 className="font-normal">{item.accepted ? 'Сохранено' : 'Предлагаем'}</h4><p>{item.proposed}</p><p className="text-muted-foreground">{item.proposed_description || 'Без описания'}</p></div>
          : !item.price_conflict && <p className="text-muted-foreground">Без правок</p>}
      </div>
      <ServiceChangeReason item={item} />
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
    <p className="text-sm text-muted-foreground">Город компании · {state.profile.city || 'не указан'}. Для каждого запроса Wordstat показываем регион, если он известен.</p>
    {[...(state.category_keywords?.length ? [{ related_query: undefined, key: 'activity-type', original: state.activity_type ?? 'Вид деятельности', keywords: state.category_keywords }] : []), ...state.services].map(item => <details className="rounded-lg border p-3" key={item.key}>
      <summary className="cursor-pointer font-normal">{item.original}</summary>
      {item.related_query?.views && item.related_query.region ? <p className="mt-2 border-l-2 border-primary/30 pl-3 text-sm text-muted-foreground">
        Для справки · Wordstat · {item.related_query.region} · «{item.related_query.text}» · {counted(item.related_query.views, 'показ', 'показа', 'показов')} · {item.related_query.dated.split('-').reverse().join('.')}.
        {' '}Это спрос на всю категорию. В ключевые слова услуги запрос не добавили.
      </p> : null}
      <ul className="mt-2 space-y-2 text-sm">
        {item.keywords.map(keyword => <li key={keyword.text}>
          <span>{keyword.text}</span>
          <p className="text-muted-foreground">{[
            keyword.source,
            keyword.match_type === 'variant' && 'другая формулировка',
            keyword.source === 'Wordstat' && (keyword.region_id && keyword.region || 'регион не указан'),
            keyword.dated?.split('-').reverse().join('.'), typeof keyword.views === 'number'
              ? counted(keyword.views, 'показ', 'показа', 'показов') : 'частотность не подтверждена',
          ].filter(Boolean).join(' · ')}</p>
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

function SetupMiniAppLinks({ links, forClient }: { links: OwnerBotLinks; forClient: boolean }) {
  const [status, setStatus] = useState('');
  const maxUrl = links.max ? `${links.max}?startapp` : '';
  if (!links.telegram && !maxUrl) return null;

  const copyLinks = async () => {
    const lines = [
      links.telegram && `Telegram — ${links.telegram} (в боте нажмите «LocalOS»)`,
      maxUrl && `MAX — ${maxUrl}`,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setStatus('Ссылки скопированы.');
    } catch {
      setStatus('Скопируйте адрес через меню ссылки.');
    }
  };
  return <div className="space-y-2">
    <p className="font-medium">Вход в мини-приложение</p>
    <div className="flex flex-wrap items-center gap-2">
      {links.telegram && <Button size="sm" variant="outline" asChild>
        <a href={links.telegram} target="_blank" rel="noreferrer">Через бота в Telegram</a>
      </Button>}
      {maxUrl && <Button size="sm" variant="outline" asChild>
        <a href={maxUrl} target="_blank" rel="noreferrer">Открыть в MAX</a>
      </Button>}
      <Button size="sm" variant="ghost" onClick={() => void copyLinks()}>
        {forClient ? 'Скопировать ссылки для клиента' : 'Скопировать ссылки'}
      </Button>
    </div>
    {links.telegram && <p className="text-muted-foreground">В боте Telegram нажмите «LocalOS».</p>}
    {status && <p role="status" className="text-muted-foreground">{status}</p>}
  </div>;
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
      <p className="text-xs text-muted-foreground">Вставьте описание, услуги или прайс.</p>
      <label className="block text-sm" htmlFor={id}>Текст из источника</label>
      <textarea id={id} className="block min-h-32 w-full rounded-md border bg-background px-3 py-2 text-sm" maxLength={12000} value={text} disabled={disabled} onChange={event => setText(event.target.value)} />
      <Button size="sm" disabled={disabled || text.trim().length < 15}>Разобрать текст</Button>
    </form>
  </details>;
}

function SetupDetails({ label, title, description, children, report = false }: {
  label: string;
  title: string;
  description: string;
  children: ReactNode;
  report?: boolean;
}) {
  return <Dialog>
    <DialogTrigger asChild>
      <Button size="sm" variant="outline" className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-left">{label}</Button>
    </DialogTrigger>
    <DialogContent closeLabel="Закрыть" className={report
      ? 'max-h-[85dvh] w-[calc(100%-2rem)] gap-0 overflow-y-auto rounded-2xl border-warning/30 p-0 sm:max-w-3xl'
      : 'max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg sm:max-w-2xl'}>
      <DialogHeader className={report
        ? 'operator-chat-surface relative overflow-hidden border-b bg-muted/50 px-5 py-5 pr-10 text-left sm:px-6'
        : 'pr-7 text-left'}>
        <DialogTitle className={report ? 'relative text-2xl tracking-tight' : undefined}>{title}</DialogTitle>
        <DialogDescription className={report ? 'relative' : undefined}>{description}</DialogDescription>
      </DialogHeader>
      {report ? <div className="space-y-4 px-4 py-4 sm:px-6 sm:py-5">{children}</div> : children}
    </DialogContent>
  </Dialog>;
}

function ProfileChoices({ state, choices, send, busy }: {
  state: Setup;
  choices: Setup['profile_choices'];
  send: (action: Action) => Promise<boolean>;
  busy: boolean;
}) {
  if (!choices.length) return null;
  return <ul className="divide-y text-sm">
    {choices.map(item => <li key={item.key} className="space-y-1 py-2">
      <p className="break-words"><strong>{fieldNames[item.field] || item.field}</strong> · {item.text}</p>
      {item.quote && <p className="break-words text-muted-foreground">{item.quote}</p>}
      {item.url && <a className="mr-2 underline" href={item.url} target="_blank" rel="noreferrer">Источник</a>}
      {state.can_edit && item.text !== state.profile[item.field] && <Button size="sm" variant="outline"
        disabled={busy} onClick={() => void send({ action: 'profile', key: item.key })}>Использовать в профиле</Button>}
    </li>)}
  </ul>;
}

function SourceActions({ source, state, send, busy }: {
  source: Source;
  state: Setup;
  send: (action: Action) => Promise<boolean>;
  busy: boolean;
}) {
  const platform = setupSourceLabel(source);
  const own = !source.competitor;
  const ready = source.status === 'ready';
  const canRetry = source.status === 'unavailable'
    || (source.status === 'link_only' && source.provider === 'vk')
    || (ready && source.extraction?.status === 'unavailable');
  const label = source.kind === 'map' ? 'Показать данные с карт'
    : source.kind === 'website' ? 'Показать результаты по сайту' : 'Показать данные из соцсети';
  const choices = state.profile_choices.filter(item => item.url === source.url);
  const facts = state.facts.filter(item => item.url === source.url);
  const services = state.services.filter(item => item.source_url === source.url);
  return <div className="flex flex-wrap gap-2">
    {state.can_edit && canRetry && <Button size="sm" variant="outline" disabled={busy}
      onClick={() => void send({ action: 'retry', key: source.key })}>Повторить чтение</Button>}
    {own && ready && source.provider === 'yandex' && state.can_edit &&
      (!source.review_import || ['partial', 'unavailable'].includes(source.review_import.status)) &&
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void send({ action: 'reviews_retry', key: source.key })}>
        {source.review_import ? 'Повторить загрузку отзывов' : 'Загрузить отзывы'}
      </Button>}
    {Boolean(source.review_import?.count) && <Button size="sm" variant="outline" asChild>
      <Link to={companyUrl('/dashboard/card?tab=reviews', state.business_id)}>Открыть отзывы</Link>
    </Button>}
    <SetupDetails label={ready ? label : 'Открыть источник'} title={platform}
      description={source.competitor ? 'Карточка для сравнения' : 'Что нашли по этой ссылке'}>
      <a href={source.url} target="_blank" rel="noreferrer" className="break-all text-sm underline underline-offset-4">Открыть исходную ссылку</a>
      {source.working_hours && <p className="text-sm break-words">Часы работы · {source.working_hours}</p>}
      {source.service_count > 0 && <p className="text-sm">Нашли {counted(source.service_count, 'услугу', 'услуги', 'услуг')}.</p>}
      {services.length > 0 && <Services items={services} send={state.can_edit ? send : undefined} disabled={busy || state.seo_dirty} />}
      <ProfileChoices state={state} choices={choices} send={send} busy={busy} />
      {facts.length > 0 && <ul className="space-y-2 text-sm">{facts.map(fact => <li key={fact.key}>{fact.text}</li>)}</ul>}
      {source.note && !ready && <p className="text-sm text-muted-foreground">{source.note}</p>}
      {source.connection_required === 'vk' && <Link className="text-sm underline"
        to={companyUrl('/dashboard/settings', state.business_id)}>Подключить ВКонтакте</Link>}
      {state.saved && own && source.kind === 'map' && <Link className="text-sm underline"
        to={companyUrl('/dashboard/card', state.business_id)}>Открыть «Карты и отзывы»</Link>}
      {source.kind === 'website' && own && ready && <div className="space-y-3">
        {source.website_audit?.status === 'ready' && <details className="border-t py-2">
          <summary className="min-h-11 cursor-pointer py-2">SEO-аудит сайта · Рекомендаций: {source.website_audit.pages.reduce((count, page) => count + page.findings.length, 0)}</summary>
          {source.website_audit.pages.map(page => <div key={page.url} className="space-y-2">
            <a className="break-all underline" href={page.url} target="_blank" rel="noreferrer">{page.url}</a>
            {page.findings.map(finding => <div key={finding.rule}><p>{finding.title}</p><p className="text-sm">{finding.fix}</p></div>)}
          </div>)}
        </details>}
        {source.website_audit?.status === 'unavailable' && <p role="status">{source.website_audit.note || 'Проверку сайта не удалось завершить.'}</p>}
        {source.website_audit?.status === 'queued' || source.website_audit?.status === 'running'
          ? <p role="status">SEO-проверка в очереди</p>
          : state.can_edit && <Button variant="outline" className="min-h-11 font-normal" disabled={busy} onClick={() => void send({ action: 'website_audit', key: source.key })}>
              {source.website_audit ? 'Повторить SEO-проверку' : 'Провести SEO-аудит сайта'}
            </Button>}
      </div>}
      {state.can_edit && own && source.kind !== 'map' && <SourceTextForm source={source} send={send} disabled={busy} />}
      {state.can_edit && <div className="flex flex-wrap gap-2">
        {ready && own && source.kind !== 'map' && <Button size="sm" variant="outline" disabled={busy}
          onClick={() => void send({ action: 'source_refresh', key: source.key })}>Перечитать</Button>}
        <Button size="sm" variant="ghost" disabled={busy}
          onClick={() => void send({ action: 'remove', key: source.key })}>Исключить из настройки</Button>
      </div>}
    </SetupDetails>
  </div>;
}

function ReportSection({ title, children, defaultOpen = false }: {
  title: string; children: ReactNode; defaultOpen?: boolean;
}) {
  return <details className="group rounded-xl border bg-card" open={defaultOpen || undefined}>
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
      {title}<ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground group-open:rotate-180" />
    </summary>
    <div className="space-y-3 border-t px-3 py-3">{children}</div>
  </details>;
}

function ReviewDetails({ state, send, busy }: {
  state: Setup;
  send: (action: Action) => Promise<boolean>;
  busy: boolean;
}) {
  const tiles = [
    { label: 'Источники прочитаны', number: state.sources.filter(source => source.status === 'ready' && !source.competitor).length },
    { label: 'Услуги в подборке', number: state.services.length },
    { label: 'Фото для карт', number: state.photo_report?.shortlist?.length ?? 0 },
    { label: 'Кандидаты в партнёры', number: state.opportunities?.partner_count ?? 0 },
  ];
  const statuses: Record<string, string> = {
    ready: 'Проверено', working: 'В работе', needs_input: 'Нужны данные', needs_attention: 'Требует внимания',
  };
  const showKeywords = state.seo_prepared && (state.services.length > 0 || state.category_keywords.length > 0);
  return <SetupDetails report label={state.saved ? 'Открыть отчёт' : 'Проверить черновик'}
    title={state.saved ? 'Результаты настройки' : 'Черновик кабинета'}
    description={state.profile.name || 'Первичная настройка компании'}>
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {tiles.map(tile => <div key={tile.label} className="flex min-w-0 flex-col-reverse justify-end rounded-lg border border-t-warning/60 bg-card p-3">
        <dt className="mt-1 text-xs text-muted-foreground">{tile.label}</dt>
        <dd className="text-2xl font-semibold tabular-nums leading-none">{tile.number}</dd>
      </div>)}
    </dl>
    {Boolean(state.preparation_progress?.length) && <section className="rounded-xl border bg-muted/30 px-3 py-3" aria-label="Что проверили">
      <ul className="space-y-3">
        {state.preparation_progress?.map(task => <li key={task.key} className="relative border-l-2 border-warning/45 pl-3 text-sm">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <p className="font-medium">{task.label}</p>
            <p className="text-xs text-muted-foreground">{statuses[task.status] || task.status}</p>
          </div>
          <p className="text-xs text-muted-foreground">{task.detail}</p>
        </li>)}
      </ul>
    </section>}
    <div className="space-y-2">
      {state.profile_choices.length > 0 && <ReportSection title="Профиль и источники" defaultOpen={!state.saved}>
        <ProfileChoices state={state} choices={state.profile_choices} send={send} busy={busy} />
      </ReportSection>}
      {(state.services.length > 0 || showKeywords) && <ReportSection title="Услуги и SEO" defaultOpen={!state.saved}>
        {state.services.some(item => item.price_conflict && !item.accepted) &&
          <p className="text-sm" role="status">В источниках разные цены. Выберите актуальную перед сохранением.</p>}
        {state.services.length > 0 &&
          <Services items={state.services} send={state.can_edit ? send : undefined} disabled={busy || state.seo_dirty} />}
        {showKeywords && <section className="space-y-2"><h3 className="font-medium">Поисковые запросы</h3><Keywords state={state} /></section>}
        {state.can_edit && <Button size="sm" variant="outline"
          disabled={busy || state.preparation_progress?.some(task => task.status === 'working' && task.key === 'seo')}
          onClick={() => void send({ action: 'prepare' })}>Обновить услуги и SEO</Button>}
      </ReportSection>}
      {state.facts.length > 0 && <ReportSection title="Факты для контента">
        <ul className="space-y-3 text-sm">{state.facts.map(fact => <li key={fact.key}>
          <p>{fact.text}</p>
          <a className="mr-2 underline" href={fact.url} target="_blank" rel="noreferrer">Источник</a>
          {fact.accepted ? <span>Сохранено</span> : state.can_edit && <Button size="sm" variant="outline"
            disabled={busy} onClick={() => void send({ action: 'fact', key: fact.key })}>Подтвердить факт</Button>}
        </li>)}</ul>
      </ReportSection>}
      {state.photo_report && <ReportSection title="Фото для карт">
        <SetupPhotoResults photos={state.photo_report} disabled={busy} />
      </ReportSection>}
      {state.comparisons.length > 0 && <ReportSection title="Сравнение с конкурентами"><Comparisons rows={state.comparisons} /></ReportSection>}
    </div>
    <ViewLinks businessId={state.business_id} />
    <SetupReportDownload key={state.business_id} businessId={state.business_id} ready={state.report_ready} />
  </SetupDetails>;
}

function PhotoReply({ photos, send, busy }: {
  photos?: SetupPhotos | null; send?: (action: Action) => Promise<boolean>; busy: boolean;
}) {
  const recognized = photos?.recognized_count || 0;
  const count = photos?.shortlist?.length || 0;
  const review = photos?.review?.length || 0;
  if (!photos || (!count && !review)) return null;
  return <SetupReply>
    <p className="font-medium">{recognized ? `Распознали фото · ${recognized} в подборке`
      : count ? `Подобрали фото для карт · ${count}` : 'Проверили фото из источников'}</p>
    {review > 0 && <p className="text-muted-foreground">Нужно уточнить категорию · {review}</p>}
    <SetupDetails label="Посмотреть фото" title="Фото компании" description="Подборка из прочитанных источников">
      <SetupPhotoResults photos={photos} send={send} disabled={busy} />
    </SetupDetails>
  </SetupReply>;
}

function servicePreview(title: string, description?: string) {
  const name = title.trim();
  const text = description?.trim() || '';
  if (!text || name === text) return name;
  return text.startsWith(name + ' — ') ? text : [name, text].filter(Boolean).join(' · ');
}

function SeoReplies({ state, send, busy, error, reportVisible }: {
  reportVisible: boolean;
  error?: string;
  state: Setup;
  send: (action: Action) => Promise<boolean>;
  busy: boolean;
}) {
  if (!state.seo_prepared) return null;
  const queries = [...state.category_keywords, ...state.services.flatMap(item => item.keywords)];
  const hasRelated = state.services.some(item => item.related_query?.views);
  const confirmed = new Set<string>();
  const topics = new Set<string>();
  for (const query of queries) {
    const text = query.text.trim().toLocaleLowerCase('ru').replace(/\s+/g, ' ');
    if (!text) continue;
    if (query.source === 'Wordstat' && query.views !== null && query.views > 0) confirmed.add(text);
    else topics.add(text);
  }
  for (const term of confirmed) topics.delete(term);
  const edits = state.services.filter(hasServiceEdit);
  const example = edits.find(item => item.search_query && item.original !== item.proposed)
    ?? edits.find(item => item.search_query) ?? edits[0];
  const variants = edits.length;
  const queue = state.services.filter(item => item.accepted
    ? item.original !== item.proposed || item.description !== item.proposed_description
    : hasServiceEdit(item));
  const remaining = state.services.filter(item => !queue.includes(item));
  return <>
    <SetupReply>
      <p className="font-medium">Подобрали поисковые запросы</p>
      <p>{confirmed.size
        ? <><span className="tabular-nums">{counted(confirmed.size, 'запрос', 'запроса', 'запросов')}</span> с частотностью в Wordstat.</>
        : hasRelated ? 'Есть данные по общим запросам. Показали их отдельно.' : 'Частотность в Wordstat пока не подтверждена.'}
        {topics.size > 0 && ` Ещё ${counted(topics.size, 'тема', 'темы', 'тем')} для проверки.`}</p>
      {(hasRelated || confirmed.size + topics.size > 0) && <SetupDetails label="Показать запросы" title="Поисковые запросы"
        description="Запросы по услугам и их частотность"><Keywords state={state} /></SetupDetails>}
    </SetupReply>
    {state.services.length > 0 && <SetupReply>
      <p>{!reportVisible && <>Проверили {counted(state.services.length, 'услугу', 'услуги', 'услуг')}. </>}
        {state.seo_dirty ? 'Источники обновились. Повторите проверку.'
          : state.saved ? 'Каталог сохранён.' : variants > 0
            ? <>К согласованию — {counted(variants, 'правка', 'правки', 'правок')}.</> : 'Новых правок нет.'}</p>
      {!reportVisible && !state.seo_dirty && !state.saved && <ServiceAnalysisNote analysis={state.service_ai} />}
      {!reportVisible && example && !state.seo_dirty && !state.saved && <div className="space-y-2 text-sm">
        <p className="break-words text-muted-foreground">Сейчас · {servicePreview(example.original, example.description)}</p>
        <p className="break-words">Предлагаем · {servicePreview(example.proposed || example.original, example.proposed_description || example.description)}</p>
        <ServiceChangeReason item={example} />
      </div>}
      {queue.length > 0 && !state.seo_dirty && <SetupDetails label="Показать варианты услуг" title="Варианты услуг" description="Что изменили и зачем">
        {queue.some(item => item.source_quote)
          ? <Services items={queue} send={state.can_edit ? send : undefined} disabled={busy} />
          : <ServiceProposals items={queue.map(item => ({ ...item, has_original: item.has_original ?? Boolean(item.original) }))}
              send={state.can_edit ? send : undefined} disabled={busy} error={error} />}
      </SetupDetails>}
      {remaining.length > 0 && !state.seo_dirty && <SetupDetails
        label={remaining.some(item => item.price_conflict && !item.accepted) ? 'Проверить цены в каталоге' : 'Открыть остальные услуги'}
        title="Услуги в каталоге" description="Сохранённые услуги и исходные данные">
        <Services items={remaining} send={state.can_edit ? send : undefined} disabled={busy} />
      </SetupDetails>}
    </SetupReply>}
  </>;
}

function OpportunityReplies({ opportunities }: { opportunities?: SetupOpportunitySummary | null }) {
  if (!opportunities || opportunities.status === 'queued' || opportunities.status === 'running') return null;
  if (opportunities.status === 'failed') {
    return <SetupReply><p>Подбор партнёров и блогеров прервался. Его можно повторить в результатах настройки.</p></SetupReply>;
  }
  if (opportunities.status === 'needs_city') {
    return <SetupReply><p>Для поиска партнёров рядом нужен город и точный адрес или ссылка на карту.</p></SetupReply>;
  }
  if (opportunities.status !== 'ready') return null;
  const collectingCreators = !opportunities.creator_count && opportunities.gap_reported;
  return <>
    <SetupReply>
      <p className="font-medium">{opportunities.has_location ? 'Проверили партнёров в радиусе 2 км' : 'Нужна точка для поиска партнёров'}</p>
      <p>{!opportunities.has_location ? 'Пришлите точный адрес или ссылку на карту.'
        : opportunities.partner_count > 0
        ? `Подобрали ${counted(opportunities.partner_count, 'кандидата', 'кандидатов', 'кандидатов')}.`
        : opportunities.map_search_failed ? 'В базе подборка пуста. Поиск на карте прервался.'
        : opportunities.map_search_budget_used ? 'Резервный поиск на картах исчерпал лимит.'
        : opportunities.map_search_started ? 'Поиск в базе и на карте пока не дал подходящих кандидатов.'
        : 'В базе LocalOS подходящих кандидатов рядом пока нет.'}</p>
      {Boolean(opportunities.partners?.length) && <SetupDetails label="Посмотреть партнёров" title="Партнёры рядом"
        description="Кандидаты в радиусе 2 км">
        <ul className="space-y-2 text-sm">{opportunities.partners?.map(partner => <li key={partner.id}>
          {partner.url ? <a href={partner.url} target="_blank" rel="noreferrer" className="font-medium underline">{partner.name}</a>
            : <span className="font-medium">{partner.name}</span>}
          <p className="text-muted-foreground">{[partner.category, `${partner.distance_m} м`].filter(Boolean).join(' · ')}</p>
        </li>)}</ul>
      </SetupDetails>}
    </SetupReply>
    <SetupReply>
      <p className="font-medium">
        {collectingCreators ? 'Начали подбор блогеров' : 'Проверили каталог блогеров'}
        {opportunities.city ? ` · ${opportunities.city}` : ''}
      </p>
      <p>{collectingCreators ? 'Подбор может занять время. Часть работы делаем вручную.'
        : opportunities.creator_count > 0
        ? `Подобрали ${counted(opportunities.creator_count, 'автора', 'авторов', 'авторов')}.`
        : 'Подходящих авторов пока не нашли.'}</p>
    </SetupReply>
  </>;
}

function RestartSetup({ setup, requested, onDismiss }: {
  setup: Pick<ReturnType<typeof useInitialBusinessSetup>, 'error' | 'busy' | 'send'>;
  requested?: boolean;
  onDismiss?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next) onDismiss?.();
  };
  return <AlertDialog open={open || Boolean(requested)} onOpenChange={changeOpen}>
    <AlertDialogTrigger asChild><Button size="sm" variant="outline">Повторить настройку</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Повторить первичную настройку?</AlertDialogTitle>
        <AlertDialogDescription>Заново проверим сохранённые источники и подготовим обновлённый черновик. Данные в кабинете сохранятся.</AlertDialogDescription>
        {setup.error && <p role="alert" className="text-sm text-destructive">{setup.error}</p>}
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={setup.busy}>Отмена</AlertDialogCancel>
        <AlertDialogAction disabled={setup.busy} onClick={async event => {
          event.preventDefault();
          if (await setup.send({ action: 'restart', confirmed: true })) changeOpen(false);
        }}>Запустить заново</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}

type SetupController = ReturnType<typeof useInitialBusinessSetup>;

function EnableNetwork({ setup }: { setup: Pick<SetupController, 'busy' | 'error' | 'send'> }) {
  return <AlertDialog>
    <AlertDialogTrigger asChild><Button size="sm">Сделать кабинет головным</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Сделать кабинет головным для сети?</AlertDialogTitle>
        <AlertDialogDescription>Владелец и данные кабинета сохранятся. После этого можно добавлять и проверять точки сети.</AlertDialogDescription>
        {setup.error && <p role="alert" className="text-sm text-destructive">{setup.error}</p>}
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={setup.busy}>Отмена</AlertDialogCancel>
        <AlertDialogAction disabled={setup.busy} onClick={event => {
          event.preventDefault();
          void setup.send({ action: 'enable_network', confirmed: true });
        }}>Подтвердить</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}

function FirstListingReview({ check, changes }: {
  check: RegistrationMapCheck; changes: number;
}) {
  const branch = check.branch;
  const progress = registrationProgress(check, true);
  const metrics = [
    reviewTexts(check, true) ?? (check.result?.reviews == null ? null : `Отзывы · ${check.result.reviews}`),
    check.result?.services == null ? null : `Услуги · ${check.result.services}`,
  ].filter(Boolean);
  return <SetupReply active={check.status === 'running'}>
    <div role="status" className="space-y-1 break-words">
      {branch && <p className="text-muted-foreground">{branch.name} · {branchAddressLabel(branch)}</p>}
      {check.status === 'completed' ? <>
        <p>Проверили карточку на Яндекс Картах.</p>
        {metrics.length > 0 && <p className="text-balance">{metrics.join(' / ')}</p>}
        {progress && <p>{progress}</p>}
        {changes > 0 && <p>Подготовили {counted(changes, 'правку', 'правки', 'правок')}. Их можно открыть ниже.</p>}
      </> : <p>{check.status === 'running' ? 'Проверяем карточку на Яндекс Картах. Разбор появится здесь.'
        : 'Данные карточки пока недоступны. На «Сегодня» можно проверить статус.'}</p>}
    </div>
  </SetupReply>;
}

export function InitialSetupChat({ setup, businessId, hintScope, isStaff, onExit, restartRequested, onRestartDismiss, networkRequested }: {
  hintScope?: FunnelHintScope;
  setup: Omit<SetupController, 'networkBusinessId' | 'networkRequest' | 'canEnableNetwork' | 'registrationCheck'>
    & Partial<Pick<SetupController, 'networkBusinessId' | 'networkRequest' | 'canEnableNetwork' | 'registrationCheck'>>;
  businessId?: string;
  isStaff: boolean;
  onExit: () => void;
  restartRequested?: boolean;
  networkRequested?: boolean;
  onRestartDismiss?: () => void;
}) {
  const { state, send, available, loading, canEdit, error, notice, busy } = setup;
  const check = networkRequested || setup.networkBusinessId ? undefined : setup.registrationCheck;
  const run = setupRunState(state);
  const changes = run.review && state
    ? state.services.filter(hasServiceEdit).length
    : 0;
  const todayLink = businessId && <Button asChild size="sm" variant="link" className="min-h-11 px-0 font-normal">
    <Link to={companyUrl('/dashboard/today', businessId)}>К результату на «Сегодня»</Link>
  </Button>;
  const reviewKey = `${businessId}:${check?.id}`;
  const [reportedCheck, setReportedCheck] = useState<string | null>(null);
  const onListingReview = useCallback((stage: ListingReviewStage) => {
    setReportedCheck(stage === 'done' || stage === 'next' ? reviewKey : null);
  }, [reviewKey]);
  const review = check && businessId && check.business_id === businessId && <>
    {reportedCheck !== reviewKey && <FirstListingReview check={check} changes={changes} />}
    {check.status === 'completed'
      ? check.result?.details_status !== 'running' && <FunnelHint surface="progress" scope={hintScope} listingShown={Boolean(check.branch)} onListingReview={onListingReview} fallback={todayLink} />
      : check.status !== 'running' && todayLink}
  </>;
  if (loading || available === undefined && !error) return <div role="status" className="flex items-center gap-2"><LocalOSChatAvatar />Открываем настройку компании…</div>;
  if (available !== true && review) return <section aria-label="Разбор карточки" className="mx-auto max-w-4xl space-y-3">
    {review}
  </section>;
  if (available !== true) return <div className="space-y-3"><p role="status">{error || 'Первичная настройка пока недоступна для этой компании.'}</p>
    {error && <Button variant="outline" onClick={() => void setup.refresh()}>Повторить</Button>}
    <Button variant="ghost" onClick={onExit}>Вернуться к рабочему чату</Button></div>;

  if (networkRequested && !setup.networkBusinessId) return <section aria-labelledby="initial-setup-title" className="mx-auto max-w-4xl space-y-3">
    <header className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1">
      <h2 id="initial-setup-title" className="text-sm font-normal">Первичная настройка сети</h2>
      <Button size="sm" variant="ghost" onClick={onExit}>Рабочий чат</Button>
    </header>
    <SetupReply>
      <p>{setup.canEnableNetwork ? 'Кабинет создан как отдельная компания. Сделайте его головным, чтобы добавить точки сети.'
        : 'Для первичной настройки сети откройте её головной кабинет.'}</p>
      {setup.canEnableNetwork && <EnableNetwork setup={setup} />}
    </SetupReply>
  </section>;

  const ownCabinet = state?.viewer_is_owner === true && !state.provisional;
  const forClient = isStaff && !ownCabinet;
  const sentSources = state?.sources.filter(source => !source.found_on && (!check || source.provider !== 'yandex')) ?? [];
  const activity = state?.activity.filter(item => item.message !== 'Добавлены ссылки к настройке') ?? [];
  const hasAddedSources = state?.sources.some(source => source.status === 'added');
  const hasResults = state?.sources.some(source => source.status === 'ready');
  const canPrepare = Boolean(state?.started && canEdit && !run.working && !run.waitingForSource && !run.review);
  const hasCompanyDetails = Boolean(state?.profile.address || state?.profile.website || state?.profile.contact_phone || state?.activity_type);
  const allowReview = Boolean(state && !run.working && (run.review || state.saved || state.photo_report?.status === 'ready'));

  return <section className="mx-auto max-w-4xl space-y-3" aria-labelledby="initial-setup-title">
    <header className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1">
      <h2 id="initial-setup-title" className="text-sm font-normal">{setup.networkBusinessId ? 'Первичная настройка сети' : 'Первичная настройка'}</h2>
      <Button size="sm" variant="ghost" onClick={onExit}>Рабочий чат</Button>
    </header>
    {review}
    {!setup.networkBusinessId && state?.opportunities && <section aria-label="Партнёрства" className="space-y-2 border-b pb-3">
      <h3 className="px-1 text-sm font-semibold">Партнёрства</h3>
      {run.searchingOpportunities ? <SetupReply active><p role="status">Ищем партнёров рядом…</p></SetupReply>
        : <OpportunityReplies opportunities={state.opportunities} />}
    </section>}
    {!check && !setup.networkBusinessId && !state?.sources.length && !state?.saved && !run.working && <SetupReply>
      <p>Пришлите ссылку на карты, сайт или соцсеть.</p>
      {canEdit && !state?.started && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void send({ action: 'start' })}>Начать без ссылки</Button>}
    </SetupReply>}
    {sentSources.length > 0 && <div className="ml-auto w-fit max-w-[85%] space-y-1 rounded-2xl bg-primary px-4 py-3 text-sm text-primary-foreground">
      {sentSources.map(source => <p key={source.key} className="break-all">{source.url}</p>)}
    </div>}
    {activity.slice(-2).map(item => <div key={item.at} className="space-y-2 text-sm">
      {item.message !== 'Уточнение по настройке' && <p className="ml-auto w-fit max-w-[85%] break-words rounded-2xl bg-primary px-4 py-3 text-primary-foreground">{item.message}</p>}
      <SetupReply><p>{item.reply}</p></SetupReply>
    </div>)}
    {state && <SetupRunProgress state={state} registrationLoading={check?.result?.details_status === 'running'} sourceActions={source => <>
      {Boolean(check?.result?.reviews) && !check?.result?.details_status && source.provider === 'yandex' && !source.competitor
        && source.status === 'ready' && !source.review_import && <p className="text-sm text-muted-foreground">
          На карте видно количество отзывов. Загрузите тексты, чтобы мы нашли отзывы без ответа.
        </p>}
      <SourceActions source={source} state={state} send={send} busy={busy} />
    </>}>
      <SeoReplies state={state} send={send} busy={busy} error={error}
        reportVisible={Boolean(review) && reportedCheck === reviewKey && state.service_ai?.state === 'ready'} />
      {state.facts.length > 0 && <SetupReply>
        <p className="font-medium">Собрали {counted(state.facts.length, 'факт о компании', 'факта о компании', 'фактов о компании')}</p>
        <p>Они пригодятся для первого контент-плана.</p>
      </SetupReply>}
      <PhotoReply photos={state.photo_report} send={state.can_edit ? send : undefined} busy={busy} />
    </SetupRunProgress>}
    {error && <SetupReply><p role="alert" className="text-destructive">{error}</p></SetupReply>}
    {notice && !run.working && !(run.review && notice === 'Подготовка черновика запущена.') && !(state?.saved && notice.startsWith('Данные сохранены.')) && <SetupReply><p role="status">{notice}</p></SetupReply>}
    {!check && state && !run.working && run.waitingForSource && <SetupReply><p>Для черновика нужна ссылка, которую получится прочитать. Попробуйте сайт или соцсеть.</p></SetupReply>}
    {state && canPrepare && (hasAddedSources || run.preparingFailed || hasResults || hasCompanyDetails || activity.length > 0) && <SetupReply>
      <p>{run.preparingFailed ? 'Не удалось подготовить черновик.' : hasAddedSources ? 'Есть ссылки для чтения.' : 'Можно подготовить черновик кабинета.'}</p>
      <Button size="sm" disabled={busy} onClick={() => void send({
        action: hasAddedSources ? 'read' : 'draft_retry',
      })}>{hasAddedSources ? 'Прочитать ссылки' : run.preparingFailed ? 'Повторить подготовку' : 'Подготовить черновик'}</Button>
    </SetupReply>}
    {state && allowReview && <SetupReply>
      <p className="font-medium">{state.saved ? (ownCabinet ? 'Ваш кабинет готов.' : 'Кабинет сохранён.')
        : run.review ? 'Черновик кабинета готов.' : 'Отчёт по фото готов к проверке.'}</p>
      <div className="flex flex-wrap gap-2">
        <ReviewDetails state={state} send={send} busy={busy} />
        {canEdit && state.saved && !setup.networkBusinessId && <RestartSetup setup={setup} requested={restartRequested} onDismiss={onRestartDismiss} />}
        {canEdit && run.review && !state.saved && <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Сохраним изменения в кабинете. Обновление на картах согласуем отдельно.</p>
          <Button className="min-h-11 font-normal" size="sm" disabled={busy} onClick={() => void send({ action: 'save' })}>Сохранить в LocalOS</Button></div>}
      </div>
      {state.saved && state.owner_bot_links && <SetupMiniAppLinks links={state.owner_bot_links} forClient={forClient} />}
      {forClient && state.saved && !state.seo_dirty && <SetupDetails label="Подготовить доступ по почте"
        title="Доступ для владельца" description="Подготовьте ссылку для входа в кабинет">
        <Handoff key={state.business_id} state={state} />
      </SetupDetails>}
    </SetupReply>}
    {state && allowReview && state.saved && !state.seo_dirty &&
      <SetupNextStep key={state.business_id} businessId={state.business_id} revision={state.revision}
        canEdit={canEdit} busy={busy} refresh={setup.refresh} />}
    {setup.networkBusinessId && <NetworkSetupPanel key={setup.networkBusinessId}
      businessId={setup.networkBusinessId} request={setup.networkRequest ?? null} />}
  </section>;
}
