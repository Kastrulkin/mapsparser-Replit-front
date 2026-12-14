import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, ImagePlus, Plus, ArrowLeft, ArrowRight, Check, Save, Search, Settings2, Sparkles, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { voiceHeaders } from '@/components/operator/OperatorVoice.logic';

export type StudioModel = { brand: string; model: string; type: string; fields?: unknown[] };
type Scene = { text: string; prompt: string; photo_asset_id: string; duration: number };
export type StudioDraft = { title: string; preset: string; brief: string; source_url: string; format: string; duration: number; model: Partial<StudioModel>; scenes: Scene[]; narration: string; subtitles: boolean; music: string; resolution: string; recipe: string; audio_model?: Partial<StudioModel>; voice_id?: string };
type Quote = { quote_hash?: string; project_version?: number; note?: string; parts?: { label: string; provider_credits: number }[]; execution_mode?: string; credits: number; provider_credits: number; complete: boolean; service_can_cover?: boolean; scope: string; within_limits: boolean; pricing_source: string; expires_at: string; excludes: string[] };
type Project = { id: string; version: number; draft: StudioDraft; quote?: Quote; status: string; updated_at: string; file_available?: boolean; file_version?: string; duration_sec?: number; execution_mode?: string; billing_status?: string; error_code?: string };
type Limits = { enabled: boolean; monthly_credits: number; available_credits: number; remaining: number; spent: number; running: number; parallel_limit: number; draft_limit: number; drafts: number; version: number };
type Preset = { id: string; group: string; title: string; description: string; type: string };
type Listing = { projects: Project[]; limits: Limits; photos: { id: string; name: string }[]; models: StudioModel[]; presets: Preset[]; recipes: { command: string; title: string; description: string }[]; service_connected: boolean; can_edit: boolean; is_admin: boolean; execution_enabled: boolean; execution_mode?: string; voices?: { voiceId: string; voiceName: string }[]; markup: number };
const base = '/api/videos/studio';
async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(base + path, { ...options, headers: { ...voiceHeaders(), ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }, cache: 'no-store' });
  const body = await response.json(); options.signal?.throwIfAborted();
  if (!response.ok) { const error = new Error(body.error || 'Не удалось выполнить действие'); error.name = [401, 403].includes(response.status) ? 'AccessError' : 'StudioError'; throw error; }
  return body;
}
function emptyDraft(): StudioDraft { return { title: '', preset: 'prompt', brief: '', source_url: '', format: '9:16', duration: 5, model: {}, scenes: [{ text: '', prompt: '', photo_asset_id: '', duration: 5 }], narration: '', subtitles: true, music: '', resolution: '720p', recipe: '' }; }
const groups = ['Быстрое видео', 'Маркетинг', 'Соцсети', 'Истории', 'Все инструменты'];
const steps = ['Что создать', 'Задание', 'Сцены и звук', 'Проверка'];
const fieldClass = 'min-h-11 w-full rounded-md border bg-background px-3 text-sm';

function PhotoPreview({ id, businessId, compact = false }: { id: string; businessId: string; compact?: boolean }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const controller = new AbortController(); let value = ''; setUrl('');
    void fetch(`${base}/photos/${encodeURIComponent(id)}?business_id=${encodeURIComponent(businessId)}`, { headers: voiceHeaders(), signal: controller.signal }).then(async r => {
      if (!r.ok) return; const blob = await r.blob(); if (controller.signal.aborted) return; value = URL.createObjectURL(blob); setUrl(value);
    }).catch(() => {});
    return () => { controller.abort(); if (value) URL.revokeObjectURL(value); };
  }, [id, businessId]);
  return url ? <img src={url} alt="Материал выбранной сцены" className={`${compact ? 'h-24 object-cover' : 'h-40 object-contain'} w-full rounded-lg bg-muted ring-1 ring-inset ring-border`} /> : <p className="text-sm text-muted-foreground">Превью загружается или оригинал недоступен.</p>;
}

