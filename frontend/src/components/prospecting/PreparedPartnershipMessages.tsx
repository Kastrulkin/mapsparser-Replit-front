import { useLatestCallback } from '@/hooks/useLatestCallback';
import { PartnershipGroupLaunch } from './PartnershipGroupLaunch';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Mail, RefreshCw, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

type Touch = { id: string; sequence_index: number; channel: string; subject?: string; generated_text: string; recipient: string; contact_source?: string; sender_name?: string; sender_identity?: string; scheduled_at?: string; status: string };
type Prepared = { id: string; lead_id: string; name: string; address?: string; status: string; needs_review: boolean; hold_reason?: string; review_digest: string; touches: Touch[]; policy_json: { prepared_group?: string } };
const statusLabels: Record<string,string> = {approved:'утверждено',active:'в работе',paused:'на паузе',completed:'завершено',cancelled:'отменено'};
const mobileAction = 'h-auto min-h-11 whitespace-normal rounded-xl px-2 py-1 text-left text-amber-200 hover:bg-amber-300/[0.07] hover:text-amber-100 focus-visible:ring-amber-300 focus-visible:ring-offset-zinc-950';
const mobileInput = 'miniapp-bronze-field mt-2 min-h-11 w-full rounded-xl border p-2 text-zinc-100 focus-visible:outline focus-visible:outline-amber-300';
const channelName: Record<string,string> = { telegram: 'Telegram', email: 'Электронная почта' };

