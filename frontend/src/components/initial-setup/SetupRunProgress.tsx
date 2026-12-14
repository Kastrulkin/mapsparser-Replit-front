import { CircleAlert, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { LocalOSChatAvatar } from '@/components/operator/LocalOSChatAvatar';

export type SetupProgressSource = {
  key: string;
  url: string;
  kind: 'website' | 'map' | 'social';
  provider: string;
  status: string;
  note?: string;
  name?: string;
  found_on?: string;
  checked_at?: string;
  working_hours?: string;
  competitor: boolean;
  service_count: number;
  website_audit?: { status: string };
  extraction?: { status: string };
  review_import?: { status: string; count?: number; total?: number | null; note?: string };
};

type Query = { text: string };

export type SetupOpportunitySummary = {
  status?: string;
  city?: string;
  has_location?: boolean;
  partner_count: number;
  partners?: { id: string; name: string; category?: string; url?: string | null; distance_m: number }[];
  creator_count: number;
  gap_reported: boolean;
  gap_task?: { id: string; business_id: string; status: string; search_available: boolean } | null;
  map_search_failed: boolean;
  map_search_started: boolean;
  phase?: string;
  map_search_budget_used: boolean;
};

export type SetupRunState<TSource extends SetupProgressSource = SetupProgressSource> = {
  started: boolean;
  saved: boolean;
  seo_prepared: boolean;
  seo_dirty: boolean;
  draft_status?: string | null;
  draft_ready?: boolean;
  sources: TSource[];
  services: { keywords: Query[] }[];
  category_keywords: Query[];
  facts: unknown[];
  profile_choices: { field: string; url: string; text: string }[];
  photo_report?: { status: string; note?: string } | null;
  opportunities?: SetupOpportunitySummary | null;
};

const platforms: Record<string, string> = {
  yandex: 'Яндекс Карты', '2gis': '2ГИС', google: 'Google Maps', telegram: 'Telegram', vk: 'ВКонтакте',
};

export function setupSourceLabel(source: SetupProgressSource) {
  return platforms[source.provider] || (source.kind === 'website' ? 'Сайт' : 'Соцсеть');
}

function pending(status?: string | null) {
  return status === 'queued' || status === 'running';
}

export function setupRunState(state: SetupRunState | null) {
  const reading = Boolean(state?.sources.some(source => pending(source.status)));
  const drafting = pending(state?.draft_status);
  const checkingSite = Boolean(state?.sources.some(source => pending(source.website_audit?.status)));
  const checkingPhotos = pending(state?.photo_report?.status);
  const checkingReviews = Boolean(state?.sources.some(source => pending(source.review_import?.status)));
  const working = reading || drafting || checkingSite || checkingPhotos || checkingReviews;
  const searchingOpportunities = pending(state?.opportunities?.status);
  const ownSources = state?.sources.filter(source => !source.competitor) ?? [];
  const waitingForSource = state?.draft_status === 'needs_source'
    || Boolean(state?.draft_ready === undefined && !state?.services.length && ownSources.length
      && ownSources.every(source => ['unavailable', 'link_only'].includes(source.status)));
  const preparingFailed = state?.draft_status === 'failed';
  const awaitingSources = state?.sources.some(source => source.status === 'added');
  const review = Boolean(state && !working && !awaitingSources && !waitingForSource && !preparingFailed
    && (state.draft_ready ?? (state.seo_prepared && !state.seo_dirty)));
  return { reading, drafting, checkingSite, checkingPhotos, checkingReviews, searchingOpportunities, working, waitingForSource, preparingFailed, review };
}

const ruPlural = new Intl.PluralRules('ru');

export function counted(count: number, one: string, few: string, many: string) {
  const forms: Record<string, string> = { one, few, many, other: many };
  return count.toLocaleString('ru-RU') + ' ' + forms[ruPlural.select(count)];
}

export function SetupReply({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return <div className="flex items-start gap-2 sm:gap-3">
    <span className="relative z-10 inline-flex shrink-0 rounded-full bg-background"><LocalOSChatAvatar /></span>
    <div className={`min-w-0 max-w-[85%] space-y-2 rounded-2xl border bg-card px-4 py-3 text-sm text-card-foreground shadow-sm sm:max-w-[75%]${active ? ' border-warning/60' : ''}`}>
      {children}
    </div>
  </div>;
}

function sourceHost(source: SetupProgressSource) {
  try {
    return new URL(source.url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function SourceReply({ source, choices, children }: {
  source: SetupProgressSource;
  choices: SetupRunState['profile_choices'];
  children?: ReactNode;
}) {
  const label = setupSourceLabel(source);
  const hostname = sourceHost(source);
  const name = source.name || choices.find(item => item.url === source.url && item.field === 'name')?.text;
  const address = choices.find(item => item.url === source.url && item.field === 'address')?.text;
  const websiteTitle = (source.found_on ? 'Нашли сайт ' : 'Прочитали сайт ') + hostname;
  const title = source.kind === 'map' ? 'Прочитали карточку · ' + label
    : source.kind === 'website' && hostname ? websiteTitle
    : (source.found_on ? 'Нашли ' : 'Прочитали ') + label;
  const summary = [
    name,
    source.service_count > 0 && counted(source.service_count, 'услуга', 'услуги', 'услуг'),
    address,
    source.working_hours && ('Часы работы · ' + source.working_hours),
  ].filter(Boolean);

  if (source.status === 'ready') {
    return <SetupReply>
      <p className="font-medium">{source.competitor ? label + ' · карточка конкурента' : title}</p>
      {summary.length > 0 && <p className="break-words">{summary.join(' · ')}</p>}
      {source.website_audit?.status === 'ready' && <p>Проверили SEO сайта.</p>}
      {source.extraction?.status === 'unavailable' && <p>Можно повторить разбор содержимого.</p>}
      {source.review_import?.status === 'ready' && <p>{source.review_import.count
        ? 'Загрузили ' + counted(source.review_import.count, 'отзыв', 'отзыва', 'отзывов') + '.'
        : 'На карточке пока нет отзывов.'}</p>}
      {source.review_import?.status === 'partial' && <p>Загрузили {source.review_import.count} из {source.review_import.total} отзывов.</p>}
      {source.review_import?.status === 'unavailable' && <p>{source.review_import.note || 'Не удалось загрузить тексты отзывов.'}</p>}
      {children}
    </SetupReply>;
  }

  return <SetupReply>
    <p className="flex items-center gap-2 font-medium">
      {source.status === 'unavailable' && <CircleAlert aria-hidden="true" className="h-4 w-4 shrink-0 text-destructive" />}
      {source.status === 'link_only' ? 'Нашли ссылку на ' + label : 'Не удалось прочитать источник · ' + label}
    </p>
    {source.note && <p className="text-muted-foreground">{source.note}</p>}
    {children}
  </SetupReply>;
}

function workingText(source: SetupProgressSource) {
  if (source.kind === 'website') return 'Читаем сайт…';
  if (source.kind === 'map') return 'Читаем карточку на картах…';
  return 'Читаем ' + setupSourceLabel(source) + '…';
}

export function SetupRunProgress<TSource extends SetupProgressSource>({ state, sourceActions, children, registrationLoading = false }: {
  registrationLoading?: boolean;
  state: SetupRunState<TSource>;
  sourceActions: (source: TSource) => ReactNode;
  children?: ReactNode;
}) {
  const run = setupRunState(state);
  const completed = state.sources.filter(source => ['ready', 'link_only', 'unavailable'].includes(source.status))
    .sort((left, right) => (left.checked_at || '\uffff').localeCompare(right.checked_at || '\uffff'));
  const current = state.sources.find(source => source.status === 'running')
    || state.sources.find(source => source.status === 'queued');
  const workingMessage = current ? workingText(current)
    : run.checkingReviews && !registrationLoading ? 'Загружаем отзывы с Яндекс Карт…'
    : run.checkingSite ? 'Проверяем SEO сайта…'
    : run.drafting ? 'Подбираем запросы для услуг и готовим новые названия и описания…'
    : run.checkingPhotos ? 'Проверяем фотографии для карт. Можно уйти со страницы и вернуться к черновику в Чате.'
    : run.searchingOpportunities ? (state.opportunities?.phase === 'map'
      ? 'Ищем партнёров на карте в радиусе 2 км…'
      : state.opportunities?.phase === 'creators' ? 'Проверяем каталог блогеров…'
      : 'Ищем партнёров рядом в базе LocalOS…')
    : null;

  return <div className="relative space-y-3 before:absolute before:inset-y-5 before:left-5 before:w-px before:bg-border before:content-['']" aria-label="Ход первичной настройки" aria-live="polite">
    {completed.map(source => <SourceReply key={source.key} source={source} choices={state.profile_choices}>
      {sourceActions(source)}
    </SourceReply>)}
    {children}
    {workingMessage && <SetupReply active>
      <p role="status" className="flex items-center gap-2">
        <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 text-warning motion-safe:animate-spin" />
        {workingMessage}
      </p>
    </SetupReply>}
  </div>;
}
