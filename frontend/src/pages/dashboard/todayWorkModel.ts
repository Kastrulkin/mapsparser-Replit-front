import type { MapWorkOverview } from './TodayMapWork';
import type { BranchSetup } from './TodayBranchSetup';
import type { RegistrationMapCheck } from './TodayRegistrationMapCheck';
import type { JourneyAction } from '@/lib/leadJourney';
export type Mission = { id?: string; title: string; reason: string; expected_outcome: string; cta_label: string; screen?: string; cta_url?: string; plan_id?: string; item_id?: string; target_scope?: { kind?: string; id?: string } };
export type TodayItem = { id: string; status?: string; work_status?: string; kind?: string; entity_type?: string; entity_id?: string; timezone?: string; requires_decision?: boolean; title: string; description?: string; stage?: string; source?: string; occurred_at?: string; progress?: number | null; screen?: string; business_id?: string; business_name?: string; flow?: TodayPreference['primary_flow']; urgency?: 'urgent' | 'normal'; due_at?: string | null; preview?: string | null; action?: { label?: string; label_code?: string; url?: string }; freshness?: { as_of?: string; status?: string }; reason_code?: string; message_code?: string; params?: Record<string, unknown> };
export type TodayPreference = {
  scope_type: 'business' | 'network';
  scope_id: string;
  primary_flow: 'overview' | 'content' | 'influencers' | 'partnerships' | 'maps' | 'upsells' | 'automation';
  suggestions_enabled: boolean;
  revision: number;
  updated_at?: string | null;
  previous_flow?: string | null;
  can_undo?: boolean;
  available_flows?: Array<'overview' | 'content' | 'influencers' | 'partnerships' | 'maps' | 'upsells' | 'automation'>;
};
export type PriorityProposal = { id: string; flow: TodayPreference['primary_flow']; active_days: number; confirmed_actions: number; reason_code: 'activity_shift' };
type ProblemLocation = { business_id: string; business_name: string; problem?: string; data_health_status?: string; focus_action?: Mission | null };
export type TodayOverview = {
  registration_map_check?: RegistrationMapCheck | null;
  branch_workspace_id?: string;
  branch_setup?: BranchSetup;
  map_work?: MapWorkOverview;
  map_work_unavailable?: boolean;
  as_of?: string; timezone?: string;
  focus_action?: Mission | null;
  journey_actions?: JourneyAction[];
  data_health?: { status?: string; source?: string; source_label?: string; source_updated_at?: string | null; updated_at?: string | null; last_updated_at?: string | null; stale?: boolean; is_stale?: boolean; missing?: string[] } | null;
  active_work?: TodayItem[];
  changes_24h?: TodayItem[];
  community_pulse?: Array<TodayItem & { source_name?: string; last_discussed_at?: string }>;
  completed_results?: TodayItem[];
  recent_completed_results?: TodayItem[];
  network_summary?: { locations_count?: number; problem_locations_count?: number; healthy_locations_count?: number; finance?: { missing?: number; stale?: number; due?: number; fresh?: number } } | null;
  problem_locations?: ProblemLocation[];
  data_rhythm?: { status?: string; coverage?: number; completed_periods_8w?: number; next_due_at?: string | null } | null;
  analytics_modules?: Array<{ key?: string; label?: string; status?: string; next_unlock?: string | null }>;
  preference?: TodayPreference;
  priority_proposal?: PriorityProposal | null;
  work_sections?: { needs_decision?: TodayItem[]; continue_work?: TodayItem[]; results?: TodayItem[] };
  work_source_states?: Partial<Record<'content' | 'influencers' | 'automation', { status?: 'live' | 'error' | 'unavailable'; as_of?: string }>>;
};


export const completedStatuses = new Set(['completed', 'published', 'succeeded']);
const decisionStatuses = new Set(['draft', 'ready', 'approved', 'approved_for_send', 'failed', 'waiting_approval', 'awaiting_approval', 'needs_review', 'replied', 'negotiating', 'disputed', 'overdue', 'draft_generated', 'edited', 'blocked', 'provider_reconciliation_required', 'provider_failed', 'provider_unavailable', 'approval_invalid']);
const backgroundStatuses = new Set(['pending', 'queued', 'running', 'processing', 'in_progress', 'waiting_provider', 'provider_request_queued', 'provider_executing', 'scheduled', 'waiting']);
const errors = new Set(['failed', 'blocked', 'disputed', 'provider_reconciliation_required', 'provider_failed', 'provider_unavailable', 'approval_invalid']);
export const validDate = (value?: string | null) => Boolean(value && Number.isFinite(Date.parse(value)));
export const needsHuman = (item: TodayItem) => item.requires_decision === true || decisionStatuses.has(item.status || '') || item.kind === 'owner_action';
export const isOverdue = (item: TodayItem, observedAt: number) => !completedStatuses.has(item.status || '') && validDate(item.due_at) && Date.parse(item.due_at || '') < observedAt;