export function PreparedPartnershipMessages({ businessId,searchTaskId,showMessages=true,onCountChange,mobile=false }: { businessId: string; mobile?: boolean; searchTaskId?: string; showMessages?: boolean; onCountChange?: (count: number)=>void }) {
  const [items,setItems]=useState<Prepared[]>([]),[error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(false),[busy,setBusy]=useState(''),[selected,setSelected]=useState<Prepared|null>(null),[checked,setChecked]=useState(false),[group,setGroup]=useState(''),[fileItems,setFileItems]=useState<unknown[]>([]),[fileName,setFileName]=useState('');
  const [pendingJobs,setPendingJobs]=useState(0);
  const compact = mobile && !searchTaskId;
  const inFlightEpoch=useRef<number|null>(null);
  const mounted=useRef(true),scope=useRef(businessId),epoch=useRef(0);if(scope.current!==businessId){scope.current=businessId;epoch.current++;}
  const request = (path: string, options?: RequestInit) => mobile ? fetch(`/api${path}`, { ...options, headers: mobileJsonHeaders() }).then(readMobileJson<{ items?: Prepared[]; jobs?: unknown[]; job?: { id?: string }; error?: string }>) : options ? newAuth.makeRequest(path, options) : newAuth.makeRequest(path);
  const invalidate = useCallback(() => { epoch.current++; }, []);
  const load=useLatestCallback(async (keepError=false) => {
    if(!mounted.current || inFlightEpoch.current===epoch.current)return;const current=businessId,version=epoch.current;inFlightEpoch.current=version;setLoading(true);
    try { const result=await request(`/partnership/prepared-messages?business_id=${encodeURIComponent(current)}${searchTaskId ? `&search_task_id=${encodeURIComponent(searchTaskId)}` : ''}`);if(!mounted.current || scope.current!==current || epoch.current!==version)return;setItems(result.items || []);onCountChange?.((result.items || []).reduce((total:number,item:Prepared)=>total+(item.hold_reason ? 0 : item.touches.length),0));setPendingJobs((result.jobs || []).length);if(!keepError)setError(''); }
    catch(issue) {if(scope.current===current && epoch.current===version)setError(issue instanceof Error?issue.message:(mobile ? 'Не удалось загрузить письма.' : 'Не удалось загрузить касания. Повторите проверку.'));}
    finally {if(inFlightEpoch.current===version)inFlightEpoch.current=null;if(scope.current===current && epoch.current===version)setLoading(false);}
  });
  useEffect(()=>{mounted.current=true;setItems([]);setPendingJobs(0);setSelected(null);setChecked(false);setError('');setNotice('');setGroup('');setFileItems([]);setFileName('');void load();return()=>{mounted.current=false;invalidate();};},[businessId,searchTaskId,mobile,load,invalidate]);
  useEffect(()=>{if(!pendingJobs)return;const timer=setInterval(()=>void load(true),5000);return()=>clearInterval(timer);},[businessId,searchTaskId,pendingJobs,load]);
  useEffect(()=>{if(!showMessages){setSelected(null);setChecked(false);}},[showMessages]);
  const groups=Array.from(new Set(items.map(item=>item.policy_json.prepared_group || 'Подготовленные письма')));
  const activeGroup=group || groups[0];
  const visible=searchTaskId ? items.filter(item=>!item.hold_reason) : items.filter(item=>(item.policy_json.prepared_group || 'Подготовленные письма')===activeGroup);
  const confirm=async () => {
    if(!selected || !checked)return;const current=businessId;setBusy(selected.id);setError('');
    try {await request('/partnership/prepared-messages',{method:'POST',body:JSON.stringify({business_id:current,action:'review',campaign_id:selected.id,review_digest:selected.review_digest,save:true})});if(!mounted.current || scope.current!==current)return;setSelected(null);setChecked(false);setNotice(mobile ? 'Тексты подтверждены. Расписание и отправка подтверждаются отдельно.' : 'Тексты подтверждены. Отправка ещё не разрешена: выберите время и подтвердите её отдельно.');await load();}
    catch(issue) {if(scope.current===current)setError(issue instanceof Error?issue.message:'Не удалось подтвердить тексты.');}
    finally {if(scope.current===current)setBusy('');}
  };
  const importCopy=async () => {
    const current=businessId;setBusy('import');setError('');setNotice(mobile ? 'Проверяем переписку и сохраняем черновики.' : 'Проверяем прежнюю переписку подключённого отправителя. Сохраняем только черновики, без отправки.');
    try {
      const jobs=[];
      for(const item of fileItems){
        if(!mounted.current || scope.current!==current)return;
        const response=await request('/partnership/prepared-messages',{method:'POST',body:JSON.stringify({business_id:current,item,save:true})});
        if(!response.job)throw new Error('Сохранение не подтверждено. Обновите список перед повтором.');
        jobs.push(response.job);
      }
      let states=jobs;
      while(true){
        if(!mounted.current || scope.current!==current)return;
        const saved=states.filter(job=>job.status==='completed').length;
        const pending=states.filter(job=>!job.terminal);
        setNotice(mobile ? `Черновики сохранены для ${saved} из ${jobs.length} компаний.` : `Сохранено компаний: ${saved} из ${jobs.length}. Проверяем: ${pending.length}. Отправлено: 0.`);
        await load(true);
        if(!pending.length)break;
        await new Promise(resolve=>setTimeout(resolve,2000));
        states=await Promise.all(states.map(async job=>job.terminal?job:(await request(`/partnership/prepared-messages?business_id=${encodeURIComponent(current)}&job_id=${encodeURIComponent(job.id)}`)).job));
      }
      const failures=states.filter(job=>job.status!=='completed');
      if(failures.length)throw new Error(failures.map(job=>job.error || 'Проверка остановлена. Ничего не отправлено.').join(' '));
      if(scope.current===current)setFileItems([]);
    }
    catch(issue) {if(scope.current===current){setError(issue instanceof Error?issue.message:(mobile ? 'Сохранение остановилось. Проверьте список черновиков.' : 'Сохранение остановлено. Проверьте уже сохранённые касания.'));await load(true);}}
    finally {if(scope.current===current)setBusy('');}
  };
  if(!showMessages)return null;
  const content = <>
    {searchTaskId && <PartnershipGroupLaunch businessId={businessId} collectionId={searchTaskId} mobile={mobile} />}
    {!compact && <header><h2 className={mobile ? 'font-semibold' : 'text-xl font-semibold'}>{mobile ? 'Письма партнёрам' : 'Первые обращения новым партнёрам'}</h2>{!mobile && <p className="mt-2 text-sm text-muted-foreground">Проверьте получателя и готовые сообщения. Подтверждение текста ничего не отправляет. Любой ответ остановит дальнейшие касания.</p>}</header>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{notice && <p role="status" className="text-sm">{notice}</p>}
    {!searchTaskId && groups.length>1 && <label className="block text-sm">Подборка<select aria-label={mobile ? 'Подборка писем' : 'Подборка готовых касаний'} value={activeGroup} onChange={event=>{setGroup(event.target.value);setSelected(null);setChecked(false);}} className={mobile ? mobileInput : 'mt-2 min-h-11 w-full rounded-md border bg-background p-2'}>{groups.map(name=><option key={name}>{name}</option>)}</select></label>}
    {activeGroup && (!mobile || groups.length > 1) && <p className="font-medium">{searchTaskId ? 'Выбранная подборка' : activeGroup} · компаний: {visible.length}</p>}
    {pendingJobs>0 && <p role="status" className="text-sm">{mobile ? 'Сохраняем черновики…' : `Проверяем переписку и сохраняем касания. Можно закрыть страницу: результат останется здесь. Заданий: ${pendingJobs}.`}</p>}
    {loading && items.length===0 && <p role="status">{mobile ? 'Загружаем письма…' : 'Загружаем сохранённые сообщения…'}</p>}
    {visible.map(item => {
      const first = item.touches[0];
      const status = item.hold_reason || (
        item.status !== 'draft' ? (mobile ? '' : 'Состояние: ') + (statusLabels[item.status] || 'проверьте историю')
          : item.needs_review ? (mobile ? 'Ждёт проверки' : 'Готово к вашему просмотру')
            : (mobile ? 'Текст подтверждён' : 'Тексты проверены. Отправка ожидает отдельного подтверждения.')
      );
      return <article key={item.id} className={mobile ? 'space-y-1.5 border-t border-white/10 py-3' : 'space-y-3 rounded-xl border border-border p-4'}>
        <h3 className="break-words font-semibold">{item.name}</h3>
        {item.address && <p className="break-words text-sm text-muted-foreground">{item.address}</p>}
        <p className="break-words text-sm">{channelName[first?.channel] || 'Канал нужно проверить'} · {first?.recipient || 'Получатель не выбран'}</p>
        {!mobile && <p className="text-sm text-muted-foreground">Отправитель: {[first?.sender_name, first?.sender_identity].filter(Boolean).join(' · ') || 'Не выбран'}</p>}
        {first?.contact_source && <a className="block break-words text-sm underline" href={first.contact_source} target="_blank" rel="noopener noreferrer">{mobile ? 'Источник контакта' : 'Источник сведений'}</a>}
        <p className="text-sm">{status}</p>
        {!compact && <p className={mobile ? "line-clamp-2 whitespace-pre-wrap break-words text-sm leading-6" : "whitespace-pre-wrap break-words text-sm leading-6"}>{first?.generated_text}</p>}
        <Button type="button" variant={mobile ? 'ghost' : 'outline'} className={mobile ? mobileAction : undefined} onClick={() => { setSelected(item); setChecked(false); setError(''); }}>
          {mobile ? `Открыть письма (${item.touches.length})` : `Посмотреть все касания (${item.touches.length})`}
        </Button>
        {!item.needs_review && !item.hold_reason && <Button asChild variant={mobile ? 'ghost' : 'default'} className={mobile ? mobileAction : undefined}>
          <Link to={`/dashboard/partnerships?business_id=${encodeURIComponent(businessId)}&section=letters&campaign_id=${encodeURIComponent(item.id)}&lead=${encodeURIComponent(item.lead_id)}&item_id=${encodeURIComponent(item.lead_id)}`}>
            {mobile ? 'Настроить отправку' : 'Перейти к отправке'}
          </Link>
        </Button>}
      </article>;
    })}
    {!loading && !error && items.length===0 && <p className={mobile ? 'text-sm text-stone-400' : 'text-sm text-muted-foreground'}>{mobile ? 'Писем пока нет. Начните с компании из подборки или загрузите черновики.' : 'Готовых обращений пока нет. Откройте компанию ниже и подготовьте письмо в чате или добавьте уже подготовленные тексты.'}</p>}
    <Dialog open={selected!==null} onOpenChange={open=>{if(!open && busy===''){setSelected(null);setChecked(false);}}}><DialogContent className={mobile ? "max-h-[85dvh] overflow-y-auto border-white/15 bg-zinc-950" : "max-h-[85dvh] overflow-y-auto"}>{selected && <div className="space-y-4"><DialogHeader><DialogTitle>Проверьте сообщения для {selected.name}</DialogTitle><DialogDescription>{mobile ? "Расписание и отправку подтвердите отдельно. Ответ партнёра остановит следующие письма." : "Подтверждаете только тексты. Дату и отправку нужно будет подтвердить отдельно."}</DialogDescription></DialogHeader><p className="break-words text-sm">Кому: {selected.touches[0]?.recipient}</p>{mobile && <p className="break-words text-sm text-stone-400">Отправитель: {[selected.touches[0]?.sender_name, selected.touches[0]?.sender_identity].filter(Boolean).join(' · ') || 'Не выбран'}</p>}{selected.touches.map((touch,index)=><div key={touch.id} className="space-y-2 border-t pt-3"><h4 className="font-medium">{index===0?(mobile ? 'Первое письмо' : 'Первое обращение'):(mobile ? `Повторное письмо ${index}` : `Повторное касание ${index}`)}</h4>{touch.scheduled_at && <p className="text-xs text-muted-foreground">Предлагаемая дата: {new Date(touch.scheduled_at).toLocaleString('ru-RU')}. Можно изменить перед запуском.</p>}{touch.subject && <p className="text-sm">Тема: {touch.subject}</p>}<p className="whitespace-pre-wrap break-words text-sm leading-6">{touch.generated_text}</p></div>)}{selected.hold_reason?<p role="alert" className="text-sm text-destructive">{selected.hold_reason}</p>:selected.needs_review && selected.status==='draft' && <><label className="flex min-h-11 gap-3 text-sm"><input type="checkbox" checked={checked} onChange={event=>setChecked(event.target.checked)} />Я проверил все тексты, получателя и условия предложения.</label><Button type="button" disabled={!checked || busy!==''} onClick={()=>void confirm()}>Подтвердить только тексты</Button>{!mobile && <p className="text-xs text-muted-foreground">Сообщения сохранятся без запуска. Время и отправку нужно подтвердить отдельно.</p>}</>}<Button variant="outline" disabled={busy!==''} onClick={()=>{setSelected(null);setChecked(false);}}>Закрыть просмотр</Button></div>}</DialogContent></Dialog>
    <details className={mobile ? 'group/import border-t border-white/10' : undefined}><summary className={mobile ? 'flex min-h-11 list-none cursor-pointer items-center gap-2 rounded-lg py-2 text-sm focus-visible:outline focus-visible:outline-amber-300 [&::-webkit-details-marker]:hidden' : 'min-h-11 cursor-pointer py-3 text-sm'}>{mobile && <Upload aria-hidden="true" className="size-4 shrink-0 text-amber-200/75" />}{mobile ? 'Загрузить черновики' : 'Добавить уже подготовленные тексты'}{mobile && <ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 text-amber-200/75 group-open/import:rotate-180" />}</summary><div className="space-y-3"><p className="text-sm text-muted-foreground">{mobile ? 'Файл JSON, от 1 до 50 компаний. Сохраним как черновики.' : 'Загрузите файл подготовленной подборки. Компания, контакт и прежняя история проверяются перед сохранением. Существующие группы сохранятся.'}</p><input aria-label={mobile ? 'Файл черновиков' : 'Файл подготовленных касаний'} type="file" accept=".json,application/json" disabled={busy!==''} onChange={async event=>{const file=event.target.files?.[0];if(!file)return;setFileItems([]);setError('');try{if(file.size>2000000)throw new Error('Файл слишком большой.');const value=JSON.parse(await file.text());if(!Array.isArray(value) || value.length<1 || value.length>50)throw new Error('Нужна подборка от 1 до 50 компаний.');if(scope.current===businessId){setFileItems(value);setFileName(file.name);}}catch(issue){setError(issue instanceof Error?issue.message:'Не удалось прочитать файл.');}}}/>{fileItems.length>0 && <><p className="text-sm">{fileName} · компаний: {fileItems.length}</p><Button disabled={busy!==''} onClick={()=>void importCopy()}>{mobile ? 'Сохранить черновики' : 'Сохранить касания без отправки'}</Button></>}</div></details>
    <Button type="button" variant="ghost" className={mobile ? mobileAction : undefined} disabled={loading || busy!==''} onClick={()=>void load()}>{mobile && <RefreshCw aria-hidden="true" />}{mobile ? 'Обновить письма' : 'Обновить касания'}</Button>
  </>;
  if (compact) return <details className="group/letters miniapp-panel px-4">
    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-lg font-medium focus-visible:outline focus-visible:outline-amber-300 [&::-webkit-details-marker]:hidden">
      <Mail aria-hidden="true" className="size-4 shrink-0 text-amber-200/75" />
      <span className="flex-1">Письма партнёрам</span>
      <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-amber-200/75 group-open/letters:rotate-180" />
    </summary>
    <div className="space-y-2 border-t border-white/10 pb-2 pt-3">{content}</div>
  </details>;
  return <section aria-label={mobile ? 'Письма партнёрам' : 'Готовые касания партнёрам'} className={mobile ? 'miniapp-panel space-y-3 p-4' : 'space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground'}>{content}</section>;
}
