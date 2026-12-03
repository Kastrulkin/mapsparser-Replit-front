import { Check, CircleAlert, Loader2 } from 'lucide-react';

type Source = {
  key: string;
  kind: 'website' | 'map' | 'social';
  provider: string;
  status: string;
  note?: string;
  competitor: boolean;
  website_audit?: { status: string };
};

type Query = { text: string };

export type SetupRunState = {
  started: boolean;
  saved: boolean;
  seo_prepared: boolean;
  seo_dirty: boolean;
  draft_status?: string | null;
  draft_ready?: boolean;
  sources: Source[];
  services: { keywords: Query[] }[];
  category_keywords: Query[];
  facts: unknown[];
  photo_report?: { status: string; note?: string } | null;
};

const platforms: Record<string, string> = {
  yandex: 'Яндекс Карты', '2gis': '2ГИС', google: 'Google Maps', telegram: 'Telegram', vk: 'ВКонтакте',
};

function sourceLabel(source: Source) {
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
  const working = reading || drafting || checkingSite || checkingPhotos;
  const ownSources = state?.sources.filter(source => !source.competitor) ?? [];
  const waitingForSource = state?.draft_status === 'needs_source'
    || Boolean(state?.draft_ready === undefined && !state?.services.length && ownSources.length
      && ownSources.every(source => ['unavailable', 'link_only'].includes(source.status)));
  const preparingFailed = state?.draft_status === 'failed';
  const awaitingSources = state?.sources.some(source => source.status === 'added');
  const review = Boolean(state && !working && !awaitingSources && !waitingForSource && !preparingFailed
    && (state.draft_ready ?? (state.seo_prepared && !state.seo_dirty)));
  return { reading, drafting, checkingSite, checkingPhotos, working, waitingForSource, preparingFailed, review };
}

type Step = { key: string; label: string; status: 'working' | 'done' | 'attention'; detail?: string };

export function SetupRunProgress({ state }: { state: SetupRunState }) {
  const run = setupRunState(state);
  const steps: Step[] = [];

  for (const source of state.sources) {
    const label = source.competitor ? sourceLabel(source) + ' · конкурент' : sourceLabel(source);
    if (pending(source.status)) {
      steps.push({ key: source.key, label, status: 'working', detail: source.status === 'queued' ? 'В очереди на чтение' : 'Читаем источник' });
    } else if (source.status === 'ready') {
      steps.push({ key: source.key, label, status: 'done', detail: 'Источник прочитан' });
    } else if (source.status === 'unavailable' || source.status === 'link_only') {
      steps.push({ key: source.key, label, status: 'attention', detail: source.note || 'Не удалось прочитать источник' });
    }
  }

  if (run.checkingSite) steps.push({ key: 'website-audit', label: 'Проверяем SEO сайта', status: 'working' });
  if (run.drafting && !run.reading) {
    steps.push({ key: 'draft', label: 'Готовим каталог услуг и подбираем поисковые запросы', status: 'working' });
  }

  if (state.seo_prepared && !state.seo_dirty && !run.drafting && !run.waitingForSource && !run.preparingFailed) {
    if (state.services.length) steps.push({ key: 'services', label: `Подготовили услуги · ${state.services.length}`, status: 'done' });
    const queries = new Set([...state.category_keywords, ...state.services.flatMap(service => service.keywords)]
      .map(query => query.text.trim().toLocaleLowerCase()).filter(Boolean));
    if (queries.size) steps.push({ key: 'keywords', label: `Подобрали поисковые запросы · ${queries.size}`, status: 'done' });
  }

  if (state.facts.length) steps.push({ key: 'facts', label: `Собрали факты для контента · ${state.facts.length}`, status: 'done' });
  if (run.checkingPhotos) {
    steps.push({ key: 'photos', label: 'Проверяем фотографии для карт', status: 'working' });
  } else if (state.photo_report?.status === 'ready') {
    steps.push({ key: 'photos', label: 'Подготовили отчёт по фото', status: 'done' });
  } else if (state.photo_report?.status === 'unavailable') {
    steps.push({ key: 'photos', label: 'Проверка фото прервалась', status: 'attention', detail: state.photo_report.note });
  }

  if (!run.working && run.preparingFailed) {
    steps.push({ key: 'draft-failed', label: 'Подготовка черновика прервалась', status: 'attention' });
  }
  if (!run.working && run.waitingForSource) {
    steps.push({ key: 'needs-source', label: 'Для черновика нужен ещё один источник', status: 'attention', detail: 'Повторите чтение или пришлите другую ссылку.' });
  }
  if (run.review) {
    steps.push({ key: 'review', label: state.saved ? 'Кабинет сохранён' : 'Черновик готов к проверке', status: 'done' });
  }

  if (!steps.length) return null;
  const active = steps.find(step => step.status === 'working')?.key;
  return <ol aria-label="Ход первичной настройки" aria-live="polite" className="divide-y border-y text-sm">
    {steps.map(step => {
      const Icon = step.status === 'working' ? Loader2 : step.status === 'done' ? Check : CircleAlert;
      return <li key={step.key} aria-current={step.key === active ? 'step' : undefined}
        className="flex items-start gap-2.5 px-1 py-2.5">
        <Icon aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${step.status === 'working'
          ? 'motion-safe:animate-spin' : step.status === 'attention' ? 'text-destructive' : 'text-muted-foreground'}`} />
        <div className="min-w-0">
          <span className="font-medium">{step.label}</span>
          {step.detail && <p className="break-words text-muted-foreground">{step.detail}</p>}
        </div>
      </li>;
    })}
  </ol>;
}