export const workRoute = (item: TodayItem): string | undefined => {
  if (item.action?.url?.startsWith('/dashboard/')) return item.action.url;
  if (item.kind === 'search_queries_collected') return '/dashboard/card?tab=keywords';
  const contentType = item.entity_type || item.id.split(':')[0];
  if (contentType === 'content_plan' || contentType === 'content_item') {
    const id = item.entity_id || item.id.split(':')[1];
    if (id) return `/dashboard/content?${new URLSearchParams({ [contentType === 'content_plan' ? 'plan_id' : 'item_id']: id })}`;
  }
  const routes: Record<string, string> = { cards: '/dashboard/card', reviews: '/dashboard/card?tab=reviews&review_filter=needs_reply', services: '/dashboard/card?tab=services', content: '/dashboard/content', finance: '/dashboard/finance', partnerships: '/dashboard/partnerships', influencers: '/dashboard/influencers', agents: '/dashboard/agents', tasks: '/dashboard/operator', operator: '/dashboard/operator', progress: '/dashboard/progress' };
  if (item.kind === 'owner_action' && item.entity_id) return `/dashboard/operator?journey_action=${encodeURIComponent(item.entity_id)}`;
  return routes[item.screen || ''];
};

export const orderWork = (items: TodayItem[], primaryFlow: TodayPreference['primary_flow'] | undefined, observedAt: number) => [...items].sort((a, b) => {
  const rank = (item: TodayItem) => needsHuman(item) && isOverdue(item, observedAt) ? 0 : needsHuman(item) && errors.has(item.status || '') ? 1 : needsHuman(item) ? 2 : 3;
  return rank(a) - rank(b) || Number(b.urgency === 'urgent') - Number(a.urgency === 'urgent') || Number(b.flow === primaryFlow) - Number(a.flow === primaryFlow) || (validDate(a.due_at) ? Date.parse(a.due_at || '') : Infinity) - (validDate(b.due_at) ? Date.parse(b.due_at || '') : Infinity) || a.id.localeCompare(b.id);
});

const workIdentity = (item: TodayItem) => JSON.stringify([item.business_id, item.entity_type || item.kind, item.entity_id || item.id]);

const preparedPostStatuses = new Set(['draft', 'draft_generated', 'edited', 'ready']);
export const isPreparedPost = (item: TodayItem) => item.entity_type === 'content_item'
  && preparedPostStatuses.has(item.status || '') && !item.requires_decision && item.urgency !== 'urgent';

const summaryKinds = new Set(['partners_found', 'search_queries_collected', 'services_prepared', 'services_updated', 'content_plan_prepared', 'map_card_created']);
export const isInternalCreatorGap = (item?: { title?: string; description?: string; reason?: string } | null) =>
  item?.title?.startsWith('Найти блогеров в городе ') && (item.description || item.reason || '').includes('для первичной настройки');

export const todayResultHighlights = (overview: TodayOverview, results: TodayItem[], observedAt: number, focusTitle?: string) => {
  const cutoff = observedAt - 24 * 60 * 60 * 1000;
  const select = (items: TodayItem[]) => {
    const related = new Set<string>();
    const topics = new Set<string>();
    return [...items].sort((a, b) => Number(summaryKinds.has(b.kind || '')) - Number(summaryKinds.has(a.kind || ''))
      || (Date.parse(b.occurred_at || '') || 0) - (Date.parse(a.occurred_at || '') || 0)).filter(item => {
      if (!validDate(item.occurred_at) || !workRoute(item) || item.title === focusTitle) return false;
      if (!summaryKinds.has(item.kind || '') && !isPreparedPost(item) && item.kind !== 'post_result'
        && (['aggregate', 'summary', 'growth_achievement', 'work_observation', 'observation'].includes(item.kind || '')
          || item.entity_type === 'work_observation' || (!completedStatuses.has(item.status || '') && item.kind !== 'confirmed_action'))) return false;
      const identity = JSON.stringify([item.business_id, item.entity_id || item.id.replace(/^canonical_work:/, '')]);
      if (related.has(identity)) return false;
      if (item.kind === 'post_result' || isPreparedPost(item)) {
        const topic = JSON.stringify([item.business_id, item.title.trim().toLocaleLowerCase()]);
        if (topics.has(topic)) return false;
        topics.add(topic);
      }
      related.add(identity);
      return true;
    });
  };
  const preparedPosts = (overview.work_sections?.needs_decision || []).filter(item => isPreparedPost(item) && item.preview);
  const evidence = [...(overview.completed_results || []), ...results, ...preparedPosts];
  const fresh = select(evidence.filter(item => Date.parse(item.occurred_at || '') >= cutoff));
  if (fresh.length) return { items: fresh, recent: false };
  const recent = select([...(overview.recent_completed_results || []), ...evidence]);
  return { items: recent, recent: recent.length > 0 };
};

