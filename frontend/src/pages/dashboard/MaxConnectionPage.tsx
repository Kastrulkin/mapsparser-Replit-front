import { useOutletContext } from "react-router-dom";
import type { DashboardOutletContext } from "@/types/business";
import MaxChannelConnection from "@/components/MaxChannelConnection";
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { newAuth } from '@/lib/auth_new';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { maxConnectionCopy } from './maxConnectionCopy';

export default function MaxConnectionPage() {
  const { currentBusinessId, controlScope } = useOutletContext<DashboardOutletContext>();
  const { language } = useLanguage();
  const t = maxConnectionCopy[language];
  const [code, setCode] = useState('');
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [expiresAt, setExpiresAt] = useState(0);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    let active = true;
    void newAuth.makeRequest('/max/connection').then((result) => { if (active) { setConnected(Boolean(result.connection)); setNotifications(Boolean(result.connection?.notifications_enabled)); } }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!expiresAt) return;
    const timeout = window.setTimeout(() => { setExpired(true); setCode(''); }, Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [expiresAt]);
  const act = async (action: () => Promise<void>) => {
    if (busy) return; setBusy(true); setError(false);
    try { await action(); } catch { setError(true); }
    finally { setBusy(false); }
  };
  return <section className="mx-auto max-w-xl space-y-5 p-6">
    <h1 className="text-2xl font-semibold">{t.title}</h1>
    <p className="text-muted-foreground">{t.description}</p>
    <p role="status">{connected ? t.connected : t.disconnected}</p>
    <Button disabled={busy} onClick={() => void act(async () => {
      const result = await newAuth.makeRequest('/max/link-code', { method: 'POST' });
      setCode(result.code); setExpired(false); setExpiresAt(Date.now() + result.expires_in * 1000);
    })}>{code ? t.renew : t.getCode}</Button>
    {code ? <div className="space-y-2"><Input aria-label={t.codeLabel} readOnly value={code} /><p className="text-sm text-muted-foreground">Скопируйте код в мини-приложение {t.title}. Код действует 10 минут. Новый код отменяет предыдущий.</p></div> : null}
    {expired ? <p role="status">{t.expired}</p> : null}
    {connected ? <div className="space-y-4"><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={notifications} disabled={busy} onChange={(event) => { const enabled = event.target.checked; void act(async () => { await newAuth.makeRequest('/max/connection', { method: 'PATCH', body: JSON.stringify({ notifications_enabled: enabled }) }); setNotifications(enabled); }); }} />{t.notifications}</label>
      <Button variant="outline" disabled={busy} onClick={() => void act(async () => { await newAuth.makeRequest('/max/connection', { method: 'DELETE' }); setConnected(false); setNotifications(false); setCode(''); })}>{t.disconnect}</Button></div> : null}
    {currentBusinessId && (!controlScope || controlScope.kind === "business") ? <MaxChannelConnection key={currentBusinessId} businessId={currentBusinessId} /> : <p className="text-sm text-muted-foreground">{t.selectBusiness}</p>}
    {error ? <p role="alert" className="text-destructive">{t.failure}</p> : null}
  </section>;
}
