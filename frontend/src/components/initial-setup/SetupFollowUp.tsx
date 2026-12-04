import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';
import { HttpError, newAuth } from '@/lib/auth_new';
import { SetupReply } from './SetupRunProgress';

export type PreparationTask = { key: string; label: string; status: string; detail: string };
type SetupPhoto = { key: string; image_url: string; label?: string; category?: string };
type PhotoAction = (action: { action: string; key?: string; category?: string }) => Promise<boolean>;
export type SetupPhotos = {
  status: string; library_count?: number; note?: string; recognized_count?: number;
  missing?: { label: string; tip: string }[]; shortlist?: SetupPhoto[]; review?: SetupPhoto[];
};
type Journey = {
  step: string; can_edit: boolean; can_plan: boolean; viewer_is_owner: boolean; facts_version: string;
  facts: { id: string; text: string }[]; job?: { status: string } | null; working?: boolean;
  opportunities?: { status?: string; partner_search_unavailable?: boolean };
  plan?: { id: string; title: string; version: string; reviewed: boolean; topics: string[]; needs_text: number;
    needs_post_review: number; channels?: string[] } | null;
};
const channelLabels: Record<string, string> = {
  vk: 'ВКонтакте', telegram: 'Telegram', yandex_maps: 'Яндекс Карты', google_business: 'Google', two_gis: '2ГИС',
};
const pending = (status?: string) => status === 'queued' || status === 'running';
function errorText(error: unknown) {
  if (error instanceof HttpError && error.status !== null && error.code !== 'INVALID_RESPONSE') return error.message;
  return 'Не удалось загрузить следующий шаг. Повторите попытку.';
}