// The first snapshot owns this prompt while it runs and on the day it arrives.
// Unrelated approvals and subsequent map maintenance must stay visible.
export function hasFirstMapCheck(overview: TodayOverview, observedAt: number) {
  const check = overview.registration_map_check;
  if (!check) return Boolean(overview.branch_setup);
  if (check.status === 'running') return true;
  return validDate(check.updated_at) && Math.abs(observedAt - Date.parse(check.updated_at)) < 86_400_000;
}

export const workSections = (overview: TodayOverview, observedAt: number, workspacePilot = false) => {
  const sections = overview.work_sections;
  const firstCheck = workspacePilot && hasFirstMapCheck(overview, observedAt);
  const queueId = overview.registration_map_check?.id;
  const current = sections
    ? [...(sections.needs_decision || []).filter(item => !isPreparedPost(item)).map(item => ({ ...item, requires_decision: true })), ...(sections.continue_work || [])]
    : overview.active_work || [];
  const unique = [...new Map([...current].reverse().map(item => [workIdentity(item), { ...item, status: item.work_status || item.status }])).values()]
    .filter(item => !completedStatuses.has(item.status || '') && !isPreparedPost(item) && !isInternalCreatorGap(item))
    .filter(item => {
      if (!firstCheck) return true;
      if (item.id === 'attention:growth:cards' || item.id === 'growth:cards') return false;
      return !queueId || (item.id !== 'canonical_work:parse:' + queueId && item.id !== 'parse:' + queueId);
    })
    .filter(item => !(workspacePilot && (overview.branch_setup || overview.registration_map_check))
      || !(item.message_code === 'add_provider' || item.id.endsWith(':select-provider') || item.id === 'growth:settings'));
  const ordered = orderWork(unique, overview.preference?.primary_flow, observedAt);
  const decisions = ordered.filter(needsHuman);
  const continuing = ordered.filter(item => !needsHuman(item));
  const results = [...new Map((sections?.results || overview.completed_results || []).map(item => [workIdentity(item), item])).values()]
    .filter(item => validDate(item.occurred_at) && !['growth_achievement', 'aggregate', 'summary', 'work_observation', 'observation'].includes(item.kind || '') && item.entity_type !== 'work_observation' && Boolean(workRoute(item)) && (completedStatuses.has(item.status || '') || item.kind === 'confirmed_action'))
    .sort((a, b) => Date.parse(b.occurred_at || '') - Date.parse(a.occurred_at || ''));
  const actionable = decisions[0] || continuing.find(item => workRoute(item) && !backgroundStatuses.has(item.status || ''));
  return { decisions, continuing, results, primary: actionable };
};

export const statusKey = (item: TodayItem, observedAt: number): 'unknown' | 'queued' | 'running' | 'scheduled' | 'decision' | 'blocked' | 'failed' | 'completed' | 'published' | 'waiting' | 'overdue' => {
  const status = item.status || '';
  if (isOverdue(item, observedAt)) return 'overdue';
  if (status === 'published') return 'published';
  if (completedStatuses.has(status)) return 'completed';
  if (status === 'failed' || status === 'provider_failed') return 'failed';
  if (errors.has(status)) return 'blocked';
  if ((status === 'approved' && needsHuman(item)) || decisionStatuses.has(status) || item.kind === 'owner_action') return 'decision';
  if (['pending', 'queued', 'provider_request_queued'].includes(status)) return 'queued';
  if (['running', 'processing', 'provider_executing'].includes(status)) return 'running';
  if (status === 'scheduled') return 'scheduled';
  if (['waiting', 'waiting_provider'].includes(status)) return 'waiting';
  return 'unknown';
};
