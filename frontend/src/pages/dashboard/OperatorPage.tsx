import { FunnelHint } from '@/components/dashboard/FunnelHint';
import { operatorToolbarCopy } from "@/i18n/operatorToolbarCopy";
import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import { operatorTaskPickerCopy, operatorTaskStatusLabel } from "@/i18n/operatorTaskPickerCopy";
import { outreachSearchDetailsCopy } from "@/i18n/outreachSearchDetailsCopy";
import { operatorChatContextCopy, operatorResultSummaryCopy, operatorSearchApprovalCopy } from "@/i18n/operatorChatContextCopy";
import { operatorCapabilityExample } from '@/i18n/operatorCapabilityExamples';
import { operatorCapabilityPanelCopy } from '@/i18n/operatorCapabilityPanelCopy';
import { outreachActionLabel } from '@/i18n/outreachActionCopy';
import './OperatorPage.css';
import { demoNavigationCopy } from '@/components/guided-tour/demoNavigationCopy';
import { canonicalWorkRoute, safeWorkReturn, workNavigationCopy, selectedWorkObject } from '@/lib/workNavigation';
import { businessResultHref } from '@/components/operator/businessResultHref';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { useChatAutoScroll } from '@/components/operator/useChatAutoScroll';
import { OutreachChatSummary } from '@/components/operator/OutreachChatSummary';
import { OperatorActivity, OperatorReply } from '@/components/operator/OperatorActivity';
import { OutreachGroupCard, type GroupPresentation } from '@/components/prospecting/OutreachGroupCard';
import { OperatorPhotoGallery, OperatorPhoto } from '@/components/operator/OperatorPhotoGallery';
import { OperatorRequestHistory } from '@/components/operator/OperatorRequestHistory';
import { OperatorSpeech, OperatorVoiceInput, VoiceSubmission } from '@/components/operator/OperatorVoice';
import { voiceHeaders, waitForOperatorResult } from '@/components/operator/OperatorVoice.logic';
import { OperatorWorkdayInput } from '@/components/operator/OperatorWorkdayInput';
import {
	Bot,
	CheckCircle2,
	ChevronDown,
	Copy,
	ExternalLink,
	Loader2,
	MessageSquareText,
  MoreHorizontal,
  ListTodo,
  ArrowDown,
  Maximize2,
  PanelRightClose,
	RefreshCw,
	Send,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useId, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';

import { BetaFeedbackBanner } from '@/components/dashboard/BetaFeedbackBanner';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { InitialSetupChat, useInitialBusinessSetup } from '@/components/initial-setup/InitialBusinessSetup';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { ServiceExplanation } from '@/components/initial-setup/ServiceChangeReason';
import { ServiceProposals } from '@/components/initial-setup/ServiceProposals';
import { CardMapWork } from './TodayMapWork';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import {
	localizeDemoBusinessName,
	operatorPageCopyForLanguage,
} from './operatorPageCopy';

export type OperatorBusinessContext = {
  user?: { is_superadmin?: boolean; demo_mode?: boolean };
  controlScope?: { kind: 'business' | 'network' | 'platform'; id: string; name?: string } | null;
  currentBusinessId: string | null;
  currentBusiness?: {
    id: string;
    name?: string;
  } | null;
};

type OperatorChatResult = {
  photos?: OperatorPhoto[];
  message_id?: string;
  input_type?: string;
  status: 'completed' | 'blocked' | 'unsupported' | string;
  delivery_status?: string;
  search_started?: boolean;
  task?: {
    id: string;
    presentation?: GroupPresentation;
    revision?: string;
    business_id?: string;
    status: string;
    display_name?: string;
    stage?: string;
    created_at?: string;
    updated_at?: string;
    config?: { target_count?: number; max_candidates?: number; max_search_calls?: number };
    state?: { search_calls?: number };
    report?: { found?: number; imported?: number; awaiting_check?: number; checking?: number; verification_failed?: number; excluded?: number; duplicates?: number; eligible?: number; shortfall?: number; credit_limit?: number; credits_charged?: number };
  };
  intent?: string;
  chat_response?: string;
  queue_id?: string;
  reply_text?: string;
  news_text?: string;
  social_post_text?: string;
  billing_url?: string;
  charged_credits?: number;
  credit_charged?: boolean;
  manual_publication_only?: boolean;
  blocked_reasons?: string[];
  conversation_id?: string;
  capability?: string;
  capability_status?: string;
  capabilities?: Array<string | { key?: string; title?: string; status?: string }>;
  capability_catalog?: Array<{
    name?: string;
    title?: string;
    status?: string;
    unavailable_reason?: string;
    examples?: string[];
  }>;
  summary?: string;
  result_ref?: {
    entity_type?: string;
    entity_id?: string | null;
    label?: string;
    href?: string;
  };
  clarification?: {
    question?: string;
  };
  approval?: {
    status?: string;
    action_id?: string;
    summary?: string;
    capability?: string;
  };
  credit_quote?: { total_max?: number };
  ai_router?: {
    status?: string;
    intent?: string;
    charged_credits?: number;
    credit_charged?: boolean;
  };
  ui_actions?: Array<{
    action: string;
    label: string;
    href?: string;
    payload?: {
      action_key?: string;
      action_id?: string;
      text?: string;
    };
  }>;
  review?: {
    id?: string;
    author_name?: string;
    text?: string;
  };
  draft?: {
    id?: string;
    status?: string;
    generated_text?: string;
  };
  news_draft?: {
    id?: string;
    status?: string;
    generated_text?: string;
  };
  social_post_draft?: {
    id?: string;
    status?: string;
    generated_text?: string;
  };
  optimization_job?: {
    id?: string;
    status?: string;
    selected_count?: number;
  };
  service_suggestions?: Array<ServiceExplanation & {
    id?: string;
    service_id?: string;
    before_name?: string;
    before_description?: string;
    optimized_name?: string;
    seo_description?: string;
  }>;
  services?: Array<{
    id?: string;
    category?: string;
    name?: string;
    price?: string;
    description?: string;
  }>;
  applied_count?: number;
  applied_items?: Array<{
    id?: string;
    service_id?: string;
    before_name?: string;
    optimized_name?: string;
    seo_description?: string;
  }>;
  drafts?: Array<{
    id?: string;
    review_id?: string;
    status?: string;
    generated_text?: string;
  }>;
};

type RefreshResult = {
  message_id?: string;
  input_type?: string;
  status: 'completed' | 'processing' | 'failed' | 'blocked' | string;
  queue_id?: string;
  queue_status?: string;
  billing_state?: {
    label?: string;
    explanation?: string;
    charged_credits?: number;
    released_credits?: number;
    outstanding_credits?: number;
    overage_credits?: number;
    provider_actual_cost?: string | number | null;
  };
  reliability_state?: {
    status?: string;
    title?: string;
    explanation?: string;
    next_step?: string;
  };
  recovery_result?: {
    status?: string;
    retry_allowed?: boolean;
    release_allowed?: boolean;
    reservation_id?: string | null;
    outstanding_credits?: number;
    blocked_reasons?: string[];
    side_effects?: {
      reservation_released?: boolean;
    };
  };
  new_reviews_count?: number;
  new_unanswered_reviews_count?: number;
  result_summary?: {
    title?: string;
    text?: string;
  };
  new_reviews?: Array<{
    id?: string;
    external_review_id?: string;
    rating?: number;
    author_name?: string;
    text?: string;
    has_response?: boolean;
  }>;
  chat_response?: string;
  blocked_reasons?: string[];
  ai_router?: {
    status?: string;
    intent?: string;
    charged_credits?: number;
    credit_charged?: boolean;
  };
};

type ChatMessage = {
  id: string;
  role: 'user' | 'operator';
  text: string;
  fresh?: boolean;
  result?: OperatorChatResult | RefreshResult;
};

const resultText = (result: OperatorChatResult | RefreshResult | null) => {
  if (!result) return '';
  return (
    ('chat_response' in result && result.chat_response) ||
    ('result_summary' in result && result.result_summary?.title) ||
    'Готово.'
  );
};

function operatorReplyText(message: ChatMessage) {
  const result = message.result;
  const text = message.text.replace(/DeepSeek/gi, 'ИИ');
  if (!result || !('service_suggestions' in result) || !result.service_suggestions?.length) return text;
  const comparisons = new Set(result.service_suggestions.map(item =>
    (item.before_name + ' → ' + item.optimized_name).replace(/DeepSeek/gi, 'ИИ')));
  return text.split('\n').filter(line => !comparisons.has(line.trim())).join('\n').trim();
}

const draftText = (result: OperatorChatResult | RefreshResult | null) => {
  if (!result) return '';
  return (
    ('reply_text' in result && result.reply_text) ||
    ('draft' in result && result.draft?.generated_text) ||
    ('news_text' in result && result.news_text) ||
    ('news_draft' in result && result.news_draft?.generated_text) ||
    ('social_post_text' in result && result.social_post_text) ||
    ('social_post_draft' in result && result.social_post_draft?.generated_text) ||
    ''
  );
};

function historyStatus(error: unknown) {
  if (!error || typeof error !== 'object') return null;
  if ('status' in error && typeof error.status === 'number') return error.status;
  if ('response' in error && error.response && typeof error.response === 'object'
      && 'status' in error.response && typeof error.response.status === 'number') return error.response.status;
  return null;
}

const mapStoredMessages = (items: Array<{
  id?: string;
  role?: string;
  content?: string;
  result_json?: OperatorChatResult;
}>): ChatMessage[] => items.map((item) => ({
  id: item.id || `${Date.now()}-${Math.random()}`,
  role: item.role === 'user' ? 'user' : 'operator',
  text: item.content || '',
  result: item.role === 'operator' ? item.result_json : undefined,
}));

type OperatorWorkspaceProps = {
  context: OperatorBusinessContext;
  panel?: boolean;
  visible?: boolean;
  onCollapse?: () => void;
};

export const OperatorPage = () => <OperatorWorkspace context={useOutletContext<OperatorBusinessContext>()} />;

export function OperatorWorkspace({ context, panel = false, visible = true, onCollapse }: OperatorWorkspaceProps) {
  const [routeParams, setSearchParams] = useSearchParams();
  const workParams = panel ? new URLSearchParams() : routeParams;
  const fullChatLocation = useRef(!panel);
  const workRef = safeWorkReturn(workParams.get('work_ref'));
  const workActionId = workParams.get('journey_action');
  const { currentBusinessId, currentBusiness, controlScope, user } = context;
  const selectedWork = selectedWorkObject(workRef, currentBusinessId);
  const selectedWorkName = selectedWork?.type === 'partner' ? workParams.get('partner_name') : null;
  const { language } = useLanguage();
  const copy = operatorPageCopyForLanguage(language);
  const [tasks, menu, history, help, , , historyDescription, helpDescription, helpBody, closeLabel] = operatorToolbarCopy[language];
  const [taskDescription, noTaskSelected, noSearches, searchLabel, searchStatus] = operatorTaskPickerCopy[language];
  const [partnerLabel, partnerHint, backToPartner, setupHint, backToChat, retryLabel, showSearchResults] = operatorChatContextCopy[language];
  const demoMode = Boolean(user?.demo_mode);
  const [setupRequested, setSetupRequested] = useState(false);
  const [networkSetupRequest, setNetworkSetupRequest] = useState<string | null>(null);
  const [setupRestartRequest, setSetupRestartRequest] = useState<string | null>(null);
  const setupLink = workParams.get('setup') === '1';
  const setupMode = !demoMode && Boolean(currentBusinessId) && (setupLink || setupRequested);
  const setupTarget = workParams.get('business_id');
  const mapDiscussion = !demoMode && !setupMode && controlScope?.kind !== 'network' && controlScope?.kind !== 'platform'
    && Boolean(currentBusinessId && setupTarget === currentBusinessId && workParams.get('map_work') === '1');
  const setupBusinessId = setupTarget && setupTarget !== currentBusinessId ? null : currentBusinessId;
  const initialSetup = useInitialBusinessSetup(setupBusinessId, setupMode);
  const networkSetup = Boolean(setupBusinessId && (networkSetupRequest === setupBusinessId || workParams.get('setup_scope') === 'network'));
  useEffect(() => {
    if (setupLink && setupBusinessId) setSetupRequested(true);
  }, [setupLink, setupBusinessId]);
  useEffect(() => {
    if (setupRestartRequest && (setupRestartRequest !== currentBusinessId
        || initialSetup.available === true && !initialSetup.state?.saved)) setSetupRestartRequest(null);
  }, [setupRestartRequest, currentBusinessId, initialSetup.available, initialSetup.state?.saved]);
  const openInitialSetup = (scope: 'company' | 'network' = 'company') => {
    if (!currentBusinessId) return;
    setSetupRequested(true);
    setNetworkSetupRequest(scope === 'network' ? currentBusinessId : null);
    if (!panel) {
      setSearchParams(current => {
        const next = new URLSearchParams(current);
        next.set('setup', '1');
        if (scope === 'network') next.set('setup_scope', 'network');
        else next.delete('setup_scope');
        next.set('business_id', currentBusinessId);
        return next;
      }, { replace: true });
    }
  };
  const exitInitialSetup = () => {
    setNetworkSetupRequest(null);
    setSetupRestartRequest(null);
    setSetupRequested(false);
    setChatMessage('');
    if (!panel && routeParams.has('setup')) {
      const next = new URLSearchParams(routeParams);
      next.delete('setup');
      next.delete('setup_scope');
      setSearchParams(next, { replace: true });
    }
  };
  const demoNotice = demoNavigationCopy(language).chatPreview;
  const businessName = localizeDemoBusinessName(currentBusiness?.name || '', language) || copy.selectedBusiness;
  const activeBusiness = useRef(currentBusinessId);
  useLayoutEffect(() => {
    activeBusiness.current = currentBusinessId;
    fullChatLocation.current = !panel;
    return () => {
      activeBusiness.current = null;
      fullChatLocation.current = false;
    };
  }, [currentBusinessId, panel]);
  const [chatMessage, setChatMessage] = useState('');
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [pendingChatMessage, setPendingChatMessage] = useState<string | null>(null);
  const [pendingChatPhase, setPendingChatPhase] = useState('Отправляем команду…');
  const [commandWaiting, setCommandWaiting] = useState(false);
  const [commandAccepted, setCommandAccepted] = useState(false);
  const showingListingReview = setupMode && !networkSetup && !initialSetup.networkBusinessId
    && initialSetup.registrationCheck?.status === 'completed';
  const showWelcome = !setupMode && !messages.length && !pendingChatMessage && !mapDiscussion;
  const chatScroll = useChatAutoScroll(currentBusinessId, messages.length + (pendingChatMessage ? 1 : 0), showingListingReview || showWelcome);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [workspaceHeight, setWorkspaceHeight] = useState<number>();
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  useLayoutEffect(() => {
    if (!visible || panel) return;
    const resize = () => {
      const node = workspaceRef.current;
      if (!node) return;
      const viewport = window.visualViewport;
      const shell = node.closest('main');
      const bottomPadding = shell ? parseFloat(window.getComputedStyle(shell).paddingBottom) || 0 : 0;
      const workspaceTop = node.getBoundingClientRect().top + window.scrollY;
      const viewportBottom = (viewport?.height || window.innerHeight) + (viewport?.offsetTop || 0);
      setWorkspaceHeight(Math.max(160, viewportBottom - workspaceTop - Math.max(12, bottomPadding)));
    };
    resize();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    if (workspaceRef.current?.parentElement) observer?.observe(workspaceRef.current.parentElement);
    observer?.observe(document.body);
    const shellHeader = document.querySelector("header");
    if (shellHeader) observer?.observe(shellHeader);
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
    return () => { observer?.disconnect(); window.removeEventListener("resize", resize); window.visualViewport?.removeEventListener("resize", resize); window.visualViewport?.removeEventListener("scroll", resize); };
  }, [panel, visible]);
  useLayoutEffect(() => {
    const input = chatInputRef.current;
    if (input) { input.style.height = "auto"; input.style.height = `${Math.min(144, input.scrollHeight)}px`; }
  }, [chatMessage, visible, panel]);
  const chatSendInFlightRef = useRef(false);
  const pendingRequest = useRef({ businessId: "", text: "", groupId: "", id: "" });
  const [refreshCheckingQueueId, setRefreshCheckingQueueId] = useState<string | null>(null);
  const [bulkGeneratingKey, setBulkGeneratingKey] = useState<string | null>(null);
  const [applyingServiceJobId, setApplyingServiceJobId] = useState<string | null>(null);
  const [manualPublishDraftId, setManualPublishDraftId] = useState<string | null>(null);
  const [recoveringQueueId, setRecoveringQueueId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyVersion = useRef(0);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyRetry, setHistoryRetry] = useState(0);
  const [confirmingActionId, setConfirmingActionId] = useState<string | null>(null);
  const [rejectingActionId, setRejectingActionId] = useState<string | null>(null);
  const [searchTasks, setSearchTasks] = useState<NonNullable<OperatorChatResult['task']>[]>([]);
  const requestedSearchId = workParams.get('search_task_id');
  const [selectedSearchId, setSelectedSearchId] = useState(requestedSearchId || '');
  useEffect(() => {
    if (!panel) setSelectedSearchId(requestedSearchId || '');
  }, [panel, requestedSearchId]);
  const selectSearch = useLatestCallback((taskId: string) => {
    setSelectedSearchId(taskId);
    if (!fullChatLocation.current) return;
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      if (taskId) {
        next.set('search_task_id', taskId);
        if (currentBusinessId) next.set('business_id', currentBusinessId);
      } else {
        next.delete('search_task_id');
      }
      return next;
    }, { replace: true });
  });
  const suggestedCommand = workParams.get('command');
  useEffect(() => { if (suggestedCommand) setChatMessage(suggestedCommand); }, [suggestedCommand]);
  useEffect(() => {
    setTasksOpen(false); setHistoryOpen(false); setHelpOpen(false); setFeedbackOpen(false);
  }, [currentBusinessId, visible, panel]);
  useEffect(() => {
    if (panel && visible) chatInputRef.current?.focus();
  }, [panel, visible]);
  const [savedSearchTask, setSavedSearchTask] = useState<OperatorChatResult['task']>();
  const activeSearchTask = selectedSearchId ? searchTasks.find(task => task.id === selectedSearchId && task.business_id === currentBusinessId) || (savedSearchTask?.id === selectedSearchId && savedSearchTask?.business_id === currentBusinessId ? savedSearchTask : undefined) : undefined;
  useEffect(() => {
    setSearchTasks([]); setSavedSearchTask(undefined);
    if (!currentBusinessId) return;
    let live = true;
    const refresh = async () => {
      try {
        const response = await api.get('/partnership/continuations', { params: { business_id: currentBusinessId } });
        if (live) setSearchTasks(response.data?.items || []);
      } catch { if (live) setSavedSearchTask(undefined); }
    };
    void refresh();
    return () => { live = false; };
  }, [currentBusinessId]);
  // Reopening Tasks must include work created since the page was loaded.
  useEffect(() => {
    if (!tasksOpen || !currentBusinessId) return;
    let live = true;
    const refresh = async () => {
      try {
        const response = await api.get('/partnership/continuations', { params: { business_id: currentBusinessId } });
        if (live) setSearchTasks(response.data?.items || []);
      } catch { /* Keep the last available task list on a temporary error. */ }
    };
    void refresh();
    return () => { live = false; };
  }, [currentBusinessId, tasksOpen]);
  const resultHistoryInFlight = useRef(false);
  const refreshOutreachResults = async () => {
    if (!currentBusinessId || !conversationId || resultHistoryInFlight.current) return;
    const businessId = currentBusinessId;
    const version = historyVersion.current;
    resultHistoryInFlight.current = true;
    try {
      const response = await api.get(`/operator/conversations/${encodeURIComponent(conversationId)}/messages`, {
        params: { business_id: businessId, limit: 100 },
      });
      if (activeBusiness.current !== businessId || version !== historyVersion.current) return;
      const items = (Array.isArray(response.data.messages) ? response.data.messages : [])
        .filter((item: { result_json?: { outreach_result_event_id?: string } }) => item.result_json?.outreach_result_event_id);
      setMessages(previous => {
        const ids = new Set(previous.map(message => message.id));
        const additions = mapStoredMessages(items).filter(message => !ids.has(message.id));
        return additions.length ? [...previous, ...additions.map(message => ({ ...message, fresh: true }))] : previous;
      });
    } catch {
      if (activeBusiness.current === businessId && version === historyVersion.current)
        setHistoryError('Не удалось обновить результаты в чате. Сохранённые сообщения доступны; повторите обновление.');
    } finally { resultHistoryInFlight.current = false; }
  };
  useEffect(() => {
    if (!currentBusinessId) {
      setConversationId(null);
      setMessages([]);
      return;
    }
    setMessages([]); setConversationId(null); setPendingChatMessage(null);
    chatSendInFlightRef.current = false; setChatLoading(false); setConfirmingActionId(null); setRejectingActionId(null);
    const storageKey = `localos_operator_conversation_${currentBusinessId}`;
    const storedConversationId = demoMode ? null : window.localStorage.getItem(storageKey);
    let cancelled = false;
    const version = ++historyVersion.current;
    setHistoryLoading(true);
    setHistoryError(null);
    const loadCurrent = () => api.get('/operator/conversations/current', {
      params: { business_id: currentBusinessId, channel: 'web', limit: 100 },
    });
    let selectedId = storedConversationId;
    const request = storedConversationId
      ? api.get(`/operator/conversations/${encodeURIComponent(storedConversationId)}/messages`, {
          params: { business_id: currentBusinessId, limit: 100 },
        }).catch((error: unknown) => {
          const status = historyStatus(error);
          if (cancelled || version !== historyVersion.current || (status !== 403 && status !== 404)) throw error;
          if (window.localStorage.getItem(storageKey) === storedConversationId) window.localStorage.removeItem(storageKey);
          selectedId = null;
          return loadCurrent();
        })
      : loadCurrent();
    request.then((response) => {
      if (cancelled || version !== historyVersion.current) return;
      const storedMessages = Array.isArray(response.data.messages) ? response.data.messages : [];
      const loadedConversationId = selectedId || response.data.conversation?.id || null;
      setConversationId(loadedConversationId);
      setMessages(mapStoredMessages(storedMessages));
      if (loadedConversationId && !demoMode) window.localStorage.setItem(storageKey, loadedConversationId);
    }).catch((error: unknown) => {
      if (cancelled || version !== historyVersion.current) return;
      const status = historyStatus(error);
      if (status === 403) {
        setHistoryError('Нет доступа к этой истории. Проверьте выбранный бизнес или обратитесь к владельцу.');
        return;
      }
      setHistoryError('Не удалось обновить историю. Последние сообщения сохранены на экране.');
    }).finally(() => {
      if (!cancelled) setHistoryLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [currentBusinessId, demoMode, historyRetry]);


  const appendPair = (userText: string, result: OperatorChatResult) => {
    const stamp = String(Date.now());
    setMessages((current) => [
      ...current,
      { id: `${stamp}-user`, role: 'user', text: userText },
      { id: `${stamp}-operator`, role: 'operator', text: resultText(result), fresh: true, result },
    ]);
  };

  const appendOperatorResult = (result: OperatorChatResult | RefreshResult, suffix: string) => {
    if ('task' in result && result.task?.id && (!result.task.business_id || result.task.business_id === currentBusinessId)) {
      const task = { ...result.task, business_id: currentBusinessId };
      setSavedSearchTask(task);
      setSearchTasks(current => [task, ...current.filter(item => item.id !== task.id)]);
      selectSearch(result.task.id);
    }
    setMessages((current) => [
      ...current,
      {
        id: `${Date.now()}-${suffix}`,
        role: 'operator',
        text: resultText(result),
        fresh: true,
        result,
      },
    ]);
  };

  const panelHistoryLoading = panel && !setupMode && historyLoading;
  const sendOperatorChatMessage = async (overrideText?: string, source?: VoiceSubmission) => {
    if (demoMode || panelHistoryLoading) return;
    const text = (overrideText || chatMessage).trim();
    const platformScope = controlScope?.kind === 'platform';
    if ((!currentBusinessId && !platformScope) || !text || chatSendInFlightRef.current) return;
    const setupCommand = !source && /^(начать|начни|открой|открыть|продолжи|продолжить|проведи|провести|запусти|запустить|сделай|сделать|повтори|повторить|перезапусти|перезапустить)\s+(?:заново\s+|повторно\s+)?(?:а?перв(?:ич|чи)н\S*\s+)?настройк\S*(?:\s+(компани\S*|сети))?(?:\s+заново|\s+повторно|\s+ещё раз|\s+еще раз)?[.!?]?$/i.exec(text);
    if (currentBusinessId && setupCommand) {
      const opensOnly = /^(?:откро|продолж)/i.test(setupCommand[1]);
      const requestsNetwork = setupCommand[2]?.toLowerCase() === 'сети';
      setSetupRestartRequest(opensOnly || requestsNetwork || initialSetup.networkBusinessId ? null : currentBusinessId);
      openInitialSetup(requestsNetwork ? 'network' : 'company');
      setChatMessage('');
      return;
    }
    if (setupMode && !source) {
      const action = initialSetup.state ? 'message' : 'start';
      const ok = await initialSetup.send({ action, message: text, auto: true });
      if (ok) setChatMessage('');
      return;
    }
    const asksAllClients = /всем\s+клиент|все\s+клиент|всем\s+бизнес|все\s+бизнес|по\s+всем\s+(компан|точк)|all\s+(clients|businesses)|every\s+client/i.test(text);
    const platformContentRequest = controlScope?.kind === 'platform' || (asksAllClients && user?.is_superadmin === true);
    if (platformContentRequest) {
      const asksContent = /\b(today|today's|posts?|publications?)\b|сегодня|публикац|пост(ы|а|ов)?|контент/i.test(text);
      chatSendInFlightRef.current = true;
      setChatLoading(true);
      try {
        if (!user?.is_superadmin) throw new Error('Обзор всех клиентских бизнесов доступен только администратору LocalOS.');
        if (!asksContent) {
          appendPair(text, { status: 'unsupported', intent: 'platform_scope', chat_response: 'В области «LocalOS · все бизнесы» пока доступен обзор публикаций. Для правки конкретного плана выберите нужную точку — так изменение будет привязано к правильной компании.' });
        } else {
          const start = new Date();
          const today = new Date(start.getTime() - start.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
          const days = /сегодня|\btoday\b/i.test(text) ? 0 : /недел|\bweek\b/i.test(text) ? 7 : /месяц|\bmonth\b|следующ|upcoming/i.test(text) ? 30 : 90;
          const endDate = new Date(`${today}T00:00:00`);
          endDate.setDate(endDate.getDate() + days);
          const toDate = new Date(endDate.getTime() - endDate.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
          const response = await api.get('/operator/content/today', { params: {
            scope_type: 'platform', from_date: today, to_date: toDate,
          } });
          const entries = Array.isArray(response.data.businesses) ? response.data.businesses : [];
          const lines = entries.map((entry: { name?: string; address?: string; posts?: Array<{ title?: string; channel?: string; status?: string; scheduled_for?: string; local_date?: string; handoff_status?: string }> }) => {
            const posts = Array.isArray(entry.posts) ? entry.posts : [];
            const location = [entry.name, entry.address].filter(Boolean).join(' — ');
            if (!posts.length) return `• ${location}: за выбранный период публикаций нет.`;
            return `• ${location}:\n${posts.map((post) => {
              const scheduledDate = post.local_date || (post.scheduled_for ? new Date(post.scheduled_for).toLocaleDateString() : 'дата не задана');
              const handoff = post.handoff_status === 'delivered' ? 'передано сотруднику' : post.handoff_status === 'failed' ? 'ошибка передачи' : post.handoff_status === 'needs_reconciliation' ? 'передачу нужно сверить' : 'не передавалось';
              return `  — ${scheduledDate} · ${post.title || 'Без темы'} · ${post.channel || 'канал не указан'} · публикация: ${post.status || 'статус неизвестен'} · передача: ${handoff}`;
            }).join('\n')}`;
          });
          const warnings = Array.isArray(response.data.warnings) ? response.data.warnings : [];
          const period = days === 0 ? today : `${today} — ${toDate}`;
          appendPair(text, { status: 'completed', intent: 'platform_content_overview', chat_response: `Публикации по всем бизнесам и точкам LocalOS · ${period}:\n\n${lines.join('\n') || 'Активных клиентских бизнесов не найдено.'}${warnings.length ? `\n\nПримечания: ${warnings.join(' ')}` : ''}\n\nСтатус передачи сотруднику и статус публикации показаны отдельно. Данные LocalOS сами по себе не подтверждают размещение на внешней площадке.` });
        }
        if (!overrideText) setChatMessage('');
      } catch (err) {
        appendPair(text, { status: 'blocked', intent: 'platform_content_today', chat_response: err instanceof Error ? err.message : 'Не удалось получить обзор публикаций.' });
      } finally {
        chatSendInFlightRef.current = false;
        setChatLoading(false);
      }
      return;
    }
    if (!currentBusinessId || !text || chatSendInFlightRef.current) return;
    if (pendingRequest.current.businessId !== currentBusinessId || pendingRequest.current.text !== text || pendingRequest.current.groupId !== `${selectedSearchId}:${workActionId || workRef || ""}`) pendingRequest.current = { businessId: currentBusinessId, text, groupId: `${selectedSearchId}:${workActionId || workRef || ""}`, id: crypto.randomUUID() };
    historyVersion.current++;
    setHistoryLoading(false);
    setHistoryError(null);
    chatSendInFlightRef.current = true;
    setPendingChatMessage(text);
    setPendingChatPhase('Отправляем команду…');
    setCommandAccepted(false);
    setCommandWaiting(false);
    setChatLoading(true);
    try {
      const response = await api.post('/operator/chat', {
        business_id: currentBusinessId,
        message: text,
        locale: language,
        journey_action_id: workActionId || undefined,
        work_ref: workRef || undefined,
        selected_object: selectedWork,
        conversation_id: conversationId,
        channel: 'web',
        search_task_id: selectedSearchId || null,
        request_id: pendingRequest.current.id,
        ...source,
      });
      if (activeBusiness.current !== currentBusinessId) return;
      const initialResult = response.data.operator_result || {
        status: 'blocked',
        chat_response: 'Не получил ответ Operator.',
      };
      setCommandAccepted(true);
      setPendingChatPhase('Готовим ответ…');
      const result=await waitForOperatorResult(initialResult,currentBusinessId,voiceHeaders,()=>activeBusiness.current===currentBusinessId, job => {
        setCommandWaiting(job.status === 'queued' || job.status === 'waiting_for_review');
        if (job.status === 'queued') setPendingChatPhase('Команда в очереди · ждёт запуска');
        else if (job.status === 'running') setPendingChatPhase(job.stage || 'Выполняем команду…');
        else if (job.status === 'waiting_for_review') setPendingChatPhase('Нужно ваше подтверждение');
      });
      if(activeBusiness.current!==currentBusinessId)return;
      pendingRequest.current = { businessId: "", text: "", groupId: "", id: "" };
      appendPair(text, result);
      if (result.capability === 'business.initial_setup' && ['queued', 'processing', 'completed'].includes(result.status)) {
        openInitialSetup();
      }
      if (result.task?.id && (!result.task.business_id || result.task.business_id === currentBusinessId)) {
        const task = { ...result.task, business_id: currentBusinessId };
        setSavedSearchTask(task);
        setSearchTasks(current => [task, ...current.filter(item => item.id !== task.id)]);
        selectSearch(result.task.id);
      }
      const nextConversationId = response.data.conversation_id || result.conversation_id;
      if (nextConversationId) {
        setConversationId(nextConversationId);
        window.localStorage.setItem(`localos_operator_conversation_${currentBusinessId}`, nextConversationId);
      }
      if (!overrideText) setChatMessage((current) => current.trim() === text ? '' : current);
    } catch (err) {
      if (activeBusiness.current !== currentBusinessId) return;
      if (source) throw err;
      appendPair(text, {
        status: 'blocked',
        intent: 'error',
        chat_response: err instanceof Error ? err.message : 'Не удалось выполнить команду Operator',
        blocked_reasons: ['operator_chat_request_failed'],
      });
    } finally {
      if (activeBusiness.current === currentBusinessId) {
        chatSendInFlightRef.current = false;
        setPendingChatMessage(null);
        setChatLoading(false);
      }
    }
  };

  const checkRefreshResult = async (queueId: string | undefined) => {
    if (!currentBusinessId || !queueId) return;
    setRefreshCheckingQueueId(queueId);
    try {
      const response = await api.get(`/operator/reviews/refresh-results/${queueId}`, {
        params: { business_id: currentBusinessId },
      });
      appendOperatorResult(response.data.refresh_result || { status: 'blocked', chat_response: 'Результат не найден.' }, 'refresh');
    } catch (err) {
      appendOperatorResult(
        {
          status: 'blocked',
          queue_id: queueId,
          chat_response: err instanceof Error ? err.message : 'Не удалось проверить результат обновления',
          blocked_reasons: ['operator_refresh_result_failed'],
        },
        'refresh-error',
      );
    } finally {
      setRefreshCheckingQueueId(null);
    }
  };

  const generateReviewReplies = async () => {
    if (!currentBusinessId) return;
    setBulkGeneratingKey('review_replies_generate');
    try {
      const response = await api.post('/operator/review-replies/generate', {
        business_id: currentBusinessId,
        limit: 5,
      });
      appendOperatorResult(response.data.operator_result || { status: 'blocked', chat_response: 'Не удалось подготовить ответы.' }, 'replies');
    } catch (err) {
      appendOperatorResult(
        {
          status: 'blocked',
          intent: 'bulk_review_replies_generate',
          chat_response: err instanceof Error ? err.message : 'Не удалось сгенерировать ответы',
        },
        'replies-error',
      );
    } finally {
      setBulkGeneratingKey(null);
    }
  };

  const recoverRefreshJob = async (queueId: string | undefined, confirmRelease = false) => {
    if (!currentBusinessId || !queueId) return;
    setRecoveringQueueId(queueId);
    try {
      const response = confirmRelease
        ? await api.post(`/operator/reviews/refresh-jobs/${queueId}/recovery`, {
            business_id: currentBusinessId,
            confirm_release: true,
          })
        : await api.get(`/operator/reviews/refresh-jobs/${queueId}/recovery`, {
            params: { business_id: currentBusinessId },
          });
      const recovery = response.data.recovery_result || {};
      appendOperatorResult(
        {
          status: recovery.status || 'blocked',
          queue_id: queueId,
          chat_response:
            recovery.status === 'released'
              ? 'Зарезервированные кредиты по failed refresh возвращены. Внешних публикаций не было.'
              : recovery.release_allowed
                ? `Recovery доступен: можно вернуть ${recovery.outstanding_credits || 0} зарезервированных кредитов.`
                : 'Для этой задачи нет доступного recovery-действия.',
          recovery_result: recovery,
          blocked_reasons: recovery.blocked_reasons || [],
          manual_publication_only: true,
        },
        confirmRelease ? 'recovery-release' : 'recovery-plan',
      );
    } catch (err) {
      appendOperatorResult(
        {
          status: 'blocked',
          queue_id: queueId,
          chat_response: err instanceof Error ? err.message : 'Не удалось выполнить recovery refresh job',
          blocked_reasons: ['operator_refresh_recovery_failed'],
        },
        'recovery-error',
      );
    } finally {
      setRecoveringQueueId(null);
    }
  };

  const applyServiceSuggestions = async (jobId: string | undefined) => {
    if (!currentBusinessId || !jobId) return;
    setApplyingServiceJobId(jobId);
    try {
      const response = await api.post('/operator/services/optimize/apply', {
        business_id: currentBusinessId,
        job_id: jobId,
        limit: 5,
        confirm_apply: true,
      });
      appendOperatorResult(response.data.operator_result || { status: 'blocked', chat_response: 'Не удалось применить предложения.' }, 'services');
    } catch (err) {
      appendOperatorResult(
        {
          status: 'blocked',
          intent: 'services_optimize_apply',
          chat_response: err instanceof Error ? err.message : 'Не удалось применить предложения по услугам',
        },
        'services-error',
      );
    } finally {
      setApplyingServiceJobId(null);
    }
  };

  const markManualPublished = async (draftId: string | undefined) => {
    if (!currentBusinessId || !draftId) return;
    setManualPublishDraftId(draftId);
    try {
      const response = await api.post(`/operator/review-reply-drafts/${draftId}/mark-manual-published`, {
        business_id: currentBusinessId,
      });
      appendOperatorResult(
        {
          status: response.data.success ? 'completed' : 'blocked',
          chat_response: response.data.success
            ? 'Отметил как опубликовано вручную. LocalOS ничего не публиковал во внешние карты.'
            : response.data.error || 'Не удалось отметить публикацию.',
        },
        'manual-publish',
      );
    } catch (err) {
      appendOperatorResult(
        {
          status: 'blocked',
          chat_response: err instanceof Error ? err.message : 'Не удалось отметить публикацию',
        },
        'manual-publish-error',
      );
    } finally {
      setManualPublishDraftId(null);
    }
  };

  const confirmOperatorAction = async (actionId: string | undefined) => {
    if (!currentBusinessId || !actionId) return;
    setConfirmingActionId(actionId);
    try {
      const response = await api.post(`/operator/actions/${encodeURIComponent(actionId)}/confirm`, {
        business_id: currentBusinessId,
      });
      if (activeBusiness.current !== currentBusinessId) return;
      appendOperatorResult(
        response.data.operator_result || { status: 'blocked', chat_response: 'Не удалось выполнить подтверждённое действие.' },
        'approval',
      );
    } catch (err) {
      if (activeBusiness.current !== currentBusinessId) return;
      appendOperatorResult(
        {
          status: 'blocked',
          chat_response: err instanceof Error ? err.message : 'Не удалось подтвердить действие',
        },
        'approval-error',
      );
    } finally {
      if (activeBusiness.current === currentBusinessId) setConfirmingActionId(null);
    }
  };

  const rejectOperatorAction = async (actionId: string | undefined) => {
    if (!currentBusinessId || !actionId) return;
    setRejectingActionId(actionId);
    try {
      const response = await api.post(`/operator/actions/${encodeURIComponent(actionId)}/reject`, {
        business_id: currentBusinessId,
      });
      if (activeBusiness.current !== currentBusinessId) return;
      appendOperatorResult(
        response.data.operator_result || { status: 'blocked', chat_response: 'Не удалось отклонить действие.' },
        'rejection',
      );
    } catch (err) {
      if (activeBusiness.current !== currentBusinessId) return;
      appendOperatorResult(
        {
          status: 'blocked',
          chat_response: err instanceof Error ? err.message : 'Не удалось отклонить действие',
        },
        'rejection-error',
      );
    } finally {
      if (activeBusiness.current === currentBusinessId) setRejectingActionId(null);
    }
  };

  const copyText = async (key: string, text: string) => {
    if (!text.trim()) return;
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const expandedParams = new URLSearchParams();
  if (currentBusinessId) expandedParams.set('business_id', currentBusinessId);
  if (controlScope?.kind === 'network') expandedParams.set('scope_type', 'network');
  if (setupMode) expandedParams.set('setup', '1');
  if (networkSetup) expandedParams.set('setup_scope', 'network');
  if (selectedSearchId) expandedParams.set('search_task_id', selectedSearchId);
  const breadcrumbParams = new URLSearchParams();
  if (currentBusinessId) breadcrumbParams.set('business_id', currentBusinessId);
  if (controlScope?.kind === 'network') breadcrumbParams.set('scope_type', 'network');
  const breadcrumbSuffix = breadcrumbParams.size ? '?' + breadcrumbParams.toString() : '';
  const breadcrumbLinkClass = 'inline-flex min-h-9 items-center rounded-sm font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  const panelTitle = language === 'ru' ? 'Чат' : 'Chat';
  const expandLabel = language === 'ru' ? 'Развернуть чат' : 'Expand chat';
  const collapseLabel = language === 'ru' ? 'Свернуть чат' : 'Collapse chat';

  const toolbarActions = (
        <div className="flex items-center gap-1">
          <Sheet open={tasksOpen} onOpenChange={setTasksOpen}>
            <SheetTrigger asChild><Button variant="ghost" aria-label={tasks} title={tasks} className="min-h-11 min-w-11 px-2 font-normal">
              <ListTodo aria-hidden="true" /><span className="hidden sm:inline">{tasks}</span>
            </Button></SheetTrigger>
            <SheetContent closeLabel={closeLabel} className="flex w-full max-w-full flex-col sm:max-w-md">
              <SheetHeader><SheetTitle>{tasks}</SheetTitle><SheetDescription>{taskDescription}</SheetDescription></SheetHeader>
              <div className="min-h-0 space-y-2 overflow-y-auto py-4">
                <Button className="w-full justify-start" variant="ghost" onClick={() => { selectSearch(''); setTasksOpen(false); }}>{noTaskSelected}</Button>
                {!searchTasks.length && <p className="text-sm text-muted-foreground">{noSearches}</p>}
                {searchTasks.map(task => <button key={task.id} type="button" aria-pressed={selectedSearchId === task.id} className="w-full rounded-lg border border-input p-3 text-start hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => {
                  selectSearch(task.id); setTasksOpen(false);
                }}><span className="block break-words font-medium">{task.display_name || searchLabel}</span><span className="mt-1 block text-xs text-muted-foreground">{operatorTaskStatusLabel(task.presentation?.label, language) ?? searchStatus}{(task.updated_at || task.created_at) && ` · ${new Date(task.updated_at || task.created_at || '').toLocaleDateString(language)}`}</span></button>)}
              </div>
            </SheetContent>
          </Sheet>
          <DropdownMenu><DropdownMenuTrigger asChild><Button ref={menuTriggerRef} size="icon" variant="ghost" className="size-11" aria-label={menu}><MoreHorizontal aria-hidden="true" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setFeedbackOpen(true)}>{copy.feedback.button}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setHistoryOpen(true)}>{history}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setHelpOpen(true)}>{help}</DropdownMenuItem>
          </DropdownMenuContent></DropdownMenu>
          {panel && <>
            <Button size="icon" variant="ghost" asChild><Link to={'/dashboard/operator' + (expandedParams.size ? '?' + expandedParams.toString() : '')} aria-label={expandLabel} title={expandLabel}><Maximize2 aria-hidden="true" /></Link></Button>
            <Button size="icon" variant="ghost" type="button" aria-label={collapseLabel} title={collapseLabel} onClick={onCollapse}><PanelRightClose aria-hidden="true" /></Button>
          </>}
        </div>
  );

  return (
    <div ref={workspaceRef} style={panel ? undefined : { height: workspaceHeight }} className={cn("flex min-h-0 min-w-0 flex-col gap-2", panel && "h-full")} data-tour-target={panel ? undefined : "operator-overview"}>
      {!panel && <Breadcrumb aria-label={language === 'ru' ? 'Расположение в кабинете' : 'Page location'} className="shrink-0">
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink asChild className={breadcrumbLinkClass}>
            <Link to={'/dashboard/today' + breadcrumbSuffix}>{workNavigationCopy(language).label('today')}</Link>
          </BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          {setupMode ? <>
            <BreadcrumbItem><BreadcrumbLink asChild className={breadcrumbLinkClass}>
              <Link to={'/dashboard/operator' + breadcrumbSuffix} onClick={event => {
                if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                  setNetworkSetupRequest(null);
                  setSetupRestartRequest(null);
                  setSetupRequested(false);
                  setChatMessage('');
                }
              }}>{copy.title}</Link>
            </BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{networkSetup || initialSetup.networkBusinessId
              ? (language === 'ru' ? 'Первичная настройка сети' : 'Network setup')
              : (language === 'ru' ? 'Первичная настройка' : 'Initial setup')}</BreadcrumbPage></BreadcrumbItem>
          </> : <BreadcrumbItem><BreadcrumbPage>{copy.title}</BreadcrumbPage></BreadcrumbItem>}
        </BreadcrumbList>
      </Breadcrumb>}
      {panel ? <header className="flex shrink-0 items-center justify-between gap-2 border-b px-3 pb-2 pt-3">
        <div className="min-w-0">
          <h2 className="font-medium">{panelTitle}</h2>
          <p className="truncate text-xs text-muted-foreground" title={controlScope?.name || businessName}>{controlScope?.name || businessName}</p>
        </div>
        {toolbarActions}
      </header> : <header className="flex shrink-0 items-center justify-between gap-2">
        <h1 className="min-w-0 text-balance break-words text-xl font-normal tracking-tight text-slate-950 dark:text-foreground sm:text-3xl">{copy.title}</h1>
        {toolbarActions}
      </header>}
      {selectedWork?.type === 'partner' && workRef && <section aria-label={partnerLabel} className="shrink-0 rounded-xl border border-border bg-muted/30 px-3 py-2 text-sm">
        <p className="font-medium">{partnerLabel}{selectedWorkName ? `: ${selectedWorkName}` : ''}</p>
        <p className="mt-1 text-muted-foreground">{partnerHint}</p>
        <Button variant="link" className="h-auto px-0 py-1" asChild><Link to={workRef}>{backToPartner}</Link></Button>
      </section>}
      <BetaFeedbackBanner dialogOnly onCloseAutoFocus={event => { event.preventDefault(); menuTriggerRef.current?.focus(); }} open={feedbackOpen} onOpenChange={setFeedbackOpen} area="operator" title={copy.title} description={copy.betaDescription} businessId={currentBusinessId} businessName={businessName} />
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}><DialogContent onCloseAutoFocus={event => { event.preventDefault(); menuTriggerRef.current?.focus(); }} className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{history}</DialogTitle><DialogDescription>{historyDescription}</DialogDescription></DialogHeader>{historyOpen && currentBusinessId && <OperatorRequestHistory key={currentBusinessId} initiallyOpen businessId={currentBusinessId} language={language} />}</DialogContent></Dialog>
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}><DialogContent onCloseAutoFocus={event => { event.preventDefault(); menuTriggerRef.current?.focus(); }}><DialogHeader><DialogTitle>{help}</DialogTitle><DialogDescription>{helpDescription}</DialogDescription></DialogHeader><p className="text-sm">{helpBody}</p></DialogContent></Dialog>
      <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background", !panel && "rounded-xl border border-border shadow-sm")}>
        {!setupMode && currentBusinessId && activeSearchTask?.id && <div className="shrink-0 border-b border-border px-3 py-2"><OutreachTaskStatus key={`${currentBusinessId}:${activeSearchTask.id}`} businessId={currentBusinessId} initialTask={activeSearchTask} onRefresh={refreshOutreachResults} onChange={() => setTasksOpen(true)} onContinue={command => {
          setSelectedSearchId(activeSearchTask.id);
          setChatMessage(command);
          chatInputRef.current?.focus();
        }} /></div>}
        <div className="operator-chat-surface relative isolate flex min-h-0 min-w-0 flex-1 bg-muted/30">
        <div ref={chatScroll.ref} data-testid="operator-message-list" className="relative min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 [overflow-wrap:anywhere]">
          {setupMode ? (setupBusinessId ?
            <InitialSetupChat key={setupBusinessId} businessId={setupBusinessId} setup={initialSetup} hintScope={context} isStaff={user?.is_superadmin === true}
              networkRequested={networkSetup} onExit={exitInitialSetup} restartRequested={Boolean(setupBusinessId && setupRestartRequest === setupBusinessId)}
              onRestartDismiss={() => setSetupRestartRequest(null)} /> :
            <div className="space-y-2 p-4"><p role="status">{setupHint}</p>
              <Button variant="ghost" onClick={exitInitialSetup}>{backToChat}</Button></div>) : <>
          {mapDiscussion && currentBusinessId && <CardMapWork key={currentBusinessId} businessId={currentBusinessId} ru={language === 'ru'} highlight />}
          {historyError ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950" role="status">
              <span>{historyError}</span>
              <Button size="sm" variant="outline" onClick={() => setHistoryRetry((current) => current + 1)} disabled={historyLoading}>
                <RefreshCw className="mr-2 h-4 w-4" />
                {retryLabel}
              </Button>
            </div>
          ) : null}
          {historyLoading && messages.length === 0 ? (
            <div className="flex min-h-full items-center justify-center text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              <span translate="no" className="notranslate">{copy.loadingHistory}</span>
            </div>
          ) : showWelcome ? (
            <FunnelHint surface="progress" registrationChat scope={context} active={visible && !workRef && !workActionId} fallback={
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Bot className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-950">{copy.emptyTitle}</h2>
              <p className="mt-2 text-pretty text-sm leading-6 text-slate-600">
                {"Опишите, что нужно сделать. Можно начать с примера."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {['Найди 3 компании для сотрудничества', 'Подготовь пост о наших услугах', 'Покажи отзывы без ответа'].map((command) => (
                  <button
                    key={command}
                    type="button"
                    className="min-h-10 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-[background-color,border-color,transform] active:scale-[0.96] hover:border-slate-300 hover:bg-slate-50"
                    onClick={() => setChatMessage(command)}
                  >
                    {command}
                  </button>
                ))}
              </div>
            </div>
            } />
          ) : (
            messages.map((message, index) => (
              <div key={message.id} className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'min-w-0 max-w-full lg:max-w-3xl [&_button]:max-w-full [&_button]:whitespace-normal [&_a]:max-w-full [&_a]:whitespace-normal rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm',
                    message.role === 'user'
                      ? 'bg-slate-950 text-white'
                      : 'border border-slate-200 bg-white text-slate-800',
                  )}
                >
                  {message.role === 'operator' ? <OperatorReply animate={message.fresh} text={message.result && 'approval' in message.result && message.result.approval?.capability === 'partnerships.continue_outreach' && !('credit_quote' in message.result && message.result.credit_quote)
                    ? operatorSearchApprovalCopy[language][0]
                    : operatorReplyText(message)} /> : <div className="whitespace-pre-wrap">{message.text}</div>}
                  {message.role === 'operator' && currentBusinessId && message.result && 'task' in message.result && message.result.task?.id && message.result.task.id !== selectedSearchId && (!message.result.task.business_id || message.result.task.business_id === currentBusinessId) && <Button size="sm" variant="ghost" onClick={() => {
                    const task = searchTaskFromResult(message.result); if (!task) return;
                    setSavedSearchTask({ ...task, business_id: currentBusinessId }); setSelectedSearchId(task.id);
                    selectSearch(task.id);
                  }}>{showSearchResults}</Button>}
                  {message.role === 'operator' && currentBusinessId && <OperatorSpeech key={`${currentBusinessId}:${message.id}`} businessId={currentBusinessId} messageId={message.result?.message_id || message.id} prepare={message.result?.input_type === 'voice'} />}
                  {message.role === 'operator' && message.result ? (
                    <OperatorResultActions
                      result={message.result}
                      businessId={currentBusinessId}
                      canStartPreview={index === messages.length - 1}
                      copiedKey={copiedKey}
                      loading={{
                        refreshCheckingQueueId,
                        bulkGeneratingKey,
                        applyingServiceJobId,
                        manualPublishDraftId,
                        recoveringQueueId,
                        confirmingActionId,
                        rejectingActionId,
                      }}
                      onCopy={copyText}
                      onCheckRefresh={checkRefreshResult}
                      onGenerateReplies={generateReviewReplies}
                      onRecoverRefresh={recoverRefreshJob}
                      onApplyServices={applyServiceSuggestions}
                      onMarkManualPublished={markManualPublished}
                      onConfirmOperatorAction={confirmOperatorAction}
                      onRejectOperatorAction={rejectOperatorAction}
                      onSendCommand={sendOperatorChatMessage}
                      onEditPreview={() => setChatMessage('Измени условия последнего поиска: ')}
                    />
                  ) : null}
                </div>
              </div>
            ))
          )}
          {visible && messages.length > 0 && !pendingChatMessage && !workRef && !workActionId && !workParams.has('map_work') &&
            <FunnelHint surface="progress" registrationChat scope={context} compact />}
          {pendingChatMessage && <div className="flex justify-end">
            <div className="max-w-3xl rounded-2xl bg-slate-950 px-4 py-3 text-sm leading-6 text-white shadow-sm">
              <div className="whitespace-pre-wrap">{pendingChatMessage}</div>

            </div>
          </div>}
          {pendingChatMessage && <OperatorActivity phase={pendingChatPhase} accepted={commandAccepted} waiting={commandWaiting} />}
          </>}
        </div>
        </div>

        {chatScroll.readingHistory && <div className="flex shrink-0 justify-center border-t border-border py-1"><Button size="sm" variant="ghost" onClick={chatScroll.scrollToLatest}><ArrowDown aria-hidden="true" />{chatScroll.hasNewMessages ? 'Новые сообщения · К последним' : 'К последним сообщениям'}</Button></div>}
        <div className="relative shrink-0 space-y-2 border-t border-border bg-background px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {!setupMode && currentBusinessId && <div className="grid min-w-0 grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-1">
            {visible && <OperatorVoiceInput compact key={currentBusinessId} businessId={currentBusinessId} channel="web" conversationId={conversationId} disabled={demoMode || chatLoading || historyLoading} onSubmit={sendOperatorChatMessage} />}
            <OperatorWorkdayInput compact key={`inputs:${currentBusinessId}`} businessId={currentBusinessId} channel="web" conversationId={conversationId} disabled={demoMode || chatLoading || historyLoading} onConversation={setConversationId} />
          </div>}
          {demoMode && <p id="operator-demo-readonly" role="note" className="text-sm text-muted-foreground">{demoNotice}</p>}
          <div className="flex min-w-0 items-end gap-2">
            <textarea
              ref={chatInputRef}
              disabled={demoMode || (setupMode && (networkSetup && !initialSetup.networkBusinessId || !initialSetup.canEdit || initialSetup.busy || initialSetup.loading))}
              aria-describedby={demoMode ? 'operator-demo-readonly' : undefined}
              rows={1}
              aria-label={setupMode ? 'Сообщение для первичной настройки' : 'Вопрос или поручение для LocalOS'}
              className="min-h-12 max-h-36 min-w-0 flex-1 resize-none overflow-y-auto rounded-xl border border-input bg-background px-3 py-2.5 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              value={chatMessage}
              onChange={(event) => setChatMessage(event.target.value)}
              placeholder={setupMode
                ? (initialSetup.registrationCheck ? 'Уточните данные компании…' : 'Ссылка на карты, сайт или соцсеть')
                : 'Напишите, что нужно сделать…'}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void sendOperatorChatMessage();
                }
              }}
            />
            <TooltipProvider delayDuration={180}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="block shrink-0">
                    <Button
                      type="button"
                      className="btn-iridescent h-12 w-12 p-0 sm:w-auto sm:px-4"
                      aria-label={copy.send}
                      onClick={() => void sendOperatorChatMessage()}
                      disabled={demoMode || panelHistoryLoading || chatLoading || (!currentBusinessId && controlScope?.kind !== 'platform') || !chatMessage.trim() || (setupMode && (networkSetup && !initialSetup.networkBusinessId || !initialSetup.canEdit || initialSetup.busy || initialSetup.loading))}
                    >
                      {chatLoading ? <Loader2 aria-hidden="true" className="motion-safe:animate-spin" /> : <Send aria-hidden="true" />}
                      <span className="hidden sm:inline">{copy.send}</span>
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="space-y-1 text-xs leading-5">
                  <div><kbd className="font-semibold">Enter</kbd> — {copy.sendHint}</div>
                  <div><kbd className="font-semibold">Shift + Enter</kbd> — {copy.newlineHint}</div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>
    </div>
  );
}

