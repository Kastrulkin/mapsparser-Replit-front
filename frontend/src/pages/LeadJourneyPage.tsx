import { ArrowLeft, ArrowRight, BadgeDollarSign, Bot, Check, FilePenLine, Handshake, Loader2, MapPinned, Megaphone, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';

import { LocalOSLogo } from '@/components/LocalOSLogo';
import { PublicBrandBackdrop } from '@/components/PublicBrandBackdrop';
import SeoMeta from '@/components/SeoMeta';
import { Button } from '@/components/ui/button';
import { growthPromotionPath, promotionLinkSearch } from '@/content/promotionContent';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { localizePublicLeadJourneyDirections, publicLeadJourneyCopyFor, type PublicLeadJourneyCopy } from '@/i18n/publicLeadJourneyCopy';
import {
	isLeadJourneyKey,
	leadJourneyDirections,
	leadJourneyKeyForFlow,
	loadPublicLeadJourney,
	preparePublicOpportunity,
	saveLeadJourneyIntent,
	saveLeadJourneyToken,
	trackPublicJourneyEvent,
	type JourneyOpportunity,
	type LeadJourneyDirection,
	type LeadJourneyKey,
	type PublicLeadJourney,
} from '@/lib/leadJourney';

const directionIcon = (key: LeadJourneyKey) => key === 'influencers' ? Megaphone : key === 'partnerships' ? Handshake : key === 'content' ? FilePenLine : key === 'automation' ? Bot : key === 'average_ticket' ? BadgeDollarSign : MapPinned;
const flowForKey = (key: LeadJourneyKey) => key === 'influencers' ? 'influencer' : key === 'partnerships' ? 'partnership' : key;

const DirectionCard = ({ direction, opportunity, onOpen, copy, landing, secondary = false }: { direction: LeadJourneyDirection; opportunity?: JourneyOpportunity; onOpen: () => void; copy: PublicLeadJourneyCopy; landing?: string; secondary?: boolean }) => {
  const Icon = directionIcon(direction.key);
  const layout = "group flex min-h-64 flex-col rounded-[28px] bg-white p-6 text-left shadow-[0_0_0_1px_rgba(15,23,42,0.07),0_18px_55px_-35px_rgba(15,23,42,0.45)] transition-[box-shadow,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2";
  const interactive = "hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_rgba(217,164,6,0.28),0_24px_70px_-32px_rgba(15,23,42,0.42)] active:scale-[0.96]";
  const className = secondary ? layout : `${layout} ${interactive}`;
  const body = (
    <>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-slate-950"><Icon className="h-6 w-6" /></span>
      <span className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">{direction.eyebrow}</span>
      <strong className="mt-2 text-balance text-xl leading-7 text-slate-950">{opportunity?.title || direction.title}</strong>
      <span className="mt-3 flex-1 text-pretty text-sm leading-6 text-slate-600">{opportunity?.summary || direction.preview}</span>
      {opportunity?.count ? <span className="mt-3 text-xs tabular-nums text-slate-500">{copy.moreOptions} {opportunity.count}</span> : null}
      <span className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-950">{secondary ? copy.secondary : direction.choiceCta || copy.defaultChoice}{!secondary ? <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /> : null}</span>
    </>
  );
  if (landing) return <Link to={landing} className={className}>{body}</Link>;
  return <button type="button" onClick={onOpen} disabled={secondary} className={className}>{body}</button>;
};

export default function LeadJourneyPage() {
  const { token = '' } = useParams();
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const landing = token ? undefined : growthPromotionPath(params.get('direction'));
  if (landing) {
    for (const key of ['direction', 'step', '__localos_reload']) params.delete(key);
    return <Navigate to={{ pathname: landing, search: params.toString(), hash }} replace />;
  }
  return <LeadJourneyContent key={token} token={token} />;
}

function LeadJourneyContent({ token }: { token: string }) {
  const { language } = useLanguage();
  const copy = useMemo(() => publicLeadJourneyCopyFor(language), [language]);
  const localizedDirections = useMemo(() => localizePublicLeadJourneyDirections(leadJourneyDirections, language), [language]);
  const customerDirections = useMemo(() => localizedDirections.filter((direction) => growthPromotionPath(direction.key)), [localizedDirections]);
  const workDirections = useMemo(() => localizedDirections.filter((direction) => !growthPromotionPath(direction.key)), [localizedDirections]);
  const [searchParams, setSearchParams] = useSearchParams();
  const updateSearchParams = useLatestCallback(setSearchParams);
  const setJourneyStep = (direction?: LeadJourneyKey, step?: 'detail' | 'result', replace = false) => {
    updateSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (direction && step) {
        next.set('direction', direction);
        next.set('step', step);
      } else {
        next.delete('direction');
        next.delete('step');
      }
      return next;
    }, { replace });
  };
  const updateJourneyStep = useLatestCallback(setJourneyStep);
  const preparationRevision = useRef(0);
  const initialKey = searchParams.get('direction');
  const [selectedKey, setSelectedKey] = useState<LeadJourneyKey | null>(isLeadJourneyKey(initialKey) ? initialKey : null);
  const [prepared, setPrepared] = useState(searchParams.get('step') === 'result' && isLeadJourneyKey(initialKey));
  const [journey, setJourney] = useState<PublicLeadJourney | null>(null);
  const [journeyLoading, setJourneyLoading] = useState(Boolean(token));
  const [journeyError, setJourneyError] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [partialPreview, setPartialPreview] = useState<{ mechanic?: string; message_excerpt?: string } | null>(null);
  const selected = useMemo(() => localizedDirections.find((direction) => direction.key === selectedKey) || null, [localizedDirections, selectedKey]);
  const opportunityForKey = (key: LeadJourneyKey | null) => journey?.opportunities.find((item) => item.flow_type === (key ? flowForKey(key) : ''));
  const selectedOpportunity = opportunityForKey(selectedKey);
  const journeySelectedKey = leadJourneyKeyForFlow(journey?.selected_flow);

  useEffect(() => {
    if (!token) return;
    let active = true;
    saveLeadJourneyToken(token);
    void loadPublicLeadJourney(token)
      .then((value) => {
        if (!active) return;
        setJourney(value);
        setJourneyError(false);
        const selectedFromJourney = leadJourneyKeyForFlow(value.selected_flow);
        if (selectedFromJourney) {
          setSelectedKey(selectedFromJourney);
          updateJourneyStep(selectedFromJourney, 'detail', true);
        }
        void trackPublicJourneyEvent(token, 'lead_link_opened');
      })
      .catch(() => { if (active) setJourneyError(true); })
      .finally(() => { if (active) setJourneyLoading(false); });
    return () => {
      active = false;
      preparationRevision.current += 1;
    };
  }, [token, updateJourneyStep]);

  const openDirection = (key: LeadJourneyKey) => {
    preparationRevision.current += 1;
    setPreparing(false);
    setSelectedKey(key);
    setPrepared(false);
    setPartialPreview(null);
    setJourneyError(false);
    updateJourneyStep(key, 'detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const opportunity = opportunityForKey(key);
    if (token && opportunity) void trackPublicJourneyEvent(token, 'opportunity_preview_clicked', opportunity);
  };

  const goBack = () => {
    preparationRevision.current += 1;
    setPreparing(false);
    setSelectedKey(null);
    setPrepared(false);
    setPartialPreview(null);
    setJourneyError(false);
    updateJourneyStep();
  };

  const prepare = async () => {
    if (!selected) return;
    const revision = ++preparationRevision.current;
    if (token && selectedOpportunity) {
      setPreparing(true);
      setJourneyError(false);
      try {
        const value = await preparePublicOpportunity(token, selectedOpportunity);
        if (revision !== preparationRevision.current) return;
        setPartialPreview(value.partial_result || null);
        void trackPublicJourneyEvent(token, 'partial_result_viewed', selectedOpportunity);
      } catch {
        if (revision !== preparationRevision.current) return;
        setJourneyError(true);
        setPreparing(false);
        return;
      }
      setPreparing(false);
    }
    setPrepared(true);
    updateJourneyStep(selected.key, 'result');
  };

  const registrationParams = new URLSearchParams({ tab: 'register', source: 'lead_journey', lang: language });
  if (selected) registrationParams.set('journey', selected.key);
  if (token) registrationParams.set('journey_token', token);
  if (journey?.business?.name) registrationParams.set('business_name', journey.business.name);
  if (journey?.business?.city) registrationParams.set('business_city', journey.business.city);
  if (journey?.business?.address) registrationParams.set('business_address', journey.business.address);
  const registrationUrl = `/login?${registrationParams.toString()}`;

  const featurePath = selected ? `/growth?direction=${selected.key}` : '/growth';
  const canonicalPath = token ? `/start/${token}` : featurePath + (language === 'ru' ? '' : `${selected ? '&' : '?'}lang=${language}`);
  const homeUrl = `/${promotionLinkSearch(searchParams.toString(), language)}`;

  if (journeyLoading) return <main className="relative isolate grid min-h-screen overflow-hidden bg-[#f7f7f5]"><PublicBrandBackdrop fullHeight /><div className="place-self-center text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-amber-600" /><p className="mt-3 text-sm text-slate-600">{copy.loading}</p></div></main>;
  if (journeyError && !journey) return <main className="relative isolate grid min-h-screen overflow-hidden bg-[#f7f7f5] px-4"><PublicBrandBackdrop fullHeight /><section className="max-w-xl place-self-center rounded-[28px] bg-white p-8 text-center shadow-[0_20px_60px_rgba(15,23,42,0.10)]"><h1 className="text-balance text-2xl font-semibold">{copy.unavailableTitle}</h1><Button asChild className="mt-6 min-h-11"><Link to={homeUrl}>{copy.unavailableBack}</Link></Button></section></main>;

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#f7f7f5] px-4 py-10 text-slate-950 sm:px-6 sm:py-16 lg:px-8">
      <PublicBrandBackdrop fullHeight />
      <SeoMeta title={selected && !token ? `${selected.detailTitle} — LocalOS` : copy.seoTitle} description={selected && !token ? selected.detail : copy.seoDescription} path={canonicalPath} />
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-4">
          {selected && !journeySelectedKey ? <button type="button" onClick={goBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"><ArrowLeft className="h-4 w-4" />{copy.allDirections}</button> : <Link to={homeUrl} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-950"><ArrowLeft className="h-4 w-4" />{copy.home}</Link>}
          <Link to={homeUrl} className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl transition-[opacity,scale] hover:opacity-75 active:scale-[0.96]">
            <LocalOSLogo compact />
          </Link>
        </div>

        {!selected ? <>
          <section className="mx-auto max-w-4xl pb-10 pt-12 text-center sm:pb-14 sm:pt-16"><span className="text-sm font-bold uppercase tracking-[0.16em] text-amber-700">{copy.eyebrow}</span><h1 className="mt-4 text-balance text-4xl font-bold tracking-[-0.045em] sm:text-6xl">{copy.title}</h1><p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-8 text-slate-600">{copy.intro}</p></section>
          <section aria-labelledby="customer-directions-title">
            <h2 id="customer-directions-title" className="text-balance text-2xl font-bold tracking-[-0.025em]">{copy.customers}</h2>
            <p className="mt-2 text-pretty text-sm leading-6 text-slate-600">{copy.customersIntro}</p>
            <div className="mt-5 grid gap-4 lg:grid-cols-3">{customerDirections.map((direction) => {
              const landing = token ? undefined : growthPromotionPath(direction.key);
              return <DirectionCard key={direction.key} direction={direction} opportunity={opportunityForKey(direction.key)} onOpen={() => openDirection(direction.key)} copy={copy} landing={landing ? landing + promotionLinkSearch(searchParams.toString()) : undefined} />;
            })}</div>
          </section>
          <section aria-labelledby="work-directions-title" className="mt-12">
            <h2 id="work-directions-title" className="text-balance text-2xl font-bold tracking-[-0.025em]">{copy.work}</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">{workDirections.map((direction) => <DirectionCard key={direction.key} direction={direction} opportunity={opportunityForKey(direction.key)} onOpen={() => openDirection(direction.key)} copy={copy} />)}</div>
          </section>
        </> : <section className="mx-auto max-w-4xl pt-10 sm:pt-14">
          <div className="overflow-hidden rounded-[32px] bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_24px_70px_rgba(15,23,42,0.10)]">
            <div className="bg-slate-950 p-6 text-white sm:p-10"><span className="text-sm font-bold uppercase tracking-[0.14em] text-amber-400">{selected.eyebrow}</span><h1 className="mt-3 text-balance text-3xl font-bold tracking-[-0.035em] sm:text-5xl">{prepared ? selected.resultTitle : selectedOpportunity?.title || selected.detailTitle}</h1><p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-slate-300">{prepared ? copy.resultPreview : selectedOpportunity?.reason || selected.detail}</p></div>
            <div className="p-6 sm:p-10">
              {!prepared ? <>
                {selected.detailSections ? <section aria-label={copy.howItWorks} className="grid gap-8 sm:grid-cols-2">{selected.detailSections.map((section) => <div key={section.title}><h2 className="text-balance text-xl font-bold tracking-[-0.025em]">{section.title}</h2><ul className="mt-4 space-y-3">{section.items.map((item) => <li key={item} className="flex gap-3 text-pretty text-sm leading-6 text-slate-700"><Check className="mt-1 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" /><span>{item}</span></li>)}</ul></div>)}</section> : <><section aria-labelledby="journey-steps-title"><h2 id="journey-steps-title" className="text-balance text-2xl font-bold tracking-[-0.025em]">{copy.howItWorks}</h2><ol className="mt-6 grid gap-6 sm:grid-cols-2">{selected.steps.map((step, index) => <li key={step.title} className="grid grid-cols-[2.75rem_1fr] gap-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 text-sm font-bold tabular-nums text-slate-950">{index + 1}</span><span><strong className="block text-base text-slate-950">{step.title}</strong><span className="mt-1 block text-pretty text-sm leading-6 text-slate-600">{step.description}</span></span></li>)}</ol></section><section className="mt-9 grid gap-4 border-t border-slate-200 pt-7 sm:grid-cols-2" aria-label={copy.processRoles}><div><strong className="text-sm uppercase tracking-[0.12em] text-slate-950">{copy.businessRoleTitle}</strong><p className="mt-2 text-pretty text-sm leading-6 text-slate-600">{selected.businessRole}</p></div><div><strong className="text-sm uppercase tracking-[0.12em] text-slate-950">{copy.localosRoleTitle}</strong><p className="mt-2 text-pretty text-sm leading-6 text-slate-600">{selected.localosRole}</p></div></section></>}
                {selectedOpportunity?.public_url ? <a href={selectedOpportunity.public_url} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-10 items-center font-semibold underline decoration-amber-400 underline-offset-4">{copy.publicExample}</a> : null}
                {token && selectedOpportunity ? <Button type="button" onClick={() => void prepare()} disabled={preparing} className="mt-7 min-h-12 w-full rounded-xl bg-slate-950 text-base text-white transition-[background-color,scale] hover:bg-slate-800 active:scale-[0.96] sm:w-auto">{preparing ? <Loader2 className="h-5 w-5 animate-spin" /> : null}{selected.prepareLabel}<ArrowRight className="h-5 w-5" /></Button> : <div className="mt-9 grid gap-5 rounded-2xl bg-amber-100 p-5 shadow-[0_0_0_1px_rgba(217,164,6,0.24)] sm:grid-cols-[1fr_auto] sm:items-center"><div><strong className="text-lg">{selected.continueTitle || copy.continueTitle}</strong><p className="mt-1 text-pretty text-sm leading-6 text-slate-700">{selected.continueText || copy.continueText}</p></div><Button asChild className="min-h-12 rounded-xl bg-slate-950 px-5 text-white transition-[background-color,scale] hover:bg-slate-800 active:scale-[0.96]"><Link to={registrationUrl} onClick={() => saveLeadJourneyIntent(selected.key)}>{copy.continueButton}<ArrowRight className="h-5 w-5" /></Link></Button></div>}
              </> : <>
                <div className="overflow-hidden rounded-2xl shadow-[0_0_0_1px_rgba(15,23,42,0.10)]">{selected.resultPreview.map((item) => <div key={item} className="flex min-h-16 items-start gap-3 px-4 py-4 shadow-[inset_0_-1px_rgba(15,23,42,0.06)] last:shadow-none sm:px-5"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="h-4 w-4" /></span><span className="text-pretty text-sm leading-6 text-slate-700">{item}</span></div>)}</div>
                {partialPreview?.mechanic || selectedOpportunity?.mechanic ? <div className="mt-5 rounded-2xl bg-emerald-50 p-5 text-sm leading-6 text-emerald-950"><strong className="block">{copy.recommendedMechanic}</strong><span className="mt-1 block">{partialPreview?.mechanic || selectedOpportunity?.mechanic}</span>{partialPreview?.message_excerpt || selectedOpportunity?.message_excerpt ? <span className="mt-3 block italic">«{partialPreview?.message_excerpt || selectedOpportunity?.message_excerpt}…»</span> : null}</div> : null}
                <div className="relative mt-5 overflow-hidden rounded-2xl bg-slate-100 p-5"><div className="select-none space-y-2 opacity-30 blur-[3px]" aria-hidden="true"><div className="h-3 w-4/5 rounded bg-slate-500" /><div className="h-3 w-full rounded bg-slate-400" /><div className="h-3 w-2/3 rounded bg-slate-500" /></div><div className="absolute inset-0 grid place-items-center p-5 text-center text-sm font-semibold text-slate-800">{selected.lockedResult}</div></div>
                <div className="mt-7 grid gap-5 rounded-2xl bg-amber-100 p-5 shadow-[0_0_0_1px_rgba(217,164,6,0.24)] sm:grid-cols-[1fr_auto] sm:items-center"><div><strong className="text-lg">{copy.openDirection}</strong><p className="mt-1 text-pretty text-sm leading-6 text-slate-700">{copy.openDirectionText}</p></div><Button asChild className="min-h-12 rounded-xl bg-slate-950 px-5 text-white transition-[background-color,scale] hover:bg-slate-800 active:scale-[0.96]"><Link to={registrationUrl} onClick={() => { saveLeadJourneyIntent(selected.key); if (token) { saveLeadJourneyToken(token); void trackPublicJourneyEvent(token, 'registration_started', selectedOpportunity); } }}>{copy.continueButton}<ArrowRight className="h-5 w-5" /></Link></Button></div>
              </>}
              {journeyError ? <p role="alert" className="mt-4 text-sm text-red-700">{copy.prepareError}</p> : null}
            </div>
          </div>
          <p className="mt-5 flex items-start gap-2 text-pretty text-xs leading-5 text-slate-700"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{copy.approvalNote}</p>
          {journeySelectedKey ? <section className="mt-10 border-t border-slate-200 pt-8" aria-label={copy.otherTitle}><h2 className="text-balance text-xl font-semibold text-slate-950">{copy.otherTitle}</h2><p className="mt-2 text-pretty text-sm text-slate-600">{copy.otherText}</p><div className="mt-5 grid gap-3 md:grid-cols-3">{localizedDirections.filter((direction) => direction.key !== journeySelectedKey).slice(0, 3).map((direction) => <DirectionCard key={direction.key} direction={direction} opportunity={opportunityForKey(direction.key)} onOpen={() => undefined} copy={copy} secondary />)}</div></section> : null}
        </section>}
      </div>
    </main>
  );
}
