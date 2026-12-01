import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserBearerToken } from '@/lib/browserSessionFetch';
import { readMobileJson } from '@/lib/mobileDataClient';

import { useLanguage } from '@/i18n/LanguageContext.logic';
import { maxChannelCopy } from './maxChannelCopy';

const webHeaders = (): Record<string, string> => {
  const token = browserBearerToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};
type Connection = { external_id: string; display_name: string };

export default function MaxChannelConnection({ businessId, headers = webHeaders }: { businessId: string; headers?: () => Record<string, string> }) {
  const { language } = useLanguage();
  const t = maxChannelCopy[language];
  const [connection, setConnection] = useState<Connection | null>(null);
  const [chat, setChat] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const url = `/api/max/channels/${encodeURIComponent(businessId)}`;
  useEffect(() => {
    const controller = new AbortController();
    setConnection(null); setChat(''); setToken(''); setError(false); setLoading(true);
    void fetch(url, { headers: headers(), signal: controller.signal }).then(readMobileJson<{ connection?: Connection }>).then((result) => {
      if (!controller.signal.aborted) setConnection(result.connection || null);
    }).catch(() => { if (!controller.signal.aborted) setError(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [url, headers]);
  const save = async (method: 'POST' | 'DELETE') => {
    if (busy) return; setBusy(true); setError(false);
    try {
      const result = await fetch(url, { method, headers: { ...headers(), 'Content-Type': 'application/json' },
        body: method === 'POST' ? JSON.stringify({ chat_id: chat, ...(token.trim() ? { bot_token: token.trim() } : {}) }) : undefined,
      }).then(readMobileJson<{ connection?: Connection }>);
      setConnection(result.connection || null); setToken('');
    } catch { setError(true); }
    finally { setBusy(false); }
  };
  return <section className="space-y-4 rounded-xl border border-border p-4">
    <h2 className="text-lg font-semibold">{t.title}</h2>
    <p className="text-sm text-muted-foreground">{t.instructions}</p>
    {loading ? <p role="status">{t.loading}</p> : connection ? <p role="status">{t.connected} · <bdi>{connection.display_name}</bdi> · <bdi>{connection.external_id}</bdi></p> : <p>{t.disconnected}</p>}
    <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void save('POST'); }}>
      <Label htmlFor="max-channel-id">{t.channelId}</Label>
      <Input id="max-channel-id" value={chat} onChange={(event) => setChat(event.target.value)} placeholder={t.numericId} disabled={busy || loading} />
      <details><summary className="min-h-11 cursor-pointer text-sm">{t.customBot}</summary>
        <Label htmlFor="max-channel-token">{t.token}</Label><Input id="max-channel-token" type="password" autoComplete="new-password" value={token} onChange={(event) => setToken(event.target.value)} disabled={busy} />
        <p className="mt-2 text-xs text-muted-foreground">{t.tokenHint}</p>
      </details>
      <Button disabled={busy || loading || !chat.trim()}>{busy ? t.checking : t.connect}</Button>
    </form>
    {connection ? <Button variant="outline" disabled={busy} onClick={() => void save('DELETE')}>{t.disconnect}</Button> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{t.failure}</p> : null}
  </section>;
}
