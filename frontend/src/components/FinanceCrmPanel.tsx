import { financeCrmProviderCopy } from '@/i18n/financeCrmProviderCopy';
import { financeCrmErrorCopy } from '@/i18n/financeCrmErrorCopy';
import { financeCrmPreviewCopy } from '@/i18n/financeCrmPreviewCopy';
import { financeImportPreviewCopy, financeImportResultCopy } from '@/i18n/miniAppFinanceImportCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { financeCrmConnectionMessages, financeCrmPanelCopy, financeCrmSyncCopy } from '@/i18n/financeCrmSyncCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { financeCrmCredentialsCopy } from '@/i18n/financeCrmRequestCopy';
import { browserBearerToken } from '@/lib/browserSessionFetch';
import React, { useCallback, useEffect, useState } from 'react';
import { Cable, CheckCircle2, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type FinanceCrmPanelProps = {
  currentBusinessId?: string | null;
  onSynced?: () => void;
  surface?: 'section' | 'embedded';
  providerFilter?: string[];
  requestHeaders?: () => Record<string, string>;
};

type CrmConnection = {
  provider: string;
  status: string;
  display_name?: string;
  last_sync_at?: string | null;
  sync_status?: string | null;
  error_log?: Array<Record<string, unknown>>;
};

type CrmProvider = {
  provider: string;
  label: string;
  status: string;
  description: string;
  requires_auth: boolean;
  docs_url?: string;
  api_base_url?: string;
  required_auth_fields?: string[];
  required_settings_fields?: string[];
  capabilities?: string[];
  notes?: string[];
  connection?: CrmConnection | null;
};

type CrmCredentials = {
  partner_token?: string;
  user_token?: string;
  location_id?: string;
};

type CrmPreview = {
  provider: string;
  preview_token?: string;
  period?: {
    start_date?: string;
    end_date?: string;
  };
  will_write: boolean;
  dataset_counts: Record<string, number>;
  normalized_counts: Record<string, number>;
  rows_total: number;
  valid_rows: number;
  failed_rows: number;
  preview_rows?: Array<Record<string, unknown>>;
  errors?: Array<{ row?: number; errors?: string[] }>;
};

export const FinanceCrmPanel: React.FC<FinanceCrmPanelProps> = ({ currentBusinessId, onSynced, surface = 'section', providerFilter, requestHeaders }) => {
  const { language } = useLanguage();
  const [locationLabel, partnerLabel, userLabel, partnerHint, userHint, connect, reconnect] = financeCrmCredentialsCopy[language];
  const [statusLabel, connectionLabel, syncLabel, lastRun, none, never,
    connectedLabel, available, previewReadyLabel, previewFailed, completed, partial, failed,
    checkData, confirmImport, importHint] = financeCrmSyncCopy[language];
  const statusNames: Record<string, string> = {
    connected: connectedLabel, available, never_synced: never, preview_ok: previewReadyLabel,
    preview_failed: previewFailed, completed, completed_with_errors: partial, failed,
  };
  const [loadError, connectError, previewError, syncError, networkError, recheck] = financeCrmErrorCopy[language];
  const [embeddedTitle, embeddedIntro, panelTitle, panelIntro, docs, refresh] = financeCrmPanelCopy[language];
  const [demoDescription, credentialsDescription, yclientsNote, altegioNote, schedules, analytics] = financeCrmProviderCopy[language];
  const [, , , , , , , appointments, payments, clients, services, staff, workplaces] = financeCrmPreviewCopy[language];
  const capabilityLabels: Record<string, string> = { appointments, payments, clients, services, staff, workplaces, schedules, analytics };
  const [providers, setProviders] = useState<CrmProvider[]>([]);
  const [loading, setLoading] = useState(false);
  const [runningProvider, setRunningProvider] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<Record<string, CrmCredentials>>({});
  const [previews, setPreviews] = useState<Record<string, CrmPreview>>({});

  const token = browserBearerToken();
  const auth = useCallback(() => requestHeaders ? requestHeaders() : { Authorization: `Bearer ${token}` }, [requestHeaders, token]);

  const loadProviders = useCallback(async () => {
    if (!currentBusinessId) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/finance/crm/providers?business_id=${currentBusinessId}`, {
        headers: auth(),
      });
      const data = await response.json();
      if (!data.success) {
        setMessage((language === 'ru' && data.error) || loadError);
        return;
      }
      setProviders(data.providers || []);
    } catch (error) {
      setMessage(networkError);
    } finally {
      setLoading(false);
    }
  }, [currentBusinessId, auth, language, loadError, networkError]);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  const updateCredential = (provider: string, key: keyof CrmCredentials, value: string) => {
    setCredentials((current) => ({
      ...current,
      [provider]: {
        ...(current[provider] || {}),
        [key]: value,
      },
    }));
  };

  const connectProvider = async (provider: CrmProvider) => {
    if (!currentBusinessId) return;
    setRunningProvider(provider.provider);
    setMessage(null);
    const providerCredentials = credentials[provider.provider] || {};
    if (provider.requires_auth) {
      const missing = [];
      if (!providerCredentials.partner_token) missing.push(partnerLabel);
      if (!providerCredentials.user_token) missing.push(userLabel);
      if (!providerCredentials.location_id) missing.push(locationLabel);
      if (missing.length) {
        setMessage(financeCrmConnectionMessages[language][0].replace('{provider}', () => provider.label).replace('{fields}', () => missing.join(', ')));
        setRunningProvider(null);
        return;
      }
    }
    try {
      const response = await fetch('/api/finance/crm/connect', {
        method: 'POST',
        headers: {
          ...auth(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          business_id: currentBusinessId,
          provider: provider.provider,
          display_name: provider.label,
          auth_data: provider.requires_auth ? {
            partner_token: providerCredentials.partner_token,
            user_token: providerCredentials.user_token,
            api_base_url: provider.api_base_url,
          } : {},
          settings: provider.requires_auth ? {
            location_id: providerCredentials.location_id,
          } : {},
        }),
      });
      const data = await response.json();
      if (!data.success) {
        setMessage((language === 'ru' && data.error) || connectError);
        return;
      }
      setMessage(financeCrmConnectionMessages[language][1].replace('{provider}', () => provider.label));
      await loadProviders();
    } catch (error) {
      setMessage(networkError);
    } finally {
      setRunningProvider(null);
    }
  };

  const syncProvider = async (provider: string) => {
    if (!currentBusinessId) return;
    const preview = previews[provider];
    if (!preview?.preview_token) {
      setMessage(recheck);
      return;
    }
    setRunningProvider(provider);
    setMessage(null);
    try {
      const response = await fetch('/api/finance/crm/sync', {
        method: 'POST',
        headers: {
          ...auth(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          business_id: currentBusinessId,
          provider,
          confirm_preview_token: preview.preview_token,
          period_start: preview.period?.start_date,
          period_end: preview.period?.end_date,
        }),
      });
      const data = await response.json();
      if (!data.success) {
        setMessage(data.requires_preview ? recheck : (language === 'ru' && data.error) || syncError);
        if (data.requires_preview) {
          setPreviews((current) => {
            const next = { ...current };
            delete next[provider];
            return next;
          });
        }
        return;
      }
      const number = localizedNumberFormat(language);
      setMessage(financeImportResultCopy[language][4]
        .replace('{imported}', number.format(data.rows_imported ?? 0))
        .replace('{skipped}', number.format(data.rows_skipped ?? 0))
        .replace('{failed}', number.format(data.rows_failed ?? 0)));
      await loadProviders();
      if (onSynced) onSynced();
    } catch (error) {
      setMessage(networkError);
    } finally {
      setRunningProvider(null);
    }
  };

  const previewProvider = async (provider: string) => {
    if (!currentBusinessId) return;
    setRunningProvider(provider);
    setMessage(null);
    try {
      const response = await fetch('/api/finance/crm/preview', {
        method: 'POST',
        headers: {
          ...auth(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ business_id: currentBusinessId, provider, sample_limit: 5 }),
      });
      const data = await response.json();
      if (!data.success) {
        setMessage((language === 'ru' && data.error) || previewError);
        return;
      }
      setPreviews((current) => ({ ...current, [provider]: data }));
      const [title] = financeCrmPreviewCopy[language];
      const [, , , , valid, errors] = financeImportPreviewCopy[language];
      const number = localizedNumberFormat(language);
      setMessage(`${title} · ${valid}: ${number.format(data.valid_rows)} · ${errors}: ${number.format(data.failed_rows)}`);
      await loadProviders();
    } catch (error) {
      setMessage(networkError);
    } finally {
      setRunningProvider(null);
    }
  };

  const content = (
    <>
      {message ? (
        <div className="mb-4 rounded-2xl bg-muted px-4 py-3 text-sm text-foreground ring-1 ring-border">
          {message}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {providers.filter((provider) => !providerFilter?.length || providerFilter.includes(provider.provider)).map((provider) => {
          const notes = provider.provider === 'yclients' ? [yclientsNote]
            : provider.provider === 'altegio' ? [altegioNote] : provider.notes;
          const description = provider.provider === 'mock_demo' ? demoDescription
            : provider.provider === 'yclients' || provider.provider === 'altegio' ? credentialsDescription : provider.description;
          const connected = provider.connection?.status === 'connected';
          const running = runningProvider === provider.provider;
          const previewReady = Boolean(previews[provider.provider]?.preview_token);
          return (
            <Card key={provider.provider} className="border-border shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3 text-base">
                  <span className="flex items-center gap-2">
                    <Cable className="h-4 w-4 text-muted-foreground" />
                    {provider.label}
                  </span>
                  <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', connected ? 'bg-emerald-50 text-emerald-700' : provider.status === 'available' ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-muted-foreground')}>
                    {connected ? connectedLabel : statusNames[provider.status] || provider.status}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p className="leading-6 text-muted-foreground">{description}</p>
                {provider.docs_url ? (
                  <a
                    href={provider.docs_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900"
                  >
                    {docs}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
                {provider.capabilities?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {provider.capabilities.map((capability) => (
                      <span key={capability} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        {capabilityLabels[capability] || capability}
                      </span>
                    ))}
                  </div>
                ) : null}
                {provider.requires_auth && !connected ? (
                  <div className="space-y-3 rounded-2xl bg-muted p-3 ring-1 ring-border">
                    <div className="grid gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor={`${provider.provider}-location`}>{locationLabel}</Label>
                        <Input
                          id={`${provider.provider}-location`}
                          value={credentials[provider.provider]?.location_id || ''}
                          onChange={(event) => updateCredential(provider.provider, 'location_id', event.target.value)}
                          placeholder="123456"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${provider.provider}-partner`}>{partnerLabel}</Label>
                        <Input
                          id={`${provider.provider}-partner`}
                          type="password"
                          value={credentials[provider.provider]?.partner_token || ''}
                          onChange={(event) => updateCredential(provider.provider, 'partner_token', event.target.value)}
                          placeholder={partnerHint}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${provider.provider}-user`}>{userLabel}</Label>
                        <Input
                          id={`${provider.provider}-user`}
                          type="password"
                          value={credentials[provider.provider]?.user_token || ''}
                          onChange={(event) => updateCredential(provider.provider, 'user_token', event.target.value)}
                          placeholder={userHint}
                        />
                      </div>
                    </div>
                    {notes?.length ? (
                      <div className="space-y-1 text-xs leading-5 text-muted-foreground">
                        {notes.map((note) => (
                          <div key={note}>{note}</div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <div className="rounded-2xl bg-muted p-3 text-foreground">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    {connected ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <ShieldCheck className="h-4 w-4 text-muted-foreground" />}
                    {statusLabel}
                  </div>
                  <div className="mt-2 space-y-1">
                    <div>{connectionLabel}: {statusNames[provider.connection?.status || ''] || provider.connection?.status || none}</div>
                    <div>{syncLabel}: {statusNames[provider.connection?.sync_status || ''] || provider.connection?.sync_status || never}</div>
                    <div>{lastRun}: {provider.connection?.last_sync_at || none}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={connected ? 'outline' : 'default'}
                    disabled={provider.status !== 'available' || running || !currentBusinessId}
                    onClick={() => connectProvider(provider)}
                  >
                    {connected ? reconnect : connect}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!connected || running || !currentBusinessId}
                    onClick={() => previewProvider(provider.provider)}
                    className="gap-2"
                  >
                    <RefreshCw className={cn('h-4 w-4', running ? 'animate-spin' : '')} />
                    {checkData}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!connected || running || !currentBusinessId || !previewReady}
                    onClick={() => syncProvider(provider.provider)}
                    className="gap-2"
                  >
                    <RefreshCw className={cn('h-4 w-4', running ? 'animate-spin' : '')} />
                    {confirmImport}
                  </Button>
                </div>
                {connected && !previewReady ? (
                  <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 ring-1 ring-amber-100">
                    {importHint}
                  </div>
                ) : null}
                {previews[provider.provider] ? (
                  <CrmPreviewSummary preview={previews[provider.provider]} />
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );

  if (surface === 'embedded') {
    return (
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-muted/70 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-foreground">{embeddedTitle}</h3>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">
              {embeddedIntro}
            </p>
          </div>
          <Button variant="outline" onClick={loadProviders} disabled={loading || !currentBusinessId} className="gap-2">
            <RefreshCw className={cn('h-4 w-4', loading ? 'animate-spin' : '')} />
            {refresh}
          </Button>
        </div>
        {content}
      </div>
    );
  }

  return (
    <DashboardSection
      title={panelTitle}
      description={panelIntro}
      actions={
        <Button variant="outline" onClick={loadProviders} disabled={loading || !currentBusinessId} className="gap-2">
          <RefreshCw className={cn('h-4 w-4', loading ? 'animate-spin' : '')} />
          {refresh}
        </Button>
      }
    >
      {content}
    </DashboardSection>
  );
};

const CrmPreviewSummary: React.FC<{ preview: CrmPreview }> = ({ preview }) => {
  const { language } = useLanguage();
  const [title, ready, writes, checking, received, recognized, rowLabel,
    appointments, payments, clients, services, staff, workplaces, entries] = financeCrmPreviewCopy[language];
  const [, , , total, valid, errors] = financeImportPreviewCopy[language];
  const number = localizedNumberFormat(language);
  const datasetLabels = { appointments, payments, clients, services, staff, workplaces };
  const normalizedLabels = { entry: entries, service: services, staff, workplace: workplaces };
  return (
  <div className="space-y-3 rounded-2xl border border-sky-100 bg-sky-50/70 p-3 text-foreground">
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
      <div className="font-medium text-foreground">{title}</div>
      <div className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-700">
        {preview.preview_token ? ready : preview.will_write ? writes : checking}
      </div>
    </div>
    <div className="grid gap-2 sm:grid-cols-3">
      <PreviewMetric label={total} value={number.format(preview.rows_total)} />
      <PreviewMetric label={valid} value={number.format(preview.valid_rows)} />
      <PreviewMetric label={errors} value={number.format(preview.failed_rows)} tone={preview.failed_rows > 0 ? 'warning' : 'default'} />
    </div>
    <div className="grid gap-3 lg:grid-cols-2">
      <PreviewCounts title={received} counts={preview.dataset_counts} labels={datasetLabels} format={number.format} />
      <PreviewCounts title={recognized} counts={preview.normalized_counts} labels={normalizedLabels} format={number.format} />
    </div>
    {preview.errors?.length ? (
      <div className="rounded-xl bg-background p-3 text-xs leading-5 text-rose-700 ring-1 ring-rose-100">
        {preview.errors.slice(0, 3).map((error, index) => (
          <div key={`${error.row || 'row'}-${index}`}>
            {rowLabel} {error.row ? number.format(error.row) : '?'}: {(error.errors || []).join(', ')}
          </div>
        ))}
      </div>
    ) : null}
  </div>
);
};

const PreviewMetric: React.FC<{ label: string; value: string; tone?: 'default' | 'warning' }> = ({ label, value, tone = 'default' }) => (
  <div className={cn('rounded-xl bg-background px-3 py-2 ring-1', tone === 'warning' ? 'ring-amber-200' : 'ring-sky-100')}>
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className="text-lg font-semibold text-foreground">{value}</div>
  </div>
);

const PreviewCounts: React.FC<{ title: string; counts: Record<string, number>; labels: Record<string, string>; format: (value: number) => string }> = ({ title, counts, labels, format }) => (
  <div className="rounded-xl bg-background p-3 ring-1 ring-sky-100">
    <div className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</div>
    <div className="space-y-1">
      {Object.entries(counts || {}).map(([key, value]) => (
        <div key={key} className="flex items-center justify-between gap-3 text-xs">
          <span>{labels[key] || key}</span>
          <span className="font-semibold text-foreground">{format(value)}</span>
        </div>
      ))}
    </div>
  </div>
);

export default FinanceCrmPanel;
