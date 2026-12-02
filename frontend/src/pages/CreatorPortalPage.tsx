import { creatorNotificationsCopy } from '@/i18n/creatorNotificationsCopy';
import { creatorAvailabilityCopy, creatorProfileCopy } from '@/i18n/creatorProfileCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { creatorOfferActions, creatorOfferCopy, creatorOfferStatusLabel, creatorOfferTerms, creatorPublicationCopy } from '@/i18n/creatorOfferCopy';
import { urlWithLanguage } from '@/i18n/languagePreference';
import { creatorAuthHeaderCopy, creatorJoinCopy, creatorLoginCopy, creatorWorkspaceCopy, creatorWorkspaceErrors } from '@/i18n/creatorLoginCopy';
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
class CreatorRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const request = async (path: string, options: RequestInit = {}) => {
  const token = window.localStorage.getItem(TOKEN_KEY);
  const response = await fetch(`${apiBase()}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new CreatorRequestError(response.status, body.error || 'Request failed');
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


const AuthCard = ({ children }: { children: React.ReactNode }) => {
  const { language } = useLanguage();
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-4 antialiased"><section className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_24px_70px_-38px_rgba(15,23,42,0.45)] sm:p-8"><div className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">LocalOS · {creatorAuthHeaderCopy[language][0]}</div>{children}</section></main>;
};

const OfferTerms = ({ offer }: { offer: OfferDetail }) => {
  const { language } = useLanguage();
  const [service, reward, condition, target, attributionLabel, location, formats, publications, windowLabel,
    promoCode, bookingQuestion, trackedLink, manual, verifiedPosts] = creatorOfferTerms[language];
  const number = localizedNumberFormat(language);
  const terms = offer.offer || offer.agreed_terms || {};
  const attribution = offer.constraints?.attribution || {};
  const rewardType = terms.reward_type || (terms.barter === true || terms.benefit || terms.reward ? 'service' : 'money');
  const rewardTrigger = terms.reward_trigger || 'result';
  const methods: Record<string, string> = {
    promo_code: promoCode,
    booking_question: bookingQuestion,
    tracked_link: trackedLink,
    manual,
    publication_count: verifiedPosts,
  };
  const attributionText = attribution.method ? [
    methods[attribution.method] || attribution.method,
    attribution.window_days ? `${windowLabel}: ${number.format(attribution.window_days)}` : '',
    attribution.promo_code,
  ].filter(Boolean).join(' · ') : '';
  const rewardText = rewardType === 'money'
    ? [terms.money_amount == null ? '' : number.format(terms.money_amount), terms.currency || 'RUB'].filter(Boolean).join(' ')
    : terms.benefit || terms.reward;
  const rows = [
    [service, terms.service],
    [reward, rewardText],
    rewardTrigger === 'content' ? [publications, number.format(terms.required_deliverables_count || 1)] : [condition, terms.result_condition],
    [target, rewardTrigger === 'result' && terms.result_target != null ? number.format(terms.result_target) : ''],
    [attributionLabel, attributionText],
    [location, offer.geography?.city || offer.city],
    [formats, (offer.formats || []).join(', ')],
  ].filter(([, value]) => value);
  return (
    <dl className="mt-3 grid gap-3 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-slate-500">{label}</dt>
          <dd className="mt-1 text-sm font-medium text-slate-800">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const PublicationPanel = ({ offer, onUpdated }: { offer: OfferDetail; onUpdated: (offer: OfferDetail) => void }) => {
  const { language } = useLanguage();
  const [title, intro, verifiedLabel, submitted, pending, open, promo, tracking, platformLabel, other,
    format, post, story, video, review, link, send, stats, period, choose, reachLabel, viewsLabel,
    reactionsLabel, save, sent, saved, sendFailed, saveFailed] = creatorPublicationCopy[language];
  const formatLabels: Record<string, string> = { post, story, video, review };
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
      onUpdated(result.offer); setPublicationUrl(''); setNotice(sent);
    } catch { setError(sendFailed); } finally { setBusy(''); }
  };
  const submitMetrics = async () => {
    if (!verified) return;
    setBusy('metrics'); setError(''); setNotice('');
    try {
      const result = await request(`/offers/${encodeURIComponent(offer.id)}/metrics`, { method: 'POST', body: JSON.stringify({ deliverable_id: verified.id, checkpoint: checkpoint || undefined, reach: Number(reach || 0), views: Number(views || 0), reactions: Number(reactions || 0) }) });
      onUpdated(result.offer); setReach(''); setViews(''); setReactions(''); setCheckpoint(''); setNotice(saved);
    } catch { setError(saveFailed); } finally { setBusy(''); }
  };
  const pendingCheckpoints = verified?.measurement_checkpoints?.filter((item) => item.status === 'pending') || [];

  return <article className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_8px_24px_-18px_rgba(15,23,42,0.35)]">
    <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700"><Link2 className="h-5 w-5" /></span><div><h2 className="text-balance text-lg font-semibold">{title}</h2><p className="mt-1 text-pretty text-sm leading-6 text-slate-500">{intro}</p></div></div>
    {error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}{notice ? <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}
    {deliverables.length ? <div className="mt-5 space-y-2">{deliverables.map((item) => <div key={item.id} className="rounded-2xl bg-slate-50 p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-3"><span className="font-semibold">{item.platform} · {formatLabels[item.deliverable_type] ?? item.deliverable_type}</span><span className="text-xs text-slate-500">{item.verification_status === 'verified' ? verifiedLabel : item.verification_status === 'submitted' ? submitted : pending}</span></div>{item.publication_url ? <a href={item.publication_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1 text-orange-700 underline underline-offset-4">{open}<ExternalLink className="h-3.5 w-3.5" /></a> : null}{item.tracking?.promo_code ? <p className="mt-2 text-xs text-slate-600">{promo}: <strong>{item.tracking.promo_code}</strong></p> : null}{item.tracking?.tracked_url ? <p className="mt-1 break-all text-xs text-slate-600">{tracking}: {item.tracking.tracked_url}</p> : null}</div>)}</div> : null}
    {canPublish && !deliverables.some((item) => item.verification_status === 'submitted' || item.verification_status === 'verified') ? <div className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">{platformLabel}<select value={platform} onChange={(event) => setPlatform(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="telegram">Telegram</option><option value="instagram">Instagram</option><option value="vk">VK</option><option value="youtube">YouTube</option><option value="threads">Threads</option><option value="tiktok">TikTok</option><option value="other">{other}</option></select></label><label className="text-sm font-semibold text-slate-700">{format}<select value={deliverableType} onChange={(event) => setDeliverableType(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="post">{post}</option><option value="story">{story}</option><option value="video">{video}</option><option value="review">{review}</option></select></label><label className="text-sm font-semibold text-slate-700 sm:col-span-2">{link}<Input value={publicationUrl} onChange={(event) => setPublicationUrl(event.target.value)} placeholder="https://..." className="mt-2 min-h-11" /></label><Button onClick={() => void submitPublication()} disabled={!publicationUrl.trim() || Boolean(busy)} className="min-h-11 bg-slate-950 transition-transform active:scale-[0.96] sm:col-span-2">{busy === 'publication' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{send}</Button></div> : null}
    {verified ? <div className="mt-6 border-t border-slate-100 pt-5"><div className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-orange-600" /><h3 className="font-semibold">{stats}</h3></div><div className="mt-4 grid gap-3 sm:grid-cols-3">{pendingCheckpoints.length ? <label className="text-sm font-semibold text-slate-700 sm:col-span-3">{period}<select aria-label={period} value={checkpoint} onChange={(event) => setCheckpoint(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="">{choose}</option>{pendingCheckpoints.map((item) => <option key={item.checkpoint} value={item.checkpoint}>{item.checkpoint}</option>)}</select></label> : null}<Input inputMode="numeric" value={reach} onChange={(event) => setReach(event.target.value)} aria-label={reachLabel} placeholder={reachLabel} /><Input inputMode="numeric" value={views} onChange={(event) => setViews(event.target.value)} aria-label={viewsLabel} placeholder={viewsLabel} /><Input inputMode="numeric" value={reactions} onChange={(event) => setReactions(event.target.value)} aria-label={reactionsLabel} placeholder={reactionsLabel} /><Button variant="outline" onClick={() => void submitMetrics()} disabled={Boolean(busy) || Boolean(pendingCheckpoints.length && !checkpoint)} className="min-h-11 transition-transform active:scale-[0.96] sm:col-span-3">{busy === 'metrics' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{save}</Button></div></div> : null}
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
  const { language } = useLanguage();
  const [, intro, , , , , , , opening, connectLabel, , , , , failed, profileReady, setupTitle, later, privacy] = creatorNotificationsCopy[language];
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const connect = async () => { setBusy(true); setError(''); try { await openTelegramConnection(); } catch { setError(failed); setBusy(false); } };
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-4 text-slate-950 antialiased"><section className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_24px_70px_-38px_rgba(15,23,42,0.45)] sm:p-8"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-50 text-sky-700"><Bot className="h-6 w-6" /></span><p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{profileReady}</p><h1 className="mt-2 text-balance text-2xl font-semibold">{displayName} · {setupTitle}</h1><p className="mt-3 text-pretty text-sm leading-6 text-slate-600">{intro}</p>{error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}<div className="mt-7 grid gap-3 sm:grid-cols-2"><Button type="button" onClick={() => void connect()} disabled={busy} className="min-h-12 gap-2 rounded-xl bg-[#229ED9] text-white transition-transform hover:bg-[#1f91c7] active:scale-[0.96]"><Bot className="h-4 w-4" />{busy ? opening : connectLabel}</Button><Button type="button" variant="outline" onClick={onSkip} disabled={busy} className="min-h-12 rounded-xl transition-transform active:scale-[0.96]">{later}</Button></div><p className="mt-4 text-pretty text-xs leading-5 text-slate-500">{privacy}</p></section></main>;
};

const OfferCard = ({ offer, onOpen }: { offer: Offer; onOpen: (offer: Offer) => void }) => {
  const { language } = useLanguage();
  return <button type="button" onClick={() => onOpen(offer)} className="w-full rounded-[22px] border border-slate-200 bg-white p-5 text-left shadow-sm transition-[border-color,box-shadow,transform] hover:border-slate-300 hover:shadow-md active:scale-[0.99]"><div className="flex items-start justify-between gap-3"><div><span className="text-xs font-semibold uppercase tracking-wide text-orange-600">{offer.business_name}</span><h2 className="mt-2 text-lg font-semibold text-slate-950">{offer.title}</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{creatorOfferStatusLabel(language, offer.status)}</span></div><p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{offer.goal}</p><p className="mt-4 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{[offer.city, offer.address].filter(Boolean).join(' · ') || creatorOfferCopy[language][1]}</p></button>;
};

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
  const { language } = useLanguage();
  const [newOffers, active, finished, profile, availability, signOut, workspaceLabel, reviewNote, empty] = creatorWorkspaceCopy[language];
  const [back, terms, interest, decline, blockCategory, conversation, messageHint, send, requestDetails] = creatorOfferActions[language];
  const [loadFailed, openFailed, responseFailed, sendFailed, retry] = creatorWorkspaceErrors[language];
  const loginUrl = urlWithLanguage('/creator/login', '', '', language);
  const [workspace, setWorkspace] = useState<Workspace | null>(null); const [tab, setTab] = useState<Tab>('new'); const [selected, setSelected] = useState<OfferDetail | null>(null); const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(''); const [showTelegramSetup, setShowTelegramSetup] = useState(false);
  const load = useCallback(async () => {
    setError('');
    try {
      const result = await request('/me');
      setWorkspace(result.workspace);
      if (offerId) {
        const offerResult = await request(`/offers/${offerId}`);
        setSelected(offerResult.offer);
      }
    } catch (reason) {
      if (reason instanceof CreatorRequestError && reason.status === 401) {
        window.localStorage.removeItem(TOKEN_KEY);
        navigate(loginUrl);
      } else {
        setError(loadFailed);
      }
    }
  }, [loadFailed, loginUrl, navigate, offerId]);
  useEffect(() => { if (!window.localStorage.getItem(TOKEN_KEY)) navigate(loginUrl); else void load(); }, [load, loginUrl, navigate]);
  const openOffer = async (offer: Offer) => { setBusy(offer.id); try { const result = await request(`/offers/${offer.id}`); setSelected(result.offer); } catch { setError(openFailed); } finally { setBusy(''); } };
  const respond = async (action: string) => { if (!selected) return; setBusy(action); try { const result = await request(`/offers/${selected.id}/respond`, { method: 'POST', body: JSON.stringify({ action, message }) }); setSelected(result.offer); setMessage(''); await load(); } catch { setError(responseFailed); } finally { setBusy(''); } };
  const sendMessage = async () => { if (!selected || !message.trim()) return; setBusy('message'); try { await request(`/offers/${selected.id}/messages`, { method: 'POST', body: JSON.stringify({ message }) }); const result = await request(`/offers/${selected.id}`); setSelected(result.offer); setMessage(''); } catch { setError(sendFailed); } finally { setBusy(''); } };
  const offers = useMemo(() => tab === 'new' ? workspace?.offers.new || [] : tab === 'active' ? workspace?.offers.active || [] : tab === 'finished' ? workspace?.offers.finished || [] : [], [tab, workspace]);
  if (!workspace) return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      {error ? (
        <div className="text-center">
          <p role="alert">{error}</p>
          <Button className="mt-4" onClick={() => void load()}>{retry}</Button>
        </div>
      ) : (
        <div role="status" className="text-center">
          <Loader2 aria-hidden="true" className="mx-auto h-7 w-7 animate-spin text-slate-500" />
          <p className="mt-3 text-sm text-slate-600">{creatorAuthHeaderCopy[language][1]}</p>
        </div>
      )}
    </main>
  );
  if (workspace.onboarding_required === true) return <CreatorOnboardingWizard profile={workspace.profile} cityOptions={workspace.city_options || []} onComplete={async (payload) => { await request('/profile', { method: 'PATCH', body: JSON.stringify(payload) }); await load(); setShowTelegramSetup(true); }} />;
  if (showTelegramSetup && !workspace.account.telegram_connected) return <TelegramSetupView displayName={workspace.account.display_name} onSkip={() => setShowTelegramSetup(false)} />;
  const tabs: Array<{ key: Tab; label: string; icon: typeof Bell }> = [{ key: 'new', label: newOffers, icon: Bell }, { key: 'active', label: active, icon: BriefcaseBusiness }, { key: 'finished', label: finished, icon: Check }, { key: 'profile', label: profile, icon: UserRound }, { key: 'notifications', label: availability, icon: PauseCircle }];
  return <main className="min-h-screen bg-slate-50 text-slate-950 antialiased"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6"><div><strong>LocalOS</strong><span className="ml-2 text-sm text-slate-500">{creatorAuthHeaderCopy[language][0]}</span></div><button type="button" onClick={() => { window.localStorage.removeItem(TOKEN_KEY); navigate(loginUrl); }} className="min-h-10 rounded-xl px-3 text-sm text-slate-500">{signOut}</button></div></header><div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[230px_1fr]"><aside><div className="rounded-[24px] bg-slate-950 p-5 text-white"><p className="text-xs text-slate-400">{workspaceLabel}</p><h1 className="mt-2 text-xl font-semibold">{workspace.account.display_name}</h1><p className="mt-3 text-xs leading-5 text-slate-400">{reviewNote}</p></div><nav className="mt-3 space-y-1" aria-label={workspaceLabel}>{tabs.map((item) => { const Icon = item.icon; return <button key={item.key} type="button" onClick={() => { setTab(item.key); setSelected(null); }} className={cn('flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold', tab === item.key ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:bg-white/70')}><Icon className="h-4 w-4" />{item.label}</button>; })}</nav></aside><section>{error ? <div role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</div> : null}{selected ? <div className="space-y-4"><button type="button" onClick={() => setSelected(null)} className="min-h-10 text-sm font-semibold text-slate-500">{back}</button><article className="rounded-[26px] bg-white p-6 shadow-sm"><span className="text-xs font-semibold uppercase tracking-wide text-orange-600">{selected.business_name}</span><h1 className="mt-2 text-balance text-2xl font-semibold">{selected.title}</h1><p className="mt-3 text-pretty text-sm leading-6 text-slate-600">{selected.goal}</p><div className="mt-5 rounded-2xl bg-slate-50 p-4"><strong className="text-sm">{terms}</strong><OfferTerms offer={selected} /></div>{!['interested', 'needs_details', 'selected', 'not_selected', 'expired', 'declined', 'completed'].includes(selected.status) ? <div className="mt-5 flex flex-wrap gap-3"><Button onClick={() => void respond('interest')} className="gap-2 bg-emerald-700"><Check className="h-4 w-4" />{interest}</Button><Button variant="outline" onClick={() => void respond('decline')} className="gap-2"><X className="h-4 w-4" />{decline}</Button><Button variant="outline" onClick={() => void respond('block_category')} className="gap-2">{blockCategory}</Button></div> : null}</article><PublicationPanel offer={selected} onUpdated={setSelected} /><article className="rounded-[26px] bg-white p-6 shadow-sm"><div className="flex items-center gap-2"><MessageSquareText className="h-5 w-5 text-orange-600" /><h2 className="text-lg font-semibold">{conversation}</h2></div><div className="mt-4 space-y-3">{(selected.messages || []).map((item) => <div key={item.id} className={cn('max-w-[85%] rounded-2xl p-3 text-sm leading-6', item.sender_type === 'creator' ? 'ml-auto bg-slate-950 text-white' : 'bg-slate-100 text-slate-800')}>{item.body_text}</div>)}</div><Textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder={messageHint} className="mt-4 min-h-24 rounded-xl" /><div className="mt-3 flex gap-3"><Button onClick={() => void sendMessage()} disabled={!message.trim() || Boolean(busy)} className="gap-2 bg-slate-950"><Send className="h-4 w-4" />{send}</Button><Button variant="outline" onClick={() => void respond('needs_details')} disabled={!message.trim() || Boolean(busy)}>{requestDetails}</Button></div></article></div> : ['new', 'active', 'finished'].includes(tab) ? <><h1 className="text-2xl font-semibold">{tabs.find((item) => item.key === tab)?.label}</h1><p className="mt-2 text-sm text-slate-500">{creatorOfferCopy[language][0]}</p><div className="mt-5 grid gap-4 xl:grid-cols-2">{offers.length ? offers.map((offer) => <OfferCard key={offer.id} offer={offer} onOpen={(item) => void openOffer(item)} />) : <div className="rounded-[24px] border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{empty}</div>}</div></> : tab === 'profile' ? <ProfileEditor workspace={workspace} onSaved={load} /> : <div className="space-y-4"><AvailabilityEditor workspace={workspace} onSaved={load} /><NotificationEditor workspace={workspace} onSaved={load} /></div>}</section></div></main>;
};

const ProfileEditor = ({ workspace, onSaved }: { workspace: Workspace; onSaved: () => Promise<void> }) => {
  const { language } = useLanguage();
  const [, , , profileTitle] = creatorWorkspaceCopy[language];
  const [intro, name, city, area, availability, topics, formats, description, barter, saveLabel, saved, failed] = creatorProfileCopy[language];
  const profile = workspace.profile; const [form, setForm] = useState({ display_name: profile.display_name || '', description: profile.description || '', home_city: profile.home_city || profile.primary_city || '', home_district: profile.home_district || profile.primary_area || '', audience_size_band: profile.audience_size_band || 'unknown', availability_text: profile.availability_text || '', accepts_barter: profile.accepts_barter !== false, topics: (profile.topics || []).join(', '), formats: (profile.formats || []).join(', ') }); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await request('/profile', { method: 'PATCH', body: JSON.stringify({ ...form, topics: form.topics.split(',').map((item) => item.trim()).filter(Boolean), formats: form.formats.split(',').map((item) => item.trim()).filter(Boolean) }) }); setNotice(saved);
      await onSaved();
    } catch {
      setError(failed);
    } finally {
      setSaving(false);
    }
  };
  return <section className="rounded-[26px] bg-white p-6 shadow-sm"><h1 className="text-2xl font-semibold">{profileTitle}</h1><p className="mt-2 text-sm leading-6 text-slate-500">{intro}</p>{error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}{notice ? <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}<div className="mt-5 grid gap-3 sm:grid-cols-2"><Input value={form.display_name} onChange={(event) => setForm({ ...form, display_name: event.target.value })} aria-label={name} placeholder={name} /><Input value={form.home_city} onChange={(event) => setForm({ ...form, home_city: event.target.value })} aria-label={city} placeholder={city} /><Input value={form.home_district} onChange={(event) => setForm({ ...form, home_district: event.target.value })} aria-label={area} placeholder={area} /><Input value={form.availability_text} onChange={(event) => setForm({ ...form, availability_text: event.target.value })} aria-label={availability} placeholder={availability} /><Input value={form.topics} onChange={(event) => setForm({ ...form, topics: event.target.value })} aria-label={topics} placeholder={topics} /><Input value={form.formats} onChange={(event) => setForm({ ...form, formats: event.target.value })} aria-label={formats} placeholder={formats} /><Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} aria-label={description} placeholder={description} className="sm:col-span-2" /><label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3 text-sm"><input type="checkbox" checked={form.accepts_barter} onChange={(event) => setForm({ ...form, accepts_barter: event.target.checked })} />{barter}</label></div><Button onClick={() => void save()} disabled={saving} className="mt-4 bg-slate-950">{saveLabel}</Button></section>; };
const AvailabilityEditor = ({ workspace, onSaved }: { workspace: Workspace; onSaved: () => Promise<void> }) => {
  const { language } = useLanguage();
  const [title, intro, week, month, date, untilDate, indefinite, resume, categoriesLabel, example,
    saveCategories, resumed, paused, categoriesSaved, failed] = creatorAvailabilityCopy[language];
  const account = workspace.account;
  const [categories, setCategories] = useState((account.excluded_categories || []).join(', '));
  const [customUntil, setCustomUntil] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (pauseMode: 'active' | 'until' | 'indefinite', pausedUntil: string | null, success: string) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await request('/availability', {
        method: 'PATCH',
        body: JSON.stringify({
          pause_mode: pauseMode,
          paused_until: pausedUntil,
          excluded_categories: categories.split(',').map((item) => item.trim()).filter(Boolean),
        }),
      });
      setNotice(success);
      await onSaved();
    } catch {
      setError(failed);
    } finally {
      setSaving(false);
    }
  };

  const saveExistingPause = () => {
    if (account.paused_indefinitely) return save('indefinite', null, categoriesSaved);
    if (account.paused_until && Date.parse(account.paused_until) > Date.now()) {
      return save('until', account.paused_until, categoriesSaved);
    }
    return save('active', null, categoriesSaved);
  };

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">{intro}</p>
      {error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}
      {notice ? <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="outline" disabled={saving} onClick={() => void save('until', new Date(Date.now() + 7 * 86400000).toISOString(), paused)}>{week}</Button>
        <Button variant="outline" disabled={saving} onClick={() => void save('until', new Date(Date.now() + 30 * 86400000).toISOString(), paused)}>{month}</Button>
        <Input type="date" value={customUntil} onChange={(event) => setCustomUntil(event.target.value)} className="w-44" aria-label={date} />
        <Button variant="outline" disabled={!customUntil || saving} onClick={() => void save('until', new Date(`${customUntil}T23:59:59`).toISOString(), paused)}>{untilDate}</Button>
        <Button variant="outline" disabled={saving} onClick={() => void save('indefinite', null, paused)}>{indefinite}</Button>
        <Button disabled={saving} onClick={() => void save('active', null, resumed)} className="bg-slate-950">{resume}</Button>
      </div>
      <label className="mt-6 block text-sm font-semibold text-slate-800">
        {categoriesLabel}
        <Input value={categories} onChange={(event) => setCategories(event.target.value)} placeholder={example} className="mt-2 min-h-11" />
      </label>
      <Button variant="outline" disabled={saving} onClick={() => void saveExistingPause()} className="mt-3">{saveCategories}</Button>
    </section>
  );
};
const NotificationEditor = ({ workspace, onSaved }: { workspace: Workspace; onSaved: () => Promise<void> }) => {
  const preferences = workspace.account.notification_preferences || {};
  const { language } = useLanguage();
  const [title, intro, connected, ready, disconnectLabel, telegramLabel, disconnected, connectHint,
    opening, connectLabel, emailLabel, saving, saved, removed, failed] = creatorNotificationsCopy[language];
  const [, , , , , , , , , saveLabel] = creatorProfileCopy[language];
  const [telegram, setTelegram] = useState(preferences.telegram !== false);
  const [email, setEmail] = useState(preferences.email !== false);
  const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  useEffect(() => { setTelegram((workspace.account.notification_preferences || {}).telegram !== false); setEmail((workspace.account.notification_preferences || {}).email !== false); }, [workspace.account.notification_preferences]);
  const connect = async () => { setBusy('connect'); setError(''); try { await openTelegramConnection(); } catch { setError(failed); setBusy(''); } };
  const disconnect = async () => { setBusy('disconnect'); setError(''); setNotice(''); try { await request('/telegram', { method: 'DELETE' }); setNotice(removed); await onSaved(); } catch { setError(failed); } finally { setBusy(''); } };
  const save = async () => { setBusy('save'); setError(''); setNotice(''); try { await request('/notifications', { method: 'PATCH', body: JSON.stringify({ telegram: workspace.account.telegram_connected ? telegram : false, email }) }); setNotice(saved); await onSaved(); } catch { setError(failed); } finally { setBusy(''); } };
  return <section className="rounded-[26px] bg-white p-6 shadow-sm"><h1 className="text-balance text-2xl font-semibold">{title}</h1><p className="mt-2 text-pretty text-sm leading-6 text-slate-500">{intro}</p>{error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}{notice ? <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}{workspace.account.telegram_connected ? <div className="mt-5 rounded-2xl bg-sky-50 p-4 shadow-[inset_0_0_0_1px_rgba(2,132,199,0.14)]"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sky-700 shadow-sm"><Bot className="h-5 w-5" /></span><div><strong className="text-sm text-slate-900">{connected}</strong><p className="mt-0.5 text-xs text-slate-600">{workspace.account.telegram_username ? `@${workspace.account.telegram_username.replace(/^@/, '')}` : ready}</p></div></div><Button type="button" variant="ghost" onClick={() => void disconnect()} disabled={Boolean(busy)} className="min-h-10 text-slate-600 transition-transform active:scale-[0.96]">{disconnectLabel}</Button></div><label className="mt-4 flex min-h-12 items-center gap-3 rounded-xl bg-white px-4 text-sm shadow-sm"><input type="checkbox" checked={telegram} onChange={(event) => setTelegram(event.target.checked)} />{telegramLabel}</label></div> : <div className="mt-5 rounded-2xl bg-slate-50 p-4 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-sky-700 shadow-sm"><Bot className="h-5 w-5" /></span><div><strong className="text-sm text-slate-900">{disconnected}</strong><p className="mt-1 text-pretty text-xs leading-5 text-slate-600">{connectHint}</p></div></div><Button type="button" onClick={() => void connect()} disabled={Boolean(busy)} className="mt-4 min-h-11 gap-2 rounded-xl bg-[#229ED9] text-white transition-transform hover:bg-[#1f91c7] active:scale-[0.96]"><Bot className="h-4 w-4" />{busy === 'connect' ? opening : connectLabel}</Button></div>}<label className="mt-3 flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 text-sm"><input type="checkbox" checked={email} onChange={(event) => setEmail(event.target.checked)} />{emailLabel}</label><Button onClick={() => void save()} disabled={Boolean(busy)} className="mt-4 min-h-11 bg-slate-950 transition-transform active:scale-[0.96]">{busy === 'save' ? saving : saveLabel}</Button></section>;
};
