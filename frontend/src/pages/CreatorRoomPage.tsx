import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Check, CircleAlert, ExternalLink, Loader2, MapPin, MessageSquareText, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { newAuth } from '@/lib/auth_new';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { creatorOfferCopy, creatorOfferStatusLabel, creatorPublicationCopy } from '@/i18n/creatorOfferCopy';
import { creatorRoomCopy, creatorRoomMaterialsCopy, creatorRoomResponseCopy } from '@/i18n/creatorRoomCopy';
import { urlWithLanguage } from '@/i18n/languagePreference';

type RoomDeliverable = {
  id: string;
  platform: string;
  deliverable_type: string;
  due_at?: string | null;
  publication_url?: string | null;
  verification_status: string;
  tracking?: {
    tracked_url?: string | null;
    promo_code?: string | null;
    cta?: string | null;
  };
  measurement_checkpoints?: Array<{
    checkpoint: '24h' | '7d' | '14d';
    status: 'pending' | 'completed' | 'skipped';
    due_at: string;
  }>;
};

type CreatorRoom = {
  status: string;
  display_name: string;
  campaign_title: string;
  campaign_goal: string;
  business_name: string;
  business_city?: string;
  business_address?: string;
  formats?: string[];
  offer?: Record<string, unknown>;
  budget?: Record<string, unknown>;
  period?: Record<string, unknown>;
  agreed_terms?: Record<string, unknown>;
  media_kit_url?: string | null;
  availability_text?: string | null;
  preferred_contact?: string | null;
  deliverables?: RoomDeliverable[];
  portal_url?: string | null;
};

