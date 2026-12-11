import { useEffect, useState } from 'react';
import { newAuth } from '@/lib/auth_new';
import { featureFlags } from '@/config/featureFlags';

type Preference = { enabled: boolean; maps_enabled: boolean };

const copyByLanguage = {
  ru: {
    settings: 'Подсказки', enabled: 'Показывать подсказки LocalOS',
    maps: 'Показывать подсказки в Картах',
    preferences: 'Личные настройки действуют на всех устройствах. Статусы поручений остаются доступны.',
    fail: 'Не удалось сохранить настройки. Попробуйте ещё раз.',
  },
  en: {
    settings: 'Suggestions', enabled: 'Show LocalOS suggestions',
    maps: 'Show Maps suggestions',
    preferences: 'Personal settings apply on all devices. Request statuses remain available.',
    fail: 'Could not save your settings. Try again.',
  },
};

export function MapHintSettings({ preference, busy, error, ru, onChange }: {
  preference: Preference; busy: boolean; error: boolean; ru: boolean; onChange: (value: Partial<Preference>) => void;
}) {
  const copy = ru ? copyByLanguage.ru : copyByLanguage.en;
  return <section id="map-hints" className="rounded-2xl border border-border bg-card px-5 py-4 font-normal sm:px-6" aria-labelledby="map-hints-heading">
    <h2 id="map-hints-heading" className="text-lg font-normal">{copy.settings}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{copy.preferences}</p>
    <label className="mt-2 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={preference.enabled} disabled={busy} onChange={event => onChange({ enabled: event.target.checked })} />{copy.enabled}</label>
    <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={preference.maps_enabled} disabled={busy || !preference.enabled} onChange={event => onChange({ maps_enabled: event.target.checked })} />{copy.maps}</label>
    {error && <p role="alert" className="text-sm text-destructive">{copy.fail}</p>}
  </section>;
}

export function AccountMapHintSettings({ ru, jump, businessId }: { ru: boolean; jump: boolean; businessId?: string | null }) {
  const mapsEndpoint = '/operator/today/map-hints';
  const preferredEndpoint = featureFlags.funnelHints && businessId
    ? '/operator/funnel-hints/preferences?' + new URLSearchParams({ business_id: businessId })
    : mapsEndpoint;
  const [endpoint, setEndpoint] = useState(mapsEndpoint);
  const [preference, setPreference] = useState<Preference | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      for (const url of new Set([preferredEndpoint, mapsEndpoint])) {
        try {
          const result: { preferences?: Preference } = await newAuth.makeRequest(url, { signal: controller.signal });
          if (controller.signal.aborted) return;
          if (result?.preferences) {
            setEndpoint(url);
            setPreference(result.preferences);
            return;
          }
        } catch {
          if (controller.signal.aborted) return;
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [preferredEndpoint]);
  useEffect(() => {
    if (preference && jump) document.getElementById('map-hints')?.scrollIntoView?.({ block: 'nearest' });
  }, [preference, jump]);
  async function change(value: Partial<Preference>) {
    if (busy || !preference) return;
    const previous = preference;
    setPreference({ ...previous, ...value });
    setBusy(true);
    setError(false);
    try {
      const result: { preferences: Preference } = await newAuth.makeRequest(endpoint, { method: 'POST', body: JSON.stringify(value) });
      setPreference(result.preferences);
    } catch {
      setPreference(previous);
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return preference ? <MapHintSettings preference={preference} busy={busy} error={error} ru={ru} onChange={value => void change(value)} /> : null;
}
