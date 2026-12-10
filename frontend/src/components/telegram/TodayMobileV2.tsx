import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { describeTodayLocation, type TodayLocationAttention } from '@/i18n/todayLocationAttention';
import { todaySystemTaskCopy, todayTaskCopy } from '@/i18n/todayTaskCopy';
import { todayActivityCopy, todayActivityTime, todayMessageCount, todayPulseCopy, todayWorkCopy } from '@/i18n/todayActivityCopy';
import type { Language } from '@/i18n/LanguageContext.logic';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { getTodayPageCopy } from '@/i18n/todayPageCopy';
import { TodayChatEntry } from './TodayChatEntry';
import { miniAppChannel } from "@/lib/miniAppPlatform";
import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  Activity,
  ChevronDown,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
} from 'lucide-react';
import { GrowthLoopPanel, type AnalyticsLevel, type AnalyticsModule, type DataHealth, type GrowthLoop, type GrowthRhythm, type LocationBreakdown, type NetworkSummary, type ProblemLocation } from '@/components/telegram/GrowthLoopPanel';
import { Button } from '@/components/ui/button';
import { JourneyActionCard } from '@/components/journey/JourneyActionCard';
import type { JourneyAction } from '@/lib/leadJourney';

export type TodayFocusAction = {
  priority?: number;
  location_attention?: TodayLocationAttention;
  id?: string;
  title?: string;
  reason?: string;
  expected_outcome?: string;
  cta_label?: string;
  screen?: string;
  count?: number;
  target_scope?: { kind?: string; id?: string; itemId?: string };
};

export type TodayActivityItem = {
  kind?: string;
  cta_label?: string;
  status?: string;
  entity_type?: string;
  entity_id?: string;
  flow?: string;
  urgency?: string;
  preview?: string | null;
  due_at?: string;
  id?: string;
  title?: string;
  description?: string;
  stage?: string;
  source?: string;
  occurred_at?: string;
  last_discussed_at?: string;
  progress?: number | null;
  screen?: string;
  business_id?: string;
  business_name?: string;
};

export type CommunityPulseItem = TodayActivityItem & {
  eyebrow?: string;
  message_count?: number;
  sources_count?: number;
  source_name?: string;
  source_url?: string;
};

export type TodayPayload = {
  preference?: { primary_flow: string; available_flows?: string[] };
  work_sections?: { needs_decision?: TodayActivityItem[]; continue_work?: TodayActivityItem[]; results?: TodayActivityItem[] };
  scope?: { kind?: 'platform' | 'network' | 'business'; id?: string | null; name?: string; business_ids?: string[] };
  focus_action?: TodayFocusAction | null;
  active_work?: TodayActivityItem[];
  changes_24h?: TodayActivityItem[];
  community_pulse?: CommunityPulseItem[];
  completed_results?: TodayActivityItem[];
  recent_completed_results?: TodayActivityItem[];
  profile_reminders?: Array<{
    id: string;
    title: string;
    description?: string;
    cta_label?: string;
    screen?: string;
    business_id?: string;
    business_name?: string;
    target_scope?: { kind: 'business' | 'network' | 'platform'; id?: string | null };
  }>;
  progress_summary?: {
    completed_milestones?: number;
    total_milestones?: number;
    percent?: number;
  } | null;
  as_of?: string;
  data_warnings?: string[];
  growth_loop?: GrowthLoop | null;
  data_health?: DataHealth | null;
  analytics_level?: AnalyticsLevel | null;
  rhythm?: GrowthRhythm | null;
  analytics_modules?: AnalyticsModule[];
  network_summary?: NetworkSummary | null;
  problem_locations?: ProblemLocation[];
  location_breakdown?: LocationBreakdown[];
  journey_actions?: JourneyAction[];
};

type TodayMobileV2Props = {
  data?: TodayPayload | null;
  viewerId?: string;
  pulseAvailable?: boolean;
  loading: boolean;
  slowLoading: boolean;
  command: string;
  setCommand: (value: string) => void;
  ask: (event: FormEvent) => void;
  openTarget: (screen?: string, targetScope?: TodayFocusAction['target_scope']) => void;
  openProgress: () => void;
  linkedJourney?: JourneyAction | null;
  updateLinkedJourney?: (nextAction?: JourneyAction) => void;
  track: (eventName: string, target?: string) => void;
  trackProduct?: (eventName: 'mission_open' | 'statistics_flow_opened', objectId?: string) => void;
  refresh?: () => void;
};