export const CreatorRoomPage = () => {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [loadingLabel, unavailable, newLink, privateOffer, from] = creatorRoomCopy[language];
  const [formats, pending, rights, note, accept, decline, changes, commentHint, sendChanges,
    accepted, declined, shared, failed] = creatorRoomResponseCopy[language];
  const [profile, profileIntro, mediaKit, contact, availabilityLabel, saveProfile, materials,
    empty, addLink, chooseMaterial, day, week, fortnight, done, metricsNote, recommend,
    recommendIntro, name, publicLink, sendRecommendation, cta] = creatorRoomMaterialsCopy[language];
  const [, , , , pendingPublication, openPublication, promo, tracking, , , , post, story, video, review,
    publicationLink, , stats, period, choosePeriod, reachLabel, viewsLabel, , saveStats] = creatorPublicationCopy[language];
  const formatLabels: Record<string, string> = {post, story, video, review};
  const checkpointLabels: Record<string, string> = {'24h': day, '7d': week, '14d': fortnight};
  const [room, setRoom] = useState<CreatorRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [comment, setComment] = useState('');
  const [publicationUrl, setPublicationUrl] = useState('');
  const [selectedDeliverable, setSelectedDeliverable] = useState('');
  const [selectedCheckpoint, setSelectedCheckpoint] = useState('');
  const [reach, setReach] = useState('');
  const [views, setViews] = useState('');
  const [mediaKitUrl, setMediaKitUrl] = useState('');
  const [availability, setAvailability] = useState('');
  const [preferredContact, setPreferredContact] = useState('');
  const [recommendedName, setRecommendedName] = useState('');
  const [recommendedUrl, setRecommendedUrl] = useState('');

  const loadRoom = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/public/${encodeURIComponent(token)}`);
      if (response.room?.portal_url) {
        const destination = new URL(response.room.portal_url, window.location.origin);
        if (destination.origin === window.location.origin) {
          navigate(urlWithLanguage(destination.pathname, destination.search, destination.hash, language), { replace: true });
        } else {
          navigate(response.room.portal_url, { replace: true });
        }
        return;
      }
      setRoom(response.room || null);
      setMediaKitUrl(String(response.room?.media_kit_url || ''));
      setAvailability(String(response.room?.availability_text || ''));
      setPreferredContact(String(response.room?.preferred_contact || ''));
    } catch {
      setRoom(null);
    } finally {
      setLoading(false);
    }
  }, [language, navigate, token]);

  useEffect(() => { void loadRoom(); }, [loadRoom]);

  const submit = async (action: string, payload: Record<string, unknown> = {}) => {
    setBusy(action);
    setError('');
    setNotice('');
    try {
      const response = await newAuth.makeRequest(`/promotion/influencers/public/${encodeURIComponent(token)}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, ...payload }),
      });
      setRoom(response.room || null);
      setNotice(action === 'accept' ? accepted : action === 'decline' ? declined : shared);
      setComment('');
      setPublicationUrl('');
    } catch {
      setError(failed);
    } finally {
      setBusy('');
    }
  };

  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50"><div className="text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin motion-reduce:animate-none" />{loadingLabel}</div></main>;
  if (!room) return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><CircleAlert className="mx-auto h-8 w-8 text-rose-600" /><h1 className="mt-4 text-xl font-semibold text-slate-950">{unavailable}</h1><p className="mt-2 text-sm leading-6 text-slate-500">{newLink}</p></div></main>;

  const deliverables = room.deliverables || [];
  const publishedDeliverables = deliverables.filter((item) => item.publication_url);
  const metricDeliverable = publishedDeliverables.find((item) => item.id === selectedDeliverable);

  return <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-950 antialiased sm:px-6 sm:py-12">
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="rounded-[30px] bg-slate-950 p-7 text-white shadow-[0_20px_60px_-34px_rgba(15,23,42,0.8)] sm:p-9">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">{privateOffer}</div>
        <h1 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{room.campaign_title}</h1>
        <p className="mt-3 text-pretty text-sm leading-6 text-slate-300">{room.campaign_goal}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm"><span className="rounded-full bg-white/10 px-3 py-1.5">{creatorOfferStatusLabel(language, room.status)}</span><span className="inline-flex items-center gap-2 text-slate-300"><MapPin className="h-4 w-4" />{[room.business_city, room.business_address].filter(Boolean).join(' · ') || creatorOfferCopy[language][1]}</span></div>
      </header>

      {error ? <div role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div> : null}
      {notice ? <div role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div> : null}

      <section className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]">
        <div className="text-sm text-slate-500">{from}</div><h2 className="mt-1 text-2xl font-semibold">{room.business_name}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{formats}</div><div className="mt-2 text-sm leading-6">{room.formats?.join(', ') || pending}</div></div><div className="rounded-2xl bg-slate-50 p-4"><div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{rights}</div><div className="mt-2 text-sm leading-6">{note}</div></div></div>
        {['declined', 'completed'].includes(room.status) ? null : <div className="mt-6 flex flex-wrap gap-3"><Button onClick={() => void submit('accept')} disabled={Boolean(busy)} className="min-h-11 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800">{busy === 'accept' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}{accept}</Button><Button variant="outline" onClick={() => void submit('decline')} disabled={Boolean(busy)} className="min-h-11 rounded-xl"><X className="mr-2 h-4 w-4" />{decline}</Button></div>}
      </section>

      <section className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><div className="flex items-center gap-3"><MessageSquareText className="h-5 w-5 text-amber-600" /><h2 className="text-xl font-semibold">{changes}</h2></div><Textarea value={comment} onChange={(event) => setComment(event.target.value)} aria-label={commentHint} placeholder={commentHint} className="mt-4 min-h-28 rounded-xl" /><Button variant="outline" onClick={() => void submit('propose_changes', { comment })} disabled={Boolean(busy) || !comment.trim()} className="mt-3 min-h-11 rounded-xl">{sendChanges}</Button></section>

      <section className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><h2 className="text-xl font-semibold">{profile}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{profileIntro}</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><Input value={mediaKitUrl} onChange={(event) => setMediaKitUrl(event.target.value)} aria-label={mediaKit} placeholder={mediaKit} className="min-h-11 rounded-xl" /><Input value={preferredContact} onChange={(event) => setPreferredContact(event.target.value)} aria-label={contact} placeholder={contact} className="min-h-11 rounded-xl" /><Input value={availability} onChange={(event) => setAvailability(event.target.value)} aria-label={availabilityLabel} placeholder={availabilityLabel} className="min-h-11 rounded-xl sm:col-span-2" /></div><Button variant="outline" onClick={() => void submit('update_profile', { media_kit_url: mediaKitUrl, preferred_contact: preferredContact, availability_text: availability })} disabled={Boolean(busy) || (!mediaKitUrl.trim() && !preferredContact.trim() && !availability.trim())} className="mt-3 min-h-11 rounded-xl">{saveProfile}</Button></section>

      <section className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><h2 className="text-xl font-semibold">{materials}</h2>{deliverables.length ? <div className="mt-4 space-y-2">{deliverables.map((item) => <div key={item.id} className="rounded-xl bg-slate-50 px-4 py-3 text-sm"><div className="flex items-center justify-between gap-3"><span>{item.platform} · {formatLabels[item.deliverable_type] ?? item.deliverable_type}</span>{item.publication_url ? <a href={item.publication_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-500 underline underline-offset-4">{openPublication}<ExternalLink className="h-3.5 w-3.5" /></a> : <span className="text-slate-500">{pendingPublication}</span>}</div>{item.tracking?.cta ? <div className="mt-3 text-xs leading-5 text-slate-600">{cta}: {item.tracking.cta}</div> : null}{item.tracking?.promo_code ? <div className="mt-1 text-xs text-slate-600">{promo}: <span className="font-semibold tabular-nums">{item.tracking.promo_code}</span></div> : null}{item.tracking?.tracked_url ? <div className="mt-1 break-all text-xs text-slate-600">{tracking}: <a href={item.tracking.tracked_url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{item.tracking.tracked_url}</a></div> : null}</div>)}</div> : <p className="mt-2 text-sm text-slate-500">{empty}</p>}<div className="mt-5 flex flex-col gap-3 sm:flex-row"><Input value={publicationUrl} onChange={(event) => setPublicationUrl(event.target.value)} aria-label={publicationLink} placeholder={publicationLink} className="min-h-11 rounded-xl" /><Button onClick={() => void submit('add_publication', { publication_url: publicationUrl, deliverable_id: deliverables.find((item) => !item.publication_url)?.id })} disabled={Boolean(busy) || !publicationUrl.trim()} className="min-h-11 shrink-0 rounded-xl bg-slate-950 text-white">{addLink}</Button></div></section>

      {publishedDeliverables.length ? <section className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><div className="flex items-center gap-3"><BarChart3 className="h-5 w-5 text-amber-600" /><h2 className="text-xl font-semibold">{stats}</h2></div><select aria-label={materials} value={selectedDeliverable} onChange={(event) => { setSelectedDeliverable(event.target.value); setSelectedCheckpoint(''); }} className="mt-4 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{chooseMaterial}</option>{publishedDeliverables.map((item) => <option key={item.id} value={item.id}>{item.platform} · {formatLabels[item.deliverable_type] ?? item.deliverable_type}</option>)}</select>{metricDeliverable?.measurement_checkpoints?.length ? <select aria-label={period} value={selectedCheckpoint} onChange={(event) => setSelectedCheckpoint(event.target.value)} className="mt-3 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">{choosePeriod}</option>{metricDeliverable.measurement_checkpoints.map((item) => <option key={item.checkpoint} value={item.checkpoint} disabled={item.status === 'completed'}>{checkpointLabels[item.checkpoint] ?? item.checkpoint}{item.status === 'completed' ? ` · ${done}` : ''}</option>)}</select> : null}<div className="mt-3 grid gap-3 sm:grid-cols-2"><Input value={reach} onChange={(event) => setReach(event.target.value)} inputMode="numeric" aria-label={reachLabel} placeholder={reachLabel} className="min-h-11 rounded-xl" /><Input value={views} onChange={(event) => setViews(event.target.value)} inputMode="numeric" aria-label={viewsLabel} placeholder={viewsLabel} className="min-h-11 rounded-xl" /></div><p className="mt-3 text-xs leading-5 text-slate-500">{metricsNote}</p><Button variant="outline" onClick={() => void submit('add_metrics', { deliverable_id: selectedDeliverable, checkpoint: selectedCheckpoint || undefined, reach: Number(reach || 0), views: Number(views || 0) })} disabled={Boolean(busy) || !selectedDeliverable || Boolean(metricDeliverable?.measurement_checkpoints?.length && !selectedCheckpoint)} className="mt-3 min-h-11 rounded-xl">{saveStats}</Button></section> : null}

      <section className="rounded-[26px] bg-white p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]"><h2 className="text-xl font-semibold">{recommend}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{recommendIntro}</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><Input value={recommendedName} onChange={(event) => setRecommendedName(event.target.value)} aria-label={name} placeholder={name} className="min-h-11 rounded-xl" /><Input value={recommendedUrl} onChange={(event) => setRecommendedUrl(event.target.value)} aria-label={publicLink} placeholder={publicLink} className="min-h-11 rounded-xl" /></div><Button variant="outline" onClick={() => void submit('recommend_creator', { display_name: recommendedName, url: recommendedUrl })} disabled={Boolean(busy) || !recommendedName.trim() || !recommendedUrl.trim()} className="mt-3 min-h-11 rounded-xl">{sendRecommendation}</Button></section>
    </div>
  </main>;
};