type OutreachTask = NonNullable<OperatorChatResult['task']>;

function searchTaskFromResult(result?: OperatorChatResult | RefreshResult) {
  return result && 'task' in result ? result.task : undefined;
}

function OutreachTaskStatus({ businessId, initialTask, onContinue, onChange, onRefresh }: { businessId: string; initialTask: OutreachTask; onContinue?: (command: string) => void; onChange?: () => void; onRefresh?: () => Promise<void> }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [task, setTask] = useState(initialTask);
  const [refreshError, setRefreshError] = useState(false);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;
  const [actionBusy, setActionBusy] = useState(false);
  const actionInFlight = useRef(false);
  useEffect(() => {
    let active = true;
    let working = !!initialTask.presentation?.active;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await api.get(`/partnership/continuations/${encodeURIComponent(initialTask.id)}`, { params: { business_id: businessId } });
        if (!active) return;
        const current: OutreachTask | undefined = response.data;
        if (current) { working = !!current.presentation?.active; setTask(current); await onRefreshRef.current?.(); }
        setRefreshError(!current);
      } catch {
        if (active) setRefreshError(true);
      } finally { inFlight = false; }
    };
    void refresh();
    let lastRefresh = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - lastRefresh >= (working && !document.hidden ? 3000 : 15000)) { lastRefresh = Date.now(); void refresh(); }
    }, 1000);
    const focusRefresh = () => { if (!document.hidden) { lastRefresh = Date.now(); void refresh(); } };
    document.addEventListener('visibilitychange', focusRefresh);
    window.addEventListener('focus', focusRefresh);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', focusRefresh); window.removeEventListener('focus', focusRefresh); };
  }, [businessId, initialTask.id, refreshVersion]);
  const { language } = useLanguage();
  const taskName = task.display_name || operatorTaskPickerCopy[language][3];
  const [detailsTitle, criteria, target, candidates, searches, history, refreshErrorLabel, retry] = outreachSearchDetailsCopy[language];
  const searchLimits: [string, number | undefined][] = [
    [target, task.config?.target_count],
    [candidates, task.config?.max_candidates],
    [searches, task.config?.max_search_calls],
  ];
  const numberFormat = localizedNumberFormat(language);
  return <div className="space-y-2">
    {onContinue ? <OutreachChatSummary name={taskName} presentation={task.presentation} onContinue={onContinue} onChange={onChange} onDetails={() => setDetailsOpen(true)} /> : <OutreachGroupCard compact name={taskName} presentation={task.presentation} busy={actionBusy} onAction={async action => {
      if (actionInFlight.current) return;
      actionInFlight.current = true; setActionBusy(true);
      try {
        await api.post(`/partnership/continuations/${task.id}`, { business_id: businessId, revision: task.revision, action: action.kind === 'draft_resume' ? 'resume_letters' : action.action });
        const response = await api.get(`/partnership/continuations/${task.id}`, { params: { business_id: businessId } });
        setTask(response.data); setRefreshError(false);
      } catch { setRefreshError(true); }
      finally { actionInFlight.current = false; setActionBusy(false); }
    }} />}
    <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{detailsTitle}</DialogTitle>
          <DialogDescription>{taskName}</DialogDescription>
        </DialogHeader>
        <OutreachGroupCard name={taskName} presentation={task.presentation} />
        <details>
          <summary className="cursor-pointer py-2 text-sm">{criteria}</summary>
          <dl className="grid gap-1 text-sm text-muted-foreground">
            {searchLimits.map(([label, value]) => <div key={label} className="flex items-start justify-between gap-3">
              <dt>{label}</dt><dd className="tabular-nums">{value == null ? '—' : numberFormat.format(value)}</dd>
            </div>)}
          </dl>
        </details>
        <Button variant="outline" asChild><Link className="h-auto min-h-10 whitespace-normal text-center" to={businessResultHref(`/dashboard/partnerships?search_task_id=${task.id}`, businessId)}>{history}</Link></Button>
      </DialogContent>
    </Dialog>
    {refreshError && <p role="alert" className="text-sm text-destructive">{refreshErrorLabel}{task.presentation?.updated_at ? ` · ${new Date(task.presentation.updated_at).toLocaleTimeString(language)}` : ''} <Button size="sm" variant="ghost" onClick={() => setRefreshVersion(value => value + 1)}>{retry}</Button></p>}
  </div>;
}

