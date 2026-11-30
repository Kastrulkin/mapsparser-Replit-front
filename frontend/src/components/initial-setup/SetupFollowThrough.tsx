import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DiskImportPanel } from '@/components/DiskImportPanel';
import { Textarea } from '@/components/ui/textarea';
import { OperatorVoiceInput } from '@/components/operator/OperatorVoice';
import { api } from '@/services/api';
import { setupUrl, visibleError } from './useInitialBusinessSetup';

type Post = {
  id: string;
  theme: string;
  version: string;
  draft_text?: string;
  selected_photo_asset_id?: string;
  finished: boolean;
  approved: boolean;
  draft_job?: { status: string; questions?: string[] };
};
type Opportunities = {
  status?: string;
  city?: string;
  has_location?: boolean;
  partner_search_unavailable?: boolean;
  gap_reported?: boolean;
  partners?: { id: string; name: string; category?: string; distance_m: number; url?: string }[];
  creators?: { name: string; platform: string; url: string }[];
  suggested_categories?: string[];
};
type Plan = {
  id: string;
  title: string;
  version: string;
  topics: string[];
  items?: Post[];
  finished?: boolean;
  closed?: boolean;
  reviewed: boolean;
  needs_text: number;
  needs_post_review: number;
};
type Progress = {
  step: 'opportunities' | 'facts' | 'maps' | 'plan' | 'generating' | 'photos' | 'review' | 'texts' | 'socials' | 'monthly';
  plan: Plan | null;
  fact_count: number;
  facts?: { id: string; text: string }[];
  facts_version?: string;
  opportunities?: Opportunities;
  working?: boolean;
  photos: { total: number; analyzed: number };
  draft_photos?: {
    status?: string;
    can_prepare: boolean;
    max_photos: number;
    max_credits: number;
    result?: { checked?: number; attached?: number; charged_credits?: number; failed?: number; reason?: string };
  } | null;
  job: { status: string } | null;
  can_edit: boolean;
  can_plan: boolean;
  viewer_is_owner: boolean;
  timezone: string | null;
  monthly: { active: boolean; can_enable: boolean; can_pause: boolean };
};

function setupPath(path: string, businessId: string, params: Record<string, string> = {}) {
  return path + '?' + new URLSearchParams({ business_id: businessId, ...params });
}

