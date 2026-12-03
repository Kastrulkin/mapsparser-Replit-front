import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { newAuth } from '@/lib/auth_new';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { connectionHelpCopy } from '@/i18n/connectionHelpCopy';

type HelpProps = { businessId?: string | null; business?: string | null; address?: string | null; service?: string };

export function ConnectionHelpButton(props: HelpProps) {
  return <ConnectionHelpForm key={(props.businessId || '') + ':' + (props.service || '')} {...props} />;
}

function ConnectionHelpForm({ businessId, business, address, service }: HelpProps) {
  const { language } = useLanguage();
  const copy = connectionHelpCopy[language];
  const serviceLabel = service || copy.service;
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [savedId, setSavedId] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [history, setHistory] = useState<{id:string;request_text:string;status:string}[]>([]);
  const [historyError, setHistoryError] = useState(false);
  useEffect(() => {
    if (!open || !businessId) return;
    let current = true;
    newAuth.makeRequest('/business/' + encodeURIComponent(businessId) + '/connection-help').then(result => {
      if (current) { setHistory(result.requests || []); setHistoryError(false); }
    }).catch(() => { if (current) setHistoryError(true); });
    return () => { current = false; };
  }, [open, businessId, savedId]);
  const send = async () => {
    if (pending.current || !businessId || !message.trim()) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      const result = await newAuth.makeRequest('/business/' + encodeURIComponent(businessId) + '/connection-help', {
        method: 'POST', body: JSON.stringify({ service: service || connectionHelpCopy.ru.service, message, request_id: requestId }),
      });
      setSavedId(result.request_id);
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
    <DialogTrigger asChild><Button variant="outline">{copy.trigger}</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] w-[calc(100%_-_2rem)] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{[business, address, serviceLabel].filter(Boolean).join(' · ')}</DialogDescription>
      </DialogHeader>
      {savedId ? <div role="status" className="space-y-3">
        <p>{copy.received}</p>
        <p className="break-all text-xs text-muted-foreground">{copy.reference} <bdi>{savedId}</bdi></p>
        <Button variant="outline" onClick={() => { setMessage(''); setSavedId(''); setRequestId(crypto.randomUUID()); }}>{copy.another}</Button>
      </div> : <form className="space-y-4" onSubmit={event => { event.preventDefault(); void send(); }}>
        <Label htmlFor={'connection-help-' + requestId}>{copy.question}</Label>
        <Textarea id={'connection-help-' + requestId} value={message} onChange={event => setMessage(event.target.value)} maxLength={2000} disabled={busy} required placeholder={copy.example} />
        {error && <p role="alert" className="text-sm text-destructive">{copy.failed}</p>}
        <Button type="submit" disabled={busy || !businessId || !message.trim()}>{busy ? copy.sending : copy.submit}</Button>
        {!businessId && <p className="text-sm text-muted-foreground">{copy.selectBusiness}</p>}
      </form>}
      {history.length > 0 && <details className="space-y-2 text-sm">
        <summary className="cursor-pointer font-medium">{copy.history}</summary>
        {history.map(item => <p key={item.id} className="rounded-lg border p-2">{item.request_text} · {item.status === 'done' ? copy.resolved : item.status === 'in_progress' ? copy.inProgress : copy.queued}</p>)}
      </details>}
      {historyError && <p className="text-xs text-muted-foreground">{copy.historyUnavailable}</p>}
      <a className="text-sm underline" href={'mailto:info@localos.pro?subject=' + encodeURIComponent(copy.emailSubject) + '&body=' + encodeURIComponent([business, address, serviceLabel, message].filter(Boolean).join('\n'))}>{copy.emailAction}</a>
    </DialogContent>
  </Dialog>;
}
