import { storageSettingsError } from '@/i18n/storageSettingsErrors';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { storageSettingsCopy } from '@/i18n/storageSettingsCopy';
import { voiceHeaders } from '@/components/operator/OperatorVoice.logic';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GoogleDriveReaderSettings } from './GoogleDriveReaderSettings';

type App = { provider: string; name: string; client_id: string; secret_saved: boolean; version: number; redirect_uri: string };
type Settings = { items: App[]; encryption_ready: boolean };

function AppForm({ app, enabled, onSaved }: { app: App; enabled: boolean; onSaved: (data: Settings) => void }) {
  const { language } = useLanguage();
  const [, , , , , , , , , saveError, configured, setup, openApp, redirect, permission, keepSecret, enterSecret, security, savedLabel, saving, save] = storageSettingsCopy[language];
  const [client, setClient] = useState(app.client_id);
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const name = language === 'ru' ? app.name : app.provider === 'google' ? 'Google Drive' : 'Yandex Disk';
  const providerUrl = app.provider === 'google' ? 'https://console.cloud.google.com/auth/clients' : 'https://oauth.yandex.ru/';
  return <form className="space-y-4 rounded-lg border bg-card p-5" onSubmit={async event => {
    event.preventDefault(); setBusy(true); setError(''); setSaved(false);
    try {
      const response = await fetch('/api/operator/storage-apps', { method: 'POST', headers: { ...voiceHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: app.provider, client_id: client, client_secret: secret, version: app.version }) });
      const data = await response.json();
      if (!response.ok) {
        setError(storageSettingsError(language, response.status, data.error, saveError));
        return;
      }
      setSecret(''); setSaved(true); onSaved(data);
    } catch { setError(saveError); }
    finally { setBusy(false); }
  }}>
    <h2 className="text-lg font-semibold">{name}</h2>
    <p className="text-sm text-muted-foreground">{app.secret_saved ? configured : setup}</p>
    <a className="text-primary underline" href={providerUrl} target="_blank" rel="noreferrer">{openApp} {name}</a>
    <label className="block space-y-1"><span>{redirect}</span>
      <Input readOnly value={app.redirect_uri} onFocus={event => event.target.select()} /></label>
    <p className="break-all text-sm text-muted-foreground">{permission}: {app.provider === 'google' ? 'https://www.googleapis.com/auth/drive.file' : 'cloud_api:disk.app_folder'}</p>
    <label className="block space-y-1"><span>Client ID · {name}</span><Input required value={client} autoComplete="off" disabled={busy || !enabled} onChange={event => { setClient(event.target.value); setSaved(false); }} /></label>
    <label className="block space-y-1"><span>Client Secret · {name}</span><Input type="password" value={secret} autoComplete="new-password" required={!app.secret_saved || client !== app.client_id} disabled={busy || !enabled} onChange={event => { setSecret(event.target.value); setSaved(false); }}
      placeholder={app.secret_saved ? keepSecret : enterSecret} /></label>
    <p className="text-sm text-muted-foreground">{security}</p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {saved && <p role="status" className="text-sm">{savedLabel}</p>}
    <Button type="submit" disabled={busy || !enabled}>{busy ? saving : `${save} ${name}`}</Button>
  </form>;
}

export function StorageOAuthSettings() {
  const { language } = useLanguage();
  const [back, title, intro, retry, loading, encryption, scope, operator, loadError] = storageSettingsCopy[language];
  const [data, setData] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setError(''); setData(null);
    void fetch('/api/operator/storage-apps', { headers: voiceHeaders(), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok) setData(body);
        else setError(storageSettingsError(language, response.status, body.error, loadError));
      })
      .catch(() => { if (!controller.signal.aborted) setError(loadError); });
    return () => controller.abort();
  }, [reload, language, loadError]);
  return <main className="mx-auto max-w-3xl space-y-5 pb-10">
    <Link className="text-primary underline" to="/dashboard/settings">{back}</Link>
    <h1 className="text-2xl font-semibold">{title}</h1>
    <p className="text-muted-foreground">{intro}</p>
    {error && <div role="alert"><p>{error}</p><Button variant="outline" onClick={() => setReload(value => value + 1)}>{retry}</Button></div>}
    {!data && !error && <p role="status">{loading}</p>}
    {data && !data.encryption_ready && <p role="alert">{encryption}</p>}
    {data && <GoogleDriveReaderSettings />}
    {data?.items.map(app => <AppForm key={app.provider} app={app} enabled={data.encryption_ready} onSaved={setData} />)}
    <p className="text-sm text-muted-foreground">{scope}</p>
    <Link className="text-primary underline" to="/dashboard/operator">{operator}</Link>
  </main>;
}
