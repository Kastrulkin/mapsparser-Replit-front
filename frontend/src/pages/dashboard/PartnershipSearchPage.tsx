import { FunnelHint } from '@/components/dashboard/FunnelHint';
import { OutreachStatistics } from '@/components/prospecting/OutreachStatistics';
import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { PartnershipGroupLaunch } from '@/components/prospecting/PartnershipGroupLaunch';
import { PreparedPartnershipMessages } from '@/components/prospecting/PreparedPartnershipMessages';
import { OutreachMessageQueue } from '@/components/prospecting/OutreachMessageQueue';
import { OutreachContinuation } from '@/components/prospecting/OutreachContinuation';
import { buildCandidateSearchGroups, resolveSearchTask, taskLabel, type SearchTaskGroup } from '@/components/prospecting/partnershipSearchGroups';
import { JourneyActionCard } from '@/components/journey/JourneyActionCard';
import { OutreachLearningInsights } from '@/components/prospecting/OutreachLearningInsights';
import { PartnershipAnalyticsWorkspace } from '@/components/prospecting/PartnershipAnalyticsWorkspace';
import type { AuditData, MatchData } from '@/components/prospecting/PartnershipLeadDetailDrawer';
import {
	PartnershipDraftsSection,
	PartnershipQueueSection,
	PartnershipSentSection,
} from '@/components/prospecting/PartnershipOperationalSections';
import {
	PartnershipLeadCard,
	PartnershipPipelineBoard,
	PartnershipPipelineBulkBar,
	PartnershipPipelineList,
} from '@/components/prospecting/PartnershipPipelineSections';
import { PartnershipRawIntakeControls } from '@/components/prospecting/PartnershipRawIntakeControls';
import { PartnershipResults } from '@/components/prospecting/PartnershipResults';
import { PartnershipWorkspaceOverview } from '@/components/prospecting/PartnershipWorkspaceOverview';
import { ProspectingIntakePanel } from '@/components/prospecting/ProspectingWorkspaceChrome';
import {
	approvePartnershipBatch,
	approvePartnershipDraft,
  savePartnershipDraft,
	bulkDeletePartnershipLeads,
	bulkEnrichPartnershipContacts,
	bulkMatchPartnershipLeads,
	bulkUpdatePartnershipLeads,
	confirmPartnershipReaction,
	createPartnershipBatch,
	deletePartnershipDraft,
	deletePartnershipLead,
	deletePartnershipQueueItem,
	exportPartnershipData,
	getStringIds,
	importPartnershipFile,
	importPartnershipLinks,
	loadPartnershipBatches,
	loadPartnershipBlockers,
	loadPartnershipDrafts,
	loadPartnershipFunnel,
	loadPartnershipHealth,
	loadPartnershipLeads,
	loadPartnershipLearningMetrics,
	loadPartnershipOutcomes,
	loadPartnershipRalphLoop,
	loadPartnershipSourceQuality,
	markPartnershipLeadManualContact,
	normalizePartnershipLeads,
	patchPartnershipLead,
	preparePartnershipSalesRoom,
	recordPartnershipReaction,
	runPartnershipGeoSearch,
	runPartnershipLeadAction,
	updatePartnershipQueueDelivery,
} from '@/components/prospecting/partnershipApi';
import {
	buildOperatorSnapshotMarkdown,
	buildOperatorSnapshotPayload,
	buildPartnershipCsvTemplate,
	downloadTextFile,
} from '@/components/prospecting/partnershipExport';
import { collectLeadIdsForSource, preparePartnershipBatch, runPartnershipPilotFlow, sourceMatchesDescriptor } from '@/components/prospecting/partnershipFlowHelpers';
import type { PartnershipBatch, PartnershipBlockers, PartnershipDraft, PartnershipFunnel, PartnershipHealth, PartnershipLead, PartnershipLearningMetric, PartnershipOutcomes, PartnershipRalphLoop, PartnershipReaction, PartnershipSourceQuality } from '@/components/prospecting/partnershipTypes';
import { getRequestErrorMessage, runLoadingAction } from '@/components/prospecting/prospectingAsync';
import { usePartnershipWorkspaceDerivedData } from '@/components/prospecting/usePartnershipWorkspaceDerivedData';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { getPartnershipWorkspaceCopy } from '@/i18n/partnershipWorkspaceCopy';
import { newAuth } from '@/lib/auth_new';
import { errorMessage } from '@/lib/errorMessage';
import { loadJourneyActions, type JourneyAction } from '@/lib/leadJourney';
import { getCapabilityAccessForBusiness } from '@/lib/subscriptionAccess';
import type { DashboardOutletContext } from '@/types/business';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';

const RalphLoopAnalyticsPanel = lazy(() =>
  import('@/components/prospecting/PartnershipAnalyticsPanels').then((module) => ({
    default: module.RalphLoopAnalyticsPanel,
  })),
);

const PartnershipLeadDetailDrawer = lazy(() => import('@/components/prospecting/PartnershipLeadDetailDrawer'));





type DraftApprovalReview = {
  id: string;
  businessId: string;
  digest: string;
  leadName: string;
  recipient: string;
  channel: string;
  sender: string;
  schedule: string;
  text: string;
};

type InsightKey = 'health' | 'funnel' | 'blockers' | 'outcomes' | 'sourceQuality' | 'ralphLoop' | 'learningMetrics';



























