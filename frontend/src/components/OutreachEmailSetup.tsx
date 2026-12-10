import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Mail, Plus, RefreshCw, ShieldCheck, Unplug } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { outreachMailboxFeedback } from '@/i18n/outreachMailboxFeedback';
import { outreachMailboxRecovery } from '@/i18n/outreachMailboxRecovery';
import { outreachMailboxFormCopy } from '@/i18n/outreachMailboxFormCopy';
import { outreachMailboxCopy } from '@/i18n/outreachMailboxCopy';
import { newAuth } from '@/lib/auth_new';

import { RiderraTemplateSettings } from './RiderraTemplateSettings';


type SenderAccount = {
  id: string;
  channel?: string;
  sender_identity?: string | null;
  display_name?: string | null;
  status?: string;
  outreach_enabled?: boolean;
  reply_sync_enabled?: boolean;
  health_status?: string;
  health_score?: number;
  last_reply_sync_at?: string | null;
  reply_sync_error?: string | null;
};

type OutreachEmailSetupProps = {
  businessId?: string | null;
  scopeType?: 'business' | 'platform';
  compact?: boolean;
  onChanged?: () => void;
};

type MailboxForm = {
  email: string;
  display_name: string;
  username: string;
  password: string;
  smtp_host: string;
  smtp_port: string;
  smtp_security: 'ssl' | 'starttls';
  imap_host: string;
  imap_port: string;
  imap_security: 'ssl' | 'starttls';
};

type PreflightValidation = {
  formRevision: number;
  scopeKey: string;
};

const emptyForm: MailboxForm = {
  email: '',
  display_name: '',
  username: '',
  password: '',
  smtp_host: '',
  smtp_port: '465',
  smtp_security: 'ssl',
  imap_host: '',
  imap_port: '993',
  imap_security: 'ssl',
};

const failureStageCopy = new Map([
  ['smtp_connect', 'подключение к SMTP'],
  ['smtp_auth', 'вход в SMTP'],
  ['imap_connect', 'подключение к IMAP'],
  ['imap_auth', 'вход в IMAP'],
  ['imap_folder', 'проверка папки входящих'],
]);

const providerReasonCopy = new Map([
  ['authentication_rejected', 'провайдер отклонил вход'],
  ['connection_failed', 'не удалось подключиться'],
  ['connection_timeout', 'время подключения истекло'],
  ['dns_unresolvable', 'адрес сервера не найден'],
  ['folder_unavailable', 'папка входящих недоступна'],
  ['host_not_public', 'укажите публичный почтовый сервер'],
  ['provider_rejected', 'провайдер отклонил запрос'],
  ['temporarily_unavailable', 'сервис временно недоступен'],
  ['tls_failed', 'не удалось установить защищённое соединение'],
]);

const mailboxFailure = (requestError: unknown, fallback: string, language: Language) => {
  const details = typeof requestError === 'object' && requestError !== null
    ? Reflect.get(requestError, 'details')
    : null;
  const body = typeof details === 'object' && details !== null ? details : null;
  const errorValue = body ? Reflect.get(body, 'error') : null;
  const nextActionValue = body ? Reflect.get(body, 'next_action') : null;
  const stageValue = body ? Reflect.get(body, 'stage') : null;
  const statusValue = body ? Reflect.get(body, 'provider_status') : null;
  const reasonValue = body ? Reflect.get(body, 'provider_reason') : null;
  const stage = typeof stageValue === 'string' && failureStageCopy.has(stageValue) ? stageValue : '';
  const reason = typeof reasonValue === 'string' && providerReasonCopy.has(reasonValue) ? reasonValue : '';
  const status = typeof statusValue === 'number' && statusValue >= 100 && statusValue <= 599 ? statusValue : null;
  if (language !== 'ru') {
    const [server, credentials, inbox] = outreachMailboxRecovery[language];
    const transportFailure = ['connection_failed', 'connection_timeout', 'tls_failed'].includes(reason);
    let nextAction = '';
    if (stage === 'imap_folder') {
      nextAction = inbox;
    } else if (stage.endsWith('_connect') || (stage.endsWith('_auth') && transportFailure)) {
      nextAction = server.replace('{protocol}', stage.startsWith('smtp_') ? 'SMTP' : 'IMAP');
    } else if (stage.endsWith('_auth')) {
      nextAction = credentials;
    }
    return { message: fallback, nextAction, technical: [stage, status, reason].filter(Boolean).join(' · ') };
  }
  const technical = [
    typeof stageValue === 'string' ? failureStageCopy.get(stageValue) : null,
    status === null ? null : `код ${status}`,
    typeof reasonValue === 'string' ? providerReasonCopy.get(reasonValue) : null,
  ].filter(Boolean).join(' · ');
  return {
    message: typeof errorValue === 'string' && errorValue.trim()
      ? errorValue
      : requestError instanceof Error ? requestError.message : fallback,
    nextAction: typeof nextActionValue === 'string' ? nextActionValue.trim() : '',
    technical,
  };
};