export function SetupFollowThrough({ businessId }: { businessId: string }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [factText, setFactText] = useState('');
  const [edit, setEdit] = useState<{post: Post; text: string} | null>(null);
  const [answer, setAnswer] = useState<{postId: string; text: string} | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);
  const endpoint = setupUrl(businessId) + '/next-steps';
  const refresh = useCallback(async (signal?: AbortSignal) => {
    const revision = ++request.current;
    try {
      const response = await api.get(endpoint, { signal });
      if (revision === request.current && !signal?.aborted) {
        setProgress(response.data);
        setError('');
      }
    } catch (reason) {
      if (revision === request.current && !signal?.aborted) setError(visibleError(reason));
    }
  }, [endpoint]);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  const pending = progress?.step === 'generating';
  const draftPhotos = progress?.draft_photos;
  const preparingPhotos = draftPhotos?.status === 'queued' || draftPhotos?.status === 'running';
  const refreshing = pending || preparingPhotos || progress?.step === 'opportunities' || progress?.working;
  useEffect(() => {
    const controller = new AbortController();
    const update = () => void refresh(controller.signal);
    if (!busy) window.addEventListener('focus', update);
    const interval = !busy && (refreshing || progress?.monthly?.active)
      ? window.setInterval(update, refreshing ? 2_500 : 30_000) : undefined;
    return () => {
      controller.abort();
      window.removeEventListener('focus', update);
      window.clearInterval(interval);
    };
  }, [refresh, refreshing, busy, progress?.monthly?.active]);

  async function act(action: string, data: Record<string, unknown> = {}) {
    if (busy) return false;
    const revision = ++request.current;
    setBusy(true);
    setError('');
    try {
      const response = await api.post(endpoint, { action, ...data });
      if (revision === request.current) setProgress(response.data);
      return true;
    } catch (reason) {
      if (revision === request.current) setError(visibleError(reason));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const returnPath = setupPath('/dashboard/operator', businessId, { setup: '1' });
  const link = (path: string, params?: Record<string, string>) =>
    setupPath(path, businessId, { ...params, return_to: returnPath });
  const plan = progress?.plan;
  const opportunities = progress?.opportunities;
  const calendarPath = link('/dashboard/content', { section: 'calendar', ...(plan ? { plan_id: plan.id } : {}) });
  const photoPath = link('/dashboard/content', { section: 'media' });
  const planLink = <Button size="sm" variant="outline" asChild><Link to={calendarPath}>Открыть контент-план</Link></Button>;
  const failed = progress?.job?.status === 'failed' || progress?.job?.status === 'cancelled';
  const showSchedule = progress && plan?.reviewed && (progress.step === 'monthly' || progress.step === 'texts');
  const actionButton = (action: string, label: string, secondary = false) =>
    <Button size="sm" variant={secondary ? 'ghost' : 'outline'} disabled={busy} onClick={() => void act(action)}>{label}</Button>;

  if (!progress && !error) return null;

  return <section aria-label="Следующий шаг настройки" aria-busy={busy || refreshing} className="space-y-2 rounded-md bg-muted/50 px-3 py-2.5">
    {error && <div className="flex flex-wrap items-center gap-1"><p role="alert" className="text-xs text-destructive">{error}</p>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => void refresh()}>Обновить</Button></div>}
    {failed && progress?.can_edit && progress.can_plan && <div className="flex flex-wrap items-center gap-1">
      <p className="text-xs text-muted-foreground">Подготовку плана можно повторить.</p>{actionButton('retry', 'Повторить подготовку')}
    </div>}
    {progress?.step === 'opportunities' && <p role="status" className="flex items-center gap-2">
      <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />Ищем партнёров и блогеров…
    </p>}
    {opportunities?.status === 'needs_city' && <div className="flex flex-wrap items-center gap-1">
      <p className="text-xs text-muted-foreground">Для местных подборок напишите в чат «Город: …».</p>
      {progress?.can_edit && actionButton('refresh_opportunities', 'Проверить город', true)}
    </div>}
    {opportunities?.status === 'failed' && <div className="flex flex-wrap items-center gap-1">
      <p className="text-xs text-muted-foreground">Подборки прервались.</p>
      {progress?.can_edit && actionButton('refresh_opportunities', 'Повторить подборки', true)}
    </div>}
    {opportunities?.status === 'ready' && <details className="rounded border bg-background px-3 py-2 [&[open]>summary>svg]:rotate-180">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span>Продвижение рядом · {opportunities.partners?.length || 0} партнёров · {opportunities.creators?.length || 0} блогеров</span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
      </summary>
      <div className="mt-2 space-y-2 text-xs">
        <p className="font-medium">Геомаркетинг</p>
        <p>Для совместных акций проверьте ближайшие компании по этим направлениям: {opportunities.suggested_categories?.join(', ')}.</p>
        {opportunities.partners?.length ? <p>Начните с ближайших. Согласуйте обмен рекомендациями и дайте партнёру ссылку на карточку компании.</p>
          : <p>Проверьте метку и вход на карте. Добавьте фото входа и ориентир, если по адресу трудно найти дверь.</p>}
        <p className="font-medium">Потенциальные партнёры</p>
        {opportunities.partners?.length ? <ul className="list-disc pl-4">
          {opportunities.partners.map(item => <li key={item.id}>{item.url
            ? <a className="underline" href={item.url} target="_blank" rel="noreferrer">{item.name}</a>
            : item.name} · {item.distance_m} м</li>)}</ul>
          : <p>{!opportunities.has_location ? 'Нужна точка на карте для поиска поблизости.'
            : opportunities.partner_search_unavailable ? 'Поиск на картах недоступен. В базе рядом совпадений нет.'
              : 'Подходящих компаний рядом пока нет.'}</p>}
        <p className="font-medium">Потенциальные блогеры</p>
        {opportunities.creators?.length ? <ul className="list-disc pl-4">
          {opportunities.creators.map(item => <li key={item.url}><a className="underline" href={item.url} target="_blank" rel="noreferrer">{item.name}</a></li>)}</ul>
          : <p>В базе для города {opportunities.city} пока нет подходящих блогеров.{opportunities.gap_reported && ' Команда получила задачу на поиск.'}</p>}
      </div>
    </details>}
    {progress?.step === 'facts' && <>
      <p className="font-medium">Проверим факты для контента</p>
      {progress.facts?.length ? <ul className="list-disc space-y-1 pl-4 text-xs">{progress.facts.map(fact => <li key={fact.id}>{fact.text}</li>)}</ul>
        : <p className="text-xs text-muted-foreground">Расскажите, что важно знать о вашей работе или услугах.</p>}
      {progress.can_edit && <>
        <Textarea aria-label="Факт о компании" placeholder="Добавьте факт о компании" maxLength={700}
          value={factText} onChange={event => setFactText(event.target.value)} />
        <OperatorVoiceInput businessId={businessId} channel="web" contextKey="setup-fact" compact disabled={busy}
          directSubmit={false} draftLabel="Факт о компании" submitLabel="Добавить в поле"
          onSubmit={async text => setFactText(text.slice(0,700))} />
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="outline" disabled={busy || !factText.trim()}
            onClick={async () => { if (await act('add_fact', {text:factText})) setFactText(''); }}>Сохранить новый факт</Button>
          <Button size="sm" disabled={busy || Boolean(factText.trim())}
            onClick={() => void act('confirm_facts', {version:progress.facts_version})}>
            {progress.fact_count ? 'Факты верны' : 'Продолжить по услугам'}
          </Button>
        </div>
      </>}
    </>}
    {progress?.step === 'maps' && <>
      <p className="font-medium">Обновим карточки на картах</p>
      <p className="text-xs text-muted-foreground">Подключите карты или внесите правки из отчёта вручную.</p>
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="outline" asChild><Link to={link('/dashboard/settings', { focus: 'integrations' })}>Подключить карты</Link></Button>
        {progress.can_edit && actionButton('maps_done', 'Перейти к контенту', true)}
      </div>
    </>}
    {progress?.step === 'plan' && <>
      <p className="font-medium">Подготовим первый контент-план</p>
      <p className="text-xs text-muted-foreground">{progress.fact_count
        ? 'Подберём темы по сохранённым фактам и услугам.'
        : 'Подберём темы по услугам. Факты о компании помогут сделать план точнее.'}</p>
      <div className="flex flex-wrap gap-1">
        {progress.can_edit && progress.can_plan && !failed && actionButton('generate', 'Подготовить план')}
        {!progress.can_plan && <Button size="sm" variant="outline" asChild><Link to={link('/dashboard/profile', { focus: 'subscription' })}>Доступ к контенту</Link></Button>}
        <Button size="sm" variant="ghost" asChild><Link to={link('/dashboard/profile', { section: 'knowledge' })}>Проверить факты</Link></Button>
      </div>
    </>}
    {pending && <p role="status" className="flex items-center gap-2">
      <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />Подбираем темы для контент-плана…
    </p>}
    {progress?.step === 'photos' && <>
      <p className="font-medium">{progress.photos.total ? 'Проверим фото для постов' : 'Добавим фото для постов'}</p>
      <p className="text-xs text-muted-foreground">Фото можно взять из папки на Яндекс Диске или Google Drive.</p>
      {progress.can_edit && <details className="rounded border bg-background px-2 py-1">
        <summary className="cursor-pointer py-1">Подключить папку с фото</summary>
        <DiskImportPanel businessId={businessId} onImported={() => void refresh()} />
      </details>}
      <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" asChild><Link to={photoPath}>Открыть медиатеку</Link></Button>
        {progress.can_edit && actionButton('photos_skipped', 'Перейти к темам', true)}</div>
    </>}
    {progress?.step === 'review' && plan && <>
      <p className="font-medium">План ждёт утверждения</p>
      <details className="[&[open]>summary>svg]:rotate-180">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded py-1 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          {plan.title}<ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
        </summary>
        <ul className="mb-2 list-disc space-y-1 pl-4 text-xs">{plan.topics.map((topic, index) => <li key={index}>{topic}</li>)}</ul>
        {progress.viewer_is_owner && progress.can_edit && <Button size="sm" variant="outline" disabled={busy || !plan.topics.length}
          onClick={() => void act('approve', {plan_id:plan.id, version:plan.version})}>Утвердить темы</Button>}
      </details>
      {planLink}
    </>}
    {progress && progress.step !== 'photos' && progress.photos?.total > 0 && <div className="flex flex-wrap items-center gap-2">
      <p className="text-xs text-muted-foreground">Распознано {progress.photos.analyzed} из {progress.photos.total} фото</p>
      <Button size="sm" variant="ghost" asChild><Link to={photoPath}>Открыть медиатеку</Link></Button>
    </div>}
    {draftPhotos && (draftPhotos.can_prepare || draftPhotos.status) && <div className="space-y-1.5 rounded border bg-background px-3 py-2">
      {preparingPhotos ? <p role="status" className="flex items-center gap-2 text-sm">
        <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />Подбираем фото к черновикам…
      </p> : draftPhotos.status === 'completed' ? <p role="status" className="text-sm">
        {draftPhotos.result?.attached
          ? `Добавлено фото к черновикам — ${draftPhotos.result.attached}`
          : draftPhotos.result?.reason === 'insufficient_credits' ? 'Не хватило кредитов для анализа фото.'
          : draftPhotos.result?.failed ? 'Часть снимков не удалось проверить. Откройте медиатеку для ручного выбора.'
          : 'Подходящих фото для этих черновиков пока нет.'}
      </p> : draftPhotos.status ? <p role="status" className="text-sm">Подбор прервался. Фото можно выбрать в медиатеке.</p>
        : plan && <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={busy} onClick={() => void act('prepare_draft_photos', {plan_id:plan.id, version:plan.version})}>
            Подобрать фото к черновикам
          </Button>
          <span className="text-xs text-muted-foreground">До {draftPhotos.max_photos} новых фото · до {draftPhotos.max_credits} кредитов</span>
        </div>}
    </div>}
    {plan?.reviewed && Boolean(plan.items?.length) && <details open={progress?.step === 'texts' ? true : undefined}
      className="rounded border bg-background px-3 py-2 [&[open]>summary>svg]:rotate-180">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span>{plan.closed ? 'Завершённый план' : 'Посты'} · {plan.items?.filter(item => item.finished).length} из {plan.items?.length} опубликовано</span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
      </summary>
      {progress.can_edit && progress.can_plan && progress.step === 'texts' && plan.needs_text > 1 && !progress.working &&
        <Button size="sm" variant="outline" className="mt-2" disabled={busy}
          onClick={() => void act('draft_posts', {version:plan.version})}>Подготовить тексты</Button>}
      <div className="divide-y text-xs">
        {plan.items?.map(item => {
          const running = item.draft_job?.status === 'queued' || item.draft_job?.status === 'running';
          const values = {item_id:item.id, version:item.version};
          const needsContext = item.draft_job?.status === 'needs_context' && !item.draft_text;
          return <details key={item.id} className="py-2">
            <summary className="cursor-pointer">{item.theme} · {item.finished ? 'Опубликовано' : item.approved ? 'Утверждён' : running ? 'Готовим текст' : item.draft_text ? 'Черновик' : needsContext ? 'Нужны детали' : 'Нужен текст'}</summary>
            {item.draft_text && <p className="my-2 whitespace-pre-wrap">{item.draft_text}</p>}
            {item.draft_text && progress.photos.analyzed > 0 && <Link className="text-sm underline"
              to={link('/dashboard/content', { section:'calendar', plan_id:plan.id, item_id:item.id })}>{item.selected_photo_asset_id ? 'Фото добавлено · открыть пост' : 'Подобрать фото к посту'}</Link>}
            {item.draft_job?.status === 'failed' && !item.draft_text && <p role="status">Текст не подготовился. Можно повторить или ввести свой.</p>}
            {needsContext && <div className="my-2 space-y-1">
              <p>Что нужно уточнить для этого поста</p>
              <ul className="list-disc ps-4">
                {(item.draft_job?.questions?.length ? item.draft_job.questions : ['Что важно рассказать клиентам по этой теме?'])
                  .map(question => <li key={question}>{question}</li>)}
              </ul>
              {!plan.closed && progress.can_edit && (answer?.postId === item.id ? <>
                <Textarea aria-label="Проверенные детали для поста" value={answer.text} maxLength={1000}
                  onChange={event => setAnswer({postId:item.id,text:event.target.value})} />
                <Button size="sm" variant="outline" disabled={busy || !answer.text.trim()} onClick={async () => {
                  if (await act('answer_post', {...values, text:answer.text})) setAnswer(null);
                }}>Сохранить и подготовить текст</Button>
                <Button size="sm" variant="ghost" onClick={() => setAnswer(null)}>Отмена</Button>
              </> : <Button size="sm" variant="outline" disabled={busy}
                onClick={() => setAnswer({postId:item.id,text:''})}>Ответить в чате</Button>)}
            </div>}
            {running && <p role="status" className="flex items-center gap-2"><Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />Готовим пост…</p>}
            {edit?.post.id === item.id ? <div className="space-y-1">
              <Textarea aria-label={'Текст поста ' + item.theme} value={edit.text} maxLength={12000}
                onChange={event => setEdit({post:edit.post,text:event.target.value})} />
              <Button size="sm" variant="outline" disabled={busy || !edit.text.trim()} onClick={async () => {
                if (await act('edit_post', {item_id:edit.post.id,version:edit.post.version,text:edit.text})) setEdit(null);
              }}>Сохранить текст</Button>
              <Button size="sm" variant="ghost" onClick={() => setEdit(null)}>Отмена</Button>
            </div> : progress.can_edit && !plan.closed && !item.finished && !running && <div className="mt-2 flex flex-wrap gap-1">
              {!item.draft_text && !needsContext && <Button size="sm" variant="outline" disabled={busy}
                onClick={() => void act('draft_post', values)}>Подготовить текст</Button>}
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setEdit({post:item,text:item.draft_text || ''})}>
                {item.draft_text ? 'Редактировать' : 'Написать текст'}
              </Button>
              {item.draft_text && <Button size="sm" variant="ghost" onClick={async () => {
                try { await navigator.clipboard.writeText(item.draft_text || ''); } catch { setError('Не удалось скопировать текст.'); }
              }}>Скопировать текст</Button>}
              {progress.viewer_is_owner && item.draft_text && !item.approved && <Button size="sm" variant="outline"
                disabled={busy} onClick={() => void act('approve_post', values)}>Утвердить текст</Button>}
              {progress.viewer_is_owner && item.approved && <Button size="sm" variant="outline"
                disabled={busy} onClick={() => void act('post_published', values)}>Отметить опубликованным</Button>}
            </div>}
          </details>;
        })}
      </div>
    </details>}
    {progress?.step === 'texts' && plan && <>
      <p className="font-medium">{plan.needs_text ? 'Подготовим тексты к утверждённым темам' : 'Проверим тексты постов'}</p>
      <div className="flex flex-wrap gap-1">{planLink}{progress.can_edit && actionButton('texts_deferred', 'Проверить тексты позже', true)}</div>
    </>}
    {progress?.step === 'socials' && <>
      <p className="font-medium">Подключим соцсети</p>
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="outline" asChild><Link to={link('/dashboard/settings', { focus: 'channels' })}>Подключить соцсети</Link></Button>
        {progress.can_edit && actionButton('socials_deferred', 'Готовить для ручной публикации', true)}
      </div>
    </>}
    {showSchedule && <details className="rounded border bg-background px-3 py-2 [&[open]>summary>svg]:rotate-180"
      open={progress.step === 'monthly' || undefined}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span>{progress.monthly.active ? 'Следующий план включён' : 'Следующий контент-план'}</span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
      </summary>
      <p className="my-2 text-xs text-muted-foreground">После завершения этого плана LocalOS подготовит новые темы на утверждение.</p>
      {progress.viewer_is_owner && !progress.monthly.can_enable && !progress.monthly.active &&
        <p className="text-xs text-muted-foreground">Расписание доступно на тарифе «Управление».</p>}
      {progress.monthly.can_enable && !progress.monthly.active && !progress.timezone &&
        <Button size="sm" variant="outline" asChild><Link to={link('/dashboard/profile')}>Указать часовой пояс</Link></Button>}
      <div className="flex flex-wrap gap-1">
        {progress.monthly.can_enable && !progress.monthly.active && progress.timezone &&
          actionButton('enable_monthly', 'Включить подготовку следующего плана')}
        {progress.monthly.can_pause && actionButton('pause_monthly', 'Приостановить', true)}
        {progress.viewer_is_owner && progress.can_edit && !plan.finished && !progress.working && !confirmClose &&
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirmClose(true)}>Завершить текущий план</Button>}
      </div>
      {confirmClose && !plan.finished && <div className="mt-2 space-y-2">
        <p className="text-xs">Черновики останутся в календаре. Завершение плана ничего не публикует.</p>
        <Button size="sm" disabled={busy} onClick={async () => {
          if (await act('close_plan', {plan_id:plan.id, version:plan.version})) setConfirmClose(false);
        }}>Подтвердить завершение</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmClose(false)}>Отмена</Button>
      </div>}
    </details>}
  </section>;
}