const TodaySkeleton = ({ slow, label }: { slow: boolean; label: string }) => (
  <div className="space-y-3 px-4" aria-busy="true">
    <div className="h-60 animate-pulse rounded-[28px] bg-white/[0.045] motion-reduce:animate-none" />
    <div className="h-20 animate-pulse rounded-[22px] bg-white/[0.035] motion-reduce:animate-none" />
    <div className="space-y-2 pt-4">
      <div className="h-5 w-44 animate-pulse rounded-lg bg-white/[0.05] motion-reduce:animate-none" />
      <div className="h-16 animate-pulse rounded-[18px] bg-white/[0.035] motion-reduce:animate-none" />
      <div className="h-16 animate-pulse rounded-[18px] bg-white/[0.035] motion-reduce:animate-none" />
    </div>
    {slow ? <p className="text-center text-xs text-zinc-400">{label}</p> : null}
  </div>
);

const flowScreens: Record<string, string> = { content: 'content', maps: 'cards', influencers: 'influencers', partnerships: 'partnerships', upsells: 'finance', automation: 'agents' };

export const activityTarget = (item: TodayActivityItem) => {
  const content = item.entity_type === 'content_item' || item.entity_type === 'content_plan'
    || item.id?.startsWith('content_item:') || item.id?.startsWith('content_plan:');
  const screen = content ? 'content' : item.screen || flowScreens[item.flow || ''] || 'tasks';
  const itemId = content ? item.entity_id || item.id?.split(':')[1] : undefined;
  const href = item.kind === 'search_queries_collected' && item.business_id
    ? `/dashboard/card?${new URLSearchParams({ tab: 'keywords', business_id: item.business_id })}` : undefined;
  return { screen, href, scope: item.business_id || itemId ? { kind: 'business', id: item.business_id, ...(itemId && { itemId }) } : undefined };
};

const summaryKinds = new Set([
  'partners_found', 'search_queries_collected', 'services_prepared', 'services_updated',
  'content_plan_prepared', 'map_card_created',
]);

const activityIdentity = (item: TodayActivityItem) => item.id?.replace(/^canonical_work:/, '') || item.entity_id;
const isPreparedPost = (item: TodayActivityItem) =>
  item.entity_type === 'content_item' && ['draft', 'draft_generated', 'edited', 'ready'].includes(item.status || '');
const activityVersion = (item: TodayActivityItem) => [activityIdentity(item), item.occurred_at, item.status].join(':');
const isInternalCreatorGap = (item?: { title?: string; description?: string; reason?: string } | null) =>
  Boolean(item?.title?.startsWith('Найти блогеров в городе ') && (item.description || item.reason || '').includes('для первичной настройки'));

