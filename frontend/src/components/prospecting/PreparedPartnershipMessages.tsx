import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { preparedPartnershipOverviewCopy, preparedPartnershipCardCopy, preparedPartnershipReviewCopy, preparedPartnershipImportCopy, preparedPartnershipNoticeCopy } from '@/i18n/preparedPartnershipCopy';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { PartnershipGroupLaunch } from './PartnershipGroupLaunch';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';
import { useContext, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

type Touch = { id: string; sequence_index: number; channel: string; subject?: string; generated_text: string; recipient: string; contact_source?: string; sender_name?: string; sender_identity?: string; scheduled_at?: string; status: string };
type Prepared = { id: string; lead_id: string; name: string; address?: string; status: string; needs_review: boolean; hold_reason?: string; review_digest: string; touches: Touch[]; policy_json: { prepared_group?: string } };

export function PreparedPartnershipMessages({ businessId,searchTaskId,showMessages=true,onCountChange,mobile=false }: { businessId: string; mobile?: boolean; searchTaskId?: string; showMessages?: boolean; onCountChange?: (count: number)=>void }) {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [region, title, description, collection, collectionLabel, selectedCollection, companies, loadingText, emptyText, refresh] = preparedPartnershipOverviewCopy[language];
  const [email, unknownChannel, noRecipient, sender, noSender, source, statusLabel, unknownStatus,
    needsReview, reviewed, viewMessages, openSending, approved, active, paused, completed, cancelled] = preparedPartnershipCardCopy[language];
  const [reviewTitle, reviewDescription, recipientLabel, firstMessage, followup, dateLabel, dateHint, subject, checkedLabel, confirmText, confirmHint, closeReview] = preparedPartnershipReviewCopy[language];
  const [importTitle, importHint, importFile, tooLarge, invalidSize, unreadable, saveImport, saving, pendingLabel, checkHistory] = preparedPartnershipImportCopy[language];
  const [loadFailed, approvedNotice, approvalFailed, saveUnconfirmed, progress, stopped, importFailed] = preparedPartnershipNoticeCopy[language];
  const statusLabels = new Map([
    ['approved', approved], ['active', active], ['paused', paused], ['completed', completed], ['cancelled', cancelled],
  ]);
  const channelName = new Map([['telegram', 'Telegram'], ['email', email]]);
  const [items,setItems]=useState<Prepared[]>([]),[error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(false),[busy,setBusy]=useState(''),[selected,setSelected]=useState<Prepared|null>(null),[checked,setChecked]=useState(false),[group,setGroup]=useState(''),[fileItems,setFileItems]=useState<unknown[]>([]),[fileName,setFileName]=useState('');
  const [pendingJobs,setPendingJobs]=useState(0);
  const inFlightEpoch=useRef<number|null>(null);
  const mounted=useRef(true),scope=useRef(businessId),epoch=useRef(0);if(scope.current!==businessId){scope.current=businessId;epoch.current++;}
  const request = (path: string, options?: RequestInit) => mobile ? fetch(`/api${path}`, { ...options, headers: mobileJsonHeaders() }).then(readMobileJson<{ items?: Prepared[]; jobs?: unknown[]; job?: { id?: string }; error?: string }>) : options ? newAuth.makeRequest(path, options) : newAuth.makeRequest(path);
  const invalidate = useCallback(() => { epoch.current++; }, []);
  const load=useLatestCallback(async (keepError=false) => {
    if(!mounted.current || inFlightEpoch.current===epoch.current)return;const current=businessId,version=epoch.current;inFlightEpoch.current=version;setLoading(true);
    try { const result=await request(`/partnership/prepared-messages?business_id=${encodeURIComponent(current)}${searchTaskId ? `&search_task_id=${encodeURIComponent(searchTaskId)}` : ''}`);if(!mounted.current || scope.current!==current || epoch.current!==version)return;setItems(result.items || []);onCountChange?.((result.items || []).reduce((total:number,item:Prepared)=>total+(item.hold_reason ? 0 : item.touches.length),0));setPendingJobs((result.jobs || []).length);if(!keepError)setError(''); }
    catch(issue) {if(scope.current===current && epoch.current===version)setError(language === 'ru' && issue instanceof Error ? issue.message : loadFailed);}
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
    try {await request('/partnership/prepared-messages',{method:'POST',body:JSON.stringify({business_id:current,action:'review',campaign_id:selected.id,review_digest:selected.review_digest,save:true})});if(!mounted.current || scope.current!==current)return;setSelected(null);setChecked(false);setNotice(approvedNotice);await load();}
    catch(issue) {if(scope.current===current)setError(language === 'ru' && issue instanceof Error ? issue.message : approvalFailed);}
    finally {if(scope.current===current)setBusy('');}
  };
  const importCopy=async () => {
    const current=businessId;setBusy('import');setError('');setNotice(checkHistory);
    try {
      const jobs=[];
      for(const item of fileItems){
        if(!mounted.current || scope.current!==current)return;
        const response=await request('/partnership/prepared-messages',{method:'POST',body:JSON.stringify({business_id:current,item,save:true})});
        if(!response.job)throw new Error(saveUnconfirmed);
        jobs.push(response.job);
      }
      let states=jobs;
      while(true){
        if(!mounted.current || scope.current!==current)return;
        const saved=states.filter(job=>job.status==='completed').length;
        const pending=states.filter(job=>!job.terminal);
        setNotice(progress.replace('{saved}', saved.toLocaleString(language)).replace('{total}', jobs.length.toLocaleString(language)).replace('{pending}', pending.length.toLocaleString(language)));
        await load(true);
        if(!pending.length)break;
        await new Promise(resolve=>setTimeout(resolve,2000));
        states=await Promise.all(states.map(async job=>job.terminal?job:(await request(`/partnership/prepared-messages?business_id=${encodeURIComponent(current)}&job_id=${encodeURIComponent(job.id)}`)).job));
      }
      const failures=states.filter(job=>job.status!=='completed');
      if(failures.length)throw new Error(language === 'ru' ? failures.map(job=>job.error || stopped).join(' ') : stopped);
      if(scope.current===current)setFileItems([]);
    }
    catch(issue) {if(scope.current===current){setError(issue instanceof Error && (language === 'ru' || issue.message === saveUnconfirmed || issue.message === stopped) ? issue.message : importFailed);await load(true);}}
    finally {if(scope.current===current)setBusy('');}
  };
  if(!showMessages)return null;
  return <section aria-label={region} className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground">
    {searchTaskId && <PartnershipGroupLaunch businessId={businessId} collectionId={searchTaskId} mobile={mobile} />}
    <header><h2 className="text-xl font-semibold">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{description}</p></header>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{notice && <p role="status" className="text-sm">{notice}</p>}
    {!searchTaskId && groups.length>1 && <label className="block text-sm">{collection}<select aria-label={collectionLabel} value={activeGroup} onChange={event=>{setGroup(event.target.value);setSelected(null);setChecked(false);}} className="mt-2 min-h-11 w-full rounded-md border bg-background p-2">{groups.map(name=><option key={name}>{name}</option>)}</select></label>}
    {activeGroup && <p className="font-medium">{searchTaskId ? selectedCollection : activeGroup} · {companies}: {visible.length.toLocaleString(language)}</p>}
    {pendingJobs>0 && <p role="status" className="text-sm">{saving} {pendingLabel}: {pendingJobs.toLocaleString(language)}</p>}
    {loading && items.length===0 && <p role="status">{loadingText}</p>}
    {visible.map(item=><article key={item.id} className="space-y-3 rounded-xl border border-border p-4"><h3 className="font-semibold">{item.name}</h3><p className="text-sm text-muted-foreground">{item.address}</p><p className="text-sm">{channelName.get(item.touches[0]?.channel ?? '') ?? unknownChannel} · {item.touches[0]?.recipient || noRecipient}</p><p className="text-sm text-muted-foreground">{sender}: {[item.touches[0]?.sender_name,item.touches[0]?.sender_identity].filter(Boolean).join(' · ') || noSender}</p>{item.touches[0]?.contact_source && <a className="block break-words text-sm underline" href={item.touches[0].contact_source} target="_blank" rel="noopener noreferrer">{source}</a>}<p className="text-sm">{item.hold_reason || (item.status!=='draft'?`${statusLabel}: `+(statusLabels.get(item.status) ?? unknownStatus):item.needs_review?needsReview:reviewed)}</p><p className="whitespace-pre-wrap break-words text-sm leading-6">{item.touches[0]?.generated_text}</p><Button type="button" variant="outline" onClick={()=>{setSelected(item);setChecked(false);setError('');}}>{viewMessages} ({item.touches.length.toLocaleString(language)})</Button>{!item.needs_review && !item.hold_reason && <Button asChild><Link to={`/dashboard/partnerships?business_id=${encodeURIComponent(businessId)}&section=letters&campaign_id=${encodeURIComponent(item.id)}&lead=${encodeURIComponent(item.lead_id)}&item_id=${encodeURIComponent(item.lead_id)}`}>{openSending}</Link></Button>}</article>)}
    {!loading && !error && items.length===0 && <p className="text-sm text-muted-foreground">{emptyText}</p>}
    <Dialog open={selected!==null} onOpenChange={open=>{if(!open && busy===''){setSelected(null);setChecked(false);}}}><DialogContent className="max-h-[85dvh] overflow-y-auto">{selected && <div className="space-y-4"><DialogHeader><DialogTitle>{reviewTitle.replace("{name}", () => selected.name)}</DialogTitle><DialogDescription>{reviewDescription}</DialogDescription></DialogHeader><p className="text-sm">{recipientLabel}: {selected.touches[0]?.recipient}</p>{selected.touches.map((touch,index)=><div key={touch.id} className="space-y-2 border-t pt-3"><h4 className="font-medium">{index===0 ? firstMessage : followup.replace('{number}', index.toLocaleString(language))}</h4>{touch.scheduled_at && <p className="text-xs text-muted-foreground">{dateLabel}: {new Date(touch.scheduled_at).toLocaleString(language)}. {dateHint}</p>}{touch.subject && <p className="text-sm">{subject}: {touch.subject}</p>}<p className="whitespace-pre-wrap break-words text-sm leading-6">{touch.generated_text}</p></div>)}{selected.hold_reason?<p role="alert" className="text-sm text-destructive">{selected.hold_reason}</p>:selected.needs_review && selected.status==='draft' && <><label className="flex min-h-11 gap-3 text-sm"><input type="checkbox" checked={checked} onChange={event=>setChecked(event.target.checked)} />{checkedLabel}</label><Button type="button" disabled={!checked || busy!==''} onClick={()=>void confirm()}>{confirmText}</Button><p className="text-xs text-muted-foreground">{confirmHint}</p></>}<Button variant="outline" disabled={busy!==''} onClick={()=>{setSelected(null);setChecked(false);}}>{closeReview}</Button></div>}</DialogContent></Dialog>
    <details><summary className="min-h-11 cursor-pointer py-3 text-sm">{importTitle}</summary><div className="space-y-3"><p className="text-sm text-muted-foreground">{importHint}</p><input aria-label={importFile} type="file" accept=".json,application/json" disabled={busy!==''} onChange={async event=>{const file=event.target.files?.[0];if(!file)return;setFileItems([]);setError('');try{if(file.size>2000000){setError(tooLarge);return;}const value=JSON.parse(await file.text());if(!Array.isArray(value) || value.length<1 || value.length>50){if(scope.current===businessId)setError(invalidSize);return;}if(scope.current===businessId){setFileItems(value);setFileName(file.name);}}catch{if(scope.current===businessId)setError(unreadable);}}}/>{fileItems.length>0 && <><p className="text-sm">{fileName} · {companies}: {fileItems.length.toLocaleString(language)}</p><Button disabled={busy!==''} onClick={()=>void importCopy()}>{saveImport}</Button></>}</div></details>
    <Button type="button" variant="ghost" disabled={loading || busy!==''} onClick={()=>void load()}>{refresh}</Button>
  </section>;
}
