import { calendarDeleteCopy } from '@/i18n/calendarDeleteCopy';
import { calendarGenerationCopy } from '@/i18n/calendarGenerationCopy';
import { calendarCardCopy, calendarEmptyCopy, calendarMoveCopy, contentLoadFailure } from '@/i18n/calendarCardCopy';
import { draftAlternativesCopy } from '@/i18n/draftAlternativesCopy';
import { draftFactsCopy } from '@/i18n/draftFactsCopy';
import { draftEditorCopy, draftGenerationCopy } from '@/i18n/draftGenerationCopy';
import { publicationDetailsPrompt, publicationDrawerCopy } from '@/i18n/publicationDrawerCopy';
import { publicationApprovalFeedback, publicationQueueFeedback, publicationScheduleCopy, publicationScheduleHelp } from '@/i18n/publicationScheduleCopy';
import { publicationSaveCopy, publicationVariantCopy, publicationVariantFeedback } from '@/i18n/publicationVariantCopy';
import { publicationNextActionCopy } from '@/i18n/publicationNextActionCopy';
import { publicationChannelStatus, publicationChannelSummary, publicationDetailsCopy, publicationHandoffCopy, publicationPhotoActionCopy } from '@/i18n/publicationDetailsCopy';
import { platformTextCopy } from '@/i18n/platformTextCopy';
import { publicationConfirmationCopy, publicationFailureCopy } from '@/i18n/publicationConfirmationCopy';
import { publicationResultCopy } from '@/i18n/publicationResultCopy';
import { manualPlacementCopy, manualPreparationCopy } from '@/i18n/manualPlacementCopy';
import { contentPhotoCopyFeedback, contentPhotoRecommendationCopy, localizeContentPhotoHints } from '@/i18n/contentPhotoRecommendationCopy';
import { contentPhotoPickerCopy } from '@/i18n/contentPhotoPickerCopy';
import { contentMediaActionCopy } from '@/i18n/contentMediaActionCopy';
import { contentMediaLibraryCopy } from '@/i18n/contentMediaLibraryCopy';
import { contentPhotoCategoryLabel } from '@/i18n/contentPhotoCategoryCopy';
import { contentPlanCreateCopy } from '@/i18n/contentPlanCreateCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { DiskImportPanel } from '@/components/DiskImportPanel';
import { ExternalDriveVideos } from '@/components/ExternalDriveVideos';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { AnimatePresence, motion, type Transition } from 'framer-motion';
import {
	AlertCircle,
	CalendarDays,
	Check,
	CheckCircle2,
	ChevronDown,
	Clock3,
	Copy,
	Download,
	Eye,
	FileText,
  GripVertical,
	ImageIcon,
	Lightbulb,
	Loader2,
	MessageCircleQuestion,
	MapPinned,
	MessageCircle,
	MessagesSquare,
	Plus,
	Send,
	Sparkles,
	Star,
	Trash2,
	Upload,
	Users,
	Wand2,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';

import { AudienceInsights } from '@/components/AudienceInsights';
import { PublicationReconciliation } from '@/components/content-plan/PublicationReconciliation';
import { ContentReferences } from '@/components/content-plan/ContentReferences';
import { ContentPersonalization } from '@/components/content-plan/ContentPersonalization';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { API_URL } from '@/config/api';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { fillContentCalendarTemplate, getContentCalendarCopy, getDemoContentCalendarThemes, localizeContentCalendarStatus } from '@/i18n/contentCalendarCopy';
import { getContentWorkspaceControlsCopy, getContentWorkspaceCopy } from '@/i18n/contentWorkspaceCopy';
import { newAuth } from '@/lib/auth_new';
import { cn } from '@/lib/utils';
import { DemoContentPlanPage } from './demo/DemoContentPlanPage';
import { localizeDemoBusinessName } from './operatorPageCopy';

type DashboardBusiness = {
  id: string;
  name?: string;
};

type DashboardOutletContext = {
  currentBusinessId?: string | null;
  currentBusiness?: DashboardBusiness | null;
  demoMode?: boolean;
};

type ScopeOption = {
  scope_type: string;
  scope_target_id: string;
  label: string;
  is_current?: boolean;
};

type ContentPlanContext = {
  scope?: {
    scope_options?: ScopeOption[];
  };
  subscription?: {
    allowed_horizons?: number[];
    tier?: string;
  };
};

type PlanItem = {
  id: string;
  version?: string;
  business_id?: string;
  scheduled_for?: string;
  theme?: string;
  goal?: string;
  draft_text?: string;
  status?: string;
  updated_at?: string;
  content_type?: string;
  metadata_json?: {
    generation_source?: string;
    selected_channels?: string[];
    brief_answers?: Record<string, string>;
    content_brief_v1?: ContentBrief;
    content_generation_v2?: {
      selected_variant_id?: string;
      variants?: GenerationAlternative[];
    };
  };
};

type ContentSource = { id?: string; label?: string; fact?: string; type?: string };
type ContentBrief = {
  event?: string;
  confirmed_details?: string[];
  audience?: string;
  main_idea?: string;
  expected_action?: string;
  complete?: boolean;
  missing_fields?: string[];
  questions?: string[];
  sources?: ContentSource[];
};
type GenerationAlternative = { id?: string; angle?: string; text?: string; score?: number; quality_passed?: boolean };
type GenerationDetails = {
  status?: 'generated' | 'alternatives_ready' | 'needs_context' | 'failed';
  message?: string;
  source?: string;
  action?: {
    type?: string;
    label?: string;
    target?: string;
  };
  missing_fields?: string[];
  questions?: string[];
  brief?: ContentBrief;
  sources?: ContentSource[];
  alternatives?: GenerationAlternative[];
};
type PlanPayload = {
  id: string;
  title?: string;
  plan_status?: string;
  period_days?: number;
  scope_type?: string;
  scope_target_id?: string;
  period_start?: string;
  period_end?: string;
  items?: PlanItem[];
  items_count?: number;
  needs_draft_count?: number;
  ready_count?: number;
  generated_plan_json?: {
    selected_channels?: string[];
    meta?: {
      selected_channels?: string[];
    };
  };
};

type SocialPost = {
  id: string;
  updated_at?: string;
  content_plan_item_id?: string;
  platform?: string;
  platform_label?: string;
  status?: string;
  scheduled_for?: string;
  published_at?: string;
  platform_text?: string;
  base_text?: string;
  last_error?: string;
  publish_mode?: string;
  external_account_id?: string;
  provider_post_id?: string;
  provider_post_url?: string;
  views?: number;
  reach?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  inquiries?: number;
  leads?: number;
  metadata_json?: {
    variant_source?: 'ai' | 'deterministic' | 'manual';
    variant_status?: 'current' | 'stale' | 'failed';
    manually_edited?: boolean;
    platform_rules_version?: string;
    adaptation_error?: string;
    quality_passed?: boolean;
    quality_issues?: string[];
    quality_issue_codes?: string[];
    quality_rules_version?: string;
    quality_text_hash?: string;
    staff_handoff?: {
      telegram_deliveries?: Record<string, {
        sent_at?: string;
        parts?: Record<string, { status?: string }>;
      }>;
    };
    platform_rule_readiness?: {
      label?: string;
      message?: string;
      action_label?: string;
      severity?: string;
      status?: string;
    };
    queue_preflight_action_label?: string;
    queue_preflight_message_ru?: string;
    manual_publish_handoff?: {
      target_url?: string;
      copy_ready_text?: string;
    };
    supervised_publish?: {
      target_url?: string;
      copy_ready_text?: string;
    };
  };
};

type SocialSummary = {
  total?: number;
  needs_review?: number;
  scheduled?: number;
  needs_supervised_publish?: number;
  needs_manual_publish?: number;
  published?: number;
  failed?: number;
};

type PhotoAsset = {
  id?: string;
  source?: string;
  original_url?: string;
  category?: string;
  quality_score?: number;
  freshness_score?: number;
  orientation?: string;
  suitable_platforms?: string[];
  analysis_status?: string;
  analysis_error?: string;
  last_used_at?: string;
  metadata_json?: Record<string, unknown>;
  why?: string;
};

type MediaCoverage = {
  coverage_percent?: number;
  missing_text?: string;
  total_assets?: number;
  missing?: { key?: string; label?: string }[];
};

type PhotoAnalysisQuota = {
  network_id?: string;
  granted_analyses?: number;
  consumed_analyses?: number;
  reserved_analyses?: number;
  remaining_analyses?: number;
};

type PhotoAnalysisResult = {
  success?: boolean;
  status?: string;
  charged_credits?: number;
  billing_source?: string;
  photo_quota?: PhotoAnalysisQuota | null;
};

type MediaRecommendation = {
  status?: string;
  title?: string;
  message?: string;
  selection_source?: string;
  selected_asset?: PhotoAsset | null;
  selected_assets?: PhotoAsset[];
  alternatives?: PhotoAsset[];
  coverage?: MediaCoverage;
  platform_hints?: string[];
};

type CalendarView = 'month' | 'week' | 'list';
type ContentSection = 'calendar' | 'media' | 'audience';
type MediaFilter = 'all' | 'maps' | 'posts' | 'weak';
type ModalStep = 'setup' | 'preview';

type CreatePlanDraft = {
  goal: string;
  frequency: string;
  periodDays: number;
  contentTypes: Record<string, boolean>;
  channels: Record<string, boolean>;
};

const CONTENT_VIEW_STORAGE_KEY = 'localos_content_view_v1';
const CONTENT_SECTION_STORAGE_KEY = 'localos_content_section_v1';
const PLAN_GENERATION_MIN_DURATION_MS = 6500;
const DEFAULT_PLAN_PERIODS = [30];

const russianCountLabel = (value: number, forms: [string, string, string]) => {
  const absoluteValue = Math.abs(value);
  const lastTwoDigits = absoluteValue % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return forms[2];
  const lastDigit = absoluteValue % 10;
  if (lastDigit === 1) return forms[0];
  if (lastDigit >= 2 && lastDigit <= 4) return forms[1];
  return forms[2];
};

class MediaUploadError extends Error {
  constructor(readonly kind: 'tooLarge' | 'rejected' | 'storage') {
    super(kind);
  }
}

const isInsufficientPhotoCreditsError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error || '');
  const normalized = message.trim().toLowerCase();
  return normalized.includes('недостаточно кредитов') || normalized.includes('insufficient credit');
};

const isTemporaryPhotoStorageError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error || '');
  const normalized = message.trim().toLowerCase();
  return normalized.includes('read timeout')
    || normalized.includes('connect timeout')
    || normalized.includes('timed out')
    || normalized.includes('timeout on endpoint url');
};

const waitForPhotoUploadRetry = (attempt: number) => new Promise<void>((resolve) => {
  window.setTimeout(resolve, 250 * attempt);
});

const CHANNELS = [
  { key: 'yandex_maps', label: 'Яндекс', mode: 'controlled' },
  { key: 'google_business', label: 'Google', mode: 'api' },
  { key: 'telegram', label: 'Telegram', mode: 'api' },
  { key: 'vk', label: 'VK', mode: 'api' },
  { key: 'max', label: 'MAX', mode: 'controlled' },
  { key: 'instagram', label: 'Instagram', mode: 'api' },
  { key: 'facebook', label: 'Facebook', mode: 'api' },
];

const DEFAULT_CREATE_DRAFT: CreatePlanDraft = {
  goal: 'leads',
  frequency: 'standard',
  periodDays: 30,
  contentTypes: {
    news: true,
    promos: true,
    faq: true,
    reviews: true,
    cases: true,
    stories: true,
    seasonal: true,
    reminders: false,
  },
  channels: {
    yandex_maps: true,
    google_business: true,
    telegram: true,
    vk: true,
    max: false,
    instagram: true,
    facebook: true,
  },
};

const CONTENT_FREQUENCY_PER_WEEK: Record<string, number> = {
  light: 2,
  standard: 3,
  active: 7,
};

const plannedPublicationCount = (periodDays: number, frequency: string) => {
  const publicationsPerWeek = CONTENT_FREQUENCY_PER_WEEK[frequency] || CONTENT_FREQUENCY_PER_WEEK.standard;
  return Math.max(4, Math.round(periodDays / 7 * publicationsPerWeek));
};

const buildChannelSelection = (selectedChannels?: string[]) => {
  const selected = new Set((selectedChannels || []).map((value) => String(value || '').trim()).filter(Boolean));
  return CHANNELS.reduce<Record<string, boolean>>((result, channel) => {
    result[channel.key] = selected.size === 0 ? channel.key !== 'max' : selected.has(channel.key);
    return result;
  }, {});
};

const selectedChannelsFromPlan = (plan?: PlanPayload | null) => {
  const direct = plan?.generated_plan_json?.selected_channels;
  const nested = plan?.generated_plan_json?.meta?.selected_channels;
  const channels = Array.isArray(direct) ? direct : Array.isArray(nested) ? nested : [];
  return channels.map((value) => String(value || '').trim()).filter(Boolean);
};

const selectedChannelsFromItem = (item?: PlanItem | null) => {
  const channels = item?.metadata_json?.selected_channels;
  if (!Array.isArray(channels)) return [];
  const allowedChannels = new Set(CHANNELS.map((channel) => channel.key));
  return channels
    .map((value) => String(value || '').trim())
    .filter((value, index, values) => allowedChannels.has(value) && values.indexOf(value) === index);
};

const selectedChannelKeys = (selection: Record<string, boolean>) => (
  CHANNELS.filter((channel) => Boolean(selection[channel.key])).map((channel) => channel.key)
);

const sameSelectedChannels = (left: string[], right: string[]) => (
  left.length === right.length && left.every((channel) => right.includes(channel))
);

const summarizeSocialPosts = (posts: SocialPost[]): SocialSummary => ({
  total: posts.length,
  needs_review: posts.filter((post) => post.status === 'needs_review').length,
  scheduled: posts.filter((post) => post.status === 'queued' || post.status === 'publishing').length,
  needs_supervised_publish: posts.filter((post) => post.status === 'needs_supervised_publish').length,
  needs_manual_publish: posts.filter((post) => post.status === 'needs_manual_publish').length,
  published: posts.filter((post) => post.status === 'published').length,
  failed: posts.filter((post) => post.status === 'failed').length,
});

const resolveItemSelectedChannels = (item: PlanItem | null, posts: SocialPost[], plan: PlanPayload | null) => {
  const itemChannels = selectedChannelsFromItem(item);
  if (itemChannels.length > 0) return itemChannels;
  const postChannels = CHANNELS
    .map((channel) => channel.key)
    .filter((channel) => posts.some((post) => String(post.platform || '').trim() === channel));
  if (postChannels.length > 0) return postChannels;
  return selectedChannelsFromPlan(plan);
};

const normalizeIsoDate = (value?: string) => {
  const rawValue = String(value || '').trim();
  if (!rawValue) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(rawValue)) return rawValue.slice(0, 10);
  const parsed = new Date(rawValue);
  return Number.isNaN(parsed.getTime()) ? '' : toIsoDate(parsed);
};

const DATE_LOCALES = { ru: 'ru-RU', en: 'en-US', fr: 'fr-FR', es: 'es-ES', el: 'el-GR', de: 'de-DE', th: 'th-TH', ar: 'ar', ha: 'ha-NG', tr: 'tr-TR', hy: 'hy-AM',
kk: 'kk-KZ', };

