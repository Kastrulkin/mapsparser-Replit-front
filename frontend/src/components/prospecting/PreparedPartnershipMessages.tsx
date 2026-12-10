import { useLatestCallback } from '@/hooks/useLatestCallback';
import { PartnershipGroupLaunch } from './PartnershipGroupLaunch';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

type Touch = { id: string; sequence_index: number; channel: string; subject?: string; generated_text: string; recipient: string; contact_source?: string; sender_name?: string; sender_identity?: string; scheduled_at?: string; status: string };
type Prepared = { id: string; lead_id: string; name: string; address?: string; status: string; needs_review: boolean; hold_reason?: string; review_digest: string; touches: Touch[]; policy_json: { prepared_group?: string } };
const statusLabels: Record<string,string> = {approved:'утверждено',active:'в работе',paused:'на паузе',completed:'завершено',cancelled:'отменено'};
const channelName: Record<string,string> = { telegram: 'Telegram', email: 'Электронная почта' };

type ImportItem = { lead_id?: string; name?: string; company_name?: string; channel?: string; contact?: string };
type PreparationJob = {
  id: string;
  status: string;
  terminal?: boolean;
  company_name?: string;
  error?: string;
  result?: { id?: string; error_code?: string };
};
type ImportRow = {
  key: number;
  item: ImportItem;
  name: string;
  status: 'saving' | 'saved' | 'failed' | 'ready';
  campaignId?: string;
  error?: string;
  contactIssue?: boolean;
  job_id?: string;
};

function withJob(row: ImportRow, job: PreparationJob): ImportRow {
  const failed = job.status === 'failed' || job.status === 'cancelled';
  return {
    ...row,
    name: job.company_name || row.name,
    status: job.status === 'completed' ? 'saved' : failed || job.terminal ? 'failed' : 'saving',
    campaignId: job.status === 'completed' ? job.result?.id : undefined,
    error: failed || job.terminal && job.status !== 'completed' ? job.error || 'Черновик не сохранён.' : undefined,
    contactIssue: job.result?.error_code === 'partner_contact_needs_correction' || /Контакт изменился/.test(job.error || ''),
  };
}

function preparedStatus(item: Prepared) {
  const statuses = item.touches.map(touch => touch.status);
  if (statuses.some(status => ['sent', 'delivered', 'read', 'replied'].includes(status))) return 'Отправлено';
  if (statuses.some(status => ['scheduled', 'queued'].includes(status))) return 'Запланировано';
  if (item.status === 'draft') return item.needs_review ? 'Черновик сохранён · История переписки ожидает проверки' : 'Текст утверждён · Ожидает подтверждения отправки';
  return statusLabels[item.status] || 'Проверьте журнал писем';
}


type PreparedMessagesProps = {
  businessId: string;
  mobile?: boolean;
  searchTaskId?: string;
  showMessages?: boolean;
  onCountChange?: (count: number) => void;
};

export function PreparedPartnershipMessages(props: PreparedMessagesProps) {
  return <PreparedMessagesPanel key={JSON.stringify([props.businessId, props.searchTaskId, props.mobile])} {...props} />;
}

