import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { planDownloadCopy } from '@/i18n/planDownloadCopy';
import { downloadMiniAppFile, openMiniAppLink } from "@/lib/miniAppPlatform";
import { useContext, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { newAuth } from '@/lib/auth_new';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';

export function PlanDownload({ planId, mobile = false, dirty = false }: { planId: string; mobile?: boolean; dirty?: boolean }) {
  const language = useContext(LanguageContext)?.language;
  const [title, dirtyHint, preparing, save, open, expiry, prepareError, downloadError] = planDownloadCopy[language ?? 'ru'];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState<{ download_url: string; filename: string } | null>(null);
  const version = useRef(0);
  useEffect(() => { version.current += 1; setFile(null); setError(''); setBusy(false); return () => { version.current += 1; }; }, [planId, dirty, language]);
  const prepare = async (format: string) => {
    if (dirty) return;
    const current = ++version.current;
    setBusy(true); setError(''); setFile(null);
    try {
      const path = `/content-plans/${encodeURIComponent(planId)}/export`;
      const options = { method: 'POST', body: JSON.stringify({ format, language }) };
      const result = mobile
        ? await fetch(`/api${path}`, { ...options, headers: mobileJsonHeaders() }).then(readMobileJson<{ download_url: string; filename: string }>)
        : await newAuth.makeRequest(path, options);
      if (current === version.current) setFile(result);
    } catch (failure) { if (current === version.current) setError((language === 'ru' || !language) && failure instanceof Error ? failure.message : prepareError); }
    finally { if (current === version.current) setBusy(false); }
  };
  return <div className="my-3 space-y-2">
    <span className="text-sm font-medium">{title}</span>
    <div className="flex gap-2">{['xlsx', 'pdf'].map(format => <Button key={format} variant="outline" className="min-h-11" disabled={busy || dirty} onClick={() => void prepare(format)}>{format === 'xlsx' ? 'Excel' : 'PDF'}</Button>)}</div>
    {dirty ? <p className="text-sm">{dirtyHint}</p> : null}
    {busy ? <p role="status">{preparing}</p> : null}
    {error ? <p role="alert">{error}</p> : null}
    {file ? <div className="space-y-2"><Button onClick={() => {
      try {
        const url = new URL(file.download_url, window.location.origin).href;
        if (mobile && downloadMiniAppFile(url, file.filename)) return;
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = file.filename; anchor.click();
      } catch (failure) {
        setError((language === 'ru' || !language) && failure instanceof Error ? failure.message : downloadError);
      }
    }}>{save}</Button><button type="button" className="block min-h-11 text-sm underline" onClick={() => openMiniAppLink(new URL(file.download_url, window.location.origin).href)}>{open}</button><p className="text-xs">{expiry}</p></div> : null}
  </div>;
}
