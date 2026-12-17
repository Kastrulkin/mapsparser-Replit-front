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
  website_audit?: {
    status: string;
    note?: string;
    pages?: { url: string; findings: { rule: string; title: string; fix: string }[] }[];
  };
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

export type SetupRunState = {
  started: boolean;
  saved: boolean;
  seo_prepared: boolean;
  seo_dirty: boolean;
  draft_status?: string | null;
  draft_ready?: boolean;
  sources: SetupProgressSource[];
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

