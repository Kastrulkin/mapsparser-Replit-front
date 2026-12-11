import { useCallback, useEffect, useRef, useState } from 'react';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

type Message = { id: string; direction: string; occurred_at: string; from_email?: string; body_text: string; subject?: string; classification?: string; original_url?: string; has_attachments?: boolean };
type Touch = { id: string; subject?: string; channel: string; scheduled_at?: string; status: string; campaign_status?: string; preflight_reason?: string; message_text: string };
type Conversation = { id: string; subject?: string; lead_name?: string; lead_id?: string; workstream_id?: string; status: string; state: string; lifecycle_status?: string; workstream_status?: string; next_step?: string; next_action_at?: string; last_message_at?: string; history_complete?: boolean; original_url?: string; source?: string; messages?: Message[]; tasks?: { external_url?: string; external_type?: string; completed?: boolean }[]; future_touches?: Touch[] };
type PreviewReport = { job_id?: string; status: string; complete: boolean; threads_checked: number; messages: number; matched: number; unlinked: number; conflicts: number; skipped?: number; checked_at?: string; error?: boolean };
type Source = { id: string; display_name?: string; sender_identity?: string; read_enabled?: boolean; routed?: boolean; can_configure?: boolean; can_sync?: boolean; error_code?: string; native_last_success?: string; native_error?: string; sync_result?: { checked_at?: string; complete?: boolean; status?: string; threads?: number; messages?: number }; counts?: { threads: number; unlinked: number }; preview?: PreviewReport; routes: { label_id: string; label_name: string; import_enabled?: boolean }[]; conflicts?: { id: string; provider_thread_id: string; conflict_reason: string; updated_at: string }[] };
type Props = { businessId?: string; platform?: boolean; workstreamId?: string; onCountChange?: (count: number) => void; onOpenLead?: (leadId: string, workstreamId: string) => void; compact?: boolean; stageLabel?: string };
const stateLabels: Record<string,string> = { needs_reply: 'Нужно ответить', waiting_partner: 'Ждём партнёра', paused: 'На паузе', closed: 'Закрыто', history_unknown: 'Актуальность переписки не подтверждена' };
const stageLabels: Record<string,string> = { tender: 'Тендер', negotiating: 'Согласование условий', replied: 'Переговоры', waiting_reply: 'Ждём ответа', closed_lost: 'Закрыто', suppressed: 'Не писать', disqualified: 'Не подходит' };
const classificationLabels: Record<string,string> = { not_interested: 'Отказ', unsubscribe: 'Просьба не писать', complaint: 'Жалоба', out_of_office: 'Автоответ', bounce: 'Недоставка', temporary_delivery_failure: 'Временная ошибка доставки', permanent_delivery_failure: 'Контакт недоступен', system_acknowledgement: 'Системное уведомление' };
const moment = (value?: string) => value ? new Date(value).toLocaleString('ru-RU') : 'Пока не проверяли';

export function OutreachConversations(props: Props) {
  return <ConversationsPanel key={JSON.stringify([props.businessId, props.platform, props.workstreamId])} {...props} />;
}

