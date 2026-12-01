import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';

type ConnectionResponse = { connection?: { notifications_enabled: boolean } | null };

export default function MaxNotificationDelivery() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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
        if (!request.signal.aborted) setError('Не удалось проверить доставку в MAX.');
      });
    return () => request.abort();
  }, [attempt]);

  async function toggleDelivery() {
    if (busy || enabled === null) return;
    setBusy(true);
    setError('');
    try {
      const { connection } = await fetch('/api/max/connection', {
        method: 'PATCH',
        headers: mobileJsonHeaders(),
        body: JSON.stringify({ notifications_enabled: !enabled }),
      }).then(readMobileJson<ConnectionResponse>);
      if (!connection) throw new Error();
      setEnabled(connection.notifications_enabled);
    } catch {
      setError('Не удалось изменить доставку в MAX. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return <section aria-label="Доставка в MAX" className="mb-4 space-y-2 rounded-[20px] bg-white/[0.04] p-4">
    <h2 className="font-semibold">Доставка в MAX</h2>
    <p role="status" className="text-sm text-zinc-300">{enabled === null ? (error ? 'Статус доставки неизвестен' : 'Проверяем доставку…') : enabled ? 'Доставка включена' : 'Доставка выключена'}</p>
    <p className="text-sm text-zinc-400">Доставка действует для вашего аккаунта MAX. Ниже можно выбрать события для этого бизнеса.</p>
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {enabled !== null ? <Button type="button" variant="outline" disabled={busy} onClick={() => void toggleDelivery()}>{enabled ? 'Выключить доставку' : 'Включить доставку'}</Button> : error ? <Button type="button" variant="outline" onClick={() => { setError(''); setAttempt(current => current + 1); }}>Повторить проверку</Button> : null}
  </section>;
}
