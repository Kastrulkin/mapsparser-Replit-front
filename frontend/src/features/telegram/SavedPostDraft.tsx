import { useEffect, useState } from 'react';
import type { Language } from '@/i18n/LanguageContext.logic';
import { savedPostDraftCopy } from '@/i18n/savedPostDraftCopy';
import { Button } from '@/components/ui/button';
import { OperatorPhotoPreview } from '@/components/operator/OperatorPhotoGallery';
import { mobileAuthHeaders, mobileScopeQuery, readMobileJson } from '@/lib/mobileDataClient';
import type { MobileScope } from '@/components/telegram/ScopeProvider.logic';

type SavedDraft = { id:string; business_id:string; text:string; status:string; photos:{asset_id:string;name?:string}[] };
export const SavedPostDraft = ({draftId,scope,language = 'ru'}:{draftId:string;scope?:MobileScope;language?:Language}) => {
  const [loadFailed, opening, retryLabel, title, description, noPhotos, copyFailed, copiedLabel, copyText, schedule] = savedPostDraftCopy[language];
  const [draft,setDraft]=useState<SavedDraft|null>(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [retry,setRetry]=useState(0);
  const [copied,setCopied]=useState(false);
  const [copyError,setCopyError]=useState('');
  const scopeQuery = mobileScopeQuery(scope).toString();
  useEffect(()=>{
    const controller=new AbortController();
    const timer=window.setTimeout(()=>{setError(loadFailed);setLoading(false);controller.abort();},20000);
    setDraft(null);setError('');setCopyError('');setCopied(false);setLoading(true);
    fetch(`/api/operator/mobile/content/drafts/${encodeURIComponent(draftId)}?${scopeQuery}`,{headers:mobileAuthHeaders(),signal:controller.signal})
      .then(readMobileJson<{draft:SavedDraft}>).then(result=>{if(!controller.signal.aborted)setDraft(result.draft);})
      .catch(reason=>{if(!controller.signal.aborted)setError(language === 'ru' && reason instanceof Error && reason.name!=='AbortError'?reason.message:loadFailed);})
      .finally(()=>{window.clearTimeout(timer);if(!controller.signal.aborted)setLoading(false);});
    return()=>{window.clearTimeout(timer);controller.abort();};
  },[draftId,scopeQuery,retry,language,loadFailed]);
  if(loading&&!error)return <p role="status" className="text-sm text-muted-foreground">{opening}</p>;
  if(error)return <div className="space-y-3"><p role="alert" className="text-sm text-destructive">{error}</p><Button variant="outline" onClick={()=>setRetry(value=>value+1)}>{retryLabel}</Button></div>;
  if(!draft)return null;
  return <article className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground">
    <div><h2 className="text-lg font-semibold">{title}</h2><p className="text-sm text-muted-foreground">{description}</p></div>
    <p className="whitespace-pre-wrap break-words text-sm leading-6">{draft.text}</p>
    {draft.photos.length?<div className="grid grid-cols-2 gap-3">{draft.photos.map((photo,index)=><OperatorPhotoPreview key={photo.asset_id} photo={photo} index={index} headers={mobileAuthHeaders}/>)}</div>:<p className="text-sm text-muted-foreground">{noPhotos}</p>}
    <Button className="w-full" onClick={()=>{void navigator.clipboard.writeText(draft.text).then(()=>setCopied(true)).catch(()=>setCopyError(copyFailed));}}>{copied?copiedLabel:copyText}</Button>
    {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
    <p className="text-sm text-muted-foreground">{schedule}</p>
  </article>;
};