function ConversationsPanel({ businessId, platform = false, workstreamId, onCountChange, onOpenLead, compact = false, stageLabel }: Props) {
  const [items, setItems] = useState<Conversation[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [sources, setSources] = useState<Source[]>([]);
  const [canConfigure, setCanConfigure] = useState(false);
  const [error, setError] = useState('');
  const [oauthStatus, setOAuthStatus] = useState(() => { const params = new URLSearchParams(window.location.search); return params.has('mail_connection_error') ? 'failed' : params.get('mail_connected') === '1' ? 'connected' : ''; });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [inlineDetail, setInlineDetail] = useState<Conversation | null>(null);
  const [syncStarted, setSyncStarted] = useState(0);
  const [labels, setLabels] = useState<{ id: string; name: string }[]>([]);
  const [sourceId, setSourceId] = useState('');
  const [labelId, setLabelId] = useState('');
  const [conflictConsent, setConflictConsent] = useState<Record<string, boolean>>({});
  const [leadQuery, setLeadQuery] = useState('');
  const [candidates, setCandidates] = useState<{ id: string; name: string }[]>([]);
  const mounted = useRef(true);
  const epoch = useRef(0);
  const onCount = useRef(onCountChange);
  onCount.current = onCountChange;
  const scope = { scope_type: platform ? 'platform' : 'business', ...(platform ? {} : { business_id: businessId || '' }) };
  const query = new URLSearchParams(scope).toString();
  const ready = platform || Boolean(businessId);
  const load = useCallback(async () => {
    if (!ready) return;
    const version = ++epoch.current;
    try {
      const [conversations, configuration] = await Promise.all([
        newAuth.makeRequest(`/outreach/mail/conversations?${query}&limit=25&offset=${offset}${workstreamId ? `&workstream_id=${encodeURIComponent(workstreamId)}` : ''}`),
        newAuth.makeRequest(`/outreach/mail/sources?${query}`),
      ]);
      if (!mounted.current || version !== epoch.current) return;
      setItems(conversations.items || []); setTotal(conversations.total || 0); onCount.current?.(conversations.total || 0);
      setSources(configuration.sources || []); setCanConfigure(Boolean(configuration.can_configure)); setError('');
      if (compact && conversations.items?.[0]?.id) {
        const detail = await newAuth.makeRequest(`/outreach/mail/conversations/${encodeURIComponent(conversations.items[0].id)}?${query}`);
        if (mounted.current && version === epoch.current) setInlineDetail(detail);
      }
    } catch (issue) {
      if (mounted.current && version === epoch.current) {
        if (issue instanceof Error && 'status' in issue && (issue.status === 401 || issue.status === 403)) { setItems([]); setSources([]); setSelected(null); setInlineDetail(null); setTotal(0); }
        setError(issue instanceof Error ? issue.message : 'Не удалось обновить переписку. Сохранённые данные оставлены на экране.');
      }
    }
  }, [ready, query, offset, workstreamId, compact]);
  useEffect(() => { mounted.current = true; void load(); return () => { mounted.current = false; epoch.current++; }; }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 30000);
    return () => window.clearInterval(timer);
  }, [load]);
  useEffect(() => {
    const identifier = selected?.id;
    if (!identifier) return;
    let active = true;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void newAuth.makeRequest(`/outreach/mail/conversations/${encodeURIComponent(identifier)}?${query}`)
        .then(detail => { if (active && mounted.current) setSelected(current => current?.id === identifier ? detail : current); })
        .catch(issue => {
          if (!active || !mounted.current) return;
          if (issue instanceof Error && 'status' in issue && (issue.status === 401 || issue.status === 403)) setSelected(null);
          setError(issue instanceof Error ? issue.message : 'Не удалось обновить переписку');
        });
    }, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [selected?.id, query]);
  useEffect(() => {
    if (!syncStarted) return;
    if (sources.some(source => source.routed && source.sync_result?.complete && new Date(source.sync_result.checked_at || '').getTime() >= syncStarted)) { setSyncStarted(0); return; }
    if (Date.now() - syncStarted > 120000) { setSyncStarted(0); return; }
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [syncStarted, sources, load]);
  const previewPending = sources.some(source => source.preview?.job_id && ['queued','running'].includes(source.preview.status));
  useEffect(() => {
    if (!previewPending) return;
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 3000);
    return () => window.clearInterval(timer);
  }, [previewPending, load]);
  const perform = async (key: string, operation: () => Promise<unknown>) => {
    setBusy(key); setError(''); setNotice(''); setOAuthStatus('');
    try { await operation(); if (mounted.current) await load(); }
    catch (issue) { if (mounted.current) setError(issue instanceof Error ? issue.message : 'Не удалось выполнить действие'); }
    finally { if (mounted.current) setBusy(''); }
  };
  const startPreview = (source: Source, restart = false) => void perform('preview', async () => {
    await newAuth.makeRequest(`/outreach/mail/sources/${source.id}/preview`, { method: 'POST', body: JSON.stringify({ ...scope, restart }) });
    setNotice('Сверка Gmail запущена без импорта. Можно закрыть страницу: результат и позиция сохранятся.');
  });
  const reviewRequired = (source: Source) => source.routes.some(route => route.import_enabled === false) && !source.preview?.complete;
  const previewBody = (source: Source) => {
    const report = source.preview;
    const pending = report && ['queued','running'].includes(report.status);
    const historical = Boolean(report?.complete && source.sync_result?.checked_at && report.checked_at && new Date(source.sync_result.checked_at).getTime() > new Date(report.checked_at).getTime());
    return <section aria-label="Предварительная сверка Gmail" className="space-y-2">
      {historical && <p className="text-muted-foreground">Архив предварительной сверки до импорта. Эти числа не отражают текущие привязки; актуальный итог — в состоянии синхронизации выше.</p>}
      {report && <div role={report.error ? 'alert' : 'status'} className="space-y-1">
        <p>{report.complete ? `Сверена вся подборка · ${moment(report.checked_at)}` : report.error ? 'Сверка прервалась. Позиция сохранена: продолжите или начните заново.' : pending ? 'Сверяем историю порциями. Импорт ещё не выполняется.' : 'Сверка остановлена.'}</p>
        <p>Веток: {report.threads_checked} · Сообщений для импорта: {report.messages} · Совпадений с компаниями: {report.matched} · {historical ? 'Без привязки на момент сверки' : 'Нужно связать'}: {report.unlinked} · Конфликтов: {report.conflicts}{Boolean(report.skipped) && ` · Не импортируются: ${report.skipped}`}</p>
      </div>}
      {source.can_configure && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={Boolean(busy) || Boolean(pending)} onClick={() => startPreview(source)}>{pending ? 'Сверка выполняется…' : report?.error ? 'Продолжить сверку' : report?.complete ? 'Повторить сверку без импорта' : 'Предварительная сверка'}</Button>{report?.error && <Button variant="ghost" disabled={Boolean(busy)} onClick={() => startPreview(source, true)}>Начать сверку заново</Button>}</div>}
      {reviewRequired(source) && <p className="text-muted-foreground">Перед первым импортом завершите сверку и проверьте её результат.{!source.can_configure && ' Её запускает администратор подключённого ящика.'}</p>}
    </section>;
  };
  const open = async (id: string) => {
    const version = epoch.current;
    try {
      const detail = await newAuth.makeRequest(`/outreach/mail/conversations/${encodeURIComponent(id)}?${query}`);
      if (mounted.current && version === epoch.current) { setSelected(detail); setLeadQuery(''); setCandidates([]); }
    } catch (issue) { if (mounted.current) setError(issue instanceof Error ? issue.message : 'Переписка недоступна'); }
  };
  useEffect(() => {
    if (!selected || selected.status !== 'unlinked' || leadQuery.trim().length < 2) { setCandidates([]); return; }
    let active = true;
    const timer = window.setTimeout(() => {
      void newAuth.makeRequest(`/outreach/mail/workstreams?${query}&q=${encodeURIComponent(leadQuery)}`).then(result => { if (active) setCandidates(result.items || []); }).catch(() => { if (active) setCandidates([]); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [selected?.id, selected?.status, leadQuery, query]);
  if (!ready) return <p className="py-3 text-sm text-muted-foreground">Выберите кабинет для работы с перепиской.</p>;
  const detailBody = (item: Conversation) => {
    const lastInbound = [...(item.messages || [])].reverse().find(message => message.direction === 'inbound');
    const lastOutbound = [...(item.messages || [])].reverse().find(message => message.direction === 'outbound');
    return <div className="space-y-4">
      <p role="status" className="font-medium">{item.status === 'unlinked' ? 'Нужно связать с лидом' : stateLabels[item.state] || stateLabels.history_unknown}</p>
      <p className="text-sm">Этап: {stageLabel || stageLabels[item.lifecycle_status || ''] || stageLabels[item.workstream_status || ''] || (item.workstream_id ? 'В работе' : 'Не связан с компанией')}{item.next_step ? ` · Следующий шаг: ${item.next_step}` : ''}</p>
      {item.next_action_at && <p className="text-sm">Срок следующего действия: {moment(item.next_action_at)}</p>}
      {item.tasks?.map((task, index) => task.external_url && <a key={index} href={task.external_url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center underline">{task.completed ? 'Открыть завершённую запись YouGile' : task.external_type === 'deal' ? 'Открыть сделку в YouGile' : 'Открыть текущую задачу'}</a>)}
      <div className="grid gap-3 sm:grid-cols-2">{[{ label: 'Последнее входящее', message: lastInbound }, { label: 'Последнее исходящее', message: lastOutbound }].map(row => <section key={row.label} className="min-w-0 border-l-2 pl-3"><h4 className="text-sm font-medium">{row.label}</h4><p className="text-xs text-muted-foreground">{row.message ? moment(row.message.occurred_at) : 'Нет сохранённого сообщения'}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{row.message?.body_text || ''}</p></section>)}</div>
      {!item.history_complete && <p className="text-sm text-muted-foreground">История может быть неполной. Подключите Gmail и проверьте переписку перед новым касанием.</p>}
      {item.status === 'unlinked' && <section className="space-y-2 border-t pt-3"><h4 className="font-medium">Связать с существующей компанией</h4><Input aria-label="Найти компанию для переписки" value={leadQuery} onChange={event => setLeadQuery(event.target.value)} placeholder="Введите название компании" />{candidates.map(candidate => <Button key={candidate.id} variant="outline" disabled={Boolean(busy)} onClick={() => void perform('bind', async () => { await newAuth.makeRequest(`/outreach/mail/conversations/${encodeURIComponent(item.id)}/bind`, { method: 'POST', body: JSON.stringify({ ...scope, workstream_id: candidate.id }) }); await open(item.id); })}>{candidate.name}</Button>)}</section>}
      <section className="space-y-2 border-t pt-3"><h4 className="font-medium">Будущие касания ({item.future_touches?.length || 0})</h4>{item.future_touches?.length ? item.future_touches.map(touch => <article key={touch.id} className="space-y-1 border-b py-2 text-sm"><p>{touch.channel} · {moment(touch.scheduled_at)} · {touch.campaign_status === 'paused' || touch.status === 'paused' ? 'На паузе' : touch.status === 'awaiting_manual_send' ? 'Отправка вручную' : 'В плане'}</p><p className="font-medium">{touch.subject}</p><p className="whitespace-pre-wrap break-words">{touch.message_text}</p>{touch.preflight_reason && <p className="text-muted-foreground">Отправка требует проверки. Причина: {touch.preflight_reason}</p>}</article>) : <p className="text-sm text-muted-foreground">Запланированных касаний нет.</p>}</section>
      <details className="border-t pt-3"><summary className="min-h-10 cursor-pointer font-medium">Вся сохранённая история ({item.messages?.length || 0})</summary><ol className="divide-y">{item.messages?.map(message => <li key={message.id} className="space-y-2 py-3"><p className="text-xs text-muted-foreground">{message.direction === 'outbound' ? 'Исходящее' : 'Входящее'} · {moment(message.occurred_at)} · {message.from_email}{message.classification && !['human_unknown','interested','question'].includes(message.classification) ? ` · ${classificationLabels[message.classification] || 'Техническое сообщение'}` : ''}</p><p className="whitespace-pre-wrap break-words text-sm">{message.body_text}</p>{message.has_attachments && <p className="text-xs text-muted-foreground">В письме есть вложения — откройте оригинал.</p>}{message.original_url && <a href={message.original_url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center text-sm underline">Открыть оригинал сообщения</a>}</li>)}</ol></details>
      {item.original_url && <a href={item.original_url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center text-sm underline">Открыть оригинал в Gmail</a>}
    </div>;
  };
  return <section aria-label={compact ? 'Переписка и следующий шаг' : 'Диалоги с компаниями'} className="space-y-4 rounded-xl border bg-card p-4 text-card-foreground">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">{compact ? 'Переписка и следующий шаг' : `Диалоги${platform ? ' LocalOS' : ''} (${total})`}</h3><p className="text-sm text-muted-foreground">История, текущая задача и будущие касания компании.</p></div><Button variant="outline" onClick={() => void load()}>Обновить список</Button></header>
    {!compact && oauthStatus === 'failed' && <p role="alert" className="text-sm text-destructive">Подключение Gmail не завершено. Повторите подключение и выберите тот же адрес, который указан в настройках отправителя.</p>}
    {!compact && oauthStatus === 'connected' && <p role="status" className="text-sm">{sources.some(source => source.read_enabled) ? 'Чтение Gmail подключено. В настройках ярлыков ниже выберите ярлык текущего кабинета, затем запустите предварительную сверку. Импорт ещё не выполнялся.' : 'Возврат из Google получен. Подключение ещё не подтверждено: проверьте состояние ящика в настройках Gmail ниже.'}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{notice && <p role="status" className="text-sm">{notice}</p>}
    {sources.filter(source => source.native_error && !(source.read_enabled && source.routed)).map(source => <p key={`native-${source.id}`} role="alert" className="text-sm text-destructive">{source.display_name || source.sender_identity}: почтовая проверка не завершена. Последний успех: {moment(source.native_last_success)}. {source.native_error === 'email_imap_dsn_scope_unverified' ? 'Не удалось определить адресата технического письма о доставке.' : 'Требуется проверка подключения или истории почты.'} Автоматическое касание ожидает полной проверки.</p>)}
    {!compact && sources.filter(source => source.routed).map(source => <section key={source.id} className="space-y-2 border-b pb-3 text-sm"><p>{source.display_name || source.sender_identity} · Последний полный успех: {moment(source.sync_result?.checked_at)}</p><p className="text-muted-foreground">Диалогов: {source.counts?.threads || 0} · Нужно связать: {source.counts?.unlinked || 0}{source.sync_result && ` · Добавлено веток: ${source.sync_result.threads || 0}, сообщений: ${source.sync_result.messages || 0}`}</p>{source.error_code && <p role="alert" className="text-destructive">Проверка Gmail требует внимания. Последний успех сохранён.</p>}{source.sync_result?.status === 'partial' && <p role="status">История загружается порциями. Полная проверка ещё не завершена.</p>}{previewBody(source)}<Button variant="outline" disabled={Boolean(busy) || !source.can_sync || !source.read_enabled || reviewRequired(source)} onClick={() => void perform('sync', async () => { await newAuth.makeRequest(`/outreach/mail/sources/${source.id}/sync`, { method: 'POST', body: JSON.stringify(scope) }); setSyncStarted(Date.now()); setNotice('Проверка Gmail поставлена в очередь. Обновите список после выполнения.'); })}>Синхронизировать с Gmail</Button></section>)}
    {!items.length && <p className="text-sm text-muted-foreground">{compact ? 'Связанной переписки пока нет. Подключите источник в «Ответах» или откройте существующие письма компании.' : 'Здесь появятся переписки, включая письма, начатые вручную в Gmail. Подключите ящик и назначьте клиентский ярлык.'}</p>}
    {compact && inlineDetail && detailBody(inlineDetail)}
    <ul className="divide-y">{(compact && inlineDetail ? items.slice(1) : items).map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><button type="button" className="min-h-11 min-w-0 flex-1 text-left" onClick={() => void open(item.id)}><strong className="block break-words text-sm">{item.lead_name || item.subject || 'Переписка без компании'}</strong><span className="block text-sm text-muted-foreground">{item.status === 'unlinked' ? 'Нужно связать с лидом' : stateLabels[item.state]} · {moment(item.last_message_at)}</span></button>{item.lead_id && onOpenLead && <Button variant="outline" onClick={() => onOpenLead(item.lead_id || '', item.workstream_id || '')}>Открыть компанию</Button>}</li>)}</ul>
    {!compact && total > 25 && <nav aria-label="Страницы диалогов" className="flex gap-2"><Button variant="outline" disabled={offset === 0} onClick={() => setOffset(value => Math.max(0, value - 25))}>Назад</Button><span className="py-2 text-sm tabular-nums">{offset + 1}–{Math.min(offset + 25, total)} из {total}</span><Button variant="outline" disabled={offset + 25 >= total} onClick={() => setOffset(value => value + 25)}>Далее</Button></nav>}
    {!compact && (canConfigure || sources.some(source => source.can_configure)) && <details className="border-t pt-3"><summary className="min-h-10 cursor-pointer font-medium">Подключить Gmail и настроить ярлыки</summary><p className="mb-3 text-sm text-muted-foreground">Ярлык направляет переписку в выбранный кабинет. Для другого клиента сначала переключите кабинет. Подключение разрешает только чтение и ничего не отправляет.</p>{sources.filter(source => source.can_configure).map(source => <article key={source.id} className="space-y-2 border-b py-3"><h4 className="font-medium">{source.display_name || source.sender_identity}</h4>{source.sender_identity && source.display_name !== source.sender_identity && <p className="break-all text-sm text-muted-foreground">{source.sender_identity}</p>}{!source.read_enabled ? <Button disabled={Boolean(busy)} onClick={() => void perform('connect', async () => { const result = await newAuth.makeRequest(`/outreach/mail/sources/${source.id}/connect`, { method: 'POST', body: JSON.stringify(scope) }); window.location.assign(result.url); })}>Подключить чтение Gmail</Button> : <>{source.error_code === 'gmail_authorization_required' && <Button disabled={Boolean(busy)} onClick={() => void perform('connect', async () => { const result = await newAuth.makeRequest(`/outreach/mail/sources/${source.id}/connect`, { method: 'POST', body: JSON.stringify(scope) }); window.location.assign(result.url); })}>Подключить Gmail заново</Button>}<p className="text-sm text-muted-foreground">{source.routes.map(route => route.label_name).join(', ') || 'Ярлык для этого кабинета пока не назначен'}</p><Button variant="outline" disabled={Boolean(busy)} onClick={() => void perform('labels', async () => { const result = await newAuth.makeRequest(`/outreach/mail/sources/${source.id}/labels?${query}`); setSourceId(source.id); setLabels(result.labels || []); setLabelId(''); })}>Выбрать ярлык</Button>{sourceId === source.id && <div className="flex flex-wrap gap-2"><select aria-label="Ярлык Gmail для кабинета" className="min-h-11 max-w-full rounded-md border bg-background px-3 text-sm" value={labelId} onChange={event => setLabelId(event.target.value)}><option value="">Выберите ярлык</option>{labels.map(label => <option key={label.id} value={label.id}>{label.name}</option>)}</select><Button disabled={!labelId || Boolean(busy)} onClick={() => void perform('route', async () => { await newAuth.makeRequest(`/outreach/mail/sources/${source.id}/routes`, { method: 'POST', body: JSON.stringify({ ...scope, label_id: labelId }) }); setNotice('Ярлык привязан к текущему кабинету. Выполните предварительную сверку.'); })}>Привязать к этому кабинету</Button></div>}{source.conflicts?.map(conflict => <section key={conflict.id} className="space-y-2 border-t py-3 text-sm"><p role="alert" className="text-destructive">Конфликт принадлежности переписки. Новые сообщения скрыты до решения администратора.</p><a href={`https://mail.google.com/mail/u/?authuser=${encodeURIComponent(source.sender_identity || '')}#all/${conflict.provider_thread_id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center underline">Проверить ярлыки в оригинале</a><p className="text-muted-foreground">Исправьте ярлыки и повторите синхронизацию. Либо подтвердите текущий кабинет после проверки всей ветки. История из другого кабинета автоматически не переносится.</p><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={Boolean(conflictConsent[conflict.id])} onChange={event => setConflictConsent(value => ({ ...value, [conflict.id]: event.target.checked }))} />Я проверил всю ветку: она относится к текущему кабинету</label><Button variant="outline" disabled={!conflictConsent[conflict.id] || Boolean(busy)} onClick={() => void perform('resolve', async () => { await newAuth.makeRequest(`/outreach/mail/conflicts/${conflict.id}/resolve`, { method: 'POST', body: JSON.stringify({ ...scope, confirm: true, expected_updated_at: conflict.updated_at }) }); setNotice('Принадлежность подтверждена. Повторите синхронизацию для обновления истории.'); })}>Подтвердить текущий кабинет</Button></section>)}</>}</article>)}</details>}
    <Dialog open={selected !== null} onOpenChange={openValue => { if (!openValue) setSelected(null); }}><DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{selected?.lead_name || selected?.subject || 'Переписка'}</DialogTitle><DialogDescription>История, задача и план касаний. Просмотр и синхронизация ничего не отправляют.</DialogDescription></DialogHeader>{selected && detailBody(selected)}</DialogContent></Dialog>
  </section>;
}