export function SetupNextStep({ businessId, revision, canEdit, busy, refresh }: {
  businessId: string; revision: number; canEdit: boolean; busy: boolean; refresh: () => Promise<void>;
}) {
  const [journey, setJourney] = useState<Journey | null>(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const request = useRef(0);
  const writing = useRef(false);
  const active = useRef(false);
  const path = '/operator/initial-setup/' + encodeURIComponent(businessId) + '/next-steps';
  const businessUrl = (route: string) => route + (route.includes('?') ? '&' : '?') + 'business_id=' + encodeURIComponent(businessId);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; request.current += 1; };
  }, []);
  const load = useCallback(async (signal?: AbortSignal) => {
    if (writing.current) return;
    const id = ++request.current;
    try {
      const response = await api.get(path, { signal });
      if (active.current && id === request.current && !signal?.aborted) {
        setJourney(response.data);
        setError('');
      }
    } catch (issue) {
      if (active.current && id === request.current && !signal?.aborted) {
        if (issue instanceof HttpError && [401, 403, 404, 409].includes(issue.status ?? 0)) setJourney(null);
        setError(errorText(issue));
      }
    }
  }, [path]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [revision, load]);
  const waiting = Boolean(journey?.working || pending(journey?.job?.status));
  useEffect(() => {
    if (!waiting || working) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => void load(controller.signal), 3000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [waiting, working, load]);
  const act = async (action: string, extra: Record<string, string> = {}) => {
    if (writing.current || busy || !canEdit || !journey?.can_edit) return;
    writing.current = true;
    request.current += 1;
    setWorking(true);
    setError('');
    try {
      const response = await api.post(path, { action, ...extra });
      if (active.current) {
        setJourney(response.data);
        await refresh();
      }
    } catch (issue) {
      if (active.current) setError(errorText(issue));
    } finally {
      writing.current = false;
      if (active.current) setWorking(false);
    }
  };

  if (journey?.step === 'opportunities') return null;
  const disabled = busy || working || !canEdit || !journey?.can_edit;
  const primaryLink = (route: string, label: string, secondary = false) =>
    <Button size="sm" variant={secondary ? 'outline' : 'default'} className="h-auto min-h-9 whitespace-normal text-left" asChild><Link to={businessUrl(route)}>{label}</Link></Button>;
  const command = (action: string, label: string, extra?: Record<string, string>, secondary = false) =>
    <Button size="sm" variant={secondary ? 'outline' : 'default'} className="h-auto min-h-9 whitespace-normal text-left" disabled={disabled || waiting}
      onClick={() => void act(action, extra)}>{label}</Button>;
  const plan = journey?.plan;
  const planVersion = plan ? { version: plan.version, plan_id: plan.id } : undefined;
  const canChange = canEdit && Boolean(journey?.can_edit);
  let text: string | undefined;
  let controls: ReactNode = null;
  if (journey?.step === 'maps') {
    text = 'Проверьте данные, услуги и фото в карточках компании.';
    controls = <div className="flex flex-wrap gap-2">
      {primaryLink('/dashboard/card', 'Открыть карты и отзывы')}
      {canChange && journey.can_plan && command('maps_done', 'Перейти к контент-плану', undefined, true)}
    </div>;
  } else if (journey?.step === 'facts' && journey.can_plan) {
    text = 'Проверьте факты, на которых будет основан контент-план.';
    controls = <div className="space-y-2">
      {journey.facts.length > 0 && <details>
        <summary className="cursor-pointer text-sm underline">Посмотреть факты · {journey.facts.length}</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-sm">{journey.facts.map(fact => <li key={fact.id}>{fact.text}</li>)}</ul>
      </details>}
      {canChange && command('confirm_facts', 'Подтвердить факты', { version: journey.facts_version })}
    </div>;
  } else if (journey?.step === 'plan' && journey.can_plan) {
    const failed = journey.job?.status === 'failed' || journey.job?.status === 'cancelled';
    text = failed ? 'Подготовка контент-плана прервалась.' : 'Можно подготовить темы публикаций на 30 дней.';
    controls = canChange && command(failed ? 'retry' : 'generate', failed ? 'Повторить подготовку' : 'Подготовить контент-план');
  } else if (journey?.step === 'generating') {
    text = 'Готовим темы контент-плана…';
  } else if (journey?.step === 'photos') {
    text = 'Добавьте фото для будущих публикаций или перейдите к проверке тем.';
    controls = <div className="flex flex-wrap gap-2">
      {primaryLink('/dashboard/content?tab=media', 'Открыть медиатеку')}
      {canChange && command('photos_skipped', 'К проверке тем', undefined, true)}
    </div>;
  } else if (journey?.step === 'review' && plan) {
    text = 'Темы контент-плана готовы к проверке.';
    controls = <div className="space-y-2">
      <details>
        <summary className="cursor-pointer text-sm underline">Посмотреть темы · {plan.topics.length}</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-4">{plan.topics.map((topic, index) => <li key={index}>{topic}</li>)}</ol>
      </details>
      {Boolean(plan.channels?.length) && <p className="text-muted-foreground">{plan.channels?.map(channel => channelLabels[channel] || channel).join(', ')}</p>}
      {canChange && journey.viewer_is_owner && command('approve', 'Утвердить темы', planVersion)}
      {!journey.viewer_is_owner && <p>Темы утверждает владелец компании.</p>}
      {canChange && journey.can_plan && <details>
        <summary className="cursor-pointer text-sm underline">Уточнить план</summary>
        <div className="mt-2 flex flex-wrap gap-2">
          {command('use_source_channels', 'Использовать площадки из настройки', planVersion, true)}
          {command('refine_topics', 'Пересобрать темы по услугам', planVersion, true)}
        </div>
      </details>}
    </div>;
  } else if (journey?.step === 'texts') {
    text = journey.working ? 'Готовим тексты по утверждённым темам…' : 'Откройте план и проверьте черновики перед публикацией.';
    controls = <div className="flex flex-wrap gap-2">
      {primaryLink('/dashboard/content', 'Открыть контент-план')}
      {canChange && journey.can_plan && Boolean(plan?.needs_text) && !journey.working &&
        command('draft_posts', 'Подготовить оставшиеся тексты', planVersion, true)}
      {canChange && !journey.working && command('texts_deferred', 'Вернуться к текстам позже', undefined, true)}
    </div>;
  } else if (journey?.step === 'socials') {
    text = 'Подключите площадки, на которых будете размещать материалы.';
    controls = <div className="flex flex-wrap gap-2">
      {primaryLink('/dashboard/settings/integrations', 'Открыть подключения')}
      {canChange && command('socials_deferred', 'Подключить позже', undefined, true)}
    </div>;
  } else if (journey?.step === 'monthly') {
    text = 'Контент-план доступен в кабинете.';
    controls = primaryLink('/dashboard/content', 'Открыть контент-план');
  } else if (journey && !journey.can_plan) {
    text = 'Для следующего шага нужен доступ к разделу «Контент».';
    controls = primaryLink('/dashboard/content', 'Открыть контент');
  }

  return <SetupReply active>
    <p className="font-semibold">Следующий шаг</p>
    {text && <p role={waiting ? 'status' : undefined}>{text}</p>}
    {controls}
    {!journey && !error && <p role="status">Загружаем следующий шаг…</p>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {error && <Button size="sm" variant="outline" onClick={() => void load()}>Обновить следующий шаг</Button>}
    {!error && canChange && (journey?.opportunities?.status === 'failed' || journey?.opportunities?.partner_search_unavailable) &&
      command('refresh_opportunities', 'Повторить подбор партнёров', undefined, true)}
  </SetupReply>;
}

export function SetupReportDownload({ businessId, ready }: { businessId: string; ready?: boolean }) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const report = async () => {
    setWorking(true);
    setError('');
    try {
      const token = newAuth.getToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = 'Bearer ' + token;
      const response = await fetch('/api/operator/initial-setup/' + encodeURIComponent(businessId) + '/report',
        { headers, credentials: 'include' });
      if (!response.ok) throw new Error('Отчёт ещё не готов.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'localos-initial-setup.pdf';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Не удалось скачать отчёт. Повторите попытку.');
    } finally {
      setWorking(false);
    }
  };
  return <div className="space-y-2">
    <Button size="sm" variant="outline" disabled={!ready || working} onClick={() => void report()}>
      {working ? 'Готовим PDF…' : 'Скачать PDF'}
    </Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}

