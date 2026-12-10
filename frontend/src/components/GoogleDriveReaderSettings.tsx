import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { driveReaderSettingsCopy } from '@/i18n/driveReaderSettingsCopy';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useContext, useEffect, useRef, useState } from 'react';
import { diskRequest } from './DiskImportPanel.logic';
export function GoogleDriveReaderSettings() {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [title, intro, accounts, email, key, tooLarge, saved, save, saveError, loadError] = driveReaderSettingsCopy[language];
  const keyInput = useRef<HTMLInputElement>(null);
  const [settings, setSettings] = useState<{ configured: boolean; client_email: string; version: number } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<'load' | 'size' | 'save' | null>(null); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(false);
  useEffect(() => { const controller = new AbortController();
    void diskRequest('/google-reader', undefined, controller.signal).then(setSettings).catch(() => { if (!controller.signal.aborted) setError('load'); });
    return () => controller.abort();
  }, []);
  return <section className="space-y-3 rounded-lg border bg-card p-5">
    <h2 className="text-lg font-semibold">{title}</h2>
    <p className="text-sm text-muted-foreground">{intro}</p>
    <a className="text-primary underline" href="https://console.cloud.google.com/iam-admin/serviceaccounts" target="_blank" rel="noreferrer">{accounts}</a>
    {settings?.configured && <Input aria-label={email} readOnly value={settings.client_email} />}
    <label className="block">{key}<Input ref={keyInput} type="file" accept="application/json,.json" disabled={busy} onChange={event => setFile(event.target.files?.[0] || null)} /></label>
    {error && <p role="alert" className="text-destructive">{error === 'size' ? tooLarge : error === 'load' ? loadError : saveError}</p>}{notice && <p role="status">{saved}</p>}
    <Button disabled={!file || !settings || busy} onClick={async () => {
      if (!file || !settings) return;
      setNotice(false);
      setError(null);
      if (file.size > 12000) {
        setError('size');
        return;
      }
      setBusy(true);
      try {
        const credentials = JSON.parse(await file.text());
        setSettings(await diskRequest('/google-reader', { credentials, version: settings.version })); setFile(null); if (keyInput.current) keyInput.current.value = ''; setNotice(true);
      } catch { setError('save'); }
      finally { setBusy(false); }
    }}>{save}</Button>
  </section>;
}