const ActivityRow = ({ item, onClick, icon: Icon, readStatus, href, showBusiness, showDate }: {
  item: TodayActivityItem; onClick: () => void; icon: typeof Check; readStatus?: 'unread' | 'read'; href?: string;
  showBusiness: boolean; showDate?: boolean;
}) => {
  const { language } = useLanguage();
  const [event, unread, read] = todayActivityCopy[language];
  const readStatusId = useId();
  const detail = item.stage || item.description;
  const meta = [showBusiness && item.business_name, detail, (showDate || !detail) && todayActivityTime(language, item.occurred_at)].filter(Boolean).join(' · ');
  const rowClass = 'flex min-h-12 w-full items-center gap-3 py-2.5 text-left hover:text-foreground focus-visible:outline focus-visible:outline-ring';
  const content = <>
    {readStatus ? <>
      <span aria-hidden="true" className={`mx-1 size-2 shrink-0 rounded-full ${readStatus === 'unread' ? 'bg-amber-300 ring-2 ring-amber-300/15' : 'bg-amber-700'}`} />
      <span id={readStatusId} hidden>{readStatus === 'unread' ? unread : read}</span>
    </> : <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-medium leading-5">{item.title || event}</span>
      {meta && <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{meta}</span>}
    </span>
    {item.progress != null && <span className="shrink-0 text-xs tabular-nums text-sky-300">{item.progress}%</span>}
    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
  </>;
  const descriptionId = readStatus ? readStatusId : undefined;
  return href
    ? <a href={href} target="_blank" rel="noreferrer" aria-describedby={descriptionId} onClick={onClick} className={rowClass}>{content}</a>
    : <button type="button" aria-describedby={descriptionId} onClick={onClick} className={rowClass}>{content}</button>;
};

const statusLabel = (language: Language, item?: TodayActivityItem) => {
  const [, , , postApproved, approved, attention, decision, next] = todayActivityCopy[language];
  if (item?.status === 'approved') return item.entity_type === 'content_item' || item.id?.startsWith('content_item:') ? postApproved : approved;
  if (['failed', 'blocked', 'provider_failed', 'provider_reconciliation_required', 'provider_unavailable', 'approval_invalid', 'disputed'].includes(item?.status || '')) return attention;
  return item ? decision : next;
};

const focusLabels: Record<string, string> = {
  content: 'Открыть контент-план', cards: 'Открыть карты', reviews: 'Открыть отзывы', finance: 'Открыть финансы',
  finance_import: 'Внести показатели', partnerships: 'Открыть партнёров', influencers: 'Открыть блогеров', agents: 'Открыть автоматизацию', settings: 'Открыть настройки', progress: 'Открыть результаты', tasks: 'Открыть задачу',
};

export const TodayMobileV2 = ({
  data,
  viewerId,
  pulseAvailable = true,
  loading,
  slowLoading,
  command,
  setCommand,
  ask,
  openTarget,
  openProgress,
  linkedJourney,
  updateLinkedJourney,
  track,
  trackProduct,
  refresh,
}: TodayMobileV2Props) => {
  const { language } = useLanguage();
  const copy = getTodayPageCopy(language);
  const attentionHeading = copy.attention.charAt(0).toLocaleUpperCase(language) + copy.attention.slice(1);
  const taskCopy = todayTaskCopy(language);
  const [partialData, recentLabel, otherTasks, inProgress] = todayWorkCopy[language];
  const number = localizedNumberFormat(language);
  const storageKey = viewerId && data?.scope?.id ? 'localos:today-seen:' + JSON.stringify([viewerId, data.scope.kind, data.scope.id]) : '';
  const [readState, setReadState] = useState<{ key: string; versions: string[] }>({ key: '', versions: [] });
  useEffect(() => {
    let versions: string[] = [];
    if (storageKey) {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (Array.isArray(saved)) versions = saved.filter((value): value is string => typeof value === 'string').slice(-80);
      } catch { /* The current session still tracks viewed items. */ }
    }
    setReadState({ key: storageKey, versions });
  }, [storageKey]);

  const seen = readState.key === storageKey ? readState.versions : [];
  const markRead = (item: TodayActivityItem) => {
    const version = activityVersion(item);
    const versions = [...seen.filter(value => value !== version), version].slice(-80);
    setReadState({ key: storageKey, versions });
    try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(versions)); } catch { /* Storage is optional. */ }
  };
  if (loading && !data) return <TodaySkeleton slow={slowLoading} label={copy.loading} />;

  const preferredFlow = data?.preference?.primary_flow;
  const decisions = (data?.work_sections?.needs_decision || []).filter(item => !isInternalCreatorGap(item) && !isPreparedPost(item));
  const profileReminders = (data?.profile_reminders || []).map(item => ({
    ...item, title: 'Добавьте факты о бизнесе', description: undefined, status: 'setup',
  }));
  const urgent = decisions.find((item) => item.urgency === 'urgent');
  const decision = urgent || decisions[0];
  const decisionPost = decision?.entity_type === 'content_item' || decision?.id?.startsWith('content_item:');
  const decisionTarget = decision && activityTarget(decision);

  const preferredItem = [...decisions, ...(data?.work_sections?.continue_work || [])].find((item) => item.flow === preferredFlow);
  const preferenceAllowed = preferredFlow && flowScreens[preferredFlow] && (data?.preference?.available_flows || []).includes(preferredFlow);
  const personalizedFocus: TodayFocusAction | null = preferenceAllowed ? {
    id: preferredItem?.id || `priority:${preferredFlow}`,
    title: taskCopy.flowTitle(preferredFlow),
    reason: preferredItem?.title,
    cta_label: preferredFlow === 'content' ? taskCopy.openPlan : taskCopy.continueWork,
    screen: flowScreens[preferredFlow],
    target_scope: preferredItem?.business_id ? { kind: 'business', id: preferredItem.business_id } : undefined,
  } : null;
  const decisionFocus: TodayFocusAction | null = decision && decisionTarget ? {
    id: decision.id,
    title: decision.title,
    reason: decisionPost ? undefined : decision.description?.trim() || decision.stage?.trim(),
    screen: decisionPost ? 'content' : decisionTarget.screen,
    cta_label: decisionPost ? taskCopy.openPost : language === 'ru' ? decision.cta_label || focusLabels[decisionTarget.screen] : taskCopy.openTask,
    target_scope: decisionTarget.scope,
  } : null;
  const serverFocus = isInternalCreatorGap(data?.focus_action) ? null : data?.focus_action;
  const sameAttention = decision?.entity_type === 'attention' && decision.title === serverFocus?.title;
  const focus = urgent && !sameAttention ? decisionFocus : (serverFocus?.priority || 0) >= 100 ? serverFocus : decisionFocus || personalizedFocus || serverFocus;
  const locationReason = describeTodayLocation(language, focus?.location_attention);
  const systemTask = todaySystemTaskCopy(language, focus?.id, focus?.screen);
  const shownDecision = (decisionFocus && focus === decisionFocus) || sameAttention ? decision : undefined;
  const activeWork = (data?.work_sections?.continue_work || data?.active_work || []).filter(item => !isInternalCreatorGap(item));
  const pulse = data?.community_pulse?.[0];
  const todayCutoff = Date.parse(data?.as_of || '') - 24 * 60 * 60 * 1000;
  const activity = new Map<string, TodayActivityItem>();
  for (const item of [...(data?.completed_results || []), ...(data?.work_sections?.results || []), ...(data?.changes_24h || [])]) {
    const identity = activityIdentity(item);
    const businessId = item.business_id || (data?.scope?.kind === 'business' ? data.scope.id : undefined);
    if (item.kind === 'growth_achievement' && item.title === 'Найден потенциальный партнёр' && businessId &&
      data?.completed_results?.some(result => result.id === `partners:${businessId}`)) continue;
    if (!identity || activity.has(identity) || item.title === focus?.title || (Number.isFinite(todayCutoff) && !(Date.parse(item.occurred_at || '') >= todayCutoff))) continue;
    activity.set(identity, item);
  }
  const dailyUpdates = Array.from(activity.values());
  const recent = data?.recent_completed_results || [];
  const showRecent = recent.length > 0 && !dailyUpdates.some(item => item.kind !== 'growth_achievement');
  const updates = (showRecent ? recent.filter(item => item.title !== focus?.title) : dailyUpdates).slice().sort((first, second) =>
    Number(summaryKinds.has(second.kind || '')) - Number(summaryKinds.has(first.kind || ''))
    || (second.occurred_at || '').localeCompare(first.occurred_at || ''));
  const visibleUpdateLimit = 5;
  const otherDecisions = [...decisions, ...profileReminders].filter(item => item !== shownDecision && item.title !== focus?.title);
  const isPlatform = data?.scope?.kind === 'platform';
  const isNetwork = data?.scope?.kind === 'network';
  const health = data?.data_health;
  const finance = data?.network_summary?.finance;
  const hasMetrics = Boolean(isNetwork ? (finance?.fresh || finance?.stale || finance?.due) : health?.status && health.status !== 'missing');
  const journeys = (data?.journey_actions || []).filter(action => action.business_id && action.id !== linkedJourney?.id && !isInternalCreatorGap(action));
  const focusJourney = focus?.screen === 'journey_action' ? [linkedJourney, ...journeys].find(action => action?.id === focus.id) : undefined;
  const showFocus = Boolean(focusJourney || (focus && focus.screen !== 'journey_action'));
  const renderEvent = (item: TodayActivityItem, icon: typeof Check, canMarkRead = false) => {
    const target = activityTarget(item);
    const readStatus = canMarkRead ? (seen.includes(activityVersion(item)) ? 'read' : 'unread') : undefined;
    return <ActivityRow key={item.id} item={item} icon={icon} readStatus={readStatus} href={target.href}
      showBusiness={data?.scope?.kind !== 'business'} showDate={canMarkRead && showRecent} onClick={() => {
      if (canMarkRead) markRead(item);
      if (!target.href) openTarget(target.screen, target.scope);
    }} />;
  };

  return (
    <div className="space-y-4 px-4 pb-2">
      {!data && <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground" role="status">
        {copy.unavailable}{refresh && <Button variant="ghost" onClick={refresh} className="min-h-11">{copy.retry}</Button>}
      </div>}
      {data?.data_warnings?.length ? <p role="status" className="text-sm text-muted-foreground">{partialData}</p> : null}
      {urgent?.due_at && todayActivityTime(language, urgent.due_at) && <p className="border-l border-amber-300/60 pl-3 text-sm text-muted-foreground">{todayActivityCopy[language][8]} · {todayActivityTime(language, urgent.due_at)}</p>}

      {data && <section aria-labelledby="today-activity-title">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 id="today-activity-title" className="text-base font-semibold">{copy.readyTitle}</h2>
          {showRecent && <span className="text-xs text-muted-foreground">{recentLabel}</span>}
        </div>
        <div className="miniapp-panel divide-y divide-white/10 px-4">
          {updates.length ? updates.slice(0, visibleUpdateLimit).map(item => renderEvent(item, Check, true)) : <p className="py-3 text-sm text-muted-foreground">{copy.noChanges}</p>}
          {(updates.length > visibleUpdateLimit || showRecent) && <button type="button" className="min-h-11 w-full text-left text-sm text-muted-foreground" onClick={openProgress}>{copy.openProgress}<ChevronRight aria-hidden="true" className="ml-1 inline size-4" /></button>}
        </div>
      </section>}

      {(showFocus || otherDecisions.length > 0) ? <section aria-label={attentionHeading}>
        <h2 className="mb-2 text-base font-semibold">{attentionHeading}</h2>
        <div className="miniapp-panel p-4">
          {focusJourney?.business_id ? <JourneyActionCard action={focusJourney} businessId={focusJourney.business_id} surface={miniAppChannel()} dark onUpdated={focusJourney.id === linkedJourney?.id ? updateLinkedJourney || (() => refresh?.()) : () => refresh?.()} /> : focus?.screen !== 'journey_action' && focus && <>
            <p className="text-xs text-muted-foreground">{statusLabel(language, shownDecision)}</p>
            <h3 className="mt-1 text-pretty text-lg font-semibold leading-6">{systemTask?.title || focus.title || todayActivityCopy[language][7]}</h3>
            {(locationReason || systemTask?.reason || focus.reason) && <p className="mt-1 text-sm leading-5 text-muted-foreground">{locationReason || systemTask?.reason || focus.reason}</p>}
            <Button type="button" onClick={() => {
              track('today_focus_open', focus.screen);
              trackProduct?.('mission_open', data?.growth_loop?.mission_id || focus.id || focus.screen);
              openTarget(focus.screen, focus.target_scope);
            }} className="mt-3 min-h-11 w-full justify-between rounded-xl bg-zinc-100 px-3 text-left text-zinc-950 hover:bg-zinc-200">
              {systemTask?.open || (focus === personalizedFocus || focus === decisionFocus || language === 'ru' ? focus.cta_label || taskCopy.openTask : taskCopy.openTask)}<ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </>}
          {!showFocus && otherDecisions.length === 1 && renderEvent(otherDecisions[0], Clock3)}
          {(otherDecisions.length > 1 || (showFocus && otherDecisions.length > 0)) && <details className="mt-2 border-t border-white/10">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm text-muted-foreground">{otherTasks} · {number.format(otherDecisions.length)}<ChevronDown aria-hidden="true" className="size-4" /></summary>
            <div className="divide-y divide-white/10">{otherDecisions.map(item => renderEvent(item, Clock3))}</div>
          </details>}
        </div>
      </section> : data && !data.data_warnings?.length && !linkedJourney && !journeys.length ? <p className="flex items-center gap-2 px-1 text-sm text-muted-foreground">
        <Check aria-hidden="true" className="size-4 shrink-0 text-emerald-300" />{copy.noUrgent}
      </p> : null}

      {linkedJourney?.business_id && linkedJourney.id !== focusJourney?.id && <JourneyActionCard action={linkedJourney} businessId={linkedJourney.business_id} surface={miniAppChannel()} dark onUpdated={updateLinkedJourney || (() => refresh?.())} />}
      {journeys.filter(action => action.id !== focusJourney?.id).slice(0, 3).map(action => action.business_id && <details key={action.id} className="miniapp-panel px-4">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-medium">{action.title}<ChevronDown aria-hidden="true" className="size-4 shrink-0" /></summary>
        <JourneyActionCard action={action} businessId={action.business_id} surface={miniAppChannel()} dark onUpdated={() => refresh?.()} />
      </details>)}

      {pulseAvailable && <section aria-label={copy.pulseTitle}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{copy.pulseTitle}</h2>
          <button type="button" onClick={() => openTarget('feed')} className="min-h-11 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-ring">{todayPulseCopy[language][1]}</button>
        </div>
        <div className="miniapp-panel px-4 py-2">
          {pulse ? <>
            {pulse.source_url ? <a href={pulse.source_url} target="_blank" rel="noreferrer" onClick={() => track('today_pulse_open', pulse.id)} className="flex min-h-11 items-center justify-between gap-3 rounded-lg text-sm focus-visible:outline focus-visible:outline-ring">
              <span>{pulse.title}</span><ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </a> : <button type="button" onClick={() => openTarget('feed')} className="min-h-11 w-full text-left text-sm">{pulse.title}</button>}
            <p className="pb-1 text-xs text-muted-foreground">{[pulse.source_name, todayActivityTime(language, pulse.last_discussed_at), todayMessageCount(language, pulse.message_count)].filter(Boolean).join(' · ')}</p>
          </> : <p className="py-1.5 text-sm text-muted-foreground">{todayPulseCopy[language][2]}</p>}
        </div>
      </section>}

      {activeWork.length > 0 && <details className="miniapp-panel px-4">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium">{inProgress} · {number.format(activeWork.length)}<ChevronDown aria-hidden="true" className="size-4 text-muted-foreground" /></summary>
        <div className="divide-y divide-white/10">{activeWork.map(item => renderEvent(item, Activity))}</div>
      </details>}

      {hasMetrics && <GrowthLoopPanel growthLoop={data?.growth_loop} dataHealth={health} analyticsLevel={data?.analytics_level} rhythm={data?.rhythm} scopeKind={data?.scope?.kind} analyticsModules={data?.analytics_modules} networkSummary={data?.network_summary} onOpenDetails={() => openTarget(isNetwork ? 'progress' : 'finance')} onOpenImport={() => openTarget('finance_import')} showImportAction={false} />}
      <TodayChatEntry command={command} setCommand={setCommand} ask={ask} openChat={() => openTarget('operator')} onFocus={() => track('today_delegate_focus')} />

      {(personalizedFocus && focus !== personalizedFocus) || isPlatform ? <div className="flex flex-wrap gap-x-4">
        {personalizedFocus && focus !== personalizedFocus && <button type="button" onClick={() => openTarget(personalizedFocus.screen, personalizedFocus.target_scope)} className="min-h-11 text-sm font-medium text-muted-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-ring">{personalizedFocus.cta_label}</button>}
        {isPlatform && <button type="button" onClick={() => { track('today_progress_open', 'platform_inbox'); openProgress(); }} className="min-h-11 text-sm font-medium text-muted-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-ring">Открыть очередь платформы</button>}
      </div> : null}
    </div>
  );
};