const formatDate = (value: string | undefined, language: keyof typeof DATE_LOCALES = 'ru') => {
  if (!value) return '';
  const normalized = normalizeIsoDate(value);
  const date = normalized ? new Date(`${normalized}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(DATE_LOCALES[language], { day: 'numeric', month: 'short' }).format(date);
};

const toIsoDate = (date: Date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getMonthDays = (anchor: Date) => {
  const firstDay = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = new Date(firstDay);
  const dayOffset = (firstDay.getDay() + 6) % 7;
  start.setDate(firstDay.getDate() - dayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
};

const getWeekDays = (anchor: Date) => {
  const start = new Date(anchor);
  const dayOffset = (anchor.getDay() + 6) % 7;
  start.setDate(anchor.getDate() - dayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
};

const getItemDateKey = (item: PlanItem) => normalizeIsoDate(item.scheduled_for);

const itemGenerationSource = (item?: PlanItem | null) => String(item?.metadata_json?.generation_source || '').trim();

const itemHasText = (item: PlanItem) => String(item.draft_text || '').trim().length > 0;

const itemHasUsableText = (item: PlanItem) => itemHasText(item) && itemGenerationSource(item) !== 'fallback';

const getPostStatusLabel = (status?: string) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'published') return 'Опубликовано';
  if (normalized === 'publishing') return 'Проверить результат отправки';
  if (normalized === 'queued') return 'Запланировано';
  if (normalized === 'approved') return 'Утверждено';
  if (normalized === 'needs_review') return 'Нужно проверить';
  if (normalized === 'needs_supervised_publish') return 'Нужно разместить';
  if (normalized === 'needs_manual_publish') return 'Нужно разместить';
  if (normalized === 'failed') return 'Не удалось';
  return 'Черновик';
};

const getPostNextAction = (post: SocialPost) => {
  const normalized = String(post.status || '').toLowerCase();
  if (normalized === 'needs_review') return 'Проверьте текст и нажмите «Утвердить».';
  if (normalized === 'approved') return 'Можно поставить в расписание.';
  if (normalized === 'queued') return 'Ждёт своей даты.';
  if (normalized === 'publishing') return 'Результат отправки ещё не подтверждён. Проверьте площадку; не отправляйте повторно.';
  if (normalized === 'published') return 'Публикация вышла.';
  if (normalized === 'needs_supervised_publish') return 'Откройте контролируемое размещение.';
  if (normalized === 'needs_manual_publish') return 'Нужно разместить вручную.';
  if (normalized === 'failed') return post.last_error || 'Нужно обновить подключение или попробовать снова.';
  return 'Сначала проверьте текст.';
};

const getChannelStatusLabel = (status?: string) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'approved') return 'Текст готов';
  return getPostStatusLabel(status);
};

const postNeedsEditorialRewrite = (post: SocialPost) => (
  String(post.metadata_json?.variant_status || '').toLowerCase() === 'failed'
  || post.metadata_json?.quality_passed === false
);

const getPostQualityIssueText = (post: SocialPost) => (
  (post.metadata_json?.quality_issues || []).filter(Boolean).join(' · ')
);

const getHandoffLabel = (post: SocialPost, language: keyof typeof publicationHandoffCopy) => {
  const [, verify, failed, sent, pending] = publicationHandoffCopy[language];
  const deliveries = post.metadata_json?.staff_handoff?.telegram_deliveries;
  const receipts = Object.values(deliveries || {});
  const partStates = receipts.flatMap((receipt) => Object.values(receipt.parts || {}).map((part) => String(part.status || '')));
  if (partStates.some((status) => status === 'attempting' || status === 'uncertain')) return verify;
  if (partStates.some((status) => status === 'not_sent')) return failed;
  if (receipts.some((receipt) => Boolean(receipt.sent_at))) return sent;
  if (partStates.some((status) => status === 'sent')) return verify;
  return pending;
};

const getLocalizedChannelNextAction = (post: SocialPost, language: keyof typeof publicationNextActionCopy) => {
  if (language === 'ru') return getChannelNextAction(post);
  const copy = publicationNextActionCopy[language];
  const status = String(post.status || '').toLowerCase();
  const variant = String(post.metadata_json?.variant_status || '').toLowerCase();
  const source = String(post.metadata_json?.variant_source || '').toLowerCase();
  if (status === 'publishing') return copy[3];
  if (postNeedsEditorialRewrite(post)) return copy[8];
  if (variant === 'stale') return copy[9];
  if (getPostPlatformReadiness(post)?.message) return publicationChannelStatus[language][7];
  if (status === 'needs_review') return source === 'ai' ? copy[10] : source === 'deterministic' ? copy[11] : copy[0];
  if (status === 'approved') return copy[1];
  if (status === 'queued') return copy[2];
  if (status === 'published') return copy[4];
  if (status === 'needs_manual_publish' || status === 'needs_supervised_publish') return copy[5];
  if (status === 'failed') return copy[6];
  return copy[7];
};

const getChannelNextAction = (post: SocialPost) => {
  if (String(post.status || '').toLowerCase() === 'publishing') return getPostNextAction(post);
  const variantStatus = String(post.metadata_json?.variant_status || '').toLowerCase();
  const variantSource = String(post.metadata_json?.variant_source || '').toLowerCase();
  if (postNeedsEditorialRewrite(post)) {
    return getPostQualityIssueText(post) || 'Текст не прошёл редакционную проверку. Исправьте его вручную или подготовьте заново.';
  }
  if (variantStatus === 'stale') return 'Общий текст изменился. Проверьте сохранённую версию этого канала.';
  const readiness = getPostPlatformReadiness(post);
  if (readiness?.message) return readiness.message;
  const normalized = String(post.status || '').toLowerCase();
  if (normalized === 'needs_review' && variantSource === 'ai') return 'Текст адаптирован для этой площадки. Проверьте его перед подтверждением.';
  if (normalized === 'needs_review' && variantSource === 'deterministic') return 'Проверьте версию: автоматическая адаптация была недоступна.';
  if (normalized === 'approved') return 'Можно планировать. Подключение проверим перед публикацией.';
  if (normalized === 'queued') return 'Запланировано. Если канал не подключён, появится понятный шаг.';
  return getPostNextAction(post);
};

const getPostPlatformReadiness = (post: SocialPost) => {
  const metadata = post.metadata_json || {};
  const readiness = metadata.platform_rule_readiness;
  if (readiness && typeof readiness === 'object') return readiness;
  const message = String(metadata.queue_preflight_message_ru || '').trim();
  const actionLabel = String(metadata.queue_preflight_action_label || '').trim();
  if (message || actionLabel) {
    return {
      label: actionLabel || 'Что сделать',
      message,
      action_label: actionLabel,
      severity: 'blocking',
    };
  }
  return null;
};

const getChannelStatusDisplay = (post: SocialPost, language: keyof typeof publicationChannelStatus) => {
  const status = publicationChannelStatus[language];
  const summary = publicationChannelSummary[language];
  const normalized = String(post.status || '').toLowerCase();
  if (normalized === 'publishing') return language === 'ru' ? getPostStatusLabel(post.status) : summary[0];
  const variantStatus = String(post.metadata_json?.variant_status || '').toLowerCase();
  const variantSource = String(post.metadata_json?.variant_source || '').toLowerCase();
  if (postNeedsEditorialRewrite(post)) return summary[1];
  if (variantStatus === 'stale') return status[5];
  const readiness = getPostPlatformReadiness(post);
  if (readiness?.label && !['queued', 'published'].includes(normalized)) return language === 'ru' ? readiness.label : status[7];
  if (normalized === 'needs_review' && variantSource) return status[6];
  if (normalized === 'published') return status[0];
  if (normalized === 'queued') return status[1];
  if (normalized === 'needs_supervised_publish' || normalized === 'needs_manual_publish') return status[2];
  if (normalized === 'failed') return status[3];
  if (normalized === 'needs_review') return summary[2];
  if (normalized === 'approved') return summary[3];
  return status[4];
};

const getPrimaryBlockedPostMessage = (posts: SocialPost[]) => {
  const blockedPost = posts.find((post) => isAutomaticSendBlockedStatus(post.status) || isPlatformRuleBlocked(post));
  if (!blockedPost) return '';
  const readiness = getPostPlatformReadiness(blockedPost);
  if (readiness?.message) return readiness.message;
  return String(blockedPost.last_error || '').trim();
};

const isAutomaticSendBlockedStatus = (status?: string) => {
  const normalized = String(status || '').toLowerCase();
  return normalized === 'needs_manual_publish' || normalized === 'failed';
};

const isPlatformRuleBlocked = (post: SocialPost) => {
  const readiness = getPostPlatformReadiness(post);
  return Boolean(readiness && String(readiness.severity || '').toLowerCase() === 'blocking');
};

const isQueuedOrHandledStatus = (status?: string) => {
  const normalized = String(status || '').toLowerCase();
  return normalized === 'queued' || normalized === 'needs_supervised_publish' || normalized === 'published';
};

const hasApprovedSelectedChannels = (item: PlanItem, posts: SocialPost[], plan: PlanPayload | null) => {
  const itemChannels = selectedChannelsFromItem(item);
  const planChannels = selectedChannelsFromPlan(plan);
  const selected = itemChannels.length > 0 ? itemChannels : planChannels.length > 0 ? planChannels : posts.map((post) => post.platform);
  return selected.length > 0 && selected.every((platform) => posts.some((post) => post.platform === platform
    && ['approved', 'published'].includes(String(post.status || '').toLowerCase())));
};

const getItemStatusLabel = (item: PlanItem, posts: SocialPost[], plan: PlanPayload | null) => {
  if (posts.some((post) => String(post.status || '').toLowerCase() === 'publishing')) return 'Проверить результат отправки';
  if (posts.some((post) => String(post.status || '') === 'failed')) return 'Не удалось';
  if (posts.some((post) => String(post.status || '') === 'needs_supervised_publish' || String(post.status || '') === 'needs_manual_publish')) {
    return 'Нужно разместить';
  }
  if (posts.some((post) => String(post.status || '') === 'needs_review')) return 'Нужно проверить';
  if (posts.some((post) => String(post.status || '') === 'queued')) return 'Запланировано';
  if (posts.length > 0 && posts.every((post) => String(post.status || '') === 'published')) return 'Опубликовано';
  if (hasApprovedSelectedChannels(item, posts, plan)) return 'Утверждено';
  if (itemHasUsableText(item)) return 'Нужно проверить';
  return 'Черновик';
};

const getCalendarItemState = (item: PlanItem, posts: SocialPost[], plan: PlanPayload | null) => {
  const statuses = posts.map((post) => String(post.status || '').toLowerCase());
  if (statuses.includes('publishing')) {
    return { status: 'Проверить результат отправки', action: 'Проверить площадку' };
  }
  if (statuses.includes('failed')) {
    return { status: 'Не удалось', action: 'Исправить' };
  }
  if (statuses.includes('needs_supervised_publish') || statuses.includes('needs_manual_publish')) {
    return { status: 'Текст утверждён', action: 'Нужно разместить' };
  }
  if (statuses.includes('queued')) {
    return { status: 'Запланировано', action: 'Ждёт даты' };
  }
  if (posts.length > 0 && statuses.every((status) => status === 'published')) {
    return { status: 'Опубликовано', action: 'Готово' };
  }
  if (statuses.includes('needs_review')) {
    return { status: 'Текст готов', action: 'Утвердить текст' };
  }
  if (hasApprovedSelectedChannels(item, posts, plan)) {
    return { status: 'Текст утверждён', action: 'Готово' };
  }
  if (itemHasUsableText(item)) {
    return { status: 'Текст готов', action: 'Подготовить каналы' };
  }
  return { status: 'Черновик', action: 'Написать текст' };
};

const getStatusClassName = (label: string) => {
  if (label === 'Проверить результат отправки' || label === 'Проверить площадку') return 'bg-amber-50 text-amber-800 ring-amber-100';
  if (label === 'Опубликовано') return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
  if (label === 'Запланировано') return 'bg-blue-50 text-blue-700 ring-blue-100';
  if (label === 'Утверждено') return 'bg-violet-50 text-violet-700 ring-violet-100';
  if (label === 'Текст утверждён') return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
  if (label === 'Текст готов') return 'bg-sky-50 text-sky-700 ring-sky-100';
  if (label === 'Выберите каналы') return 'bg-amber-50 text-amber-800 ring-amber-100';
  if (label === 'Утвердить текст') return 'bg-amber-50 text-amber-800 ring-amber-100';
  if (label === 'Подготовить каналы') return 'bg-slate-100 text-slate-700 ring-slate-200';
  if (label === 'Написать текст') return 'bg-slate-100 text-slate-600 ring-slate-200';
  if (label === 'Ждёт даты') return 'bg-blue-50 text-blue-700 ring-blue-100';
  if (label === 'Готово') return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
  if (label === 'Исправить') return 'bg-red-50 text-red-700 ring-red-100';
  if (label === 'Нужно проверить') return 'bg-amber-50 text-amber-800 ring-amber-100';
  if (label === 'Нужно фото') return 'bg-amber-50 text-amber-800 ring-amber-100';
  if (label === 'Фото лучше добавить') return 'bg-amber-50 text-amber-800 ring-amber-100';
  if (label === 'Нужен другой формат') return 'bg-red-50 text-red-700 ring-red-100';
  if (label === 'Сократите текст') return 'bg-red-50 text-red-700 ring-red-100';
  if (label === 'Сократите подпись') return 'bg-red-50 text-red-700 ring-red-100';
  if (label === 'Нужно разместить') return 'bg-orange-50 text-orange-800 ring-orange-100';
  if (label === 'Не удалось') return 'bg-red-50 text-red-700 ring-red-100';
  return 'bg-slate-100 text-slate-600 ring-slate-200';
};

const getSelectedCount = (values: Record<string, boolean>) => Object.values(values).filter(Boolean).length;

const workingContentPlans = (values: PlanPayload[]) => values.filter(
  (plan) => String(plan.plan_status || '').toLowerCase() !== 'archived',
);

const PLATFORM_LABELS: Record<string, string> = {
  facebook: 'Facebook',
  google_business: 'Google',
  instagram: 'Instagram',
  telegram: 'Telegram',
  max: 'MAX',
  two_gis: '2ГИС',
  vk: 'VK',
  yandex_maps: 'Яндекс',
};

const formatPlatformLabel = (value: string | undefined, language: keyof typeof publicationChannelStatus) => {
  const key = String(value || '').trim();
  if (!key) {
    return { ru: 'Канал', en: 'Channel', es: 'Canal', fr: 'Canal', de: 'Kanal', el: 'Κανάλι', tr: 'Kanal', ar: 'القناة', th: 'ช่องทาง', hy: 'Ալիք', ha: 'Tasha', kk: 'Арна' }[language];
  }
  if (language !== 'ru' && ['yandex_maps', 'Яндекс', 'Яндекс Карты'].includes(key)) return 'Yandex';
  if (language !== 'ru' && ['two_gis', '2ГИС'].includes(key)) return '2GIS';
  return PLATFORM_LABELS[key] || key;
};

const groupPostsByItem = (posts: SocialPost[]) => {
  return posts.reduce<Record<string, SocialPost[]>>((acc, post) => {
    const itemId = String(post.content_plan_item_id || '').trim();
    if (!itemId) return acc;
    acc[itemId] = [...(acc[itemId] || []), post];
    return acc;
  }, {});
};

const platformShortLabel = (post: SocialPost, language: keyof typeof publicationChannelStatus) => {
  const label = String(post.platform_label || post.platform || '').trim();
  return formatPlatformLabel(label, language);
};

const CALENDAR_CHANNEL_ICONS = {
  yandex_maps: { Icon: MapPinned, active: 'text-red-600' },
  google_business: { Icon: MapPinned, active: 'text-blue-600' },
  telegram: { Icon: Send, active: 'text-sky-600' },
  vk: { Icon: Users, active: 'text-blue-700' },
  max: { Icon: MessageCircle, active: 'text-violet-600' },
  instagram: { Icon: MessagesSquare, active: 'text-pink-600' },
  facebook: { Icon: MessagesSquare, active: 'text-blue-700' },
};

const placementTargetUrl = (post: SocialPost) => String(
  post.metadata_json?.supervised_publish?.target_url
  || post.metadata_json?.manual_publish_handoff?.target_url
  || '',
).trim();

const draftFeedbackSpring: Transition = { type: 'spring', duration: 0.3, bounce: 0 };

const DraftGenerationFeedback = ({ ready }: { ready: boolean }) => {
  const { language } = useLanguage();
  const [preparing, complete] = draftGenerationCopy[language];
  const [progress, setProgress] = useState(12);
  useEffect(() => {
    if (ready) { setProgress(100); return; }
    const interval = window.setInterval(() => setProgress((value) => Math.min(92, value + 4)), 220);
    return () => window.clearInterval(interval);
  }, [ready]);

  return <motion.div aria-live="polite" initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={draftFeedbackSpring} className={`rounded-2xl px-4 py-3 shadow-[0_0_0_1px_rgba(148,163,184,0.16),0_12px_32px_rgba(15,23,42,0.06)] transition-[background-color,box-shadow] ${ready ? 'bg-emerald-50' : 'bg-orange-50'}`}><div className="flex items-center gap-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${ready ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}><AnimatePresence initial={false} mode="popLayout">{ready ? <motion.span key="done" initial={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }} transition={draftFeedbackSpring}><Check className="h-5 w-5" /></motion.span> : <motion.span key="work" initial={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }} transition={draftFeedbackSpring}><Sparkles className="h-5 w-5" /></motion.span>}</AnimatePresence></span><div className="min-w-0 flex-1"><div className="text-sm font-semibold text-slate-950">{ready ? complete : preparing}</div></div><b className={`tabular-nums text-xs ${ready ? 'text-emerald-700' : 'text-orange-700'}`}>{localizedNumberFormat(language, { style: 'percent' }).format(progress / 100)}</b></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/80"><motion.div className={`h-full rounded-full ${ready ? 'bg-emerald-500' : 'bg-orange-500'}`} animate={{ width: `${progress}%` }} transition={draftFeedbackSpring} /></div></motion.div>;
};

function ContentWorkspace() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const contentCopy = getContentWorkspaceCopy(language);
  const [planTitle, planIntro, goalLabel, leads, awareness, promotions, presence, frequencyLabel, twice,
    threeTimes, daily, periodLabel, availablePeriods, formats, news, offers, faq, reviews, cases, stories,
    seasonal, reminders, channelsLabel, controlled, connected, summary, publications, formatsCount,
    channelsCount, back, next, create, chooseChannel, createFailed, chooseBusiness, sourcesLabel, retry] = contentPlanCreateCopy[language];
  const countFormat = localizedNumberFormat(language);
  const [choosePhotos, uploadingProgress, retryProgress, analyzingProgress, uploadedSummary,
    analyzedSummary, charged, included, cached, waitingCredits, someFailed, uploadFailed, photoAnalysisFailed,
    tooLarge, serverRejected, storageUnavailable, analysisDone, downloaded, downloadFailed] = contentMediaActionCopy[language];
  const countProgress = (template: string, current: number, total: number) => template
    .replace('{current}', countFormat.format(current))
    .replace('{total}', countFormat.format(total));
  const analysisCosts = (chargedCredits: number, includedAnalyses: number, cachedAnalyses: number) => {
    const details = [language === 'ru'
      ? `Списано: ${countFormat.format(chargedCredits)} ${russianCountLabel(chargedCredits, ['кредит', 'кредита', 'кредитов'])}.`
      : charged.replace('{count}', countFormat.format(chargedCredits))];
    if (includedAnalyses > 0) details.push(language === 'ru'
      ? `В пакет вошло: ${countFormat.format(includedAnalyses)} ${russianCountLabel(includedAnalyses, ['анализ', 'анализа', 'анализов'])}.`
      : included.replace('{count}', countFormat.format(includedAnalyses)));
    if (cachedAnalyses > 0) details.push(cached.replace('{count}', countFormat.format(cachedAnalyses)));
    return details.join(' ');
  };
  const dayFormat = localizedNumberFormat(language, { style: 'unit', unit: 'day' });
  const planCount = (template: string, count: number) => template.replace('{count}', countFormat.format(count));

  const calendarCopy = getContentCalendarCopy(language);
  const contentControls = getContentWorkspaceControlsCopy(language);
  const { currentBusinessId, currentBusiness, demoMode } = useOutletContext<DashboardOutletContext>();
  const [context, setContext] = useState<ContentPlanContext | null>(null);
  const [plans, setPlans] = useState<PlanPayload[]>([]);
  const [currentPlan, setCurrentPlan] = useState<PlanPayload | null>(null);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [socialSummary, setSocialSummary] = useState<SocialSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [draftGenerationReady, setDraftGenerationReady] = useState(false);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [view, setView] = useState<CalendarView>(() => {
    if (typeof window === 'undefined') return 'month';
    const saved = window.localStorage.getItem(CONTENT_VIEW_STORAGE_KEY);
    return saved === 'week' || saved === 'list' || saved === 'month' ? saved : 'month';
  });
  const [section, setSection] = useState<ContentSection>(() => {
    if (typeof window === 'undefined') return 'calendar';
    const requested = new URLSearchParams(window.location.search).get('section');
    if (requested === 'media' || requested === 'audience' || requested === 'calendar') return requested;
    const saved = window.localStorage.getItem(CONTENT_SECTION_STORAGE_KEY);
    return saved === 'media' || saved === 'audience' ? saved : 'calendar';
  });
  const [selectedItemId, setSelectedItemId] = useState('');
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [discardPublicationOpen, setDiscardPublicationOpen] = useState(false);
  const [draggedItemId, setDraggedItemId] = useState('');
  const [dropTargetDate, setDropTargetDate] = useState('');
  const [manualContentConfirmed, setManualContentConfirmed] = useState<Record<string, boolean>>({});
  const [channelDetailsOpen, setChannelDetailsOpen] = useState(false);
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [themeEdits, setThemeEdits] = useState<Record<string, string>>({});
  const [contentTypeEdits, setContentTypeEdits] = useState<Record<string, string>>({});
  const [dateEdits, setDateEdits] = useState<Record<string, string>>({});
  const [generationDetails, setGenerationDetails] = useState<Record<string, GenerationDetails>>({});
  const [briefAnswers, setBriefAnswers] = useState<Record<string, Record<string, string>>>({});
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [publicationChannels, setPublicationChannels] = useState<Record<string, boolean>>(() => buildChannelSelection());
  const [publicationChannelsTouched, setPublicationChannelsTouched] = useState(false);
  const [platformTextEdits, setPlatformTextEdits] = useState<Record<string, string>>({});
  const [editingPlatformPostId, setEditingPlatformPostId] = useState('');
  const [mediaRecommendations, setMediaRecommendations] = useState<Record<string, MediaRecommendation>>({});
  const [mediaLoadingItemId, setMediaLoadingItemId] = useState('');
  const [mediaAssets, setMediaAssets] = useState<PhotoAsset[]>([]);
  const [mediaCoverage, setMediaCoverage] = useState<MediaCoverage | null>(null);
  const [photoAnalysisQuota, setPhotoAnalysisQuota] = useState<PhotoAnalysisQuota | null>(null);
  const [mediaLoading, setMediaLoading] = useState(false);
  const publicationDetailsRef = useRef<HTMLDivElement | null>(null);
  const publicationTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [mediaUploading, setMediaUploading] = useState(false);
  const contentLoadSequenceRef = useRef(0);
  const [mediaUploadProgress, setMediaUploadProgress] = useState('');
  const [mediaAnalyzingId, setMediaAnalyzingId] = useState('');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [mediaError, setMediaError] = useState('');
  const [mediaActionMessage, setMediaActionMessage] = useState('');
  const [mediaAttentionMessage, setMediaAttentionMessage] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [deletePlanOpen, setDeletePlanOpen] = useState(false);
  const [createStep, setCreateStep] = useState<ModalStep>('setup');
  const [createDraft, setCreateDraft] = useState<CreatePlanDraft>(DEFAULT_CREATE_DRAFT);
  const [generating, setGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationCards, setGenerationCards] = useState(0);
  const mediaUploadInputRef = useRef<HTMLInputElement | null>(null);
  const requestedContentTarget = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return {
      planId: params.get('plan_id') || '',
      itemId: params.get('item_id') || '',
      focus: params.get('focus') || '',
    };
  }, [location.search]);

  const demoCalendarThemes = getDemoContentCalendarThemes(language);
  const items = useMemo(() => {
    const planItems = currentPlan?.items || [];
    if (!demoMode || language === 'ru') return planItems;
    return planItems.map((item, index) => ({
      ...item,
      theme: demoCalendarThemes[index % demoCalendarThemes.length] || calendarCopy.publication,
    }));
  }, [calendarCopy.publication, currentPlan, demoCalendarThemes, demoMode, language]);
  const postsByItem = useMemo(() => groupPostsByItem(socialPosts), [socialPosts]);
  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) || null,
    [items, selectedItemId],
  );
  const selectedPosts = selectedItem ? postsByItem[selectedItem.id] || [] : [];
  const selectedScopeOption = useMemo(() => {
    const options = context?.scope?.scope_options || [];
    return options.find((option) => option.is_current) || options[0] || null;
  }, [context]);
  const allowedPlanPeriods = useMemo(() => {
    const rawPeriods = context?.subscription?.allowed_horizons;
    const periods = Array.isArray(rawPeriods)
      ? rawPeriods.map((value) => Number(value)).filter((value) => Number.isFinite(value) && value > 0)
      : [];
    return periods.length > 0 ? Array.from(new Set(periods)).sort((left, right) => left - right) : DEFAULT_PLAN_PERIODS;
  }, [context]);

  const filledDays = useMemo(() => {
    const filled = new Set(items.filter((item) => itemHasUsableText(item)).map(getItemDateKey).filter(Boolean));
    return filled.size;
  }, [items]);
  const totalDays = Number(currentPlan?.period_days || 30);
  const needsReviewCount = Number(socialSummary?.needs_review || 0) || items.filter((item) => itemHasUsableText(item) && getItemStatusLabel(item, postsByItem[item.id] || [], currentPlan) === 'Нужно проверить').length;
  const nextItem = useMemo(() => {
    const today = toIsoDate(new Date());
    return [...items]
      .filter((item) => getItemDateKey(item) >= today)
      .sort((left, right) => getItemDateKey(left).localeCompare(getItemDateKey(right)))[0] || null;
  }, [items]);
  const nearestReviewItem = useMemo(() => {
    const today = toIsoDate(new Date());
    return [...items]
      .filter((item) => {
        const status = getItemStatusLabel(item, postsByItem[item.id] || [], currentPlan);
        return status === 'Нужно проверить' || status === 'Черновик' || getItemDateKey(item) >= today;
      })
      .sort((left, right) => getItemDateKey(left).localeCompare(getItemDateKey(right)))[0] || null;
  }, [items, postsByItem, currentPlan]);
  const reviewReadyPosts = useMemo(
    () => socialPosts.filter((post) => String(post.status || '') === 'needs_review'),
    [socialPosts],
  );
  const approvedPosts = useMemo(
    () => socialPosts.filter((post) => String(post.status || '') === 'approved'),
    [socialPosts],
  );
  const monthDays = useMemo(() => getMonthDays(new Date()), []);
  const weekDays = useMemo(() => getWeekDays(new Date()), []);
  const visibleDays = view === 'week' ? weekDays : monthDays;
  const calendarItemsByDate = useMemo(() => {
    return items.reduce<Record<string, PlanItem[]>>((acc, item) => {
      const key = getItemDateKey(item);
      if (!key) return acc;
      acc[key] = [...(acc[key] || []), item];
      return acc;
    }, {});
  }, [items]);
  const filteredMediaAssets = useMemo(() => {
    const mapPlatforms = new Set(['yandex_maps', 'two_gis', 'google_business']);
    const postPlatforms = new Set(['telegram', 'vk', 'instagram', 'facebook']);
    return mediaAssets.filter((asset) => {
      const platforms = Array.isArray(asset.suitable_platforms) ? asset.suitable_platforms : [];
      const quality = Number(asset.quality_score || 0);
      if (mediaFilter === 'maps') return platforms.some((platform) => mapPlatforms.has(platform)) || ['entrance', 'interior', 'result', 'process'].includes(String(asset.category || ''));
      if (mediaFilter === 'posts') return platforms.some((platform) => postPlatforms.has(platform)) || quality >= 45;
      if (mediaFilter === 'weak') return quality > 0 && quality < 45 || String(asset.analysis_status || '') === 'analysis_failed';
      return true;
    });
  }, [mediaAssets, mediaFilter]);

  const loadSocialPosts = async (planId: string, loadSequence?: number, itemIds?: Set<string>) => {
    const response = await newAuth.makeRequest(`/content-plans/${encodeURIComponent(planId)}/social-posts`, { method: 'GET' });
    const rawPosts: SocialPost[] = Array.isArray(response.posts) ? response.posts : [];
    const publicationPlatforms = new Set(CHANNELS.map((channel) => channel.key));
    const visibleItemIds = itemIds || new Set((currentPlan?.items || []).map((item) => item.id));
    const posts = rawPosts.filter((post) => (
      publicationPlatforms.has(String(post.platform || ''))
      && (visibleItemIds.size === 0 || visibleItemIds.has(String(post.content_plan_item_id || '')))
    ));
    if (loadSequence !== undefined && loadSequence !== contentLoadSequenceRef.current) return posts;
    setSocialPosts(posts);
    setSocialSummary(summarizeSocialPosts(posts));
    return posts;
  };

  const loadCurrentPlan = async (planId: string, loadSequence?: number) => {
    const planResponse = await newAuth.makeRequest(`/content-plans/${encodeURIComponent(planId)}`, { method: 'GET' });
    const rawPlan: PlanPayload | null = planResponse.plan || null;
    if (loadSequence !== undefined && loadSequence !== contentLoadSequenceRef.current) return null;
    const rawItems = Array.isArray(rawPlan?.items) ? rawPlan.items : [];
    const hasLocationItems = rawItems.some((item) => Boolean(String(item.business_id || '').trim()));
    const visibleItems = hasLocationItems
      ? rawItems.filter((item) => String(item.business_id || '').trim() === String(currentBusinessId || '').trim())
      : rawItems;
    const plan = rawPlan ? { ...rawPlan, items: visibleItems } : null;
    setCurrentPlan(plan);
    if (requestedContentTarget.itemId) {
      const requestedItem = visibleItems.find((item) => item.id === requestedContentTarget.itemId);
      if (requestedItem) {
        setSelectedItemId(requestedItem.id);
        setDraftEdits((prev) => ({ ...prev, [requestedItem.id]: String(requestedItem.draft_text || '') }));
        setThemeEdits((prev) => ({ ...prev, [requestedItem.id]: String(requestedItem.theme || requestedItem.goal || '') }));
        setDateEdits((prev) => ({ ...prev, [requestedItem.id]: getItemDateKey(requestedItem) }));
      }
    }
    if (plan?.id) {
      await loadSocialPosts(plan.id, loadSequence, new Set(visibleItems.map((item) => item.id)));
    }
    return plan;
  };

  const loadContent = useLatestCallback(async () => {
    const loadSequence = contentLoadSequenceRef.current + 1;
    contentLoadSequenceRef.current = loadSequence;
    setCurrentPlan(null);
    setSocialPosts([]);
    setSocialSummary(null);
    setSelectedItemId('');
    if (!currentBusinessId) {
      setContext(null);
      setPlans([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const contextResponse = await newAuth.makeRequest(`/content-plans/context?business_id=${encodeURIComponent(currentBusinessId)}`, { method: 'GET' });
      if (loadSequence !== contentLoadSequenceRef.current) return;
      setContext(contextResponse.context || null);
      const plansResponse = await newAuth.makeRequest(`/content-plans?business_id=${encodeURIComponent(currentBusinessId)}`, { method: 'GET' });
      if (loadSequence !== contentLoadSequenceRef.current) return;
      const nextPlans = workingContentPlans(Array.isArray(plansResponse.plans) ? plansResponse.plans : []);
      setPlans(nextPlans);
      if (nextPlans.length > 0) {
        const requestedPlan = requestedContentTarget.planId
          ? nextPlans.find((plan) => plan.id === requestedContentTarget.planId)
          : null;
        await loadCurrentPlan(requestedPlan?.id || nextPlans[0].id, loadSequence);
      } else {
        setCurrentPlan(null);
        setSocialPosts([]);
        setSocialSummary(null);
      }
    } catch (loadError) {
      if (loadSequence === contentLoadSequenceRef.current) {
        setError(language === 'ru' && loadError instanceof Error ? loadError.message : contentLoadFailure[language]);
      }
    } finally {
      if (loadSequence === contentLoadSequenceRef.current) setLoading(false);
    }
  });

  const openVoiceSettings = () => setVoiceOpen(true);

  useEffect(() => {
    void loadContent();
  }, [currentBusinessId, loadContent, requestedContentTarget.focus, requestedContentTarget.itemId, requestedContentTarget.planId]);

  useEffect(() => {
    if (requestedContentTarget.focus !== 'story_facts' || selectedItemId !== requestedContentTarget.itemId) return;
    const focusTimer = window.setTimeout(() => {
      const details = publicationDetailsRef.current;
      if (!details) return;
      details.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      details.querySelector<HTMLInputElement>('input')?.focus();
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [requestedContentTarget.focus, requestedContentTarget.itemId, selectedItemId]);

  useEffect(() => {
    setChannelDetailsOpen(false);
    setDiscardPublicationOpen(false);
    setEditingPlatformPostId('');
  }, [selectedItemId]);

  useEffect(() => {
    if (!selectedItemId) return;
    const item = items.find((candidate) => candidate.id === selectedItemId) || null;
    const itemPosts = item ? postsByItem[item.id] || [] : [];
    setPublicationChannels(buildChannelSelection(resolveItemSelectedChannels(item, itemPosts, currentPlan)));
    setPublicationChannelsTouched(false);
  }, [currentPlan, items, postsByItem, selectedItemId]);



  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(CONTENT_VIEW_STORAGE_KEY, view);
  }, [view]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(CONTENT_SECTION_STORAGE_KEY, section);
  }, [section]);

  useEffect(() => {
    const requested = new URLSearchParams(location.search).get('section');
    if (requested === 'media' || requested === 'audience' || requested === 'calendar') {
      setSection(requested);
    }
  }, [location.search]);



  useEffect(() => {
    setCreateDraft((prev) => {
      if (allowedPlanPeriods.includes(prev.periodDays)) return prev;
      return { ...prev, periodDays: allowedPlanPeriods[0] || 30 };
    });
  }, [allowedPlanPeriods]);

  useEffect(() => {
    if (!generating) return;
    const interval = window.setInterval(() => {
      setGenerationProgress((value) => Math.min(value + 7, 92));
      setGenerationCards((value) => Math.min(value + 2, 28));
    }, 420);
    return () => window.clearInterval(interval);
  }, [generating]);

  const openItem = (item: PlanItem, trigger: HTMLButtonElement) => {
    publicationTriggerRef.current = trigger;
    setError('');
    setActionMessage('');
    setSelectedItemId(item.id);
    setDraftEdits((prev) => ({ ...prev, [item.id]: String(item.draft_text || '') }));
    setThemeEdits((prev) => ({ ...prev, [item.id]: String(item.theme || item.goal || '') }));
    setDateEdits((prev) => ({ ...prev, [item.id]: getItemDateKey(item) }));
    setPublicationChannels(buildChannelSelection(resolveItemSelectedChannels(item, postsByItem[item.id] || [], currentPlan)));
    setPublicationChannelsTouched(false);
  };

  const loadMediaRecommendation = useLatestCallback(async (itemId: string) => {
    if (!currentBusinessId || !itemId) return;
    setMediaLoadingItemId(itemId);
    try {
      const response = await newAuth.makeRequest(`/media-intelligence/posts/${encodeURIComponent(itemId)}/recommendation?business_id=${encodeURIComponent(currentBusinessId)}`, { method: 'GET' });
      if (response?.recommendation) {
        setMediaRecommendations((prev) => ({ ...prev, [itemId]: response.recommendation }));
      }
    } catch (mediaError) {
      setMediaRecommendations((prev) => ({
        ...prev,
        [itemId]: {
          status: 'unavailable',
          title: 'Фото пока не подобрано',
          message: mediaError instanceof Error ? mediaError.message : 'LocalOS не смог проверить фото для публикации.',
        },
      }));
    } finally {
      setMediaLoadingItemId('');
    }
  });

  useEffect(() => {
    if (!selectedItemId || !currentBusinessId) return;
    if (mediaRecommendations[selectedItemId]) return;
    void loadMediaRecommendation(selectedItemId);
  }, [selectedItemId, currentBusinessId, mediaRecommendations, loadMediaRecommendation]);

  const photoImageSrc = (asset: PhotoAsset) => {
    const url = String(asset.original_url || '').trim();
    if (!url) return '';
    if (url.startsWith('/')) return url;
    return url;
  };

  const loadOriginalPhotoBlob = async (asset: PhotoAsset) => {
    const assetId = String(asset.id || '').trim();
    if (!assetId) throw new Error('Сначала выберите фото для публикации');
    const token = newAuth.getToken() || '';
    const response = await fetch(`${API_URL}/api/media-intelligence/photos/${encodeURIComponent(assetId)}/file?variant=original`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!response.ok) throw new Error(asset.source === 'disk_reference'
      ? 'Не удалось открыть оригинал. Проверьте доступ к подключённой папке.'
      : 'Не удалось получить исходное фото');
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) throw new Error('Исходный файл не является изображением');
    return blob;
  };

  const photoFileExtension = (blob: Blob) => {
    if (blob.type === 'image/png') return 'png';
    if (blob.type === 'image/webp') return 'webp';
    if (blob.type === 'image/heic') return 'heic';
    if (blob.type === 'image/heif') return 'heif';
    return 'jpg';
  };

  const savePhotoBlob = (asset: PhotoAsset, blob: Blob) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `localos-photo-${String(asset.id || 'original')}.${photoFileExtension(blob)}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const downloadOriginalPhoto = async (asset: PhotoAsset, inLibrary = false) => {
    const showError = inLibrary ? setMediaError : setError;
    const showMessage = inLibrary ? setMediaActionMessage : setActionMessage;
    setBusyAction('photo-download');
    showError('');
    showMessage('');
    try {
      savePhotoBlob(asset, await loadOriginalPhotoBlob(asset));
      showMessage(downloaded);
    } catch (downloadError) {
      showError(language === 'ru' && downloadError instanceof Error ? downloadError.message : downloadFailed);
    } finally {
      setBusyAction('');
    }
  };

  const copyOriginalPhoto = async (asset: PhotoAsset) => {
    setBusyAction('photo-copy');
    setError('');
    setActionMessage('');
    const [copied, savedInstead, copyFailed] = contentPhotoCopyFeedback[language];
    let originalBlob: Blob | null = null;
    try {
      originalBlob = await loadOriginalPhotoBlob(asset);
      if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
        savePhotoBlob(asset, originalBlob);
        setActionMessage(savedInstead);
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ [originalBlob.type]: originalBlob })]);
      setActionMessage(copied);
    } catch (copyError) {
      if (originalBlob) {
        savePhotoBlob(asset, originalBlob);
        setActionMessage(savedInstead);
        return;
      }
      setError(language === 'ru' && copyError instanceof Error ? copyError.message : copyFailed);
    } finally {
      setBusyAction('');
    }
  };

  const loadMediaAssets = useLatestCallback(async () => {
    if (!currentBusinessId) return;
    setMediaLoading(true);
    setMediaError('');
    setPhotoAnalysisQuota(null);
    try {
      const response = await newAuth.makeRequest(`/media-intelligence/photos?business_id=${encodeURIComponent(currentBusinessId)}`, { method: 'GET' });
      setMediaAssets(Array.isArray(response.photos) ? response.photos : []);
      setMediaCoverage(response.coverage || null);
      setPhotoAnalysisQuota(response.photo_quota || null);
    } catch (mediaLoadError) {
      setMediaError(language === 'ru' && mediaLoadError instanceof Error ? mediaLoadError.message : contentMediaLibraryCopy[language][35]);
    } finally {
      setMediaLoading(false);
    }
  });

  useEffect(() => {
    if (section !== 'media' || !currentBusinessId) return;
    void loadMediaAssets();
  }, [section, currentBusinessId, loadMediaAssets]);

  const requestMediaAssetAnalysis = async (assetId?: string): Promise<PhotoAnalysisResult> => {
    if (!currentBusinessId || !assetId) throw new Error('Фото не выбрано');
    return newAuth.makeRequest(`/media-intelligence/photos/${encodeURIComponent(assetId)}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ business_id: currentBusinessId }),
    });
  };

  const analyzeMediaAsset = async (assetId?: string) => {
    if (!currentBusinessId || !assetId) return;
    setMediaAnalyzingId(assetId);
    setMediaError('');
    try {
      const result = await requestMediaAssetAnalysis(assetId);
      await loadMediaAssets();
      const includedAnalyses = result.billing_source === 'network_photo_quota' ? 1 : 0;
      const cachedAnalyses = result.billing_source === 'cache' || result.status === 'cached' ? 1 : 0;
      setMediaActionMessage(`${analysisDone} ${analysisCosts(Number(result.charged_credits || 0), includedAnalyses, cachedAnalyses)}`);
    } catch (analyzeError) {
      setMediaError(isInsufficientPhotoCreditsError(analyzeError)
        ? waitingCredits.replace('{count}', countFormat.format(1))
        : language === 'ru' && analyzeError instanceof Error ? analyzeError.message : photoAnalysisFailed);
      await loadMediaAssets();
    } finally {
      setMediaAnalyzingId('');
    }
  };

  const uploadSingleMediaPhoto = async (file: File, onRetry?: (attempt: number) => void) => {
    if (!currentBusinessId) throw new Error('Бизнес не выбран');
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const formData = new FormData();
        formData.append('business_id', currentBusinessId);
        formData.append('file', file);
        const token = newAuth.getToken() || '';
        const response = await fetch(`${API_URL}/api/media-intelligence/photos/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: formData,
        });
        if (response.status === 413) {
          throw new MediaUploadError('tooLarge');
        }
        let data;
        try {
          data = await response.json();
        } catch {
          throw new MediaUploadError('rejected');
        }
        if (!response.ok || !data.success) {
          throw new Error(String(data.error || data.message || `Не удалось загрузить ${file.name}`));
        }
        return data.photo && typeof data.photo === 'object' ? data.photo : {};
      } catch (uploadError) {
        if (!isTemporaryPhotoStorageError(uploadError)) throw uploadError;
        if (attempt >= maxAttempts) {
          throw new MediaUploadError('storage');
        }
        onRetry?.(attempt);
        await waitForPhotoUploadRetry(attempt);
      }
    }
    throw new Error('Не удалось загрузить фото.');
  };

  const uploadMediaPhotos = async (fileList?: FileList | null) => {
    if (!currentBusinessId || !fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((file) => file.type.startsWith('image/'));
    if (files.length === 0) {
      setMediaError(choosePhotos);
      return;
    }
    setMediaUploading(true);
    setMediaError('');
    setMediaActionMessage('');
    setMediaAttentionMessage('');
    setMediaUploadProgress('');
    const uploaded: PhotoAsset[] = [];
    let analyzedCount = 0;
    let chargedCredits = 0;
    let includedAnalyses = 0;
    let cachedAnalyses = 0;
    let waitingForCreditsCount = 0;
    const failed: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        let photoUploaded = false;
        setMediaUploadProgress(countProgress(uploadingProgress, index + 1, files.length));
        try {
          const photo = await uploadSingleMediaPhoto(file, () => {
            setMediaUploadProgress(countProgress(retryProgress, index + 1, files.length));
          });
          uploaded.push(photo);
          photoUploaded = true;
          setMediaUploadProgress(countProgress(analyzingProgress, index + 1, files.length));
          const analysis = await requestMediaAssetAnalysis(photo?.id);
          analyzedCount += 1;
          chargedCredits += Number(analysis.charged_credits || 0);
          if (analysis.billing_source === 'network_photo_quota') includedAnalyses += 1;
          if (analysis.billing_source === 'cache' || analysis.status === 'cached') cachedAnalyses += 1;
        } catch (uploadError) {
          if (photoUploaded && isInsufficientPhotoCreditsError(uploadError)) {
            waitingForCreditsCount += 1;
          } else {
            failed.push(`${file.name}: ${uploadError instanceof MediaUploadError
              ? { tooLarge, rejected: serverRejected, storage: storageUnavailable }[uploadError.kind]
              : language === 'ru' && uploadError instanceof Error ? uploadError.message
              : photoUploaded ? photoAnalysisFailed : uploadFailed}`);
          }
        }
      }
      await loadMediaAssets();
      const resultSummary = [
        uploadedSummary.replace('{uploaded}', countFormat.format(uploaded.length)).replace('{total}', countFormat.format(files.length)),
        analyzedSummary.replace('{count}', countFormat.format(analyzedCount)),
        analysisCosts(chargedCredits, includedAnalyses, cachedAnalyses),
      ].join(' ');
      if (waitingForCreditsCount > 0) {
        setMediaAttentionMessage(`${resultSummary} ${waitingCredits.replace('{count}', countFormat.format(waitingForCreditsCount))}`);
      }
      if (failed.length > 0) {
        setMediaError(`${resultSummary} ${someFailed.replace('{details}', failed.slice(0, 3).join('; ') + (failed.length > 3 ? '…' : ''))}`);
      } else if (waitingForCreditsCount === 0) {
        setMediaActionMessage(resultSummary);
      }
    } finally {
      setMediaUploading(false);
      setMediaUploadProgress('');
      if (mediaUploadInputRef.current) {
        mediaUploadInputRef.current.value = '';
      }
    }
  };

  const recordPhotoUsage = async (assetId: string) => {
    if (!selectedItem || !currentBusinessId) return;
    const pickerCopy = contentPhotoPickerCopy[language];
    const reportError = photoPickerOpen ? setMediaError : setError;
    if (!assetId) {
      reportError(pickerCopy[21]);
      return;
    }
    setBusyAction('photo-usage');
    reportError('');
    try {
      const response = await newAuth.makeRequest(`/media-intelligence/photos/${encodeURIComponent(assetId)}/usage`, {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          usage_type: 'publication',
          target_id: selectedItem.id,
          expected_version: selectedItem.version || '',
          metadata: {
            source: 'content_publication_drawer',
            theme: selectedItem.theme || selectedItem.goal || '',
          },
        }),
      });
      const approvalsReset = Number(response.approvals_reset || 0);
      setActionMessage(
        approvalsReset > 0
          ? pickerCopy[20].replace('{count}', countFormat.format(approvalsReset))
          : pickerCopy[19],
      );
      setPhotoPickerOpen(false);
      await loadMediaRecommendation(selectedItem.id);
      if (currentPlan?.id) {
        await loadCurrentPlan(currentPlan.id);
        await loadSocialPosts(currentPlan.id);
      }
      if (section === 'media') await loadMediaAssets();
    } catch (usageError) {
      reportError(language === 'ru' && usageError instanceof Error ? usageError.message : pickerCopy[18]);
    } finally {
      setBusyAction('');
    }
  };

  const recordSelectedPhotoUsage = async () => {
    if (!selectedItem) return;
    const recommendation = mediaRecommendations[selectedItem.id];
    await recordPhotoUsage(String(recommendation?.selected_asset?.id || ''));
  };

  const openPhotoPicker = async () => {
    if (!selectedItem) return;
    setPhotoPickerOpen(true);
    await loadMediaAssets();
  };

  const saveCopy = publicationSaveCopy[language];
  const saveSelectedItem = async () => {
    if (!selectedItem) return;
    setBusyAction('save');
    setError('');
    setActionMessage('');
    try {
      const selectedPlatforms = selectedChannelKeys(publicationChannels);
      const storedPlatforms = resolveItemSelectedChannels(selectedItem, selectedPosts, currentPlan);
      const channelsChanged = publicationChannelsTouched && !sameSelectedChannels(selectedPlatforms, storedPlatforms);
      if (channelsChanged && selectedPlatforms.length === 0) {
        setError(saveCopy[2]);
        return;
      }
      const currentTheme = String(themeEdits[selectedItem.id] ?? selectedItem.theme ?? selectedItem.goal ?? '');
      const currentDate = String(dateEdits[selectedItem.id] ?? getItemDateKey(selectedItem));
      const currentDraft = String(draftEdits[selectedItem.id] ?? selectedItem.draft_text ?? '');
      const payload: Record<string, unknown> = {};
      if (selectedItem.version) payload.expected_version = selectedItem.version;
      if (currentTheme !== String(selectedItem.theme ?? selectedItem.goal ?? '')) payload.theme = currentTheme;
      if (normalizeIsoDate(currentDate) !== normalizeIsoDate(selectedItem.scheduled_for)) payload.scheduled_for = currentDate;
      if (currentDraft !== String(selectedItem.draft_text ?? '')) payload.draft_text = currentDraft;
      const contentType = contentTypeEdits[selectedItem.id] ?? selectedItem.content_type ?? '';
      if (contentType !== String(selectedItem.content_type ?? '')) payload.content_type = contentType;
      if (channelsChanged) payload.selected_channels = selectedPlatforms;
      const response = await newAuth.makeRequest(`/content-plans/items/${encodeURIComponent(selectedItem.id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const plan = response.plan || null;
      setCurrentPlan(plan);
      if ('content_type' in payload) {
        setGenerationDetails((previous) => {
          const next = { ...previous };
          delete next[selectedItem.id];
          return next;
        });
      }
      if (plan?.items) {
        const savedItem = plan.items.find((entry: PlanItem) => entry.id === selectedItem.id);
        if (savedItem) setDateEdits((previous) => ({ ...previous, [selectedItem.id]: getItemDateKey(savedItem) }));
      }
      if (channelsChanged && selectedPosts.length > 0) {
        await newAuth.makeRequest('/content-plans/social-posts/bulk-prepare', {
          method: 'POST',
          body: JSON.stringify({
            item_ids: [selectedItem.id],
            platforms: selectedPlatforms,
            replace_platforms: true,
          }),
        });
      }
      if (plan?.id) await loadSocialPosts(plan.id);
      setActionMessage(saveCopy[3]);
    } catch (saveError) {
      setError(language === 'ru' && saveError instanceof Error ? saveError.message : saveCopy[4]);
    } finally {
      setBusyAction('');
    }
  };

  const moveCalendarItem = async (item: PlanItem, nextDate: string) => {
    const currentDate = getItemDateKey(item);
    if (!item.id || !nextDate || nextDate === currentDate || busyAction) return;
    const itemPosts = postsByItem[item.id] || [];
    if (itemPosts.some((post) => ['publishing', 'published'].includes(String(post.status || '').toLowerCase()))) {
      setError(calendarCardCopy[language][1]);
      return;
    }
    setBusyAction(`move-${item.id}`);
    setError('');
    setActionMessage('');
    try {
      const response = await newAuth.makeRequest(`/content-plans/items/${encodeURIComponent(item.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ scheduled_for: nextDate, expected_version: item.version }),
      });
      if (!response.plan) throw new Error('Сервер не подтвердил перенос публикации.');
      setCurrentPlan(response.plan);
      await loadSocialPosts(response.plan.id);
      setActionMessage(calendarMoveCopy[language][0].replace('{date}', formatDate(nextDate, language)));
    } catch (moveError) {
      setError(language === 'ru' && moveError instanceof Error ? moveError.message : calendarMoveCopy[language][1]);
    } finally {
      setBusyAction('');
      setDraggedItemId('');
      setDropTargetDate('');
    }
  };

  const [, draftReady, generationFailed, contextFailed, variantSelected, variantFailed] = draftGenerationCopy[language];
  const generateSelectedDraft = async (additionalVariants = false) => {
    if (!selectedItem) return;
    if (additionalVariants && String(draftEdits[selectedItem.id] ?? selectedItem.draft_text ?? '') !== String(selectedItem.draft_text || '')) {
      setError(draftAlternativesCopy[language][2]);
      return;
    }
    const startedAt = Date.now();
    setBusyAction(additionalVariants ? 'generate-alternatives' : 'generate-draft');
    setDraftGenerationReady(false);
    setError('');
    setActionMessage('');
    try {
      const response = await newAuth.makeRequest(`/content-plans/items/${encodeURIComponent(selectedItem.id)}/generate-draft`, {
        method: 'POST',
        body: JSON.stringify({ language, ...(additionalVariants ? { additional_variants: true, expected_draft_text: selectedItem.draft_text || '', request_id: crypto.randomUUID() } : {}) }),
      });
      const plan = response.plan || null;
      setCurrentPlan(plan);
      if (plan?.id) await loadSocialPosts(plan.id);
      const refreshedItem = Array.isArray(plan?.items)
        ? plan.items.find((nextItem: PlanItem) => nextItem.id === selectedItem.id)
        : null;
      setDraftEdits((prev) => ({ ...prev, [selectedItem.id]: String(refreshedItem?.draft_text || '') }));
      const generation: GenerationDetails & { success?: boolean; source?: string } = response.generation || {};
      setGenerationDetails((previous) => ({ ...previous, [selectedItem.id]: generation }));
      if (generation.status === 'needs_context') {
        setBriefAnswers((previous) => ({
          ...previous,
          [selectedItem.id]: {
            ...(refreshedItem?.metadata_json?.brief_answers || {}),
            ...(previous[selectedItem.id] || {}),
          },
        }));
        setActionMessage('');
        return;
      }
      const remaining = Math.max(0, 1200 - (Date.now() - startedAt));
      if (remaining) await new Promise<void>((resolve) => window.setTimeout(resolve, remaining));
      const refreshedText = String(refreshedItem?.draft_text || '').trim();
      const refreshedGenerationSource = itemGenerationSource(refreshedItem);
      const hasGeneratedText = Boolean(refreshedText) && refreshedGenerationSource !== 'fallback';
      if (generation.success === false || generation.source === 'fallback' || !hasGeneratedText) {
        setActionMessage('');
        setError(String((language === 'ru' && generation.message) || generationFailed));
      } else {
        setDraftGenerationReady(true);
        setActionMessage(String((language === 'ru' && generation.message) || draftReady));
        await new Promise<void>((resolve) => window.setTimeout(resolve, 700));
      }
    } catch (generateError) {
      setError(language === 'ru' && generateError instanceof Error ? generateError.message : generationFailed);
    } finally {
      setBusyAction('');
      setDraftGenerationReady(false);
    }
  };

  const saveBriefAndGenerate = async () => {
    if (!selectedItem) return;
    setBusyAction('save-context');
    setError('');
    try {
      const response = await newAuth.makeRequest(`/content-plans/items/${encodeURIComponent(selectedItem.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ brief_answers: briefAnswers[selectedItem.id] || {} }),
      });
      if (response.plan) setCurrentPlan(response.plan);
      setBusyAction('');
      await generateSelectedDraft();
    } catch (contextError) {
      setError(language === 'ru' && contextError instanceof Error ? contextError.message : contextFailed);
      setBusyAction('');
    }
  };

  const selectDraftVariant = async (variant: GenerationAlternative) => {
    if (!selectedItem || !variant.id) return;
    setBusyAction(`variant-${variant.id}`);
    setError('');
    try {
      const response = await newAuth.makeRequest(`/content-plans/items/${encodeURIComponent(selectedItem.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ selected_variant_id: variant.id }),
      });
      const plan = response.plan || null;
      setCurrentPlan(plan);
      const refreshedItem = Array.isArray(plan?.items) ? plan.items.find((nextItem: PlanItem) => nextItem.id === selectedItem.id) : null;
      setDraftEdits((previous) => ({ ...previous, [selectedItem.id]: String(refreshedItem?.draft_text || variant.text || '') }));
      setActionMessage(language === 'ru' && variant.angle ? `Выбран подход «${variant.angle}». Проверьте текст перед утверждением.` : variantSelected);
    } catch (variantError) {
      setError(language === 'ru' && variantError instanceof Error ? variantError.message : variantFailed);
    } finally {
      setBusyAction('');
    }
  };

  const openNearestReview = (event: React.MouseEvent<HTMLButtonElement>) => {
    const target = nearestReviewItem || nextItem || items[0];
    if (!target) return;
    openItem(target, event.currentTarget);
  };

  const approveReadyPosts = async () => {
    if (!currentPlan?.id || reviewReadyPosts.length === 0) return;
    setBusyAction('bulk-approve');
    setError('');
    setActionMessage('');
    try {
      const response = await newAuth.makeRequest('/social-posts/bulk-approve', {
        method: 'POST',
        body: JSON.stringify({ post_ids: reviewReadyPosts.map((post) => post.id) }),
      });
      await loadSocialPosts(currentPlan.id);
      const approvedCount = Array.isArray(response.posts) ? response.posts.length : 0;
      if (approvedCount > 0) {
        setActionMessage(`${publicationApprovalFeedback[language][1]} · ${countFormat.format(approvedCount)}`);
      }
      if (approvedCount < reviewReadyPosts.length) setError(publicationApprovalFeedback[language][2]);
    } catch (approveError) {
      setError(language === 'ru' && approveError instanceof Error ? approveError.message : publicationApprovalFeedback[language][2]);
    } finally {
      setBusyAction('');
    }
  };

  const queueApprovedPosts = async () => {
    if (!currentPlan?.id || approvedPosts.length === 0) return;
    setBusyAction('bulk-queue');
    setError('');
    setActionMessage('');
    try {
      const response = await newAuth.makeRequest('/social-posts/bulk-queue', {
        method: 'POST',
        body: JSON.stringify({ post_ids: approvedPosts.map((post) => post.id) }),
      });
      await loadSocialPosts(currentPlan.id);
      const handledCount = Array.isArray(response.posts)
        ? response.posts.filter((post: SocialPost) => isQueuedOrHandledStatus(post.status)).length
        : 0;
      if (handledCount > 0) {
        setActionMessage(publicationQueueFeedback[language][0].replace('{count}', countFormat.format(handledCount)));
      }
      if (handledCount < approvedPosts.length) setError(publicationQueueFeedback[language][1]);
    } catch (queueError) {
      setError(language === 'ru' && queueError instanceof Error ? queueError.message : publicationQueueFeedback[language][1]);
    } finally {
      setBusyAction('');
    }
  };

  const prepareSelectedItem = async (forceVariants = false) => {
    if (!selectedItem || !currentPlan?.id) return [];
    setBusyAction('prepare');
    setError('');
    setActionMessage('');
    const [preservedText, removedText, updatedText, preparedText, failedText] = publicationVariantFeedback[language];
    const countFormat = localizedNumberFormat(language);
    try {
      const selectedPlatforms = selectedChannelKeys(publicationChannels);
      if (selectedPlatforms.length === 0) {
        setError(saveCopy[2]);
        return [];
      }
      const saveResponse = await newAuth.makeRequest(`/content-plans/items/${encodeURIComponent(selectedItem.id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          expected_version: selectedItem.version,
          theme: themeEdits[selectedItem.id] ?? selectedItem.theme ?? '',
          scheduled_for: dateEdits[selectedItem.id] ?? selectedItem.scheduled_for ?? '',
          draft_text: draftEdits[selectedItem.id] ?? selectedItem.draft_text ?? '',
          selected_channels: selectedPlatforms,
        }),
      });
      if (saveResponse.plan) setCurrentPlan(saveResponse.plan);
      const response = await newAuth.makeRequest('/content-plans/social-posts/bulk-prepare', {
        method: 'POST',
        body: JSON.stringify({
          item_ids: [selectedItem.id],
          platforms: selectedPlatforms,
          replace_platforms: true,
          force_variants: forceVariants,
        }),
      });
      const removed = Array.isArray(response.removed_platforms) ? response.removed_platforms.length : 0;
      const preserved = Array.isArray(response.preserved_platforms) ? response.preserved_platforms.length : 0;
      setActionMessage(
        preserved > 0
          ? preservedText.replace('{count}', countFormat.format(preserved))
          : removed > 0
            ? removedText.replace('{count}', countFormat.format(removed))
            : forceVariants
              ? updatedText.replace('{count}', countFormat.format(selectedPlatforms.length))
              : preparedText.replace('{count}', countFormat.format(selectedPlatforms.length)),
      );
      return await loadSocialPosts(currentPlan.id);
    } catch (prepareError) {
      setError(language === 'ru' && prepareError instanceof Error ? prepareError.message : failedText);
      return [];
    } finally {
      setBusyAction('');
    }
  };

  const editorCopy = platformTextCopy[language];
  const savePlatformText = async (post: SocialPost) => {
    if (!currentPlan?.id || !post.id) return;
    setBusyAction(`platform-text-${post.id}`);
    setError('');
    setActionMessage('');
    try {
      await newAuth.makeRequest(`/social-posts/${encodeURIComponent(post.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          platform_text: platformTextEdits[post.id] ?? post.platform_text ?? '',
          base_text: post.base_text || draftEdits[selectedItem?.id || ''] || '',
          expected_updated_at: post.updated_at || '',
        }),
      });
      await loadSocialPosts(currentPlan.id);
      setEditingPlatformPostId('');
      setActionMessage(editorCopy[5].replace('{platform}', platformShortLabel(post, language)));
    } catch (platformError) {
      setError(language === 'ru' && platformError instanceof Error ? platformError.message : editorCopy[6]);
    } finally {
      setBusyAction('');
    }
  };

  const resultCopy = publicationResultCopy[language];
  const recordPublishedResult = async (post: SocialPost, eventType: 'inquiry' | 'lead') => {
    if (!currentPlan?.id) return;
    setBusyAction(`result-${post.id}-${eventType}`);
    setError('');
    setActionMessage('');
    try {
      await newAuth.makeRequest(`/social-posts/${encodeURIComponent(post.id)}/attribution-events`, {
        method: 'POST',
        body: JSON.stringify({ event_type: eventType, value: 1, event_source: 'manual' }),
      });
      await loadSocialPosts(currentPlan.id);
      setActionMessage(eventType === 'lead' ? resultCopy[8] : resultCopy[7]);
    } catch (resultError) {
      setError(language === 'ru' && resultError instanceof Error ? resultError.message : resultCopy[9]);
    } finally {
      setBusyAction('');
    }
  };

  const isCurrentPublicationScope = useLatestCallback((planId: string, loadSequence: number) => (
    currentPlan?.id === planId && contentLoadSequenceRef.current === loadSequence
  ));

  const confirmationCopy = publicationConfirmationCopy[language];
  const markPlacementPublished = async (post: SocialPost, existingReceipt?: string) => {
    if (!currentPlan?.id) return;
    const planId = currentPlan.id;
    const loadSequence = contentLoadSequenceRef.current;
    const reconciliation = String(post.status || '').toLowerCase() === 'publishing';
    if (reconciliation && !existingReceipt?.trim()) return;
    const receipt = existingReceipt ?? (typeof window === 'undefined'
      ? ''
      : window.prompt(confirmationCopy[4], ''));
    if (receipt === null) return;
    const receiptIsId = reconciliation && !/^https?:\/\//i.test(receipt.trim());
    setBusyAction(`manual-published-${post.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/social-posts/${encodeURIComponent(post.id)}/mark-manual-published`, {
        method: 'POST',
        body: JSON.stringify({
          provider_post_url: receiptIsId ? '' : receipt.trim(),
          ...(receiptIsId ? { provider_post_id: receipt.trim() } : {}),
          content_confirmed: reconciliation || Boolean(manualContentConfirmed[post.id]),
        }),
      });
      if (!isCurrentPublicationScope(planId, loadSequence)) return;
      await loadSocialPosts(planId, loadSequence);
      if (isCurrentPublicationScope(planId, loadSequence)) {
        setActionMessage(confirmationCopy[5].replace('{platform}', platformShortLabel(post, language)));
      }
    } catch (markError) {
      if (isCurrentPublicationScope(planId, loadSequence)) {
        setError(language === 'ru' && markError instanceof Error ? markError.message : confirmationCopy[6]);
      }
    } finally {
      setBusyAction((currentAction) => currentAction === `manual-published-${post.id}` ? '' : currentAction);
    }
  };

  const preparationCopy = manualPreparationCopy[language];
  const openManualPublish = async (post: SocialPost) => {
    if (!currentPlan?.id) return;
    setBusyAction(`manual-publish-${post.id}`);
    setError('');
    try {
      await newAuth.makeRequest(`/social-posts/${encodeURIComponent(post.id)}/use-manual-publish`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Ручное размещение выбрано в контент-плане.' }),
      });
      await loadSocialPosts(currentPlan.id);
      setActionMessage(preparationCopy[2].replace('{platform}', platformShortLabel(post, language)));
      setChannelDetailsOpen(true);
    } catch (manualError) {
      setError(language === 'ru' && manualError instanceof Error ? manualError.message : preparationCopy[3]);
    } finally {
      setBusyAction('');
    }
  };

  const approveSelectedItem = async () => {
    if (!selectedItem || !currentPlan?.id) return;
    const [savedAndApproved, approved, approvalFailed] = publicationApprovalFeedback[language];
    setBusyAction('approve');
    setError('');
    setActionMessage('');
    try {
      const currentDraftText = String(draftEdits[selectedItem.id] ?? selectedItem.draft_text ?? '');
      const currentTheme = String(themeEdits[selectedItem.id] ?? selectedItem.theme ?? '');
      const currentDate = String(dateEdits[selectedItem.id] ?? selectedItem.scheduled_for ?? '');
      const selectedPlatforms = selectedChannelKeys(publicationChannels);
      if (selectedPlatforms.length === 0) {
        setError(saveCopy[2]);
        return;
      }
      const storedPlatforms = resolveItemSelectedChannels(selectedItem, selectedPosts, currentPlan);
      const channelsChanged = publicationChannelsTouched && !sameSelectedChannels(selectedPlatforms, storedPlatforms);
      const draftChanged = currentDraftText !== String(selectedItem.draft_text ?? '');
      const itemChanged = draftChanged
        || currentTheme !== String(selectedItem.theme ?? '')
        || normalizeIsoDate(currentDate) !== normalizeIsoDate(selectedItem.scheduled_for)
        || channelsChanged;

      if (itemChanged) {
        const saveResponse = await newAuth.makeRequest(`/content-plans/items/${encodeURIComponent(selectedItem.id)}`, {
          method: 'PUT',
          body: JSON.stringify({
            expected_version: selectedItem.version,
            theme: currentTheme,
            scheduled_for: currentDate,
            draft_text: currentDraftText,
            selected_channels: selectedPlatforms,
          }),
        });
        if (saveResponse.plan) setCurrentPlan(saveResponse.plan);
      }

      let posts = postsByItem[selectedItem.id] || [];
      if (posts.length === 0 || itemChanged) {
        const prepareResponse = await newAuth.makeRequest('/content-plans/social-posts/bulk-prepare', {
          method: 'POST',
          body: JSON.stringify({
            item_ids: [selectedItem.id],
            platforms: selectedPlatforms,
            replace_platforms: true,
          }),
        });
        posts = Array.isArray(prepareResponse.posts)
          ? prepareResponse.posts.filter((post: SocialPost) => post.content_plan_item_id === selectedItem.id)
          : [];
      }
      const postIds = posts
        .filter((post) => !['queued', 'publishing', 'published'].includes(String(post.status || '').toLowerCase()))
        .map((post) => post.id)
        .filter(Boolean);
      if (postIds.length === 0) return;
      const approveResponse = await newAuth.makeRequest('/social-posts/bulk-approve', {
        method: 'POST',
        body: JSON.stringify({ post_ids: postIds }),
      });
      const failedApprovals = Array.isArray(approveResponse.failed) ? approveResponse.failed : [];
      if (failedApprovals.length > 0) {
        throw new Error(String(failedApprovals[0]?.error || approvalFailed));
      }
      await loadSocialPosts(currentPlan.id);
      setActionMessage(itemChanged ? savedAndApproved : approved);
    } catch (approveError) {
      setError(language === 'ru' && approveError instanceof Error ? approveError.message : approvalFailed);
    } finally {
      setBusyAction('');
    }
  };

  const queueSelectedItem = async () => {
    if (!selectedItem || !currentPlan?.id) return;
    const [prepare, , approve, blocked, scheduled, noneReady] = publicationScheduleHelp[language];
    const [handled, failed] = publicationQueueFeedback[language];
    setBusyAction('queue');
    setError('');
    setActionMessage('');
    try {
      const posts = postsByItem[selectedItem.id] || [];
      const postIds = posts
        .filter((post) => String(post.status || '').toLowerCase() === 'approved')
        .map((post) => post.id)
        .filter(Boolean);
      if (postIds.length === 0) {
        if (posts.length === 0) {
          setError(prepare);
        } else if (posts.some((post) => String(post.status || '').toLowerCase() === 'needs_review')) {
          setError(approve);
        } else if (posts.some((post) => isAutomaticSendBlockedStatus(post.status) || isPlatformRuleBlocked(post))) {
          const blockedPosts = posts.filter((post) => isAutomaticSendBlockedStatus(post.status) || isPlatformRuleBlocked(post));
          const blockedLabels = blockedPosts.map((post) => platformShortLabel(post, language)).filter(Boolean).join(', ');
          const firstError = getPrimaryBlockedPostMessage(blockedPosts);
          setError(
            language !== 'ru' ? [blockedLabels, blocked].filter(Boolean).join(' · ') : firstError
              ? `${blockedLabels || 'Каналы'} не готовы: ${firstError}`
              : `${blockedLabels || 'Каналы'} не готовы. Подключите API-каналы или используйте контролируемое размещение.`,
          );
        } else if (posts.some((post) => isQueuedOrHandledStatus(post.status))) {
          setError(scheduled);
        } else {
          setError(noneReady);
        }
        return;
      }
      const response = await newAuth.makeRequest('/social-posts/bulk-queue', {
        method: 'POST',
        body: JSON.stringify({ post_ids: postIds }),
      });
      const queuedPosts = Array.isArray(response.posts) ? response.posts : [];
      const blockedPosts = queuedPosts.filter((post: SocialPost) => isAutomaticSendBlockedStatus(post.status) || isPlatformRuleBlocked(post));
      const handledPosts = queuedPosts.filter((post: SocialPost) => isQueuedOrHandledStatus(post.status));
      await loadSocialPosts(currentPlan.id);
      if (blockedPosts.length > 0) {
        const blockedLabels = blockedPosts.map((post: SocialPost) => platformShortLabel(post, language)).filter(Boolean).join(', ');
        const firstError = getPrimaryBlockedPostMessage(blockedPosts);
        setError(
          language !== 'ru' ? [blockedLabels, blocked].filter(Boolean).join(' · ') : firstError
            ? `${blockedLabels || 'Каналы'} не готовы: ${firstError}`
            : `${blockedLabels || 'Каналы'} не готовы. Сначала подключите API-ключи, выберите канал или разрешите контролируемое размещение.`,
        );
        return;
      }
      if (handledPosts.length > 0) {
        setActionMessage(handled.replace('{count}', localizedNumberFormat(language).format(handledPosts.length)));
      }
    } catch (queueError) {
      setError(language === 'ru' && queueError instanceof Error ? queueError.message : failed);
    } finally {
      setBusyAction('');
    }
  };

  const createPlan = async () => {
    if (!currentBusinessId) return;
    if (getSelectedCount(createDraft.channels) === 0) {
      setError(chooseChannel);
      return;
    }
    const generationStartedAt = Date.now();
    const normalizedPeriodDays = allowedPlanPeriods.includes(createDraft.periodDays)
      ? createDraft.periodDays
      : allowedPlanPeriods[0] || 30;
    setGenerating(true);
    setCreateOpen(false);
    setGenerationProgress(8);
    setGenerationCards(2);
    setCreateDraft((prev) => ({ ...prev, periodDays: normalizedPeriodDays }));
    setError('');
    try {
      const response = await newAuth.makeRequest('/content-plans/generate', {
        method: 'POST',
        body: JSON.stringify({
          business_id: currentBusinessId,
          scope_type: selectedScopeOption?.scope_type || 'single_business',
          scope_target_id: selectedScopeOption?.scope_target_id || currentBusinessId,
          period_days: normalizedPeriodDays,
          language,
          density: createDraft.frequency === 'active' ? 'active' : createDraft.frequency === 'light' ? 'light' : 'standard',
          content_mix: {
            services: true,
            seo: true,
            sales: Boolean(createDraft.contentTypes.promos),
            audit: Boolean(createDraft.contentTypes.faq || createDraft.contentTypes.reviews),
            seasonal: Boolean(createDraft.contentTypes.seasonal),
            channels: CHANNELS.filter((channel) => createDraft.channels[channel.key]).map((channel) => channel.key),
          },
        }),
      });
      const plan = response.plan || null;
      setCurrentPlan(plan);
      if (plan?.id) {
        await loadSocialPosts(plan.id);
      }
      const plansResponse = await newAuth.makeRequest(`/content-plans?business_id=${encodeURIComponent(currentBusinessId)}`, { method: 'GET' });
      setPlans(workingContentPlans(Array.isArray(plansResponse.plans) ? plansResponse.plans : []));
      const elapsed = Date.now() - generationStartedAt;
      const remainingDelay = Math.max(750, PLAN_GENERATION_MIN_DURATION_MS - elapsed);
      window.setTimeout(() => {
        setGenerationProgress(100);
        setGenerationCards(Math.max(32, normalizedPeriodDays));
        setGenerating(false);
      }, remainingDelay);
    } catch (createError) {
      setGenerating(false);
      setError(language === 'ru' && createError instanceof Error ? createError.message : createFailed);
    }
  };

  const deletePlanCopy = calendarDeleteCopy[language];
  const deleteCurrentPlan = async () => {
    if (!currentBusinessId || !currentPlan?.id) return;
    setBusyAction('delete-plan');
    setError('');
    setActionMessage('');
    try {
      await newAuth.makeRequest(`/content-plans/${encodeURIComponent(currentPlan.id)}`, { method: 'DELETE' });
      const plansResponse = await newAuth.makeRequest(`/content-plans?business_id=${encodeURIComponent(currentBusinessId)}`, { method: 'GET' });
      const nextPlans = workingContentPlans(Array.isArray(plansResponse.plans) ? plansResponse.plans : []);
      setPlans(nextPlans);
      setSelectedItemId('');
      setSocialPosts([]);
      setSocialSummary(null);
      setDeletePlanOpen(false);
      const nextPlan = nextPlans.find((plan) => plan.id !== currentPlan.id) || nextPlans[0] || null;
      if (nextPlan?.id) {
        await loadCurrentPlan(nextPlan.id);
      } else {
        setCurrentPlan(null);
      }
      setActionMessage(deletePlanCopy[6]);
    } catch (deleteError) {
      setError(language === 'ru' && deleteError instanceof Error ? deleteError.message : deletePlanCopy[7]);
    } finally {
      setBusyAction('');
    }
  };

  const toggleContentType = (key: string) => {
    setCreateDraft((prev) => ({
      ...prev,
      contentTypes: { ...prev.contentTypes, [key]: !prev.contentTypes[key] },
    }));
  };

  const toggleChannel = (key: string) => {
    setCreateDraft((prev) => ({
      ...prev,
      channels: { ...prev.channels, [key]: !prev.channels[key] },
    }));
  };

  const togglePublicationChannel = (key: string) => {
    setPublicationChannels((previous) => ({ ...previous, [key]: !previous[key] }));
    setPublicationChannelsTouched(true);
  };

  const renderPlanModal = () => (
    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
      <DialogContent className="max-w-3xl rounded-3xl border-slate-200 p-0">
        <div className="p-6">
          <DialogHeader>
            <DialogTitle className="text-2xl">{planTitle}</DialogTitle>
            <DialogDescription>
              {planIntro}
            </DialogDescription>
          </DialogHeader>

          {createStep === 'setup' ? (
            <div className="mt-6 grid gap-5">
              <div>
                <div className="text-sm font-semibold text-slate-900">{goalLabel}</div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {[
                    ['leads', leads],
                    ['awareness', awareness],
                    ['promos', promotions],
                    ['presence', presence],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={createDraft.goal === key}
                        onClick={() => setCreateDraft((prev) => ({ ...prev, goal: key }))}
                      className={cn(
                        'rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors',
                        createDraft.goal === key ? 'border-slate-950 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{frequencyLabel}</div>
                  <div className="mt-2 grid gap-2">
                    {[
                      ['light', twice],
                      ['standard', threeTimes],
                      ['active', daily],
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={createDraft.frequency === key}
                        onClick={() => setCreateDraft((prev) => ({ ...prev, frequency: key }))}
                        className={cn(
                          'rounded-2xl border px-4 py-3 text-left text-sm transition-colors',
                          createDraft.frequency === key ? 'border-slate-950 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">{periodLabel}</div>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {allowedPlanPeriods.map((days) => (
                      <button
                        key={days}
                        type="button"
                        aria-pressed={createDraft.periodDays === days}
                        onClick={() => setCreateDraft((prev) => ({ ...prev, periodDays: days }))}
                        className={cn(
                          'rounded-2xl border px-3 py-3 text-sm font-medium transition-colors',
                          createDraft.periodDays === days ? 'border-slate-950 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                        )}
                      >
                        {dayFormat.format(days)}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 text-xs leading-5 text-slate-500">
                    {availablePeriods}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold text-slate-900">{formats}</div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {[['news', news], ['promos', offers], ['faq', faq], ['reviews', reviews], ['cases', cases], ['stories', stories], ['seasonal', seasonal], ['reminders', reminders]].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={Boolean(createDraft.contentTypes[key])}
                        onClick={() => toggleContentType(key)}
                      className={cn(
                        'flex items-center gap-2 rounded-2xl border px-3 py-3 text-sm transition-colors',
                        createDraft.contentTypes[key] ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      <Check className={cn('h-4 w-4', createDraft.contentTypes[key] ? 'opacity-100' : 'opacity-20')} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid gap-5">
              <div>
                <div className="text-sm font-semibold text-slate-900">{channelsLabel}</div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {CHANNELS.map((channel) => (
                    <button
                      key={channel.key}
                      type="button"
                      aria-pressed={Boolean(createDraft.channels[channel.key])}
                        onClick={() => toggleChannel(channel.key)}
                      className={cn(
                        'rounded-2xl border px-4 py-3 text-left transition-colors',
                        createDraft.channels[channel.key] ? 'border-slate-950 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
                        <span>{formatPlatformLabel(channel.key, language)}</span>
                        {createDraft.channels[channel.key] ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4 opacity-40" />}
                      </div>
                      <div className={cn('mt-1 text-xs', createDraft.channels[channel.key] ? 'text-slate-300' : 'text-slate-500')}>
                        {channel.mode === 'controlled' ? controlled : connected}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-3xl bg-slate-950 p-5 text-white">
                <div className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">{summary}</div>
                <div className="mt-3 text-3xl font-semibold">
                  {planCount(publications, plannedPublicationCount(createDraft.periodDays, createDraft.frequency))}
                </div>
                <div className="mt-4 grid gap-2 text-sm text-slate-300 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white/10 px-3 py-3">{planCount(formatsCount, getSelectedCount(createDraft.contentTypes))}</div>
                  <div className="rounded-2xl bg-white/10 px-3 py-3">{planCount(channelsCount, getSelectedCount(createDraft.channels))}</div>
                  <div className="rounded-2xl bg-white/10 px-3 py-3">{dayFormat.format(createDraft.periodDays)}</div>
                </div>
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="border-t border-slate-100 px-6 py-4">
          {createStep === 'preview' ? (
            <Button type="button" variant="outline" onClick={() => setCreateStep('setup')}>
              {back}
            </Button>
          ) : null}
          {createStep === 'setup' ? (
            <Button type="button" onClick={() => setCreateStep('preview')} className="bg-slate-950 text-white hover:bg-slate-800">
              {next}
            </Button>
          ) : (
            <Button type="button" onClick={createPlan} disabled={getSelectedCount(createDraft.channels) === 0} className="bg-slate-950 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500">
              {create}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  const renderDeletePlanDialog = () => (
    <Dialog open={deletePlanOpen} onOpenChange={setDeletePlanOpen}>
      <DialogContent className="max-w-lg rounded-3xl border-slate-200">
        <DialogHeader>
          <DialogTitle>{deletePlanCopy[0]}</DialogTitle>
          <DialogDescription>
            {deletePlanCopy[1].replace('{plan}', () => currentPlan?.title || deletePlanCopy[2])}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => setDeletePlanOpen(false)} disabled={busyAction === 'delete-plan'}>
            {deletePlanCopy[3]}
          </Button>
          <Button
            type="button"
            onClick={deleteCurrentPlan}
            disabled={busyAction === 'delete-plan'}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {busyAction === 'delete-plan' ? deletePlanCopy[5] : deletePlanCopy[4]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  const renderCalendarCard = (item: PlanItem) => {
    const posts = postsByItem[item.id] || [];
    const calendarState = getCalendarItemState(item, posts, currentPlan);
    const channels = resolveItemSelectedChannels(item, posts, currentPlan);
    const canDrag = !posts.some((post) => ['publishing', 'published'].includes(String(post.status || '').toLowerCase()));
    const [move, locked, channelLabel, isConnected, isDisconnected] = calendarCardCopy[language];
    return (
      <button
        key={item.id}
        type="button"
        draggable={canDrag && !busyAction}
        onDragStart={(event) => {
          if (!canDrag) { event.preventDefault(); return; }
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', item.id);
          setDraggedItemId(item.id);
        }}
        onDragEnd={() => { setDraggedItemId(''); setDropTargetDate(''); }}
        onClick={(event) => openItem(item, event.currentTarget)}
        aria-label={`${item.theme || item.goal || calendarCopy.publication}, ${formatDate(item.scheduled_for, language)}${canDrag ? ` · ${move}` : ''}`}
        title={canDrag ? move : locked}
        className={cn('w-full min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-left shadow-sm transition-[border-color,box-shadow,opacity] hover:border-slate-300 hover:shadow-md', canDrag && 'cursor-grab active:cursor-grabbing', draggedItemId === item.id && 'opacity-50')}
      >
        <div className="flex items-start gap-1">
          {canDrag ? <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" /> : null}
          <span className="line-clamp-2 min-w-0 break-normal text-[13px] font-semibold leading-[1.35] text-slate-950" title={item.theme || item.goal || calendarCopy.publication}>
            {item.theme || item.goal || calendarCopy.publication}
          </span>
        </div>
        <div className="mt-2 flex min-h-6 min-w-0 flex-wrap items-center gap-1" aria-label={channelLabel}>
          {channels.map((channel) => {
            const config = CALENDAR_CHANNEL_ICONS[channel];
            if (!config) return null;
            const channelPost = posts.find((post) => String(post.platform || '').trim() === channel);
            const connected = Boolean(channelPost?.external_account_id);
            const label = CHANNELS.find((entry) => entry.key === channel)?.label || channel;
            const ChannelIcon = config.Icon;
            return (
              <span
                key={channel}
                role="img"
                title={`${label} · ${connected ? isConnected : isDisconnected}`}
                aria-label={`${label}: ${connected ? isConnected : isDisconnected}`}
                className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-50', connected ? config.active : 'text-slate-300')}
              >
                <ChannelIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            );
          })}
        </div>
        <div className="mt-1.5 flex min-w-0 flex-col items-start gap-1">
          <span title={localizeContentCalendarStatus(calendarState.status, calendarCopy)} className={cn('inline-flex max-w-full min-w-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold leading-4 ring-1', getStatusClassName(calendarState.status))}>
            <span className="line-clamp-1">{localizeContentCalendarStatus(calendarState.status, calendarCopy)}</span>
          </span>
          <span title={localizeContentCalendarStatus(calendarState.action, calendarCopy)} className={cn('inline-flex max-w-full min-w-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold leading-4 ring-1', getStatusClassName(calendarState.action))}>
            <span className="line-clamp-1">{localizeContentCalendarStatus(calendarState.action, calendarCopy)}</span>
          </span>
        </div>
      </button>
    );
  };

  const renderCalendar = () => (
    <div className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-2">
        <div className="grid min-w-[1120px] grid-cols-7 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200">
          {calendarCopy.weekdays.map((day) => (
            <div key={day} className="min-w-0 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              {day}
            </div>
          ))}
          {visibleDays.map((day) => {
            const key = toIsoDate(day);
            const dayItems = calendarItemsByDate[key] || [];
            const isCurrentMonth = day.getMonth() === new Date().getMonth();
            return (
              <div
                key={key}
                data-calendar-date={key}
                onDragOver={(event) => {
                  if (!draggedItemId || busyAction) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  setDropTargetDate(key);
                }}
                onDragLeave={(event) => {
                  if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropTargetDate('');
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const itemId = event.dataTransfer.getData('text/plain') || draggedItemId;
                  const draggedItem = items.find((candidate) => candidate.id === itemId);
                  setDraggedItemId('');
                  setDropTargetDate('');
                  if (draggedItem) void moveCalendarItem(draggedItem, key);
                }}
                className={cn(
                  'min-w-0 overflow-hidden min-h-[150px] bg-white p-2 transition-colors',
                  !isCurrentMonth && view === 'month' ? 'bg-slate-50/70 text-slate-600' : '',
                  dropTargetDate === key && 'bg-blue-50 ring-2 ring-inset ring-blue-400',
                )}
              >
                <div className="mb-2 text-xs font-semibold text-slate-600">
                  {day.getDate()}
                </div>
                <div className="space-y-2">
                  {dayItems.slice(0, 3).map(renderCalendarCard)}
                  {dayItems.length > 3 ? (
                    <div className="rounded-xl bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                      {calendarCopy.more} {countFormat.format(dayItems.length - 3)}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderList = () => (
    <div className="rounded-[28px] border border-slate-200 bg-white p-3 shadow-sm">
      <div className="divide-y divide-slate-100">
        {items.map((item) => {
          const posts = postsByItem[item.id] || [];
          const calendarState = getCalendarItemState(item, posts, currentPlan);
          return (
            <button
              key={item.id}
              type="button"
              onClick={(event) => openItem(item, event.currentTarget)}
              className="flex w-full min-w-0 flex-col gap-3 overflow-hidden px-3 py-4 text-left transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="break-words text-sm font-semibold text-slate-950 [overflow-wrap:anywhere]">{item.theme || item.goal || calendarCopy.publication}</div>
                <div className="mt-1 text-sm text-slate-500">{formatDate(item.scheduled_for, language)} · {calendarCardCopy[language][2]} · {countFormat.format(resolveItemSelectedChannels(item, posts, currentPlan).length)}</div>
              </div>
              <div className="flex min-w-0 max-w-full flex-wrap gap-2 sm:justify-end">
                <span className={cn('inline-flex max-w-full min-w-0 items-center justify-center whitespace-normal break-words rounded-full px-3 py-1 text-center text-xs font-semibold ring-1 [overflow-wrap:anywhere]', getStatusClassName(calendarState.status))}>
                  {localizeContentCalendarStatus(calendarState.status, calendarCopy)}
                </span>
                <span className={cn('inline-flex max-w-full min-w-0 items-center justify-center whitespace-normal break-words rounded-full px-3 py-1 text-center text-xs font-semibold ring-1 [overflow-wrap:anywhere]', getStatusClassName(calendarState.action))}>
                  {localizeContentCalendarStatus(calendarState.action, calendarCopy)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const emptyCalendar = calendarEmptyCopy[language];
  const renderEmptyState = () => (
    <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
            <Sparkles className="h-4 w-4" />
            {emptyCalendar[0]}
          </div>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-950">
            {emptyCalendar[1]}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
            {emptyCalendar[2]}
          </p>
          <Button type="button" onClick={() => setCreateOpen(true)} className="mt-6 rounded-2xl bg-slate-950 px-5 py-6 text-base text-white hover:bg-slate-800">
            {emptyCalendar[3]}
          </Button>
        </div>
        <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-4 opacity-70">
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 28 }, (_, index) => (
              <div key={index} className="min-h-20 rounded-2xl bg-white p-2 shadow-sm">
                <div className="text-xs font-semibold text-slate-300">{countFormat.format(index + 1)}</div>
                {[2, 4, 7, 9, 12, 15, 18, 22, 25].includes(index) ? (
                  <div className="mt-2 rounded-xl bg-slate-900/10 px-2 py-1 text-[10px] font-semibold text-slate-500">
                    {emptyCalendar[4]}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const generationCopy = calendarGenerationCopy[language];
  const generationPercent = localizedNumberFormat(language, { style: 'percent' });
  const renderGenerating = () => (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{generationCopy[0]}</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950">{countProgress(generationCopy[1], generationCards, Math.max(32, createDraft.periodDays))}</div>
          </div>
          <div className="text-sm font-medium text-slate-500">{generationPercent.format(generationProgress / 100)}</div>
        </div>
        <Progress
          value={generationProgress}
          aria-label={generationCopy[2]}
          className="mt-5 h-3 bg-slate-100"
        />
        <div className="mt-6 grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }, (_, index) => {
            const filled = index < generationCards;
            return (
              <div key={index} className="min-h-24 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <div className="text-xs font-semibold text-slate-300">{countFormat.format(index + 1)}</div>
                {filled ? (
                  <div className="mt-2 animate-in fade-in slide-in-from-bottom-1 rounded-xl bg-slate-950 px-2 py-1.5 text-[10px] font-semibold text-white">
                    {calendarCopy.publication}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <div className="rounded-[28px] border border-slate-200 bg-slate-950 p-5 text-white shadow-sm">
        <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">{generationCopy[3]}</div>
        <div className="mt-5 space-y-4 text-sm">
          {[
            [generationCopy[4], generationProgress > 10],
            [generationCopy[5], generationProgress > 24],
            [generationCopy[6], generationProgress > 38],
            [generationCopy[7], generationProgress > 52],
            [generationCopy[8], generationProgress > 66],
          ].map(([label, done]) => (
            <div key={String(label)} className="flex items-center gap-3">
              {done ? <CheckCircle2 className="h-5 w-5 text-emerald-300" /> : <Loader2 className="h-5 w-5 animate-spin text-slate-500" />}
              <span className={done ? 'text-white' : 'text-slate-400'}>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderAiSidebar = () => (
    <aside className="space-y-4">
      <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
        <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{calendarCopy.today}</div>
        <div className="mt-4 space-y-3">
          <Insight icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} text={`${calendarCopy.createdPosts}: ${countFormat.format(items.filter(itemHasUsableText).length)}`} />
          <Insight icon={<AlertCircle className="h-4 w-4 text-amber-600" />} text={`${calendarCopy.requiresReview} · ${countFormat.format(needsReviewCount)}`} />
          <Insight icon={<Lightbulb className="h-4 w-4 text-blue-600" />} text={calendarCopy.eventSuggestion} detail={calendarCopy.eventReason} />
          <Insight icon={<Star className="h-4 w-4 text-violet-600" />} text={calendarCopy.competitorSuggestion} detail={calendarCopy.competitorReason} />
          <Insight icon={<Eye className="h-4 w-4 text-slate-600" />} text={calendarCopy.photoSuggestion} detail={calendarCopy.photoReason} />
        </div>
      </div>
      <div className="rounded-[28px] border border-slate-200 bg-slate-950 p-5 text-white shadow-sm">
        <div className="text-sm font-semibold text-slate-300">{calendarCopy.nextAction}</div>
        <div className="mt-2 text-xl font-semibold">
          {needsReviewCount > 0 ? calendarCopy.reviewPosts : nextItem ? calendarCopy.nearestReady : calendarCopy.createPlan}
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          {needsReviewCount > 0
            ? calendarCopy.reviewHint
            : nextItem
              ? fillContentCalendarTemplate(calendarCopy.nextHint, { date: formatDate(nextItem.scheduled_for, language) })
              : calendarCopy.prepareHint}
        </p>
      </div>
    </aside>
  );

  const [mediaTitle, mediaIntro, quotaText, uploadLabel, uploadingLabel, refreshingLabel, coverageLabel,
    noCoverage, photoCount, photoUse, toShoot, suggestions, analyzeOnce, picks, reuse, allPhotos, mapPhotos,
    postPhotos, weakPhotos, loadingMedia, analyzed, analysisFailed, waitingAnalysis, newPhoto,
    platformsPending, cloudOriginal, downloadLabel, analyzingLabel, analyzeLabel, emptyMedia, startPhotos,
    emptyHint, missingCategories, coverageComplete, noMatches] = contentMediaLibraryCopy[language];
  const photoCategory = (key?: string) => contentPhotoCategoryLabel(language, key);
  const resultNumber = localizedNumberFormat(language);
  const photoPercent = localizedNumberFormat(language, { style: 'percent', maximumFractionDigits: 0 });
  const coverageText = mediaCoverage?.missing?.length
    ? missingCategories.replace('{categories}', mediaCoverage.missing.slice(0, 4).map(item => photoCategory(item.key)).join(' · '))
    : mediaCoverage && (mediaCoverage.total_assets ?? mediaAssets.length) > 0 && mediaCoverage.missing?.length === 0
      ? coverageComplete : undefined;

  const renderMediaLibrary = () => (
    <div className="space-y-5">
      {currentBusinessId && <><DiskImportPanel key={currentBusinessId} businessId={currentBusinessId} onImported={() => { void loadMediaAssets(); }} /><ExternalDriveVideos key={`videos-${currentBusinessId}`} businessId={currentBusinessId} /></>}
      <main className="space-y-5">
        <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{contentCopy.media}</div>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{mediaTitle}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                {mediaIntro}
              </p>
              {photoAnalysisQuota ? (
                <p className="mt-2 text-sm font-medium text-emerald-700">
                  {quotaText.replace('{remaining}', countFormat.format(Number(photoAnalysisQuota.remaining_analyses || 0))).replace('{total}', countFormat.format(Number(photoAnalysisQuota.granted_analyses || 0)))}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={mediaUploadInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => { void uploadMediaPhotos(event.target.files); }}
              />
              <Button
                type="button"
                onClick={() => mediaUploadInputRef.current?.click()}
                disabled={mediaUploading}
                className="rounded-2xl bg-slate-950 px-5 py-6 text-white hover:bg-slate-800"
              >
                {mediaUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                {mediaUploading ? mediaUploadProgress || uploadingLabel : uploadLabel}
              </Button>
              <Button type="button" variant="outline" onClick={loadMediaAssets} disabled={mediaLoading} className="rounded-2xl px-5 py-6">
                {mediaLoading ? refreshingLabel : contentCopy.refresh}
              </Button>
            </div>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-3 xl:grid-cols-[1.1fr_1fr_1.1fr]">
            <div className="rounded-3xl bg-slate-950 p-5 text-white">
              <div className="text-sm text-slate-400">{coverageLabel}</div>
              <div className="mt-2 text-4xl font-semibold tabular-nums">{photoPercent.format(Number(mediaCoverage?.coverage_percent || 0) / 100)}</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">{coverageText || noCoverage}</div>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5">
              <div className="text-sm text-slate-500">{photoCount}</div>
              <div className="mt-2 text-4xl font-semibold text-slate-950 tabular-nums">{countFormat.format(mediaAssets.length)}</div>
              <div className="mt-2 text-sm leading-6 text-slate-500">{photoUse}</div>
            </div>
            <div className="rounded-3xl bg-amber-50 p-5">
              <div className="text-sm text-amber-800">{toShoot}</div>
              <div className="mt-2 text-sm leading-6 text-amber-900">
                {coverageText || suggestions}
              </div>
            </div>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {[
              analyzeOnce, picks, reuse,
            ].map((text) => (
              <div key={text} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium leading-5 text-slate-600">
                {text}
              </div>
            ))}
          </div>
        </div>

        {mediaError ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
            {mediaError}
          </div>
        ) : null}
        {mediaActionMessage ? (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {mediaActionMessage}
          </div>
        ) : null}
        {mediaAttentionMessage ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium leading-6 text-amber-900">
            {mediaAttentionMessage}
          </div>
        ) : null}

        <div className="rounded-[28px] border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {[
              ['all', `${allPhotos} · ${countFormat.format(mediaAssets.length)}`],
              ['maps', mapPhotos],
              ['posts', postPhotos],
              ['weak', weakPhotos],
            ].map(([key, label]) => (
              <button
                key={String(key)}
                type="button"
                aria-pressed={mediaFilter === key}
                onClick={() => setMediaFilter(key === 'maps' ? 'maps' : key === 'posts' ? 'posts' : key === 'weak' ? 'weak' : 'all')}
                className={cn(
                  'min-h-10 rounded-2xl px-4 py-2 text-sm font-semibold transition-colors',
                  mediaFilter === key ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {mediaLoading ? (
          <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            {loadingMedia}
          </div>
        ) : filteredMediaAssets.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filteredMediaAssets.map((asset) => {
              const imageSrc = photoImageSrc(asset);
              const quality = Number(asset.quality_score || 0);
              const status = String(asset.analysis_status || 'not_analyzed');
              return (
                <div key={asset.id} className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
                  {imageSrc ? (
                    <AuthenticatedImage src={imageSrc} alt={photoCategory(asset.category)} lazy={asset.source === 'disk_reference'} className="h-48 w-full object-cover ring-1 ring-black/10" />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-slate-100 text-slate-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-950">{photoCategory(asset.category)}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          {status === 'analyzed' ? analyzed : status === 'analysis_failed' ? analysisFailed : waitingAnalysis}
                        </div>
                      </div>
                      <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold ring-1', quality >= 55 ? 'bg-emerald-50 text-emerald-700 ring-emerald-100' : quality > 0 ? 'bg-amber-50 text-amber-800 ring-amber-100' : 'bg-slate-100 text-slate-600 ring-slate-200')}>
                        {quality > 0 ? photoPercent.format(quality / 100) : newPhoto}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(asset.suitable_platforms || []).slice(0, 4).map((platform) => (
                        <span key={platform} className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
                          {formatPlatformLabel(platform, language)}
                        </span>
                      ))}
                      {(asset.suitable_platforms || []).length === 0 ? (
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{platformsPending}</span>
                      ) : null}
                    </div>
                    {asset.source === 'disk_reference' && <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">{cloudOriginal}</p>
                      <Button type="button" variant="outline" size="sm" disabled={Boolean(busyAction)}
                        onClick={() => void downloadOriginalPhoto(asset, true)}>{downloadLabel}</Button>
                    </div>}
                    {status !== 'analyzed' ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => { void analyzeMediaAsset(asset.id); }}
                        disabled={mediaAnalyzingId === asset.id}
                        className="w-full rounded-2xl"
                      >
                        {mediaAnalyzingId === asset.id ? analyzingLabel : analyzeLabel}
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : mediaAssets.length > 0 ? (
          <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{noMatches}</div>
        ) : (
          <div className="rounded-[32px] border border-dashed border-slate-200 bg-white p-8 shadow-sm">
            <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                  <ImageIcon className="h-4 w-4" />
                  {emptyMedia}
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-slate-950">{startPhotos}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {emptyHint}
                </p>
                <Button type="button" onClick={() => mediaUploadInputRef.current?.click()} disabled={mediaUploading} className="mt-5 rounded-2xl bg-slate-950 px-5 py-6 text-white hover:bg-slate-800 disabled:bg-slate-300">
                  {mediaUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                  {mediaUploading ? mediaUploadProgress || uploadingLabel : uploadLabel}
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-3 opacity-70">
                {['entrance', 'process', 'result', 'team', 'interior', 'details'].map(photoCategory).map((label) => (
                  <div key={label} className="flex h-28 items-end rounded-3xl bg-slate-100 p-3 text-xs font-semibold text-slate-500">
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );

  const pickerCopy = contentPhotoPickerCopy[language];
  const photoAdvice = contentPhotoRecommendationCopy[language];
  const placementCopy = manualPlacementCopy[language];

  const copyPlacementText = async (text: string) => {
    setError('');
    setActionMessage('');
    try {
      await navigator.clipboard.writeText(text);
      setActionMessage(placementCopy[3]);
    } catch {
      setError(placementCopy[4]);
    }
  };

  const [handoffLabel] = publicationHandoffCopy[language];
  const variantCopy = publicationVariantCopy[language];
  const [detailsPromptTitle, detailsPromptHint, detailsPromptAction] = publicationDetailsPrompt[language];
  const drawerCopy = publicationDrawerCopy[language];
  const detailsCopy = publicationDetailsCopy[language];
  const [factsIntro, factsFallback, factsSave, eventQuestion, detailsQuestion, dateQuestion, sourceQuestion, storyQuestion] = draftFactsCopy[language];
  const factsQuestions = new Map([
    ['infopovod', eventQuestion],
    ['confirmed_details', detailsQuestion],
    ['date_status', dateQuestion],
    ['source', sourceQuestion],
    ['story_facts', storyQuestion],
  ]);
  const alternativesCopy = draftAlternativesCopy[language];
  const draftEditor = draftEditorCopy[language];
  const renderDrawer = () => {
    const item = selectedItem;
    const hasPosts = selectedPosts.length > 0;
    const [failureTitle, failureNextStep, failureSettings] = publicationFailureCopy[language];
    const failedPost = selectedPosts.find((post) => String(post.status || '') === 'failed');
    const currentDraftText = String(draftEdits[item?.id || ''] ?? item?.draft_text ?? '').trim();
    const hasUnsavedDraftChanges = Boolean(item)
      && String(draftEdits[item.id] ?? item.draft_text ?? '') !== String(item.draft_text ?? '');
    const currentItemChannels = selectedChannelKeys(publicationChannels);
    const storedItemChannels = resolveItemSelectedChannels(item, selectedPosts, currentPlan);
    const hasUnsavedItemChanges = Boolean(item) && (
      hasUnsavedDraftChanges
      || String(themeEdits[item.id] ?? item.theme ?? '') !== String(item.theme ?? '')
      || String(contentTypeEdits[item.id] ?? item.content_type ?? '') !== String(item.content_type ?? '')
      || normalizeIsoDate(dateEdits[item.id] ?? item.scheduled_for) !== normalizeIsoDate(item.scheduled_for)
      || publicationChannelsTouched && !sameSelectedChannels(currentItemChannels, storedItemChannels)
    );
    const hasFallbackDraft = itemGenerationSource(item) === 'fallback';
    const hasDraftText = Boolean(currentDraftText) && itemGenerationSource(item) !== 'fallback';
    const storedBrief = item?.metadata_json?.content_brief_v1;
    const storedAlternatives = item?.metadata_json?.content_generation_v2?.variants?.filter((variant) => variant.quality_passed) || [];
    const generation = item ? generationDetails[item.id] || {
      status: itemGenerationSource(item) === 'needs_context' ? 'needs_context' : hasDraftText ? 'generated' : undefined,
      brief: storedBrief,
      missing_fields: storedBrief?.missing_fields,
      questions: storedBrief?.questions,
      sources: storedBrief?.sources,
      alternatives: storedAlternatives,
    } : {};
    const needsContext = generation.status === 'needs_context'
      || generation.source === 'needs_context'
      || itemGenerationSource(item) === 'needs_context';
    const generationBrief = generation.brief || storedBrief;
    const generationSources = generation.sources || generationBrief?.sources || [];
    const generationAlternatives = (generation.alternatives || storedAlternatives).filter((variant) => variant.quality_passed !== false);
    const selectedChannelCount = getSelectedCount(publicationChannels);
    const channelCount = hasPosts ? selectedPosts.length : selectedChannelCount;
    const needsRewriteChannelCount = selectedPosts.filter(postNeedsEditorialRewrite).length;
    const needsReviewChannelCount = selectedPosts.filter((post) => !postNeedsEditorialRewrite(post) && getChannelStatusLabel(post.status) === 'Нужно проверить').length;
    const readyTextChannelCount = selectedPosts.filter((post) => !postNeedsEditorialRewrite(post) && getChannelStatusLabel(post.status) === 'Текст готов').length;
    const approvedPostCount = selectedPosts.filter((post) => String(post.status || '').toLowerCase() === 'approved').length;
    const unresolvedPostCount = selectedPosts.filter((post) => String(post.status || '').toLowerCase() === 'publishing').length;
    const scheduledPostCount = selectedPosts.filter((post) => isQueuedOrHandledStatus(post.status)).length;
    const blockedChannelCount = selectedPosts.filter((post) => isAutomaticSendBlockedStatus(post.status)).length;
    const scheduleAlreadyHandled = scheduledPostCount > 0 && approvedPostCount === 0 && needsReviewChannelCount === 0;
    const canQueueSelectedItem = unresolvedPostCount === 0 && approvedPostCount > 0 && needsReviewChannelCount === 0 && needsRewriteChannelCount === 0;
    const queueNeedsAttention = hasPosts && !canQueueSelectedItem && !scheduleAlreadyHandled;
    const needsPlatformPreparation = hasDraftText && (!hasPosts || hasUnsavedItemChanges);
    const canApproveSelectedItem = hasDraftText
      && unresolvedPostCount === 0
      && hasPosts
      && !hasUnsavedItemChanges
      && needsReviewChannelCount > 0
      && needsRewriteChannelCount === 0;
    const scheduleCopy = publicationScheduleCopy[language];
    const approveButtonLabel = busyAction === 'approve'
      ? scheduleCopy[0]
      : hasUnsavedDraftChanges && canApproveSelectedItem
        ? scheduleCopy[1]
      : canApproveSelectedItem
        ? scheduleCopy[2]
        : scheduleCopy[3];
    const queueButtonLabel = busyAction === 'queue'
      ? scheduleCopy[4]
      : scheduledPostCount > 0 && approvedPostCount === 0
        ? publicationChannelStatus[language][1]
        : scheduleCopy[5];
    const queueTooltip = scheduleCopy[6];
    const [prepareHelp, rewriteHelp, approveHelp, blockedHelp, scheduledHelp, noChannelsHelp] = publicationScheduleHelp[language];
    const queueHelpText = unresolvedPostCount > 0
      ? publicationNextActionCopy[language][3]
      : canQueueSelectedItem
        ? queueTooltip
        : !hasPosts
          ? prepareHelp
          : needsRewriteChannelCount > 0
            ? rewriteHelp
            : needsReviewChannelCount > 0
              ? approveHelp
              : blockedChannelCount > 0
                ? blockedHelp
                : scheduleAlreadyHandled
                  ? scheduledHelp
                  : noChannelsHelp;
    const [confirmChannel, rewriteChannel, reviewChannel, readyChannel, plannedChannels, chosenChannels, chooseChannels] = publicationChannelSummary[language];
    const channelSummary =
      unresolvedPostCount > 0 ? [confirmChannel, unresolvedPostCount]
      : needsRewriteChannelCount > 0 ? [rewriteChannel, needsRewriteChannelCount]
      : needsReviewChannelCount > 0 ? [reviewChannel, needsReviewChannelCount]
      : readyTextChannelCount > 0 ? [readyChannel, readyTextChannelCount]
      : hasPosts ? [plannedChannels, channelCount]
      : selectedChannelCount > 0 ? [chosenChannels, selectedChannelCount]
      : [chooseChannels];
    const [channelSummaryLabel, channelSummaryCount] = channelSummary;
    const channelDetailsId = item ? `content-channels-${item.id}` : 'content-channels';
    const mediaRecommendation = item ? mediaRecommendations[item.id] : null;
    const selectedPhoto = mediaRecommendation?.selected_asset || null;
    const photoSelection = mediaRecommendation?.selection_source;
    const photoStatus = mediaRecommendation?.status;
    const photoTitle = photoStatus === 'unavailable' ? photoAdvice[6]
      : photoSelection === 'manual' ? photoAdvice[4]
      : photoStatus === 'weak' ? photoAdvice[5]
      : selectedPhoto ? photoAdvice[3] : photoAdvice[2];
    const missingPhotoCategories = mediaRecommendation?.coverage?.missing?.slice(0, 4)
      .map(category => photoCategory(category.key));
    const photoCoverageHint = missingPhotoCategories?.length
      ? missingCategories.replace('{categories}', missingPhotoCategories.join(' · '))
      : undefined;
    const photoReason = photoSelection === 'manual' ? photoAdvice[9]
      : photoStatus === 'weak' ? photoAdvice[10]
      : selectedPhoto ? photoAdvice[11].replace('{category}', photoCategory(selectedPhoto.category))
      : photoAdvice[8];
    const photoHints = localizeContentPhotoHints(language, mediaRecommendation?.platform_hints);
    const photoPicker = (
      <Dialog open={photoPickerOpen} onOpenChange={setPhotoPickerOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl border-slate-200 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{pickerCopy[0]}</DialogTitle>
            <DialogDescription>
              {pickerCopy[1]}
            </DialogDescription>
          </DialogHeader>
          {mediaError ? (
            <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
              {mediaError}
            </div>
          ) : null}
          {mediaLoading ? (
            <div className="py-10 text-center text-sm text-slate-500">{loadingMedia}</div>
          ) : mediaAssets.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {mediaAssets.map((asset) => {
                const status = String(asset.analysis_status || 'not_analyzed');
                const isSelected = String(asset.id || '') === String(selectedPhoto?.id || '');
                return (
                  <div key={asset.id} className="flex min-w-0 gap-3 rounded-2xl border border-slate-200 p-3">
                    {photoImageSrc(asset) ? (
                      <AuthenticatedImage
                        src={photoImageSrc(asset)}
                        alt={photoCategory(asset.category)}
                        className="h-24 w-24 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
                      />
                    ) : (
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                        <ImageIcon className="h-6 w-6" aria-hidden="true" />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col items-start">
                      <div className="font-semibold text-slate-900">{photoCategory(asset.category)}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-500">
                        {status === 'analysis_failed' ? pickerCopy[2] : status === 'analyzed' ? analyzed : pickerCopy[3]}
                      </div>
                      <Button
                        type="button"
                        variant={isSelected ? 'secondary' : 'outline'}
                        onClick={() => { void recordPhotoUsage(String(asset.id || '')); }}
                        disabled={!asset.id || Boolean(busyAction)}
                        aria-label={pickerCopy[7].replace('{category}', photoCategory(asset.category))}
                        className="mt-auto min-h-10 rounded-xl"
                      >
                        {busyAction === 'photo-usage' ? pickerCopy[6] : isSelected ? pickerCopy[5] : pickerCopy[4]}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-600">
              {pickerCopy[8]}
            </div>
          )}
        </DialogContent>
      </Dialog>
    );
    return (
      <Sheet open={Boolean(item)} onOpenChange={(open) => { if (!open) { if (hasUnsavedItemChanges) { setDiscardPublicationOpen(true); return; } setSelectedItemId(''); setPhotoPickerOpen(false); } }}>
        <SheetContent
          className="w-full overflow-y-auto sm:max-w-4xl"
          closeLabel={calendarCopy.close}
          onCloseAutoFocus={(event) => {
            const trigger = publicationTriggerRef.current;
            if (trigger?.isConnected && !trigger.disabled) {
              event.preventDefault();
              trigger.focus();
            }
            publicationTriggerRef.current = null;
          }}
        >
          {item ? (
            <div className="grid min-h-full gap-6 lg:grid-cols-[1fr_300px]">
              <div>
                <SheetHeader>
                  <SheetTitle className="text-2xl">{draftEditor[0]}</SheetTitle>
                  <SheetDescription>{draftEditor[1]}</SheetDescription>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  <Input
                    value={themeEdits[item.id] ?? item.theme ?? item.goal ?? ''}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => setThemeEdits((prev) => ({ ...prev, [item.id]: event.target.value }))}
                    className="h-12 rounded-2xl border-slate-200 text-base font-semibold"
                  />
                  <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-slate-950">
                        {hasDraftText ? draftEditor[2] : draftEditor[3]}
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        {hasDraftText
                          ? draftEditor[4]
                          : hasFallbackDraft
                            ? draftEditor[5]
                            : draftEditor[6]}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={hasDraftText ? 'outline' : 'default'}
                      onClick={() => void generateSelectedDraft()}
                      disabled={Boolean(busyAction)}
                      className={cn('rounded-2xl', !hasDraftText ? 'bg-slate-950 text-white hover:bg-slate-800' : '')}
                    >
                      {busyAction === 'generate-draft'
                        ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        : <Wand2 className="mr-2 h-4 w-4" />}
                      <span translate="no" className="notranslate">
                        {busyAction === 'generate-draft'
                          ? draftEditor[7]
                          : hasDraftText
                            ? draftEditor[8]
                            : draftEditor[9]}
                      </span>
                    </Button>
                  </div>
                  {busyAction === 'generate-draft' ? <DraftGenerationFeedback ready={draftGenerationReady} /> : null}
                  {needsContext ? (
                    <div
                      ref={publicationDetailsRef}
                      id="publication-details"
                      tabIndex={-1}
                      className="scroll-mt-6 rounded-[24px] bg-amber-50 p-4 outline-none shadow-[inset_0_0_0_1px_rgba(245,158,11,0.16)] focus-visible:ring-2 focus-visible:ring-amber-500"
                    >
                      <div className="flex items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800"><Lightbulb className="h-5 w-5" /></span>
                        <div>
                          <div className="text-sm font-semibold text-amber-950">{language === 'ru' ? 'Нужно немного конкретики' : detailsPromptTitle}</div>
                          <p className="mt-1 text-pretty text-sm leading-6 text-amber-900">{factsIntro}</p>
                        </div>
                      </div>
                      <div className="mt-4 space-y-3">
                        {(generation.missing_fields || []).slice(0, 3).map((field, index) => (
                          <label key={field} className="block">
                            <span className="text-sm font-medium text-amber-950">{(language === 'ru' && generation.questions?.[index]) || factsQuestions.get(field) || factsFallback}</span>
                            <Input
                              value={briefAnswers[item.id]?.[field] ?? item.metadata_json?.brief_answers?.[field] ?? ''}
                              onChange={(event) => setBriefAnswers((previous) => ({
                                ...previous,
                                [item.id]: {
                                  ...(item.metadata_json?.brief_answers || {}),
                                  ...(previous[item.id] || {}),
                                  [field]: event.target.value,
                                },
                              }))}
                              className="mt-2 min-h-11 rounded-xl border-amber-200 bg-white"
                            />
                          </label>
                        ))}
                      </div>
                      <Button type="button" onClick={() => { void saveBriefAndGenerate(); }} disabled={Boolean(busyAction)} className="mt-4 min-h-11 rounded-2xl bg-amber-900 text-white hover:bg-amber-800 active:scale-[0.96] transition-transform">
                        {busyAction === 'save-context' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                        {factsSave}
                      </Button>
                    </div>
                  ) : null}
                  <Textarea
                    value={draftEdits[item.id] ?? item.draft_text ?? ''}
                    onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setDraftEdits((prev) => ({ ...prev, [item.id]: event.target.value }))}
                    className="min-h-[260px] rounded-2xl border-slate-200 text-base leading-7"
                    aria-label={editorCopy[1]}
                    placeholder={editorCopy[1]}
                  />
                  {hasDraftText ? (
                    <div className="space-y-2">
                      <Button type="button" variant="outline" disabled={Boolean(busyAction) || hasUnsavedItemChanges} onClick={() => void generateSelectedDraft(true)}>
                        {busyAction === 'generate-alternatives' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                        {busyAction === 'generate-alternatives' ? alternativesCopy[0] : alternativesCopy[1]}
                      </Button>
                      <p className="text-sm text-slate-500">{hasUnsavedItemChanges ? alternativesCopy[2] : alternativesCopy[3]}</p>
                    </div>
                  ) : null}
                  {generationAlternatives.length > 1 ? (
                    <details className="rounded-2xl bg-white shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-slate-800">
                        {alternativesCopy[4]} <ChevronDown className="h-4 w-4 text-slate-400" />
                      </summary>
                      <div className="space-y-2 px-3 pb-3">
                        {generationAlternatives.map((variant, index) => (
                          <button key={variant.id} type="button" onClick={() => { void selectDraftVariant(variant); }} className="w-full rounded-2xl bg-slate-50 p-3 text-left transition-colors hover:bg-slate-100 active:scale-[0.96] transition-transform">
                            <span className="text-sm font-semibold text-slate-900">{variant.angle?.trim() && !/^Подход\s+\d+$/u.test(variant.angle.trim()) ? variant.angle : `${alternativesCopy[5]} · ${countFormat.format(index + 1)}`}</span>
                            <span className="mt-1 line-clamp-3 block text-pretty text-sm leading-6 text-slate-600">{variant.text}</span>
                          </button>
                        ))}
                      </div>
                    </details>
                  ) : null}
                  {generationBrief ? (
                    <details className="rounded-2xl bg-slate-50 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.06)]">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-slate-700">
                        {alternativesCopy[6]} <span className="text-xs font-normal text-slate-500">{alternativesCopy[7]} · {countFormat.format(generationSources.length)}</span>
                      </summary>
                      <div className="space-y-3 px-4 pb-4 text-sm leading-6 text-slate-600">
                        {generationBrief.event ? <p><b className="text-slate-900">{alternativesCopy[8]}</b> {generationBrief.event}</p> : null}
                        {generationBrief.main_idea ? <p><b className="text-slate-900">{alternativesCopy[9]}</b> {generationBrief.main_idea}</p> : null}
                        {generationBrief.expected_action ? <p><b className="text-slate-900">{alternativesCopy[10]}</b> {generationBrief.expected_action}</p> : null}
                        <div className="flex flex-wrap gap-2">
                          {generationSources.map((source) => <span key={source.id || source.label} title={source.fact} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]">{(language === 'ru' && source.label) || alternativesCopy[11]}</span>)}
                        </div>
                      </div>
                    </details>
                  ) : null}
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                    <div className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">{calendarCopy.preview}</div>
                    <div className="rounded-2xl bg-white p-4 text-sm leading-6 text-slate-700 shadow-sm">
                      {draftEdits[item.id] || item.draft_text || alternativesCopy[12]}
                    </div>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-white p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                          <ImageIcon className="h-4 w-4" />
                          {photoCount}
                        </div>
                        <div className="mt-2 text-lg font-semibold text-slate-950">
                          {mediaLoadingItemId === item.id ? photoAdvice[0] : photoTitle}
                        </div>
                        <div className="mt-1 text-sm leading-6 text-slate-500">
                          {mediaLoadingItemId === item.id
                            ? photoAdvice[1]
                            : photoStatus === 'unavailable' ? photoAdvice[7] : photoReason}
                        </div>
                      </div>
                      <Button type="button" variant="outline" onClick={() => { void loadMediaRecommendation(item.id); }} disabled={mediaLoadingItemId === item.id} className="shrink-0 rounded-2xl">
                        {mediaLoadingItemId === item.id ? refreshingLabel : contentCopy.refresh}
                      </Button>
                    </div>
                    {currentBusinessId && <ExternalDriveVideos key={`${currentBusinessId}-${item.id}`} businessId={currentBusinessId} itemId={item.id} onChanged={() => { void loadContent(); }} />}
                    {(mediaRecommendation?.selected_assets?.length || 0) > 1 ? (
                      <div className="mt-4">
                        <div className="text-sm font-semibold">{planCount(photoAdvice[12], mediaRecommendation?.selected_assets?.length || 0)}</div>
                        <div className="mt-2 grid grid-cols-2 gap-3">
                          {mediaRecommendation?.selected_assets?.map((asset) => (
                            <AuthenticatedImage key={asset.id} src={photoImageSrc(asset)} alt={photoCategory(asset.category)} className="h-40 w-full rounded-2xl object-contain ring-1 ring-black/10" />
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {selectedPhoto?.original_url ? (
                      <div className="mt-4 grid gap-4 sm:grid-cols-[140px_1fr]">
                        <PublicationPhotoPreview key={`${currentBusinessId}:${item.id}:${selectedPhoto.id}`} src={photoImageSrc(selectedPhoto)} />
                        <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                          <div className="font-semibold text-slate-900">{photoAdvice[13]}</div>
                          <div className="mt-1 leading-6">{photoReason}</div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{selectedPhoto.analysis_status && selectedPhoto.analysis_status !== 'analyzed' ? photoAdvice[14] : photoAdvice[15].replace('{score}', photoPercent.format(Number(selectedPhoto.quality_score || 0) / 100))}</span>
                            {selectedPhoto.category ? <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{photoCategory(selectedPhoto.category)}</span> : null}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={recordSelectedPhotoUsage}
                            disabled={busyAction === 'photo-usage'}
                            className="mt-3 rounded-2xl bg-white"
                          >
                            {busyAction === 'photo-usage' ? pickerCopy[6] : photoAdvice[16]}
                          </Button>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => { void downloadOriginalPhoto(selectedPhoto); }}
                              disabled={Boolean(busyAction)}
                              className="min-h-10 rounded-xl bg-white px-3 text-xs"
                            >
                              <Download className="mr-2 h-4 w-4" />
                              {busyAction === 'photo-download' ? photoAdvice[19] : downloadLabel}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => { void copyOriginalPhoto(selectedPhoto); }}
                              disabled={Boolean(busyAction)}
                              className="min-h-10 rounded-xl bg-white px-3 text-xs"
                            >
                              <Copy className="mr-2 h-4 w-4" />
                              {busyAction === 'photo-copy' ? photoAdvice[20] : photoAdvice[21]}
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : null}
                    {Array.isArray(mediaRecommendation?.alternatives) && mediaRecommendation.alternatives.length > 0 ? (
                      <div className="mt-4">
                        <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{photoAdvice[17]}</div>
                        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                          {mediaRecommendation.alternatives.slice(0, 3).map((asset) => (
                            <button
                              key={asset.id}
                              type="button"
                              onClick={() => { void recordPhotoUsage(String(asset.id || '')); }}
                              disabled={busyAction === 'photo-usage'}
                              aria-label={pickerCopy[7].replace('{category}', photoCategory(asset.category))}
                              className="w-28 shrink-0 rounded-2xl bg-slate-50 p-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 disabled:opacity-50"
                            >
                              {photoImageSrc(asset) ? (
                                <AuthenticatedImage src={photoImageSrc(asset)} alt={photoCategory(asset.category)} className="h-20 w-full rounded-xl object-cover ring-1 ring-black/10" />
                              ) : (
                                <div className="flex h-20 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                                  <ImageIcon className="h-5 w-5" />
                                </div>
                              )}
                              <div className="mt-1 truncate text-[11px] font-medium text-slate-600">{photoCategory(asset.category)}</div>
                              <div className="mt-1 text-[11px] font-semibold text-slate-900">{pickerCopy[4]}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {photoCoverageHint ? (
                      <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
                        {photoCoverageHint}
                      </div>
                    ) : null}
                    {photoHints.length > 0 ? (
                      <div className="mt-3 space-y-1 text-xs leading-5 text-slate-500">
                        {[...new Set(photoHints)].slice(0, 2).map((hint) => (
                          <div key={hint}>• {hint}</div>
                        ))}
                      </div>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => { void openPhotoPicker(); }}
                      disabled={!item || mediaLoading}
                      className="mt-4 rounded-2xl"
                    >
                      {pickerCopy[9]}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSection('media');
                        setSelectedItemId('');
                      }}
                      className="mt-4 rounded-2xl"
                    >
                      {photoAdvice[18]}
                    </Button>
                  </div>
                  {failedPost ? (
                    <div className="rounded-3xl border border-red-100 bg-red-50 p-4 text-sm text-red-800">
                      <div className="font-semibold">{failureTitle}</div>
                      <div className="mt-1">{(language === 'ru' && failedPost.last_error) || failureNextStep}</div>
                      <Button type="button" variant="outline" onClick={() => navigate('/dashboard/settings')} className="mt-3 border-red-200 bg-white text-red-800 hover:bg-red-100">
                        {failureSettings}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-sm font-semibold text-slate-950">{detailsCopy[0]}</div>
                  <label className="mt-4 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                    {detailsCopy[1]}
                    <select
                      value={contentTypeEdits[item.id] ?? item.content_type ?? ''}
                      onChange={(event) => setContentTypeEdits((previous) => ({ ...previous, [item.id]: event.target.value }))}
                      className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm normal-case tracking-normal text-slate-950"
                    >
                      {!['news', 'service', 'faq', 'story', 'case'].includes(item.content_type || '') && (
                        <option value={item.content_type || ''}>{detailsCopy[2]}</option>
                      )}
                      <option value="news">{detailsCopy[3]}</option>
                      <option value="service">{detailsCopy[4]}</option>
                      <option value="faq">{detailsCopy[5]}</option>
                      <option value="story">{detailsCopy[6]}</option>
                      <option value="case">{detailsCopy[7]}</option>
                    </select>
                  </label>
                  <label className="mt-4 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                    {detailsCopy[8]}
                    <Input
                      type="date"
                      value={dateEdits[item.id] ?? getItemDateKey(item)}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDateEdits((prev) => ({ ...prev, [item.id]: event.target.value }))}
                      className="mt-2 rounded-2xl"
                    />
                  </label>
                  {hasPosts ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setChannelDetailsOpen((open) => !open)}
                      className="mt-4 min-h-11 w-full justify-start rounded-2xl bg-white px-3 text-slate-900"
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      {detailsCopy[9]} · {resultNumber.format(channelCount)}
                    </Button>
                  ) : null}
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setChannelDetailsOpen((open) => !open)}
                      aria-expanded={channelDetailsOpen}
                      aria-controls={channelDetailsId}
                      className="flex min-h-10 w-full items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2 text-left transition-colors hover:bg-slate-100"
                    >
                      <span>
                        <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{detailsCopy[10]}</span>
                        <span className="mt-0.5 block text-sm font-semibold text-slate-900">{channelSummaryLabel}{typeof channelSummaryCount === 'number' ? ' · ' + resultNumber.format(channelSummaryCount) : ''}</span>
                      </span>
                      <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-500 transition-transform', channelDetailsOpen ? 'rotate-180' : '')} />
                    </button>
                    {channelDetailsOpen ? (
                      <div id={channelDetailsId} className="mt-3 space-y-3">
                        <div>
                          <div className="mb-2 text-xs font-medium text-slate-500">{detailsCopy[11]}</div>
                          <div className="flex flex-wrap gap-2">
                            {CHANNELS.map((channel) => {
                              const selected = Boolean(publicationChannels[channel.key]);
                              return (
                                <button
                                  key={channel.key}
                                  type="button"
                                  onClick={() => togglePublicationChannel(channel.key)}
                                  aria-pressed={selected}
                                  className={cn(
                                    'inline-flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ring-1 transition-colors active:scale-[0.96] transition-transform',
                                    selected
                                      ? 'bg-slate-950 text-white ring-slate-950'
                                      : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-100',
                                  )}
                                >
                                  <Check className={cn('h-3.5 w-3.5', selected ? 'opacity-100' : 'opacity-20')} />
                                  {formatPlatformLabel(channel.key, language)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {hasPosts ? (
                          <div className="space-y-2 border-t border-slate-100 pt-3">
                            {selectedPosts.map((post) => {
                              const statusLabel = getChannelStatusDisplay(post, language);
                              const readiness = getPostPlatformReadiness(post);
                              const readinessAction = readiness?.action_label?.trim() || '';
                              const photoAction = publicationPhotoActionCopy[language][publicationPhotoActionCopy.ru.indexOf(readinessAction)];
                              const readinessActionLabel = photoAction || publicationFailureCopy[language][2];
                              const normalizedPostStatus = String(post.status || '').toLowerCase();
                              const canEditPlatformText = !['queued', 'publishing', 'published'].includes(String(post.status || '').toLowerCase());
                              const canChooseManualPublish = ['approved', 'queued', 'failed', 'needs_supervised_publish'].includes(normalizedPostStatus);
                              const isEditing = editingPlatformPostId === post.id;
                              return (
                                <div key={post.id} className="rounded-2xl bg-slate-50 px-3 py-3 ring-1 ring-slate-100">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-semibold text-slate-900">{platformShortLabel(post, language)}</span>
                                    <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1', getStatusClassName(getChannelStatusDisplay(post, 'ru')))}>
                                      {statusLabel}
                                    </span>
                                  </div>
                                  <div className="mt-1 text-xs leading-5 text-slate-500">{getLocalizedChannelNextAction(post, language)}</div>
                                  <div className="mt-1 text-xs leading-5 text-slate-500" aria-label={handoffLabel}>
                                    {handoffLabel} · {getHandoffLabel(post, language)}
                                  </div>
                                  {normalizedPostStatus === 'publishing' ? (
                                    <PublicationReconciliation
                                      language={language}
                                      key={post.id}
                                      busy={Boolean(busyAction)}
                                      onConfirm={(receipt) => markPlacementPublished(post, receipt)}
                                    />
                                  ) : null}
                                  {post.platform_text ? (
                                    <div className="mt-3 whitespace-pre-line rounded-xl bg-white px-3 py-2 text-xs leading-5 text-slate-700 ring-1 ring-slate-100 line-clamp-5">
                                      {post.platform_text}
                                    </div>
                                  ) : null}
                                  {String(post.status || '').toLowerCase() === 'published' ? (
                                    <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-slate-100">
                                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                                        <span>{resultCopy[0]} {resultNumber.format(Number(post.views || post.reach || 0))}</span>
                                        <span>{resultCopy[1]} {resultNumber.format(Number(post.likes || 0) + Number(post.comments || 0) + Number(post.shares || 0))}</span>
                                        <span>{resultCopy[2]} {resultNumber.format(Number(post.inquiries || 0))}</span>
                                        <span>{resultCopy[3]} {resultNumber.format(Number(post.leads || 0))}</span>
                                      </div>
                                      <div className="mt-2 flex flex-wrap gap-2">
                                        <Button type="button" variant="outline" size="sm" onClick={() => { void recordPublishedResult(post, 'inquiry'); }} disabled={Boolean(busyAction)} className="min-h-10 rounded-xl px-3 text-xs active:scale-[0.96] transition-transform">
                                          + {resultCopy[4]}
                                        </Button>
                                        <Button type="button" variant="outline" size="sm" onClick={() => { void recordPublishedResult(post, 'lead'); }} disabled={Boolean(busyAction)} className="min-h-10 rounded-xl px-3 text-xs active:scale-[0.96] transition-transform">
                                          + {resultCopy[5]}
                                        </Button>
                                        {post.provider_post_url ? (
                                          <a href={post.provider_post_url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-xl px-3 text-xs font-semibold text-sky-700 hover:bg-sky-50">
                                            {resultCopy[6]}
                                          </a>
                                        ) : null}
                                      </div>
                                    </div>
                                  ) : null}
                                  {['needs_manual_publish', 'needs_supervised_publish'].includes(String(post.status || '').toLowerCase()) ? (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                      <label className="flex w-full cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs leading-5 text-slate-700">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(manualContentConfirmed[post.id])}
                                          onChange={(event) => setManualContentConfirmed((prev) => ({
                                            ...prev,
                                            [post.id]: event.target.checked,
                                          }))}
                                          disabled={Boolean(busyAction)}
                                          className="mt-0.5 h-4 w-4 shrink-0"
                                        />
                                        <span>{placementCopy[0]}</span>
                                      </label>
                                      {placementTargetUrl(post) ? (
                                        <a href={placementTargetUrl(post)} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-xl bg-white px-3 text-xs font-semibold text-sky-700 ring-1 ring-slate-200 hover:bg-sky-50">
                                          {placementCopy[1]}
                                        </a>
                                      ) : null}
                                      <Button type="button" variant="outline" size="sm" onClick={() => { void copyPlacementText(post.platform_text || post.base_text || ''); }} className="min-h-10 rounded-xl bg-white px-3 text-xs">
                                        {placementCopy[2]}
                                      </Button>
                                      {selectedPhoto?.id ? (
                                        <>
                                          <Button type="button" variant="outline" size="sm" onClick={() => { void downloadOriginalPhoto(selectedPhoto); }} disabled={Boolean(busyAction)} className="min-h-10 rounded-xl bg-white px-3 text-xs">
                                            <Download className="mr-2 h-4 w-4" />
                                            {placementCopy[5]}
                                          </Button>
                                          <Button type="button" variant="outline" size="sm" onClick={() => { void copyOriginalPhoto(selectedPhoto); }} disabled={Boolean(busyAction)} className="min-h-10 rounded-xl bg-white px-3 text-xs">
                                            <Copy className="mr-2 h-4 w-4" />
                                            {photoAdvice[21]}
                                          </Button>
                                        </>
                                      ) : null}
                                      <Button type="button" variant="outline" size="sm" onClick={() => { void markPlacementPublished(post); }} disabled={Boolean(busyAction) || !manualContentConfirmed[post.id]} className="min-h-10 rounded-xl bg-white px-3 text-xs active:scale-[0.96] transition-transform">
                                        {placementCopy[6]}
                                      </Button>
                                    </div>
                                  ) : null}
                                  {canChooseManualPublish ? (
                                    <div className="mt-3">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => { void openManualPublish(post); }}
                                        disabled={Boolean(busyAction)}
                                        className="min-h-10 rounded-xl bg-white px-3 text-xs active:scale-[0.96] transition-transform"
                                      >
                                        {busyAction === `manual-publish-${post.id}` ? preparationCopy[1] : preparationCopy[0]}
                                      </Button>
                                    </div>
                                  ) : null}
                                  {isEditing ? (
                                    <div className="mt-3 space-y-2">
                                      <Textarea
                                        aria-label={editorCopy[1]}
                                        value={platformTextEdits[post.id] ?? post.platform_text ?? ''}
                                        onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setPlatformTextEdits((previous) => ({ ...previous, [post.id]: event.target.value }))}
                                        className="min-h-32 rounded-xl bg-white text-sm leading-6"
                                      />
                                      <div className="flex gap-2">
                                        <Button type="button" size="sm" onClick={() => { void savePlatformText(post); }} disabled={busyAction === `platform-text-${post.id}`} className="min-h-10 rounded-xl bg-slate-950 px-3 text-white active:scale-[0.96] transition-transform">
                                          {busyAction === `platform-text-${post.id}` ? editorCopy[3] : editorCopy[2]}
                                        </Button>
                                        <Button type="button" size="sm" variant="outline" onClick={() => setEditingPlatformPostId('')} className="min-h-10 rounded-xl bg-white px-3">
                                          {editorCopy[4]}
                                        </Button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {canEditPlatformText ? (
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            setPlatformTextEdits((previous) => ({ ...previous, [post.id]: previous[post.id] ?? post.platform_text ?? '' }));
                                            setEditingPlatformPostId(post.id);
                                          }}
                                          className="min-h-10 rounded-xl bg-white px-3 text-xs"
                                        >
                                          {editorCopy[0]}
                                        </Button>
                                      ) : null}
                                      {readinessAction && isPlatformRuleBlocked(post) ? (
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            if (photoAction) {
                                              setSection('media');
                                              setSelectedItemId('');
                                            } else {
                                              navigate('/dashboard/settings');
                                            }
                                          }}
                                          className="min-h-10 rounded-xl bg-white px-3 text-xs"
                                        >
                                          {readinessActionLabel}
                                        </Button>
                                      ) : null}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                            {selectedPosts.some((post) => (
                              !['queued', 'publishing', 'published'].includes(String(post.status || '').toLowerCase())
                              && !post.metadata_json?.manually_edited
                            )) ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => { void prepareSelectedItem(true); }}
                                disabled={Boolean(busyAction)}
                                className="min-h-10 w-full rounded-xl bg-white px-3 text-xs"
                              >
                                {busyAction === 'prepare' ? variantCopy[0] : variantCopy[1]}
                              </Button>
                            ) : null}
                          </div>
                        ) : (
                          <div className="border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                            {variantCopy[2]}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                  {!hasPosts ? (
                    <div className="mt-4">
                      <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{variantCopy[3]}</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className={cn('rounded-full px-3 py-1 text-xs font-semibold ring-1', getStatusClassName(itemHasUsableText(item) ? 'Нужно проверить' : 'Черновик'))}>
                          {itemHasUsableText(item) ? publicationChannelSummary[language][2] : publicationChannelStatus[language][4]}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>
                <div className="grid gap-2">
                  {hasUnsavedItemChanges ? (
                    <Button type="button" variant="outline" onClick={saveSelectedItem} disabled={Boolean(busyAction)} className="min-h-11 rounded-2xl active:scale-[0.96] transition-transform">
                      {busyAction === 'save' ? saveCopy[1] : saveCopy[0]}
                    </Button>
                  ) : null}
                  {needsPlatformPreparation ? (
                    <Button type="button" onClick={() => { void prepareSelectedItem(); }} disabled={Boolean(busyAction)} className="min-h-12 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 active:scale-[0.96] transition-transform">
                      {busyAction === 'prepare'
                        ? variantCopy[4]
                        : hasPosts
                          ? variantCopy[5]
                          : variantCopy[6]}
                    </Button>
                  ) : null}
                  {canApproveSelectedItem && !needsContext ? (
                    <Button
                      type="button"
                      onClick={approveSelectedItem}
                      disabled={Boolean(busyAction)}
                      className="min-h-12 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 active:scale-[0.96] transition-transform"
                    >
                      {approveButtonLabel}
                    </Button>
                  ) : null}
                  {canQueueSelectedItem || scheduleAlreadyHandled ? <TooltipProvider delayDuration={150}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="block">
                          <Button
                            type="button"
                            onClick={queueSelectedItem}
                            disabled={Boolean(busyAction) || scheduleAlreadyHandled || unresolvedPostCount > 0}
                            className={cn(
                              'w-full rounded-2xl text-white disabled:bg-slate-200 disabled:text-slate-500',
                              canQueueSelectedItem
                                ? 'bg-emerald-600 hover:bg-emerald-700'
                                : 'bg-slate-950 hover:bg-slate-800',
                            )}
                          >
                            {queueButtonLabel}
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-[260px] text-sm leading-5">
                        {queueTooltip}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider> : null}
                </div>
                {queueNeedsAttention ? (
                  <div className="rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
                    <div className="font-semibold">{unresolvedPostCount > 0 ? (language === 'ru' ? getPostStatusLabel('publishing') : confirmChannel) : drawerCopy[0]}</div>
                    <div className="mt-1">{queueHelpText}</div>
                  </div>
                ) : null}
                {needsContext ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs leading-5 text-amber-950">
                    <div className="font-semibold">{detailsPromptTitle}</div>
                    <div className="mt-1">
                      {(language === 'ru' && generation.message) || detailsPromptHint}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        publicationDetailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        window.setTimeout(() => {
                          const firstInput = publicationDetailsRef.current?.querySelector<HTMLInputElement>('input');
                          firstInput?.focus();
                        }, 350);
                      }}
                      className="mt-2 inline-flex min-h-9 items-center font-semibold text-amber-950 underline decoration-amber-400 underline-offset-4 hover:decoration-amber-700 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    >
                      {(language === 'ru' && generation.action?.label) || detailsPromptAction}
                    </button>
                  </div>
                ) : error ? (
                  <div className="rounded-2xl border border-red-100 bg-red-50 px-3 py-2 text-xs leading-5 text-red-800">
                    <div className="font-semibold">{drawerCopy[1]}</div>
                    <div className="mt-1">{error}</div>
                    {hasPosts ? (
                      <button
                        type="button"
                        onClick={() => setChannelDetailsOpen(true)}
                        className="mt-2 inline-flex min-h-9 items-center font-semibold underline decoration-red-300 underline-offset-4 hover:decoration-red-700 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                      >
                        {drawerCopy[2]}
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {actionMessage ? (
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-medium leading-5 text-emerald-800">
                    {actionMessage}
                  </div>
                ) : null}
                <p className="text-xs leading-5 text-slate-500">
                  {queueHelpText}
                </p>
              </div>
            </div>
          ) : null}
          {photoPicker}
          <AlertDialog open={discardPublicationOpen} onOpenChange={setDiscardPublicationOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{drawerCopy[3]}</AlertDialogTitle>
                <AlertDialogDescription>{drawerCopy[4]}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{drawerCopy[5]}</AlertDialogCancel>
                <AlertDialogAction onClick={() => { setDiscardPublicationOpen(false); setSelectedItemId(''); setPhotoPickerOpen(false); }}>{drawerCopy[6]}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SheetContent>
      </Sheet>
    );
  };


  if (!currentBusinessId) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-slate-600">
          {chooseBusiness}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 px-4 py-6">
      {renderPlanModal()}
      {renderDeletePlanDialog()}
      <ContentReferences key={`sources:${currentBusinessId}`} businessId={currentBusinessId} open={sourcesOpen} onOpenChange={setSourcesOpen} language={language} returnFocusId="content-sources-entry" />
      <ContentPersonalization key={currentBusinessId} businessId={currentBusinessId} open={voiceOpen} onOpenChange={setVoiceOpen} />
      {renderDrawer()}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{contentCopy.eyebrow}</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">{contentCopy.title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {localizeDemoBusinessName(currentBusiness?.name || contentCopy.fallbackSubtitle, language)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button id="content-sources-entry" type="button" variant="outline" onClick={() => setSourcesOpen(true)}>{sourcesLabel}</Button>
          <Button id="content-settings-button" type="button" variant="outline" onClick={() => { void openVoiceSettings(); }} className="min-h-12 rounded-2xl bg-white px-4 active:scale-[0.96] transition-transform">
            <Star className="mr-2 h-4 w-4" />{contentControls.configureContent}
          </Button>
          <Button type="button" onClick={() => { setCreateStep('setup'); setCreateOpen(true); }} className="min-h-12 rounded-2xl bg-slate-950 px-5 text-white hover:bg-slate-800 active:scale-[0.96] transition-transform">
            <Plus className="mr-2 h-4 w-4" />{contentCopy.createPlan}
          </Button>
        </div>
      </div>

      <div className="inline-flex max-w-full flex-wrap rounded-2xl bg-slate-100 p-1">
        {[
          { key: 'calendar', label: contentCopy.calendar, Icon: CalendarDays },
          { key: 'media', label: contentCopy.media, Icon: ImageIcon },
          { key: 'audience', label: contentCopy.audience, Icon: MessageCircleQuestion },
        ].map(({ key, label, Icon }) => (
          <button
            key={String(key)}
            type="button"
            onClick={() => setSection(key === 'media' || key === 'audience' ? key : 'calendar')}
            className={cn(
              'inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
              section === key ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-950',
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>{error}</span>
          <Button type="button" variant="outline" onClick={() => { void loadContent(); }} className="border-red-200 bg-white text-red-800 hover:bg-red-100">
            {retry}
          </Button>
        </div>
      ) : null}

      {actionMessage ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {actionMessage}
        </div>
      ) : null}

      {section === 'media' ? renderMediaLibrary() : null}

      {section === 'audience' ? <AudienceInsights businessId={currentBusinessId} /> : null}

      {section === 'calendar' && generating ? renderGenerating() : null}

      {section === 'calendar' && !generating && !loading && items.length === 0 ? renderEmptyState() : null}

      {section === 'calendar' && !generating && (loading || items.length > 0) ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]" data-tour-target="content-calendar">
          <main className="min-w-0 space-y-5">
            <div className="rounded-[32px] border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">{calendarCopy.aiResult}</div>
                  <h2 className="mt-3 text-4xl font-semibold tracking-tight">
                    {filledDays > 0 ? needsReviewCount > 0 ? calendarCopy.needsReview : calendarCopy.contentReady : calendarCopy.preparingCalendar}
                  </h2>
                  <div className="mt-4 max-w-xl text-lg text-slate-300">
                    {fillContentCalendarTemplate(calendarCopy.filledDays, { filled: filledDays, total: totalDays })}
                  </div>
                  <Progress
                    value={Math.min(100, Math.round((filledDays / Math.max(totalDays, 1)) * 100))}
                    aria-label={filledDays > 0 ? needsReviewCount > 0 ? calendarCopy.needsReview : calendarCopy.contentReady : calendarCopy.preparingCalendar}
                    className="mt-5 h-3 bg-white/10"
                  />
                </div>
                <div className="rounded-3xl bg-white/10 px-5 py-4">
                  <div className="text-sm text-slate-400">{calendarCopy.nextPublication}</div>
                  <div className="mt-1 text-2xl font-semibold">{nextItem ? formatDate(nextItem.scheduled_for, language) : calendarCopy.noDate}</div>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm">
              <div className="space-y-4">
                <div>
                  <div className="text-sm font-semibold text-slate-950">{calendarCopy.whatNow}</div>
                  <div className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                    {calendarCopy.whatNowHint}
                  </div>
                </div>
                <div className="grid w-full min-w-0 gap-2 md:grid-cols-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={openNearestReview}
                    disabled={!items.length || Boolean(busyAction)}
                    className="h-12 min-w-0 justify-center gap-2 rounded-2xl border-slate-200 bg-white px-4 text-slate-800 transition-transform hover:bg-slate-50 active:scale-[0.96]"
                  >
                    <Eye className="h-4 w-4 shrink-0" />
                    <span className="truncate">{calendarCopy.reviewNearest}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={approveReadyPosts}
                    disabled={reviewReadyPosts.length === 0 || Boolean(busyAction)}
                    className="h-12 min-w-0 justify-center gap-2 rounded-2xl border-slate-200 bg-white px-4 text-slate-800 transition-transform hover:bg-slate-50 active:scale-[0.96] disabled:opacity-45"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {busyAction === 'bulk-approve' ? calendarCopy.approving : `${calendarCopy.approveReady} · ${countFormat.format(reviewReadyPosts.length)}`}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    onClick={queueApprovedPosts}
                    disabled={approvedPosts.length === 0 || Boolean(busyAction)}
                    className="h-12 min-w-0 justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-white transition-transform hover:bg-slate-800 active:scale-[0.96] disabled:bg-slate-300"
                  >
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {busyAction === 'bulk-queue' ? calendarCopy.scheduling : `${calendarCopy.schedule} · ${countFormat.format(approvedPosts.length)}`}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDeletePlanOpen(true)}
                    disabled={!currentPlan?.id || Boolean(busyAction)}
                    className="h-12 min-w-0 justify-center gap-2 rounded-2xl border-red-100 bg-white px-4 text-red-700 transition-transform hover:bg-red-50 hover:text-red-800 active:scale-[0.96] disabled:opacity-45"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">{calendarCopy.deletePlan}</span>
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-[28px] border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex rounded-2xl bg-slate-100 p-1">
                {[
                  { key: 'month', label: calendarCopy.month, Icon: CalendarDays },
                  { key: 'week', label: calendarCopy.week, Icon: Clock3 },
                  { key: 'list', label: calendarCopy.list, Icon: FileText },
                ].map(({ key, label, Icon }) => (
                  <button
                    key={String(key)}
                    type="button"
                    onClick={() => setView(key === 'week' ? 'week' : key === 'list' ? 'list' : 'month')}
                    className={cn(
                      'inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                      view === key ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-950',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
              {needsReviewCount > 0 ? <div className="text-sm font-medium text-slate-500">
                {`${calendarCopy.needsReview} · ${countFormat.format(needsReviewCount)}`}
              </div> : null}
            </div>

            {view === 'list' ? renderList() : renderCalendar()}
          </main>
          {renderAiSidebar()}
        </div>
      ) : null}
    </div>
  );
}

export function ContentPage() {
  const { demoMode } = useOutletContext<DashboardOutletContext>();
  return demoMode ? <DemoContentPlanPage /> : <ContentWorkspace />;
}

function PublicationPhotoPreview({ src }: { src: string }) {
  const { language } = useLanguage();
  const copy = contentPhotoPickerCopy[language];
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [photoError, setPhotoError] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger type="button" className="w-full text-left" aria-label={copy[10]}>
        <AuthenticatedImage key={`thumbnail-${attempt}`} src={src} alt={copy[12]} className="h-32 w-full rounded-2xl object-cover shadow-sm ring-1 ring-black/10" />
        <span className="mt-2 block text-sm underline">{copy[11]}</span>
      </DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{copy[12]}</DialogTitle>
          <DialogDescription>{copy[13]}</DialogDescription>
        </DialogHeader>
        <AuthenticatedImage key={`large-${attempt}`} src={src} onFailure={setPhotoError} alt={language === 'ru' ? 'Фото публикации крупно' : copy[12]} className="max-h-[75vh] w-full rounded-2xl object-contain" />
        <DialogFooter>{photoError && <button type="button" className="min-h-11 rounded-xl border px-4" onClick={() => { setPhotoError(false); setAttempt(value => value + 1); }}>{copy[14]}</button>}<button type="button" className="min-h-11 rounded-xl px-4" onClick={() => setOpen(false)}>{copy[15]}</button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AuthenticatedImage({ src, alt, className, lazy = false, onFailure }: { src: string; alt: string; className?: string; lazy?: boolean; onFailure?: (failed: boolean) => void }) {
  const { language } = useLanguage();
  const [, , , , , , , , , , , , , , , , loading, loadError] = contentPhotoPickerCopy[language];
  const [resolvedSrc, setResolvedSrc] = useState(() => (src.startsWith('/api/') ? '' : src));
  const [failed, setFailed] = useState(false);
  const placeholderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFailed(false);
    if (!src) { setFailed(true); onFailure?.(true); return; }
    if (!src.startsWith('/api/')) { setResolvedSrc(src); return; }
    setResolvedSrc('');
    let cancelled = false;
    let objectUrl = '';
    const controller = new AbortController();
    let deadline: number | undefined;
    const loadImage = async () => {
      deadline = window.setTimeout(() => controller.abort(), 15000);
      try {
        const token = newAuth.getToken() || '';
        const response = await fetch(`${API_URL}${src}`, { signal: controller.signal,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined });
        if (!response.ok) throw new Error('Image unavailable');
        const blob = await response.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedSrc(objectUrl);
      } catch {
        if (!cancelled) { setFailed(true); onFailure?.(true); }
      } finally { window.clearTimeout(deadline); }
    };
    const placeholder = placeholderRef.current;
    const observer = lazy && placeholder && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(entries => {
          if (!entries.some(entry => entry.isIntersecting)) return;
          observer?.disconnect();
          void loadImage();
        }, { rootMargin: '200px' }) : null;
    if (observer && placeholder) observer.observe(placeholder);
    else void loadImage();
    return () => {
      cancelled = true; observer?.disconnect(); controller.abort(); window.clearTimeout(deadline);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, lazy, onFailure]);

  if (failed || !resolvedSrc) return (
    <div ref={placeholderRef} role={failed ? 'alert' : 'status'} className={cn('flex min-h-32 items-center justify-center gap-2 bg-muted p-3 text-center text-sm text-muted-foreground', className)}>
      <ImageIcon className="h-5 w-5 shrink-0" />
      <span>{failed ? loadError : loading}</span>
    </div>
  );
  return <img src={resolvedSrc} alt={alt} className={className} onError={() => { setFailed(true); onFailure?.(true); }} />;
}

function Insight({ icon, text, detail }: { icon: React.ReactNode; text: string; detail?: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-3">
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{icon}</div>
        <div>
          <div className="text-sm font-semibold text-slate-900">{text}</div>
          {detail ? <div className="mt-1 text-xs leading-5 text-slate-500">{detail}</div> : null}
        </div>
      </div>
    </div>
  );
}

export default ContentPage;
