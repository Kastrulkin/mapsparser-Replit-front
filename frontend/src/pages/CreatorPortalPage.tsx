import { urlWithLanguage } from '@/i18n/languagePreference';
import { creatorAuthHeaderCopy, creatorJoinCopy, creatorLoginCopy } from '@/i18n/creatorLoginCopy';
import { loginCopyFor } from '@/i18n/loginCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { setPasswordCopy } from '@/i18n/setPasswordCopy';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type React from 'react';
import { BarChart3, Bell, Bot, BriefcaseBusiness, Check, CircleAlert, ExternalLink, Link2, Loader2, LogIn, MapPin, MessageSquareText, PauseCircle, Send, UserRound, X } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CreatorOnboardingWizard } from '@/features/influencers/CreatorOnboardingWizard';
import { cn } from '@/lib/utils';

const TOKEN_KEY = 'localos_creator_portal_token';
const apiBase = () => `${String(import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')}/creator-portal`;
const request = async (path: string, options: RequestInit = {}) => {
  const token = window.localStorage.getItem(TOKEN_KEY);
  const response = await fetch(`${apiBase()}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new Error(body.error || 'Не удалось выполнить действие.');
  return body;
};

type OfferTermsData = { service?: string; benefit?: string; reward?: string; result_condition?: string; barter?: boolean; compensation?: string; result_target?: number; reward_type?: string; reward_trigger?: string; money_amount?: number; currency?: string; required_deliverables_count?: number };
type OfferConstraints = { attribution?: { method?: string; promo_code?: string; destination_url?: string; window_days?: number; result_target?: number } };
type Offer = { id: string; status: string; title: string; goal?: string; business_name: string; city?: string; address?: string; offer?: OfferTermsData; updated_at?: string };
type Profile = { display_name: string; description?: string; home_city?: string; home_district?: string; primary_city?: string; primary_area?: string; phone?: string; travel_radius?: string; audience_size_band?: string; accepts_barter?: boolean; availability_text?: string; topics?: string[]; formats?: string[]; channels?: Array<{ platform: string; url?: string }> };
type Workspace = { account: { display_name: string; telegram_connected?: boolean; telegram_username?: string; notification_preferences?: { telegram?: boolean; email?: boolean }; paused_until?: string; paused_indefinitely?: boolean; excluded_categories?: string[] }; profile: Profile; offers: { new: Offer[]; active: Offer[]; finished: Offer[] }; onboarding_required?: boolean; city_options?: string[] };
type MeasurementCheckpoint = { checkpoint: string; status: string; due_at: string; completed_at?: string };
type Deliverable = { id: string; platform: string; deliverable_type: string; publication_url?: string; verification_status: string; tracking?: { tracked_url?: string; promo_code?: string; cta?: string }; measurement_checkpoints?: MeasurementCheckpoint[]; metrics?: Array<{ metric_date: string; views: number; reach: number; source_type: string }> };
type OfferDetail = Offer & { business_description?: string; formats?: string[]; geography?: { city?: string }; agreed_terms?: OfferTermsData; constraints?: OfferConstraints; offer_kind?: string; collaboration_id?: string; collaboration_status?: string; deliverables?: Deliverable[]; messages?: Array<{ id: string; sender_type: string; body_text: string; created_at: string }> };
type Tab = 'new' | 'active' | 'finished' | 'profile' | 'notifications';

const offerStatus: Record<string, string> = { available: 'Новое', interested: 'Вы откликнулись', needs_details: 'Детали запрошены', selected: 'Вас выбрал LocalOS', not_selected: 'Набор закрыт', expired: 'Истекло', draft: 'Новое', invited: 'Ждёт ответа', negotiating: 'Переговоры', agreed: 'Согласовано', awaiting_content: 'В работе', published: 'Опубликовано', measuring: 'Собираем результат', completed: 'Завершено', declined: 'Отклонено' };

const AuthCard = ({ children }: { children: React.ReactNode }) => {
  const { language } = useLanguage();
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-4 antialiased"><section className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_24px_70px_-38px_rgba(15,23,42,0.45)] sm:p-8"><div className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">LocalOS · {creatorAuthHeaderCopy[language][0]}</div>{children}</section></main>;
};

const OfferTerms = ({ offer }: { offer: OfferDetail }) => { const terms = offer.offer || offer.agreed_terms || {}; const geography = offer.geography || {}; const attribution = offer.constraints?.attribution || {}; const rewardType = terms.reward_type || (terms.barter === true || terms.benefit || terms.reward ? 'service' : 'money'); const rewardTrigger = terms.reward_trigger || 'result'; const methods: Record<string, string> = { promo_code: 'промокод', booking_question: 'вопрос при записи', tracked_link: 'отслеживаемая ссылка', manual: 'ручное подтверждение', publication_count: 'проверенные публикации' }; const attributionText = attribution.method ? [methods[attribution.method] || attribution.method, attribution.window_days ? `${attribution.window_days} дн.` : '', attribution.promo_code || ''].filter(Boolean).join(' · ') : ''; const rewardText = rewardType === 'money' ? [terms.money_amount, terms.currency || 'RUB'].filter(Boolean).join(' ') : terms.benefit || terms.reward; const conditionText = rewardTrigger === 'content' ? `Публикаций: ${terms.required_deliverables_count || 1}` : terms.result_condition; const rows = [['Что продвигаем', terms.service], ['Что получит автор', rewardText], ['За что', conditionText], ['Целевое количество', rewardTrigger === 'result' ? terms.result_target : null], ['Как считаем', attributionText], ['География', geography.city || offer.city], ['Форматы', (offer.formats || []).join(', ')]].filter((item) => item[1]); return <dl className="mt-3 grid gap-3 sm:grid-cols-2">{rows.map(([label, value]) => <div key={String(label)}><dt className="text-xs text-slate-500">{String(label)}</dt><dd className="mt-1 text-sm font-medium text-slate-800">{String(value)}</dd></div>)}</dl>; };

const PublicationPanel = ({ offer, onUpdated }: { offer: OfferDetail; onUpdated: (offer: OfferDetail) => void }) => {
  const deliverables = offer.deliverables || [];
  const expected = deliverables.find((item) => !item.publication_url);
  const verified = deliverables.find((item) => item.verification_status === 'verified');
  const [publicationUrl, setPublicationUrl] = useState('');
  const [platform, setPlatform] = useState(String(expected?.platform || 'telegram'));
  const [deliverableType, setDeliverableType] = useState(String(expected?.deliverable_type || 'post'));
  const [checkpoint, setCheckpoint] = useState('');
  const [reach, setReach] = useState('');
  const [views, setViews] = useState('');
  const [reactions, setReactions] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const collaborationStatus = offer.collaboration_status || offer.status;
  const canPublish = Boolean(offer.collaboration_id || offer.offer_kind === 'legacy')
    && ['agreed', 'visit_scheduled', 'awaiting_content', 'published', 'measuring'].includes(collaborationStatus);
  if (!canPublish && !deliverables.length) return null;

  const submitPublication = async () => {
    setBusy('publication'); setError(''); setNotice('');
    try {
      const result = await request(`/offers/${encodeURIComponent(offer.id)}/publication`, { method: 'POST', body: JSON.stringify({ publication_url: publicationUrl, deliverable_id: expected?.id, platform, deliverable_type: deliverableType }) });
      onUpdated(result.offer); setPublicationUrl(''); setNotice('Ссылка передана LocalOS на проверку.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось передать ссылку.'); } finally { setBusy(''); }
  };
  const submitMetrics = async () => {
    if (!verified) return;
    setBusy('metrics'); setError(''); setNotice('');
    try {
      const result = await request(`/offers/${encodeURIComponent(offer.id)}/metrics`, { method: 'POST', body: JSON.stringify({ deliverable_id: verified.id, checkpoint: checkpoint || undefined, reach: Number(reach || 0), views: Number(views || 0), reactions: Number(reactions || 0) }) });
      onUpdated(result.offer); setReach(''); setViews(''); setReactions(''); setCheckpoint(''); setNotice('Статистика сохранена.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось сохранить статистику.'); } finally { setBusy(''); }
  };
  const pendingCheckpoints = verified?.measurement_checkpoints?.filter((item) => item.status === 'pending') || [];

  return <article className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_8px_24px_-18px_rgba(15,23,42,0.35)]">
    <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700"><Link2 className="h-5 w-5" /></span><div><h2 className="text-balance text-lg font-semibold">Публикация и результат</h2><p className="mt-1 text-pretty text-sm leading-6 text-slate-500">После публикации передайте прямую ссылку. LocalOS проверит материал и позже попросит статистику.</p></div></div>
    {error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}{notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}
    {deliverables.length ? <div className="mt-5 space-y-2">{deliverables.map((item) => <div key={item.id} className="rounded-2xl bg-slate-50 p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-3"><span className="font-semibold">{item.platform} · {item.deliverable_type}</span><span className="text-xs text-slate-500">{item.verification_status === 'verified' ? 'Проверено LocalOS' : item.verification_status === 'submitted' ? 'На проверке' : 'Ожидается'}</span></div>{item.publication_url ? <a href={item.publication_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1 text-orange-700 underline underline-offset-4">Открыть публикацию<ExternalLink className="h-3.5 w-3.5" /></a> : null}{item.tracking?.promo_code ? <p className="mt-2 text-xs text-slate-600">Промокод: <strong>{item.tracking.promo_code}</strong></p> : null}{item.tracking?.tracked_url ? <p className="mt-1 break-all text-xs text-slate-600">Ссылка для поста: {item.tracking.tracked_url}</p> : null}</div>)}</div> : null}
    {canPublish && !deliverables.some((item) => item.verification_status === 'submitted' || item.verification_status === 'verified') ? <div className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Площадка<select value={platform} onChange={(event) => setPlatform(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="telegram">Telegram</option><option value="instagram">Instagram</option><option value="vk">VK</option><option value="youtube">YouTube</option><option value="threads">Threads</option><option value="tiktok">TikTok</option><option value="other">Другая</option></select></label><label className="text-sm font-semibold text-slate-700">Формат<select value={deliverableType} onChange={(event) => setDeliverableType(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="post">Пост</option><option value="story">Stories</option><option value="video">Видео</option><option value="review">Обзор</option></select></label><label className="text-sm font-semibold text-slate-700 sm:col-span-2">Ссылка на материал<Input value={publicationUrl} onChange={(event) => setPublicationUrl(event.target.value)} placeholder="https://..." className="mt-2 min-h-11" /></label><Button onClick={() => void submitPublication()} disabled={!publicationUrl.trim() || Boolean(busy)} className="min-h-11 bg-slate-950 transition-transform active:scale-[0.96] sm:col-span-2">{busy === 'publication' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Передать ссылку LocalOS</Button></div> : null}
    {verified ? <div className="mt-6 border-t border-slate-100 pt-5"><div className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-orange-600" /><h3 className="font-semibold">Передать статистику</h3></div><div className="mt-4 grid gap-3 sm:grid-cols-3">{pendingCheckpoints.length ? <label className="text-sm font-semibold text-slate-700 sm:col-span-3">Период<select aria-label="Период статистики" value={checkpoint} onChange={(event) => setCheckpoint(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="">Выберите период</option>{pendingCheckpoints.map((item) => <option key={item.checkpoint} value={item.checkpoint}>{item.checkpoint}</option>)}</select></label> : null}<Input inputMode="numeric" value={reach} onChange={(event) => setReach(event.target.value)} placeholder="Охват" /><Input inputMode="numeric" value={views} onChange={(event) => setViews(event.target.value)} placeholder="Просмотры" /><Input inputMode="numeric" value={reactions} onChange={(event) => setReactions(event.target.value)} placeholder="Реакции" /><Button variant="outline" onClick={() => void submitMetrics()} disabled={Boolean(busy) || Boolean(pendingCheckpoints.length && !checkpoint)} className="min-h-11 transition-transform active:scale-[0.96] sm:col-span-3">{busy === 'metrics' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Сохранить статистику</Button></div></div> : null}
  </article>;
};

const LoginView = () => {
  const { language } = useLanguage();
  const copy = loginCopyFor(language);
  const [title, intro, inviteHint] = creatorLoginCopy[language];
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (resetMode) {
        await request('/password/request', { method: 'POST', body: JSON.stringify({ email: email.trim(), language }) });
        setNotice(copy.resetSent);
      } else {
        const result = await request('/login/email', { method: 'POST', body: JSON.stringify({ email, password }) });
        window.localStorage.setItem(TOKEN_KEY, result.token);
        navigate(urlWithLanguage('/creator', '', '', language));
      }
    } catch (reason) {
      setError(resetMode ? copy.resetFailed : language === 'ru' && reason instanceof Error ? reason.message : copy.loginError.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard>
      <LogIn className="mt-6 h-8 w-8 text-slate-900" />
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">{resetMode ? copy.resetTitle : title}</h1>
      {!resetMode && <p className="mt-2 text-sm leading-6 text-slate-500">{intro}</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <form className="mt-6 space-y-3" onSubmit={(event) => void submit(event)}>
        <Input required value={email} onChange={(event) => setEmail(event.target.value)} type="email"
          autoComplete="email" aria-label={copy.email} placeholder={copy.email} className="min-h-12 rounded-xl" />
        {!resetMode && <Input required value={password} onChange={(event) => setPassword(event.target.value)} type="password"
          autoComplete="current-password" aria-label={copy.password} placeholder={copy.password} className="min-h-12 rounded-xl" />}
        <Button type="submit" disabled={busy || !email.trim() || (!resetMode && !password)}
          className="h-auto min-h-12 w-full whitespace-normal rounded-xl bg-slate-950">
          {resetMode ? (busy ? copy.sendingReset : copy.sendReset) : (busy ? copy.signingIn : copy.signIn)}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={() => {
          setResetMode((current) => !current);
          setError('');
          setNotice('');
        }} className="h-auto min-h-11 w-full whitespace-normal">
          {resetMode ? copy.loginTab : copy.resetTab}
        </Button>
      </form>
      {!resetMode && <p className="mt-5 text-xs leading-5 text-slate-500">{inviteHint}</p>}
    </AuthCard>
  );
};

const JoinView = ({ token }: { token: string }) => {
  const { language } = useLanguage();
  const copy = loginCopyFor(language);
  const [welcome, checking, intro, unavailable, failed] = creatorJoinCopy[language];
  const [invite, setInvite] = useState<{ display_name: string } | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<'unavailable' | 'claim' | null>(null);
  const [notice, setNotice] = useState<'sent' | 'delivery_failed' | null>(null);
  const [busy, setBusy] = useState(false);
  const invitePath = `/invites/${encodeURIComponent(token)}`;

  useEffect(() => {
    let active = true;
    setInvite(null);
    setError(null);
    setNotice(null);
    void request(invitePath)
      .then((result) => { if (active) setInvite(result.invite); })
      .catch(() => { if (active) setError('unavailable'); });
    return () => { active = false; };
  }, [invitePath]);

  const claim = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await request(`${invitePath}/claim-email`, {
        method: 'POST',
        body: JSON.stringify({ email, password, language }),
      });
      setNotice(result.email_sent === false ? 'delivery_failed' : 'sent');
    } catch {
      setError('claim');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard>
      <h1 className="mt-6 text-balance text-2xl font-semibold">
        {invite ? welcome.replace('{name}', () => invite.display_name) : error ? unavailable : checking}
      </h1>
      <p className="mt-2 text-pretty text-sm leading-6 text-slate-500">{intro}</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
        {error === 'unavailable' ? unavailable : failed}
      </p>}
      {notice && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
        {notice === 'sent' ? copy.registerSuccess : copy.emailDeliveryFailed}
      </p>}
      {invite && !notice ? (
        <div className="mt-6 space-y-3">
          <Input value={email} onChange={(event) => setEmail(event.target.value)} type="email"
            autoComplete="email" aria-label={copy.email} placeholder={copy.email} className="min-h-12 rounded-xl" />
          <Input value={password} onChange={(event) => setPassword(event.target.value)} type="password"
            autoComplete="new-password" aria-label={copy.password}
            placeholder={setPasswordCopy[language][3].replace('6', new Intl.NumberFormat(language).format(10))}
            className="min-h-12 rounded-xl" />
          <Button type="button" onClick={() => void claim()} disabled={busy || !email || password.length < 10}
            className="h-auto min-h-12 w-full whitespace-normal rounded-xl bg-slate-950 transition-transform active:scale-[0.96]">
            {busy ? copy.signingUp : copy.signUp}
          </Button>
        </div>
      ) : !invite && !error ? <Loader2 className="mt-6 h-6 w-6 animate-spin text-slate-400" /> : null}
    </AuthCard>
  );
};

const TokenView = ({ mode, token }: { mode: 'verify' | 'telegram' | 'reset'; token: string }) => {
  const { language } = useLanguage();
  const [, passwordLabel, savePassword, minimum, invalidLink, resetFailed] = setPasswordCopy[language];
  const minimumLength = 10;
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const finish = useCallback(async () => {
    setBusy(true);
    try {
      const result = await request(mode === 'verify' ? '/email/verify' : '/password/reset', {
        method: 'POST',
        body: JSON.stringify(mode === 'reset' ? { token, password } : { token }),
      });
      window.localStorage.setItem(TOKEN_KEY, result.token);
      navigate(urlWithLanguage('/creator', '', '', language));
    } catch {
      setError(mode === 'reset' ? resetFailed : invalidLink);
    } finally {
      setBusy(false);
    }
  }, [invalidLink, language, mode, navigate, password, resetFailed, token]);
  useEffect(() => {
    if (mode === 'verify') void finish();
    if (mode === 'telegram') {
      window.localStorage.setItem(TOKEN_KEY, token);
      navigate(urlWithLanguage('/creator', '', '', language));
    }
  }, [finish, language, mode, navigate, token]);
  if (mode === 'reset') {
    return (
      <AuthCard>
        <h1 className="mt-6 text-2xl font-semibold">{passwordLabel}</h1>
        {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
        <Input
          className="mt-6 min-h-12 rounded-xl"
          type="password"
          autoComplete="new-password"
          aria-label={passwordLabel}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder={minimum.replace('6', new Intl.NumberFormat(language).format(minimumLength))}
        />
        <Button
          onClick={() => void finish()}
          disabled={busy || password.length < minimumLength}
          className="mt-3 min-h-12 w-full rounded-xl bg-slate-950"
        >
          {savePassword}
        </Button>
      </AuthCard>
    );
  }
  return <AuthCard>{error ? <CircleAlert className="mt-6 h-8 w-8 text-rose-600" /> : <Loader2 className="mt-6 h-8 w-8 animate-spin" />}<h1 className="mt-4 text-xl font-semibold">{error || creatorAuthHeaderCopy[language][1]}</h1></AuthCard>;
};

const openTelegramConnection = async () => {
  const result = await request('/telegram/connect', { method: 'POST' });
  const telegramUrl = String(result.connection?.telegram_url || '');
  if (!telegramUrl) throw new Error('Не удалось создать ссылку на Telegram.');
  window.location.assign(telegramUrl);
};

const TelegramSetupView = ({ displayName, onSkip }: { displayName: string; onSkip: () => void }) => {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const connect = async () => { setBusy(true); setError(''); try { await openTelegramConnection(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось открыть Telegram.'); setBusy(false); } };
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-4 text-slate-950 antialiased"><section className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_24px_70px_-38px_rgba(15,23,42,0.45)] sm:p-8"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-50 text-sky-700"><Bot className="h-6 w-6" /></span><p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Профиль готов</p><h1 className="mt-2 text-balance text-2xl font-semibold">{displayName}, получайте новые предложения в Telegram</h1><p className="mt-3 text-pretty text-sm leading-6 text-slate-600">Бот сообщит, когда LocalOS одобрит подходящее вам предложение. Ответы, условия и переписка останутся в кабинете.</p>{error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}<div className="mt-7 grid gap-3 sm:grid-cols-2"><Button type="button" onClick={() => void connect()} disabled={busy} className="min-h-12 gap-2 rounded-xl bg-[#229ED9] text-white transition-transform hover:bg-[#1f91c7] active:scale-[0.96]"><Bot className="h-4 w-4" />{busy ? 'Открываем…' : 'Подключить Telegram'}</Button><Button type="button" variant="outline" onClick={onSkip} disabled={busy} className="min-h-12 rounded-xl transition-transform active:scale-[0.96]">Сделать позже</Button></div><p className="mt-4 text-pretty text-xs leading-5 text-slate-500">Подключение не даёт LocalOS доступа к вашим соцсетям или публикациям.</p></section></main>;
};

const OfferCard = ({ offer, onOpen }: { offer: Offer; onOpen: (offer: Offer) => void }) => <button type="button" onClick={() => onOpen(offer)} className="w-full rounded-[22px] border border-slate-200 bg-white p-5 text-left shadow-sm transition-[border-color,box-shadow,transform] hover:border-slate-300 hover:shadow-md active:scale-[0.99]"><div className="flex items-start justify-between gap-3"><div><span className="text-xs font-semibold uppercase tracking-wide text-orange-600">{offer.business_name}</span><h2 className="mt-2 text-lg font-semibold text-slate-950">{offer.title}</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{offerStatus[offer.status] || offer.status}</span></div><p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{offer.goal}</p><p className="mt-4 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{[offer.city, offer.address].filter(Boolean).join(' · ') || 'География в условиях'}</p></button>;

export const CreatorPortalPage = () => {
  const location = useLocation(); const params = useParams(); const navigate = useNavigate();
  const query = new URLSearchParams(location.search); const routeToken = params.token || query.get('token') || '';
  if (location.pathname.includes('/join/')) return <JoinView token={routeToken} />;
  if (location.pathname.includes('/verify-email/')) return <TokenView mode="verify" token={routeToken} />;
  if (location.pathname.includes('/reset-password/')) return <TokenView mode="reset" token={routeToken} />;
  if (location.pathname.includes('/login/telegram')) return <TokenView mode="telegram" token={routeToken} />;
  if (location.pathname.endsWith('/login')) return <LoginView />;

  return <CreatorWorkspace offerId={params.offerId} />;
};

const CreatorWorkspace = ({ offerId }: { offerId?: string }) => {
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<Workspace | null>(null); const [tab, setTab] = useState<Tab>('new'); const [selected, setSelected] = useState<OfferDetail | null>(null); const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(''); const [showTelegramSetup, setShowTelegramSetup] = useState(false);
  const load = useCallback(async () => { try { const result = await request('/me'); setWorkspace(result.workspace); if (offerId) { const offerResult = await request(`/offers/${offerId}`); setSelected(offerResult.offer); } } catch (reason) { if (reason instanceof Error && /session|session|\u0441есси/i.test(reason.message)) { window.localStorage.removeItem(TOKEN_KEY); navigate('/creator/login'); } else setError(reason instanceof Error ? reason.message : 'Не удалось загрузить кабинет.'); } }, [navigate, offerId]);
  useEffect(() => { if (!window.localStorage.getItem(TOKEN_KEY)) navigate('/creator/login'); else void load(); }, [load, navigate]);
  const openOffer = async (offer: Offer) => { setBusy(offer.id); try { const result = await request(`/offers/${offer.id}`); setSelected(result.offer); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось открыть оффер.'); } finally { setBusy(''); } };
  const respond = async (action: string) => { if (!selected) return; setBusy(action); try { const result = await request(`/offers/${selected.id}/respond`, { method: 'POST', body: JSON.stringify({ action, message }) }); setSelected(result.offer); setMessage(''); await load(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось сохранить ответ.'); } finally { setBusy(''); } };
  const sendMessage = async () => { if (!selected || !message.trim()) return; setBusy('message'); try { await request(`/offers/${selected.id}/messages`, { method: 'POST', body: JSON.stringify({ message }) }); const result = await request(`/offers/${selected.id}`); setSelected(result.offer); setMessage(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось отправить.'); } finally { setBusy(''); } };
  const offers = useMemo(() => tab === 'new' ? workspace?.offers.new || [] : tab === 'active' ? workspace?.offers.active || [] : tab === 'finished' ? workspace?.offers.finished || [] : [], [tab, workspace]);
  if (!workspace) return <main className="grid min-h-screen place-items-center bg-slate-50"><Loader2 className="h-7 w-7 animate-spin text-slate-500" /></main>;
  if (workspace.onboarding_required === true) return <CreatorOnboardingWizard profile={workspace.profile} cityOptions={workspace.city_options || []} onComplete={async (payload) => { await request('/profile', { method: 'PATCH', body: JSON.stringify(payload) }); await load(); setShowTelegramSetup(true); }} />;
  if (showTelegramSetup && !workspace.account.telegram_connected) return <TelegramSetupView displayName={workspace.account.display_name} onSkip={() => setShowTelegramSetup(false)} />;
  const tabs: Array<{ key: Tab; label: string; icon: typeof Bell }> = [{ key: 'new', label: 'Новые', icon: Bell }, { key: 'active', label: 'В работе', icon: BriefcaseBusiness }, { key: 'finished', label: 'Завершённые', icon: Check }, { key: 'profile', label: 'Мой профиль', icon: UserRound }, { key: 'notifications', label: 'Доступность', icon: PauseCircle }];
  return <main className="min-h-screen bg-slate-50 text-slate-950 antialiased"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6"><div><strong>LocalOS</strong><span className="ml-2 text-sm text-slate-500">для авторов</span></div><button type="button" onClick={() => { window.localStorage.removeItem(TOKEN_KEY); navigate('/creator/login'); }} className="min-h-10 rounded-xl px-3 text-sm text-slate-500">Выйти</button></div></header><div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[230px_1fr]"><aside><div className="rounded-[24px] bg-slate-950 p-5 text-white"><p className="text-xs text-slate-400">Ваш кабинет</p><h1 className="mt-2 text-xl font-semibold">{workspace.account.display_name}</h1><p className="mt-3 text-xs leading-5 text-slate-400">Все предложения проходят проверку LocalOS.</p></div><nav className="mt-3 space-y-1" aria-label="Кабинет автора">{tabs.map((item) => { const Icon = item.icon; return <button key={item.key} type="button" onClick={() => { setTab(item.key); setSelected(null); }} className={cn('flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold', tab === item.key ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:bg-white/70')}><Icon className="h-4 w-4" />{item.label}</button>; })}</nav></aside><section>{error ? <div role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</div> : null}{selected ? <div className="space-y-4"><button type="button" onClick={() => setSelected(null)} className="min-h-10 text-sm font-semibold text-slate-500">← К списку</button><article className="rounded-[26px] bg-white p-6 shadow-sm"><span className="text-xs font-semibold uppercase tracking-wide text-orange-600">{selected.business_name}</span><h1 className="mt-2 text-balance text-2xl font-semibold">{selected.title}</h1><p className="mt-3 text-pretty text-sm leading-6 text-slate-600">{selected.goal}</p><div className="mt-5 rounded-2xl bg-slate-50 p-4"><strong className="text-sm">Условия</strong><OfferTerms offer={selected} /></div>{!['interested', 'needs_details', 'selected', 'not_selected', 'expired', 'declined', 'completed'].includes(selected.status) ? <div className="mt-5 flex flex-wrap gap-3"><Button onClick={() => void respond('interest')} className="gap-2 bg-emerald-700"><Check className="h-4 w-4" />Хочу участвовать</Button><Button variant="outline" onClick={() => void respond('decline')} className="gap-2"><X className="h-4 w-4" />Не подходит</Button><Button variant="outline" onClick={() => void respond('block_category')} className="gap-2">Не предлагать такое</Button></div> : null}</article><PublicationPanel offer={selected} onUpdated={setSelected} /><article className="rounded-[26px] bg-white p-6 shadow-sm"><div className="flex items-center gap-2"><MessageSquareText className="h-5 w-5 text-orange-600" /><h2 className="text-lg font-semibold">Диалог с LocalOS</h2></div><div className="mt-4 space-y-3">{(selected.messages || []).map((item) => <div key={item.id} className={cn('max-w-[85%] rounded-2xl p-3 text-sm leading-6', item.sender_type === 'creator' ? 'ml-auto bg-slate-950 text-white' : 'bg-slate-100 text-slate-800')}>{item.body_text}</div>)}</div><Textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Вопрос или что нужно уточнить" className="mt-4 min-h-24 rounded-xl" /><div className="mt-3 flex gap-3"><Button onClick={() => void sendMessage()} disabled={!message.trim() || Boolean(busy)} className="gap-2 bg-slate-950"><Send className="h-4 w-4" />Отправить</Button><Button variant="outline" onClick={() => void respond('needs_details')} disabled={!message.trim() || Boolean(busy)}>Запросить детали</Button></div></article></div> : ['new', 'active', 'finished'].includes(tab) ? <><h1 className="text-2xl font-semibold">{tabs.find((item) => item.key === tab)?.label}</h1><p className="mt-2 text-sm text-slate-500">Откройте предложение, чтобы увидеть все условия и ответить.</p><div className="mt-5 grid gap-4 xl:grid-cols-2">{offers.length ? offers.map((offer) => <OfferCard key={offer.id} offer={offer} onOpen={(item) => void openOffer(item)} />) : <div className="rounded-[24px] border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Здесь пока пусто.</div>}</div></> : tab === 'profile' ? <ProfileEditor workspace={workspace} onSaved={load} /> : <div className="space-y-4"><AvailabilityEditor workspace={workspace} onSaved={load} /><NotificationEditor workspace={workspace} onSaved={load} /></div>}</section></div></main>;
};

const ProfileEditor = ({ workspace, onSaved }: { workspace: Workspace; onSaved: () => Promise<void> }) => { const profile = workspace.profile; const [form, setForm] = useState({ display_name: profile.display_name || '', description: profile.description || '', home_city: profile.home_city || profile.primary_city || '', home_district: profile.home_district || profile.primary_area || '', audience_size_band: profile.audience_size_band || 'unknown', availability_text: profile.availability_text || '', accepts_barter: profile.accepts_barter !== false, topics: (profile.topics || []).join(', '), formats: (profile.formats || []).join(', ') }); const [notice, setNotice] = useState(''); const save = async () => { await request('/profile', { method: 'PATCH', body: JSON.stringify({ ...form, topics: form.topics.split(',').map((item) => item.trim()).filter(Boolean), formats: form.formats.split(',').map((item) => item.trim()).filter(Boolean) }) }); setNotice('Профиль обновлён. Изменения сохранены в журнале.'); await onSaved(); }; return <section className="rounded-[26px] bg-white p-6 shadow-sm"><h1 className="text-2xl font-semibold">Мой профиль</h1><p className="mt-2 text-sm leading-6 text-slate-500">Уточните географию, темы, форматы и условия — так LocalOS покажет меньше неподходящих предложений.</p>{notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}<div className="mt-5 grid gap-3 sm:grid-cols-2"><Input value={form.display_name} onChange={(event) => setForm({ ...form, display_name: event.target.value })} placeholder="Имя" /><Input value={form.home_city} onChange={(event) => setForm({ ...form, home_city: event.target.value })} placeholder="Город" /><Input value={form.home_district} onChange={(event) => setForm({ ...form, home_district: event.target.value })} placeholder="Районы и метро" /><Input value={form.availability_text} onChange={(event) => setForm({ ...form, availability_text: event.target.value })} placeholder="Доступность" /><Input value={form.topics} onChange={(event) => setForm({ ...form, topics: event.target.value })} placeholder="Темы: семья, места, красота" /><Input value={form.formats} onChange={(event) => setForm({ ...form, formats: event.target.value })} placeholder="Форматы: пост, stories, видео" /><Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="О вашем контенте" className="sm:col-span-2" /><label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3 text-sm"><input type="checkbox" checked={form.accepts_barter} onChange={(event) => setForm({ ...form, accepts_barter: event.target.checked })} />Рассматриваю бартер</label></div><Button onClick={() => void save()} className="mt-4 bg-slate-950">Сохранить</Button></section>; };
const AvailabilityEditor = ({ workspace, onSaved }: { workspace: Workspace; onSaved: () => Promise<void> }) => { const account = workspace.account; const [categories, setCategories] = useState((account.excluded_categories || []).join(', ')); const [customUntil, setCustomUntil] = useState(''); const [notice, setNotice] = useState(''); const save = async (pauseMode: 'active' | 'until' | 'indefinite', days = 0) => { const pausedUntil = pauseMode === 'until' ? days === -1 && customUntil ? new Date(`${customUntil}T23:59:59`).toISOString() : new Date(Date.now() + days * 86400000).toISOString() : null; await request('/availability', { method: 'PATCH', body: JSON.stringify({ pause_mode: pauseMode, paused_until: pausedUntil, excluded_categories: categories.split(',').map((item) => item.trim()).filter(Boolean) }) }); setNotice(pauseMode === 'active' ? 'Вы снова получаете новые предложения.' : 'Пауза сохранена. Текущие предложения останутся доступны.'); await onSaved(); }; return <section className="rounded-[26px] bg-white p-6 shadow-sm"><h1 className="text-2xl font-semibold">Пауза и темы</h1><p className="mt-2 text-sm leading-6 text-slate-500">Пауза отключает только новые предложения. Уже полученные останутся в кабинете.</p>{notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}<div className="mt-5 flex flex-wrap gap-2"><Button variant="outline" onClick={() => void save('until', 7)}>7 дней</Button><Button variant="outline" onClick={() => void save('until', 30)}>30 дней</Button><Input type="date" value={customUntil} onChange={(event) => setCustomUntil(event.target.value)} className="w-44" aria-label="Пауза до даты" /><Button variant="outline" disabled={!customUntil} onClick={() => void save('until', -1)}>До даты</Button><Button variant="outline" onClick={() => void save('indefinite')}>Бессрочно</Button><Button onClick={() => void save('active')} className="bg-slate-950">Снять паузу</Button></div><label className="mt-6 block text-sm font-semibold text-slate-800">Не предлагать категории<Input value={categories} onChange={(event) => setCategories(event.target.value)} placeholder="например: алкоголь, медицина" className="mt-2 min-h-11" /></label><Button variant="outline" onClick={() => void save(account.paused_indefinitely ? 'indefinite' : account.paused_until ? 'until' : 'active', account.paused_until ? Math.max(1, Math.ceil((new Date(account.paused_until).getTime() - Date.now()) / 86400000)) : 0)} className="mt-3">Сохранить категории</Button></section>; };
const NotificationEditor = ({ workspace, onSaved }: { workspace: Workspace; onSaved: () => Promise<void> }) => {
  const preferences = workspace.account.notification_preferences || {};
  const [telegram, setTelegram] = useState(preferences.telegram !== false);
  const [email, setEmail] = useState(preferences.email !== false);
  const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  useEffect(() => { setTelegram((workspace.account.notification_preferences || {}).telegram !== false); setEmail((workspace.account.notification_preferences || {}).email !== false); }, [workspace.account.notification_preferences]);
  const connect = async () => { setBusy('connect'); setError(''); try { await openTelegramConnection(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось открыть Telegram.'); setBusy(''); } };
  const disconnect = async () => { setBusy('disconnect'); setError(''); setNotice(''); try { await request('/telegram', { method: 'DELETE' }); setNotice('Telegram отключён. Email-уведомления остались доступны.'); await onSaved(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось отключить Telegram.'); } finally { setBusy(''); } };
  const save = async () => { setBusy('save'); setError(''); setNotice(''); try { await request('/notifications', { method: 'PATCH', body: JSON.stringify({ telegram: workspace.account.telegram_connected ? telegram : false, email }) }); setNotice('Настройки уведомлений сохранены.'); await onSaved(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось сохранить настройки.'); } finally { setBusy(''); } };
  return <section className="rounded-[26px] bg-white p-6 shadow-sm"><h1 className="text-balance text-2xl font-semibold">Уведомления</h1><p className="mt-2 text-pretty text-sm leading-6 text-slate-500">Бот только сообщает о проверенном предложении. Ответы и переговоры остаются в кабинете.</p>{error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}{notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}{workspace.account.telegram_connected ? <div className="mt-5 rounded-2xl bg-sky-50 p-4 shadow-[inset_0_0_0_1px_rgba(2,132,199,0.14)]"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sky-700 shadow-sm"><Bot className="h-5 w-5" /></span><div><strong className="text-sm text-slate-900">Telegram подключён</strong><p className="mt-0.5 text-xs text-slate-600">{workspace.account.telegram_username ? `@${workspace.account.telegram_username.replace(/^@/, '')}` : 'Бот готов присылать уведомления'}</p></div></div><Button type="button" variant="ghost" onClick={() => void disconnect()} disabled={Boolean(busy)} className="min-h-10 text-slate-600 transition-transform active:scale-[0.96]">Отключить</Button></div><label className="mt-4 flex min-h-12 items-center gap-3 rounded-xl bg-white px-4 text-sm shadow-sm"><input type="checkbox" checked={telegram} onChange={(event) => setTelegram(event.target.checked)} />Присылать новые предложения в Telegram</label></div> : <div className="mt-5 rounded-2xl bg-slate-50 p-4 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-sky-700 shadow-sm"><Bot className="h-5 w-5" /></span><div><strong className="text-sm text-slate-900">Telegram пока не подключён</strong><p className="mt-1 text-pretty text-xs leading-5 text-slate-600">Подключите @LocalOspro_bot, чтобы не пропускать новые предложения.</p></div></div><Button type="button" onClick={() => void connect()} disabled={Boolean(busy)} className="mt-4 min-h-11 gap-2 rounded-xl bg-[#229ED9] text-white transition-transform hover:bg-[#1f91c7] active:scale-[0.96]"><Bot className="h-4 w-4" />{busy === 'connect' ? 'Открываем…' : 'Подключить Telegram'}</Button></div>}<label className="mt-3 flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 text-sm"><input type="checkbox" checked={email} onChange={(event) => setEmail(event.target.checked)} />Присылать уведомления на email</label><Button onClick={() => void save()} disabled={Boolean(busy)} className="mt-4 min-h-11 bg-slate-950 transition-transform active:scale-[0.96]">{busy === 'save' ? 'Сохраняем…' : 'Сохранить'}</Button></section>;
};