export function SetupPhotoResults({ photos, disabled, send }: {
  photos?: SetupPhotos | null; disabled: boolean; send?: PhotoAction;
}) {
  const running = pending(photos?.status);
  return <div className="space-y-3 text-sm">
    {running && <p role="status">Распознаём фотографии…</p>}
    {photos?.note && <p>{photos.note}</p>}
    {Boolean(photos?.shortlist?.length) && <section className="space-y-2">
      <h3 className="font-medium">Подборка для карт</h3>
      <div className="grid gap-3 sm:grid-cols-2">{photos?.shortlist?.map(photo =>
        <PhotoReview key={photo.key + (photo.category || '')} photo={photo} disabled={disabled || running} send={send} />)}</div>
    </section>}
    {Boolean(photos?.review?.length) && <section className="space-y-2">
      <h3 className="font-medium">Нужно уточнить категорию</h3>
      <div className="grid gap-3 sm:grid-cols-2">{photos?.review?.map(photo =>
        <PhotoReview key={photo.key} photo={photo} disabled={disabled || running} send={send} />)}</div>
    </section>}
    {Boolean(photos?.missing?.length) && <section>
      <h3 className="font-medium">Что доснять</h3>
      <ul className="list-disc space-y-1 pl-4">{photos?.missing?.map(item => <li key={item.label}>{item.tip}</li>)}</ul>
    </section>}
    {send && <Button size="sm" variant="outline" disabled={disabled || running} onClick={() => void send({ action: 'photo_check' })}>
      {photos ? 'Обновить подборку' : 'Проверить фото'}
    </Button>}
  </div>;
}

const photoCategories = [
  ['entrance', 'Вход и ориентиры'], ['interior', 'Интерьер'], ['team', 'Команда'], ['process', 'Рабочий процесс'],
  ['result', 'Примеры работ'], ['exterior', 'Фасад'], ['product', 'Продукт'], ['bedroom', 'Спальня'],
  ['kitchen', 'Кухня'], ['bathroom', 'Санузел'],
];

function PhotoReview({ photo, disabled, send }: { photo: SetupPhoto; disabled: boolean; send?: PhotoAction }) {
  const [category, setCategory] = useState(photo.category || '');
  const [editing, setEditing] = useState(false);
  return <div className="min-w-0 space-y-2 rounded-md border p-2">
    <a className="block" href={photo.image_url} target="_blank" rel="noreferrer">
      <img src={photo.image_url} alt={photo.label || 'Фото компании из источника'} className="h-36 w-full rounded-md object-contain" loading="lazy" />
    </a>
    {photo.label && <p className="font-medium">{photo.label}</p>}
    {send && photo.category && !editing && <Button size="sm" variant="ghost" disabled={disabled} onClick={() => setEditing(true)}>
      Изменить категорию
    </Button>}
    {send && (!photo.label || editing) && <>
      <label className="block">Категория
        <select className="mt-1 w-full min-w-0 rounded-md border bg-background p-2" value={category} disabled={disabled}
          onChange={event => setCategory(event.target.value)}>
          <option value="">Выберите категорию</option>
          {photoCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <Button size="sm" variant="outline" disabled={disabled || !category || category === photo.category}
        onClick={() => void send({ action: 'photo_pick', key: photo.key, category }).then(success => { if (success) setEditing(false); })}>
        {photo.category ? 'Сохранить категорию' : 'Добавить в подборку'}
      </Button>
    </>}
  </div>;
}
