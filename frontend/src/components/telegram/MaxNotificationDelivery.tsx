import { useLanguage } from '@/i18n/LanguageContext.logic';
import { maxDeliveryCopy } from '@/i18n/maxDeliveryCopy';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';

type ConnectionResponse = { connection?: { notifications_enabled: boolean } | null };

export default function MaxNotificationDelivery() {
  const { language } = useLanguage();
  const [title, unknown, checking, on, off, hint, turnOff, turnOn, retry, checkFailed, updateFailed] = maxDeliveryCopy[language];
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'check' | 'update' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    fetch('/api/max/connection', { headers: mobileJsonHeaders(), signal: request.signal })
      .then(readMobileJson<ConnectionResponse>)
      .then(({ connection }) => {
        if (request.signal.aborted) return;
        if (!connection) throw new Error();
        setEnabled(connection.notifications_enabled);
      })
      .catch(() => {
        if (!request.signal.aborted) setError('check');
      });
    return () => request.abort();
  }, [attempt]);

  async function toggleDelivery() {
    if (busy || enabled === null) return;
    setBusy(true);
    setError(null);
    try {
      const { connection } = await fetch('/api/max/connection', {
        method: 'PATCH',
        headers: mobileJsonHeaders(),
        body: JSON.stringify({ notifications_enabled: !enabled }),
      }).then(readMobileJson<ConnectionResponse>);
      if (!connection) throw new Error();
      setEnabled(connection.notifications_enabled);
    } catch {
      setError('update');
    } finally {
      setBusy(false);
    }
  }

  return <section aria-label={title} className="mb-4 space-y-2 rounded-[20px] bg-white/[0.04] p-4">
    <h2 className="font-semibold">{title}</h2>
    <p role="status" className="text-sm text-zinc-300">{enabled === null ? (error ? unknown : checking) : enabled ? on : off}</p>
    <p className="text-sm text-zinc-400">{hint}</p>
    {error ? <p role="alert" className="text-sm text-destructive">{error === 'check' ? checkFailed : updateFailed}</p> : null}
    {enabled !== null ? <Button type="button" variant="outline" disabled={busy} onClick={() => void toggleDelivery()}>{enabled ? turnOff : turnOn}</Button> : error ? <Button type="button" variant="outline" onClick={() => { setError(null); setAttempt(current => current + 1); }}>{retry}</Button> : null}
  </section>;
}
