import { describeTodayLocation, type TodayLocationAttention } from '@/i18n/todayLocationAttention';
import { todaySystemTaskCopy, todayTaskCopy } from '@/i18n/todayTaskCopy';
import { todayActivityCopy, todayActivityTime, todayMessageCount, todayPulseCopy, todayWorkCopy } from '@/i18n/todayActivityCopy';
import { TodayChatEntry } from './TodayChatEntry';
import { todayMobileChatCopy } from '@/i18n/todayMobileChatCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { getTodayPageCopy } from '@/i18n/todayPageCopy';
import { miniAppChannel } from "@/lib/miniAppPlatform";
import { FormEvent, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  Radio,
  Sparkles,
} from 'lucide-react';
import { GrowthLoopPanel, type AnalyticsLevel, type AnalyticsModule, type DataHealth, type GrowthLoop, type GrowthRhythm, type LocationBreakdown, type NetworkSummary, type ProblemLocation } from '@/components/telegram/GrowthLoopPanel';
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
  target_scope?: { kind?: string; id?: string };
};

export type TodayActivityItem = {
  flow?: string;
  urgency?: string;
  preview?: string | null;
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
  loading: boolean;
  slowLoading: boolean;
  command: string;
  setCommand: (value: string) => void;
  ask: (event: FormEvent) => void;
  openTarget: (screen?: string, targetScope?: { kind?: string; id?: string }) => void;
  openProgress: () => void;
  openSources?: () => void;
  track: (eventName: string, target?: string) => void;
  trackProduct?: (eventName: 'mission_open' | 'statistics_flow_opened', objectId?: string) => void;
  openFinanceImport?: () => void;
  refresh?: () => void;
};

const spring = { type: 'spring', duration: 0.3, bounce: 0 };

const TodaySkeleton = ({ slow, label }: { slow: boolean; label: string }) => (
  <div className="space-y-3 px-4" aria-busy="true">
    <div className="h-60 animate-pulse rounded-[28px] bg-white/[0.045] motion-reduce:animate-none" />
    <div className="h-20 animate-pulse rounded-[22px] bg-white/[0.035] motion-reduce:animate-none" />
    <div className="space-y-2 pt-4">
      <div className="h-5 w-44 animate-pulse rounded-lg bg-white/[0.05] motion-reduce:animate-none" />
      <div className="h-16 animate-pulse rounded-[18px] bg-white/[0.035] motion-reduce:animate-none" />
      <div className="h-16 animate-pulse rounded-[18px] bg-white/[0.035] motion-reduce:animate-none" />
    </div>
    {slow ? <p className="text-center text-xs text-zinc-600">{label}</p> : null}
  </div>
);

