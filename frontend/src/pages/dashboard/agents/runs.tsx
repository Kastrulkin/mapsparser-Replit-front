import { automationApprovalCopy } from '@/i18n/automationApprovalCopy';
import { automationDraftSnapshotCopy } from '@/i18n/automationDraftSnapshotCopy';
import { localizeAutomationRequestReason } from '@/i18n/automationRequestReasonCopy';
import { automationDomainRequestCopy, localizeAutomationRequestSummary } from '@/i18n/automationDomainRequestCopy';
import { automationRunJournalCopy } from '@/i18n/automationRunJournalCopy';
import { Children } from 'react';
import { automationRunDiagnosticsCopy } from '@/i18n/automationRunDiagnosticsCopy';
import { automationBillingCopy } from '@/i18n/automationBillingCopy';
import { automationRunBillingCopy } from '@/i18n/automationRunBillingCopy';
import { versionDiffFields, versionDiffSummary } from './workspace.logic';
import { automationFeedbackCopy } from '@/i18n/automationFeedbackCopy';
import { automationReviewCopy } from '@/i18n/automationReviewCopy';
import { automationActionPlanCopy } from '@/i18n/automationActionPlanCopy';
import { automationPreviewListsCopy } from '@/i18n/automationPreviewListsCopy';
import { automationNextStepCopy } from '@/i18n/automationNextStepCopy';
import { automationSimulationCopy } from '@/i18n/automationSimulationCopy';
import { automationPreviewCopy } from '@/i18n/automationPreviewCopy';
import { automationDestinationCopy } from '@/i18n/automationDestinationCopy';
import { automationOutcomeCopy } from '@/i18n/automationOutcomeCopy';
import { automationResultCopy } from '@/i18n/automationResultCopy';
import { localizeAutomationJournalText } from '@/i18n/automationJournalText';
import { automationJournalCopy } from '@/i18n/automationJournalCopy';
import { automationRunStatusCopy } from '@/i18n/automationRunStatusCopy';
import { LanguageContext, useLanguage } from '@/i18n/LanguageContext.logic';
import { automationRunProgressCopy } from '@/i18n/automationRunProgressCopy';
import {
	Activity,
	AlertTriangle,
	ArrowDownUp,
	Clock3,
	Database,
	Download,
	ExternalLink,
	FileText,
	LifeBuoy,
	Loader2,
	ReceiptText,
	Send,
	ShieldCheck
} from 'lucide-react';
import type React from 'react';
import { useContext, useState } from 'react';
import { MapCardReport } from './map-card-report';
import { MapCardInitialAudit } from './map-card-initial-audit';
import { getMapCardReport } from './map-card-report.logic';
import { MapCardTransfer } from './map-card-transfer';
import { buildJournalFromSections, buildStepStatusMap, compactValue, findJournalDetailValue, findJournalEntryForGenericStage, formatPayloadItem, formatPayloadValue, getGenericStageDetail, getGenericStageStatus, hasCompleteDraftApprovalSnapshot, previewNextStepActionLabel, previewSimulationTone, toRecordOrNull } from './runs.logic';

import {
	DashboardEmptyState
} from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import {
	genericRunStages,
	humanizeMeta,
	humanizeStatus,
	learningTriggerOptions,
	outreachProgressStages,
	resultFieldLabels,
	statusTone
} from './model';
import {
	objectValue,
	userFacingAgentTechText
} from './normalization';
import type {
	AgentActivationGate,
	AgentApproval,
	AgentArtifact,
	AgentJournalEntry,
	AgentReview,
	AgentRun,
	AgentRunBillingAction,
	AgentRunObservability,
	FeedbackVersionNotice
} from './types';

import { billingItemLabel, formatCredits, formatBillingActualSummary, formatBillingActualValue, formatBillingEstimateSummary, formatBillingEstimateValue } from './detail.logic';
import {
	AgentSourcesList
} from './workspace';

const AGENT_BLUEPRINT_LEGACY_SOURCE_CONTRACT_LABELS = [
  'Preflight и preview run',
  'Тест без отправки',
  'Архивировать',
  'Запустить preview',
  'OpenClaw planner',
  'Техническая диагностика LocalOS/OpenClaw',
  'Принять план',
  'План принят',
  'План агента',
  'compiled workflow candidate',
  'Создать агента и открыть preview',
  'У бизнеса уже есть несколько подходящих коннектов',
  'Запустите безопасный тест',
  'Последний run',
  'Симуляция compiled workflow',
  'workflow проверен',
  'Единый billing ledger',
  'без решения человека агент не продолжит внешний шаг',
  "Preview: {gate.preview_run_status?.ready ? 'пройден' : 'нужен'}",
  "Preflight: {gate.preflight?.ready ? 'готов' : 'проверить'}",
  "Compiled: {gate.compiled_validation?.ready ? 'валиден' : 'проверить'}",
  "Policy: {gate.approval_policy_status?.ready ? 'готова' : 'проверить'}",
  'approvals и limits готовы',
  'нужен human gate',
  'Activation gate',
  'Что показал preview run',
  'Activation gate готов',
  'Action ledger',
  'reserve ${item.billing_summary?.reserved_tokens',
];

const StatusBadge = ({ status }: { status: string }) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const russianLabel = userFacingAgentTechText(humanizeStatus(status));

  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1', statusTone[status] || 'bg-slate-50 text-slate-600 ring-slate-200')}>
      {automationRunStatusCopy(language, status, russianLabel)}
    </span>
  );
};

