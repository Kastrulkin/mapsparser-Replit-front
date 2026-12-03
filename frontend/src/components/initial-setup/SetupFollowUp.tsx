import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';
import { newAuth } from '@/lib/auth_new';

export type PreparationTask = { key: string; label: string; status: string; detail: string };
export type SetupPhotos = { status: string; library_count?: number; note?: string;
  missing?: { label: string; tip: string }[]; shortlist?: { key: string; label: string; image_url: string }[];
  review?: { key: string; image_url: string }[] };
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
  send: (action: { action: string; key?: string; category?: string }) => Promise<boolean>; refresh: () => Promise<void>;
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
        <p>{pending(photos?.status) ? 'Проверяем фотографии…' : `В медиатеке: ${photos?.library_count ?? 0}`}</p>
        {photos?.note && <p>{photos.note}</p>}
        {!!photos?.missing?.length && <><p className="font-medium">Нужны материалы от владельца</p><ul className="list-disc pl-4">{photos.missing.map(item => <li key={item.label}>{item.tip}</li>)}</ul></>}
        {photos?.shortlist?.map(item => <a className="block underline" key={item.key} href={item.image_url} target="_blank" rel="noreferrer">{item.label}</a>)}
        {!!photos?.review?.length && <><p>Уточните, что показано на снимках из источников. После выбора проверим качество кадра.</p><div className="grid gap-3 sm:grid-cols-2">{photos.review.map(item => <PhotoReview key={item.key} photo={item} disabled={disabled || pending(photos.status)} send={send} />)}</div></>}
        <Link className="block underline" to={'/dashboard/content?tab=media&business_id=' + encodeURIComponent(businessId)}>Открыть медиатеку</Link>
        {canEdit && <Button size="sm" variant="outline" disabled={disabled || pending(photos?.status)} onClick={() => void send({ action: 'photo_check' })}>Проверить фото</Button>}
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
            {!journey.opportunities.creators?.length && <p>В проверенном каталоге подходящих блогеров не найдено.{journey.opportunities.gap_reported && ' Сохранена задача на пополнение каталога.'}</p>}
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

const photoCategories = [ ['entrance', 'Вход'], ['interior', 'Интерьер'], ['team', 'Команда'], ['process', 'Процесс работы'], ['result', 'Результат работы'], ['exterior', 'Здание снаружи'], ['product', 'Продукт'] ];
function PhotoReview({ photo, disabled, send }: { photo: { key: string; image_url: string }; disabled: boolean;
  send: (action: { action: string; key?: string; category?: string }) => Promise<boolean> }) {
  const [category, setCategory] = useState('');
  return <div className="min-w-0 max-w-full space-y-2 rounded-md border p-2">
    <a href={photo.image_url} target="_blank" rel="noreferrer"><img src={photo.image_url} alt="Фото из источника компании: выберите содержание" className="h-40 w-full rounded-md object-contain" loading="lazy" /></a>
    <label className="block">Что на снимке<select className="mt-1 min-w-0 max-w-full w-full rounded-md border bg-background p-2" value={category} disabled={disabled} onChange={event => setCategory(event.target.value)}>
      <option value="">Выберите содержание</option>{photoCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    <Button size="sm" variant="outline" className="h-auto w-full whitespace-normal text-left" disabled={disabled || !category} onClick={() => void send({ action: 'photo_pick', key: photo.key, category })}>Проверить и добавить в подборку</Button>
  </div>;
}
