import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { videoRequest } from './videoRequest';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { voiceHeaders } from '@/components/operator/OperatorVoice.logic';

export type VideoOrder = {
  id: string; status: string; billing_status: string; review_status: string; scenario: string;
  credits: number; duration_sec: number; illustrations: string; test_mode: boolean;
  file_available: boolean; file_version?: string; task?: string; payload_hash?: string;
  error_code?: string; created_at: string; source_changed?: boolean;
  source?: { scenario: string; topic: string; item_id?: string; service_id?: string };
  scenes?: { text: string; photo_asset_id: string }[]; actual_duration_sec?: number;
  voice?: string;
};
type Listing = {
  enabled: boolean; paid_requests_enabled: boolean; orders: VideoOrder[]; available_credits: number;
  posts: { id: string; text: string; version: string }[]; services: { id: string; name: string; description?: string }[];
  photos?: { id: string; name: string }[];
  selected: { item_id: string; video_id: string }[]; can_configure?: boolean; can_generate?: boolean;
};

const statuses: Record<string, string> = {
  draft: 'Расчёт готов', queued: 'В очереди', submitting: 'Передаём задание', processing: 'Создаём видео',
  saving: 'Сохраняем файл', ready: 'Видео готово', retry_wait: 'Повторяем шаг', reconciling: 'Проверяем результат — требуется внимание', failed: 'Не удалось создать видео',
};
const reviews: Record<string, string> = { not_ready: 'Ещё не готово к проверке', needs_review: 'Нужен просмотр', approved: 'Просмотрено и одобрено', rejected: 'Отклонено' };
const billing: Record<string, string> = { none: 'Без списания', reserved: 'Кредиты зарезервированы', charged: 'Кредиты списаны', released: 'Резерв освобождён' };
function creditsText(value: number) {
  const lastTwo = value % 100;
  const last = value % 10;
  const word = lastTwo >= 11 && lastTwo <= 14 ? 'кредитов' : last === 1 ? 'кредит' : last >= 2 && last <= 4 ? 'кредита' : 'кредитов';
  return `${value} ${word}`;
}

function ScenePhoto({ id }: { id: string }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = '';
    setUrl(''); setFailed(false);
    void fetch(`/api/media-intelligence/photos/${encodeURIComponent(id)}/file?variant=preview`, { headers: voiceHeaders(), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Фото недоступно');
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob); setUrl(objectUrl);
      }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id]);
  return url && !failed ? <img src={url} alt="Выбранное фото сцены" className="h-40 w-full rounded-lg bg-muted object-contain" onError={() => setFailed(true)} />
    : <p className="text-sm text-muted-foreground">{failed ? 'Превью недоступно. Проверьте оригинал в медиатеке.' : 'Загружаем фото…'}</p>;
}

function VideoPlayer({ order, businessId }: { order: VideoOrder; businessId: string }) {
  const [access, setAccess] = useState<{ url: string; thumbnail_url: string; subtitles_url?: string } | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setAccess(null); setError('');
    void videoRequest(`/${order.id}/file-access?business_id=${encodeURIComponent(businessId)}`, undefined, controller.signal)
      .then(setAccess).catch(caught => { if (!controller.signal.aborted) setError(caught.message); });
    return () => controller.abort();
  }, [order.id, order.file_version, businessId, reload]);
  return <div className="space-y-3">
    {access && <>
      <video controls playsInline preload="metadata" src={access.url} poster={access.thumbnail_url}
        className="max-h-96 w-full rounded-lg bg-muted" onError={() => setError('Не удалось открыть файл. Обновите ссылку и повторите.')} />
      <a href={access.url + '&download=1'} className="text-sm underline">Скачать MP4</a>
      {access.subtitles_url && <a href={access.subtitles_url} className="ml-4 text-sm underline">Скачать субтитры SRT</a>}
    </>}
    {error && <p role="alert">{error}</p>}
    <Button variant="outline" onClick={() => setReload(v => v + 1)}>Обновить ссылку на файл</Button>
  </div>;
}

