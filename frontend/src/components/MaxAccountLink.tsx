import { useLanguage } from '@/i18n/LanguageContext.logic';
import { maxAccountLinkCopy } from '@/i18n/miniAppEntryCopy';
import { urlWithLanguage } from '@/i18n/languagePreference';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { readMobileJson } from '@/lib/mobileDataClient';
import { LocalOSLogo } from '@/components/LocalOSLogo';
import { maxAccountInviteCode } from '@/lib/maxAccountInvite';

export default function MaxAccountLink({ initData, onLinked }: { initData: string; onLinked: () => void }) {
  const { language } = useLanguage();
  const [title, invitation, manual, dashboard, codeLabel, connecting, connect, failed, expired] = maxAccountLinkCopy[language];
  const [invitationCode] = useState(() => maxAccountInviteCode(initData, window.location.search));
  const [code, setCode] = useState(invitationCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <main className="grid min-h-[100dvh] place-items-center bg-background p-6 text-foreground"><form className="w-full max-w-sm space-y-5" onSubmit={async (event) => {
    event.preventDefault(); if (busy) return; setBusy(true); setError('');
    try {
      await fetch('/api/max/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ init_data: initData, code: code.trim() }) }).then(readMobileJson);
      setCode('');
      onLinked();
    } catch { setError(failed); }
    finally { setBusy(false); }
  }}>
    <LocalOSLogo compact />
    <h1 className="text-2xl font-semibold">{title}</h1>
    {invitationCode ? <p className="text-sm text-muted-foreground">{invitation}</p> : <>
      <p className="text-sm text-muted-foreground">{manual}</p>
      <a className="block min-h-11 text-primary underline" href={urlWithLanguage('/dashboard/max', '', '', language)} target="_blank" rel="noopener noreferrer">{dashboard}</a>
      <Label htmlFor="max-link-code">{codeLabel}</Label>
      <Input id="max-link-code" autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)} />
    </>}
    <Button className="min-h-11 w-full" disabled={busy || !code.trim()}>{busy ? connecting : connect}</Button>
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {error && invitationCode ? <p className="text-sm text-muted-foreground">{expired}</p> : null}
  </form></main>;
}