function PreparedMessagesPanel({ businessId, searchTaskId, showMessages = true, onCountChange, mobile = false }: PreparedMessagesProps) {
  const [items,setItems]=useState<Prepared[]>([]),[error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(false),[busy,setBusy]=useState(''),[selected,setSelected]=useState<Prepared|null>(null),[checked,setChecked]=useState(false),[group,setGroup]=useState(''),[fileItems,setFileItems]=useState<ImportItem[]>([]),[fileName,setFileName]=useState('');
  const [pendingJobs,setPendingJobs]=useState(0);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [lastImportOnly, setLastImportOnly] = useState(false);
  const [editing, setEditing] = useState<ImportRow | null>(null);
  const [wasVisible, setWasVisible] = useState(showMessages);
  const [contact, setContact] = useState('');
  const [contactError, setContactError] = useState('');
  const fileVersion = useRef(0);
  const importBatchId = useRef('');
  const inFlightEpoch=useRef<number|null>(null);
  const mounted = useRef(true);
  const epoch = useRef(0);
  const request = (path: string, options?: RequestInit) => mobile ? fetch(`/api${path}`, { ...options, headers: mobileJsonHeaders() }).then(readMobileJson<{ items?: Prepared[]; jobs?: unknown[]; job?: PreparationJob; batch?: { id: string; rows: ImportRow[] }; last_import?: { id: string; rows: ImportRow[] }; error?: string }>) : options ? newAuth.makeRequest(path, options) : newAuth.makeRequest(path);
  const invalidate = useCallback(() => { epoch.current++; }, []);
  const load=useLatestCallback(async (keepError=false) => {
    if(!mounted.current || inFlightEpoch.current===epoch.current)return;const current=businessId,version=epoch.current;inFlightEpoch.current=version;setLoading(true);
    try { const result=await request(`/partnership/prepared-messages?business_id=${encodeURIComponent(current)}${searchTaskId ? `&search_task_id=${encodeURIComponent(searchTaskId)}` : ''}`);if(!mounted.current || epoch.current!==version)return;setItems(result.items || []);onCountChange?.((result.items || []).reduce((total:number,item:Prepared)=>total+(item.hold_reason ? 0 : item.touches.length),0));setPendingJobs((result.jobs || []).length);if(!busy && result.last_import){importBatchId.current=result.last_import.id;setImportRows(result.last_import.rows || []);}if(!keepError)setError(''); }
    catch(issue) {if(epoch.current===version)setError(issue instanceof Error?issue.message:'Не удалось загрузить касания. Повторите проверку.');}
    finally {if(inFlightEpoch.current===version)inFlightEpoch.current=null;if(epoch.current===version)setLoading(false);}
  });
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
      invalidate();
    };
  }, [load, invalidate]);
  useEffect(()=>{if(!pendingJobs)return;const timer=setInterval(()=>void load(true),5000);return()=>clearInterval(timer);},[businessId,searchTaskId,pendingJobs,load]);
  if (showMessages !== wasVisible) {
    setWasVisible(showMessages);
    if (!showMessages) {
      setSelected(null);
      setChecked(false);
      setEditing(null);
    }
  }
  const groups=Array.from(new Set(items.map(item=>item.policy_json.prepared_group || 'Подготовленные письма')));
  const activeGroup=group || groups[0];
  const savedRows = importRows.filter(row => row.status === 'saved');
  const pendingRows = importRows.filter(row => row.status === 'saving');
  const actionCount = importRows.length - savedRows.length - pendingRows.length;
  const importedIds = new Set(savedRows.map(row => row.campaignId).filter(Boolean));
  const visible = lastImportOnly
    ? items.filter(item => importedIds.has(item.id))
    : searchTaskId ? items : items.filter(item => (item.policy_json.prepared_group || 'Подготовленные письма') === activeGroup);
  const listHeading = useRef<HTMLHeadingElement>(null);

  const confirm=async () => {
    if(!selected || !checked)return;const current=businessId;setBusy(selected.id);setError('');
    try {await request('/partnership/prepared-messages',{method:'POST',body:JSON.stringify({business_id:current,action:'review',campaign_id:selected.id,review_digest:selected.review_digest,save:true})});if(!mounted.current)return;setSelected(null);setChecked(false);setNotice('Тексты подтверждены. Отправка ещё не разрешена: выберите время и подтвердите её отдельно.');await load();}
    catch(issue) {if(mounted.current)setError(issue instanceof Error?issue.message:'Не удалось подтвердить тексты.');}
    finally {if(mounted.current)setBusy('');}
  };
  const saveRows = async (rows: ImportRow[]) => {
    const isCurrent = () => mounted.current;
    const setRow = (row: ImportRow) => {
      if (isCurrent()) setImportRows(previous => previous.map(item => item.key === row.key ? row : item));
    };
    setBusy('import');
    setError('');
    setNotice('');
    const pending = [];
    try {
      for (const row of rows) {
        if (!isCurrent()) return;
        const started: ImportRow = { ...row, status: 'saving', error: undefined, contactIssue: false };
        setRow(started);
        try {
          const response = await request('/partnership/prepared-messages', {
            method: 'POST',
            body: JSON.stringify({ business_id: businessId, item: row.item, save: true, import_job_id: importBatchId.current || undefined, row_index: row.key })
          });
          if (!response.job?.id) throw new Error('Сохранение ещё не подтверждено. Повторите эту строку.');
          const current = withJob(started, response.job);
          setRow(current);
          if (!response.job.terminal && current.status === 'saving') {
            pending.push({ row: current, id: response.job.id });
          }
        } catch (issue) {
          setRow({ ...started, status: 'failed', error: issue instanceof Error ? issue.message : 'Не удалось сохранить черновик.' });
        }
      }
      while (pending.length && isCurrent()) {
        await new Promise(resolve => setTimeout(resolve, 1500));
        if (!isCurrent()) return;
        const results = await Promise.all(pending.map(async job => {
          try {
            const response = await request(`/partnership/prepared-messages?business_id=${encodeURIComponent(businessId)}&job_id=${encodeURIComponent(job.id)}`);
            if (!response.job?.id) throw new Error('Результат сохранения пока недоступен.');
            const row = withJob(job.row, response.job);
            setRow(row);
            return row.status === 'saving' && !response.job.terminal ? { ...job, row } : null;
          } catch (issue) {
            setRow({ ...job.row, status: 'failed', error: issue instanceof Error ? issue.message : 'Не удалось получить результат. Повторите эту строку.' });
            return null;
          }
        }));
        pending.splice(0, pending.length, ...results.filter(job => job !== null));
      }
      if (isCurrent()) {
        invalidate();
        await load(true);
      }
    } finally {
      if (isCurrent()) setBusy('');
    }
  };

  const saveContact = async () => {
    if (!editing || !contact.trim() || !editing.item.lead_id || busy) return;
    const isCurrent = () => mounted.current;
    const value = contact.trim();
    const field = editing.item.channel === 'email' ? 'email' : 'telegram_url';
    setBusy('contact');
    setContactError('');
    try {
      await request(`/partnership/leads/${encodeURIComponent(editing.item.lead_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ business_id: businessId, [field]: value })
      });
      if (!isCurrent()) return;
      if (importBatchId.current) await request('/partnership/prepared-messages', { method: 'POST', body: JSON.stringify({ business_id: businessId, action: 'import_contact', import_job_id: importBatchId.current, row_index: editing.key, contact: value }) });
      setImportRows(previous => previous.map(row => row.key === editing.key
        ? { ...row, item: { ...row.item, contact: value }, contactIssue: false, error: undefined, status: 'ready' }
        : row));
      setEditing(null);
    } catch (issue) {
      if (isCurrent()) setContactError(issue instanceof Error ? issue.message : 'Не удалось сохранить контакт.');
    } finally {
      if (isCurrent()) setBusy('');
    }
  };
  if(!showMessages)return null;
  return <section aria-label="Готовые касания партнёрам" className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground">
    {searchTaskId && <PartnershipGroupLaunch businessId={businessId} collectionId={searchTaskId} mobile={mobile} />}
    <header>
      <h2 className="text-xl font-semibold">Подготовленные черновики</h2>
      <p className="mt-2 text-sm text-muted-foreground">Здесь можно добавить тексты и проверить получателей. История переписки проверяется при утверждении текста.</p>
    </header>
    {importRows.length > 0 && <section aria-label="Результат последнего импорта" className="space-y-3 border-y py-3">
      <h3 className="font-semibold">Последний импорт</h3>
      <p role="status" className="tabular-nums">
        {savedRows.length} сохранено · {actionCount} требуют действий · 0 отправлено
        {pendingRows.length > 0 && ` · Сохраняются: ${pendingRows.length}`}
      </p>
      {importedIds.size > 0 && <Button type="button" variant="outline" onClick={() => {
        setLastImportOnly(true);
        requestAnimationFrame(() => listHeading.current?.focus());
      }}>Показать сохранённые черновики ({savedRows.length})</Button>}
      <ul className="divide-y">
        {importRows.map(row => <li key={row.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0 space-y-1">
            <p className="break-words font-medium">{row.name}</p>
            <p className="break-words text-sm text-muted-foreground">{typeof row.item.contact === 'string' && row.item.contact.trim() ? row.item.contact : 'Получатель не указан'}</p>
            <p className="text-sm">{row.status === 'saved' ? 'Черновик сохранён' : row.status === 'saving' ? 'Сохраняется' : row.status === 'ready' ? 'Контакт обновлён. Можно повторить.' : 'Требуется действие'}</p>
            {row.error && <p className="break-words text-sm text-destructive">{row.error}</p>}
          </div>
          {row.contactIssue && typeof row.item.lead_id === 'string' && row.item.lead_id && <Button type="button" variant="outline" disabled={busy !== ''} onClick={() => {
            setEditing(row);
            setContact(typeof row.item.contact === 'string' ? row.item.contact : '');
            setContactError('');
          }}>Исправить контакт</Button>}
          {!row.contactIssue && ['ready', 'failed'].includes(row.status) && <Button type="button" variant="outline" disabled={busy !== ''} onClick={() => void saveRows([row])}>Повторить</Button>}
        </li>)}
      </ul>
    </section>}
    <details>
      <summary className="min-h-11 cursor-pointer py-3 text-sm">Добавить уже подготовленные тексты</summary>
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Загрузите файл с текстами. При сохранении LocalOS сверит получателей с карточками компаний.</p>
        <input aria-label="Файл подготовленных касаний" type="file" accept=".json,application/json" disabled={busy !== ''} onChange={async event => {
          const file = event.target.files?.[0];
          if (!file) return;
          const version = ++fileVersion.current;
          setFileItems([]);
          setError('');
          try {
            if (file.size > 2000000) throw new Error('Файл слишком большой.');
            const value: unknown = JSON.parse(await file.text());
            if (!Array.isArray(value) || value.length < 1 || value.length > 50 || value.some(item => typeof item !== 'object' || !item || Array.isArray(item))) {
              throw new Error('Нужна подборка от 1 до 50 компаний.');
            }
            if (mounted.current && fileVersion.current === version) {
              setFileItems(value);
              setFileName(file.name);
            }
          } catch (issue) {
            if (mounted.current && fileVersion.current === version) setError(issue instanceof Error ? issue.message : 'Не удалось прочитать файл.');
          }
        }} />
        {fileItems.length > 0 && <>
          <p className="text-sm">{fileName} · компаний: {fileItems.length}</p>
          <Button disabled={busy !== ''} onClick={async () => {
            const rows = fileItems.map((item, key): ImportRow => ({ key, item, name: [item.name, item.company_name].find(label => typeof label === 'string' && label.trim()) || `Компания ${key + 1}`, status: 'saving' }));
            setBusy('import-begin');setError('');
            try {
              const result = await request('/partnership/prepared-messages', { method: 'POST', body: JSON.stringify({ business_id: businessId, action: 'import_begin', items: fileItems, filename: fileName }) });
              if (!mounted.current || !result.batch?.id) return;
              importBatchId.current=result.batch.id;
              const durableRows: ImportRow[] = result.batch.rows || rows;
              setImportRows(durableRows);setFileItems([]);setLastImportOnly(false);
              const retryRows = durableRows.filter(row => row.status === 'ready' || row.status === 'failed');
              if (retryRows.length) await saveRows(retryRows); else await load();
            } catch (issue) { if (mounted.current) setError(issue instanceof Error ? issue.message : 'Не удалось сохранить пакет импорта.'); }
            finally { if (mounted.current) setBusy(''); }
          }}>Сохранить черновики</Button>
        </>}
      </div>
    </details>
    <h3 ref={listHeading} tabIndex={-1} className="font-medium">{lastImportOnly ? 'Сохранённые в последнем импорте' : 'Список черновиков'}</h3>
    {lastImportOnly && <Button type="button" variant="ghost" onClick={() => setLastImportOnly(false)}>Показать все черновики</Button>}

    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{notice && <p role="status" className="text-sm">{notice}</p>}
    {!lastImportOnly && !searchTaskId && groups.length>1 && <label className="block text-sm">Подборка<select aria-label="Подборка готовых касаний" value={activeGroup} onChange={event=>{setGroup(event.target.value);setSelected(null);setChecked(false);}} className="mt-2 min-h-11 w-full rounded-md border bg-background p-2">{groups.map(name=><option key={name}>{name}</option>)}</select></label>}
    {!lastImportOnly && activeGroup && <p className="font-medium">{searchTaskId ? 'Выбранная подборка' : activeGroup} · компаний: {visible.length}</p>}
    {pendingJobs>0 && importRows.length === 0 && <p role="status" className="text-sm">Сохраняем касания. Можно закрыть страницу: результат останется здесь. Заданий: {pendingJobs}.</p>}
    {loading && items.length===0 && <p role="status">Загружаем сохранённые сообщения…</p>}
    {visible.map(item=><article key={item.id} className="space-y-3 rounded-xl border border-border p-4"><h3 className="font-semibold">{item.name}</h3><p className="text-sm text-muted-foreground">{item.address}</p><p className="text-sm">{channelName[item.touches[0]?.channel] || 'Канал нужно проверить'} · {item.touches[0]?.recipient || 'Получатель не выбран'}</p><p className="text-sm text-muted-foreground">Отправитель: {[item.touches[0]?.sender_name,item.touches[0]?.sender_identity].filter(Boolean).join(' · ') || 'Не выбран'}</p>{item.touches[0]?.contact_source && <a className="block break-words text-sm underline" href={item.touches[0].contact_source} target="_blank" rel="noopener noreferrer">Источник сведений</a>}<p className="text-sm">{preparedStatus(item)}</p>{item.hold_reason && <p className="text-sm text-destructive">{item.hold_reason}</p>}<p className="whitespace-pre-wrap break-words text-sm leading-6">{item.touches[0]?.generated_text}</p><Button type="button" variant="outline" onClick={()=>{setSelected(item);setChecked(false);setError('');}}>Посмотреть все касания ({item.touches.length})</Button>{item.status === 'draft' && !item.needs_review && !item.hold_reason && <Button asChild><Link to={`/dashboard/partnerships?business_id=${encodeURIComponent(businessId)}&section=letters&campaign_id=${encodeURIComponent(item.id)}&lead=${encodeURIComponent(item.lead_id)}&item_id=${encodeURIComponent(item.lead_id)}`}>Перейти к отправке</Link></Button>}</article>)}
    <Dialog open={selected!==null} onOpenChange={open=>{if(!open && busy===''){setSelected(null);setChecked(false);}}}><DialogContent className="max-h-[85dvh] overflow-y-auto">{selected && <div className="space-y-4"><DialogHeader><DialogTitle>Проверьте сообщения для {selected.name}</DialogTitle><DialogDescription>При подтверждении текстов LocalOS проверит историю переписки. Дату и отправку нужно будет подтвердить отдельно.</DialogDescription></DialogHeader><p className="text-sm">Кому: {selected.touches[0]?.recipient}</p>{selected.touches.map((touch,index)=><div key={touch.id} className="space-y-2 border-t pt-3"><h4 className="font-medium">{index===0?'Первое обращение':`Повторное касание ${index}`}</h4>{touch.scheduled_at && <p className="text-xs text-muted-foreground">Предлагаемая дата: {new Date(touch.scheduled_at).toLocaleString('ru-RU')}. Можно изменить перед запуском.</p>}{touch.subject && <p className="text-sm">Тема: {touch.subject}</p>}<p className="whitespace-pre-wrap break-words text-sm leading-6">{touch.generated_text}</p></div>)}{selected.hold_reason?<p role="alert" className="text-sm text-destructive">{selected.hold_reason}</p>:selected.needs_review && selected.status==='draft' && <><label className="flex min-h-11 gap-3 text-sm"><input type="checkbox" checked={checked} onChange={event=>setChecked(event.target.checked)} />Я проверил все тексты, получателя и условия предложения.</label><Button type="button" disabled={!checked || busy!==''} onClick={()=>void confirm()}>Подтвердить только тексты</Button><p className="text-xs text-muted-foreground">Сообщения сохранятся без запуска. Время и отправку нужно подтвердить отдельно.</p></>}<Button variant="outline" disabled={busy!==''} onClick={()=>{setSelected(null);setChecked(false);}}>Закрыть просмотр</Button></div>}</DialogContent></Dialog>
    {!loading && !error && items.length === 0 && <p className="text-sm text-muted-foreground">Готовых обращений пока нет. Добавьте подготовленные тексты или начните с карточки компании.</p>}
    {editing && <Dialog open onOpenChange={open => { if (!open && busy !== 'contact') setEditing(null); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Исправить контакт · {editing.name}</DialogTitle>
          <DialogDescription>Укажите актуальный контакт компании. Он обновится и в карточке. Затем повторите сохранение этой строки.</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={event => { event.preventDefault(); void saveContact(); }}>
          <label className="block space-y-2">
            <span>{editing.item.channel === 'email' ? 'Email компании' : 'Telegram компании'}</span>
            <Input required type={editing.item.channel === 'email' ? 'email' : 'text'} value={contact} onChange={event => setContact(event.target.value)} />
          </label>
          {contactError && <p role="alert" className="text-sm text-destructive">{contactError}</p>}
          <Button type="submit" disabled={busy !== '' || !contact.trim()}>Сохранить контакт</Button>
        </form>
      </DialogContent>
    </Dialog>}
    <Button type="button" variant="ghost" disabled={loading || busy!==''} onClick={()=>void load()}>Обновить касания</Button>
  </section>;
}
