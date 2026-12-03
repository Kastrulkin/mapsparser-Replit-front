import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';
import { newAuth } from '@/lib/auth_new';

export type PreparationTask = { key: string; label: string; status: string; detail: string };
type SetupPhoto = { key: string; image_url: string; label?: string; category?: string };
type PhotoAction = (action: { action: string; key?: string; category?: string }) => Promise<boolean>;
export type SetupPhotos = {
  status: string; library_count?: number; note?: string; recognized_count?: number;
  missing?: { label: string; tip: string }[]; shortlist?: SetupPhoto[]; review?: SetupPhoto[];
};
type Journey = { step: string; can_edit: boolean; can_plan: boolean; viewer_is_owner: boolean; facts_version: string;
  facts: { id: string; text: string }[]; job?: { status: string } | null;
  opportunities?: { status: string; has_location?: boolean; gap_reported?: boolean; suggested_categories?: string[];
    partners?: { id: string; name: string; url?: string; distance_m?: number }[]; creators?: { name: string; url: string }[] };
  plan?: { id: string; title: string; version: string; reviewed: boolean; topics: string[]; needs_text: number; needs_post_review: number; channels?: string[] } | null };
const channelLabels: Record<string, string> = { vk: 'ВКонтакте', telegram: 'Telegram', yandex_maps: 'Яндекс Карты' };
const labels: Record<string, string> = { ready: 'Проверено', working: 'В работе', needs_input: 'Нужны данные', needs_attention: 'Требует внимания' };
const pending = (status?: string) => status === 'queued' || status === 'running';
const errorText = (error: unknown) => error instanceof Error ? error.message : 'Не удалось выполнить действие. Повторите попытку.';