export function PolloStudio(props: { businessId: string; initialItemId?: string; onChanged?: () => void }) {
  return <Studio key={props.businessId} {...props} />;
}
function Studio({ businessId, initialItemId }: { businessId: string; initialItemId?: string }) {
  const [data, setData] = useState<Listing | null>(null);
  const [draft, setDraft] = useState<StudioDraft>(emptyDraft);
  const [project, setProject] = useState<Project | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [dirty, setDirty] = useState(false);
  const [approved, setApproved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [step, setStep] = useState(0);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [group, setGroup] = useState('Быстрое видео');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reload, setReload] = useState(0);
  const life = useRef(new AbortController());
  const requestVersion = useRef(0);
  const focusTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => { const controller = new AbortController(); life.current = controller; return () => controller.abort(); }, []);
  useEffect(() => {
    const controller = new AbortController();
    void api(`?business_id=${encodeURIComponent(businessId)}`, { signal: controller.signal }).then(value => { setData(value); setError(''); }).catch(caught => {
      if (!controller.signal.aborted) { setError(caught.message); if (caught.name === 'AccessError') { setData(null); setProject(null); setDraft(emptyDraft()); setQuote(null); setEditing(false); } }
    });
    return () => controller.abort();
  }, [businessId, reload]);
  useEffect(() => { focusTitle.current?.focus(); }, [step, editing, project?.status]);
  const change = (patch: Partial<StudioDraft>) => { setDraft(v => { const next = { ...v, ...patch }; if (patch.scenes) next.duration = patch.scenes.reduce((sum, scene) => sum + scene.duration, 0); else if (patch.duration !== undefined && v.scenes.length === 1) next.scenes = [{ ...v.scenes[0], duration: patch.duration }]; return next; }); setQuote(null); setApproved(false); setDirty(true); setMessage(''); };
  const act = async (work: (signal: AbortSignal) => Promise<void>) => {
    const signal = life.current.signal; setBusy(true); setError(''); setMessage('');
    try { await work(signal); } catch (caught) { if (!signal.aborted) { setError(caught instanceof Error ? caught.message : 'Ошибка'); if (caught instanceof Error && caught.name === 'AccessError') { setData(null); setProject(null); setQuote(null); setDraft(emptyDraft()); setEditing(false); } } }
    finally { if (!signal.aborted) setBusy(false); }
  };
  const save = async (signal: AbortSignal) => {
    const result: Project = await api(`/projects${project ? '/' + project.id : ''}`, { method: project ? 'PUT' : 'POST', signal, body: JSON.stringify({ business_id: businessId, draft, version: project?.version }) });
    if (signal.aborted) return null;
    setProject(result); setDraft(result.draft); setQuote(null); setDirty(false); setReload(v => v + 1); setMessage('Проект сохранён. Генерация не запускалась.'); return result;
  };
  const open = (id: string) => void act(async signal => {
    const version = ++requestVersion.current;
    const value: Project = await api(`/projects/${id}?business_id=${encodeURIComponent(businessId)}`, { signal });
    if (signal.aborted || version !== requestVersion.current) return;
    setProject(value); setDraft(value.draft); setQuote(value.quote || null); setDirty(false); setEditing(true); setSceneIndex(0); setApproved(false); setStep(value.status === 'draft' ? 1 : 3);
  });
  useEffect(() => {
    if (!project || ['draft', 'ready', 'failed', 'reconciling'].includes(project.status)) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      void api(`/projects/${project.id}?business_id=${encodeURIComponent(businessId)}`, { signal: controller.signal }).then(value => {
        if (controller.signal.aborted) return; setProject(value);
        if (['ready', 'failed', 'reconciling'].includes(value.status)) setReload(v => v + 1);
      }).catch(caught => { if (!controller.signal.aborted) { setError(caught.message); if (caught.name === 'AccessError') { setData(null); setProject(null); setEditing(false); } } });
    }, 1500);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [project?.id, project?.status, businessId]);
  const preset = data?.presets.find(v => v.id === draft.preset);
  const models = data?.models.filter(v => v.type === preset?.type) || [];
  const selectPreset = (value: Preset) => {
    const model = data?.models.find(v => v.type === value.type);
    change({ preset: value.id, model: model ? { brand: model.brand, model: model.model, type: model.type } : {}, recipe: '', resolution: value.type.includes('image') && !value.type.includes('video') ? '1K' : '720p' });
  };
  const newProject = (selected?: Preset) => { const model = data?.models.find(v => v.type === 'text2video'); setDraft({ ...emptyDraft(), preset: initialItemId ? 'post' : 'prompt', model: model ? { brand: model.brand, model: model.model, type: model.type } : {} }); setProject(null); setQuote(null); setEditing(true); setDirty(true); setSceneIndex(0); setStep(selected ? 1 : 0); if (selected) selectPreset(selected); setError(''); setMessage(''); };
  const submitted = editing && project !== null && project.status !== 'draft';
  const leaveProject = () => { if (!dirty || window.confirm('Выйти без сохранения изменений проекта?')) { setEditing(false); setMessage(''); setError(''); } };
  const canPrepare = Boolean(data?.can_edit && data.limits.enabled);
  return <section className="space-y-6" aria-label="Видеостудия LocalOS">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 max-w-2xl space-y-2"><p className="text-sm font-medium text-muted-foreground">Контент / Видео</p><h2 className="break-words text-2xl font-normal tracking-tight">{editing ? draft.title || 'Новое видео' : 'Видеостудия'}</h2>
        {!editing && canPrepare && <p className="text-sm text-muted-foreground">Расскажите о своём бизнесе в видео. Начните с идеи или фотографии — готовый ролик сохранится здесь.</p>}</div>
      {editing && <Button variant="ghost" disabled={busy} onClick={leaveProject}><ArrowLeft className="mr-2 h-4 w-4" />К проектам</Button>}
      {!editing && canPrepare && <Button className="min-h-11 font-normal" disabled={busy} onClick={() => newProject()}><Plus className="mr-2 h-4 w-4" />Создать видео</Button>}
    </header>
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive p-3"><p>{error}</p><Button variant="outline" onClick={() => setReload(v => v + 1)}>Повторить загрузку</Button></div>}
    {message && <p role="status" className="text-sm">{message}</p>}
    {!data && !error && <p role="status">Загружаем проекты…</p>}
    {data && <>
      {canPrepare && !submitted && <details className="text-sm"><summary className="w-fit cursor-pointer text-muted-foreground">Ваш баланс · <span className="font-medium tabular-nums text-foreground">{data.limits.available_credits} кредитов</span></summary><div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground"><span>Осталось на месяц: {data.limits.remaining} из {data.limits.monthly_credits}</span><span>{data.service_connected ? 'Сервис подключён' : 'Подключение готовит администратор'}</span></div></details>}
      {canPrepare && !submitted && <p className="text-xs text-muted-foreground">{data.execution_mode === 'fixture' ? 'Тестовый режим · генерация подменена, сборка MP4 настоящая. Платных запросов нет.' : data.execution_enabled ? 'Создание — только после расчёта стоимости и вашего подтверждения.' : 'Платное создание выключено. Проекты можно готовить и сохранять бесплатно.'}</p>}
      {!data.limits.enabled && data.can_edit && <p role="status" className="text-sm leading-6 text-muted-foreground">В этом кабинете создание видео выключено. Включить его может администратор LocalOS. Сохранённые проекты доступны для просмотра.</p>}
      {!data.can_edit && <p>У вас доступ только для просмотра проектов.</p>}
      {data.is_admin && <StudioAdmin businessId={businessId} limits={data.limits} onChanged={() => setReload(v => v + 1)} />}
      {editing && <div className="space-y-5">
        {submitted && project ? <>
          <h3 ref={focusTitle} tabIndex={-1} className="sr-only">Результат проекта</h3>
          <StudioResult project={project} businessId={businessId} isAdmin={data.is_admin} onDenied={() => { setProject(null); setData(null); setEditing(false); }} onRefresh={() => open(project.id)} />
          <details className="border-t pt-4"><summary className="cursor-pointer text-sm font-medium">Задание и стоимость</summary><div className="mt-4 space-y-3 text-sm"><p className="whitespace-pre-wrap break-words">{draft.brief}</p><p>{preset?.title} · {draft.format} · {draft.scenes.length} сцен</p>{quote?.complete && <p>Согласованная стоимость: {quote.credits} кредитов LocalOS.</p>}<ol className="space-y-2">{draft.scenes.map((scene, index) => <li key={index} className="break-words"><span className="font-medium">Сцена {index + 1}.</span> {scene.prompt}{scene.text && <p className="mt-1 text-muted-foreground">Реплика: {scene.text}</p>}</li>)}</ol></div></details>
        </> : <>
        <nav aria-label="Этапы создания видео" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:grid-cols-4">{steps.map((label, index) => <Button key={label} variant={step === index ? 'outline' : 'ghost'} className="h-auto min-h-11 justify-start whitespace-normal px-2 py-2 text-left sm:justify-center sm:px-4" disabled={busy} onClick={() => setStep(index)} aria-current={step === index ? 'step' : undefined}><span className="mr-2 shrink-0 tabular-nums text-muted-foreground">{index + 1}</span><span className="min-w-0">{label}</span></Button>)}</nav>
        <div><p className="mb-1 text-xs text-muted-foreground">Шаг {step + 1} из 4</p><h3 ref={focusTitle} tabIndex={-1} className="text-xl font-normal outline-none">{['Какое видео вы хотите создать?', 'Расскажите об идее', 'Подготовьте кадры и голос', 'Проверьте перед созданием'][step]}</h3></div>
        <fieldset disabled={busy || !data.can_edit || (project !== null && project.status !== 'draft')} className="space-y-5">
          {step === 0 && <>
            <div className="flex flex-wrap gap-2" aria-label="Категории сценариев">{groups.map(value => <Button key={value} variant={group === value ? 'secondary' : 'ghost'} onClick={() => setGroup(value)} aria-pressed={group === value}>{value}</Button>)}</div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Выбор сценария">{data.presets.filter(v => group === 'Все инструменты' || v.group === group).map(value => <button type="button" key={value.id} onClick={() => selectPreset(value)} aria-pressed={value.id === draft.preset} className={`space-y-2 rounded-xl border bg-card p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${value.id === draft.preset ? 'border-foreground ring-1 ring-foreground' : 'hover:bg-muted'}`}>
              <span className="flex items-center justify-between gap-2 font-medium"><span>{value.title}</span>{value.id === draft.preset ? <Check className="h-4 w-4 shrink-0" /> : <Video className="h-4 w-4 shrink-0 text-muted-foreground" />}</span><span className="block text-sm text-muted-foreground">{value.description}</span>
            </button>)}</div>
            <details className="border-t pt-4"><summary className="cursor-pointer font-medium">Все сценарии подключённого сервиса · {data.recipes.length}</summary>
              <p className="my-3 text-sm text-muted-foreground">Расширенные инструкции для проекта. Их выбор не запускает генерацию; составные сценарии требуют подготовки и отдельного расчёта.</p>
              <label className="block space-y-2"><span className="text-sm">Найти сценарий</span><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Например: ad, caption, story" /></label>
              <label className="mt-3 block space-y-2"><span className="text-sm">Дополнительный сценарий</span><select className={fieldClass} value={draft.recipe} onChange={e => change({ recipe: e.target.value })}><option value="">Без дополнительного сценария</option>{data.recipes.filter(v => `${v.title} ${v.description}`.toLowerCase().includes(search.toLowerCase())).map(v => <option key={v.command} value={v.command}>{v.title}</option>)}</select></label>
              {draft.recipe && <p className="mt-2 text-sm text-muted-foreground">{data.recipes.find(v => v.command === draft.recipe)?.description}</p>}
            </details>
          </>}
          {step === 1 && <div className="max-w-3xl space-y-4">
            <p className="text-sm text-muted-foreground">{preset?.title}. Сохраните точные факты и предложение. Текст не переписывается автоматически.</p>
            <label className="block space-y-2"><span>Название проекта</span><Input value={draft.title} maxLength={120} onChange={e => change({ title: e.target.value })} placeholder="Например: новая услуга — короткая реклама" /></label>
            <label className="block space-y-2"><span>Что должно получиться</span><Textarea rows={5} value={draft.brief} maxLength={10000} onChange={e => change({ brief: e.target.value })} placeholder="Что показать, для кого ролик, что зритель должен узнать или сделать" /></label>
            {draft.preset === 'ad-url' && <label className="block space-y-2"><span>Ссылка на товар или услугу</span><Input value={draft.source_url} onChange={e => change({ source_url: e.target.value })} placeholder="https://" /><span className="text-sm text-muted-foreground">Ссылка сохранится в проекте. Автоматический разбор страницы ещё не подключён — добавьте подтверждённые факты в задание.</span></label>}
            <div className="grid gap-4 sm:grid-cols-3"><label className="space-y-2"><span>Формат</span><select className={fieldClass} value={draft.format} onChange={e => change({ format: e.target.value })}><option value="9:16">9:16 · вертикальное</option><option value="16:9">16:9 · горизонтальное</option><option value="1:1">1:1 · квадрат</option><option value="4:5">4:5 · для ленты</option></select></label>
              <label className="space-y-2"><span>Плановая длина, сек.</span><Input type="number" min={1} max={600} disabled={draft.scenes.length > 1} value={draft.scenes.length > 1 ? draft.scenes.reduce((sum, scene) => sum + scene.duration, 0) : draft.duration} onChange={e => change({ duration: Number(e.target.value) })} /></label>
              <label className="space-y-2"><span>Разрешение</span><select className={fieldClass} value={draft.resolution} onChange={e => change({ resolution: e.target.value })}>{['480p', '540p', '720p', '1080p', '1K', '2K', '4K'].map(v => <option key={v}>{v}</option>)}</select></label></div>
            <details><summary className="cursor-pointer">Модель создания</summary><label className="mt-3 block space-y-2"><span className="text-sm">Доступные варианты для этого сценария</span><select className={fieldClass} value={`${draft.model.brand || ''}/${draft.model.model || ''}`} onChange={e => { const model = models.find(v => `${v.brand}/${v.model}` === e.target.value); change({ model: model ? { brand: model.brand, model: model.model, type: model.type } : {} }); }}><option value="/">Выберите после обновления каталога</option>{models.map(v => <option key={`${v.brand}/${v.model}`} value={`${v.brand}/${v.model}`}>{v.brand} · {v.model}</option>)}</select></label><p className="mt-2 text-sm text-muted-foreground">Каталог подтверждает наличие модели, а не доступность всех параметров и права тарифа. Реальную совместимость проверяет расчёт.</p></details>
          </div>}
          {step === 2 && <div className="space-y-5">
            <p className="text-sm text-muted-foreground">Добавьте фото, опишите движение и напишите, что нужно произнести. Для длинного ролика добавьте несколько сцен.</p>
            <label className="block max-w-2xl space-y-2"><span>Выбранная сцена</span><select className={fieldClass} value={sceneIndex} onChange={e => setSceneIndex(Number(e.target.value))}>{draft.scenes.map((value, index) => <option key={index} value={index}>Сцена {index + 1} · {(value.text || value.prompt || 'Новая сцена').slice(0, 70)}</option>)}</select></label>
            {draft.scenes.map((scene, index) => index === sceneIndex && <fieldset key={index} className="space-y-3 rounded-xl border bg-card p-4"><legend className="px-1 font-medium">Сцена {index + 1}</legend>
              <div className="grid gap-4 md:grid-cols-2"><label className="block space-y-2"><span>Что происходит в кадре {index + 1}</span><Textarea value={scene.prompt} onChange={e => change({ scenes: draft.scenes.map((v, i) => i === index ? { ...v, prompt: e.target.value } : v) })} placeholder="Что движется, что делает персонаж, как меняется кадр" /></label>
                <label className="block space-y-2"><span>Текст озвучки {index + 1}</span><Textarea value={scene.text} onChange={e => change({ scenes: draft.scenes.map((v, i) => i === index ? { ...v, text: e.target.value } : v) })} placeholder="Например: Приходите знакомиться с нашей новой услугой" /></label></div>
              <div className="grid gap-4 sm:grid-cols-[1fr_140px]"><label className="space-y-2"><span>Фото сцены {index + 1}</span><select className={fieldClass} value={scene.photo_asset_id} onChange={e => change({ scenes: draft.scenes.map((v, i) => i === index ? { ...v, photo_asset_id: e.target.value } : v) })}><option value="">Без фото</option>{data.photos.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
                <label className="space-y-2"><span>Секунд</span><Input aria-label={`Длительность сцены ${index + 1}`} type="number" min={1} max={60} value={scene.duration} onChange={e => change({ scenes: draft.scenes.map((v, i) => i === index ? { ...v, duration: Number(e.target.value) } : v) })} /></label></div>
              {scene.photo_asset_id && <PhotoPreview id={scene.photo_asset_id} businessId={businessId} />}
              {draft.scenes.length > 1 && <Button variant="ghost" onClick={() => { change({ scenes: draft.scenes.filter((_, i) => i !== index) }); setSceneIndex(Math.max(0, index - 1)); }}>Убрать сцену {index + 1}</Button>}
            </fieldset>)}
            <div className="flex flex-wrap gap-3"><Button variant="outline" disabled={draft.scenes.length >= 100} onClick={() => { change({ scenes: [...draft.scenes, { text: '', prompt: '', photo_asset_id: '', duration: 5 }] }); setSceneIndex(draft.scenes.length); }}><Plus className="mr-2 h-4 w-4" />Добавить сцену</Button>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium focus-within:ring-2 focus-within:ring-ring"><ImagePlus className="h-4 w-4" />Загрузить своё фото<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Загрузить своё фото" onChange={event => {
                const file = event.target.files?.[0]; if (!file) return;
                void act(async signal => { const body = new FormData(); body.append('business_id', businessId); body.append('rights_confirmed', 'true'); body.append('file', file); const photo = await api('/photos', { method: 'POST', body, signal }); if (!signal.aborted) { setData(v => v ? { ...v, photos: [...v.photos, photo] } : v); change({ scenes: draft.scenes.map((v, i) => i === 0 ? { ...v, photo_asset_id: photo.id } : v) }); setMessage('Фото сохранено в медиатеке. В Pollo оно не отправлялось.'); } }); event.target.value = '';
              }} /></label></div>
            <p className="text-xs text-muted-foreground">Загружая фото, вы подтверждаете право использовать его в ролике. JPG, PNG, WebP до 10 МБ. Выбранное фото добавится в первую сцену.</p>
            <details className="border-t pt-4"><summary className="cursor-pointer font-medium">Голос и субтитры</summary><div className="mt-4 space-y-4"><label className="block space-y-2"><span>Особые пожелания · пока только для черновика</span><Textarea value={draft.narration} onChange={e => change({ narration: e.target.value })} placeholder="Например: русский язык, спокойный голос; отдельные голоса персонажей" /></label>
              <label className="block space-y-2"><span>Пожелания к музыке · пока только для черновика</span><Input value={draft.music} onChange={e => change({ music: e.target.value })} placeholder="Пожелания к музыке или без музыки" /></label><label className="flex items-center gap-2"><input type="checkbox" checked={draft.subtitles} onChange={e => change({ subtitles: e.target.checked })} />Добавить субтитры</label><label className="block space-y-2"><span>Модель озвучки</span><select className={fieldClass} value={`${draft.audio_model?.brand || ''}/${draft.audio_model?.model || ''}`} onChange={e => { const model = data.models.find(v => `${v.brand}/${v.model}` === e.target.value && v.type === 'text2speech'); change({ audio_model: model ? { brand: model.brand, model: model.model, type: model.type } : {}, narration: '' }); }}><option value="/">Выберите модель для реплик</option>{data.models.filter(v => v.type === 'text2speech').map(v => <option key={`${v.brand}/${v.model}`} value={`${v.brand}/${v.model}`}>{v.brand} · {v.model}</option>)}</select></label>
              <label className="block space-y-2"><span>Русский голос</span><select className={fieldClass} value={draft.voice_id || ''} onChange={e => change({ voice_id: e.target.value, narration: '' })}><option value="">Выберите голос</option>{(data.voices || []).map(v => <option key={v.voiceId} value={v.voiceId}>{v.voiceName}</option>)}</select></label>
              <p className="text-sm text-muted-foreground">Реплики произносятся дословно одним выбранным голосом. Субтитры синхронизируются с измеренной речью. Музыка и произвольные пожелания к тембру пока сохраняются только в черновике и блокируют запуск.</p></div></details>
          </div>}
          {step === 3 && <div className="space-y-4">
            <div className="rounded-xl border bg-card p-5"><p className="text-sm text-muted-foreground">{preset?.title}</p><h4 className="mt-1 text-lg font-normal">{draft.title || 'Без названия'}</h4><p className="mt-3 whitespace-pre-wrap break-words">{draft.brief || 'Добавьте описание результата.'}</p><p className="mt-3 text-sm tabular-nums">{draft.format} · {draft.scenes.length ? draft.scenes.reduce((sum, scene) => sum + scene.duration, 0) : draft.duration} сек. по сценам · {draft.scenes.length} сцен</p></div>
            {dirty && <p role="status" className="text-sm">{draft.title.trim() ? 'Есть несохранённые изменения. Сохраните проект перед расчётом.' : 'Добавьте название на шаге «Задание», затем сохраните проект перед расчётом.'}</p>}
            <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">Отдельный расчёт первой сцены</summary><div className="mt-3 space-y-3"><p className="text-sm text-muted-foreground">Часть расходов без озвучки, монтажа и экспорта. Для создания видео рассчитайте весь ролик.</p>
            <Button variant="outline" disabled={!project || dirty || !data.service_connected || !['text2video', 'image2video', 'text2image'].includes(draft.model.type || '')} onClick={() => void act(async signal => {
              const result = await api(`/projects/${project?.id}/estimate`, { method: 'POST', signal, body: JSON.stringify({ business_id: businessId, version: project?.version }) }); if (!signal.aborted) setQuote(result);
            })}>Рассчитать первую сцену без генерации</Button>
            {quote && !quote.complete && <div className="space-y-2 rounded-lg bg-muted p-4" aria-label="Расчёт первой сцены"><h4 className="font-normal">Первая визуальная сцена: {quote.credits} кредитов LocalOS</h4><p className="text-sm">Наценка ×4 учтена. {quote.within_limits ? 'В пределах текущего лимита.' : 'Превышает доступные кредиты или лимит.'}</p>{quote.service_can_cover === false && <p className="text-sm">Общий сервис пока не может выполнить эту операцию. Администратору нужно проверить бюджет.</p>}<p className="text-sm">Не включены: {quote.excludes.join(', ')}.</p><p className="text-xs text-muted-foreground">Источник тарифа: {quote.pricing_source}. Расчёт до {new Date(quote.expires_at).toLocaleTimeString('ru-RU')}.</p></div>}
            </div></details>
            <Button variant={quote?.complete ? 'outline' : 'default'} disabled={!project || dirty || !data.service_connected} onClick={() => void act(async signal => {
              const result = await api(`/projects/${project?.id}/plan`, { method: 'POST', signal, body: JSON.stringify({ business_id: businessId, version: project?.version }) }); if (!signal.aborted) { setQuote(result); setApproved(false); }
            })}>Рассчитать весь ролик</Button>
            {quote?.complete && <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-5" aria-label="Полная смета ролика"><h4 className="text-lg font-normal tabular-nums">Весь ролик: {quote.credits} кредитов LocalOS</h4><p className="text-sm text-muted-foreground">Все сцены, озвучка реплик и сборка MP4{draft.subtitles ? ' с субтитрами' : ''}.</p><details className="text-sm"><summary className="cursor-pointer">Условия расчёта</summary><div className="mt-3 space-y-2 text-muted-foreground"><p>Наценка ×4 учтена. {quote.note}</p><p className="break-words">Источник: {quote.pricing_source}.</p><p>Смета до {new Date(quote.expires_at).toLocaleTimeString('ru-RU')}.</p></div></details><label className="flex cursor-pointer items-start gap-3 rounded-lg bg-muted p-3 text-sm"><input className="mt-0.5 h-4 w-4 shrink-0" type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} />Я проверил сцены, реплики и стоимость. Подтверждаю этот запуск.</label>
              {quote.service_can_cover === false && <p role="status">Общему видеосервису недостаточно бюджета для этого заказа.</p>}
              <Button className="h-auto min-h-11 w-full whitespace-normal py-3 sm:w-auto" disabled={!approved || !data.execution_enabled || quote.service_can_cover === false || new Date(quote.expires_at).getTime() <= Date.now()} onClick={() => void act(async signal => {
                const result = await api(`/projects/${project?.id}/confirm`, { method: 'POST', signal, body: JSON.stringify({ business_id: businessId, version: project?.version, quote_hash: quote.quote_hash, credits: quote.credits }) }); if (!signal.aborted) { setProject(result); setReload(v => v + 1); setMessage('Заказ принят. Можно закрыть страницу и вернуться к результату позже.'); }
              })}>{data.execution_mode === 'fixture' ? 'Собрать тестовый MP4 без платных запросов' : `Создать за ${quote.credits} кредитов`}</Button>
            </div>}
            {!data.execution_enabled && <Button disabled>Создание выключено на этом стенде</Button>}
            <p className="text-sm text-muted-foreground">Стоимость спишется после сохранения готового ролика. Если потребуется проверка, заказ остановится — без повторного запуска.</p>
          </div>}
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <Button variant="ghost" disabled={busy || step === 0} onClick={() => setStep(v => Math.max(0, v - 1))}><ArrowLeft className="mr-2 h-4 w-4" />Назад</Button>
          <div className="flex flex-wrap gap-2"><Button variant={step === 3 && dirty ? 'default' : 'outline'} disabled={busy || !dirty || !draft.title.trim() || !data.can_edit} onClick={() => void act(async signal => { await save(signal); })}><Save className="mr-2 h-4 w-4" />{busy ? 'Подождите…' : 'Сохранить проект'}</Button>
            {step < 3 && <Button disabled={busy} onClick={() => setStep(v => v + 1)}>Далее<ArrowRight className="ml-2 h-4 w-4" /></Button>}</div>
        </div>
        </>}
      </div>}
      {!editing && canPrepare && <section aria-label="С чего начать" className="space-y-4"><div><h3 className="text-lg font-normal">Что будем снимать?</h3><p className="mt-1 text-sm text-muted-foreground">Выберите задачу — поможем подготовить содержание.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[{id:'ad-photo',title:'Реклама бизнеса',example:'Услуга, товар или специальное предложение',icon:Sparkles},{id:'short',title:'Короткий совет',example:'Полезная идея для шортса или поста',icon:Video},{id:'photo',title:'Оживить фото',example:'Ваш кадр превратится в короткое видео',icon:ImagePlus},{id:'story',title:'История и мультфильм',example:'Персонажи, реплики и несколько сцен',icon:Film}].map(item => <button key={item.id} type="button" disabled={busy || !data.can_edit || !data.limits.enabled} onClick={() => { const selected = data.presets.find(v => v.id === item.id); if (selected) newProject(selected); }} className="group space-y-3 rounded-xl border bg-card p-5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"><item.icon className="h-6 w-6 text-muted-foreground" aria-hidden="true"/><span className="block font-medium">{item.title}</span><span className="block text-sm leading-relaxed text-muted-foreground">{item.example}</span><span className="flex items-center gap-2 text-sm font-medium">Начать<ArrowRight className="h-4 w-4"/></span></button>)}</div></section>}
      {!editing && (canPrepare || data.projects.length > 0) && <section className="space-y-3" aria-label="Проекты видео"><h3 className="text-lg font-normal">Мои проекты</h3>
        {!data.projects.length && <div className="space-y-3 rounded-xl border border-dashed p-8 text-center"><Film className="mx-auto h-8 w-8 text-muted-foreground" /><p className="font-medium">Начните с описания или своей фотографии</p><p className="mx-auto max-w-xl text-sm text-muted-foreground">Сохраните задание, подготовьте сцены и проверьте стоимость. Здесь появятся только проекты этого кабинета.</p></div>}
        {data.projects.map(value => <div key={value.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"><div className="flex min-w-0 flex-1 items-center gap-4">{value.draft.scenes[0]?.photo_asset_id && <div className="hidden w-32 shrink-0 sm:block"><PhotoPreview compact id={value.draft.scenes[0].photo_asset_id} businessId={businessId}/></div>}<div className="min-w-0"><p className="break-words font-medium">{value.draft.title}</p><p className="mt-1 text-sm text-muted-foreground">{({ draft: 'Черновик', queued: 'В очереди', processing: 'Генерируем сцены', saving: 'Собираем MP4', ready: 'Ролик готов', failed: 'Не удалось создать', reconciling: 'Требуется сверка' }[value.status] || value.status)} · {data.presets.find(v => v.id === value.draft.preset)?.title} · {value.draft.scenes.length} сцен · {value.draft.format}</p><p className="mt-1 text-xs text-muted-foreground">Сохранён {new Date(value.updated_at).toLocaleString('ru-RU')}</p></div></div><Button variant="outline" disabled={busy} onClick={() => open(value.id)}>Открыть проект</Button></div>)}
      </section>}
    </>}
  </section>;
}

function StudioAdmin({ businessId, limits, onChanged }: { businessId: string; limits: Limits; onChanged: () => void }) {
  const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const [pricing, setPricing] = useState<{ version: number; pricing: Record<string, string> } | null>(null);
  const life = useRef(new AbortController());
  useEffect(() => { const controller = new AbortController(); life.current = controller; return () => controller.abort(); }, []);
  const run = async (path: string, body: unknown, method = 'POST') => {
    const signal = life.current.signal; setBusy(true); setError(''); setMessage('');
    try { const result = await api(path, { method, signal, ...(method === 'GET' ? {} : { body: JSON.stringify(body) }) }); if (!signal.aborted) { onChanged(); return result; } }
    catch (caught) { if (!signal.aborted) setError(caught instanceof Error ? caught.message : 'Ошибка'); }
    finally { if (!signal.aborted) setBusy(false); }
  };
  return <details className="rounded-lg border p-4"><summary className="cursor-pointer text-sm font-medium">Настройки сервиса · только администратор LocalOS</summary>
    <div className="mt-4 space-y-5">{error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
      <div className="space-y-2"><h3 className="font-medium">Общий аккаунт Pollo</h3><p className="text-sm text-muted-foreground">Клиенты не получают доступ к аккаунту. Проверка читает только каталог и баланс.</p><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={async () => { const result = await run('/admin/oauth/start', {}); if (result) window.location.assign(result.authorization_url); }}>Подключить общий аккаунт</Button>
        <Button variant="outline" disabled={busy} onClick={async () => { const result = await run('/admin/catalog', {}); if (result) setMessage(`Каталог обновлён: ${result.recipes} сценариев, ${result.model_records} записей моделей. Баланс Pollo: ${result.account.available_credits}.`); }}>Проверить и обновить каталог</Button></div></div>
      <form key={limits.version} className="space-y-3 border-t pt-4" onSubmit={async e => { e.preventDefault(); const fields = new FormData(e.currentTarget); const result = await run('/admin/limits', { business_id: businessId, version: limits.version, enabled: fields.has('enabled'), monthly_credits: Number(fields.get('monthly_credits')), parallel_limit: Number(fields.get('parallel_limit')), draft_limit: Number(fields.get('draft_limit')) }, 'PUT'); if (result) setMessage('Лимиты этого кабинета сохранены.'); }}>
        <h3 className="font-medium">Лимиты выбранного кабинета</h3><label className="flex gap-2"><input type="checkbox" name="enabled" defaultChecked={limits.enabled} />Разрешить подготовку видео</label>
        <div className="grid gap-3 sm:grid-cols-3">{[{ name: 'monthly_credits', label: 'Кредитов в месяц', value: limits.monthly_credits, min: 0, max: 1000000 }, { name: 'parallel_limit', label: 'Одновременных задач', value: limits.parallel_limit, min: 1, max: 10 }, { name: 'draft_limit', label: 'Сохранённых проектов', value: limits.draft_limit, min: 1, max: 500 }].map(f => <label key={f.name} className="space-y-2 text-sm"><span>{f.label}</span><Input name={f.name} type="number" min={f.min} max={f.max} defaultValue={f.value} required /></label>)}</div><Button variant="outline" disabled={busy}>Сохранить лимиты</Button>
      </form>
      <ExecutionLimitsEditor />
      <details className="border-t pt-4"><summary className="cursor-pointer text-sm">Расчёт стоимости ×4</summary><p className="my-3 text-sm text-muted-foreground">Себестоимость ×4 / расчётный эквивалент кредита LocalOS. Без действующих коэффициентов расчёт запрещён.</p>
        {!pricing && <Button variant="outline" disabled={busy} onClick={async () => { const value = await run('/admin/pricing', undefined, 'GET'); if (value) setPricing(value); }}>Открыть тариф</Button>}
        {pricing && <form key={pricing.version} className="space-y-3" onSubmit={async e => { e.preventDefault(); const fields = new FormData(e.currentTarget); const values = Object.fromEntries(['provider_credit_rub', 'local_credit_rub', 'extra_rub', 'source', 'valid_until'].map(k => [k, String(fields.get(k) || '')])); const value = await run('/admin/pricing', { version: pricing.version, pricing: values }, 'PUT'); if (value) { setPricing(value); setMessage('Тариф сохранён. Прежние расчёты требуют обновления.'); } }}>
          {[['provider_credit_rub', 'Себестоимость кредита Pollo, ₽'], ['local_credit_rub', 'Эквивалент кредита LocalOS, ₽'], ['extra_rub', 'Дополнительная себестоимость, ₽'], ['source', 'Источник расчёта'], ['valid_until', 'Действует до · ISO с часовым поясом']].map(([name, label]) => <label key={name} className="block space-y-1 text-sm"><span>{label}</span><Input name={name} defaultValue={pricing.pricing[name] || ''} required /></label>)}<Button variant="outline" disabled={busy}>Сохранить тариф ×4</Button>
        </form>}
      </details>
    </div>
  </details>;
}

function StudioResult({ project, businessId, onRefresh, onDenied, isAdmin }: { project: Project; businessId: string; onRefresh: () => void; onDenied: () => void; isAdmin: boolean }) {
  const [access, setAccess] = useState<{ url: string; thumbnail_url: string; subtitles_url?: string } | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [noResult, setNoResult] = useState(false);
  const [reason, setReason] = useState('');
  useEffect(() => {
    const controller = new AbortController(); setAccess(null); setError('');
    if (project.file_available) void api(`/projects/${project.id}/file-access?business_id=${encodeURIComponent(businessId)}`, { signal: controller.signal }).then(setAccess).catch(caught => { if (!controller.signal.aborted) { setError(caught.message); if (caught.name === 'AccessError') onDenied(); } });
    return () => controller.abort();
  }, [project.id, project.file_version, project.file_available, businessId, refresh]);
  return <section className="space-y-4" aria-label="Результат создания видео"><div className="flex flex-wrap items-center justify-between gap-2"><h3 role="status" className="text-lg font-normal">{({ queued: 'Заказ в очереди', processing: 'Создаём сцены и озвучку', saving: 'Собираем и проверяем MP4', ready: 'Ролик готов', failed: 'Генерация не удалась', reconciling: 'Нужна сверка результата' }[project.status] || project.status)}</h3>
    {!!project.duration_sec && <p className="text-sm tabular-nums text-muted-foreground">{project.duration_sec.toFixed(1)} сек. · {project.draft.format} · MP4</p>}</div>
    {project.execution_mode === 'fixture' && <p className="text-xs text-muted-foreground">Тестовые клипы и озвучка; это не результат генерации Pollo.</p>}
    {['queued', 'processing', 'saving'].includes(project.status) && <p className="rounded-lg bg-muted p-4 text-sm">Можно закрыть страницу — работа продолжится. Готовое видео появится в этом проекте.</p>}
    {project.status === 'failed' && <p className="text-sm text-muted-foreground">Готовый файл не получен. Обратитесь к администратору для проверки заказа перед новым запуском.</p>}
    {project.file_available && !access && !error && <p role="status" className="text-sm text-muted-foreground">Загружаем готовый файл…</p>}
    {error && <p role="alert">{error}</p>}
    {access && <><video aria-label="Готовый ролик" controls playsInline preload="metadata" src={access.url} poster={access.thumbnail_url} className="max-h-96 w-full rounded-lg bg-muted" /><div className="flex flex-wrap items-center gap-3"><Button asChild><a href={access.url + '&download=1'}>Скачать MP4</a></Button>{access.subtitles_url && <Button variant="outline" asChild><a href={access.subtitles_url}>Скачать SRT</a></Button>}</div></>}
    {(access || error) && <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">Проблема с воспроизведением или скачиванием?</summary><p className="my-3 text-muted-foreground">Ссылка действует ограниченное время. Получите новую ссылку, если видео не открывается.</p><Button variant="outline" onClick={() => setRefresh(v => v + 1)}>Обновить ссылку на файл</Button></details>}
    {project.status === 'reconciling' && <><p className="text-sm">Платный шаг автоматически не повторяется. Если сохранены все ответы поставщика, можно безопасно продолжить загрузку или сборку.</p><Button variant="outline" onClick={async () => { try { await api(`/projects/${project.id}/resume`, { method: 'POST', body: JSON.stringify({ business_id: businessId }) }); onRefresh(); } catch (caught) { setError(caught instanceof Error ? caught.message : 'Не удалось продолжить'); } }}>Продолжить по сохранённым результатам</Button>{isAdmin && <div className="space-y-2 border-t pt-3"><p className="text-sm">Закрытие освобождает клиентский резерв. Расход поставщика не возвращается автоматически; сначала сверьте внешнюю задачу.</p><label className="flex gap-2"><input type="checkbox" checked={noResult} onChange={e => setNoResult(e.target.checked)} />Доставляемого результата нет, внешняя задача проверена</label><Input aria-label="Причина закрытия заказа" value={reason} onChange={e => setReason(e.target.value)} placeholder="Причина решения" maxLength={400} /><Button variant="outline" disabled={!noResult || reason.length < 3} onClick={async () => { try { await api(`/projects/${project.id}/resolve-failure`, { method: 'POST', body: JSON.stringify({ business_id: businessId, confirm_no_deliverable: noResult, reason }) }); onRefresh(); } catch (caught) { setError(caught instanceof Error ? caught.message : 'Не удалось закрыть'); } }}>Закрыть заказ после сверки</Button></div>}</>}
  </section>;
}

function ExecutionLimitsEditor() {
  const [data, setData] = useState<{ version?: number; enabled?: boolean; parallel_limit?: number; monthly_provider_credits?: number } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { const controller = new AbortController(); void api('/admin/execution-limits', { signal: controller.signal }).then(setData).catch(caught => { if (!controller.signal.aborted) setError(caught.message); }); return () => controller.abort(); }, []);
  return <details className="border-t pt-4"><summary className="cursor-pointer text-sm">Общий бюджет и очередь</summary>{error && <p role="alert">{error}</p>}{data && <form key={data.version || 0} className="mt-3 space-y-3" onSubmit={async e => { e.preventDefault(); const fields = new FormData(e.currentTarget); try { const result = await api('/admin/execution-limits', { method: 'PUT', body: JSON.stringify({ version: data.version || 0, limits: { enabled: fields.has('enabled'), parallel_limit: Number(fields.get('parallel_limit')), monthly_provider_credits: Number(fields.get('monthly_provider_credits')) } }) }); setData(result); setError(''); } catch (caught) { setError(caught instanceof Error ? caught.message : 'Не удалось сохранить'); } }}><label className="flex gap-2"><input type="checkbox" name="enabled" defaultChecked={data.enabled} />Разрешить исполнение в пределах общего бюджета</label><label className="block space-y-1 text-sm"><span>Общий бюджет в кредитах Pollo на месяц</span><Input type="number" name="monthly_provider_credits" min={0} max={1000000} defaultValue={data.monthly_provider_credits || 0} /></label><label className="block space-y-1 text-sm"><span>Одновременных заказов по всем кабинетам</span><Input type="number" name="parallel_limit" min={1} max={10} defaultValue={data.parallel_limit || 1} /></label><p className="text-sm text-muted-foreground">Серверный запрет платных запросов действует независимо от этих настроек.</p><Button variant="outline">Сохранить общий бюджет</Button></form>}</details>;
}