const ActivityRow = ({
  item,
  icon: Icon,
  onClick,
  accent = false,
}: {
  item: TodayActivityItem;
  icon: typeof Check;
  onClick?: () => void;
  accent?: boolean;
}) => {
  const { language } = useLanguage();
  const content = (
    <>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[13px] ${accent ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/[0.045] text-zinc-500'}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-pretty text-sm leading-5 text-zinc-200">{item.title || todayActivityCopy[language][0]}</b>
        {item.description ? <small className="mt-1 block text-pretty text-[11px] leading-4 text-zinc-600">{item.description}</small> : null}
        <small className="mt-1 block truncate text-[10px] text-zinc-700">
          {[item.business_name, item.source, todayActivityTime(language, item.occurred_at)].filter(Boolean).join(' · ')}
        </small>
      </span>
      {onClick ? <ChevronRight className="h-4 w-4 shrink-0 text-zinc-700" /> : null}
    </>
  );
  if (!onClick) return <div className="flex min-h-16 items-start gap-3 py-3">{content}</div>;
  return <button type="button" onClick={onClick} className="flex min-h-16 w-full items-start gap-3 py-3 text-left transition-transform active:scale-[0.96]">{content}</button>;
};

const Section = ({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) => (
  <section className="mt-7">
    <div className="flex min-h-11 items-center justify-between gap-3"><h2 className="text-balance text-lg font-semibold tracking-[-0.025em]">{title}</h2>{action}</div>
    {subtitle ? <p className="mt-1 text-pretty text-xs leading-5 text-zinc-600">{subtitle}</p> : null}
    <div className="mt-3 divide-y divide-white/[0.055]">{children}</div>
  </section>
);

export const TodayMobileV2 = ({
  data,
  loading,
  slowLoading,
  command,
  setCommand,
  ask,
  openTarget,
  openProgress,
  openSources,
  track,
  trackProduct,
  openFinanceImport,
  refresh,
}: TodayMobileV2Props) => {
  const { language } = useLanguage();
  const copy = getTodayPageCopy(language);
  const taskCopy = todayTaskCopy(language);
  const [, , , chatReview] = todayMobileChatCopy[language];
  if (loading && !data) return <TodaySkeleton slow={slowLoading} label={copy.loading} />;

  const preferredFlow = data?.preference?.primary_flow;
  const preferredScreens: Record<string, string> = { content: 'content', maps: 'cards', influencers: 'influencers', partnerships: 'partnerships', upsells: 'finance', automation: 'agents' };
  const decisions = data?.work_sections?.needs_decision || [];
  const urgent = decisions.find((item) => item.urgency === 'urgent');
  const preferredItem = [...decisions, ...(data?.work_sections?.continue_work || [])].find((item) => item.flow === preferredFlow);
  const preferenceAllowed = preferredFlow && preferredScreens[preferredFlow] && (data?.preference?.available_flows || []).includes(preferredFlow);
  const personalizedFocus: TodayFocusAction | null = preferenceAllowed ? {
    id: preferredItem?.id || `priority:${preferredFlow}`,
    title: taskCopy.flowTitle(preferredFlow),
    reason: preferredItem?.title || taskCopy.chosen,
    cta_label: preferredFlow === 'content' ? taskCopy.openPlan : taskCopy.continueWork,
    screen: preferredScreens[preferredFlow],
    target_scope: preferredItem?.business_id ? { kind: 'business', id: preferredItem.business_id } : undefined,
  } : null;
  const urgentFocus: TodayFocusAction | null = urgent ? {
    id: urgent.id, title: urgent.title, reason: urgent.description,
    screen: urgent.screen || preferredScreens[urgent.flow || ''] || 'tasks',
    cta_label: taskCopy.openTask,
    target_scope: urgent.business_id ? { kind: 'business', id: urgent.business_id } : undefined,
  } : null;
  const focus = urgentFocus || ((data?.focus_action?.priority || 0) >= 100 ? data?.focus_action : personalizedFocus || data?.focus_action);
  const locationReason = describeTodayLocation(language, focus?.location_attention);
  const systemTask = todaySystemTaskCopy(language, focus?.id, focus?.screen);
  const [partialData, , , inProgress] = todayWorkCopy[language];
  const activeWork = data?.work_sections?.continue_work || data?.active_work || [];
  const changes = data?.changes_24h || [];
  const pulse = data?.community_pulse || [];
  const results = data?.work_sections?.results || data?.completed_results || [];
  const profileReminders = data?.profile_reminders || [];
  const progress = data?.progress_summary;
  const isPlatform = data?.scope?.kind === 'platform';
  const isNetwork = data?.scope?.kind === 'network';
  const journeyActions = data?.journey_actions || [];

  return (
    <div className="px-4">
      {data?.data_warnings?.length ? <p role="status" className="mb-3 text-sm text-muted-foreground">{partialData}</p> : null}
      {journeyActions.length && !personalizedFocus ? <section className="space-y-3">{journeyActions.slice(0, 3).map((action) => action.business_id ? <JourneyActionCard key={action.id} action={action} businessId={action.business_id} surface={miniAppChannel()} dark onUpdated={() => refresh?.()} /> : null)}</section> : <motion.section
        initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={spring}
        className="rounded-[28px] bg-gradient-to-b from-zinc-900 to-zinc-900/70 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.08)]"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
          <Sparkles className="h-4 w-4" />
          {focus ? copy.now : copy.title}
        </div>
        <div className="mt-4 flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-balance text-[26px] font-semibold leading-8 tracking-[-0.045em]">
              {systemTask?.title || focus?.title || copy.noWork}
            </h2>
            <p className="mt-2 text-pretty text-sm leading-6 text-zinc-400">
              {locationReason || systemTask?.reason || focus?.reason || copy.noUrgent}
            </p>
          </div>
          {focus?.count ? <b className="rounded-2xl bg-primary/15 px-3 py-2 text-xl tabular-nums text-primary">{focus.count}</b> : <Check className="h-8 w-8 shrink-0 text-emerald-400" />}
        </div>
        {focus?.expected_outcome ? (
          <div className="mt-4 rounded-[16px] bg-black/20 px-3 py-2.5 text-pretty text-xs leading-5 text-zinc-400">
            <b className="text-zinc-200">{copy.after}</b> {focus.expected_outcome}
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => {
            track('today_focus_open', focus?.screen || 'progress');
            trackProduct?.('mission_open', data?.growth_loop?.mission_id || focus?.id || focus?.screen);
            if (focus) openTarget(focus.screen, focus.target_scope);
            else openProgress();
          }}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary pl-4 pr-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(255,92,51,0.24)] transition-[filter,transform] active:scale-[0.96]"
        >
          {focus ? (systemTask?.open || (focus === personalizedFocus || language === 'ru' ? focus.cta_label || taskCopy.openTask : taskCopy.openTask)) : (isPlatform ? copy.openTasks : copy.openProgress)}
          <ChevronRight className="h-4 w-4" />
        </button>
      </motion.section>}

      {personalizedFocus && focus !== personalizedFocus ? <section className="mt-3 rounded-2xl bg-white/[0.04] p-4">
        <h2 className="text-balance text-lg font-semibold">{personalizedFocus.title}</h2>
        <p className="mt-1 text-sm text-zinc-400">{taskCopy.chosen}</p>
        <button type="button" onClick={() => openTarget(personalizedFocus.screen, personalizedFocus.target_scope)} className="mt-3 min-h-11 rounded-xl bg-white/[0.08] px-4 text-sm font-semibold active:scale-[0.96]">{personalizedFocus.cta_label}</button>
      </section> : null}

      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-[18px] bg-white/[0.025] p-2 text-center text-[10px] leading-4 text-zinc-600 shadow-[0_0_0_1px_rgba(255,255,255,0.055)]" aria-label="Рабочий цикл LocalOS">
        <span className="rounded-[12px] bg-white/[0.035] px-2 py-2"><b className="block text-zinc-300">Действие</b>готовый шаг</span>
        <span className="rounded-[12px] bg-white/[0.035] px-2 py-2"><b className="block text-zinc-300">Статус</b>что произошло</span>
        <span className="rounded-[12px] bg-white/[0.035] px-2 py-2"><b className="block text-zinc-300">Дальше</b>новый шаг</span>
      </div>

      <div className="mt-3 rounded-[22px] bg-white/[0.035]">
        <TodayChatEntry command={command} setCommand={setCommand} ask={ask} openChat={() => openTarget('operator')} onFocus={() => track('today_delegate_focus')} />
        <p className="px-4 pb-3 text-pretty text-xs leading-4 text-zinc-400">{chatReview}</p>
      </div>

      {activeWork.length ? (
        <motion.section layout className="mt-4 rounded-[22px] bg-sky-400/[0.055] p-4 shadow-[0_0_0_1px_rgba(56,189,248,0.12)]">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-sky-300" />
            <h2 className="text-sm font-semibold">{inProgress}</h2>
            <span className="ml-auto h-2 w-2 rounded-full bg-sky-300 motion-safe:animate-pulse" />
          </div>
          <div className="mt-3 space-y-3">
            {activeWork.slice(0, 2).map((item) => (
              <button key={item.id} type="button" onClick={() => openTarget(item.screen, item.business_id ? { kind: 'business', id: item.business_id } : undefined)} className="block min-h-11 w-full text-left transition-transform active:scale-[0.96]">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-xs text-zinc-200">{item.title}</b>
                    <small className="mt-1 block truncate text-[11px] text-zinc-600">{[item.business_name, item.stage].filter(Boolean).join(' · ')}</small>
                  </div>
                  {item.progress !== null && item.progress !== undefined ? <b className="text-xs tabular-nums text-sky-300">{item.progress}%</b> : <Clock3 className="h-4 w-4 text-sky-300" />}
                </div>
                {item.progress !== null && item.progress !== undefined ? <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]"><motion.div className="h-full rounded-full bg-sky-300" animate={{ width: `${item.progress}%` }} transition={spring} /></div> : null}
              </button>
            ))}
          </div>
        </motion.section>
      ) : null}

      <GrowthLoopPanel growthLoop={data?.growth_loop} dataHealth={data?.data_health} analyticsLevel={data?.analytics_level} rhythm={data?.rhythm} scopeKind={data?.scope?.kind} analyticsModules={data?.analytics_modules} networkSummary={data?.network_summary} problemLocations={data?.problem_locations} locationBreakdown={data?.location_breakdown} onOpenImport={() => { trackProduct?.('statistics_flow_opened', 'finance_import'); openFinanceImport?.(); }} onOpenLocation={(businessId, screen) => { trackProduct?.('statistics_flow_opened', businessId); openTarget(screen, { kind: 'business', id: businessId }); }} />

      {profileReminders.length ? (
        <Section title="Сделайте ЛокалОС точнее" subtitle="Один раз расскажите о бизнесе — дальше эти факты будут использоваться в работе.">
          {profileReminders.slice(0, 3).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openTarget(item.screen || 'partnerships', item.target_scope)}
              className="flex min-h-20 w-full items-start gap-3 py-4 text-left transition-transform active:scale-[0.96]"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-primary/15 text-primary"><Sparkles className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <b className="block text-balance text-sm leading-5">{item.title}</b>
                <small className="mt-1 block text-pretty text-[11px] leading-4 text-zinc-600">{item.description}</small>
                {item.business_name && isNetwork ? <small className="mt-2 block truncate text-[10px] text-zinc-700">{item.business_name}</small> : null}
              </span>
              <ChevronRight className="mt-3 h-4 w-4 shrink-0 text-zinc-700" />
            </button>
          ))}
        </Section>
      ) : null}

      <Section title={copy.changesTitle} subtitle={copy.changesHint}>
        {changes.length ? changes.slice(0, 3).map((item) => <ActivityRow key={item.id} item={item} icon={Clock3} onClick={() => openTarget(item.screen, item.business_id ? { kind: 'business', id: item.business_id } : undefined)} />) : (
          <div className="flex min-h-16 items-center gap-3 py-3 text-sm text-zinc-600"><Check className="h-5 w-5 text-emerald-400" />{copy.noChanges}</div>
        )}
      </Section>

      {pulse.length || openSources ? (
        <Section title={copy.pulseTitle} subtitle={copy.pulseHint} action={openSources ? <button type="button" onClick={openSources} className="min-h-11 rounded-[14px] px-3 text-xs font-semibold text-zinc-400 ring-1 ring-inset ring-white/[0.07] active:scale-[0.96]">{todayPulseCopy[language][0]}</button> : null}>
          {pulse.length ? pulse.map((item, index) => (
            <a
              key={item.id}
              href={item.source_url || undefined}
              target="_blank"
              rel="noreferrer"
              onClick={() => track('today_pulse_open', item.id)}
              className="flex min-h-20 items-start gap-3 py-4 transition-transform active:scale-[0.96]"
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[13px] ${index === 0 ? 'bg-primary/15 text-primary' : 'bg-white/[0.045] text-zinc-500'}`}><Radio className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                {item.eyebrow ? <small className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-primary/80">{item.eyebrow}</small> : null}
                <b className="block text-balance text-sm leading-5">{item.title}</b>
                <small className="mt-1 block text-pretty text-[11px] leading-4 text-zinc-600">{item.description}</small>
                <small className="mt-2 block truncate text-[10px] text-zinc-700">{[item.source_name, todayMessageCount(language, item.message_count), todayActivityTime(language, item.last_discussed_at)].filter(Boolean).join(' · ')}</small>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-700" />
            </a>
          )) : <button type="button" onClick={openSources} className="flex min-h-16 w-full items-center gap-3 py-3 text-left text-sm text-zinc-600"><Radio className="h-5 w-5 text-primary" /><span>{todayPulseCopy[language][2]}</span><ChevronRight className="ml-auto h-4 w-4" /></button>}
        </Section>
      ) : null}

      <Section title={copy.readyTitle} subtitle={copy.readyHint}>
        {results.length ? (
          <AnimatePresence initial={false}>
            {results.slice(0, 3).map((item) => (
              <motion.div key={item.id} initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -5 }} transition={spring}>
                <ActivityRow item={item} icon={Check} accent onClick={() => openTarget(item.screen, item.business_id ? { kind: 'business', id: item.business_id } : undefined)} />
              </motion.div>
            ))}
          </AnimatePresence>
        ) : <div className="py-4 text-pretty text-sm leading-6 text-zinc-600">Готовых материалов пока нет.</div>}
      </Section>

      {progress ? (
        <section className="mt-7 rounded-[24px] bg-gradient-to-br from-primary/[0.1] to-white/[0.035] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24),0_0_0_1px_rgba(255,92,51,0.14)]">
          <div className="flex items-end justify-between gap-3">
            <div>
              <small className="text-zinc-600">План роста</small>
              <b className="mt-1 block text-lg">Что уже сделано</b>
            </div>
            <b className="text-2xl tabular-nums text-primary">{progress.percent || 0}%</b>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/20"><motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${progress.percent || 0}%` }} transition={spring} /></div>
          <p className="mt-3 text-pretty text-xs leading-5 text-zinc-500">Выполнено <span className="tabular-nums">{progress.completed_milestones || 0}</span> из <span className="tabular-nums">{progress.total_milestones || 0}</span> шагов.</p>
          <button type="button" onClick={() => { track('today_progress_open', 'progress'); openProgress(); }} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white/[0.07] pl-4 pr-3.5 text-sm font-semibold shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-transform active:scale-[0.96]">Открыть план роста<ChevronRight className="h-4 w-4" /></button>
        </section>
      ) : isPlatform ? (
        <section className="mt-7 rounded-[24px] bg-gradient-to-br from-primary/[0.1] to-white/[0.035] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24),0_0_0_1px_rgba(255,92,51,0.14)]">
          <small className="text-zinc-600">Операционная картина платформы</small>
          <b className="mt-1 block text-balance text-lg">Все очереди и инциденты в одном месте</b>
          <p className="mt-2 text-pretty text-xs leading-5 text-zinc-500">В очереди собраны инциденты и задачи платформы в порядке приоритета.</p>
          <button type="button" onClick={() => { track('today_progress_open', 'platform_inbox'); openTarget('tasks'); }} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white/[0.07] pl-4 pr-3.5 text-sm font-semibold shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-transform active:scale-[0.96]">Открыть очередь платформы<ChevronRight className="h-4 w-4" /></button>
        </section>
      ) : null}
    </div>
  );
};