export function SetupFollowUp({ businessId, revision, saved, canEdit, busy, reportReady, tasks, photos, send, refresh }: {
  businessId: string; revision: number; saved: boolean; canEdit: boolean; busy: boolean; reportReady?: boolean;
  tasks?: PreparationTask[]; photos?: SetupPhotos | null;
  send: PhotoAction; refresh: () => Promise<void>;
}) {
  const [journey, setJourney] = useState<Journey | null>(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const context = useRef(businessId); context.current = businessId;
  const path = '/operator/initial-setup/' + encodeURIComponent(businessId);
  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await api.get(path + '/next-steps', { signal });
      if (context.current === businessId && !signal?.aborted) { setJourney(response.data); setError(''); }
    } catch (issue) { if (context.current === businessId && !signal?.aborted) setError(errorText(issue)); }
  }, [businessId, path]);
  useEffect(() => {
    setJourney(null); setError(''); setWorking(false);
    if (!saved) return;
    const controller = new AbortController(); void load(controller.signal);
    return () => controller.abort();
  }, [businessId, saved, revision, load]);
  const waiting = pending(journey?.job?.status) || pending(journey?.opportunities?.status);
  useEffect(() => {
    if (!waiting || working) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => { void load(controller.signal); void refresh(); }, 3000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [waiting, working, load, refresh]);
  const act = async (action: string, extra: Record<string, string> = {}) => {
    if (working) return; setWorking(true); setError('');
    try {
      const response = await api.post(path + '/next-steps', { action, ...extra });
      if (context.current === businessId) { setJourney(response.data); await refresh(); }
    } catch (issue) { if (context.current === businessId) setError(errorText(issue)); }
    finally { if (context.current === businessId) setWorking(false); }
  };
  const report = async () => {
    setWorking(true); setError('');
    try {
      const token = newAuth.getToken();
      const headers: Record<string, string> = {}; if (token) headers.Authorization = 'Bearer ' + token;
      const response = await fetch('/api' + path + '/report', { headers, credentials: 'include' });
      if (!response.ok) throw new Error('Отчёт ещё не готов. Обновите результаты и повторите.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = 'localos-initial-setup.pdf'; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (issue) { if (context.current === businessId) setError(errorText(issue)); }
    finally { if (context.current === businessId) setWorking(false); }
  };
  const disabled = busy || working || !canEdit;
  return <section className="space-y-3 border-t pt-3" aria-label="Результаты первичной настройки">
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {!!tasks?.length && <details className="rounded-lg border p-3">
      <summary className="cursor-pointer font-medium">Детали проверки</summary>
      <ul className="mt-2 space-y-2 text-sm">{tasks.map(task => <li key={task.key}>
        <strong>{task.label}</strong> · {labels[task.status] || task.status}<p className="text-muted-foreground">{task.detail}</p>
      </li>)}</ul>
    </details>}
    <div className="flex flex-wrap gap-2">
      {canEdit && <Button size="sm" variant="outline" disabled={disabled || tasks?.some(task => task.key === 'seo' && task.status === 'working')} onClick={() => void send({ action: 'prepare' })}>Обновить услуги и SEO</Button>}
      <Button size="sm" variant="outline" disabled={!reportReady || working} onClick={() => void report()}>Скачать отчёт о подготовке</Button>
    </div>
    <details className="rounded-lg border p-3"><summary className="cursor-pointer font-medium">Фото и задание на съёмку</summary>
      <div className="mt-2 space-y-2 text-sm">
        <SetupPhotoResults photos={photos} send={canEdit ? send : undefined} disabled={disabled} />
        <Link className="block underline" to={'/dashboard/content?tab=media&business_id=' + encodeURIComponent(businessId)}>Открыть медиатеку</Link>
      </div>
    </details>
    {saved ? <>
      <details className="rounded-lg border p-3" open><summary className="cursor-pointer font-medium">Партнёры и блогеры</summary>
        <div className="mt-2 space-y-2 text-sm">
          {pending(journey?.opportunities?.status) && <p role="status">Ищем партнёров и блогеров…</p>}
          {journey?.opportunities?.status === 'ready' && <>
            {!journey.opportunities.has_location && <p>Для поиска партнёров в радиусе 2 км нужен точный адрес или координаты компании.</p>}
            {journey.opportunities.partners?.map(item => <p key={item.id}><a className="underline" href={item.url} target="_blank" rel="noreferrer">{item.name}</a>{item.distance_m !== undefined && ` · ${item.distance_m} м`}</p>)}
            {journey.opportunities.creators?.map(item => <a className="block underline" key={item.url} href={item.url} target="_blank" rel="noreferrer">{item.name}</a>)}
            {!journey.opportunities.creators?.length && <p>{journey.opportunities.gap_reported ? 'Начали подбор блогеров.' : 'Подходящих авторов пока не нашли.'}</p>}
          </>}
          {journey?.can_edit && <Button size="sm" variant="outline" disabled={disabled || pending(journey.opportunities?.status)} onClick={() => void act('refresh_opportunities')}>Найти партнёров и блогеров</Button>}
        </div>
      </details>
      <details className="rounded-lg border p-3" open><summary className="cursor-pointer font-medium">Контент-план и передача владельцу</summary>
        <div className="mt-2 space-y-2 text-sm">
          {!journey && <p>Загружаем следующие шаги…</p>}
          {journey?.step === 'facts' && <><p>Проверьте факты, которые будут использованы для контента.</p><ul className="list-disc pl-4">{journey.facts.map(item => <li key={item.id}>{item.text}</li>)}</ul>
            {canEdit && <Button size="sm" disabled={disabled} onClick={() => void act('confirm_facts', { version: journey.facts_version })}>Подтвердить факты для контент-плана</Button>}</>}
          {journey && !journey.can_plan && <p>Для подготовки контент-плана нужен доступ к разделу «Контент».</p>}
          {journey?.step === 'plan' && journey.can_plan && <Button size="sm" disabled={disabled} onClick={() => void act('generate')}>Подготовить контент-план на 30 дней</Button>}
          {pending(journey?.job?.status) && <p role="status">Готовим темы контент-плана…</p>}
          {journey?.job?.status === 'failed' && <Button size="sm" variant="outline" disabled={disabled} onClick={() => void act('retry')}>Повторить подготовку контент-плана</Button>}
          {journey?.plan && <><p className="font-medium">{journey.plan.title}</p>
            <p>Площадки черновиков: {journey.plan.channels?.map(channel => (channelLabels[channel] || channel)).join(', ') || 'не выбраны'}. Для публикации нужно подключение площадки.</p>
            {!journey.plan.reviewed && canEdit && <Button size="sm" variant="outline" disabled={disabled || pending(journey.job?.status)} onClick={() => void act('use_source_channels', { version: journey.plan!.version })}>Использовать площадки из настройки</Button>}
            {!journey.plan.reviewed && canEdit && <Button size="sm" variant="outline" disabled={disabled || pending(journey.job?.status)} onClick={() => void act('refine_topics', { version: journey.plan!.version })}>Пересобрать темы по услугам</Button>}<ul className="list-disc pl-4">{journey.plan.topics.map((topic, index) => <li key={index}>{topic}</li>)}</ul>
            {!journey.plan.reviewed && (journey.viewer_is_owner ? <Button size="sm" disabled={disabled || pending(journey.job?.status)} onClick={() => void act('approve', { plan_id: journey.plan!.id, version: journey.plan!.version })}>Утвердить темы</Button> : <p>Темы подготовлены. Их должен проверить и утвердить владелец компании.</p>)}
            {journey.plan.reviewed && <p>Темы утверждены. Тексты и фото проверяются перед публикацией.</p>}
          </>}
          <Link className="block underline" to={'/dashboard/content?business_id=' + encodeURIComponent(businessId)}>Открыть контент компании</Link>
          <p className="text-muted-foreground">Публикации, отправка доступа и включение расписания требуют отдельного решения владельца.</p>
        </div>
      </details>
    </> : <p className="text-sm text-muted-foreground">После проверки и сохранения кабинета откроются подбор партнёров и подготовка контент-плана.</p>}
  </section>;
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