const accountStatusCopy = (account: SenderAccount, language: Language) => {
  const [, [disconnected, paused, checkReplies, viewOnly, ready]] = outreachMailboxCopy[language];
  if (account.status !== 'connected') return disconnected;
  if (account.health_status === 'blocked' || account.health_status === 'paused') return paused;
  if (account.reply_sync_error) return checkReplies;
  if (!account.outreach_enabled) return viewOnly;
  return ready;
};

export const OutreachEmailSetup = ({
  businessId = null,
  scopeType = 'business',
  compact = false,
  onChanged,
}: OutreachEmailSetupProps) => {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [
    [title, hint, loadingText, health, check, permission, permissionHint, replies, repliesHint, disconnectLabel, addAnother],
    [, paused, , , , healthy, degraded, blocked, unknown],
    [checkedNotice, enabledNotice, disabledNotice, disconnectedNotice, confirmDisconnect,
      checkFailed, permissionUnchanged, permissionError, notDisconnected, disconnectError],
  ] = outreachMailboxCopy[language];
  const [loadFailed, verified, connected, connectedWithoutSending, connectFailed, actionFailed,
    nextStep, technicalDetails] = outreachMailboxFeedback[language];
  const [currentSender, cancel, senderEmail, senderName, nameExample, login, loginHint, password,
    passwordHint, servers, smtp, imap, port, security, allow, allowHint, connectLabel] = outreachMailboxFormCopy[language];
  const [beforeCurrentSender, afterCurrentSender] = currentSender.split('{email}');
  const numberFormat = localizedNumberFormat(language);
  const healthLabels = new Map([
    ['healthy', healthy], ['degraded', degraded], ['blocked', blocked], ['paused', paused],
  ]);
  const [accounts, setAccounts] = useState<SenderAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [errorTitle, setErrorTitle] = useState('');
  const [errorNextAction, setErrorNextAction] = useState('');
  const [errorTechnical, setErrorTechnical] = useState('');
  const [form, setForm] = useState<MailboxForm>(emptyForm);
  const [preflightValidation, setPreflightValidation] = useState<PreflightValidation | null>(null);
  const [enableOutreachOnConnect, setEnableOutreachOnConnect] = useState(false);
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [serverDetailsOpen, setServerDetailsOpen] = useState(false);
  const formRevisionRef = useRef(0);
  const requestVersionRef = useRef(0);
  const accountsRequestVersionRef = useRef(0);
  const scopeKey = `${scopeType}:${businessId || ''}`;
  const scopeKeyRef = useRef(scopeKey);
  scopeKeyRef.current = scopeKey;
  const preflightReady = preflightValidation?.scopeKey === scopeKey
    && preflightValidation.formRevision === formRevisionRef.current;

  const loadAccounts = useCallback(async () => {
    const requestVersion = ++accountsRequestVersionRef.current;
    const requestedScopeKey = scopeKey;
    if (scopeType === 'business' && !businessId) {
      setAccounts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
    try {
      const query = new URLSearchParams({ scope_type: scopeType });
      if (businessId) query.set('business_id', businessId);
      const payload = await newAuth.makeRequest(`/outreach/sender-accounts?${query.toString()}`);
      if (requestVersion !== accountsRequestVersionRef.current || requestedScopeKey !== scopeKeyRef.current) return;
      const nextAccounts = Array.isArray(payload?.sender_accounts) ? payload.sender_accounts : [];
      setAccounts(nextAccounts.filter((item: SenderAccount) => item.channel === 'email'));
    } catch (requestError) {
      if (requestVersion !== accountsRequestVersionRef.current || requestedScopeKey !== scopeKeyRef.current) return;
      setErrorTitle(loadFailed);
      setError(language === 'ru' && requestError instanceof Error ? requestError.message : loadFailed);
    } finally {
      if (requestVersion === accountsRequestVersionRef.current && requestedScopeKey === scopeKeyRef.current) {
        setLoading(false);
      }
    }
  }, [businessId, language, loadFailed, scopeKey, scopeType]);

  useEffect(() => {
    requestVersionRef.current += 1;
    accountsRequestVersionRef.current += 1;
    formRevisionRef.current += 1;
    setAccounts([]);
    setBusy('');
    setNotice('');
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
    setForm(emptyForm);
    setPreflightValidation(null);
    setEnableOutreachOnConnect(false);
    setShowConnectForm(false);
    setServerDetailsOpen(false);
  }, [scopeKey]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const account = accounts.find((item) => item.status === 'connected') || accounts[0] || null;

  const showFailure = (title: string, requestError: unknown, fallback: string) => {
    const failure = mailboxFailure(requestError, fallback, language);
    setErrorTitle(title);
    setError(failure.message);
    setErrorNextAction(failure.nextAction);
    setErrorTechnical(failure.technical);
  };

  const updateField = (key: keyof MailboxForm, value: string) => {
    formRevisionRef.current += 1;
    requestVersionRef.current += 1;
    setForm((current) => ({ ...current, [key]: value }));
    setPreflightValidation(null);
    setBusy((current) => current === 'preflight-new' ? '' : current);
    setNotice('');
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
  };

  const mailboxPayload = () => ({
    ...form,
    username: form.username.trim() || form.email.trim(),
    smtp_port: Number(form.smtp_port),
    imap_port: Number(form.imap_port),
  });

  const runNewPreflight = async () => {
    const requestVersion = ++requestVersionRef.current;
    const requestedFormRevision = formRevisionRef.current;
    const requestedScopeKey = scopeKey;
    setBusy('preflight-new');
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
    setNotice('');
    try {
      await newAuth.makeRequest('/outreach/sender-accounts/email/preflight', {
        method: 'POST',
        body: JSON.stringify({
          scope_type: scopeType,
          business_id: businessId,
          mailbox: mailboxPayload(),
        }),
      });
      if (
        requestVersion !== requestVersionRef.current
        || requestedFormRevision !== formRevisionRef.current
        || requestedScopeKey !== scopeKeyRef.current
      ) return;
      setPreflightValidation({ formRevision: requestedFormRevision, scopeKey: requestedScopeKey });
      setNotice(verified);
    } catch (requestError) {
      if (requestVersion !== requestVersionRef.current || requestedScopeKey !== scopeKeyRef.current) return;
      setPreflightValidation(null);
      showFailure(checkFailed, requestError, language === 'ru' ? 'Не удалось проверить почту' : checkFailed);
    } finally {
      if (requestVersion === requestVersionRef.current && requestedScopeKey === scopeKeyRef.current) setBusy('');
    }
  };

  const connect = async () => {
    if (
      !preflightReady
      || preflightValidation?.formRevision !== formRevisionRef.current
      || preflightValidation?.scopeKey !== scopeKeyRef.current
    ) return;
    const requestVersion = ++requestVersionRef.current;
    const requestedScopeKey = scopeKey;
    setBusy('connect');
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
    setNotice('');
    try {
      await newAuth.makeRequest('/outreach/sender-accounts/email', {
        method: 'POST',
        body: JSON.stringify({
          scope_type: scopeType,
          business_id: businessId,
          outreach_enabled: enableOutreachOnConnect,
          mailbox: mailboxPayload(),
        }),
      });
      if (requestVersion !== requestVersionRef.current || requestedScopeKey !== scopeKeyRef.current) return;
      setForm(emptyForm);
      formRevisionRef.current += 1;
      setPreflightValidation(null);
      setEnableOutreachOnConnect(false);
      setShowConnectForm(false);
      setServerDetailsOpen(false);
      setNotice(enableOutreachOnConnect ? connected : connectedWithoutSending);
      await loadAccounts();
      onChanged?.();
    } catch (requestError) {
      if (requestVersion !== requestVersionRef.current || requestedScopeKey !== scopeKeyRef.current) return;
      showFailure(connectFailed, requestError, language === 'ru' ? 'Не удалось подключить email' : connectFailed);
    } finally {
      if (requestVersion === requestVersionRef.current && requestedScopeKey === scopeKeyRef.current) setBusy('');
    }
  };

  const preflightExisting = async () => {
    if (!account) return;
    setBusy('preflight-existing');
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
    setNotice('');
    try {
      await newAuth.makeRequest(`/outreach/sender-accounts/${encodeURIComponent(account.id)}/preflight`, {
        method: 'POST',
      });
      setNotice(checkedNotice);
      await loadAccounts();
    } catch (requestError) {
      showFailure(checkFailed, requestError, checkFailed);
    } finally {
      setBusy('');
    }
  };

  const changePermission = async (enabled: boolean) => {
    if (!account) return;
    setBusy('permission');
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
    setNotice('');
    try {
      await newAuth.makeRequest(`/outreach/sender-accounts/${encodeURIComponent(account.id)}/permission`, {
        method: 'PATCH',
        body: JSON.stringify({ outreach_enabled: enabled }),
      });
      setNotice(enabled ? enabledNotice : disabledNotice);
      await loadAccounts();
      onChanged?.();
    } catch (requestError) {
      showFailure(permissionUnchanged, requestError, permissionError);
    } finally {
      setBusy('');
    }
  };

  const disconnect = async () => {
    if (!account || !window.confirm(confirmDisconnect)) return;
    setBusy('disconnect');
    setError('');
    setErrorTitle('');
    setErrorNextAction('');
    setErrorTechnical('');
    setNotice('');
    try {
      await newAuth.makeRequest(`/outreach/sender-accounts/${encodeURIComponent(account.id)}`, {
        method: 'DELETE',
      });
      setNotice(disconnectedNotice);
      await loadAccounts();
      onChanged?.();
    } catch (requestError) {
      showFailure(notDisconnected, requestError, disconnectError);
    } finally {
      setBusy('');
    }
  };

  return (
    <section className={compact ? 'space-y-4' : 'rounded-2xl bg-white p-5 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_1px_2px_-1px_rgba(15,23,42,0.06),0_2px_4px_rgba(15,23,42,0.04)]'}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-slate-700" />
            <h3 className="text-balance text-base font-semibold text-slate-950">{title}</h3>
          </div>
          <p className="mt-1 max-w-2xl text-pretty text-sm leading-6 text-slate-600">
            {hint}
          </p>
        </div>
        {account ? (
          <Badge variant="outline" className={account.outreach_enabled && !account.reply_sync_error
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-amber-200 bg-amber-50 text-amber-800'}>
            {accountStatusCopy(account, language)}
          </Badge>
        ) : null}
      </div>

      {loading ? (
        <div className="mt-4 flex min-h-11 items-center gap-2 text-sm text-slate-500">
          <RefreshCw className="h-4 w-4 animate-spin" /> {loadingText}
        </div>
      ) : account && !showConnectForm ? (
        <div className="mt-5 divide-y divide-slate-100">
          <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-semibold text-slate-950">{account.display_name || account.sender_identity}</div>
              {account.display_name ? <div className="mt-1 text-sm text-slate-500">{account.sender_identity}</div> : null}
              <div className="mt-2 text-xs text-slate-500">
                {health} · {healthLabels.get(account.health_status || 'healthy') ?? unknown} · <span className="tabular-nums">{numberFormat.format(account.health_score ?? 100)}/{numberFormat.format(100)}</span>
              </div>
            </div>
            <Button variant="outline" onClick={() => void preflightExisting()} disabled={Boolean(busy)} className="min-h-11">
              {busy === 'preflight-existing' ? <RefreshCw className="animate-spin" /> : <ShieldCheck />}
              {check}
            </Button>
          </div>

          <div className="flex items-start justify-between gap-4 py-4">
            <div>
              <Label htmlFor={`email-outreach-${account.id}`} className="text-sm font-semibold text-slate-900">{permission}</Label>
              <p className="mt-1 max-w-xl text-pretty text-sm leading-6 text-slate-600">
                {permissionHint}
              </p>
            </div>
            <Switch
              id={`email-outreach-${account.id}`}
              checked={Boolean(account.outreach_enabled)}
              disabled={Boolean(busy) || account.status !== 'connected'}
              onCheckedChange={(checked) => void changePermission(checked)}
              className="mt-1 shrink-0"
            />
          </div>

          <RiderraTemplateSettings
            businessId={businessId}
            scopeType={scopeType}
            senderAccountId={account.id}
            senderIdentity={account.sender_identity}
          />

          {account.reply_sync_error ? (
            <div className="flex gap-3 py-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">{replies}</div>
                <p className="mt-1 text-pretty leading-6">{repliesHint}</p>
              </div>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="ghost" onClick={() => void disconnect()} disabled={Boolean(busy)} className="min-h-10 px-3 text-slate-600 hover:text-rose-700">
              {busy === 'disconnect' ? <RefreshCw className="animate-spin" /> : <Unplug />}
              {disconnectLabel}
            </Button>
            <Button variant="outline" onClick={() => setShowConnectForm(true)} disabled={Boolean(busy)} className="min-h-11 active:scale-[0.96] transition-transform">
              <Plus />
              {addAnother}
            </Button>
          </div>
        </div>
      ) : (
        <fieldset disabled={busy === 'connect'} className="mt-5 min-w-0 space-y-4">
          {account ? (
            <div className="flex flex-col gap-3 rounded-xl bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-pretty text-sm leading-6 text-slate-700">
                {beforeCurrentSender}<bdi>{account.sender_identity}</bdi>{afterCurrentSender}
              </p>
              <Button variant="ghost" onClick={() => setShowConnectForm(false)} disabled={Boolean(busy)} className="min-h-10 shrink-0 px-3">
                {cancel}
              </Button>
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="outreach-email-address">{senderEmail}</Label>
              <Input id="outreach-email-address" type="email" value={form.email} onInput={(event) => updateField('email', event.currentTarget.value)} placeholder="founder@company.ru" className="mt-2 h-11" autoComplete="email" />
            </div>
            <div>
              <Label htmlFor="outreach-email-name">{senderName}</Label>
              <Input id="outreach-email-name" value={form.display_name} onInput={(event) => updateField('display_name', event.currentTarget.value)} placeholder={nameExample} className="mt-2 h-11" />
            </div>
            <div>
              <Label htmlFor="outreach-email-login">{login}</Label>
              <Input id="outreach-email-login" value={form.username} onInput={(event) => updateField('username', event.currentTarget.value)} placeholder={loginHint} className="mt-2 h-11" autoComplete="username" />
            </div>
            <div>
              <Label htmlFor="outreach-email-password">{password}</Label>
              <Input id="outreach-email-password" type="password" value={form.password} onInput={(event) => updateField('password', event.currentTarget.value)} placeholder={passwordHint} className="mt-2 h-11" autoComplete="new-password" />
            </div>
          </div>

          <details
            open={serverDetailsOpen}
            onToggle={(event) => setServerDetailsOpen(event.currentTarget.open)}
            className="rounded-xl bg-slate-50 px-4 py-3"
          >
            <summary className="flex min-h-10 cursor-pointer items-center text-sm font-semibold text-slate-800">{servers}</summary>
            <div className="grid gap-4 pt-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="outreach-smtp-host">{smtp}</Label>
                <Input id="outreach-smtp-host" value={form.smtp_host} onInput={(event) => updateField('smtp_host', event.currentTarget.value)} placeholder="smtp.provider.ru" className="mt-2 h-11 bg-white" />
              </div>
              <div className="grid grid-cols-[1fr_1.25fr] gap-2">
                <div>
                  <Label htmlFor="outreach-smtp-port">{port}</Label>
                  <Input id="outreach-smtp-port" inputMode="numeric" value={form.smtp_port} onInput={(event) => updateField('smtp_port', event.currentTarget.value)} className="mt-2 h-11 bg-white tabular-nums" />
                </div>
                <div>
                  <Label htmlFor="outreach-smtp-security">{security}</Label>
                  <select id="outreach-smtp-security" value={form.smtp_security} onChange={(event) => updateField('smtp_security', event.target.value)} className="mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                    <option value="ssl">SSL</option>
                    <option value="starttls">STARTTLS</option>
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="outreach-imap-host">{imap}</Label>
                <Input id="outreach-imap-host" value={form.imap_host} onInput={(event) => updateField('imap_host', event.currentTarget.value)} placeholder="imap.provider.ru" className="mt-2 h-11 bg-white" />
              </div>
              <div className="grid grid-cols-[1fr_1.25fr] gap-2">
                <div>
                  <Label htmlFor="outreach-imap-port">{port}</Label>
                  <Input id="outreach-imap-port" inputMode="numeric" value={form.imap_port} onInput={(event) => updateField('imap_port', event.currentTarget.value)} className="mt-2 h-11 bg-white tabular-nums" />
                </div>
                <div>
                  <Label htmlFor="outreach-imap-security">{security}</Label>
                  <select id="outreach-imap-security" value={form.imap_security} onChange={(event) => updateField('imap_security', event.target.value)} className="mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                    <option value="ssl">SSL</option>
                    <option value="starttls">STARTTLS</option>
                  </select>
                </div>
              </div>
            </div>
          </details>

          <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3">
            <Switch id="enable-email-outreach-on-connect" checked={enableOutreachOnConnect} onCheckedChange={setEnableOutreachOnConnect} className="mt-0.5 shrink-0" />
            <div>
              <Label htmlFor="enable-email-outreach-on-connect" className="font-semibold text-amber-950">{allow}</Label>
              <p className="mt-1 text-pretty text-sm leading-6 text-amber-900">{allowHint}</p>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="outline" onClick={() => void runNewPreflight()} disabled={Boolean(busy) || !form.email || !form.password || !form.smtp_host || !form.imap_host} className="min-h-11">
              {busy === 'preflight-new' ? <RefreshCw className="animate-spin" /> : <ShieldCheck />}
              {check}
            </Button>
            <Button onClick={() => void connect()} disabled={Boolean(busy) || !preflightReady} className="min-h-11 bg-slate-950 text-white hover:bg-slate-800">
              {busy === 'connect' ? <RefreshCw className="animate-spin" /> : <CheckCircle2 />}
              {connectLabel}
            </Button>
          </div>
        </fieldset>
      )}

      {notice ? <div aria-live="polite" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-pretty text-sm leading-6 text-emerald-900">{notice}</div> : null}
      {error ? (
        <div role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-pretty text-sm leading-6 text-rose-900">
          <div className="font-semibold">{errorTitle || actionFailed}</div>
          {error !== errorTitle ? <p className="mt-1">{error}</p> : null}
          {errorNextAction ? <p className="mt-2"><span className="font-semibold">{nextStep}</span> {errorNextAction}</p> : null}
          {errorTechnical ? <p className="mt-2 text-xs text-rose-700">{technicalDetails} <bdi>{errorTechnical}</bdi></p> : null}
        </div>
      ) : null}
    </section>
  );
};

export default OutreachEmailSetup;