const STAGE_OPTIONS = [
  { value: 'all', label: 'Все этапы' },
  { value: 'unprocessed', label: 'Кандидат' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'contacted', label: 'Письмо 1 отправлено' },
  { value: 'second_message_sent', label: 'КП отправлено' },
  { value: 'replied', label: 'Есть ответ' },
  { value: 'converted', label: 'Партнёр' },
  { value: 'postponed', label: 'Отложен' },
  { value: 'not_relevant', label: 'Неактуален' },
];
const BULK_STAGE_OPTIONS = [
  { value: 'in_progress', label: 'В работе' },
  { value: 'contacted', label: 'Письмо 1 отправлено' },
  { value: 'second_message_sent', label: 'КП отправлено' },
  { value: 'replied', label: 'Есть ответ' },
  { value: 'converted', label: 'Партнёр' },
  { value: 'postponed', label: 'Отложен' },
  { value: 'not_relevant', label: 'Неактуален' },
];
const CHANNEL_OPTIONS = [
  { value: 'telegram', label: 'Telegram' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
  { value: 'manual', label: 'Вручную' },
];
const OUTCOME_OPTIONS = ['positive', 'question', 'no_response', 'hard_no'] as const;
const LEAD_VIEW_OPTIONS = [
  { value: 'all', label: 'Все лиды' },
  { value: 'deferred', label: 'Только отложенные' },
  { value: 'overdue_return', label: 'Просрочено к возврату' },
  { value: 'no_parse', label: 'Без парсинга' },
  { value: 'ready_for_letter', label: 'Готовы к письму' },
  { value: 'errors', label: 'Ошибки' },
  { value: 'last_geo_search', label: 'Последний поиск на картах' },
  { value: 'requires_action', label: 'Требуют действия' },
  { value: 'ready_next_step', label: 'Готовы к следующему шагу' },
  { value: 'parsed', label: 'Парсинг завершён' },
  { value: 'with_contacts', label: 'С контактами' },
  { value: 'best_source', label: 'Лучший источник недели' },
] as const;
const PARTNERSHIP_WORKSPACE_OPTIONS = [
  { value: 'overview', label: 'Обзор' },
  { value: 'raw', label: 'Компании' },
  { value: 'pipeline', label: 'Отбор' },
  { value: 'drafts', label: 'Письма' },
  { value: 'queue', label: 'Отправка' },
  { value: 'sent', label: 'Ответы' },
  { value: 'analytics', label: 'Отчёт' },
] as const;
type PartnershipWorkspaceView = (typeof PARTNERSHIP_WORKSPACE_OPTIONS)[number]['value'];
type PartnershipBoardColumnId = 'in_progress' | 'contacted' | 'second_message_sent' | 'replied' | 'converted' | 'postponed' | 'not_relevant';
type LeadView = (typeof LEAD_VIEW_OPTIONS)[number]['value'];
type WorkflowBadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive';
type WorkflowTone = 'default' | 'success' | 'warning' | 'info' | 'danger';

const toPartnershipWorkspaceView = (value: string): PartnershipWorkspaceView => {
  if (value === 'companies' || value === 'pipeline' || value === 'candidates') return 'raw';
  if (value === 'letters' || value === 'drafts') return 'drafts';
  if (value === 'send') return 'queue';
  const matched = PARTNERSHIP_WORKSPACE_OPTIONS.find((option) => option.value === value);
  return matched ? matched.value : 'overview';
};

const toLeadView = (value: string): LeadView => {
  const matched = LEAD_VIEW_OPTIONS.find((option) => option.value === value);
  return matched ? matched.value : 'all';
};

const PIPELINE_UNPROCESSED = 'unprocessed';
const PIPELINE_IN_PROGRESS = 'in_progress';
const PIPELINE_POSTPONED = 'postponed';
const PIPELINE_NOT_RELEVANT = 'not_relevant';
const PIPELINE_CONTACTED = 'contacted';
const PIPELINE_WAITING_REPLY = 'waiting_reply';
const PIPELINE_SECOND_MESSAGE_SENT = 'second_message_sent';
const PIPELINE_REPLIED = 'replied';
const PIPELINE_CONVERTED = 'converted';
const PIPELINE_CLOSED_LOST = 'closed_lost';

const partnershipBoardColumnIds: PartnershipBoardColumnId[] = ['in_progress', 'contacted', 'second_message_sent', 'replied', 'converted', 'postponed', 'not_relevant'];

const partnershipBoardColumnMeta: Record<PartnershipBoardColumnId, { label: string; description: string; pipelineStatusToSet: string }> = {
  in_progress: {
    label: 'В работе',
    description: 'Подходящие партнёры, с которыми сейчас работаем.',
    pipelineStatusToSet: PIPELINE_IN_PROGRESS,
  },
  contacted: {
    label: 'Письмо 1 отправлено',
    description: 'Первое короткое письмо уже отправлено, ждём реакцию или запрос КП.',
    pipelineStatusToSet: PIPELINE_CONTACTED,
  },
  second_message_sent: {
    label: 'КП отправлено',
    description: 'Партнёру отправлено конкретное предложение, пакет или следующий коммерческий шаг.',
    pipelineStatusToSet: PIPELINE_SECOND_MESSAGE_SENT,
  },
  replied: {
    label: 'Есть ответ',
    description: 'Партнёр ответил, идёт переписка или уточнение деталей.',
    pipelineStatusToSet: PIPELINE_REPLIED,
  },
  converted: {
    label: 'Партнёр',
    description: 'Партнёрство перешло в следующий коммерческий этап.',
    pipelineStatusToSet: PIPELINE_CONVERTED,
  },
  postponed: {
    label: 'Отложенные',
    description: 'К этим партнёрам нужно вернуться позже.',
    pipelineStatusToSet: PIPELINE_POSTPONED,
  },
  not_relevant: {
    label: 'Неактуален',
    description: 'Отсеяны как неподходящие или сняты с процесса.',
    pipelineStatusToSet: PIPELINE_NOT_RELEVANT,
  },
};

const getLeadPipelineStatus = (lead: Partial<PartnershipLead> | null | undefined) => {
  const explicit = String(lead?.pipeline_status || '').trim().toLowerCase();
  if (explicit === 'qualified') return PIPELINE_IN_PROGRESS;
  if (explicit === 'disqualified') return PIPELINE_NOT_RELEVANT;
  if (explicit === 'deferred') return PIPELINE_POSTPONED;
  if (explicit === 'sent' || explicit === 'delivered') return PIPELINE_CONTACTED;
  if (explicit === 'responded') return PIPELINE_REPLIED;
  if (explicit === 'closed') return PIPELINE_CLOSED_LOST;
  if (explicit) return explicit;
  const legacy = String(lead?.partnership_stage || lead?.status || '').trim().toLowerCase();
  if (!legacy || legacy === 'imported' || legacy === 'new') return PIPELINE_UNPROCESSED;
  if (legacy === 'deferred') return PIPELINE_POSTPONED;
  if (['rejected', 'shortlist_rejected'].includes(legacy)) return PIPELINE_NOT_RELEVANT;
  if (['approved_for_send', 'sent', 'delivered'].includes(legacy)) return PIPELINE_CONTACTED;
  if (legacy === 'second_message_sent') return PIPELINE_SECOND_MESSAGE_SENT;
  if (legacy === 'responded') return PIPELINE_REPLIED;
  if (legacy === 'qualified') return PIPELINE_IN_PROGRESS;
  if (legacy === 'converted') return PIPELINE_CONVERTED;
  if (legacy === 'closed') return PIPELINE_CLOSED_LOST;
  return PIPELINE_IN_PROGRESS;
};

const pipelineStatusLabel = (status?: string | null) => {
  switch (String(status || '').trim().toLowerCase()) {
    case PIPELINE_UNPROCESSED:
      return 'Кандидат';
    case PIPELINE_IN_PROGRESS:
      return 'В работе';
    case PIPELINE_POSTPONED:
      return 'Отложен';
    case PIPELINE_NOT_RELEVANT:
      return 'Неактуален';
    case PIPELINE_CONTACTED:
    case PIPELINE_WAITING_REPLY:
      return 'Письмо 1 отправлено';
    case PIPELINE_SECOND_MESSAGE_SENT:
      return 'КП отправлено';
    case PIPELINE_REPLIED:
      return 'Есть ответ';
    case PIPELINE_CONVERTED:
      return 'Партнёр';
    case PIPELINE_CLOSED_LOST:
      return 'Закрыт';
    default:
      return '—';
  }
};

const leadToPartnershipBoardColumn = (lead: PartnershipLead): PartnershipBoardColumnId => {
  const status = getLeadPipelineStatus(lead);
  if (status === PIPELINE_POSTPONED) {
    return 'postponed';
  }
  if (status === PIPELINE_NOT_RELEVANT || status === PIPELINE_CLOSED_LOST) {
    return 'not_relevant';
  }
  if (status === PIPELINE_CONTACTED || status === PIPELINE_WAITING_REPLY) {
    return 'contacted';
  }
  if (status === PIPELINE_SECOND_MESSAGE_SENT) {
    return 'second_message_sent';
  }
  if (status === PIPELINE_REPLIED) {
    return 'replied';
  }
  if (status === PIPELINE_CONVERTED) {
    return 'converted';
  }
  return 'in_progress';
};

const nextPartnershipBoardColumn = (columnId: PartnershipBoardColumnId): PartnershipBoardColumnId | null => {
  const idx = partnershipBoardColumnIds.indexOf(columnId);
  if (idx === -1 || idx >= partnershipBoardColumnIds.length - 1) {
    return null;
  }
  return partnershipBoardColumnIds[idx + 1];
};

const pipelineStatusToPartnershipStage = (pipelineStatus: string, currentStage?: string) => {
  const stageValue = String(currentStage || '').trim().toLowerCase();
  if (pipelineStatus === PIPELINE_POSTPONED) {
    return 'deferred';
  }
  if (pipelineStatus === PIPELINE_NOT_RELEVANT) {
    return 'shortlist_rejected';
  }
  if (pipelineStatus === PIPELINE_CONTACTED) {
    return 'approved_for_send';
  }
  if (pipelineStatus === PIPELINE_UNPROCESSED) {
    return 'imported';
  }
  return stageValue && stageValue !== 'imported' && stageValue !== 'deferred' ? stageValue : 'selected_for_outreach';
};

const partnershipStageForPipelineStatus = (pipelineStatus: string, lead?: PartnershipLead) =>
  pipelineStatusToPartnershipStage(pipelineStatus, lead?.partnership_stage);

const partnershipStagePresentation = (lead: PartnershipLead): {
  label: string;
  variant: WorkflowBadgeVariant;
  tone: WorkflowTone;
  helper: string;
} => {
  const pipelineStatus = getLeadPipelineStatus(lead);
  if (pipelineStatus === PIPELINE_UNPROCESSED) {
    return {
      label: 'Кандидат',
      variant: 'outline',
      tone: 'default',
      helper: 'Компания ждёт отбора: взять в работу, отложить или отметить неактуальной.',
    };
  }
  if (pipelineStatus === PIPELINE_POSTPONED) {
    return {
      label: 'Отложен',
      variant: 'outline',
      tone: 'warning',
      helper: 'Лид сохранён на потом и сейчас не в активной работе.',
    };
  }
  if (pipelineStatus === PIPELINE_NOT_RELEVANT || pipelineStatus === PIPELINE_CLOSED_LOST) {
    return {
      label: pipelineStatusLabel(pipelineStatus),
      variant: 'destructive',
      tone: 'danger',
      helper: 'Лид уже был снят с потока и не требует действий.',
    };
  }
  if ([PIPELINE_CONTACTED, PIPELINE_WAITING_REPLY, PIPELINE_SECOND_MESSAGE_SENT, PIPELINE_REPLIED, PIPELINE_CONVERTED].includes(pipelineStatus)) {
    return {
      label: pipelineStatusLabel(pipelineStatus),
      variant: 'secondary',
      tone: 'success',
      helper: 'Лид прошёл первичный контакт или уже дал результат.',
    };
  }
  return {
    label: pipelineStatusLabel(pipelineStatus),
    variant: 'secondary',
    tone: 'info',
    helper: 'Лид находится внутри операторского процесса.',
  };
};

const partnershipAuditPresentation = (lead: PartnershipLead): {
  label: string;
  variant: WorkflowBadgeVariant;
  tone: WorkflowTone;
  primary: string;
  secondary: string;
} => {
  const stageValue = String(lead.partnership_stage || '').toLowerCase();
  if (['audited', 'matched', 'proposal_draft_ready', 'selected_for_outreach', 'channel_selected', 'approved_for_send', 'sent'].includes(stageValue)) {
    return {
      label: 'Готов',
      variant: 'secondary',
      tone: 'success',
      primary: 'Аудит уже собран и доступен для следующего шага.',
      secondary: lead.parse_updated_at
        ? `Последнее обновление данных: ${new Date(lead.parse_updated_at).toLocaleString('ru-RU')}`
        : 'Можно продолжать матчинг, оффер и выбор канала.',
    };
  }
  if (String(lead.parse_status || '').toLowerCase() === 'completed') {
    return {
      label: 'Данные готовы',
      variant: 'outline',
      tone: 'info',
      primary: 'Парсинг завершён, аудит можно запускать без ожидания.',
      secondary: 'Следующий шаг — собрать аудит и перейти к матчингу.',
    };
  }
  if (String(lead.parse_status || '').toLowerCase() === 'error') {
    return {
      label: 'Есть ошибка',
      variant: 'destructive',
      tone: 'danger',
      primary: 'Сначала нужно разобраться с ошибкой парсинга.',
      secondary: lead.parse_error || 'Аудит лучше запускать после успешного сбора данных.',
    };
  }
  return {
    label: 'Не создан',
    variant: 'outline',
    tone: 'default',
    primary: 'Аудит ещё не запускался.',
    secondary: 'Сначала обогащение и парсинг, затем аудит и подбор оффера.',
  };
};

const sourceLabel = (kind?: string, provider?: string) => {
  const rawKind = String(kind || '').trim();
  const rawProvider = String(provider || '').trim();
  const normalizedKind = rawKind.toLowerCase();
  const normalizedProvider = rawProvider.toLowerCase();
  const kindLabel = normalizedKind.includes('yandex')
    ? 'Яндекс Карты'
    : normalizedKind.includes('2gis')
      ? '2ГИС'
      : normalizedKind.includes('google_doc')
        ? 'Документ'
        : normalizedKind.includes('manual')
          ? 'Ручной ввод'
          : rawKind || 'Источник не указан';
  const providerLabel = normalizedProvider.includes('google_doc')
    ? 'импорт из документа'
    : normalizedProvider.includes('manual')
      ? 'ручное добавление'
      : normalizedProvider.includes('yandex')
        ? 'поиск на картах'
        : rawProvider || 'провайдер не указан';
  return `${kindLabel} · ${providerLabel}`;
};

const DRAFT_VIEW_OPTIONS = [
  { value: 'all', label: 'Все письма' },
  { value: 'needs_approval', label: 'Ждут утверждения' },
  { value: 'approved', label: 'Утверждённые' },
] as const;
const QUEUE_VIEW_OPTIONS = [
  { value: 'all', label: 'Вся очередь' },
  { value: 'needs_approval', label: 'Ждёт проверки' },
  { value: 'waiting_delivery', label: 'Ждут ручной отправки' },
  { value: 'waiting_outcome', label: 'Ждут результата' },
  { value: 'failed', label: 'С ошибкой отправки' },
] as const;
const REACTION_VIEW_OPTIONS = [
  { value: 'all', label: 'Все реакции' },
  { value: 'needs_confirmation', label: 'Требуют подтверждения' },
  { value: 'positive', label: 'Интерес' },
  { value: 'question', label: 'Вопрос' },
  { value: 'no_response', label: 'Нет ответа' },
  { value: 'hard_no', label: 'Отказ' },
] as const;
const PILOT_COHORT_OPTIONS = [
  { value: 'all', label: 'Все группы' },
  { value: 'pilot', label: 'Пилотная группа' },
  { value: 'backlog', label: 'Позже' },
  { value: 'watchlist', label: 'Наблюдение' },
] as const;

type DraftView = (typeof DRAFT_VIEW_OPTIONS)[number]['value'];
type QueueView = (typeof QUEUE_VIEW_OPTIONS)[number]['value'];
type ReactionView = (typeof REACTION_VIEW_OPTIONS)[number]['value'];
type PilotCohort = (typeof PILOT_COHORT_OPTIONS)[number]['value'];

const toDraftView = (value: string): DraftView => {
  const matched = DRAFT_VIEW_OPTIONS.find((option) => option.value === value);
  return matched ? matched.value : 'all';
};

const toQueueView = (value: string): QueueView => {
  const matched = QUEUE_VIEW_OPTIONS.find((option) => option.value === value);
  return matched ? matched.value : 'all';
};

const toReactionView = (value: string): ReactionView => {
  const matched = REACTION_VIEW_OPTIONS.find((option) => option.value === value);
  return matched ? matched.value : 'all';
};

const toPilotCohort = (value: string): PilotCohort => {
  const matched = PILOT_COHORT_OPTIONS.find((option) => option.value === value);
  return matched ? matched.value : 'all';
};

export const PartnershipSearchPage: React.FC = () => {
  const { currentBusinessId, currentBusiness, businesses, user, controlScope, onControlScopeChange, onBusinessChange } = useOutletContext<DashboardOutletContext>();
  const currentBusinessRef = useRef(currentBusinessId);
  const catalogQueryRef = useRef<HTMLInputElement>(null);
  const leadsRequestVersion = useRef(0);
  currentBusinessRef.current = currentBusinessId;
  const partnershipAccess = getCapabilityAccessForBusiness(currentBusiness, 'partnerships');
  const { language } = useLanguage();
  const partnershipCopy = getPartnershipWorkspaceCopy(language);
  const [searchParams, setSearchParams] = useSearchParams();
  const showDemoPartner = searchParams.get('demo') === 'romashka';
  const requestedLeadId = searchParams.get('lead');
  const openedRequestedLead = useRef<string | null>(null);
  const requestedFocus = searchParams.get('focus');
  const requestedSection = searchParams.get('section');
  const requestedSearchTaskId = searchParams.get('search_task_id');
  const [loading, setLoading] = useState(false);
  const [journeyActions, setJourneyActions] = useState<JourneyAction[]>([]);
  const [activeLeadAction, setActiveLeadAction] = useState<{
    leadId: string;
    action: 'parse' | 'enrich' | 'audit' | 'match';
  } | null>(null);
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [dropColumnId, setDropColumnId] = useState<PartnershipBoardColumnId | null>(null);
  const [linksText, setLinksText] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [importFileContent, setImportFileContent] = useState('');
  const [importFileFormat, setImportFileFormat] = useState<'csv' | 'json' | 'jsonl' | ''>('');
  const [importFileErrors, setImportFileErrors] = useState<Array<{ row?: number; error?: string }>>([]);
  const [geoCity, setGeoCity] = useState('');
  const [geoCategory, setGeoCategory] = useState('');
  const [geoQuery, setGeoQuery] = useState('');
  const [geoProvider, setGeoProvider] = useState<'google' | 'yandex' | 'both'>('yandex');
  const [geoRadiusKm, setGeoRadiusKm] = useState('5');
  const [geoLimit, setGeoLimit] = useState('25');
  const [stage, setStage] = useState('all');
  const [pilotCohort, setPilotCohort] = useState<PilotCohort>('all');
  const [query, setQuery] = useState(showDemoPartner ? 'Ромашка' : '');
  const [workspaceView, setWorkspaceView] = useState<PartnershipWorkspaceView>(showDemoPartner ? 'pipeline' : 'raw');
  const [items, setItems] = useState<PartnershipLead[]>([]);
  const [leadTotalCount, setLeadTotalCount] = useState(0);
  const [searchTasks, setSearchTasks] = useState<SearchTaskGroup[]>([]);
  const [outreachAccess, setOutreachAccess] = useState<{ businessId: string; canManage: boolean }>();
  const canManageOutreach = outreachAccess?.businessId === currentBusinessId && outreachAccess?.canManage === true;
  const onOutreachAccessChange = useCallback((canManage: boolean) => {
    setOutreachAccess({ businessId: currentBusinessId || '', canManage });
  }, [currentBusinessId]);
  const [replyStats, setReplyStats] = useState<{ businessId: string; group: string; count?: number }>();

  const [canonicalLetterCount, setCanonicalLetterCount] = useState<number | undefined>();
  const [canonicalSendCount, setCanonicalSendCount] = useState<number | undefined>(undefined);
  const [sendRefreshVersion, setSendRefreshVersion] = useState(0);
  const handleGroupLaunched = useCallback(() => setSendRefreshVersion(value => value + 1), []);
  const [selectedSearchGroup, setSelectedSearchGroup] = useState(requestedSearchTaskId ? `task:${requestedSearchTaskId}` : 'all');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [leadView, setLeadView] = useState<LeadView>('all');
  const [leadBucket, setLeadBucket] = useState<'active' | 'deferred'>('active');
  const [lastGeoSearchLeadIds, setLastGeoSearchLeadIds] = useState<string[]>([]);
  useEffect(() => { setSearchTasks([]); setSelectedSearchGroup(requestedSearchTaskId ? `task:${requestedSearchTaskId}` : 'all'); }, [currentBusinessId, requestedSearchTaskId]);
  useEffect(() => { if (requestedSection) setWorkspaceView(toPartnershipWorkspaceView(requestedSection)); else if (requestedSearchTaskId) setWorkspaceView('raw'); }, [requestedSearchTaskId, requestedSection]);
  const requestedCompanyFilter = searchParams.get('company_filter') || 'all';
  const [companyFilter, setCompanyFilter] = useState(requestedCompanyFilter);
  useEffect(() => { setCompanyFilter(requestedCompanyFilter); }, [requestedCompanyFilter]);
  const changeWorkspace = (value: string) => {
    setWorkspaceView(toPartnershipWorkspaceView(value));
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('section', value === 'raw' || value === 'pipeline' ? 'companies' : value);
      if (currentBusinessId) next.set('business_id', currentBusinessId);
      return next;
    }, { replace: true });
  };
  const handleSearchTasksChange = useCallback((tasks: SearchTaskGroup[]) => {
    setSearchTasks((current) => [...tasks, ...current.filter((task) => task.id === requestedSearchTaskId && !tasks.some((item) => item.id === task.id))]);
  }, [requestedSearchTaskId]);
  useEffect(() => {
    if (controlScope?.kind === 'network' || !requestedSearchTaskId || !currentBusinessId) return;
    let active = true;
    void resolveSearchTask(requestedSearchTaskId, currentBusinessId, businesses.map((business) => business.id),
      (businessId) => newAuth.makeRequest(`/partnership/continuations/${encodeURIComponent(requestedSearchTaskId)}?business_id=${encodeURIComponent(businessId)}`, { method: 'GET' }))
      .then((task) => {
        if (!active) return;
        if (!task) { setError('Этот поиск недоступен для ваших бизнесов или не найден.'); return; }
        if (task.business_id !== currentBusinessId) {
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('business_id', task.business_id);
            return next;
          }, { replace: true });
          onBusinessChange(task.business_id);
          return;
        }
        setError('');
        setSearchTasks((current) => [task, ...current.filter((item) => item.id !== task.id)]);
      });
    return () => { active = false; };
  }, [requestedSearchTaskId, currentBusinessId, businesses, onBusinessChange, setSearchParams, controlScope?.kind]);
  const [preferredSourceFilter, setPreferredSourceFilter] = useState<{ source_kind?: string; source_provider?: string } | null>(null);
  const [bulkStage, setBulkStage] = useState('');
  const [bulkChannel, setBulkChannel] = useState('');
  const [bulkPilotCohort, setBulkPilotCohort] = useState('');
  const [auditData, setAuditData] = useState<AuditData | null>(null);
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [draftText, setDraftText] = useState('');
  const [drafts, setDrafts] = useState<PartnershipDraft[]>([]);
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);
  const [draftApprovalReview, setDraftApprovalReview] = useState<DraftApprovalReview[] | null>(null);
  useEffect(() => { setDraftApprovalReview(null); setSelectedDraftIds([]); }, [currentBusinessId]);
  const [draftView, setDraftView] = useState<(typeof DRAFT_VIEW_OPTIONS)[number]['value']>('all');
  const [batches, setBatches] = useState<PartnershipBatch[]>([]);
  const [selectedQueueIds, setSelectedQueueIds] = useState<string[]>([]);
  const [bulkQueueStatus, setBulkQueueStatus] = useState('');
  const [queueView, setQueueView] = useState<(typeof QUEUE_VIEW_OPTIONS)[number]['value']>('all');
  const [queueReadyDrafts, setQueueReadyDrafts] = useState<PartnershipDraft[]>([]);
  const [reactions, setReactions] = useState<PartnershipReaction[]>([]);
  const [reactionView, setReactionView] = useState<(typeof REACTION_VIEW_OPTIONS)[number]['value']>('all');
  const [sendQueueBusy, setSendQueueBusy] = useState<Record<string, string>>({});
  const [reactionBusy, setReactionBusy] = useState<Record<string, string>>({});
  const [learningMetrics, setLearningMetrics] = useState<PartnershipLearningMetric[]>([]);
  const [health, setHealth] = useState<PartnershipHealth | null>(null);
  const [funnel, setFunnel] = useState<PartnershipFunnel | null>(null);
  const [blockers, setBlockers] = useState<PartnershipBlockers | null>(null);
  const [outcomes, setOutcomes] = useState<PartnershipOutcomes | null>(null);
  const [sourceQuality, setSourceQuality] = useState<PartnershipSourceQuality | null>(null);
  const [ralphLoop, setRalphLoop] = useState<PartnershipRalphLoop | null>(null);
  const [insightErrors, setInsightErrors] = useState<Partial<Record<InsightKey, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deferredReasonInput, setDeferredReasonInput] = useState('');
  const [deferredUntilInput, setDeferredUntilInput] = useState('');
  const [leadEdit, setLeadEdit] = useState<{
    name: string;
    city: string;
    category: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    telegram_url: string;
    whatsapp_url: string;
  }>({
    name: '',
    city: '',
    category: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    telegram_url: '',
    whatsapp_url: '',
  });

  const activePartnershipLeadIds = useMemo(() => new Set(
    items
      .filter((item) => {
        const pipelineStatus = getLeadPipelineStatus(item);
        const status = String(item.status || '').toLowerCase();
        const partnershipStage = String(item.partnership_stage || '').toLowerCase();
        return (
          !['not_relevant', 'disqualified', 'closed_lost'].includes(pipelineStatus) &&
          !['not_relevant', 'disqualified', 'rejected', 'shortlist_rejected'].includes(status) &&
          !['rejected', 'shortlist_rejected'].includes(partnershipStage)
        );
      })
      .map((item) => String(item.id || ''))
  ), [items]);

  const {
    selectedLead,
    selectedLeadLogo,
    selectedLeadPhotos,
    visibleLeads,
    bestSourceThisWeek,
    lastGeoSearchSourceSummary,
    lastGeoSearchMatchesBestSource,
    lastGeoSearchStats,
    allQueueItems,
    lastGeoSearchFlowSummary,
    selectedLeadFlowStatus,
    visibleDrafts: unscopedDrafts,
    visibleBatches: unscopedBatches,
    visibleReactions: unscopedReactions,
    pilotSummary,
    deferredLeadsCount,
    overdueDeferredLeadsCount,
    activeLeadsCount,
    rawLeads,
    rawLeadCount,
    pipelineLeads,
    pipelineLeadCount,
    lastGeoSearchLeadCount,
    pipelineSummary,
  } = usePartnershipWorkspaceDerivedData({
    items,
    selectedLeadId,
    auditData,
    leadView,
    leadBucket,
    preferredSourceFilter,
    lastGeoSearchLeadIds,
    ralphLoop,
    batches,
    drafts,
    reactions,
    draftView,
    queueView,
    reactionView,
    outcomes,
  });

  const candidateSearchGroups = useMemo(() => buildCandidateSearchGroups(items, searchTasks), [items, searchTasks]);
  const visibleRawLeads = useMemo(() => {
    const scoped = selectedSearchGroup === 'all' || selectedSearchGroup.startsWith('task:') ? items
      : items.filter((lead) => candidateSearchGroups.leadGroup.get(lead.id) === selectedSearchGroup);
    const selected = searchTasks.find((task) => selectedSearchGroup === `task:${task.id}`);
    if (!selected) return scoped;
    const rank = (lead: PartnershipLead) => {
      const position = selected.state?.lead_ids?.indexOf(lead.id) ?? -1;
      const workstreamId = position >= 0 ? selected.state?.workstream_ids?.[position] : undefined;
      const status = workstreamId ? selected.state?.qualifications?.[workstreamId]?.status : undefined;
      return !status || status === 'checking' ? 0 : status === 'qualified' ? 1 : 2;
    };
    return [...scoped].sort((a, b) => rank(a) - rank(b));
  }, [items, selectedSearchGroup, candidateSearchGroups, searchTasks]);
  const searchTaskOptions = useMemo(() => searchTasks.map((task) => ({
    id: `task:${task.id}`, label: taskLabel(task), count: task.report?.imported || 0,
  })), [searchTasks]);
  useEffect(() => { setCanonicalLetterCount(undefined); setCanonicalSendCount(undefined); }, [currentBusinessId, selectedSearchGroup]);
  const reportReplyCount = useCallback((count: number | undefined) => {
    setReplyStats({ businessId: currentBusinessId || '', group: selectedSearchGroup, count });
  }, [currentBusinessId, selectedSearchGroup]);
  const currentReplyCount = replyStats && replyStats.businessId === currentBusinessId && replyStats.group === selectedSearchGroup
    ? replyStats.count : undefined;
  const selectedTask = searchTasks.find((task) => selectedSearchGroup === `task:${task.id}`);
  const taskLeadIds = selectedTask?.state?.lead_ids;
  const selectedTaskLeadIds = useMemo(() => selectedSearchGroup.startsWith('task:') ? new Set(taskLeadIds || []) : null, [selectedSearchGroup, taskLeadIds]);
  const legacyDrafts = unscopedDrafts.filter((draft) => !draft.learning_note_json?.campaign_id);
  const visibleDrafts = selectedTaskLeadIds ? legacyDrafts.filter((draft) => selectedTaskLeadIds.has(draft.lead_id)) : legacyDrafts;
  const visibleBatches = selectedTaskLeadIds ? unscopedBatches.map((batch) => ({
    ...batch, items: (batch.items || []).filter((item) => item.lead_id && selectedTaskLeadIds.has(item.lead_id)),
  })).filter((batch) => batch.items.length > 0) : unscopedBatches;
  const visibleReactions = selectedTaskLeadIds ? unscopedReactions.filter((reaction) => selectedTaskLeadIds.has(reaction.lead_id)) : unscopedReactions;
  const changeSearchGroup = (value: string) => {
    setSelectedSearchGroup(value);
    const next = new URLSearchParams(searchParams);
    if (value.startsWith('task:')) next.set('search_task_id', value.slice(5));
    else next.delete('search_task_id');
    setSearchParams(next, { replace: true });
  };
  const loadMoreSearchLeads = async () => {
    if (!currentBusinessId || loading || items.length >= leadTotalCount) return;
    const version = leadsRequestVersion.current;
    setLoading(true);
    try {
      const data = await loadPartnershipLeads({ businessId: currentBusinessId, stage, pilotCohort, query,
        companyFilter, searchTaskId: selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : undefined,
        limit: 100, offset: items.length });
      if (version !== leadsRequestVersion.current || currentBusinessRef.current !== currentBusinessId) return;
      setItems((current) => [...current, ...(data.items || []).filter((lead: PartnershipLead) => !current.some((item) => item.id === lead.id))]);
      setLeadTotalCount(Number(data.count || 0));
    } catch (issue) {
      if (version === leadsRequestVersion.current && currentBusinessRef.current === currentBusinessId) setError(errorMessage(issue) || 'Не удалось загрузить компании. Повторите попытку.');
    } finally {
      if (version === leadsRequestVersion.current && currentBusinessRef.current === currentBusinessId) setLoading(false);
    }
  };

  const partnershipBoardColumns = useMemo(() => {
    const buckets: Record<PartnershipBoardColumnId, PartnershipLead[]> = {
      in_progress: [],
      contacted: [],
      second_message_sent: [],
      replied: [],
      converted: [],
      postponed: [],
      not_relevant: [],
    };
    for (const item of pipelineLeads) {
      if (selectedTaskLeadIds && !selectedTaskLeadIds.has(item.id)) continue;
      buckets[leadToPartnershipBoardColumn(item)].push(item);
    }
    return partnershipBoardColumnIds.map((id) => ({
      id,
      label: partnershipBoardColumnMeta[id].label,
      description: partnershipBoardColumnMeta[id].description,
      leads: buckets[id],
    }));
  }, [pipelineLeads, selectedTaskLeadIds]);

  const demoPartner = useMemo(
    () => showDemoPartner
      ? items.find((item) => String(item.name || '').trim().toLowerCase() === 'ромашка') || null
      : null,
    [items, showDemoPartner],
  );
  const demoPartnerDraft = useMemo(
    () => showDemoPartner
      ? drafts.find((draft) => (
          draft.lead_id === demoPartner?.id
          || String(draft.lead_name || '').trim().toLowerCase() === 'ромашка'
        )) || null
      : null,
    [demoPartner?.id, drafts, showDemoPartner],
  );
  const demoProposalText = String(
    demoPartnerDraft?.approved_text
      || demoPartnerDraft?.edited_text
      || demoPartnerDraft?.generated_text
      || 'Предложение о совместном клиентском дне подготовлено и утверждено.',
  ).trim();
  const demoRoomSlug = String(user?.demo_room_slug || '').trim();

  useEffect(() => {
    const visibleDraftIds = new Set(visibleDrafts.map((draft) => draft.id));
    setSelectedDraftIds((prev) => {
      const next = prev.filter((id) => visibleDraftIds.has(id));
      // Filtering preserves order. Avoid an update when only array identity changed.
      return next.length === prev.length ? prev : next;
    });
  }, [visibleDrafts]);

  useEffect(() => {
    if (!selectedLead) {
      setLeadEdit({
        name: '',
        city: '',
        category: '',
        address: '',
        phone: '',
        email: '',
        website: '',
        telegram_url: '',
        whatsapp_url: '',
      });
      return;
    }
    setLeadEdit({
      name: selectedLead.name || '',
      city: selectedLead.city || '',
      category: selectedLead.category || '',
      address: selectedLead.address || '',
      phone: selectedLead.phone || '',
      email: selectedLead.email || '',
      website: selectedLead.website || '',
      telegram_url: selectedLead.telegram_url || '',
      whatsapp_url: selectedLead.whatsapp_url || '',
    });
  }, [selectedLeadId, selectedLead, items]);

  useEffect(() => {
    setAuditData(null);
    setMatchData(null);
    setDraftText('');
  }, [selectedLeadId]);

  const loadPartnershipJourneyActions = useLatestCallback(async () => {
    if (user?.demo_mode || !currentBusinessId) {
      setJourneyActions([]);
      return;
    }
    try {
      const actions = await loadJourneyActions(currentBusinessId);
      setJourneyActions(actions.filter((action) => action.flow_type === 'partnership'));
    } catch {
      setJourneyActions([]);
    }
  });

  useEffect(() => { void loadPartnershipJourneyActions(); }, [currentBusinessId, loadPartnershipJourneyActions]);

  const loadLeads = async (queryOverride?: string, silent = false) => {
    if (!currentBusinessId) return;
    const version = ++leadsRequestVersion.current;
    try {
      if (!silent) setLoading(true);
      setError(null);
      const data = await loadPartnershipLeads({
        businessId: currentBusinessId,
        stage,
        pilotCohort,
        query: queryOverride ?? query,
        companyFilter, searchTaskId: selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : undefined,
        limit: 100,
      });
      if (version !== leadsRequestVersion.current || currentBusinessRef.current !== currentBusinessId) return;
      setItems(Array.isArray(data.items) ? data.items : []);
      setLeadTotalCount(Number(data.count || 0));
      setSelectedLeadIds((prev) => prev.filter((id) => (data.items || []).some((x: { id: string }) => x.id === id)));
      if (selectedLeadId && !(data.items || []).some((x: { id: string }) => x.id === selectedLeadId)) {
        setSelectedLeadId(null);
      }
    } catch (e: unknown) {
      if (version === leadsRequestVersion.current && currentBusinessRef.current === currentBusinessId) setError(errorMessage(e) || 'Не удалось загрузить список партнёров');
    } finally {
      if (!silent && version === leadsRequestVersion.current) setLoading(false);
    }
  };

  useEffect(() => {
    const hasRunningParse = items.some((item) => ['pending', 'processing', 'captcha', 'retry_wait'].includes(String(item.parse_status || '').toLowerCase()));
    if (!currentBusinessId || !hasRunningParse) return;
    const timer = window.setInterval(() => {
      void loadLeads(undefined, true);
    }, 5000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBusinessId, items]);

  useEffect(() => {
    if (!showDemoPartner) return;
    setQuery('Ромашка');
    setWorkspaceView('pipeline');
    void loadLeads('Ромашка');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDemoPartner, currentBusinessId]);

  useEffect(() => {
    if (!requestedLeadId || !items.length) return;
    const entryKey = `${currentBusinessId}:${requestedLeadId}`;
    if (openedRequestedLead.current === entryKey) return;
    const requestedLead = items.find((item) => item.id === requestedLeadId);
    if (!requestedLead) return;
    openedRequestedLead.current = entryKey;
    setWorkspaceView('raw');
    setLeadBucket('active');
    setLeadView('all');
    setStage('all');
    setSelectedLeadId(requestedLead.id);
    if (requestedFocus === 'match') {
      setMessage(`Открыта подготовка предложения для ${requestedLead.name || 'этой компании'}. Выполните выделенный следующий шаг — результат появится прямо в карточке.`);
    }
  }, [items, currentBusinessId, requestedFocus, requestedLeadId]);

  const loadRalphLoop = async () => {
    if (!currentBusinessId) return;
    try {
      const data = await loadPartnershipRalphLoop(currentBusinessId, pilotCohort);
      setRalphLoop(data || null);
      setInsightErrors((current) => ({ ...current, ralphLoop: undefined }));
    } catch {
      setInsightErrors((current) => ({ ...current, ralphLoop: 'Обучающая сводка временно недоступна.' }));
    }
  };

  const loadDrafts = async () => {
    if (!currentBusinessId) return;
    const epoch = leadsRequestVersion.current;
    const data = await loadPartnershipDrafts(currentBusinessId, selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : undefined);
    if (epoch !== leadsRequestVersion.current || currentBusinessRef.current !== currentBusinessId) return;
    setDrafts(Array.isArray(data.drafts) ? data.drafts : []);
    setSelectedDraftIds((prev) => prev.filter((id) => (data.drafts || []).some((x: { id: string }) => x.id === id)));
  };

  const loadBatches = async () => {
    if (!currentBusinessId) return;
    const epoch = leadsRequestVersion.current;
    const data = await loadPartnershipBatches(currentBusinessId, selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : undefined);
    if (epoch !== leadsRequestVersion.current || currentBusinessRef.current !== currentBusinessId) return;
    setBatches(Array.isArray(data.batches) ? data.batches : []);
    const queueIds = (Array.isArray(data.batches) ? data.batches : [])
      .flatMap((batch: PartnershipBatch) => (Array.isArray(batch.items) ? batch.items : []))
      .map((item: { id: string }) => item.id);
    setSelectedQueueIds((prev) => prev.filter((id) => queueIds.includes(id)));
    setQueueReadyDrafts(Array.isArray(data.ready_drafts) ? data.ready_drafts : []);
    setReactions(Array.isArray(data.reactions) ? data.reactions : []);
  };

  const loadLearningMetrics = async () => {
    if (user?.demo_mode || user?.is_superadmin !== true) {
      setLearningMetrics([]);
      return;
    }
    try {
      const data = await loadPartnershipLearningMetrics();
      setLearningMetrics(Array.isArray(data.items) ? data.items : []);
      setInsightErrors((current) => ({ ...current, learningMetrics: undefined }));
    } catch {
      setInsightErrors((current) => ({ ...current, learningMetrics: 'Метрики обучения временно недоступны.' }));
    }
  };

  const loadHealth = async () => {
    if (!currentBusinessId) return;
    try {
      const data = await loadPartnershipHealth(currentBusinessId);
      setHealth(data || null);
      setInsightErrors((current) => ({ ...current, health: undefined }));
    } catch {
      setInsightErrors((current) => ({ ...current, health: 'Состояние воронки временно недоступно.' }));
    }
  };

  const loadFunnel = async () => {
    if (!currentBusinessId) return;
    try {
      const data = await loadPartnershipFunnel(currentBusinessId);
      setFunnel(data || null);
      setInsightErrors((current) => ({ ...current, funnel: undefined }));
    } catch {
      setInsightErrors((current) => ({ ...current, funnel: 'Показатели воронки временно недоступны.' }));
    }
  };

  const loadBlockers = async () => {
    if (!currentBusinessId) return;
    try {
      const data = await loadPartnershipBlockers(currentBusinessId);
      setBlockers(data || null);
      setInsightErrors((current) => ({ ...current, blockers: undefined }));
    } catch {
      setInsightErrors((current) => ({ ...current, blockers: 'Причины остановки временно недоступны.' }));
    }
  };

  const loadOutcomes = async () => {
    if (!currentBusinessId) return;
    try {
      const data = await loadPartnershipOutcomes(currentBusinessId);
      setOutcomes(data || null);
      setInsightErrors((current) => ({ ...current, outcomes: undefined }));
    } catch {
      setInsightErrors((current) => ({ ...current, outcomes: 'Результаты касаний временно недоступны.' }));
    }
  };

  const loadSourceQuality = async () => {
    if (!currentBusinessId) return;
    try {
      const data = await loadPartnershipSourceQuality(currentBusinessId);
      setSourceQuality(data || null);
      setInsightErrors((current) => ({ ...current, sourceQuality: undefined }));
    } catch {
      setInsightErrors((current) => ({ ...current, sourceQuality: 'Качество источников временно недоступно.' }));
    }
  };

  const refreshInsightsData = async () => {
    await Promise.all([
      loadLearningMetrics(),
      loadHealth(),
      loadFunnel(),
      loadBlockers(),
      loadOutcomes(),
      loadSourceQuality(),
      loadRalphLoop(),
    ]);
  };

  const refreshOperationalData = async () => {
    await Promise.all([
      loadLeads(),
      loadDrafts(),
      loadBatches(),
    ]);
  };

  const refreshAllPartnershipData = async () => {
    await refreshOperationalData();
    if (workspaceView === 'analytics') {
      await refreshInsightsData();
    }
  };

  const runPartnershipAction = async (fallback: string, action: () => Promise<void>) => {
    await runLoadingAction(setLoading, setError, fallback, action);
  };

  const runBulkLeadUpdate = async (
    payload: Record<string, unknown>,
    options: {
      fallback: string;
      message: (updatedCount: number) => string;
      afterSuccess?: () => Promise<void>;
    },
  ) => {
    if (!currentBusinessId || selectedLeadIds.length === 0) {
      return;
    }
    await runPartnershipAction(options.fallback, async () => {
      const data = await bulkUpdatePartnershipLeads(currentBusinessId, selectedLeadIds, payload);
      setMessage(options.message(Number(data?.updated_count || 0)));
      setSelectedLeadIds([]);
      if (options.afterSuccess) {
        await options.afterSuccess();
      }
    });
  };

  useEffect(() => {
    if (controlScope?.kind === 'network') return;
    if (!partnershipAccess.allowed) {
      void loadLeads();
      return;
    }
    void refreshOperationalData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBusinessId, stage, pilotCohort, selectedSearchGroup, companyFilter, controlScope?.kind]);

  useEffect(() => {
    if (workspaceView !== 'analytics') return;
    void refreshInsightsData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceView, currentBusinessId, pilotCohort]);

  const handleImportLinks = async () => {
    if (!currentBusinessId) return;
    const links = linksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (links.length === 0) {
      setError('Добавьте минимум одну ссылку');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await importPartnershipLinks(currentBusinessId, links);
      setMessage(`Импортировано: ${data.imported_count || 0}, пропущено: ${data.skipped_count || 0}`);
      setLinksText('');
      await refreshOperationalData();
      await Promise.all([loadHealth(), loadFunnel(), loadOutcomes(), loadSourceQuality()]);
    } catch (error: unknown) {
      setError(getRequestErrorMessage(error, 'Не удалось импортировать ссылки'));
    } finally {
      setLoading(false);
    }
  };

  const handleImportFilePick = async (file?: File | null) => {
    if (!file) return;
    const name = file.name || 'partners-import';
    const lower = name.toLowerCase();
    const format: 'csv' | 'json' | 'jsonl' | '' =
      lower.endsWith('.csv') ? 'csv' : lower.endsWith('.jsonl') ? 'jsonl' : lower.endsWith('.json') ? 'json' : '';
    const text = await file.text();
    setImportFileName(name);
    setImportFileFormat(format);
    setImportFileContent(text);
    setImportFileErrors([]);
    setMessage(`Файл загружен: ${name}`);
  };

  const handleImportFile = async () => {
    if (!currentBusinessId) return;
    if (!importFileContent.trim()) {
      setError('Выберите CSV/JSON файл для импорта');
      return;
    }
    await runPartnershipAction('Не удалось импортировать файл партнёров', async () => {
      const data = await importPartnershipFile(currentBusinessId, {
        filename: importFileName || 'partners-import',
        format: importFileFormat || undefined,
        content: importFileContent,
      });
      setImportFileErrors(Array.isArray(data.errors) ? data.errors : []);
      setMessage(
        `Импорт файла: ${data.imported_count || 0} добавлено, ${data.skipped_count || 0} пропущено, строк: ${data.rows_total || 0}`
      );
      await refreshAllPartnershipData();
    });
  };

  const handleGeoSearch = async () => {
    if (!currentBusinessId) return;
    const city = geoCity.trim();
    const category = geoCategory.trim();
    const q = geoQuery.trim();
    const radiusKm = Number.parseInt(geoRadiusKm, 10);
    const limit = Number.parseInt(geoLimit, 10);
    if (!city && !q) {
      setError('Укажите город или поисковый запрос для гео-поиска');
      return;
    }
    await runPartnershipAction('Не удалось выполнить гео-поиск', async () => {
      const data = await runPartnershipGeoSearch({
        businessId: currentBusinessId,
        provider: geoProvider,
        city,
        category,
        query: q,
        radiusKm,
        limit,
      });
      const providerLabel =
        geoProvider === 'google' ? 'Google' : geoProvider === 'yandex' ? 'Яндекс' : 'Google + Яндекс';
      const baseMsg = `${providerLabel}: импортировано ${data.imported_count || 0}, объединено ${data.merged_count || 0}, пропущено ${data.skipped_count || 0}, найдено источником ${data.source_total || 0}`;
      const importedLeadIds = getStringIds(data.lead_ids);
      setLastGeoSearchLeadIds(importedLeadIds);
      if (importedLeadIds.length > 0) {
        setLeadView('last_geo_search');
        setSelectedLeadIds(importedLeadIds);
      }
      setMessage(
        data.warning
          ? `${baseMsg}. ${data.warning}${importedLeadIds.length > 0 ? ` Показаны новые лиды: ${importedLeadIds.length}.` : ''}`
          : `${baseMsg}${importedLeadIds.length > 0 ? `. Показаны новые лиды: ${importedLeadIds.length}.` : ''}`
      );
      await refreshAllPartnershipData();
    });
  };

  const normalizeSelectedViaOpenClaw = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    const selectedLeads = items.filter((item) => selectedLeadIds.includes(item.id));
    if (selectedLeads.length === 0) {
      setMessage('Для нормализации не выбраны лиды.');
      return;
    }
    await runPartnershipAction('Не удалось подготовить выбранных партнёров', async () => {
      const data = await normalizePartnershipLeads(currentBusinessId, {
        city: geoCity.trim(),
        category: geoCategory.trim(),
        query: geoQuery.trim(),
        items: selectedLeads.map((item) => ({
            name: item.name,
            source_url: item.source_url,
            city: item.city,
            category: item.category,
            address: item.address,
            phone: item.phone,
            email: item.email,
            website: item.website,
            telegram_url: item.telegram_url,
            whatsapp_url: item.whatsapp_url,
            rating: item.rating,
            reviews_count: item.reviews_count,
            source_kind: item.source_kind,
            source_provider: item.source_provider,
            lat: item.lat,
            lon: item.lon,
        })),
      });
      const importedLeadIds = getStringIds(data.lead_ids);
      if (importedLeadIds.length > 0) {
        setLastGeoSearchLeadIds(importedLeadIds);
        setLeadView('last_geo_search');
        setSelectedLeadIds(importedLeadIds);
      }
      setMessage(
        `Список подготовлен: импортировано ${data.imported_count || 0}, объединено ${data.merged_count || 0}, пропущено ${data.skipped_count || 0}, найдено ${data.source_total || 0}.`
      );
      await refreshAllPartnershipData();
    });
  };

  const runAudit = async (leadId: string) => {
    if (!currentBusinessId) return;
    setActiveLeadAction({ leadId, action: 'audit' });
    try {
      await runPartnershipAction('Не удалось выполнить аудит', async () => {
        setMatchData(null);
        setDraftText('');
        const lead = items.find((x) => x.id === leadId);
        const parseStatus = String(lead?.parse_status || '').toLowerCase();
        if (['pending', 'processing', 'captcha', 'retry_wait'].includes(parseStatus)) {
          throw new Error('Сбор данных ещё не завершён. LocalOS обновит карточку автоматически.');
        }
        const data = await runPartnershipLeadAction(currentBusinessId, leadId, 'audit');
        setAuditData(data.snapshot || null);
        setMessage(`Разбор карточки ${lead?.name || 'партнёра'} готов. Теперь можно проверить совместимость.`);
        await refreshAllPartnershipData();
      });
    } finally {
      setActiveLeadAction(null);
    }
  };

  const runParse = async (leadId: string) => {
    if (!currentBusinessId) return;
    setActiveLeadAction({ leadId, action: 'parse' });
    try {
      await runPartnershipAction('Не удалось запустить сбор данных', async () => {
        await runPartnershipLeadAction(currentBusinessId, leadId, 'parse');
        const lead = items.find((item) => item.id === leadId);
        setMessage(`Сбор данных о ${lead?.name || 'компании'} запущен. Статус обновится автоматически.`);
        await refreshOperationalData();
      });
    } finally {
      setActiveLeadAction(null);
    }
  };

  const runMatch = async (leadId: string) => {
    if (!currentBusinessId) return;
    setActiveLeadAction({ leadId, action: 'match' });
    try {
      await runPartnershipAction('Не удалось проверить совместимость', async () => {
        setDraftText('');
        const data = await runPartnershipLeadAction(currentBusinessId, leadId, 'match');
        const result = data.result || null;
        setMatchData(result);
        const lead = items.find((item) => item.id === leadId);
        const score = result?.match_score;
        if (result?.readiness_code === 'needs_sender_profile') {
          setMessage('Проверка сохранена. Чтобы рассчитать совместимость, заполните профиль отправителя — нужные пункты показаны в карточке.');
        } else if (result?.readiness_code === 'needs_evidence') {
          setMessage(`Проверка ${lead?.name || 'партнёра'} сохранена, но публичных фактов пока недостаточно. Следующий шаг показан в карточке.`);
        } else {
          setMessage(score === undefined
            ? `Совместимость с ${lead?.name || 'партнёром'} рассчитана. Результат показан в карточке.`
            : `Совместимость с ${lead?.name || 'партнёром'}: ${score}%. Результат и следующий шаг показаны в карточке.`);
        }
        await refreshAllPartnershipData();
      });
    } finally {
      setActiveLeadAction(null);
    }
  };

  const handleSenderProfileChanged = (state: { confirmed: boolean; ready: boolean }) => {
    if (!currentBusinessId || !selectedLead) return;
    setMessage(state.confirmed && state.ready
      ? 'Профиль подтверждён. Для нового черновика запустите подготовку письма отдельно.'
      : 'Черновик профиля сохранён. Заполните недостающие сведения и подтвердите факты.');
    void refreshOperationalData();
  };

  const enrichContacts = async (leadId: string) => {
    if (!currentBusinessId) return;
    setActiveLeadAction({ leadId, action: 'enrich' });
    try {
      await runPartnershipAction('Не удалось найти дополнительные контакты', async () => {
        await runPartnershipLeadAction(currentBusinessId, leadId, 'enrich-contacts');
        const lead = items.find((item) => item.id === leadId);
        setMessage(`Контакты ${lead?.name || 'партнёра'} обновлены.`);
        await refreshOperationalData();
      });
    } finally {
      setActiveLeadAction(null);
    }
  };

  const runDraft = async (leadId: string) => {
    if (!currentBusinessId) return;
    await runPartnershipAction('Не удалось сгенерировать первое письмо', async () => {
      const data = await runPartnershipLeadAction(currentBusinessId, leadId, 'draft-offer', {
        channel: 'telegram',
        tone: 'профессиональный',
      });
      setDraftText(data.text || '');
      setSelectedLeadId(leadId);
      await refreshAllPartnershipData();
    });
  };

  const prepareSalesRoom = async (leadId: string, dataMode: 'audited' | 'template') => {
    if (!currentBusinessId) return;
    await runPartnershipAction('Не удалось подготовить цифровую комнату', async () => {
      const data = await preparePartnershipSalesRoom(currentBusinessId, leadId, dataMode, 'manual');
      const roomUrl = String(data?.room?.public_url || '');
      const chargedCredits = Number(data?.billing?.charged_credits || 0);
      setDraftText(String(data?.draft?.generated_text || data?.draft?.edited_text || ''));
      setSelectedLeadId(leadId);
      setMessage(
        dataMode === 'audited'
          ? `Цифровая комната готова. Данные подготовлены, списано кредитов: ${chargedCredits}.`
          : 'Цифровая комната готова без подготовки данных.',
      );
      await refreshAllPartnershipData();
      if (roomUrl) {
        window.open(roomUrl, '_blank', 'noopener,noreferrer');
      }
    });
  };

  const markManualContact = async (leadId: string) => {
    if (!currentBusinessId) return;
    await runPartnershipAction('Не удалось отметить ручную отправку', async () => {
      await markPartnershipLeadManualContact(currentBusinessId, leadId);
      setMessage('Отправка вручную зафиксирована');
      await refreshOperationalData();
    });
  };

  const saveLeadContacts = async () => {
    if (!currentBusinessId || !selectedLeadId) return;
    await runPartnershipAction('Не удалось сохранить данные лида', async () => {
      await patchPartnershipLead(currentBusinessId, selectedLeadId, leadEdit);
      setMessage('Данные лида сохранены');
      await refreshOperationalData();
    });
  };

  const saveLeadBasics = async (
    leadId: string,
    patch: { name: string; category: string; city: string; address: string }
  ) => {
    if (!currentBusinessId) return;
    const normalizedPatch = {
      name: patch.name.trim(),
      category: patch.category.trim(),
      city: patch.city.trim(),
      address: patch.address.trim(),
    };
    await runPartnershipAction('Не удалось сохранить данные партнёра', async () => {
      await patchPartnershipLead(currentBusinessId, leadId, normalizedPatch);
      setItems((previous) =>
        previous.map((item) => (item.id === leadId ? { ...item, ...normalizedPatch } : item))
      );
      setMessage('Данные партнёра сохранены');
      await refreshOperationalData();
    });
  };

  const toggleLeadSelection = (leadId: string, checked: boolean) => {
    setSelectedLeadIds((prev) => {
      if (checked) return prev.includes(leadId) ? prev : [...prev, leadId];
      return prev.filter((id) => id !== leadId);
    });
  };

  const toggleAllLeadSelection = (checked: boolean) => {
    setSelectedLeadIds(checked ? visibleLeads.map((item) => item.id) : []);
  };

  const applyBulkUpdate = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    if (!bulkStage && !bulkChannel) {
      setError('Выберите этап или канал для массового применения');
      return;
    }
    await runBulkLeadUpdate(
      {
        pipeline_status: bulkStage || undefined,
        partnership_stage: bulkStage ? partnershipStageForPipelineStatus(bulkStage) : undefined,
        selected_channel: bulkChannel || undefined,
        pilot_cohort: bulkPilotCohort || undefined,
      },
      {
        fallback: 'Не удалось массово обновить лиды',
        message: (updatedCount) => `Обновлено лидов: ${updatedCount}`,
        afterSuccess: refreshOperationalData,
      },
    );
  };

  const bulkDeleteLeads = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    const ok = window.confirm(`Удалить выбранные лиды (${selectedLeadIds.length})?`);
    if (!ok) return;
    const deletingIds = new Set(selectedLeadIds);
    try {
      setLoading(true);
      setError(null);
      const data = await bulkDeletePartnershipLeads(currentBusinessId, selectedLeadIds);
      if (selectedLeadId && deletingIds.has(selectedLeadId)) {
        setSelectedLeadId(null);
        setAuditData(null);
        setMatchData(null);
        setDraftText('');
      }
      setMessage(`Удалено лидов: ${data.deleted_count || 0}`);
      setSelectedLeadIds([]);
      await loadLeads();
      await loadDrafts();
      await loadBatches();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось удалить выбранные лиды');
    } finally {
      setLoading(false);
    }
  };

  const bulkDeferLeads = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    await runBulkLeadUpdate(
      {
        pipeline_status: PIPELINE_POSTPONED,
        partnership_stage: 'deferred',
        deferred_reason: deferredReasonInput.trim() || undefined,
        deferred_until: deferredUntilInput || '',
      },
      {
        fallback: 'Не удалось отложить выбранные лиды',
        message: (updatedCount) => `Отложено лидов: ${updatedCount}`,
        afterSuccess: async () => {
          setLeadBucket('deferred');
          await refreshOperationalData();
        },
      },
    );
  };

  const bulkMarkNotRelevant = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    await runBulkLeadUpdate(
      {
        pipeline_status: PIPELINE_NOT_RELEVANT,
        partnership_stage: 'shortlist_rejected',
        deferred_reason: '',
        deferred_until: '',
      },
      {
        fallback: 'Не удалось пометить выбранных партнёров как неактуальных',
        message: (updatedCount) => `Помечено неактуальными: ${updatedCount}`,
        afterSuccess: async () => {
          setLeadView('all');
          await refreshOperationalData();
        },
      },
    );
  };

  const bulkReturnDeferredLeads = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    await runBulkLeadUpdate(
      {
        pipeline_status: PIPELINE_IN_PROGRESS,
        partnership_stage: 'selected_for_outreach',
        deferred_reason: '',
        deferred_until: '',
      },
      {
        fallback: 'Не удалось вернуть выбранные лиды в работу',
        message: (updatedCount) => `Возвращено в работу: ${updatedCount}`,
        afterSuccess: async () => {
          setLeadBucket('active');
          await refreshOperationalData();
        },
      },
    );
  };

  const bulkReturnOverdueDeferredLeads = async () => {
    if (!currentBusinessId) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const overdueIds = items
      .filter((item) => {
        const pipelineStatus = getLeadPipelineStatus(item);
        const deferredUntil = String(item.deferred_until || '').slice(0, 10);
        return pipelineStatus === PIPELINE_POSTPONED && Boolean(deferredUntil) && deferredUntil <= todayIso;
      })
      .map((item) => item.id);
    if (overdueIds.length === 0) {
      setMessage('Просроченных отложенных лидов нет');
      return;
    }
    await runPartnershipAction('Не удалось вернуть просроченные лиды в работу', async () => {
      const data = await bulkUpdatePartnershipLeads(currentBusinessId, overdueIds, {
        pipeline_status: PIPELINE_IN_PROGRESS,
        partnership_stage: 'selected_for_outreach',
        deferred_reason: '',
        deferred_until: '',
      });
      setMessage(`Возвращено в работу по сроку: ${data.updated_count || 0}`);
      setLeadBucket('active');
      setLeadView('all');
      await refreshOperationalData();
    });
  };

  const bulkEnrichContacts = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    await runPartnershipAction('Не удалось массово обогатить контакты', async () => {
      const data = await bulkEnrichPartnershipContacts(currentBusinessId, selectedLeadIds);
      setMessage(
        `Контакты обогащены: ${data.updated_count || 0}, пропущено: ${data.skipped_count || 0}${
          Array.isArray(data.errors) && data.errors.length ? `, ошибок: ${data.errors.length}` : ''
        }`
      );
      await refreshOperationalData();
    });
  };

  const bulkRunParse = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    let started = 0;
    const errors: string[] = [];
    await runPartnershipAction('Не удалось массово запустить парсинг', async () => {
      for (const leadId of selectedLeadIds) {
        try {
          await runPartnershipLeadAction(currentBusinessId, leadId, 'parse');
          started += 1;
        } catch (e: unknown) {
          errors.push(`${leadId}: ${errorMessage(e) || 'ошибка'}`);
        }
      }
      setMessage(
        `Парсинг запущен для ${started} лидов` +
          (errors.length ? `, ошибок: ${errors.length}` : '')
      );
      await refreshOperationalData();
    });
  };

  const bulkRunMatch = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    await runPartnershipAction('Не удалось запустить массовый матчинг', async () => {
      const data = await bulkMatchPartnershipLeads(currentBusinessId, selectedLeadIds);
      const matched = Number(data?.matched_count || 0);
      const assessed = Number(data?.assessment_count || 0);
      const skipped = Number(data?.skipped_count || 0);
      const errs = Array.isArray(data?.errors) ? data.errors.length : 0;
      setMessage(
        `Матчинг выполнен: ${matched}` +
          (assessed ? `, сохранено проверок с недостающими фактами: ${assessed}` : '') +
          (skipped ? `, пропущено: ${skipped}` : '') +
          (errs ? `, ошибок: ${errs}` : '')
      );
      await refreshAllPartnershipData();
    });
  };

  const bulkPrepareCommercialOffers = async () => {
    if (!currentBusinessId || selectedLeadIds.length === 0) return;
    await runPartnershipAction('Не удалось подготовить КП для выбранных партнёров', async () => {
      let created = 0;
      const errors: string[] = [];
      for (const leadId of selectedLeadIds) {
        try {
          await runPartnershipLeadAction(currentBusinessId, leadId, 'draft-offer', {
            channel: 'email',
            tone: 'профессиональный',
            letter_type: 'commercial_offer',
          });
          created += 1;
        } catch (e: unknown) {
          errors.push(`${leadId}: ${errorMessage(e) || 'ошибка'}`);
        }
      }
      setMessage(
        `КП подготовлены: ${created}` +
          (errors.length ? `, ошибок: ${errors.length}` : '')
      );
      await refreshAllPartnershipData();
    });
  };

  const prepareLastGeoSearchBatch = async () => {
    if (!currentBusinessId || lastGeoSearchLeadIds.length === 0) {
      setMessage('Для последнего поиска на картах пока нет лидов для очереди.');
      return;
    }

    const lastGeoLeadSet = new Set(lastGeoSearchLeadIds);
    const targetDrafts = drafts.filter((draft) => {
      const leadId = String(draft.lead_id || '');
      return lastGeoLeadSet.has(leadId) && activePartnershipLeadIds.has(leadId);
    });
    if (targetDrafts.length === 0) {
      setMessage('Для последнего поиска на картах ещё нет писем. Сначала запустите быстрый сценарий.');
      return;
    }

    await runPartnershipAction('Не удалось подготовить очередь для последнего поиска на картах', async () => {
      const batchPrep = await preparePartnershipBatch(newAuth.makeRequest, currentBusinessId, targetDrafts);
      if (!batchPrep.batchId) {
        setMessage(`Для последнего поиска на картах не удалось подготовить письма.${batchPrep.errors.length ? ` Ошибок: ${batchPrep.errors.length}` : ''}`);
        await loadDrafts();
        return;
      }
      setMessage(
        [
          `Последний поиск на картах: очередь подготовлена`,
          `утверждено ${batchPrep.approvedCount}`,
          `в очереди ${batchPrep.queuedCount}`,
          batchPrep.errors.length ? `ошибок: ${batchPrep.errors.length}` : '',
        ]
          .filter(Boolean)
          .join(' · ')
      );
      await refreshAllPartnershipData();
    });
  };

  const runLastGeoSearchFlow = async () => {
    if (!currentBusinessId) return;
    const sourceLeads = items.filter((item) => lastGeoSearchLeadIds.includes(item.id));
    if (sourceLeads.length === 0) {
      setMessage('Для последнего поиска на картах пока нет лидов.');
      return;
    }

    await runPartnershipAction('Не удалось выполнить быстрый сценарий для последнего поиска на картах', async () => {
      const leadIds = sourceLeads.map((item) => item.id);
      const pilotFlow = await runPartnershipPilotFlow(newAuth.makeRequest, currentBusinessId, sourceLeads);
      setSelectedLeadIds(leadIds);
      const summaryParts = [
        `Последний поиск на картах: ${sourceLeads.length} лидов`,
        `обогащено ${pilotFlow.enrichedCount}`,
        `audit ${pilotFlow.auditedCount}`,
        `матчей ${pilotFlow.matchedCount}`,
        `писем ${pilotFlow.draftedCount}`,
      ];
      if (pilotFlow.skippedParseCount > 0) {
        summaryParts.push(`пропущено без готового парсинга: ${pilotFlow.skippedParseCount}`);
      }
      if (pilotFlow.errors.length > 0) {
        summaryParts.push(`ошибок: ${pilotFlow.errors.length}`);
      }
      setMessage(summaryParts.join(' · '));
      await refreshAllPartnershipData();
    });
  };

  const moveLastGeoSearchToPilot = async () => {
    if (!currentBusinessId || lastGeoSearchLeadIds.length === 0) {
      setMessage('Для последнего поиска на картах нет лидов для перевода в пилотную группу.');
      return;
    }
    await runPartnershipAction('Не удалось перевести последний поиск на картах в пилотную группу', async () => {
      const data = await bulkUpdatePartnershipLeads(currentBusinessId, lastGeoSearchLeadIds, {
        pilot_cohort: 'pilot',
      });
      setSelectedLeadIds(lastGeoSearchLeadIds);
      setMessage(`В пилотную группу переведено ${data.updated_count || 0} лидов из последнего поиска на картах`);
      await refreshOperationalData();
      await loadRalphLoop();
    });
  };

  const focusBestSourceLeads = () => {
    if (!bestSourceThisWeek) return;
    setPreferredSourceFilter({
      source_kind: bestSourceThisWeek.source_kind,
      source_provider: bestSourceThisWeek.source_provider,
    });
    setLeadView('best_source');
    setSelectedLeadIds(
      items
        .filter((item) => sourceMatchesDescriptor(item, bestSourceThisWeek))
        .map((item) => item.id)
    );
    setMessage(
      `Показаны лиды из лучшего источника: ${sourceLabel(bestSourceThisWeek.source_kind, bestSourceThisWeek.source_provider)}`
    );
  };

  const moveBestSourceToPilot = async () => {
    if (!currentBusinessId || !bestSourceThisWeek) return;
    const candidateIds = collectLeadIdsForSource(items, bestSourceThisWeek, { onlyOutsidePilot: true });
    if (candidateIds.length === 0) {
      setMessage('Для лучшего источника уже нет лидов вне пилотной группы.');
      return;
    }
    await runPartnershipAction('Не удалось перевести лучший источник в пилотную группу', async () => {
      const data = await bulkUpdatePartnershipLeads(currentBusinessId, candidateIds, {
        pilot_cohort: 'pilot',
      });
      setMessage(
        `В пилотную группу переведено ${data.updated_count || 0} лидов из источника ${sourceLabel(bestSourceThisWeek.source_kind, bestSourceThisWeek.source_provider)}`
      );
      setSelectedLeadIds(candidateIds);
      await refreshOperationalData();
      await loadRalphLoop();
    });
  };

  const runBestSourcePilotFlow = async () => {
    if (!currentBusinessId || !bestSourceThisWeek) return;
    const sourceLeads = items.filter(
      (item) =>
        String(item.source_kind || '').toLowerCase() === String(bestSourceThisWeek.source_kind || '').toLowerCase() &&
        String(item.source_provider || '').toLowerCase() === String(bestSourceThisWeek.source_provider || '').toLowerCase()
    );
    if (sourceLeads.length === 0) {
      setMessage('Для лучшего источника пока нет лидов.');
      return;
    }

    await runPartnershipAction('Не удалось подготовить цепочку для лучшего источника', async () => {
      const pilotFlow = await runPartnershipPilotFlow(newAuth.makeRequest, currentBusinessId, sourceLeads);
      setSelectedLeadIds(sourceLeads.map((item) => item.id));
      const summaryParts = [
        `Источник: ${sourceLabel(bestSourceThisWeek.source_kind, bestSourceThisWeek.source_provider)}`,
        `обогащено ${pilotFlow.enrichedCount}`,
        `аудитов ${pilotFlow.auditedCount}`,
        `матчей ${pilotFlow.matchedCount}`,
        `писем ${pilotFlow.draftedCount}`,
      ];
      if (pilotFlow.skippedParseCount > 0) {
        summaryParts.push(`пропущено без готового парсинга: ${pilotFlow.skippedParseCount}`);
      }
      if (pilotFlow.errors.length > 0) {
        summaryParts.push(`ошибок: ${pilotFlow.errors.length}`);
      }
      setMessage(summaryParts.join(' · '));
      await refreshAllPartnershipData();
    });
  };

  const prepareBestSourceBatch = async () => {
    if (!currentBusinessId || !bestSourceThisWeek) return;
    const sourceLeadIds = new Set(collectLeadIdsForSource(items, bestSourceThisWeek));
    if (sourceLeadIds.size === 0) {
      setMessage('Для лучшего источника пока нет лидов.');
      return;
    }

    const relatedDrafts = drafts.filter((draft) => {
      const leadId = String(draft.lead_id || '');
      return sourceLeadIds.has(leadId) && activePartnershipLeadIds.has(leadId);
    });
    if (relatedDrafts.length === 0) {
      setMessage('Для лучшего источника пока нет писем для очереди.');
      return;
    }

    await runPartnershipAction('Не удалось подготовить очередь для лучшего источника', async () => {
      const batchPrep = await preparePartnershipBatch(newAuth.makeRequest, currentBusinessId, relatedDrafts);
      if (!batchPrep.batchId) {
        setMessage('После подготовки у лучшего источника не осталось утверждённых писем для очереди.');
        return;
      }
      setMessage(
        `Очередь подготовлена для ${sourceLabel(bestSourceThisWeek.source_kind, bestSourceThisWeek.source_provider)} · утверждено ${batchPrep.approvedCount} · в очереди ${batchPrep.queuedCount}${batchPrep.errors.length ? ` · ошибок ${batchPrep.errors.length}` : ''}`
      );
      await refreshAllPartnershipData();
    });
  };

  const deleteLead = async (leadId: string) => {
    if (!currentBusinessId) return;
    const ok = window.confirm('Удалить этого партнёра из списка?');
    if (!ok) return;
    await runPartnershipAction('Не удалось удалить лида', async () => {
      await deletePartnershipLead(currentBusinessId, leadId);
      if (selectedLeadId === leadId) {
        setSelectedLeadId(null);
        setAuditData(null);
        setMatchData(null);
        setDraftText('');
      }
      setMessage('Лид удалён');
      await refreshOperationalData();
    });
  };

  const updateLeadStage = async (
    leadId: string,
    pipelineStatus: string,
    successMessage: string,
    options?: { deferredReason?: string | null; deferredUntil?: string | null }
  ) => {
    if (!currentBusinessId) return;
    const currentLead = items.find((item) => item.id === leadId);
    const partnershipStage = partnershipStageForPipelineStatus(pipelineStatus, currentLead);
    await runPartnershipAction('Не удалось обновить этап партнёра', async () => {
      await patchPartnershipLead(currentBusinessId, leadId, {
        pipeline_status: pipelineStatus,
        partnership_stage: partnershipStage,
        deferred_reason: options?.deferredReason !== undefined ? options?.deferredReason : undefined,
        deferred_until: options?.deferredUntil !== undefined ? options?.deferredUntil : undefined,
      });
      setMessage(successMessage);
      if (pipelineStatus === PIPELINE_POSTPONED) {
        setLeadBucket('deferred');
      }
      if (pipelineStatus === PIPELINE_IN_PROGRESS) {
        setLeadBucket('active');
      }
      await refreshOperationalData();
    });
  };

  const updateLeadStageOptimistic = async (
    leadId: string,
    pipelineStatus: string,
    options?: { deferredReason?: string | null; deferredUntil?: string | null }
  ) => {
    if (!currentBusinessId) return false;
    const previousItems = items;
    const currentLead = items.find((item) => item.id === leadId);
    const partnershipStage = partnershipStageForPipelineStatus(pipelineStatus, currentLead);
    setItems((prev) =>
      prev.map((item) =>
        item.id === leadId
          ? {
              ...item,
              pipeline_status: pipelineStatus,
              partnership_stage: partnershipStage,
              deferred_reason: options?.deferredReason !== undefined ? options.deferredReason || undefined : item.deferred_reason,
              deferred_until: options?.deferredUntil !== undefined ? options.deferredUntil || undefined : item.deferred_until,
            }
          : item
      )
    );
    try {
      await patchPartnershipLead(currentBusinessId, leadId, {
        pipeline_status: pipelineStatus,
        partnership_stage: partnershipStage,
        deferred_reason: options?.deferredReason !== undefined ? options?.deferredReason : undefined,
        deferred_until: options?.deferredUntil !== undefined ? options?.deferredUntil : undefined,
      });
      return true;
    } catch (e: unknown) {
      setItems(previousItems);
      setError(errorMessage(e) || 'Не удалось обновить этап партнёра');
      return false;
    }
  };

  const handleLeadDragStart = (leadId: string) => (event: React.DragEvent<HTMLDivElement>) => {
    event.dataTransfer.setData('text/plain', leadId);
    event.dataTransfer.effectAllowed = 'move';
    setDraggingLeadId(leadId);
  };

  const handleLeadDragEnd = () => {
    setDraggingLeadId(null);
    setDropColumnId(null);
  };

  const handleColumnDragOver = (columnId: PartnershipBoardColumnId) => (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (dropColumnId !== columnId) {
      setDropColumnId(columnId);
    }
  };

  const handleColumnDrop = (columnId: PartnershipBoardColumnId) => async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const leadId = event.dataTransfer.getData('text/plain');
    setDraggingLeadId(null);
    setDropColumnId(null);
    if (!leadId) return;
    const lead = items.find((item) => item.id === leadId);
    if (!lead) return;
    const nextPipelineStatus = partnershipBoardColumnMeta[columnId].pipelineStatusToSet;
    if (getLeadPipelineStatus(lead) === nextPipelineStatus) {
      return;
    }
    await updateLeadStageOptimistic(
      leadId,
      nextPipelineStatus,
      columnId === 'postponed'
        ? {
            deferredReason: deferredReasonInput.trim() || lead.deferred_reason || '',
            deferredUntil: deferredUntilInput || String(lead.deferred_until || '').slice(0, 10) || '',
          }
        : { deferredReason: '', deferredUntil: '' }
    );
  };

  const saveDraft = async (draftId: string, text: string) => {
    if (!currentBusinessId) return;
    const businessId = currentBusinessId;
    const digest = drafts.find(draft => draft.id === draftId)?.review_digest;
    if (!digest) { setError('Обновите список перед сохранением.'); return; }
    try {
      setLoading(true); setError(null);
      await savePartnershipDraft(businessId, draftId, text, digest);
      if (currentBusinessRef.current !== businessId) return;
      setMessage('Черновик сохранён. Отправка не разрешена.');
      await loadDrafts();
    } catch (failure: unknown) { if (currentBusinessRef.current === businessId) setError(errorMessage(failure) || 'Не удалось сохранить черновик'); }
    finally { if (currentBusinessRef.current === businessId) setLoading(false); }
  };

  const approveDraft = async (draftId: string, text: string) => {
    if (!currentBusinessId) return;
    const digest = drafts.find((draft) => draft.id === draftId)?.review_digest;
    if (!digest) { setError('Обновите список писем перед утверждением.'); return; }
    try {
      setLoading(true);
      setError(null);
      await approvePartnershipDraft(currentBusinessId, draftId, text, digest);
      setMessage('Письмо утверждено');
      await loadDrafts();
      await loadBatches();
      await loadLeads();
      await loadFunnel();
      await loadOutcomes();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось утвердить письмо');
    } finally {
      setLoading(false);
    }
  };

  const toggleDraftSelection = (draftId: string, checked: boolean) => {
    setSelectedDraftIds((prev) => {
      if (checked) return prev.includes(draftId) ? prev : [...prev, draftId];
      return prev.filter((id) => id !== draftId);
    });
  };

  const toggleAllDraftSelection = (checked: boolean) => {
    setSelectedDraftIds(checked ? visibleDrafts.map((draft) => draft.id) : []);
  };

  const requestBulkDraftApproval = () => {
    if (selectedDraftIds.some((id) => {
      const draft = drafts.find((item) => item.id === id);
      return Boolean(draft?.learning_note_json?.search_task_id && draft.learning_note_json.manual_review_required);
    })) {
      setError('В выбранных письмах есть черновики по поиску. Сначала подтвердите соответствие компаний и контакты.');
      return;
    }
    const review = selectedDraftIds.map((draftId) => {
      const draft = drafts.find((item) => item.id === draftId);
      if (!draft) return null;
      return {
        id: draft.id,
        businessId: currentBusinessId,
        digest: draft.review_digest || '',
        leadName: String(draft.lead_name || draft.lead_id || 'Партнёр'),
        recipient: String(draft.canonical_review?.recipient || draft.recipient || draft.email || 'Не указан'),
        channel: String(draft.channel || 'Не выбран'),
        sender: String(draft.canonical_review?.sender || draft.sender_name || 'Выбирается при ручной отправке'),
        schedule: String(draft.scheduled_at || 'Не назначено'),
        text: String(draft.approved_text || draft.edited_text || draft.generated_text || '').trim(),
      };
    }).filter((draft): draft is DraftApprovalReview => draft !== null);
    if (review.length !== selectedDraftIds.length || review.some((draft) => !draft.text)) {
      setError('В выбранных письмах нет текста. Проверьте их перед утверждением.');
      return;
    }
    if (review.some((draft) => !draft.digest)) {
      setError('Обновите список писем, чтобы получить текущую версию для проверки.');
      return;
    }
    setDraftApprovalReview(review);
  };

  const bulkApproveDrafts = async () => {
    if (!currentBusinessId || !draftApprovalReview?.length) return;
    if (draftApprovalReview.some((draft) => draft.businessId !== currentBusinessId)) {
      setDraftApprovalReview(null);
      return;
    }
    const reviewedBusinessId = currentBusinessId;
    const currentReview = draftApprovalReview.map((review) => {
      const draft = drafts.find((item) => item.id === review.id);
      return {
        ...review,
        digest: draft?.review_digest || '',
        text: String(draft?.approved_text || draft?.edited_text || draft?.generated_text || '').trim(),
      };
    });
    if (currentReview.some((review) => !review.text) || currentReview.some((review, index) => review.text !== draftApprovalReview[index]?.text || review.digest !== draftApprovalReview[index]?.digest)) {
      setDraftApprovalReview(null);
      setError('Текст выбранных писем изменился. Проверьте список ещё раз перед утверждением.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const results = await Promise.allSettled(
        currentReview.map((draft) => {
          return approvePartnershipDraft(reviewedBusinessId, draft.id, draft.text, draft.digest);
        })
      );
      if (currentBusinessRef.current !== reviewedBusinessId) return;
      const failedIds = currentReview.filter((_draft, index) => results[index].status === 'rejected').map((draft) => draft.id);
      setMessage(`Утверждено писем: ${results.length - failedIds.length} из ${results.length}`);
      if (failedIds.length) setError('Часть писем не утверждена. Обновлённые версии оставлены выбранными: проверьте их ещё раз.');
      setSelectedDraftIds(failedIds);
      setDraftApprovalReview(null);
      await loadDrafts();
      await loadBatches();
      await loadLeads();
    } catch (e: unknown) {
      if (currentBusinessRef.current !== reviewedBusinessId) return;
      setError(errorMessage(e) || 'Не удалось массово утвердить письма');
    } finally {
      if (currentBusinessRef.current === reviewedBusinessId) setLoading(false);
    }
  };

  const bulkDeleteDrafts = async () => {
    if (!currentBusinessId || selectedDraftIds.length === 0) return;
    const ok = window.confirm(`Удалить выбранные письма (${selectedDraftIds.length})?`);
    if (!ok) return;
    try {
      setLoading(true);
      setError(null);
      await Promise.all(
        selectedDraftIds.map((draftId) =>
          deletePartnershipDraft(currentBusinessId, draftId)
        )
      );
      setMessage(`Удалено писем: ${selectedDraftIds.length}`);
      setSelectedDraftIds([]);
      await loadDrafts();
      await loadBatches();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось массово удалить письма');
    } finally {
      setLoading(false);
    }
  };

  const createBatch = async () => {
    if (!currentBusinessId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await createPartnershipBatch(currentBusinessId);
      const queuedCount = Number(data.batch?.items?.length || data.batch?.queue_summary?.queued || 0);
      setMessage(queuedCount > 0 ? `Очередь создана: ${queuedCount} писем к ручной отправке` : 'Очередь создана');
      await loadBatches();
      await loadLeads();
      await loadFunnel();
      await loadOutcomes();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось создать очередь');
    } finally {
      setLoading(false);
    }
  };

  const approveBatch = async (batchId: string) => {
    if (!currentBusinessId) return;
    try {
      setLoading(true);
      setError(null);
      await approvePartnershipBatch(currentBusinessId, batchId);
      setMessage('Очередь утверждена');
      await loadBatches();
      await loadLeads();
      await loadFunnel();
      await loadOutcomes();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось утвердить очередь');
    } finally {
      setLoading(false);
    }
  };

  const toggleQueueSelection = (queueId: string, checked: boolean) => {
    setSelectedQueueIds((prev) => {
      if (checked) return prev.includes(queueId) ? prev : [...prev, queueId];
      return prev.filter((id) => id !== queueId);
    });
  };

  const toggleAllQueueSelection = (checked: boolean) => {
    const ids = visibleBatches.flatMap((batch) => (batch.items || []).map((item) => item.id));
    setSelectedQueueIds(checked ? ids : []);
  };

  const bulkUpdateQueueDelivery = async () => {
    if (!currentBusinessId || selectedQueueIds.length === 0) return;
    if (!bulkQueueStatus) {
      setError('Выберите статус отправки для очереди');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      await Promise.all(
        selectedQueueIds.map((queueId) =>
          updatePartnershipQueueDelivery(currentBusinessId, queueId, bulkQueueStatus)
        )
      );
      setMessage(`Обновлено позиций в очереди: ${selectedQueueIds.length}`);
      setSelectedQueueIds([]);
      await loadBatches();
      await loadLeads();
      await loadOutcomes();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось обновить очередь');
    } finally {
      setLoading(false);
    }
  };

  const bulkDeleteQueueItems = async () => {
    if (!currentBusinessId || selectedQueueIds.length === 0) return;
    const ok = window.confirm(`Удалить выбранные позиции очереди (${selectedQueueIds.length})?`);
    if (!ok) return;
    try {
      setLoading(true);
      setError(null);
      await Promise.all(
        selectedQueueIds.map((queueId) =>
          deletePartnershipQueueItem(currentBusinessId, queueId)
        )
      );
      setMessage(`Удалено позиций из очереди: ${selectedQueueIds.length}`);
      setSelectedQueueIds([]);
      await loadBatches();
      await loadLeads();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось удалить позиции очереди');
    } finally {
      setLoading(false);
    }
  };

  const recordReaction = async (
    queueId: string,
    outcome?: string
  ) => {
    if (!currentBusinessId) return;
    setSendQueueBusy((prev) => ({ ...prev, [queueId]: `reaction:${outcome || 'auto'}` }));
    try {
      await recordPartnershipReaction(currentBusinessId, queueId, outcome);
      setMessage('Реакция сохранена');
      await loadBatches();
      await loadLeads();
      await loadFunnel();
      await loadOutcomes();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось сохранить реакцию');
    } finally {
      setSendQueueBusy((prev) => {
        const next = { ...prev };
        delete next[queueId];
        return next;
      });
    }
  };

  const confirmReaction = async (reactionId: string, outcome: string) => {
    if (!currentBusinessId) return;
    setReactionBusy((prev) => ({ ...prev, [reactionId]: outcome }));
    try {
      await confirmPartnershipReaction(currentBusinessId, reactionId, outcome);
      setMessage('Результат подтверждён');
      await loadBatches();
      await loadLeads();
      await loadFunnel();
      await loadOutcomes();
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось подтвердить результат');
    } finally {
      setReactionBusy((prev) => {
        const next = { ...prev };
        delete next[reactionId];
        return next;
      });
    }
  };

  const buildCurrentOperatorSnapshot = () => buildOperatorSnapshotPayload({
    business_id: currentBusinessId,
    pilot_summary: pilotSummary,
    ralph_loop: ralphLoop,
    blockers,
    funnel,
    outcomes,
    health,
    source_quality: sourceQuality,
  });

  const buildCurrentOperatorSnapshotMarkdown = () => buildOperatorSnapshotMarkdown(buildCurrentOperatorSnapshot());

  const exportWeeklyReview = () => {
    if (!currentBusinessId) return;
    try {
      setError(null);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      downloadTextFile(
        `partnership-weekly-review-${currentBusinessId}-${stamp}.md`,
        buildCurrentOperatorSnapshotMarkdown(),
        'text/markdown;charset=utf-8'
      );
      setMessage('Weekly review сформирован');
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось сформировать weekly review');
    }
  };

  const exportPartnershipReport = async (format: 'json' | 'markdown') => {
    if (!currentBusinessId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await exportPartnershipData(currentBusinessId, format);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      if (format === 'markdown') {
        const md = `${String(data?.markdown_report || '')}\n\n---\n\n${buildCurrentOperatorSnapshotMarkdown()}`;
        downloadTextFile(`partnership-export-${currentBusinessId}-${stamp}.md`, md, 'text/markdown;charset=utf-8');
      } else {
        const payload = {
          ...(data || {}),
          operator_snapshot: buildCurrentOperatorSnapshot(),
        };
        downloadTextFile(
          `partnership-export-${currentBusinessId}-${stamp}.json`,
          JSON.stringify(payload, null, 2),
          'application/json;charset=utf-8'
        );
      }
      setMessage(`Экспорт (${format}) сформирован`);
    } catch (e: unknown) {
      setError(errorMessage(e) || 'Не удалось экспортировать отчёт');
    } finally {
      setLoading(false);
    }
  };

  const downloadPartnershipCsvTemplate = () => {
    downloadTextFile('partnership-import-template.csv', buildPartnershipCsvTemplate(), 'text/csv;charset=utf-8');
  };

  const getNextPipelineStage = (item: PartnershipLead) => {
    const boardColumn = leadToPartnershipBoardColumn(item);
    const nextColumn = nextPartnershipBoardColumn(boardColumn);
    return nextColumn ? partnershipBoardColumnMeta[nextColumn].pipelineStatusToSet : '';
  };

  const moveLeadToPipeline = (leadId: string) => {
    void updateLeadStageOptimistic(leadId, PIPELINE_IN_PROGRESS, { deferredReason: '', deferredUntil: '' })
      .then((saved) => { if (saved) setMessage('Компания взята в отбор. Проверьте направление и контакт перед обращением.'); });
  };

  const toggleCatalogShortlist = async (lead: PartnershipLead) => {
    if (!currentBusinessId) return;
    const selected = !lead.catalog_shortlisted;
    try {
      setLoading(true);
      setError(null);
      await newAuth.makeRequest(`/partnership/leads/${lead.id}/shortlist`, {
        method: 'POST',
        body: JSON.stringify({ business_id: currentBusinessId, selected }),
      });
      setItems((current) => current.map((item) => item.id === lead.id ? { ...item, catalog_shortlisted: selected } : item));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось обновить shortlist.');
    } finally {
      setLoading(false);
    }
  };

  const moveLeadToStage = (leadId: string, stageValue: string, deferred: { deferredReason: string; deferredUntil: string }) => {
    void updateLeadStageOptimistic(leadId, stageValue, deferred);
  };

  const deferLeadFromCard = (lead: PartnershipLead, deferred: { deferredReason: string; deferredUntil: string }) => {
    void updateLeadStageOptimistic(lead.id, PIPELINE_POSTPONED, deferred);
  };

  if (controlScope?.kind === 'network') return <div className="space-y-4"><DashboardPageHeader title="Партнёрства сети" /><PartnershipResults scope={controlScope} openWork={id => { if (id) onControlScopeChange?.({ kind: 'business', id, name: businesses.find(business => business.id === id)?.name || id }); }} /></div>;
  if (!partnershipAccess.allowed && currentBusinessId) {
    return (
      <div className="space-y-6 pb-24">
        <DashboardPageHeader
          title="Партнёрства"
          description="Каталог и список кандидатов доступны бесплатно. Для сообщений нужен тариф «Привлечение»."
          actions={user?.is_superadmin === true && !user?.demo_mode ? (
            <Button variant="outline" className="min-h-11" asChild>
              <Link to="/dashboard/bazich?tab=prospecting">Лиды и рассылки LocalOS</Link>
            </Button>
          ) : null}
        />
        <section className="rounded-[24px] bg-white p-4 shadow-[0_0_0_1px_rgba(15,23,42,0.08)]">
          <label className="text-sm font-semibold text-slate-700">Название, категория или город<input ref={catalogQueryRef} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void loadLeads(query); }} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" /></label>
          <button type="button" onClick={() => void loadLeads(query)} className="mt-3 min-h-11 rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white transition-transform active:scale-[0.96]">Найти партнёров</button>
        </section>
        {error ? <div role="alert" className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-900">{error}</div> : null}
        {!loading && !error && items.length === 0 && (
          <section role="status" className="rounded-2xl border border-dashed border-border bg-background p-6">
            <h2 className="text-lg font-semibold">Партнёры пока не найдены</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {query.trim() ? 'Измените запрос или сбросьте поиск, чтобы посмотреть доступные публичные карточки.' : 'В бесплатном предпросмотре пока нет карточек. Попробуйте поиск по названию, категории или городу.'}
            </p>
            {query.trim() && <Button variant="outline" className="mt-4" onClick={() => { setQuery(''); void loadLeads(''); catalogQueryRef.current?.focus(); }}>Сбросить поиск</Button>}
          </section>
        )}
        {loading && items.length === 0 ? <div className="h-64 animate-pulse rounded-[28px] bg-slate-200/70" /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Каталог партнёров">{items.map((item) => <article key={item.id} className="rounded-[24px] bg-white p-5 shadow-[0_0_0_1px_rgba(15,23,42,0.08)]"><h2 className="text-balance text-lg font-semibold text-slate-950">{item.name || 'Локальный партнёр'}</h2><p className="mt-2 text-sm text-slate-500">{[item.category, item.city].filter(Boolean).join(' · ') || 'Категория уточняется'}</p>{item.rating ? <p className="mt-4 text-sm text-slate-600">Рейтинг <span className="tabular-nums font-semibold text-slate-950">{item.rating}</span>{item.reviews_count ? ` · ${item.reviews_count} отзывов` : ''}</p> : null}<button type="button" onClick={() => void toggleCatalogShortlist(item)} disabled={loading} className={`mt-5 min-h-11 w-full rounded-xl px-4 text-sm font-semibold transition-[background-color,color,transform] active:scale-[0.96] ${item.catalog_shortlisted ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-950 text-white'}`}>{item.catalog_shortlisted ? 'В shortlist' : 'Добавить в shortlist'}</button></article>)}</div>}
        <section className="rounded-[24px] bg-slate-950 p-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-6"><div><h2 className="text-balance text-xl font-semibold">Готовы написать выбранным партнёрам?</h2><p className="mt-2 text-pretty text-sm text-slate-300">LocalOS подготовит персональные сообщения и сохранит ручное подтверждение отправки.</p></div><Link to="/dashboard/profile?focus=subscription&tier=professional&return_to=%2Fdashboard%2Fpartnerships#subscription" className="mt-4 inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-slate-950 transition-transform active:scale-[0.96] sm:mt-0">Открыть «Привлечение»</Link></section>
      </div>
    );
  }

  const messageQueue = (
    <OutreachMessageQueue key={`${currentBusinessId}:${selectedSearchGroup}:${workspaceView}:${searchParams.get('campaign_id') || ''}:${sendRefreshVersion}`}
            onCountChange={workspaceView === 'queue' ? setCanonicalSendCount : setCanonicalLetterCount} searchTaskId={selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : null} businessId={currentBusinessId || undefined} scope="client_partnership" query="" channel="" status=""
            campaignId={searchParams.get('campaign_id')} presentation={workspaceView === 'drafts' ? 'letters' : 'send'}
            onChannelChange={() => {}} onStatusChange={() => {}} onOpenLead={(id) => setSelectedLeadId(id)} />
  );

  if (showDemoPartner && currentBusinessId) {
    return (
      <div className="space-y-6 pb-24" data-tour-target="partnership-workspace">

        <PartnershipWorkspaceOverview
          workspaceView={workspaceView}
          currentBusinessId={currentBusinessId}
          rawLeadCount={rawLeadCount}
          pipelineLeadCount={pipelineLeadCount}
          visibleDraftsCount={visibleDrafts.length + (canonicalLetterCount ?? 0)}
          sendCount={canonicalSendCount} visibleBatchesCount={visibleBatches.length}
          visibleReactionsCount={visibleReactions.length}
          onWorkspaceChange={(value) => changeWorkspace(value)}
        />
        <section
          className="grid gap-5 rounded-lg border border-emerald-200 bg-white p-5 shadow-sm md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
          data-tour-target="partnership-candidates"
          aria-labelledby="demo-partner-title"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="demo-partner-title" className="text-xl font-semibold text-slate-950">{partnershipCopy.demoPartnerName}</h2>
              <Badge variant="secondary">{partnershipCopy.demoPartnerBadge}</Badge>
              <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">{partnershipCopy.demoApproved}</Badge>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-700">{partnershipCopy.demoOfferTitle}</p>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{partnershipCopy.demoOfferBody}</p>
          </div>
          {demoRoomSlug ? (
            <Button asChild className="min-h-10 active:scale-[0.96]">
              <Link to="/demo/room">{partnershipCopy.demoOpenRoom}</Link>
            </Button>
          ) : null}
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-950">{partnershipCopy.demoExplanationTitle}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{partnershipCopy.demoExplanation}</p>
        </section>
      </div>
    );
  }


  return (
    <div className="space-y-6 pb-24" data-tour-target="partnership-workspace">

      <PartnershipWorkspaceOverview part="header"
        workspaceView={workspaceView}
        currentBusinessId={currentBusinessId}
        rawLeadCount={rawLeadCount}
        pipelineLeadCount={pipelineLeadCount}
        visibleDraftsCount={visibleDrafts.length + (canonicalLetterCount ?? 0)}
        sendCount={canonicalSendCount} visibleBatchesCount={visibleBatches.length}
        visibleReactionsCount={visibleReactions.length}
        onWorkspaceChange={(value) => changeWorkspace(value)}
      />


      {(searchTaskOptions.length > 0 || candidateSearchGroups.groups.length > 0) && <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <label className="text-sm font-medium text-slate-700">Группа компаний
          <select aria-label="Выбранный поиск партнёров" className="mt-1 block min-h-10 max-w-full rounded-md border border-input bg-background px-3 text-sm" value={selectedSearchGroup} onChange={(event) => changeSearchGroup(event.target.value)}>
            <option value="all">Все группы</option>
            {searchTaskOptions.map((group) => <option key={group.id} value={group.id}>{group.label} ({group.count})</option>)}
            {candidateSearchGroups.groups.filter((group) => !group.id.startsWith('task:')).map((group) => <option key={group.id} value={group.id}>{group.label} ({group.count})</option>)}
          </select>
        </label>
        <span className="text-sm text-muted-foreground">Загружено {items.length} из {leadTotalCount} записей</span>
        {items.length < leadTotalCount && <Button type="button" variant="outline" disabled={loading} onClick={() => void loadMoreSearchLeads()}>Загрузить ещё</Button>}
      </div>}

      {!showDemoPartner && <FunnelHint surface="partnerships" />}
      {currentBusinessId && <OutreachContinuation key={currentBusinessId} businessId={currentBusinessId} compact demoMode={Boolean(user?.demo_mode)} selectedTaskId={selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : undefined} onTasksChange={handleSearchTasksChange} onAccessChange={onOutreachAccessChange} onTaskConfirmed={(taskId) => changeSearchGroup(`task:${taskId}`)} />}

      {currentBusinessId && journeyActions.length ? <details><summary className="min-h-10 cursor-pointer py-2 text-sm text-muted-foreground">Требуют внимания · {journeyActions.length}</summary><section aria-label="Текущий шаг по партнёрствам" className="space-y-3">{journeyActions.slice(0, 2).map((action) => <JourneyActionCard key={action.id} action={action} businessId={currentBusinessId} onUpdated={() => void loadPartnershipJourneyActions()} />)}</section></details> : null}

      <PartnershipWorkspaceOverview part="navigation"
        workspaceView={workspaceView}
        currentBusinessId={currentBusinessId}
        rawLeadCount={rawLeadCount} companyCount={leadTotalCount}
        pipelineLeadCount={pipelineLeadCount}
        visibleDraftsCount={canManageOutreach ? undefined : canonicalLetterCount}
        sendCount={canonicalSendCount} visibleBatchesCount={canManageOutreach && workspaceView !== 'queue' ? visibleBatches.length : undefined}
        visibleReactionsCount={currentReplyCount}
        onWorkspaceChange={(value) => changeWorkspace(value)}
      />


      {canManageOutreach && currentBusinessId && workspaceView === 'queue' && selectedSearchGroup.startsWith('task:') && <PartnershipGroupLaunch businessId={currentBusinessId} collectionId={selectedSearchGroup.slice(5)} onLaunched={handleGroupLaunched} />}
      {canManageOutreach && currentBusinessId && !searchParams.get('campaign_id') && <PreparedPartnershipMessages key={`${currentBusinessId}:${selectedSearchGroup}`} businessId={currentBusinessId} showMessages={workspaceView === 'drafts'} searchTaskId={selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : undefined} />}


      {!currentBusinessId ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Сначала выберите бизнес в переключателе сверху.
        </div>
      ) : (
        <>
          {showDemoPartner ? (
            <section
              className="grid gap-5 rounded-lg border border-emerald-200 bg-white p-5 shadow-sm md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
              data-tour-target="partnership-candidates"
              aria-labelledby="demo-partner-title"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="demo-partner-title" className="text-xl font-semibold text-slate-950">
                    {demoPartner?.name || 'Ромашка'}
                  </h2>
                  <Badge variant="secondary">Партнёр</Badge>
                  <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                    Предложение утверждено
                  </Badge>
                </div>
                <p className="mt-2 text-sm font-medium text-slate-700">Совместный клиентский день</p>
                <p className="mt-2 line-clamp-3 max-w-3xl text-sm leading-6 text-slate-600">
                  {demoProposalText}
                </p>
              </div>
              {demoRoomSlug ? (
                <Button asChild className="min-h-10 active:scale-[0.96]">
                  <Link to="/demo/room">
                    Открыть цифровую комнату
                  </Link>
                </Button>
              ) : null}
            </section>
          ) : null}

          {workspaceView === 'overview' ? (
            <>
            <PartnershipResults scope={controlScope || { kind: 'business', id: currentBusinessId }} openWork={() => setWorkspaceView('pipeline')} />
            <details><summary className="min-h-11 cursor-pointer py-3">Работа с кандидатами и отправками</summary>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-950">Маршрут кампании</h2>
                    <p className="mt-1 max-w-2xl text-sm text-slate-500">
                      Двигайтесь по шагам: сначала собираем кандидатов, затем отбираем подходящих, проверяем письма, отправляем вручную и фиксируем ответы.
                    </p>
                  </div>
                  <Badge variant={loading ? 'secondary' : 'outline'}>
                    {loading ? 'Обновляем данные' : 'Ручная отправка'}
                  </Badge>
                </div>

                <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
                  {[
                    {
                      key: 'raw',
                      title: '1. Кандидаты',
                      count: rawLeadCount,
                      text: 'Найти или импортировать компании.',
                    },
                    {
                      key: 'pipeline',
                      title: '2. Отбор',
                      count: pipelineLeadCount,
                      text: 'Оставить подходящих и убрать лишних.',
                    },
                    {
                      key: 'drafts',
                      title: '3. Письма',
                      count: visibleDrafts.length + (canonicalLetterCount ?? 0),
                      text: 'Проверить первое письмо и КП.',
                    },
                    {
                      key: 'queue',
                      title: '4. Отправка',
                      count: visibleBatches.length,
                      text: 'Открыть письмо и отметить отправку.',
                    },
                    {
                      key: 'sent',
                      title: '5. Ответы',
                      count: visibleReactions.length,
                      text: 'Зафиксировать интерес, вопрос или отказ.',
                    },
                  ].map((step) => (
                    <button
                      key={step.key}
                      type="button"
                      onClick={() => setWorkspaceView(toPartnershipWorkspaceView(step.key))}
                      className="min-h-[140px] rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left transition hover:border-primary/30 hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex flex-wrap items-start gap-2">
                        <div className="min-w-0 flex-1 text-base font-semibold leading-tight text-slate-950">{step.title}</div>
                        <Badge className="shrink-0" variant="secondary">{step.count}</Badge>
                      </div>
                      <div className="mt-3 text-sm leading-relaxed text-slate-500">{step.text}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-950">Что делать сейчас</h2>
                <div className="mt-3 space-y-3 text-sm text-slate-600">
                  {rawLeadCount > 0 ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                      Есть новые кандидаты. Быстрее всего начать с вкладки «Кандидаты» и перевести подходящих в отбор.
                    </div>
                  ) : visibleDrafts.length > 0 ? (
                    <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3 text-sky-900">
                      Есть письма на проверку. Откройте вкладку «Письма», поправьте текст и утвердите отправку.
                    </div>
                  ) : visibleBatches.length > 0 ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                      Есть очередь отправки. Откройте письма через mailto, отправьте вручную и отметьте результат.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      Кампания спокойная. Добавьте кандидатов или посмотрите отчёт по прошлым касаниям.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => setWorkspaceView('raw')}>Добавить кандидатов</Button>
                    <Button size="sm" variant="outline" onClick={() => setWorkspaceView('pipeline')}>Открыть отбор</Button>
                    <Button size="sm" variant="outline" onClick={() => setWorkspaceView('analytics')}>Посмотреть отчёт</Button>
                  </div>
                </div>
              </div>
            </div>
            </details>
            </>
          ) : null}

          {workspaceView === 'raw' ? (
          <>
          <details><summary className="min-h-10 cursor-pointer py-2 text-sm">Добавить компании вручную или из файла</summary><PartnershipRawIntakeControls
            loading={loading}
            linksText={linksText}
            onLinksTextChange={setLinksText}
            onImportLinks={handleImportLinks}
            onRefreshLeads={() => void loadLeads()}
            importFileContent={importFileContent}
            importFileName={importFileName}
            importFileFormat={importFileFormat}
            importFileErrors={importFileErrors}
            onImportFilePick={(file) => void handleImportFilePick(file)}
            onImportFile={handleImportFile}
            onDownloadCsvTemplate={downloadPartnershipCsvTemplate}
            geoProvider={geoProvider}
            onGeoProviderChange={setGeoProvider}
            geoCity={geoCity}
            onGeoCityChange={setGeoCity}
            geoCategory={geoCategory}
            onGeoCategoryChange={setGeoCategory}
            geoQuery={geoQuery}
            onGeoQueryChange={setGeoQuery}
            geoRadiusKm={geoRadiusKm}
            onGeoRadiusKmChange={setGeoRadiusKm}
            geoLimit={geoLimit}
            onGeoLimitChange={setGeoLimit}
            onGeoSearch={handleGeoSearch}
            onResetGeoSearch={() => {
              setGeoProvider('google');
              setGeoCity('');
              setGeoCategory('');
              setGeoQuery('');
              setGeoRadiusKm('5');
              setGeoLimit('25');
            }}
          />
          </details>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Фильтр компаний">{[{id: 'all', label: 'Все'}, {id: 'suitable', label: 'Подходящие'}, {id: 'needs_decision', label: 'Нужно решение'}, {id: 'excluded', label: 'Исключённые'}].map(filter => <Button key={filter.id} variant={companyFilter === filter.id ? 'default' : 'outline'} aria-pressed={companyFilter === filter.id} onClick={() => { setCompanyFilter(filter.id); const next = new URLSearchParams(searchParams); next.set('company_filter', filter.id); setSearchParams(next, { replace: true }); }}>{filter.label}</Button>)}</div>
          <ProspectingIntakePanel
            title="Компании"
            description=""
            badges={[]}
          >
            {selectedTask && <Button asChild variant="brand" className="mb-3"><Link to={`/dashboard/operator?business_id=${encodeURIComponent(currentBusinessId || '')}&search_task_id=${encodeURIComponent(selectedTask.id)}&command=${encodeURIComponent('Подготовь письма для подходящих или выбранных компаний этого поиска')}`}>Подготовить письма</Link></Button>}
            <p className="mb-3 text-sm text-muted-foreground">Выбор для работы не заменяет проверку сведений.</p>
            {visibleRawLeads.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-muted-foreground">
                В этом фильтре пока нет компаний. Выберите «Все» или запустите новый поиск.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {visibleRawLeads.map((item) => (
                  <PartnershipLeadCard
                    key={item.id}
                    lead={item}
                    mode="raw"
                    compact
                    searchLabel={selectedTask ? taskLabel(selectedTask) : candidateSearchGroups.labels.get(candidateSearchGroups.leadGroup.get(item.id) || '')}
                    verification={selectedTask ? (() => {
                      const taskPosition = selectedTask.state?.lead_ids?.indexOf(item.id) ?? -1;
                      const workstreamId = String(taskPosition >= 0 ? selectedTask.state?.workstream_ids?.[taskPosition] || '' : '');
                      const qualification = selectedTask.state?.qualifications?.[workstreamId];
                      return {
                        criteria: selectedTask.config?.requirements !== undefined || selectedTask.config?.search_geography !== undefined ? [{ id: 'audience', label: selectedTask.config?.audience || 'Аудитория' }, { id: 'geography', label: `География: ${(selectedTask.config?.search_geography || []).join(', ')}` }, ...(selectedTask.config?.requirements || []).map((label, index) => ({ id: `requirement_${index}`, label }))].map(item => ({ ...qualification?.criteria?.[item.id], label: item.label })) : undefined,
                        country: qualification?.criteria?.country,
                        destination: qualification?.criteria?.destination,
                        contactVerified: Boolean(workstreamId && selectedTask.state?.verified_contact_workstream_ids?.includes(workstreamId)),
                      };
                    })() : undefined}
                    dragging={false}
                    loading={loading}
                    nextStage={getNextPipelineStage(item)}
                    deferredReasonInput={deferredReasonInput}
                    deferredUntilInput={deferredUntilInput}
                    stagePresentation={partnershipStagePresentation(item)}
                    auditPresentation={partnershipAuditPresentation(item)}
                    onMoveToPipeline={moveLeadToPipeline}
                    onMoveToStage={moveLeadToStage}
                    onOpenLead={setSelectedLeadId}
                    onDeferLead={deferLeadFromCard}
                  />
                ))}
              </div>
            )}
          </ProspectingIntakePanel>
          </>
          ) : null}

          {workspaceView === 'analytics' ? (
            <div className="space-y-3">
              {Object.values(insightErrors).filter(Boolean).length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950" role="status">
                  <span>{Object.values(insightErrors).filter(Boolean).join(' ')}</span>
                  <Button size="sm" variant="outline" onClick={() => void refreshInsightsData()} disabled={loading}>Повторить</Button>
                </div>
              ) : null}
            <OutreachStatistics businessId={currentBusinessId || undefined} />
            <details className="rounded-xl border bg-background p-4">
              <summary className="cursor-pointer text-sm font-medium">Прежние отчёты по этапам и источникам</summary>
              <p className="my-3 text-xs text-muted-foreground">Эти отчёты используют прежние статусы и загруженную часть списка. Для фактических отправок и ответов используйте статистику выше.</p>
            <PartnershipAnalyticsWorkspace
              loading={loading}
              health={health}
              pilotSummary={pilotSummary}
              bestSourceThisWeek={bestSourceThisWeek}
              ralphLoopPanel={(
                <Suspense
                  fallback={(
                    <div className="rounded-xl border bg-white p-4 text-sm text-muted-foreground">
                      Загружаем дополнительную аналитику обучения...
                    </div>
                  )}
                >
                  <RalphLoopAnalyticsPanel
                    loading={loading}
                    ralphLoop={ralphLoop}
                    onRefresh={() => void loadRalphLoop()}
                    onFocusBestSource={focusBestSourceLeads}
                    onMoveBestSourceToPilot={() => void moveBestSourceToPilot()}
                    onRunBestSourcePilotFlow={() => void runBestSourcePilotFlow()}
                    onPrepareBestSourceBatch={() => void prepareBestSourceBatch()}
                    hasBestSource={Boolean(bestSourceThisWeek)}
                  />
                </Suspense>
              )}
              outreachLearningPanel={<OutreachLearningInsights businessId={currentBusinessId} />}
              funnel={funnel}
              sourceQuality={sourceQuality}
              blockers={blockers}
              outcomes={outcomes}
              onExportWeeklyReview={exportWeeklyReview}
              onExportReport={(format) => void exportPartnershipReport(format)}
              onLoadHealth={() => void loadHealth()}
              onFocusBestSourceLeads={focusBestSourceLeads}
              onMoveBestSourceToPilot={() => void moveBestSourceToPilot()}
              onRunBestSourcePilotFlow={() => void runBestSourcePilotFlow()}
              onPrepareBestSourceBatch={() => void prepareBestSourceBatch()}
              onLoadFunnel={() => void loadFunnel()}
              onLoadSourceQuality={() => void loadSourceQuality()}
              onLoadBlockers={() => void loadBlockers()}
              onLoadOutcomes={() => void loadOutcomes()}
            />
            </details>
            </div>
          ) : null}

          {workspaceView === 'pipeline' ? (
          <>
          <div className="space-y-4">
            <PartnershipPipelineList
              query={query}
              onQueryChange={setQuery}
              stage={stage}
              onStageChange={setStage}
              stageOptions={STAGE_OPTIONS}
              pilotCohort={pilotCohort}
              onPilotCohortChange={(value) => setPilotCohort(toPilotCohort(value))}
              pilotCohortOptions={PILOT_COHORT_OPTIONS}
              leadView={leadView}
              onLeadViewChange={(value) => setLeadView(toLeadView(value))}
              leadViewOptions={LEAD_VIEW_OPTIONS}
              leadBucket={leadBucket}
              onLeadBucketChange={(value) => {
                setLeadBucket(value);
                if (value === 'deferred') setLeadView('all');
              }}
              loading={loading}
              itemsTotal={items.length}
              shortlistCount={items.filter((item) => String(item.partnership_stage || '').toLowerCase() === 'selected_for_outreach').length}
              deferredLeadsCount={deferredLeadsCount}
              overdueDeferredLeadsCount={overdueDeferredLeadsCount}
              preferredSourceLabel={preferredSourceFilter ? sourceLabel(preferredSourceFilter.source_kind, preferredSourceFilter.source_provider) : null}
              lastGeoSearchLeadCount={lastGeoSearchLeadCount}
              lastGeoSearchSourceLabel={sourceLabel(lastGeoSearchSourceSummary?.source_kind, lastGeoSearchSourceSummary?.source_provider)}
              lastGeoSearchMatchesBestSource={lastGeoSearchMatchesBestSource}
              lastGeoSearchStats={lastGeoSearchStats}
              lastGeoSearchFlowSummary={lastGeoSearchFlowSummary}
              selectedLeadIds={selectedLeadIds}
              visibleLeads={visibleLeads}
              selectedLeadId={selectedLeadId}
              activeLeadAction={activeLeadAction}
              bulkStage={bulkStage}
              onBulkStageChange={setBulkStage}
              bulkStageOptions={BULK_STAGE_OPTIONS}
              bulkChannel={bulkChannel}
              onBulkChannelChange={setBulkChannel}
              channelOptions={CHANNEL_OPTIONS}
              bulkPilotCohort={bulkPilotCohort}
              onBulkPilotCohortChange={setBulkPilotCohort}
              deferredReasonInput={deferredReasonInput}
              onDeferredReasonInputChange={setDeferredReasonInput}
              deferredUntilInput={deferredUntilInput}
              onDeferredUntilInputChange={setDeferredUntilInput}
              onRefreshLeads={() => void loadLeads()}
              onApplyBulkUpdate={applyBulkUpdate}
              onBulkDeferLeads={bulkDeferLeads}
              onBulkReturnDeferredLeads={bulkReturnDeferredLeads}
              onBulkReturnOverdueDeferredLeads={bulkReturnOverdueDeferredLeads}
              onBulkEnrichContacts={() => void bulkEnrichContacts()}
              onBulkMarkNotRelevant={bulkMarkNotRelevant}
              onNormalizeSelectedViaOpenClaw={normalizeSelectedViaOpenClaw}
              onToggleAllLeadSelection={toggleAllLeadSelection}
              onToggleLeadSelection={toggleLeadSelection}
              onRunParse={(leadId) => void runParse(leadId)}
              onEnrichContacts={(leadId) => void enrichContacts(leadId)}
              onRunAudit={(leadId) => void runAudit(leadId)}
              onRunMatch={(leadId) => void runMatch(leadId)}
              onOpenLead={setSelectedLeadId}
              onPrepareSalesRoom={(leadId, dataMode) => void prepareSalesRoom(leadId, dataMode)}
              onMarkManualContact={(leadId) => void markManualContact(leadId)}
              onSaveLeadBasics={(leadId, patch) => saveLeadBasics(leadId, patch)}
              onUpdateLeadStage={(leadId, stageValue, successMessage, deferred) => void updateLeadStage(leadId, stageValue, successMessage, deferred)}
              onDeleteLead={(leadId) => void deleteLead(leadId)}
              onClearLastGeoSearch={() => {
                setLeadView('all');
                setLastGeoSearchLeadIds([]);
                setSelectedLeadIds([]);
              }}
              onMoveLastGeoSearchToPilot={() => void moveLastGeoSearchToPilot()}
              onRunLastGeoSearchFlow={() => void runLastGeoSearchFlow()}
              onPrepareLastGeoSearchBatch={() => void prepareLastGeoSearchBatch()}
            />

            <details className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
              <summary className="cursor-pointer text-sm font-medium text-slate-700">
                Вид по этапам и диагностика
              </summary>
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">С аудитом: {pipelineSummary.withAudit}</Badge>
                  <Badge variant="secondary">Готово к контакту: {pipelineSummary.readyToContact}</Badge>
                  <Badge variant="secondary">Отложено: {pipelineSummary.deferred}</Badge>
                </div>
                <PartnershipPipelineBoard
                  columns={partnershipBoardColumns}
                  dropColumnId={dropColumnId}
                  draggingLeadId={draggingLeadId}
                  loading={loading}
                  deferredReasonInput={deferredReasonInput}
                  deferredUntilInput={deferredUntilInput}
                  getStagePresentation={partnershipStagePresentation}
                  getAuditPresentation={partnershipAuditPresentation}
                  getNextStage={getNextPipelineStage}
                  onColumnDragOver={handleColumnDragOver}
                  onColumnDragLeave={() => setDropColumnId(null)}
                  onColumnDrop={handleColumnDrop}
                  onLeadDragStart={handleLeadDragStart}
                  onLeadDragEnd={handleLeadDragEnd}
                  onMoveToPipeline={moveLeadToPipeline}
                  onMoveToStage={moveLeadToStage}
                  onOpenLead={setSelectedLeadId}
                  onDeferLead={deferLeadFromCard}
                />
              </div>
            </details>
          </div>
          </>
          ) : null}

          {(workspaceView === 'drafts' || workspaceView === 'queue') ? (
          <>
          {workspaceView === 'drafts' && canManageOutreach && !searchParams.get('campaign_id') ? (
            <details className="rounded-xl border border-border p-4">
              <summary className="min-h-10 cursor-pointer py-2 font-semibold">Журнал писем</summary>
              <p className="pb-3 text-sm text-muted-foreground">История обращений и их статусы доставки.</p>
              {messageQueue}
            </details>
          ) : messageQueue}
          {searchParams.get('campaign_id') && <Button variant="outline" onClick={() => { const next = new URLSearchParams(searchParams); next.delete('campaign_id'); setSearchParams(next); }}>Показать все письма</Button>}
          {canManageOutreach && workspaceView === 'drafts' && visibleDrafts.length > 0 && !searchParams.get('campaign_id') ? (
          <PartnershipDraftsSection
            drafts={visibleDrafts}
            selectedDraftIds={selectedDraftIds}
            draftView={draftView}
            draftViewOptions={DRAFT_VIEW_OPTIONS}
            loading={loading}
            onDraftViewChange={(value) => setDraftView(toDraftView(value))}
            onRefresh={() => void loadDrafts()}
            onBulkApprove={requestBulkDraftApproval}
            onBulkDelete={bulkDeleteDrafts}
            onToggleAll={toggleAllDraftSelection}
            onToggleDraft={toggleDraftSelection}
            onDraftTextChange={(draftId, value) =>
              setDrafts((prev) =>
                prev.map((item) => (item.id === draftId ? { ...item, approved_text: value } : item))
              )
            }
            onSaveDraft={(draftId, text) => void saveDraft(draftId, text)}
            onApproveDraft={(draftId, text) => void approveDraft(draftId, text)}
          />
          ) : null}

          {canManageOutreach && workspaceView === 'queue' && !searchParams.get('campaign_id') && !selectedSearchGroup.startsWith('task:') ? (
          <PartnershipQueueSection
            batches={visibleBatches}
            selectedQueueIds={selectedQueueIds}
            queueView={queueView}
            queueViewOptions={QUEUE_VIEW_OPTIONS}
            bulkQueueStatus={bulkQueueStatus}
            queueReadyDraftsCount={queueReadyDrafts.length}
            loading={loading}
            sendQueueBusy={sendQueueBusy}
            outcomeOptions={OUTCOME_OPTIONS}
            onQueueViewChange={(value) => setQueueView(toQueueView(value))}
            onRefresh={() => void loadBatches()}
            onCreateBatch={createBatch}
            onBulkQueueStatusChange={setBulkQueueStatus}
            onBulkUpdateDelivery={bulkUpdateQueueDelivery}
            onBulkDeleteQueueItems={bulkDeleteQueueItems}
            onToggleAll={toggleAllQueueSelection}
            onToggleQueueItem={toggleQueueSelection}
            onApproveBatch={(batchId) => void approveBatch(batchId)}
            onRecordReaction={(queueId, outcome) => void recordReaction(queueId, outcome)}
          />
          ) : null}
          </>
          ) : null}

          {workspaceView === 'sent' && (
            <OutreachMessageQueue key={`${currentBusinessId}:${selectedSearchGroup}:replies`}
              businessId={currentBusinessId} searchTaskId={selectedSearchGroup.startsWith('task:') ? selectedSearchGroup.slice(5) : null}
              campaignId={searchParams.get('campaign_id')} scope="client_partnership" query="" channel="" status=""
              presentation="replies" onCountChange={reportReplyCount}
              onChannelChange={() => {}} onStatusChange={() => {}} onOpenLead={setSelectedLeadId} />
          )}
          {canManageOutreach && workspaceView === 'sent' ? (
          <details><summary className="min-h-10 cursor-pointer py-2 text-sm text-muted-foreground">Ранее зафиксированные результаты касаний</summary>
          <PartnershipSentSection
            reactions={visibleReactions}
            reactionView={reactionView}
            reactionViewOptions={REACTION_VIEW_OPTIONS}
            loading={loading}
            reactionBusy={reactionBusy}
            outcomeOptions={OUTCOME_OPTIONS}
            onReactionViewChange={(value) => setReactionView(toReactionView(value))}
            onRefresh={() => void loadBatches()}
            onConfirmReaction={(reactionId, outcome) => void confirmReaction(reactionId, outcome)}
          />
          </details>
          ) : null}

          {selectedLead ? (
            <Suspense
              fallback={
                <div className="fixed inset-0 z-50 bg-black/25 backdrop-blur-sm">
                  <div className="absolute inset-y-0 right-0 w-full max-w-3xl overflow-y-auto border-l border-border bg-background shadow-2xl">
                    <div className="px-5 py-5 text-sm text-muted-foreground">Загружаем карточку партнёрского лида...</div>
                  </div>
                </div>
              }
            >
              <PartnershipLeadDetailDrawer
                selectedLead={selectedLead}
                selectedLeadFlowStatus={selectedLeadFlowStatus}
                stagePresentation={partnershipStagePresentation(selectedLead)}
                auditPresentation={partnershipAuditPresentation(selectedLead)}
                onClose={() => setSelectedLeadId(null)}
                auditData={auditData}
                matchData={matchData || selectedLead.match_summary_json || null}
                draftText={draftText}
                selectedLeadLogo={selectedLeadLogo}
                selectedLeadPhotos={selectedLeadPhotos}
                leadEdit={leadEdit}
                setLeadEdit={setLeadEdit}
                loading={loading}
                onSaveLeadContacts={() => void saveLeadContacts()}
                onManualContactSaved={() => refreshAllPartnershipData()}
                onPrepareSalesRoom={(dataMode) => void prepareSalesRoom(selectedLead.id, dataMode)}
                onSenderProfileChanged={handleSenderProfileChanged}
                currentBusinessId={currentBusinessId}
                pilotCohortOptions={PILOT_COHORT_OPTIONS.filter((option) => option.value !== 'all')}
                onPilotCohortChange={async (value) => {
                  if (!currentBusinessId || !selectedLead) return;
                  try {
                    setLoading(true);
                    setError(null);
                    await patchPartnershipLead(currentBusinessId, selectedLead.id, { pilot_cohort: value });
                    setMessage(`Когорта обновлена: ${value}`);
                    await loadLeads();
                    await loadRalphLoop();
                  } catch (error: unknown) {
                    const message = error instanceof Error ? error.message : 'Не удалось обновить когорту';
                    setError(message);
                  } finally {
                    setLoading(false);
                  }
                }}
              />
            </Suspense>
          ) : null}

          {workspaceView === 'pipeline' ? (
            <PartnershipPipelineBulkBar
              selectedCount={selectedLeadIds.length}
              loading={loading}
              canApplyStageOrChannel={Boolean(bulkStage || bulkChannel)}
              onBulkRunParse={bulkRunParse}
              onBulkEnrichContacts={() => void bulkEnrichContacts()}
              onBulkRunMatch={bulkRunMatch}
              onApplyBulkUpdate={applyBulkUpdate}
              onNormalizeSelectedViaOpenClaw={normalizeSelectedViaOpenClaw}
              onBulkPrepareCommercialOffers={bulkPrepareCommercialOffers}
              onBulkDeleteLeads={bulkDeleteLeads}
            />
          ) : null}
        </>
      )}

      <Dialog open={Boolean(draftApprovalReview)} onOpenChange={(open) => { if (!open) setDraftApprovalReview(null); }}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Проверить письма перед утверждением</DialogTitle>
            <DialogDescription>
              Утверждение подготовит письма к ручной отправке. Ничего не будет отправлено автоматически.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm font-medium text-slate-700">Выбрано: {draftApprovalReview?.length || 0}</div>
            {draftApprovalReview?.map((draft) => (
              <article key={draft.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <div className="font-semibold text-slate-950">{draft.leadName}</div>
                <div className="mt-1 text-slate-600">Получатель: {draft.recipient} · Канал: {draft.channel}</div>
                <div className="text-slate-600">Отправитель: {draft.sender} · Время: {draft.schedule}</div>
                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-slate-800">{draft.text}</p>
              </article>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraftApprovalReview(null)} disabled={loading}>Вернуться к редактированию</Button>
            <Button onClick={() => void bulkApproveDrafts()} disabled={loading || !draftApprovalReview?.length}>Утвердить для ручной отправки</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
};