type OperatorResultActionsProps = {
  result: OperatorChatResult | RefreshResult;
  businessId: string;
  canStartPreview: boolean;
  copiedKey: string | null;
  loading: {
    refreshCheckingQueueId: string | null;
    bulkGeneratingKey: string | null;
    applyingServiceJobId: string | null;
    manualPublishDraftId: string | null;
    recoveringQueueId: string | null;
    confirmingActionId: string | null;
    rejectingActionId: string | null;
  };
  onCopy: (key: string, text: string) => Promise<void>;
  onCheckRefresh: (queueId: string | undefined) => Promise<void>;
  onGenerateReplies: () => Promise<void>;
  onRecoverRefresh: (queueId: string | undefined, confirmRelease?: boolean) => Promise<void>;
  onApplyServices: (jobId: string | undefined) => Promise<void>;
  onMarkManualPublished: (draftId: string | undefined) => Promise<void>;
  onConfirmOperatorAction: (actionId: string | undefined) => Promise<void>;
  onRejectOperatorAction: (actionId: string | undefined) => Promise<void>;
  onSendCommand: (text: string) => Promise<void>;
  onEditPreview: () => void;
};

const OperatorResultActions = ({
  result,
  businessId,
  canStartPreview,
  copiedKey,
  loading,
  onCopy,
  onCheckRefresh,
  onGenerateReplies,
  onRecoverRefresh,
  onApplyServices,
  onMarkManualPublished,
  onConfirmOperatorAction,
  onRejectOperatorAction,
  onSendCommand,
  onEditPreview,
}: OperatorResultActionsProps) => {
  const capabilityPanelId = useId();
  const [capabilitiesOpen, setCapabilitiesOpen] = useState(false);
  const textToCopy = draftText(result);
  const hasNewUnansweredReviews =
    'new_unanswered_reviews_count' in result && Number(result.new_unanswered_reviews_count || 0) > 0;
  const draftId = 'draft' in result ? result.draft?.id : undefined;
  const optimizationJobId = 'optimization_job' in result ? result.optimization_job?.id : undefined;
  const serviceSuggestions = 'service_suggestions' in result ? result.service_suggestions || [] : [];
  const services = 'services' in result ? result.services || [] : [];
  const appliedItems = 'applied_items' in result ? result.applied_items || [] : [];
  const drafts = 'drafts' in result ? result.drafts || [] : [];
  const { language } = useLanguage();
  const billingActionLabel = 'ui_actions' in result
    ? result.ui_actions?.find((action) => action.action === 'open_billing')?.label
    : undefined;
  const billingLabel = outreachActionLabel(billingActionLabel?.trim() || 'Пополнить баланс', language);
  const billingUrl = 'billing_url' in result ? result.billing_url : undefined;
  const savedResultRef = 'result_ref' in result ? result.result_ref : undefined;
  const resultRef = 'capability' in result && result.capability === 'communications.control_email' && savedResultRef?.entity_id
    ? { ...savedResultRef, href: `/dashboard/partnerships?section=send&business_id=${encodeURIComponent(businessId)}&campaign_id=${encodeURIComponent(savedResultRef.entity_id)}` } : savedResultRef;
  const searchPreview = 'capability' in result && ['partnerships.prepare_message', 'partnerships.continue_outreach'].includes(result.capability || '')
    && 'search_started' in result && result.search_started === false;
  const searchTask = 'task' in result ? result.task : undefined;
  const approval = 'approval' in result ? result.approval : undefined;
  const outdatedOutreachApproval = approval?.capability === 'partnerships.continue_outreach'
    && !('credit_quote' in result && result.credit_quote?.total_max !== undefined);
  const capabilityCatalog = 'capability_catalog' in result ? result.capability_catalog || [] : [];
  const capabilityExamples = 'capabilities' in result ? (result.capabilities || []).filter(
    (item): item is string => typeof item === 'string' && Boolean(item.trim()),
  ) : [];
  const fallbackCapabilities = 'capabilities' in result ? (result.capabilities || []).flatMap(item =>
    item && typeof item === 'object' && typeof item.title === 'string'
      ? [{ name: item.key, title: item.title, status: item.status }]
      : [],
  ) : [];
  const [showCapabilities, hideCapabilities] = operatorCapabilityPanelCopy[language];
  const [, searchNotStarted, confirmSearchHint, startSearch] = operatorSearchApprovalCopy[language];
  const [creditsCharged, manualPublication, suggestedEdits, listedServices, updatedServices, appliedChanges, replyDrafts] = operatorResultSummaryCopy[language];
  const isOperatorHelp =
    ('intent' in result && result.intent === 'operator_help') || capabilityCatalog.length > 0 || capabilityExamples.length > 0 || fallbackCapabilities.length > 0;
  const hasUsefulResultRef = !searchPreview && (!('capability' in result) || result.capability !== 'communications.control_email' || Boolean(resultRef?.entity_id)) && Boolean(resultRef?.href && resultRef.href !== '/dashboard/operator');
  const aiRouter = result.ai_router;
  const queueId = result.queue_id;
  const status = result.status || '';
  const reliabilityStatus = 'reliability_state' in result ? result.reliability_state?.status || '' : '';
  const outstandingCredits = 'billing_state' in result ? Number(result.billing_state?.outstanding_credits || 0) : 0;
  const showRecoveryActions =
    Boolean(queueId) &&
    (outstandingCredits > 0 || ['failed', 'captcha_required', 'paused', 'warning'].includes(reliabilityStatus));
  const recoveryResult = 'recovery_result' in result ? result.recovery_result : undefined;

  return (
    <div className="mt-3 space-y-3">
      {'photos' in result && result.photos && result.photos.length > 0 && <OperatorPhotoGallery photos={result.photos} />}
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
        <span
          className={cn(
            'rounded-full px-2 py-1 ring-1',
            status === 'completed'
              ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
              : status === 'processing'
                ? 'bg-sky-50 text-sky-800 ring-sky-200'
                : 'bg-amber-50 text-amber-800 ring-amber-200',
          )}
        >
          {searchPreview ? 'Ожидает запуска' : searchTask?.id
            ? status === 'approval_required' ? 'Ожидает подтверждения запуска' : 'Поиск сохранён'
            : status === 'clarification_required' ? 'Нужно уточнение' : status === 'unsupported' ? 'Не выполнено' : status === 'blocked' ? 'Требуется действие' : status === 'approval_required' ? 'Ожидает подтверждения' : ('delivery_status' in result && result.delivery_status === 'queued') ? 'В очереди' : ({ completed: 'Выполнено', processing: 'Выполняется', received: 'Команда получена', failed: 'Ошибка', cancelled: 'Отменено', rejected: 'Отклонено', history: 'Из истории' }[status] || 'Результат')}
        </span>
        {'credit_charged' in result && result.credit_charged ? <span>{creditsCharged}: {result.charged_credits || 0}</span> : null}
        {'manual_publication_only' in result && result.manual_publication_only ? <span>{manualPublication}</span> : null}
        {'billing_state' in result && result.billing_state?.label ? <span>{result.billing_state.label}</span> : null}
        {aiRouter?.credit_charged ? (
          <span className="rounded-full bg-sky-50 px-2 py-1 text-sky-800 ring-1 ring-sky-200">
            AI-разбор команды: -{aiRouter.charged_credits || 1} кредит
          </span>
        ) : null}
      </div>

      {searchPreview && canStartPreview && !approval?.action_id ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-3 text-sky-950">
          <p className="font-medium">{searchNotStarted}</p>
          <p className="mt-1">{confirmSearchHint}</p>
          <Button type="button" size="sm" className="mt-2" onClick={() => void onSendCommand('Начни поиск по показанным условиям')}>
            {startSearch}
          </Button>
        </div>
      ) : null}

      {textToCopy ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="whitespace-pre-wrap text-slate-700">{textToCopy}</div>
          <Button type="button" size="sm" className="mt-2" onClick={() => void onCopy(`copy-${textToCopy.length}`, textToCopy)}>
            <Copy className="mr-2 h-4 w-4" />
            {copiedKey === `copy-${textToCopy.length}` ? 'Скопировано' : 'Скопировать'}
          </Button>
        </div>
      ) : null}

      {'result_summary' in result && result.result_summary ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-950">
          <div className="font-semibold">{result.result_summary.title}</div>
          <div>{result.result_summary.text}</div>
        </div>
      ) : null}

      {'reliability_state' in result && result.reliability_state?.title ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
          <div className="font-semibold text-slate-950">{result.reliability_state.title}</div>
          {result.reliability_state.explanation ? <div>{result.reliability_state.explanation}</div> : null}
          {result.reliability_state.next_step ? <div className="mt-1 font-medium">{result.reliability_state.next_step}</div> : null}
        </div>
      ) : null}

      {recoveryResult ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sky-950">
          <div className="font-semibold">Recovery refresh job</div>
          <div>
            Статус: {recoveryResult.status || 'blocked'}
            {typeof recoveryResult.outstanding_credits === 'number'
              ? `; резерв к возврату: ${recoveryResult.outstanding_credits}`
              : ''}
          </div>
          {recoveryResult.blocked_reasons?.length ? (
            <div className="mt-1 text-sky-800">Причины: {recoveryResult.blocked_reasons.join(', ')}</div>
          ) : null}
        </div>
      ) : null}

      {'new_reviews' in result && result.new_reviews?.length ? (
        <div className="space-y-2">
          {result.new_reviews.map((review) => (
            <div key={review.id || review.external_review_id || review.text} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-950">{review.author_name || 'Новый отзыв'}</span>
                {review.rating ? <span className="text-xs font-semibold text-slate-500">{review.rating}/5</span> : null}
                {!review.has_response ? (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                    без ответа
                  </span>
                ) : null}
              </div>
              {review.text ? <div className="mt-1 text-slate-700">{review.text}</div> : null}
            </div>
          ))}
        </div>
      ) : null}

      {serviceSuggestions.length > 0 && <section className="space-y-2 rounded-xl border border-border p-3">
        <h3 className="font-normal">{suggestedEdits}</h3>
        <ServiceProposals items={serviceSuggestions.map((item, index) => ({
          key: item.id || item.service_id || String(index),
          original: item.before_name || '',
          description: item.before_description || '',
          proposed: item.optimized_name || item.before_name || 'Без названия',
          proposed_description: item.seo_description || '',
          reason: item.reason,
          search_query: item.search_query,
          has_original: Boolean(item.before_name),
          keywords: [],
        }))} />
      </section>}

      {services.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="font-semibold text-slate-950">{listedServices}</div>
          {services.map((service, index) => (
            <div key={service.id || `${service.name}-${index}`} className="rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-slate-950/5">
              <div className="flex items-start gap-3">
                <span className="min-w-5 pt-0.5 text-right text-xs font-semibold tabular-nums text-slate-400">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  {service.category ? <div className="text-xs font-medium text-slate-500">{service.category}</div> : null}
                  <div className="text-pretty font-semibold text-slate-950">{service.name || 'Без названия'}</div>
                </div>
                <div className="shrink-0 font-semibold tabular-nums text-slate-700">
                  {service.price ? `${service.price} ₽` : 'Цена не указана'}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {appliedItems.length > 0 ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-950">
          <div className="font-semibold">{updatedServices}</div>
          <div>{appliedChanges}: {'applied_count' in result ? result.applied_count || appliedItems.length : appliedItems.length}</div>
        </div>
      ) : null}

      {drafts.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="font-semibold text-slate-950">{replyDrafts}</div>
          {drafts.map((draft) => (
            <div key={draft.id || draft.review_id} className="rounded-lg bg-white px-3 py-2">
              <div className="whitespace-pre-wrap text-slate-700">{draft.generated_text}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {draft.generated_text ? (
                  <Button type="button" size="sm" onClick={() => void onCopy(`draft-${draft.id}`, draft.generated_text || '')}>
                    <Copy className="mr-2 h-4 w-4" />
                    {copiedKey === `draft-${draft.id}` ? 'Скопировано' : 'Скопировать'}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void onMarkManualPublished(draft.id)}
                  disabled={!draft.id || loading.manualPublishDraftId === draft.id}
                >
                  {loading.manualPublishDraftId === draft.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                  Отметить вручную
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {approval?.action_id && approval.status === 'pending' && status === 'approval_required' && outdatedOutreachApproval ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            Условия этого подтверждения устарели. Стоимость поиска теперь указана в кредитах LocalOS.
            <Button type="button" size="sm" variant="outline" className="mt-2 block" onClick={() => void onSendCommand('Покажи актуальные условия и стоимость в кредитах для последнего поручения по поиску компаний и подготовь новое подтверждение запуска')}>
              Показать актуальные условия
            </Button>
          </div>
        ) : null}
        {approval?.action_id && approval.status === 'pending' && status === 'approval_required' && !outdatedOutreachApproval ? (
          <>
            <Button
              type="button"
              size="sm"
              onClick={() => void onConfirmOperatorAction(approval.action_id)}
              disabled={loading.confirmingActionId === approval.action_id || loading.rejectingActionId === approval.action_id}
            >
              {loading.confirmingActionId === approval.action_id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              {searchPreview ? startSearch : 'Подтвердить'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => { if (searchPreview) onEditPreview(); else void onRejectOperatorAction(approval.action_id); }}
              disabled={loading.confirmingActionId === approval.action_id || loading.rejectingActionId === approval.action_id}
            >
              {loading.rejectingActionId === approval.action_id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {searchPreview ? 'Изменить условия' : 'Отклонить'}
            </Button>
          </>
        ) : null}
        {isOperatorHelp ? (
          <Button
            type="button"
            size="sm"
            aria-expanded={capabilitiesOpen}
            aria-controls={capabilityPanelId}
            onClick={() => setCapabilitiesOpen((current) => !current)}
          >
            {capabilitiesOpen ? hideCapabilities : showCapabilities}
            <ChevronDown
              className={cn(
                'ml-2 h-4 w-4 transition-transform duration-200',
                capabilitiesOpen && 'rotate-180',
              )}
            />
          </Button>
        ) : hasUsefulResultRef && resultRef?.href ? (
          <Button type="button" size="sm" asChild>
            <Link to={businessResultHref(resultRef.href, businessId)} target="_blank" rel="noopener noreferrer">
              {resultRef.label || 'Открыть результат'}
              <ExternalLink className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : null}
        {queueId ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void onCheckRefresh(queueId)}
            disabled={loading.refreshCheckingQueueId === queueId}
          >
            {loading.refreshCheckingQueueId === queueId ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Проверить результат
          </Button>
        ) : null}

        {hasNewUnansweredReviews ? (
          <Button
            type="button"
            size="sm"
            onClick={() => void onGenerateReplies()}
            disabled={loading.bulkGeneratingKey === 'review_replies_generate'}
          >
            {loading.bulkGeneratingKey === 'review_replies_generate' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MessageSquareText className="mr-2 h-4 w-4" />}
            Подготовить ответы
          </Button>
        ) : null}

        {showRecoveryActions ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void onRecoverRefresh(queueId, false)}
            disabled={loading.recoveringQueueId === queueId}
          >
            {loading.recoveringQueueId === queueId ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Проверить recovery
          </Button>
        ) : null}

        {showRecoveryActions && outstandingCredits > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void onRecoverRefresh(queueId, true)}
            disabled={loading.recoveringQueueId === queueId}
          >
            {loading.recoveringQueueId === queueId ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
            Вернуть резерв
          </Button>
        ) : null}

        {optimizationJobId ? (
          <Button
            type="button"
            size="sm"
            onClick={() => void onApplyServices(optimizationJobId)}
            disabled={loading.applyingServiceJobId === optimizationJobId}
          >
            {loading.applyingServiceJobId === optimizationJobId ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
            Применить предложения
          </Button>
        ) : null}

        {draftId ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void onMarkManualPublished(draftId)}
            disabled={loading.manualPublishDraftId === draftId}
          >
            {loading.manualPublishDraftId === draftId ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
            Отметить вручную
          </Button>
        ) : null}

        {billingUrl ? (
          <Button type="button" size="sm" variant="outline" asChild>
            <Link to={businessResultHref(billingUrl, businessId)} target="_blank" rel="noopener noreferrer">
              {billingLabel}
              <ExternalLink className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : null}
      </div>

      {isOperatorHelp && capabilitiesOpen ? (
        <OperatorCapabilitiesPanel
          id={capabilityPanelId}
          capabilities={capabilityCatalog.length ? capabilityCatalog : fallbackCapabilities}
          fallbackItems={capabilityExamples}
        />
      ) : null}
    </div>
  );
};

type OperatorCapabilityItem = {
  name?: string;
  title?: string;
  status?: string;
  unavailable_reason?: string;
  examples?: string[];
};

const capabilityGroup = (status: string | undefined) => {
  if (status === 'disabled') return 'disabled';
  if (status === 'request_only' || status === 'manual') return 'section';
  if (status === 'gap') return 'manual';
  return 'chat';
};

const OperatorCapabilitiesPanel = ({
  id,
  capabilities,
  fallbackItems,
}: {
  id: string;
  capabilities: OperatorCapabilityItem[];
  fallbackItems: string[];
}) => {
  const { language } = useLanguage();
  const [, , chat, section, manual, disabled, draft, confirmation, capability, example, plan, pilot] = operatorCapabilityPanelCopy[language];
  const groups = [
    { key: 'chat', title: chat },
    { key: 'section', title: section },
    { key: 'manual', title: manual },
    { key: 'disabled', title: disabled },
  ];
  const statusLabels = new Map([
    ['disabled', disabled], ['draft_only', draft], ['approval_required', confirmation],
    ['request_only', section], ['manual', section], ['gap', manual],
  ]);
  const unavailableReasons = new Map([
    ['Недоступно на текущем тарифе', plan],
    ['Пилот не включён для этого бизнеса', pilot],
  ]);

  return (
    <div id={id} className="border-t border-slate-200 pt-3">
      {capabilities.length > 0 ? (
        <div className="space-y-4">
          {groups.map((group) => {
            const items = capabilities.filter((item) => capabilityGroup(item.status) === group.key);
            if (items.length === 0) return null;
            return (
              <section key={group.key} aria-labelledby={`${id}-${group.key}`}>
                <h3 id={`${id}-${group.key}`} className="mb-2 text-xs font-semibold uppercase text-slate-500">
                  {group.title}
                </h3>
                <div className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const local = operatorCapabilityExample(item.name, language);
                    const title = local?.[0] ?? item.title ?? capability;
                    const command = local?.[1] ?? item.examples?.[0];
                    return (
                      <div key={item.name || item.title} className="flex flex-col gap-1 py-2 first:pt-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-950">{title}</div>
                          {item.unavailable_reason && <p className="text-xs text-slate-500">{unavailableReasons.get(item.unavailable_reason) ?? item.unavailable_reason}</p>}
                          {command ? (
                            <div className="text-pretty text-xs text-slate-500">{example}: {command}</div>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-xs font-medium text-slate-500">
                          {statusLabels.get(item.status || '') ?? chat}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <ul className="space-y-2 text-sm text-slate-700">
          {fallbackItems.map((item) => (
            <li key={item} className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