export function VideoWorkspace({ businessId, initialItemId = '', onChanged }: { businessId: string; initialItemId?: string; onChanged?: () => void }) {
  const [data, setData] = useState<Listing | null>(null);
  const [scenario, setScenario] = useState(initialItemId ? 'post' : 'custom');
  const [itemId, setItemId] = useState(initialItemId);
  const [serviceId, setServiceId] = useState('');
  const [topic, setTopic] = useState('');
  const [duration, setDuration] = useState('30');
  const [scenes, setScenes] = useState([{ text: '', photo_asset_id: '' }]);
  const [voice, setVoice] = useState('marina');
  const [testMode, setTestMode] = useState(false);
  const [quote, setQuote] = useState<VideoOrder | null>(null);
  const [selected, setSelected] = useState<VideoOrder | null>(null);
  const [attachItem, setAttachItem] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const lifetime = useRef(new AbortController());
  const formVersion = useRef(0);
  const openVersion = useRef(0);
  useEffect(() => {
    const controller = new AbortController(); lifetime.current = controller;
    return () => controller.abort();
  }, [businessId]);
  useEffect(() => {
    setQuote(null);
    formVersion.current += 1;
  }, [scenario, itemId, serviceId, topic, duration, scenes, voice, testMode]);
  useEffect(() => {
    const controller = new AbortController();
    void videoRequest(`?business_id=${encodeURIComponent(businessId)}`, undefined, controller.signal)
      .then(body => { setData(body); setError(''); })
      .catch(caught => { if (!controller.signal.aborted) { setError(caught.message); if (caught.name === 'AccessError') { setData(null); setSelected(null); setQuote(null); } } });
    return () => controller.abort();
  }, [businessId, refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => setRefresh(v => v + 1), 20000);
    return () => window.clearInterval(timer);
  }, []);
  const act = async (path: string, body: unknown, apply?: (value: VideoOrder) => void) => {
    const signal = lifetime.current.signal;
    const version = formVersion.current;
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await videoRequest(path, body, signal);
      if (!signal.aborted) {
        if (path !== '/quotes' || version === formVersion.current) apply?.(result);
        setRefresh(v => v + 1);
      }
    } catch (caught) {
      if (!signal.aborted) { setError(caught instanceof Error ? caught.message : 'Не удалось выполнить действие'); if (caught instanceof Error && caught.name === 'AccessError') { setData(null); setSelected(null); setQuote(null); } }
    } finally { if (!signal.aborted) setBusy(false); }
  };
  const open = async (order: VideoOrder) => {
    setReviewed(false); setAttachItem('');
    const version = ++openVersion.current;
    const signal = lifetime.current.signal;
    try {
      const result: VideoOrder = await videoRequest(`/${order.id}?business_id=${encodeURIComponent(businessId)}`, undefined, signal);
      if (!signal.aborted && version === openVersion.current) {
        if (result.status === 'draft') { setQuote(result); setSelected(null); }
        else setSelected(result);
      }
    } catch (caught) {
      if (!signal.aborted) {
        setError(caught instanceof Error ? caught.message : 'Не удалось открыть видео');
        if (caught instanceof Error && caught.name === 'AccessError') { setData(null); setSelected(null); setQuote(null); }
      }
    }
  };
  return <section className="space-y-5" aria-label="Видео бизнеса">
    <div className="space-y-2"><h2 className="text-xl font-semibold">Создать короткое видео</h2>
      <p className="text-muted-foreground">Напишите точный текст для каждой сцены и выберите фото бизнеса. Яндекс SpeechKit озвучит сценарий, LocalOS соберёт кадры и синхронные субтитры.</p>
      <p className="text-sm text-muted-foreground">V1 — ролик из фотографий. Длительность определяется речью и временем чтения субтитров. Проверьте результат и разместите вручную.</p>
    </div>
    {error && <div role="alert" className="space-y-2 text-destructive"><p>{error}</p><Button variant="outline" onClick={() => setRefresh(v => v + 1)}>Повторить загрузку</Button></div>}
    {message && <p role="status">{message}</p>}
    {!data && !error && <p role="status">Загружаем видео…</p>}
    {data && !data.enabled && <p role="status">Видеогенерация пока не включена для этого бизнеса.</p>}
    {data?.enabled && data.can_generate === false && <p role="status">Для создания видео нужны действующая подписка бизнеса и право изменения контента. Ранее созданные видео доступны для просмотра.</p>}
    {data && !data.paid_requests_enabled && <p role="status">Платные запросы выключены. Запуск генерации недоступен.</p>}
    {data?.can_configure && <Link to="/dashboard/settings/video" className="text-sm underline">Настройки видеогенерации для администратора</Link>}
    {data?.enabled && data.can_generate !== false && <form className="space-y-4 rounded-lg border bg-card p-4" onSubmit={event => {
      event.preventDefault();
      void act('/quotes', { business_id: businessId, scenario, topic, item_id: itemId, service_id: serviceId,
        duration_sec: Number(duration), scenes, voice, test_mode: testMode }, setQuote);
    }}>
      <label className="block space-y-2"><span>Что создать</span><select className="h-10 w-full rounded-md border bg-background px-3" value={scenario} onChange={e => setScenario(e.target.value)}>
        <option value="custom">Свой сценарий</option><option value="advice">Полезный совет</option><option value="post">Из публикации</option><option value="service">Об услуге</option>
      </select></label>
      {scenario === 'post' && <label className="block space-y-2"><span>Сохранённая публикация</span><select required className="h-10 w-full rounded-md border bg-background px-3" value={itemId} onChange={e => setItemId(e.target.value)}>
        <option value="">Выберите публикацию</option>{data.posts.map(p => <option key={p.id} value={p.id}>{p.text.slice(0, 100)}</option>)}
      </select></label>}
      {scenario === 'post' && <Button type="button" variant="outline" disabled={!itemId} onClick={() => {
        const text = data.posts.find(p => p.id === itemId)?.text;
        if (text) setScenes([{text,photo_asset_id:''}]);
      }}>Взять текст сохранённой публикации</Button>}
      {scenario === 'service' && <label className="block space-y-2"><span>Услуга бизнеса</span><select required className="h-10 w-full rounded-md border bg-background px-3" value={serviceId} onChange={e => setServiceId(e.target.value)}>
        <option value="">Выберите услугу</option>{data.services.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>}
      {scenario === 'service' && <Button type="button" variant="outline" disabled={!serviceId} onClick={() => {
        const service = data.services.find(p => p.id === serviceId);
        if (service) setScenes([{text:[service.name,service.description].filter(Boolean).join('. '),photo_asset_id:''}]);
      }}>Взять описание услуги</Button>}
      <label className="block space-y-2"><span>Тема или задание</span><Textarea value={topic} onChange={e => setTopic(e.target.value)} maxLength={1500} minLength={scenario === 'advice' ? 5 : undefined} required={scenario === 'advice'} placeholder="Например: как ухаживать за стрижкой между посещениями" /></label>
      <div className="space-y-4" aria-label="Сценарий и фотографии">
        <h3 className="font-semibold">Точный сценарий · до 800 символов</h3>
        {!(data.photos?.length) && <p className="text-sm">Сначала <Link className="underline" to="/dashboard/content?section=media">загрузите фотографии в медиатеку</Link>. Нужен сохранённый оригинал каждого фото.</p>}
        {scenes.map((scene,index) => <fieldset key={index} className="space-y-3 rounded-lg border p-3">
          <legend>Сцена {index+1}</legend>
          <label className="block space-y-2"><span>Текст озвучки сцены {index+1}</span><Textarea required value={scene.text} maxLength={800}
            onChange={e => setScenes(previous => previous.map((s,i) => i===index ? {...s,text:e.target.value} : s))} /></label>
          <label className="block space-y-2"><span>Фото сцены {index+1}</span><select required className="h-10 w-full rounded-md border bg-background px-3" value={scene.photo_asset_id}
            onChange={e => setScenes(previous => previous.map((s,i) => i===index ? {...s,photo_asset_id:e.target.value} : s))}>
            <option value="">Выберите фото из медиатеки</option>{data.photos?.map(photo => <option key={photo.id} value={photo.id}>{photo.name}</option>)}
          </select></label>
          {scene.photo_asset_id && <ScenePhoto key={scene.photo_asset_id} id={scene.photo_asset_id} />}
          {scenes.length>1 && <Button type="button" variant="outline" onClick={() => setScenes(previous => previous.filter((_,i) => i!==index))}>Убрать сцену {index+1}</Button>}
        </fieldset>)}
        <p className="text-sm text-muted-foreground">{scenes.reduce((total,scene) => total+scene.text.length,0)} / 800 символов. Текст не сокращается и не переписывается автоматически.</p>
        <Button type="button" variant="outline" disabled={scenes.length>=8} onClick={() => setScenes(previous => [...previous,{text:'',photo_asset_id:''}])}>Добавить сцену</Button>
      </div>
      <label className="block space-y-2"><span>Ориентир длительности · вертикальное 9:16</span><select className="h-10 w-full rounded-md border bg-background px-3" value={duration} onChange={e => setDuration(e.target.value)}>
        <option value="15">15 секунд</option><option value="30">30 секунд</option><option value="60">60 секунд</option>
      </select></label>
      <details><summary className="cursor-pointer">Оформление и дополнительные параметры</summary><div className="mt-3 space-y-3">
        <label className="block space-y-2"><span>Голос Яндекс SpeechKit</span><select className="h-10 w-full rounded-md border bg-background px-3" value={voice} onChange={e => setVoice(e.target.value)}>
          <option value="marina">Марина</option><option value="filipp">Филипп</option>
        </select></label>
        <p className="text-sm text-muted-foreground">Субтитры включены. Кадры: выбранные фото бизнеса. Vaideo не используется: его API не даёт нужного контроля сцен.</p>
        {data.can_configure && <label className="flex gap-2"><input type="checkbox" checked={testMode} onChange={e => setTestMode(e.target.checked)} />Тест без клиентского списания — расходует бюджет поставщика</label>}
      </div></details>
      <Button type="submit" disabled={busy || !(data.photos?.length) || scenes.reduce((total,scene)=>total+scene.text.length,0)>800}>Проверить задание и стоимость</Button>
    </form>}
    {quote && <section className="space-y-3 rounded-lg border bg-card p-4" aria-label="Проверка видеозадания">
      <h3 className="font-semibold">Проверьте задание перед запуском</h3><p className="whitespace-pre-wrap break-words text-sm">{quote.task}</p>
      <p>{quote.duration_sec} сек. · 9:16 · {creditsText(quote.credits)} · доступно {data?.available_credits}</p>
      <p className="text-sm text-muted-foreground">Текст будет произнесён полностью. Итоговая длительность может отличаться от ориентира; голос не ускоряется и не обрезается.</p>
      <p className="text-sm text-muted-foreground">Расчёт действует 15 минут. Списание — после сохранения исправного MP4. Если готовый ролик не понравится, новый вариант оплачивается отдельно. Публикация выполняется вручную.</p>
      <Button disabled={busy || !data?.paid_requests_enabled} onClick={() => void act(`/${quote.id}/confirm`, { business_id: businessId, payload_hash: quote.payload_hash, credits: quote.credits }, result => { setSelected(result); setQuote(null); })}>Создать за {creditsText(quote.credits)}</Button>
      <Button variant="outline" onClick={() => setQuote(null)}>Вернуться к заданию</Button>
    </section>}
    {selected && <section className="space-y-4 rounded-lg border bg-card p-4" aria-label="Результат видеогенерации">
      <h3 className="font-semibold">{statuses[selected.status] || selected.status}</h3>
      <p>{reviews[selected.review_status]} · {billing[selected.billing_status]} · {selected.credits} кредитов</p>
      {selected.actual_duration_sec && <p>Фактическая длительность: {selected.actual_duration_sec.toFixed(1)} сек.</p>}
      {selected.source_changed && <p role="alert">Исходный материал изменился. Сверьте факты с текущими данными перед использованием.</p>}
      {selected.file_available && <>
        <VideoPlayer order={selected} businessId={businessId} />
        <label className="flex items-start gap-2"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />Я просмотрел ролик и проверил факты, цены, адреса, озвучку, субтитры и иллюстрации.</label>
        <div className="flex flex-wrap gap-2"><Button disabled={busy || !reviewed} onClick={() => void act(`/${selected.id}/review`, { business_id: businessId, file_version: selected.file_version, decision: 'approved' }, setSelected)}>Одобрить видео</Button>
          <Button variant="outline" disabled={busy} onClick={() => void act(`/${selected.id}/review`, { business_id: businessId, file_version: selected.file_version, decision: 'rejected' }, setSelected)}>Отклонить</Button></div>
        {selected.review_status === 'approved' && <div className="space-y-3">
          <label className="block space-y-2"><span>Прикрепить к публикации</span><select className="h-10 w-full rounded-md border bg-background px-3" value={attachItem} onChange={e => setAttachItem(e.target.value)}>
            <option value="">Выберите материал</option>{data?.posts.map(p => <option key={p.id} value={p.id}>{p.text.slice(0, 100)}</option>)}
          </select></label>
          <Button variant="outline" disabled={busy || !attachItem} onClick={() => void act(`/${selected.id}/attach`, { business_id: businessId, item_id: attachItem, item_version: data?.posts.find(p => p.id === attachItem)?.version }, () => { setMessage('Видео прикреплено. Проверьте и согласуйте публикацию заново. Разместите её вручную.'); onChanged?.(); })}>Прикрепить и отправить на проверку</Button>
        </div>}
      </>}
      <Button variant="outline" onClick={() => void open(selected)}>Обновить состояние</Button>
      {selected.source && <Button variant="outline" disabled={busy} onClick={() => {
        const source = selected.source;
        if (!source) return;
        setScenario(source.scenario); setTopic(source.topic); setItemId(source.item_id || ''); setServiceId(source.service_id || '');
        setScenes(selected.scenes || [{text:'',photo_asset_id:''}]); setVoice(selected.voice || 'marina'); setDuration(String(selected.duration_sec)); setSelected(null); setQuote(null);
        setMessage('Задание для нового варианта заполнено. Проверьте его и получите новый расчёт.');
      }}>Подготовить новый вариант</Button>}
    </section>}
    {data && <section className="space-y-3"><h3 className="font-semibold">История видео</h3>
      {!data.orders.length && <p className="text-muted-foreground">Видео пока нет. Начните с полезного совета или сохранённого поста. Результат — короткий вертикальный ролик с иллюстрациями.</p>}
      {data.orders.map(order => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
        <div className="min-w-0 space-y-1"><p className="font-medium">{statuses[order.status] || order.status} · {order.duration_sec} сек.</p>
          <p className="text-sm text-muted-foreground">{new Date(order.created_at).toLocaleString('ru-RU')} · {order.credits} кредитов · {billing[order.billing_status]}{order.test_mode ? ' · Тест' : ''}</p>
          <p className="text-sm">{reviews[order.review_status]} · {order.illustrations === 'gallery' ? 'Фото бизнеса · SpeechKit' : 'Предыдущая версия'}</p>
          {data.selected.some(v => v.video_id === order.id) && <p className="text-sm">Прикреплено к публикации · ручное размещение</p>}</div>
        <Button variant="outline" onClick={() => void open(order)}>Открыть</Button>
      </div>)}
    </section>}
  </section>;
}