export const AgentRunReviewPanel = ({
  review,
  latestVersionNumber,
  feedbackText,
  feedbackTrigger,
  feedbackVersionNotice,
  actionLoading,
  onFeedbackTextChange,
  onFeedbackTriggerChange,
  onSubmitFeedback,
  onActivateFeedbackVersion,
  onRollbackFeedbackVersion,
}: {
  review: AgentReview | null;
  latestVersionNumber: number | null;
  feedbackText: string;
  feedbackTrigger: string;
  feedbackVersionNotice: FeedbackVersionNotice | null;
  actionLoading: boolean;
  onFeedbackTextChange: (value: string) => void;
  onFeedbackTriggerChange: (value: string) => void;
  onSubmitFeedback: () => void;
  onActivateFeedbackVersion: (versionId: string) => void;
  onRollbackFeedbackVersion: (versionId: string) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const changedFields = versionDiffFields(feedbackVersionNotice?.diff?.changed_fields, language);
  const diffSummary = versionDiffSummary(feedbackVersionNotice?.diff?.summary, changedFields.length, language);
  const [journalTitle, description, nextVersion, setup, extract, rules, unset, used, connected, empty, emptyHelp] = automationReviewCopy[language];
  const [, , , task, sources] = automationJournalCopy[language];
  const [, , , , [result]] = automationRunProgressCopy[language];
  const journal = review?.journal && review.journal.length ? review.journal : buildJournalFromSections(review?.sections || []);
  const [feedbackTitle, feedbackHelp, feedbackPrompt, save, candidate, feedback, active, rolledBack,
    waiting, change, , rollback, edit, rejected, poor, error, comment, pendingNote, activatedNote, restoredNote] = automationFeedbackCopy[language];
  const enable = automationNextStepCopy[language][6];
  const feedbackLabels = new Map([
    ['manual_edit', edit], ['approval_rejected', rejected], ['bad_outcome', poor],
    ['runtime_error', error], ['manual_feedback', comment],
  ]);
  const noticeVersionId = feedbackVersionNotice?.version_id || '';
  const previousVersionId = feedbackVersionNotice?.previous_version_id || '';
  const noticeState = feedbackVersionNotice?.activation_state || 'candidate';
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-950">{journalTitle}</div>
          <div className="mt-1 text-xs text-slate-500">
            {description}
            {latestVersionNumber ? ` ${nextVersion.replace('{version}', `v${latestVersionNumber}`)}` : ''}
          </div>
        </div>
        {review?.run_status ? <StatusBadge status={review.run_status} /> : null}
      </div>
      <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)]">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{setup}</div>
          <div className="mt-2 space-y-1 text-sm leading-6 text-slate-700">
            <div><span className="font-medium text-slate-950">{task}:</span> {userFacingAgentTechText(String(review?.setup?.workflow_description || unset))}</div>
            <div><span className="font-medium text-slate-950">{extract}:</span> {userFacingAgentTechText(String(review?.setup?.extraction_rules || unset))}</div>
            <div><span className="font-medium text-slate-950">{rules}:</span> {userFacingAgentTechText(String(review?.setup?.processing_rules || unset))}</div>
            <div><span className="font-medium text-slate-950">{result}:</span> {userFacingAgentTechText(String(review?.setup?.output_format || unset))}</div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{sources}</div>
          {review?.used_sources?.length ? (
            <div className="mb-3">
              <div className="mb-2 text-xs font-medium text-slate-700">{used}</div>
              <AgentSourcesList sources={review.used_sources} compact />
            </div>
          ) : null}
          <div className="mb-2 text-xs font-medium text-slate-700">{connected}</div>
          <AgentSourcesList sources={review?.sources || []} />
        </div>
      </div>
      {journal.length ? (
        <div className="space-y-3">
          {journal.map((entry, index) => <JournalEntryCard key={`${entry.kind || 'entry'}-${entry.title || index}`} entry={entry} />)}
        </div>
      ) : (
        <DashboardEmptyState title={empty} description={emptyHelp} />
      )}
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-950">{feedbackTitle}</div>
            <div className="mt-1 text-xs leading-5 text-slate-500">
              {feedbackHelp}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {learningTriggerOptions.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={feedbackTrigger === option.value ? 'default' : 'outline'}
              onClick={() => onFeedbackTriggerChange(option.value)}
            >
              {feedbackLabels.get(option.value) || option.label}
            </Button>
          ))}
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto]">
          <textarea
            className="min-h-20 resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            value={feedbackText}
            onChange={(event) => onFeedbackTextChange(event.target.value)}
            aria-label={feedbackPrompt}
            placeholder={feedbackPrompt}
          />
          <Button type="button" onClick={onSubmitFeedback} disabled={actionLoading || !feedbackText.trim()}>
            {save}
          </Button>
        </div>
      </div>
      {feedbackVersionNotice ? (
        <div className={cn('mt-3 rounded-xl border px-3 py-3 text-sm leading-6', noticeState === 'active' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-950')}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="font-semibold">
                {candidate}{feedbackVersionNotice.version_number ? ` · v${feedbackVersionNotice.version_number}` : ''}
              </div>
              <div className="mt-1 text-xs">
                {(language === 'ru' && feedbackVersionNotice.trigger_label) || feedback} · {noticeState === 'active' ? active : noticeState === 'rolled_back' ? rolledBack : waiting}
              </div>
            </div>
            <StatusBadge status={noticeState === 'active' ? 'active' : noticeState === 'rolled_back' ? 'paused' : 'needs_approval'} />
          </div>
          <div className="mt-1">{change}: {feedbackVersionNotice.feedback}</div>
          {diffSummary ? (
            <div className="mt-1">{diffSummary}</div>
          ) : null}
          {changedFields.length ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {changedFields.map(({ field, label }) => (
                <span key={`${noticeVersionId}-${field}`} className="rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-700 ring-1 ring-slate-200">
                  {label}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-1 text-xs">{noticeState === 'active' ? activatedNote : noticeState === 'rolled_back' ? restoredNote : pendingNote}</div>
          {noticeVersionId && noticeState === 'candidate' ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onActivateFeedbackVersion(noticeVersionId)} disabled={actionLoading}>
                {enable}
              </Button>
            </div>
          ) : null}
          {noticeState === 'active' && previousVersionId ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => onRollbackFeedbackVersion(previousVersionId)} disabled={actionLoading}>
                {rollback}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export const GenericRunProgress = ({
  category,
  review,
  activeRun,
  pendingApproval,
}: {
  category: string;
  review: AgentReview | null;
  activeRun: AgentRun | null;
  pendingApproval: AgentApproval | null;
}) => {
  const { language } = useLanguage();
  const [title, description, input, extraction, output, approval] = automationRunProgressCopy[language];
  const stageLabels: Record<string, readonly [string, string]> = { input, extraction, output, approval };
  const journal = review?.journal && review.journal.length ? review.journal : buildJournalFromSections(review?.sections || []);
  const stepStatuses = buildStepStatusMap(activeRun?.steps || []);
  const hasRunData = Boolean(activeRun || journal.length || review?.has_run);

  if (!hasRunData) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-950">{title}</div>
          <div className="mt-1 text-sm leading-6 text-slate-600">
            {description}
          </div>
        </div>
        {activeRun?.status || review?.run_status ? <StatusBadge status={activeRun?.status || review?.run_status || ''} /> : null}
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-4">
        {genericRunStages.map((stage) => {
          const entry = findJournalEntryForGenericStage(journal, stage.kind);
          const stageStatus = getGenericStageStatus(stage.kind, entry, stepStatuses, pendingApproval);
          const hasDetails = language === 'ru' || entry || (stage.kind === 'approval' && pendingApproval);
          const detail = hasDetails ? getGenericStageDetail(stage.kind, entry, category, pendingApproval) : undefined;
          const Icon = stage.icon;
          return (
            <div
              key={stage.kind}
              className={cn(
                'rounded-xl border px-3 py-3',
                stageStatus === 'completed' || stageStatus === 'approved' || stageStatus === 'generated'
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : stageStatus === 'waiting_approval' || stageStatus === 'pending'
                    ? 'border-amber-200 bg-amber-50/60'
                    : 'border-slate-200 bg-slate-50',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white ring-1',
                    stageStatus === 'completed' || stageStatus === 'approved' || stageStatus === 'generated'
                      ? 'text-emerald-700 ring-emerald-200'
                      : stageStatus === 'waiting_approval' || stageStatus === 'pending'
                        ? 'text-amber-700 ring-amber-200'
                        : 'text-slate-500 ring-slate-200',
                  )}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-950">{stageLabels[stage.kind]?.[0] || stage.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{stageLabels[stage.kind]?.[1] || stage.description}</div>
                  </div>
                </div>
                {stageStatus ? <StatusBadge status={stageStatus} /> : null}
              </div>
              {detail ? <div className="mt-3 text-sm leading-6 text-slate-700">{detail}</div> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const OutreachRunProgress = ({ review, activeRun }: { review: AgentReview | null; activeRun: AgentRun | null }) => {
  const journal = review?.journal && review.journal.length ? review.journal : [];
  const completedStepKeys = new Set((activeRun?.steps || []).filter((step) => step.status === 'completed').map((step) => step.step_key));
  const hasAnyStage = outreachProgressStages.some((stage) => journal.some((entry) => entry.kind === stage.kind));

  if (!activeRun && !hasAnyStage) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-950">Путь outreach-агента</div>
          <div className="mt-1 text-sm leading-6 text-slate-600">
            Агент проходит этапы по порядку: лиды, shortlist, черновики и безопасная очередь.
          </div>
        </div>
        {activeRun?.status ? <StatusBadge status={activeRun.status} /> : null}
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-4">
        {outreachProgressStages.map((stage) => {
          const entry = journal.find((item) => item.kind === stage.kind);
          const detailValue = findJournalDetailValue(entry, stage.detailLabel);
          const boundary = stage.kind === 'queue' ? findJournalDetailValue(entry, 'Внешняя отправка') : '';
          const isDone = Boolean(entry) || (
            stage.kind === 'sourcing' && completedStepKeys.has('source_leads')
          ) || (
            stage.kind === 'shortlist' && completedStepKeys.has('shortlist')
          ) || (
            stage.kind === 'drafts' && completedStepKeys.has('draft_messages')
          ) || (
            stage.kind === 'queue' && completedStepKeys.has('send_limited_batch')
          );
          const Icon = stage.icon;
          return (
            <div
              key={stage.kind}
              className={cn(
                'rounded-xl border px-3 py-3',
                isDone ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-slate-50',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1',
                    isDone ? 'bg-white text-emerald-700 ring-emerald-200' : 'bg-white text-slate-500 ring-slate-200',
                  )}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-950">{stage.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{isDone ? 'готово' : 'ещё не выполнено'}</div>
                  </div>
                </div>
                {entry?.status ? <StatusBadge status={entry.status} /> : null}
              </div>
              <div className="mt-3 text-sm font-semibold text-slate-950">{detailValue || '0'}</div>
              {entry?.summary ? <div className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{entry.summary}</div> : null}
              {boundary ? <div className="mt-2 rounded-lg bg-white px-2 py-1.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">{boundary}</div> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const JournalEntryCard = ({ entry }: { entry: AgentJournalEntry }) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [step, detailTitle, technical, task, sources, connected, extracted, processed, status] = automationJournalCopy[language];
  const [, , input, extraction, output, approval] = automationRunProgressCopy[language];
  const kindLabels = new Map([['input', input[0]], ['extraction', extraction[0]], ['output', output[0]], ['approval', approval[0]]]);
  const detailLabels = new Map([
    ['Задача', task], ['Источники', sources], ['Подключено источников', connected],
    ['Извлечено элементов', extracted], ['Что обработано', processed], ['Статус', status],
  ]);
  const payload = entry.payload || {};
  const details = Array.isArray(entry.details) ? entry.details : [];
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-2 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
              {kindLabels.get(entry.kind || '') || (entry.kind ? humanizeMeta(entry.kind) : step)}
            </span>
            <div className="text-sm font-semibold text-slate-950">{entry.title ? localizeAutomationJournalText(entry.title, language) : step}</div>
          </div>
          {entry.summary ? <div className="mt-2 text-sm leading-6 text-slate-600">{userFacingAgentTechText(localizeAutomationJournalText(entry.summary, language))}</div> : null}
        </div>
        {entry.status ? <StatusBadge status={entry.status} /> : null}
      </div>
      {details.length ? (
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {details.map((detail) => (
            <div key={`${detail.label || ''}-${detail.value || ''}`} className="rounded-lg bg-white px-3 py-2 text-xs leading-5 ring-1 ring-slate-200">
              <div className="font-medium text-slate-950">{detail.label ? detailLabels.get(detail.label) || detail.label : detailTitle}</div>
              <div className="mt-1 text-slate-600">{detail.value || ''}</div>
            </div>
          ))}
        </div>
      ) : null}
      <HumanPayloadView payload={payload} />
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-900">{technical}</summary>
        <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-5 text-slate-100">
          {JSON.stringify(payload, null, 2)}
        </pre>
      </details>
    </div>
  );
};

export const HumanPayloadView = ({ payload }: { payload: Record<string, unknown> }) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [clarify, sources] = automationResultCopy[language];
  const result = toRecordOrNull(payload.result);
  const items = Array.isArray(payload.items) ? payload.items : [];
  const missing = Array.isArray(payload.missing_information) ? payload.missing_information : [];
  const provenance = Array.isArray(payload.provenance) ? payload.provenance : [];

  return (
    <div className="mt-3 space-y-2 text-xs leading-5 text-slate-700">
      {missing.length ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-2 text-amber-800">
          {clarify}: {missing.map((item) => String(item)).join(', ')}
        </div>
      ) : null}
      {provenance.length ? (
        <div className="rounded-lg bg-white px-2 py-2 ring-1 ring-slate-200">
          {sources}: {provenance.map((item) => String(item)).join(', ')}
        </div>
      ) : null}
      {items.length ? (
        <div className="space-y-1">
          {items.slice(0, 3).map((item, index) => (
            <div key={`payload-item-${index}`} className="rounded-lg bg-white px-2 py-2 ring-1 ring-slate-200">
              {formatPayloadItem(item)}
            </div>
          ))}
        </div>
      ) : null}
      {result ? <HumanResultView result={result} /> : null}
    </div>
  );
};

type HumanResultPrimaryItem = {
  label: string;
  text: string;
  context?: string;
};

const nonEmptyText = (value: unknown) => String(value || '').trim();

const resultReplyDraftValues = (result: Record<string, unknown>): unknown[] => {
  if (Array.isArray(result.reply_drafts)) return result.reply_drafts;
  return toRecordOrNull(result.reply_drafts) ? [result.reply_drafts] : [];
};

const resultPrimaryItems = (result: Record<string, unknown>, language: keyof typeof automationResultCopy): HumanResultPrimaryItem[] => {
  const [, , replyLabel, recipient, post, draft, email, message, resultLabel, subjectLabel] = automationResultCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const replyDrafts = resultReplyDraftValues(result);
  const replies = replyDrafts.flatMap((value, index) => {
    if (typeof value === 'string' && value.trim()) {
      return [{
        label: replyDrafts.length > 1 ? `${replyLabel} ${numbers.format(index + 1)}` : replyLabel,
        text: value.trim(),
      }];
    }
    const item = toRecordOrNull(value);
    if (!item) return [];
    const text = nonEmptyText(item.reply || item.draft_text || item.text || item.message || item.body);
    if (!text) return [];
    const context = nonEmptyText(item.review_text || item.review || item.recipient || item.author_name);
    return [{
      label: replyDrafts.length > 1 ? `${replyLabel} ${numbers.format(index + 1)}` : replyLabel,
      text,
      context: context ? `${recipient}: ${context}` : undefined,
    }];
  });
  if (replies.length) return replies;

  const directCandidates = [
    { key: 'post_text', label: post },
    { key: 'draft_text', label: draft },
    { key: 'reply', label: replyLabel },
    { key: 'body', label: email },
    { key: 'message', label: message },
    { key: 'text', label: resultLabel },
  ];
  for (const candidate of directCandidates) {
    const text = nonEmptyText(result[candidate.key]);
    if (!text) continue;
    const subject = candidate.key === 'body' ? nonEmptyText(result.subject) : '';
    return [{ label: candidate.label, text, context: subject ? `${subjectLabel}: ${subject}` : undefined }];
  }
  return [];
};

const resultDestination = (result: Record<string, unknown>, language: keyof typeof automationDestinationCopy) => {
  const copy = automationDestinationCopy[language];
  const savedDestination = toRecordOrNull(result.saved_destination) || {};
  const urlKeys = ['content_plan_url', 'localos_url', 'result_url', 'item_url', 'message_url', 'telegram_url', 'url'];
  let url = '';
  for (const key of urlKeys) {
    url = nonEmptyText(savedDestination[key] || result[key]);
    if (url) break;
  }
  if (url && !url.startsWith('/') && !url.startsWith('https://') && !url.startsWith('http://')) {
    url = '';
  }
  const status = nonEmptyText(savedDestination.status || result.destination_status || result.status).toLowerCase();
  const provider = nonEmptyText(savedDestination.provider || result.provider).toLowerCase();
  const externalDispatchPerformed = result.external_dispatch_performed === true || savedDestination.external_dispatch_performed === true;
  const localWritePerformed = result.localos_write_performed === true || savedDestination.localos_write_performed === true;
  const isContentPlan = Boolean(savedDestination.content_plan_url) || url.includes('/dashboard/content');
  const isReviews = url.includes('/dashboard/card') && url.includes('tab=reviews');
  const isTelegram = provider === 'telegram' || url.includes('t.me/') || url.includes('telegram');
  const isSaved = status === 'draft_saved' || localWritePerformed || Boolean(url && !isTelegram);

  if (status === 'needs_future_date') {
    return {
      tone: 'warning',
      title: copy.notSaved,
      detail: (language === 'ru' && nonEmptyText(savedDestination.message)) || copy.chooseDate,
      url: '',
      cta: '',
    };
  }
  if (isContentPlan) {
    return {
      tone: 'success',
      title: copy.contentSaved,
      detail: nonEmptyText(savedDestination.scheduled_for) ? `${copy.date}: ${nonEmptyText(savedDestination.scheduled_for)}` : copy.contentDetail,
      url,
      cta: copy.contentOpen,
    };
  }
  if (isReviews) {
    return {
      tone: 'success',
      title: copy.reviewSaved,
      detail: copy.reviewDetail,
      url,
      cta: copy.reviewOpen,
    };
  }
  if (isTelegram && externalDispatchPerformed) {
    return {
      tone: 'success',
      title: copy.sent,
      detail: copy.sentDetail,
      url,
      cta: copy.sentOpen,
    };
  }
  if (isTelegram) {
    return {
      tone: 'neutral',
      title: copy.draft,
      detail: copy.draftDetail,
      url,
      cta: url ? copy.draftOpen : '',
    };
  }
  if (isSaved) {
    return {
      tone: 'success',
      title: copy.localSaved,
      detail: copy.localDetail,
      url,
      cta: url ? copy.localOpen : '',
    };
  }
  return null;
};

export const HumanResultView = ({
  result,
  resultState,
  runId,
}: {
  runId?: string;
  result: Record<string, unknown>;
  resultState?: 'missing' | 'prepared' | 'saved' | 'blocked';
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const outcome = automationOutcomeCopy[language];
  const mapReport = getMapCardReport(result);
  if (mapReport) {
    if (mapReport.kind === 'preparation' && mapReport.preview !== true && mapReport.legacy_report !== true && runId) return <>
      <MapCardInitialAudit key={`initial-${runId}`} runId={runId} />
      <MapCardTransfer key={runId} result={mapReport} runId={runId} />
      <details className="mt-4"><summary className="cursor-pointer text-sm font-medium">Исходный отчёт, наблюдения и рекомендации</summary><div className="mt-3"><MapCardReport key={runId} result={mapReport} /></div></details>
    </>;
    return <MapCardReport key={runId} result={mapReport} />;
  }
  const savedDestination = toRecordOrNull(result.saved_destination);
  const destinationStatus = String(savedDestination?.status || '').toLowerCase();
  const primaryItems = resultPrimaryItems(result, language);
  const destination = resultDestination(result, language);
  const technicalKeys = new Set([
    'status', 'schema', 'provider', 'capability', 'trace_id', 'run_id', 'step_id', 'source_run_id',
    'external_dispatch_performed', 'dispatch_state', 'raw', 'payload', 'metadata', 'sentiment',
    'localos_write_performed', 'provider_write_performed', 'destination_status',
    'technical_reason', 'error_code', 'provider_error', 'provider_error_message', 'llm_error',
    'analysis_source', 'analysis_prompt_key', 'analysis_prompt_version', 'llm_analysis_used',
    'feedback_notes', 'format',
    'content_plan_url', 'localos_url', 'result_url', 'item_url', 'message_url', 'telegram_url', 'url',
  ]);
  const hasBusinessValue = (key: string, value: unknown) => {
    if (key === 'sentiment' && String(value || '').toLowerCase() === 'unknown') return false;
    if (
      (key === 'delivery_state' || key === 'publish_state')
      && ['not_dispatched', 'not_published', 'not_sent'].includes(String(value || '').toLowerCase())
    ) return false;
    if (technicalKeys.has(key) || key.endsWith('_json') || key.endsWith('_id')) return false;
    if (Array.isArray(value) && value.length === 0) return false;
    if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0) return false;
    return value !== '' && value !== null && value !== undefined;
  };
  const consumedKeys = new Set([
    'saved_destination', 'title', 'draft_text', 'post_text', 'reply', 'message', 'text', 'body', 'subject',
    'reply_drafts', 'manual_review_reasons', 'manual_review_reason', 'rules_applied',
    'preparation_method', 'summary', 'risks', 'facts', 'fields', 'next_questions', 'checklist', 'exceptions',
    'rows_to_review', 'recommendations', 'provenance', 'delivery_state', 'publish_state',
  ]);
  const entries = Object.entries(result).filter(([key, value]) => !consumedKeys.has(key) && hasBusinessValue(key, value));
  const secondaryKeys = [
    'preparation_method',
    'summary',
    'risks',
    'facts',
    'fields',
    'next_questions',
    'checklist',
    'exceptions',
    'rows_to_review',
    'recommendations',
    'provenance',
    'delivery_state',
    'publish_state',
  ] satisfies (keyof typeof outcome)[];
  const secondaryEntries = secondaryKeys
    .map((key) => ({ key, value: result[key] }))
    .filter((entry) => hasBusinessValue(entry.key, entry.value));
  const nestedReviewReasons = resultReplyDraftValues(result)
    .map((value) => toRecordOrNull(value))
    .map((value) => nonEmptyText(value?.manual_review_reason))
    .filter(Boolean);
  const reviewReason = nonEmptyText(result.manual_review_reason)
    || (Array.isArray(result.manual_review_reasons) ? result.manual_review_reasons.map(nonEmptyText).filter(Boolean).join(' ') : '')
    || nestedReviewReasons.join(' ');
  const resultTitle = nonEmptyText(result.title);
  return (
    <div className="space-y-4">
      {resultTitle ? <div className="text-sm font-semibold text-slate-700">{resultTitle}</div> : null}

      {primaryItems.length ? (
        <section className="overflow-hidden rounded-xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06),0_0_0_1px_rgba(15,23,42,0.1)]">
          {primaryItems.map((item, index) => (
            <div key={`${item.label}-${index}`} className={cn('px-4 py-4 sm:px-5', index > 0 && 'border-t border-slate-100')}>
              <div className="text-xs font-semibold uppercase text-emerald-700">{item.label}</div>
              {item.context ? <div className="mt-2 text-xs leading-5 text-slate-500">{item.context}</div> : null}
              <div className="mt-2 whitespace-pre-wrap text-base font-medium leading-7 text-slate-950 [text-wrap:pretty]">{item.text}</div>
            </div>
          ))}
        </section>
      ) : null}

      {destination ? (
        <div className={cn(
          'rounded-xl px-4 py-3 text-sm leading-6 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]',
          destination.tone === 'success' && 'bg-emerald-50 text-emerald-950',
          destination.tone === 'warning' && 'bg-amber-50 text-amber-950',
          destination.tone === 'neutral' && 'bg-sky-50 text-slate-900',
        )}>
          <div className="font-semibold">{destination.title}</div>
          <div className="mt-1">{destination.detail}</div>
          {destination.url && destination.cta ? (
            <a className="mt-2 inline-flex min-h-10 items-center gap-2 font-semibold underline underline-offset-4" href={destination.url} target={destination.url.startsWith('http') ? '_blank' : undefined} rel={destination.url.startsWith('http') ? 'noreferrer' : undefined}>
              {destination.cta}
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : null}
        </div>
      ) : null}

      {!destination && primaryItems.length && resultState ? (
        <div className="rounded-xl bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-700">
          {resultState === 'saved'
            ? outcome.saved
            : resultState === 'blocked'
              ? outcome.blocked
              : outcome.prepared}
        </div>
      ) : null}

      {reviewReason ? (
        <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 shadow-[inset_0_0_0_1px_rgba(217,119,6,0.18)]">
          <div className="font-semibold">{outcome.review}</div>
          <div className="mt-1">{reviewReason}</div>
        </div>
      ) : null}

      {secondaryEntries.length ? (
        <div className="divide-y divide-slate-100 rounded-xl bg-white px-4 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]">
          {secondaryEntries.slice(0, 5).map(({ key, value }) => (
            <div key={key} className="py-3">
              <div className="text-xs font-semibold uppercase text-slate-500">{outcome[key] || resultFieldLabels[key] || humanizeMeta(key)}</div>
              <div className="mt-1 text-sm leading-6 text-slate-700">{formatPayloadValue(value)}</div>
            </div>
          ))}
        </div>
      ) : null}

      {primaryItems.length ? null : entries.length ? (
        <div className="rounded-xl bg-white px-4 py-3 text-sm leading-6 text-slate-700 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]">
          {entries.slice(0, 5).map(([key, value]) => (
            <div key={key} className="mt-2 first:mt-0">
              <span className="font-semibold text-slate-950">{humanizeMeta(key)}:</span> {formatPayloadValue(value)}
            </div>
          ))}
        </div>
      ) : null}

      {primaryItems.length || secondaryEntries.length || entries.length || destinationStatus === 'needs_future_date' ? null : (
        <div className="rounded-xl bg-white px-4 py-3 text-sm leading-6 text-slate-600 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]">
          {outcome.empty}
        </div>
      )}

      {result.rules_applied ? (
        <details>
          <summary className="min-h-10 cursor-pointer py-2 text-sm font-medium text-slate-500 hover:text-slate-900">{outcome.method}</summary>
          <div className="pb-2 text-sm leading-6 text-slate-600">{formatPayloadValue(result.rules_applied)}</div>
        </details>
      ) : null}
    </div>
  );
};

export const AgentRunObservabilityPanel = ({
  run,
  activationGate,
  actionLoading,
  onPreviewNextStepAction,
  onActivateVersion,
  onApplyFinanceRequests,
}: {
  run: AgentRun;
  activationGate?: AgentActivationGate;
  actionLoading: boolean;
  onPreviewNextStepAction: (nextStep: string) => void;
  onActivateVersion: (versionId: string) => void;
  onApplyFinanceRequests: (runId: string) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [, , , , , , estimate, charged, , noCharges] = automationBillingCopy[language];
  const [charges, action, , , billingEntry, reserve, settle, release] = automationRunBillingCopy[language];
  const [actionLog, actionStatus, awaitingApproval, errorsStatus, runError, execution, support, exportSupport,
    recovery, , reviewFailed, reviewDelivery, exportLinked, fixVersion] = automationRunJournalCopy[language];
  const recoveryLabels = new Map([
    ['review_agent_run_errors', reviewFailed], ['replay_or_inspect_callback_outbox', reviewDelivery],
    ['export_openclaw_support_bundle', exportLinked], ['create_fixed_agent_version', fixVersion],
  ]);
  const billingEntryLabels = new Map([['reserve', reserve], ['settle', settle], ['release', release]]);
  const [downloading, setDownloading] = useState(false);
  const observability = run.observability || {};
  const billingLedger = observability.billing_ledger || {};
  const unifiedBillingLedger = observability.unified_billing_ledger || {};
  const billingSummary = unifiedBillingLedger.summary || {};
  const billingActions = billingLedger.actions || [];
  const billingEntries = billingLedger.entries || [];
  const delivery = observability.delivery_status || {};
  const sourceChain = observability.source_result_chain || {};
  const [runHistory, stepCount, deliveryTitle, attempts, approvals, requests, errorsTitle, needsReview, noErrors,
    sourceToResult, source, present, absent, connected, notConnected, read, live, unverified, rows,
    proof, verified, noResult, blocker, noBlocker, noDelivery, queued, delivered, deliveryError, proofUnverified] =
    automationRunDiagnosticsCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const count = (template: string, value: number) => template.replace('{count}', numbers.format(value));
  const deliveryLabels = new Map([['not_applicable', noDelivery], ['queued', queued],
    ['delivered', delivered], ['delivery_attention', deliveryError]]);
  const sourceReadValue = sourceChain.provider_read_performed ? live : sourceChain.provider_read_attempted ? unverified : absent;
  const sourceReadHint = count(rows, sourceChain.rows_returned_count || 0);
  const sourceProofValue = sourceChain.chain_verified ? verified : sourceChain.result_generated ? proofUnverified : noResult;
  const ledgerItems = observability.action_ledger?.items || [];
  const domainRequests = observability.domain_requests?.items || [];
  const hasPostApprovalSheetRequest = domainRequests.some((item) => item.kind?.includes('sheet') && ['provider_request_queued', 'provider_executing', 'applied', 'provider_unavailable', 'provider_failed', 'provider_reconciliation_required', 'approval_invalid'].includes(item.apply_state || ''));
  const errors = observability.errors || [];
  const recoveryActions = observability.recovery_actions || [];
  const runInput = run.input_json && typeof run.input_json === 'object' ? run.input_json : {};
  const rawSupportEndpoint = observability.support_export?.endpoint || `/api/agent-runs/${run.id}/support-export`;
  const supportEndpoint = rawSupportEndpoint.startsWith('/api/') ? rawSupportEndpoint.slice(4) : rawSupportEndpoint;

  const downloadSupportExport = async () => {
    setDownloading(true);
    try {
      const response = await api.get(supportEndpoint, {
        params: { format: 'json' },
      });
      const content = JSON.stringify(response.data, null, 2);
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `agent-run-${run.id}-support.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <AgentObservabilityMetric icon={Activity} label={runHistory} value={automationRunStatusCopy(language, run.status, humanizeStatus(run.status))} hint={count(stepCount, observability.step_history?.count ?? run.steps?.length ?? 0)} />
        <AgentObservabilityMetric
          icon={ReceiptText}
          label={charges}
          value={formatBillingActualSummary(unifiedBillingLedger, language)}
          hint={`${estimate} ${formatBillingEstimateSummary({ summary: billingSummary }, language)}`}
        />
        <AgentObservabilityMetric icon={Send} label={deliveryTitle} value={deliveryLabels.get(delivery.state || 'not_applicable') || needsReview} hint={attempts.replace('{success}', numbers.format(delivery.attempts_success || 0)).replace('{total}', numbers.format(delivery.attempts_total || 0))} />
        <AgentObservabilityMetric icon={ShieldCheck} label={approvals} value={numbers.format(observability.domain_requests?.pending ?? observability.approvals?.pending ?? 0)} hint={count(requests, observability.domain_requests?.count || 0)} />
        <AgentObservabilityMetric icon={AlertTriangle} label={errorsTitle} value={numbers.format(errors.length)} hint={errors.length ? needsReview : noErrors} />
      </div>

      <PreviewRunSummaryPanel
        summary={observability.preview_summary}
        runInput={runInput}
        activationGate={activationGate}
        actionLoading={actionLoading}
        onNextStepAction={onPreviewNextStepAction}
        onActivateVersion={onActivateVersion}
      />

      <div className="rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(15,23,42,0.08)]">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{sourceToResult}</div>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <AgentObservabilityMetric icon={Database} label={source} value={sourceChain.source_step_present ? present : absent} hint={sourceChain.provider_connected ? connected : notConnected} />
          <AgentObservabilityMetric icon={ArrowDownUp} label={read} value={sourceReadValue} hint={sourceReadHint} />
          <AgentObservabilityMetric icon={FileText} label={proof} value={sourceProofValue} hint={sourceChain.result_generated && !sourceChain.chain_verified ? needsReview : ''} />
          <AgentObservabilityMetric icon={AlertTriangle} label={blocker} value={sourceChain.blocker_code === 'SOURCE_NOT_VERIFIED' ? unverified : sourceChain.blocker_code ? needsReview : noBlocker} hint={sourceChain.blocker_code || ''} />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <RunColumn title={actionLog} icon={ReceiptText}>
          {ledgerItems.map((item) => (
            <TimelineItem
              key={item.action_id || item.trace_id || item.capability || 'action'}
              title={item.capability || item.action_id || action}
              meta={item.action_id || execution}
              status={item.status || (item.error ? 'failed' : 'linked')}
            />
          ))}
        </RunColumn>
		        <RunColumn title={charges} icon={ReceiptText}>
	          {(unifiedBillingLedger.items || []).map((item) => (
	            <TimelineItem
	              key={item.key || item.label || 'unified-billing'}
	              title={billingItemLabel(item.key, language) || item.label || billingEntry}
	              meta={`${estimate} ${formatBillingEstimateValue(item, language)} · ${charged} ${formatBillingActualValue(item, language)}`}
	              status={item.status || 'billing'}
	            />
	          ))}
	          {billingActions.map((item) => (
	            <BillingActionItem key={item.action_id || item.capability || 'billing'} item={item} />
	          ))}
          {billingEntries.slice(0, 3).map((entry, index) => (
            <TimelineItem
              key={`${entry.action_id || 'entry'}-${entry.entry_type || index}-${entry.created_at || index}`}
              title={billingEntryLabels.get(entry.entry_type || '') || (entry.entry_type ? humanizeMeta(entry.entry_type) : billingEntry)}
              meta={`${entry.action_id || entry.capability || action} · ${entry.cost ? formatCredits(entry.cost, language) : noCharges}`}
              status={billingEntryLabels.has(entry.entry_type || '') ? undefined : entry.entry_type || 'billing'}
            />
          ))}
        </RunColumn>
        <RunColumn title={hasPostApprovalSheetRequest ? actionStatus : awaitingApproval} icon={ShieldCheck}>
          {domainRequests.map((item) => (
            <DomainRequestItem
              key={`${item.kind || 'request'}-${item.id || item.action_id || item.review_id || item.title}`}
              item={item}
              runId={run.id}
              actionLoading={actionLoading}
              onApplyFinanceRequests={onApplyFinanceRequests}
            />
          ))}
        </RunColumn>
        <RunColumn title={errorsStatus} icon={AlertTriangle}>
          {errors.map((item, index) => (
            <TimelineItem
              key={`${item.source || 'error'}-${item.action_id || item.step_key || index}`}
              title={item.error_text || item.step_key || item.action_id || runError}
              meta={item.source || item.status || execution}
              status={item.status || 'failed'}
            />
          ))}
        </RunColumn>
        <RunColumn title={support} icon={LifeBuoy}>
          {recoveryActions.map((item) => (
            <TimelineItem key={item.code || item.label || 'recovery'} title={recoveryLabels.get(item.code || '') || item.label || item.code || recovery} meta={item.target || support} />
          ))}
          <Button type="button" variant="outline" size="sm" onClick={downloadSupportExport} disabled={downloading}>
            {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            {exportSupport}
          </Button>
        </RunColumn>
      </div>
    </div>
  );
};

export const DomainRequestItem = ({
  item,
  runId,
  actionLoading,
  onApplyFinanceRequests,
}: {
  item: NonNullable<NonNullable<AgentRunObservability['domain_requests']>['items']>[number];
  runId: string;
  actionLoading: boolean;
  onApplyFinanceRequests: (runId: string) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [, , , , , , , , , , , , , , request, reconcile, applyFinance, financeHelp] = automationRunJournalCopy[language];
  const [sheetTitle, financeTitle, waiting, financeRows, limits, consent, delivery, publication,
    provider, error, values, changes, suggestions, prepared, imported, skipped, failed] = automationDomainRequestCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const isFinanceRequest = item.kind === 'finance_transaction_request';
  const isSheetRequest = Boolean(item.kind?.includes('sheet'));
  const canApplyFinance = isFinanceRequest && item.can_apply === true && item.apply_state === 'apply_ready';
  const providerState = isSheetRequest ? item.apply_state : '';
  const displayStatus = providerState || item.approval_state || item.delivery_state || item.status || 'pending';
  const requiresReconciliation = providerState === 'provider_reconciliation_required';
  const title = isSheetRequest && (!item.title || item.title === 'Google Sheets update request') ? sheetTitle
    : isFinanceRequest && (!item.title || item.title === 'Finance transaction import') ? financeTitle
    : item.title || request;
  const rowCounts: Array<[string, number]> = [
    [prepared, item.proposal_count ?? item.rows_total ?? 0],
    [imported, item.rows_imported ?? 0], [skipped, item.rows_skipped ?? 0], [failed, item.rows_failed ?? 0],
  ];
  const detailEntries = [
    item.why_waiting ? [waiting, localizeAutomationRequestReason(item.why_waiting, language)] : null,
    item.limits ? [limits, item.limits] : null,
    item.consent ? [consent, item.consent] : null,
    item.delivery_journal ? [delivery, item.delivery_journal] : null,
    item.publish_requests ? [publication, item.publish_requests] : null,
    item.provider_handoff ? [provider, item.provider_handoff] : null,
    item.error ? [error, item.error] : null,
    item.row_values?.length ? [values, item.row_values] : null,
    item.visual_diff?.length ? [changes, item.visual_diff] : null,
    item.suggestions?.length ? [suggestions, item.suggestions] : null,
  ].filter((entry): entry is [string, unknown] => Boolean(entry));
  return (
    <div className="rounded-xl bg-white px-3 py-3 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-slate-900">{title}</div>
          <div className="mt-1 text-xs text-slate-500">{item.summary ? localizeAutomationRequestSummary(item.summary, item.kind, language) : item.id}</div>
        </div>
        <StatusBadge status={displayStatus} />
      </div>
      {requiresReconciliation ? (
        <p className="mt-2 text-sm leading-6 text-amber-900">
          {reconcile}
        </p>
      ) : null}
      {isFinanceRequest ? (
        <div className="mt-2 rounded-lg bg-slate-50 px-2 py-2 text-xs" aria-label={financeRows}>
          <dl className="grid grid-cols-2 gap-2">
            {rowCounts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-semibold text-slate-950">{numbers.format(value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
      {detailEntries.length ? (
        <div className="mt-2 space-y-1 text-xs leading-5 text-slate-600">
          {detailEntries.map(([key, value]) => (
            <div key={key}>
              <span className="font-medium text-slate-800">{key}{' · '}</span> {formatPayloadValue(value)}
            </div>
          ))}
        </div>
      ) : null}
      {canApplyFinance ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => onApplyFinanceRequests(runId)}
            disabled={actionLoading}
          >
            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ReceiptText className="mr-2 h-4 w-4" />}
            {applyFinance}
          </Button>
          <span className="text-[11px] leading-4 text-slate-500">
            {financeHelp}
          </span>
        </div>
      ) : null}
    </div>
  );
};

export const AgentObservabilityMetric = ({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Clock3;
  label: string;
  value: string;
  hint: string;
}) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
    <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
      <Icon className="h-4 w-4" />
      {label}
    </div>
    <div className="mt-2 text-lg font-semibold text-slate-950">{value}</div>
    <div className="mt-1 text-xs text-slate-500">{hint}</div>
  </div>
);

export const PreviewRunSummaryPanel = ({
  summary,
  runInput,
  activationGate,
  currentActiveVersionId = '',
  actionLoading = false,
  onNextStepAction,
  onActivateVersion,
}: {
  summary?: Record<string, unknown>;
  runInput: Record<string, unknown>;
  activationGate?: AgentActivationGate;
  currentActiveVersionId?: string;
  actionLoading?: boolean;
  onNextStepAction?: (nextStep: string) => void;
  onActivateVersion?: (versionId: string) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [title, headline, safe, caution, task, data, review, details, taskFallback, reviewFallback, dataFallback] = automationPreviewCopy[language];
  const [stepsTitle, resultsTitle, noListedSteps, noResults, retained, decision,
    externalAction, awaiting, manualApproval] = automationPreviewListsCopy[language];
  const inputPreviewContext = runInput.preview_context && typeof runInput.preview_context === 'object' ? toRecordOrNull(runInput.preview_context) || {} : {};
  const isPreview = Boolean(summary?.is_preview || runInput.preview_mode);
  if (!isPreview) {
    return null;
  }
  const dataSources = Array.isArray(summary?.data_sources)
    ? summary.data_sources.map((item) => String(item || '')).filter(Boolean)
    : [];
  const completedSteps = Array.isArray(summary?.completed_steps)
    ? summary.completed_steps.map((item) => String(item || '')).filter(Boolean)
    : [];
  const artifacts = Array.isArray(summary?.artifacts) ? summary.artifacts : [];
  const pendingApprovalsValue = summary?.pending_approvals;
  const waitingActionsValue = summary?.waiting_actions;
  const pendingApprovals = Array.isArray(pendingApprovalsValue) ? pendingApprovalsValue : [];
  const waitingActions = Array.isArray(waitingActionsValue) ? waitingActionsValue : [];
  const summaryActionPlan = Array.isArray(summary?.openclaw_action_plan) ? summary.openclaw_action_plan : [];
  const inputActionPlan = Array.isArray(runInput.openclaw_action_plan) ? runInput.openclaw_action_plan : [];
  const openClawActionPlan = summaryActionPlan.length ? summaryActionPlan : inputActionPlan;
  const policyEnvelope = toRecordOrNull(summary?.policy_envelope) || toRecordOrNull(runInput.policy_envelope) || {};
  const approvalGate = toRecordOrNull(summary?.approval_gate) || {};
  const providerBindings = Array.isArray(runInput.provider_bindings) ? runInput.provider_bindings : [];
  const understoodTask = String(summary?.understood_task || objectValue(inputPreviewContext, 'understood_task') || objectValue(runInput, 'goal') || taskFallback);
  const manualControl = String(summary?.manual_control || objectValue(inputPreviewContext, 'manual_control') || reviewFallback);
  const safePreview = summary?.safe_preview !== false && runInput.external_side_effects_allowed === false;
  const noExternalActions = safePreview && summary?.external_actions_performed !== true;
  const nextStep = String(summary?.next_step || 'review_preview');
  const [nextTitle, connect, fix, decisions, check, reviewRun, enable, active,
    reviewHelp, decisionHelp, activeHelp, ready] = automationNextStepCopy[language];
  const nextActions = new Map([
    ['connect_required_integrations', connect], ['fix_preview_error', fix],
    ['review_approvals', decisions], ['check_activation_gate', check], ['review_preview', reviewRun],
  ]);
  const localizedNextAction = nextActions.get(nextStep) || reviewRun;
  const nextStepLabel = String(summary?.next_step_label || 'Проверить preview');
  const nextStepDescription = String((language === 'ru' && (summary?.next_step_description || summary?.activation_hint)) || reviewHelp);
  const activationVersionId = String(activationGate?.active_version_id || runInput.blueprint_version_id || '');
  const isCurrentVersionAlreadyActive = Boolean(activationVersionId && currentActiveVersionId && activationVersionId === currentActiveVersionId);
  const canActivateFromPreview = activationGate?.can_activate === true && Boolean(activationVersionId);
  const needsHumanDecision = pendingApprovals.length > 0 || waitingActions.length > 0 || nextStep === 'review_approvals';
  const sourceEvent = toRecordOrNull(runInput.source_event) || {};
  const eventType = String(sourceEvent.event_type || runInput.trigger || 'manual.preview');
  const compiledStepsValue = objectValue(inputPreviewContext, 'steps');
  const compiledSteps = Array.isArray(compiledStepsValue) ? compiledStepsValue : [];
  const [, , , input, access, needsAccess, accessChecked, workflow, completed, planned, noSteps,
    approval, waiting, checked, activation, canActivate] = automationSimulationCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const simulationSteps = [
    {
      key: 'input',
      title: input,
      status: safePreview ? 'completed' : 'pending',
      detail: eventType,
    },
    {
      key: 'preflight',
      title: access,
      status: summary?.preflight_ready === false ? 'blocked' : 'completed',
      detail: summary?.preflight_ready === false ? needsAccess : accessChecked,
    },
    {
      key: 'workflow',
      title: workflow,
      status: completedSteps.length ? 'completed' : 'pending',
      detail: completedSteps.length
        ? completed.replace('{count}', numbers.format(completedSteps.length))
        : compiledSteps.length
        ? planned.replace('{count}', numbers.format(compiledSteps.length))
        : noSteps,
    },
    {
      key: 'approval',
      title: approval,
      status: pendingApprovals.length || waitingActions.length ? 'waiting_approval' : 'completed',
      detail: pendingApprovals.length || waitingActions.length
        ? waiting
        : checked,
    },
    {
      key: 'activation',
      title: activation,
      status: canActivateFromPreview ? 'completed' : 'pending',
      detail: canActivateFromPreview ? canActivate : nextStepDescription,
    },
  ];
  const actionLabel = needsHumanDecision
    ? decisions
    : canActivateFromPreview
      ? isCurrentVersionAlreadyActive
        ? active
        : String((language === 'ru' && activationGate?.primary_action_label) || enable)
      : language === 'ru' ? previewNextStepActionLabel(nextStep, nextStepLabel) : localizedNextAction;
  return (
    <div className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-4 text-sm leading-6 text-sky-950">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-semibold">{title}</div>
          <div className="mt-1 max-w-3xl text-xs leading-5 text-sky-800">
            {userFacingAgentTechText(String((language === 'ru' && summary?.headline) || (noExternalActions ? headline : caution)))}
          </div>
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-sky-700 ring-1 ring-sky-200">
          {noExternalActions ? safe : caution}
        </span>
      </div>

      <div className="mt-3 grid gap-2 md:grid-cols-3">
        <PreviewRunFact label={task} value={userFacingAgentTechText(understoodTask)} />
        <PreviewRunFact label={data} value={userFacingAgentTechText(dataSources.length ? dataSources.join(', ') : providerBindings.length ? providerBindings.map((item) => formatPayloadValue(item)).join(' · ') : dataFallback)} />
        <PreviewRunFact label={review} value={userFacingAgentTechText(manualControl)} />
      </div>

      <details className="mt-3 rounded-xl border border-sky-100 bg-white/70 px-3 py-2">
        <summary className="cursor-pointer text-xs font-semibold text-sky-800">
          {details}
        </summary>
        <div className="mt-3 space-y-3">
          <CompiledPreviewSimulationPanel steps={simulationSteps} safePreview={safePreview} externalActionsPerformed={Boolean(summary?.external_actions_performed)} externalActionsUncertain={waitingActions.some((item) => ['provider_executing', 'provider_reconciliation_required'].includes(String(item.state || '')))} />

          <OpenClawPreviewActionPlanPanel
            actions={openClawActionPlan}
            policyEnvelope={policyEnvelope}
            approvalGate={approvalGate}
            safePreview={safePreview}
          />

          <div className="grid gap-2 lg:grid-cols-3">
            <PreviewSummaryList
              title={stepsTitle}
              items={completedSteps.length ? completedSteps.slice(0, 5).map((item) => userFacingAgentTechText(humanizeMeta(item))) : [noListedSteps]}
            />
            <PreviewSummaryList
              title={resultsTitle}
              items={artifacts.length ? artifacts.slice(0, 4).map((item) => {
                const record = toRecordOrNull(item) || {};
                return userFacingAgentTechText(`${String(record.title || humanizeMeta(String(record.type || 'artifact')))}: ${String(record.summary || retained)}`);
              }) : [noResults]}
            />
            <PreviewSummaryList
              title={review}
              items={
                pendingApprovals.length
                  ? pendingApprovals.slice(0, 4).map((item) => {
                    const record = toRecordOrNull(item) || {};
                    const status = String(record.status || 'pending');
                    const statusLabel = automationRunStatusCopy(language, status, humanizeMeta(status));
                    return userFacingAgentTechText(`${String(record.title || record.approval_type || decision)}: ${statusLabel}`);
                  })
                  : waitingActions.length
                    ? waitingActions.slice(0, 4).map((item) => {
                      const record = toRecordOrNull(item) || {};
                      return userFacingAgentTechText(`${(record.kind ? humanizeMeta(String(record.kind)) : externalAction)}: ${String(record.why || record.state || awaiting)}`);
                    })
                    : [manualApproval]
              }
            />
          </div>
        </div>
      </details>

      <div className="mt-3 rounded-xl bg-white px-3 py-2 text-xs leading-5 text-sky-800 ring-1 ring-sky-100">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="font-semibold text-sky-900">
              {nextTitle}: {needsHumanDecision ? decisions : isCurrentVersionAlreadyActive ? active : userFacingAgentTechText(language === 'ru' ? nextStepLabel : localizedNextAction)}
            </div>
            <div className="mt-1">
              {needsHumanDecision
                ? decisionHelp
                : isCurrentVersionAlreadyActive
                  ? activeHelp
                  : userFacingAgentTechText(nextStepDescription)}
            </div>
            {canActivateFromPreview && !needsHumanDecision && !isCurrentVersionAlreadyActive ? (
              <div className="mt-1 font-medium text-emerald-700">{ready}</div>
            ) : null}
          </div>
          {needsHumanDecision && onNextStepAction ? (
            <Button type="button" size="sm" className="h-auto max-w-full whitespace-normal py-1.5" onClick={() => onNextStepAction('review_approvals')} disabled={actionLoading}>
              {actionLabel}
            </Button>
          ) : canActivateFromPreview && onActivateVersion && !isCurrentVersionAlreadyActive ? (
            <Button type="button" size="sm" className="h-auto max-w-full whitespace-normal py-1.5" onClick={() => onActivateVersion(activationVersionId)} disabled={actionLoading}>
              {actionLabel}
            </Button>
          ) : onNextStepAction ? (
            <Button type="button" size="sm" variant="outline" className="h-auto max-w-full whitespace-normal bg-white py-1.5" onClick={() => onNextStepAction(nextStep)} disabled={actionLoading}>
              {actionLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export const OpenClawPreviewActionPlanPanel = ({
  actions,
  policyEnvelope,
  approvalGate,
  safePreview,
}: {
  actions: unknown[];
  policyEnvelope: Record<string, unknown>;
  approvalGate: Record<string, unknown>;
  safePreview: boolean;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [heading, description, disabled, caution, executor, ownership, owners, queue, counts,
    numberedAction, policy, needsApproval, noApproval, empty] = automationActionPlanCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const boundary = userFacingAgentTechText(String(policyEnvelope.execution_boundary || 'openclaw_action_orchestrator'));
  const approvalOwner = String(policyEnvelope.approval_owner || 'LocalOS');
  const billingOwner = String(policyEnvelope.billing_owner || policyEnvelope.cost_owner || 'LocalOS');
  const externalSideEffectsAllowed = policyEnvelope.external_side_effects_allowed_in_preview === true;
  const waitingCount = Number(approvalGate.waiting_actions_count || 0);
  const pendingApprovalsCount = Number(approvalGate.pending_approvals_count || 0);
  const visibleActions = actions.slice(0, 4).map((item) => toRecordOrNull(item) || {});
  if (!visibleActions.length && !Object.keys(policyEnvelope).length) {
    return null;
  }
  return (
    <div className="mt-3 rounded-xl bg-white px-3 py-3 text-xs leading-5 text-sky-800 ring-1 ring-sky-100">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-semibold text-sky-950">{heading}</div>
          <div className="mt-1 text-sky-700">
            {description}
          </div>
        </div>
        <span className={cn('rounded-full px-2 py-0.5 font-medium ring-1', safePreview && !externalSideEffectsAllowed ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200')}>
          {safePreview && !externalSideEffectsAllowed ? disabled : caution}
        </span>
      </div>

      <div className="mt-3 grid gap-2 md:grid-cols-3">
        <PreviewRunFact label={executor} value={boundary} />
        <PreviewRunFact label={ownership} value={owners.replace(/\{(approval|billing)\}/g, (_, key) => key === 'approval' ? approvalOwner : billingOwner)} />
        <PreviewRunFact label={queue} value={counts.replace('{approvals}', numbers.format(pendingApprovalsCount)).replace('{actions}', numbers.format(waitingCount))} />
      </div>

      {visibleActions.length ? (
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {visibleActions.map((action, index) => {
            const title = userFacingAgentTechText(String(action.title || action.provider_action_ref || action.capability || numberedAction.replace('{number}', numbers.format(index + 1))));
            const meta = [
              action.provider_action_ref ? userFacingAgentTechText(String(action.provider_action_ref)) : '',
              action.capability ? userFacingAgentTechText(String(action.capability)) : '',
              action.provider_policy ? userFacingAgentTechText(String(action.provider_policy)) : policy,
            ].filter(Boolean).join(' · ');
            const requiresApproval = action.requires_approval === true || Boolean(action.approval_class);
            return (
              <div key={`${title}-${index}`} className="rounded-lg bg-sky-50 px-2.5 py-2 ring-1 ring-sky-100">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="line-clamp-1 font-semibold text-sky-950">{title}</div>
                    <div className="mt-1 line-clamp-2 text-sky-700">{meta || policy}</div>
                  </div>
                  <span className={cn('max-w-[55%] rounded-full px-2 py-0.5 text-center font-medium ring-1', requiresApproval ? 'bg-amber-50 text-amber-700 ring-amber-200' : 'bg-emerald-50 text-emerald-700 ring-emerald-200')}>
                    {requiresApproval ? needsApproval : noApproval}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 rounded-lg bg-sky-50 px-2.5 py-2 text-sky-700 ring-1 ring-sky-100">
          {empty}
        </div>
      )}
    </div>
  );
};

export const CompiledPreviewSimulationPanel = ({
  steps,
  safePreview,
  externalActionsPerformed,
  externalActionsUncertain = false,
}: {
  steps: Array<{ key: string; title: string; status: string; detail: string }>;
  safePreview: boolean;
  externalActionsPerformed: boolean;
  externalActionsUncertain?: boolean;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [title, description, uncertain] = automationSimulationCopy[language];
  const [, , safe, caution] = automationPreviewCopy[language];

  return (
    <div className="mt-3 rounded-xl bg-white px-3 py-3 text-xs leading-5 text-sky-800 ring-1 ring-sky-100">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-semibold text-sky-950">{title}</div>
          <div className="mt-1 text-sky-700">
            {description}
          </div>
        </div>
        <span className={cn('rounded-full px-2 py-0.5 font-medium ring-1', safePreview && !externalActionsPerformed && !externalActionsUncertain ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200')}>
          {externalActionsUncertain ? uncertain : safePreview && !externalActionsPerformed ? (language === 'ru' ? 'внешних действий не было' : safe) : caution}
        </span>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-5">
        {steps.map((step, index) => (
          <div key={step.key} className={cn('rounded-lg px-2 py-2 ring-1', previewSimulationTone(step.status))}>
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-semibold ring-1 ring-current/10">
                {index + 1}
              </span>
              <div className="min-w-0 font-semibold">{step.title}</div>
            </div>
            <div className="mt-1 line-clamp-3 text-[11px] leading-4">{step.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PreviewSummaryList = ({ title, items }: { title: string; items: string[] }) => (
  <div className="rounded-xl bg-white px-3 py-2 text-xs leading-5 ring-1 ring-sky-100">
    <div className="font-semibold text-sky-900">{title}</div>
    <div className="mt-1 space-y-1 text-sky-700">
      {items.map((item, index) => (
        <div key={`${title}-${index}`} className="line-clamp-2">{item}</div>
      ))}
    </div>
  </div>
);

export const PreviewRunFact = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl bg-white px-3 py-2 text-xs leading-5 ring-1 ring-sky-100">
    <div className="font-semibold text-sky-900">{label}</div>
    <div className="mt-1 text-sky-700">{value || 'не указано'}</div>
  </div>
);

export const RunColumn = ({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Clock3;
  children: React.ReactNode;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const empty = automationRunJournalCopy[language][9];
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Icon className="h-4 w-4" />
        {title}
      </div>
      <div className="space-y-2">
        {Children.count(children) ? children : <div className="text-sm text-slate-500">{empty}</div>}
      </div>
    </div>
  );
};

export const TimelineItem = ({ title, meta, status }: { title: string; meta: string; status?: string }) => (
  <div className="rounded-xl bg-white px-3 py-3 shadow-sm ring-1 ring-slate-200">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-slate-900">{title}</div>
        <div className="mt-1 text-xs text-slate-500">{meta}</div>
      </div>
      {status ? <StatusBadge status={status} /> : null}
    </div>
  </div>
);

export const BillingActionItem = ({
  item,
}: {
  item: AgentRunBillingAction;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [costLabel, , , , , , , , , noCharges] = automationBillingCopy[language];
  const [, action, events, noId] = automationRunBillingCopy[language];
  const cost = Number(item.total_cost || 0);
  const entryCount = Number(item.entry_count || 0);
  return (
    <div className="rounded-xl bg-white px-3 py-3 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-slate-900">{item.capability || item.action_id || action}</div>
          <div className="mt-1 text-xs text-slate-500">{item.action_id || noId}</div>
        </div>
        <StatusBadge status={item.status || 'settled'} />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-slate-50 px-2 py-2">
          <div className="font-semibold text-slate-900">{cost ? formatCredits(cost, language) : noCharges}</div>
          <div className="text-slate-500">{costLabel}</div>
        </div>
        <div className="rounded-lg bg-slate-50 px-2 py-2">
          <div className="font-semibold text-slate-900">{new Intl.NumberFormat(language).format(entryCount)}</div>
          <div className="text-slate-500">{events}</div>
        </div>
      </div>
    </div>
  );
};

export const ArtifactSourceSummary = ({ payload }: { payload: AgentArtifact['payload_json'] }) => {
  const filters = payload?.filters || {};
  const filterEntries = Object.entries(filters).filter(([, value]) => {
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    return value !== '' && value !== null && value !== undefined;
  });
  if (payload?.source !== 'prospectingleads' && !payload?.source_artifact && filterEntries.length === 0) {
    return null;
  }
  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
      {payload?.source === 'prospectingleads' ? (
        <div className="font-medium text-slate-800">Источник лидов: prospectingleads</div>
      ) : null}
      {payload?.source_artifact ? (
        <div>Сформировано из: {payload.source_artifact}</div>
      ) : null}
      {filterEntries.length ? (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {filterEntries.map(([key, value]) => (
            <span key={key} className="rounded-md bg-white px-2 py-1 ring-1 ring-slate-200">
              {key}: {compactValue(value)}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const ApprovalPayloadSummary = ({ approval }: { approval: AgentApproval }) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [resultLabel, pendingLabel, reviewLabel, missingName, missingChannel, missingAddress, staleMessage] = automationDraftSnapshotCopy[language];
  const [, , , , , , , , , , , , , , , , , , , , , draftsLabel] = automationApprovalCopy[language];
  const payload = approval.payload_json || {};
  const count = typeof payload.count === 'number' ? payload.count : null;
  const artifactType = typeof payload.artifact_type === 'string' ? payload.artifact_type : '';
  const snapshotItems = Array.isArray(payload.items) ? payload.items : [];
  const hasCompleteDraftSnapshot = hasCompleteDraftApprovalSnapshot(approval);
  if (!artifactType && count === null && approval.approval_type !== 'drafts') {
    return null;
  }
  return (
    <div className="mt-3 rounded-lg bg-white/80 px-3 py-2 text-xs leading-5 text-slate-600 ring-1 ring-amber-100">
      {artifactType ? <div>{resultLabel}: {artifactType === 'message_drafts' ? draftsLabel : artifactType}</div> : null}
      {count !== null ? <div>{pendingLabel}: {count}</div> : null}
      {approval.approval_type === 'drafts' ? (
        hasCompleteDraftSnapshot ? (
          <div className="mt-3">
            <div className="font-medium text-slate-900">{reviewLabel}</div>
            <div className="mt-2 max-h-96 space-y-2 overflow-y-auto pr-1">
              {snapshotItems.map((item, index) => {
                const draft = toRecordOrNull(item) || {};
                const recipient = typeof draft.lead_name === 'string' && draft.lead_name ? draft.lead_name : missingName;
                const channel = typeof draft.channel === 'string' && draft.channel ? draft.channel : missingChannel;
                const reviewRecipient = typeof draft.review_recipient === 'string' && draft.review_recipient ? draft.review_recipient : missingAddress;
                const reviewText = String(draft.review_text);
                return (
                  <div key={`${typeof draft.id === 'string' ? draft.id : 'draft'}-${index}`} className="rounded-md border border-amber-100 bg-amber-50/50 px-2 py-2">
                    <div className="break-words font-medium text-slate-800">{recipient} · {channel} · {reviewRecipient}</div>
                    <div className="mt-1 whitespace-pre-wrap break-words text-slate-700" dir="auto">{reviewText}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-2 rounded-md bg-amber-50 px-2 py-2 text-amber-950">
            {staleMessage}
          </div>
        )
      ) : null}
    </div>
  );
};

export const ArtifactItem = ({ artifact }: { artifact: AgentArtifact }) => {
  const payload = artifact.payload_json || {};
  const items = Array.isArray(payload.items) ? payload.items : [];
  const preview = items.slice(0, 3);
  return (
    <div className="rounded-xl bg-white px-3 py-3 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-slate-900">{artifact.title}</div>
          <div className="mt-1 text-xs text-slate-500">
            {payload.source || artifact.artifact_type} · {payload.count ?? items.length} items
          </div>
        </div>
        <StatusBadge status={typeof payload.status === 'string' ? payload.status : 'completed'} />
      </div>
      <ArtifactSourceSummary payload={payload} />
      {preview.length ? (
        <div className="mt-3 space-y-2">
          {preview.map((item, index) => (
            <div key={`${artifact.id}-${index}`} className="rounded-lg bg-slate-50 px-2 py-2 text-xs leading-5 text-slate-600">
              {String(item.name || item.lead_name || item.status || item.delivery_status || item.id || 'item')}
            </div>
          ))}
        </div>
      ) : null}
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-900">
          Технический журнал
        </summary>
        <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-5 text-slate-100">
          {JSON.stringify(payload, null, 2)}
        </pre>
      </details>
    </div>
  );
};
