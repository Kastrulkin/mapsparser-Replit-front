import { automationApprovalCopy } from '@/i18n/automationApprovalCopy';
import { useContext } from 'react';
import { automationBillingCopy } from '@/i18n/automationBillingCopy';
import { automationActivationCopy } from '@/i18n/automationActivationCopy';
import { automationChecksCopy } from '@/i18n/automationChecksCopy';
import { automationCockpitCopy } from '@/i18n/automationCockpitCopy';
import { automationNextStepCopy } from '@/i18n/automationNextStepCopy';
import { automationReadinessCopy } from '@/i18n/automationReadinessCopy';
import { automationRunStatusCopy } from '@/i18n/automationRunStatusCopy';
import { formatVersionDate } from './workspace.logic';
import {
	AlertTriangle,
	Archive,
	CheckCircle2,
	Database,
	FileCheck2,
	Loader2,
	MessageSquareText,
	Play,
	ReceiptText,
	ShieldCheck,
	Workflow,
	Wrench
} from 'lucide-react';
import type React from 'react';
import { billingItemLabel, formatBillingActualSummary, formatBillingActualValue, formatBillingEstimateSummary, formatBillingEstimateValue } from './detail.logic';

import {
	DashboardActionPanel,
	DashboardEmptyState,
	DashboardSection
} from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { automationCategoryLabel, automationDetailCopy } from '@/i18n/automationDetailCopy';
import { LanguageContext, useLanguage } from '@/i18n/LanguageContext.logic';
import { cn } from '@/lib/utils';
import {
	approvalActionLabels,
	buildEmployeeDescription,
	approvalDecisionTitle,
	explainApproval,
	getActiveVersionId,
	getActiveVersionNumber,
	getAgentListStatus,
	getAgentVoiceName,
	getApprovalPreviewItems,
	humanizeMeta,
	humanizeStatus,
	statusTone
} from './model';
import {
	activationBlockerText,
	agentFlowStatusLabel,
	buildActivationGateDecision,
	buildActivationPathSteps,
	connectorLabel,
	getBlueprintBuilderPreview,
	userFacingAgentTechText
} from './normalization';
import {
	buildBusinessHistoryEvents,
	buildConfidenceFacts,
	buildScenarioPipeline
} from './results';
import type {
	AgentActivationGate,
	AgentActivationPathStep,
	AgentApproval,
	AgentArtifact,
	AgentBlueprint,
	AgentBlueprintDetails,
	AgentBuilderPreview,
	AgentConfidenceFact,
	AgentConnectionPlan,
	AgentExternalAuthOption,
	AgentIntegration,
	AgentIntegrationBindingStatus,
	AgentIntegrationCatalogItem,
	AgentMetricsSummary,
	AgentPostCreateHandoff,
	AgentProviderRoute,
	AgentReview,
	AgentRun,
	AgentRunStep,
	AgentSourceCatalogItem,
	AgentWorkspaceMode,
	FeedbackVersionNotice,
	PersonaAgent
} from './types';

import { builderPreviewDataText } from './builder_setup.logic';
import {
	AgentConnectionPlanPanel,
	AgentConnectionsPanel
} from './connections';
import {
	AgentRunReviewPanel,
	ApprovalPayloadSummary,
	GenericRunProgress,
	OutreachRunProgress,
	PreviewRunSummaryPanel
} from './runs';
import { hasCompleteDraftApprovalSnapshot } from './runs.logic';
import {
	AgentAdvancedPanel,
	AgentVoiceStylePanel,
	AgentWorkspacePanel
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

const StatusBadge = ({ status }: { status: string }) => (
  <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1', statusTone[status] || 'bg-slate-50 text-slate-600 ring-slate-200')}>
    {userFacingAgentTechText(humanizeStatus(status))}
  </span>
);

export const AgentDetailPanel = ({
  mode,
  blueprint,
  blueprintDetails,
  activeRun,
  availablePersonaAgents,
  pendingApproval,
  queuedButNotDispatched,
  agentReview,
  feedbackText,
  feedbackTrigger,
  feedbackVersionNotice,
  actionLoading,
  setupDataSources,
  setupExtractionRules,
  setupProcessingRules,
  setupOutputFormat,
  setupManualControl,
  sourceName,
  sourceText,
  internalSource,
  sourceCatalog,
  agentIntegrations,
  availableAgentIntegrations,
  agentIntegrationCatalog,
  agentExternalAuthOptions,
  agentBindingStatus,
  agentConnectionPlan,
  postCreateHandoff,
  selectedConnectionBindingKey,
  sheetSpreadsheetId,
  sheetName,
  sheetAuthRef,
  sheetDailyCap,
  browserTargetUrls,
  browserDailyCap,
  telegramBotMode,
  telegramDailyCap,
  whatsappChannelMode,
  whatsappDailyCap,
  matonAuthRef,
  matonChannel,
  matonDailyCap,
  processRowValues,
  processPreviewMessage,
  runSource,
  runCity,
  runCategory,
  runLimit,
  onModeChange,
  onStartRun,
  onStartVersionRun,
  onActivateVersion,
  onRollbackVersion,
  onApprove,
  onReject,
  onDeleteAgent,
  onFeedbackTextChange,
  onFeedbackTriggerChange,
  onSubmitFeedback,
  onActivateFeedbackVersion,
  onRollbackFeedbackVersion,
  onSetupDataSourcesChange,
  onSetupExtractionRulesChange,
  onSetupProcessingRulesChange,
  onSetupOutputFormatChange,
  onSetupManualControlChange,
  onSourceNameChange,
  onSourceTextChange,
  onInternalSourceChange,
  onSaveSetup,
  onAddTextSource,
  onAddInternalSource,
  onAddCatalogSource,
  onAddFileSource,
  onSheetSpreadsheetIdChange,
  onSheetNameChange,
  onSheetAuthRefChange,
  onSheetDailyCapChange,
  onBrowserTargetUrlsChange,
  onBrowserDailyCapChange,
  onTelegramBotModeChange,
  onTelegramDailyCapChange,
  onWhatsappChannelModeChange,
  onWhatsappDailyCapChange,
  onMatonAuthRefChange,
  onMatonChannelChange,
  onMatonDailyCapChange,
  onProcessRowValuesChange,
  onProcessPreviewMessageChange,
  onSaveSheetIntegration,
  onSaveBrowserUseIntegration,
  onSaveTelegramIntegration,
  onSaveWhatsappIntegration,
  onSaveMatonIntegration,
  onChooseProviderRoute,
  onAttachExistingIntegration,
  onSelectConnectionBinding,
  onSaveCustomProcess,
  onRunCustomProcessPreview,
  onRunSourceChange,
  onRunCityChange,
  onRunCategoryChange,
  onRunLimitChange,
  onApplyFinanceRequests,
  showAdvancedTools,
}: {
  mode: AgentWorkspaceMode;
  blueprint: AgentBlueprint;
  blueprintDetails: AgentBlueprintDetails | null;
  activeRun: AgentRun | null;
  availablePersonaAgents: PersonaAgent[];
  pendingApproval: AgentApproval | null;
  queuedButNotDispatched: AgentArtifact['payload_json'] | AgentRunStep['output_json'] | null;
  agentReview: AgentReview | null;
  feedbackText: string;
  feedbackTrigger: string;
  feedbackVersionNotice: FeedbackVersionNotice | null;
  actionLoading: boolean;
  setupDataSources: string;
  setupExtractionRules: string;
  setupProcessingRules: string;
  setupOutputFormat: string;
  setupManualControl: string;
  sourceName: string;
  sourceText: string;
  internalSource: string;
  sourceCatalog: AgentSourceCatalogItem[];
  agentIntegrations: AgentIntegration[];
  availableAgentIntegrations: AgentIntegration[];
  agentIntegrationCatalog: AgentIntegrationCatalogItem[];
  agentExternalAuthOptions: AgentExternalAuthOption[];
  agentBindingStatus: AgentIntegrationBindingStatus[];
  agentConnectionPlan: AgentConnectionPlan | null;
  postCreateHandoff: AgentPostCreateHandoff | null;
  selectedConnectionBindingKey: string;
  sheetSpreadsheetId: string;
  sheetName: string;
  sheetAuthRef: string;
  sheetDailyCap: string;
  browserTargetUrls: string;
  browserDailyCap: string;
  telegramBotMode: string;
  telegramDailyCap: string;
  whatsappChannelMode: string;
  whatsappDailyCap: string;
  matonAuthRef: string;
  matonChannel: string;
  matonDailyCap: string;
  processRowValues: string;
  processPreviewMessage: string;
  runSource: string;
  runCity: string;
  runCategory: string;
  runLimit: string;
  onModeChange: (mode: AgentWorkspaceMode) => void;
  onStartRun: () => void;
  onStartVersionRun: (versionId: string) => void;
  onActivateVersion: (versionId: string) => void;
  onRollbackVersion: (versionId: string) => void;
  onApprove: () => void;
  onReject: () => void;
  onDeleteAgent: () => void;
  onFeedbackTextChange: (value: string) => void;
  onFeedbackTriggerChange: (value: string) => void;
  onSubmitFeedback: () => void;
  onActivateFeedbackVersion: (versionId: string) => void;
  onRollbackFeedbackVersion: (versionId: string) => void;
  onSetupDataSourcesChange: (value: string) => void;
  onSetupExtractionRulesChange: (value: string) => void;
  onSetupProcessingRulesChange: (value: string) => void;
  onSetupOutputFormatChange: (value: string) => void;
  onSetupManualControlChange: (value: string) => void;
  onSourceNameChange: (value: string) => void;
  onSourceTextChange: (value: string) => void;
  onInternalSourceChange: (value: string) => void;
  onSaveSetup: () => void;
  onAddTextSource: () => void;
  onAddInternalSource: () => void;
  onAddCatalogSource: (sourceKey: string) => void;
  onAddFileSource: (file?: File | null) => void;
  onSheetSpreadsheetIdChange: (value: string) => void;
  onSheetNameChange: (value: string) => void;
  onSheetAuthRefChange: (value: string) => void;
  onSheetDailyCapChange: (value: string) => void;
  onBrowserTargetUrlsChange: (value: string) => void;
  onBrowserDailyCapChange: (value: string) => void;
  onTelegramBotModeChange: (value: string) => void;
  onTelegramDailyCapChange: (value: string) => void;
  onWhatsappChannelModeChange: (value: string) => void;
  onWhatsappDailyCapChange: (value: string) => void;
  onMatonAuthRefChange: (value: string) => void;
  onMatonChannelChange: (value: string) => void;
  onMatonDailyCapChange: (value: string) => void;
  onProcessRowValuesChange: (value: string) => void;
  onProcessPreviewMessageChange: (value: string) => void;
  onSaveSheetIntegration: () => void;
  onSaveBrowserUseIntegration: () => void;
  onSaveTelegramIntegration: () => void;
  onSaveWhatsappIntegration: () => void;
  onSaveMatonIntegration: () => void;
  onChooseProviderRoute: (bindingKey: string, route: AgentProviderRoute) => void;
  onAttachExistingIntegration: (integration: AgentIntegration, bindingKey?: string) => void;
  onSelectConnectionBinding: (bindingKey: string) => void;
  onSaveCustomProcess: () => void;
  onRunCustomProcessPreview: () => void;
  onRunSourceChange: (value: string) => void;
  onRunCityChange: (value: string) => void;
  onRunCategoryChange: (value: string) => void;
  onRunLimitChange: (value: string) => void;
  onApplyFinanceRequests: (runId: string) => void;
  showAdvancedTools: boolean;
}) => {
  const { language } = useLanguage();
  const [enabled, disabled, style, openSettings] = automationDetailCopy[language];
  const latestVersionNumber = getActiveVersionNumber(blueprint, blueprintDetails);
  const activeVersionId = getActiveVersionId(blueprint, blueprintDetails);
  const activationGate = blueprintDetails?.activation_gate;
  const voiceName = getAgentVoiceName(blueprint, blueprintDetails);
  const versions = blueprintDetails?.versions || [];
  const listStatus = getAgentListStatus(blueprint);
  const settingsActive = mode === 'settings' || mode === 'connections' || mode === 'voice' || mode === 'advanced';
  const openConnectionsFromActivationGate = () => {
    if (activationGate?.next_binding_key) {
      onSelectConnectionBinding(activationGate.next_binding_key);
    }
    onModeChange('connections');
  };
  const handlePreviewNextStep = (nextStep: string) => {
    if (nextStep === 'connect_required_integrations') {
      onModeChange('connections');
      return;
    }
    if (nextStep === 'fix_preview_error') {
      onModeChange('settings');
      return;
    }
    if (nextStep === 'review_approvals') {
      onModeChange('results');
      return;
    }
    if (nextStep === 'check_activation_gate') {
      onModeChange('overview');
      return;
    }
    if (nextStep === 'review_preview') {
      onModeChange('run');
      return;
    }
    onModeChange('overview');
  };
  return (
  <DashboardSection contentClassName="px-0 py-0">
    <div className="border-b border-slate-100 px-6 py-5">
      <div className="min-w-0">
        <h2 className="max-w-5xl text-lg font-semibold leading-7 text-slate-950 sm:text-xl">
          {blueprint.name}
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          {automationCategoryLabel(blueprint.category, language)} · {latestVersionNumber ? enabled : disabled}{voiceName ? <> · {style}{' '}{voiceName}</> : null}
        </p>
      </div>
      {settingsActive ? <Button type="button" variant="outline" className="mt-4" onClick={() => onModeChange('settings')}>{openSettings}</Button> : null}
    </div>
    <div className="px-6 py-5">
    {mode === 'overview' ? (
      <AgentOverviewPanel
        blueprint={blueprint}
        detailsBlueprint={blueprintDetails?.blueprint}
        latestVersionNumber={latestVersionNumber}
        voiceName={voiceName}
        listStatus={listStatus}
        pendingApproval={pendingApproval}
        review={agentReview}
        metrics={blueprintDetails?.metrics}
        activationGate={activationGate}
        bindingStatus={agentBindingStatus}
        actionLoading={actionLoading}
        onStartRun={onStartRun}
        onActivateVersion={onActivateVersion}
        onOpenLogic={() => onModeChange('settings')}
        onOpenResults={() => onModeChange('results')}
        onOpenConnections={openConnectionsFromActivationGate}
        onOpenVoice={() => onModeChange('voice')}
      />
    ) : null}

    {mode === 'settings' ? (
      <div className="space-y-4">
        <AgentWorkspacePanel
        versions={versions}
        learningEvents={blueprintDetails?.learning_events || []}
        versionEvents={blueprintDetails?.version_events || []}
        legacyMigration={blueprintDetails?.legacy_migration || {}}
        latestVersionNumber={latestVersionNumber}
        activeVersionId={activeVersionId}
        setupDataSources={setupDataSources}
        setupExtractionRules={setupExtractionRules}
        setupProcessingRules={setupProcessingRules}
        setupOutputFormat={setupOutputFormat}
        setupManualControl={setupManualControl}
        sourceName={sourceName}
        sourceText={sourceText}
        internalSource={internalSource}
        sourceCatalog={sourceCatalog}
        review={agentReview}
        actionLoading={actionLoading}
        onSetupDataSourcesChange={onSetupDataSourcesChange}
        onSetupExtractionRulesChange={onSetupExtractionRulesChange}
        onSetupProcessingRulesChange={onSetupProcessingRulesChange}
        onSetupOutputFormatChange={onSetupOutputFormatChange}
        onSetupManualControlChange={onSetupManualControlChange}
        onSourceNameChange={onSourceNameChange}
        onSourceTextChange={onSourceTextChange}
        onInternalSourceChange={onInternalSourceChange}
        onSaveSetup={onSaveSetup}
        onStartVersionRun={onStartVersionRun}
        onActivateVersion={onActivateVersion}
        onRollbackVersion={onRollbackVersion}
        onAddTextSource={onAddTextSource}
        onAddInternalSource={onAddInternalSource}
        onAddCatalogSource={onAddCatalogSource}
        onAddFileSource={onAddFileSource}
      />
        <AgentSettingsHub
          showAdvancedTools={showAdvancedTools}
          onOpenConnections={() => onModeChange('connections')}
          onOpenVoice={() => onModeChange('voice')}
          onOpenAdvanced={() => onModeChange('advanced')}
        />
      </div>
    ) : null}

    {mode === 'connections' ? (
      <AgentConnectionsPanel
        agentIntegrations={agentIntegrations}
        availableAgentIntegrations={availableAgentIntegrations}
        agentIntegrationCatalog={agentIntegrationCatalog}
        agentExternalAuthOptions={agentExternalAuthOptions}
        agentBindingStatus={agentBindingStatus}
        agentConnectionPlan={agentConnectionPlan}
        postCreateHandoff={postCreateHandoff}
        selectedConnectionBindingKey={selectedConnectionBindingKey}
        sheetSpreadsheetId={sheetSpreadsheetId}
        sheetName={sheetName}
        sheetAuthRef={sheetAuthRef}
        sheetDailyCap={sheetDailyCap}
        browserTargetUrls={browserTargetUrls}
        browserDailyCap={browserDailyCap}
        telegramBotMode={telegramBotMode}
        telegramDailyCap={telegramDailyCap}
        whatsappChannelMode={whatsappChannelMode}
        whatsappDailyCap={whatsappDailyCap}
        matonAuthRef={matonAuthRef}
        matonChannel={matonChannel}
        matonDailyCap={matonDailyCap}
        processRowValues={processRowValues}
        processPreviewMessage={processPreviewMessage}
        actionLoading={actionLoading}
        onSheetSpreadsheetIdChange={onSheetSpreadsheetIdChange}
        onSheetNameChange={onSheetNameChange}
        onSheetAuthRefChange={onSheetAuthRefChange}
        onSheetDailyCapChange={onSheetDailyCapChange}
        onBrowserTargetUrlsChange={onBrowserTargetUrlsChange}
        onBrowserDailyCapChange={onBrowserDailyCapChange}
        onTelegramBotModeChange={onTelegramBotModeChange}
        onTelegramDailyCapChange={onTelegramDailyCapChange}
        onWhatsappChannelModeChange={onWhatsappChannelModeChange}
        onWhatsappDailyCapChange={onWhatsappDailyCapChange}
        onMatonAuthRefChange={onMatonAuthRefChange}
        onMatonChannelChange={onMatonChannelChange}
        onMatonDailyCapChange={onMatonDailyCapChange}
        onProcessRowValuesChange={onProcessRowValuesChange}
        onProcessPreviewMessageChange={onProcessPreviewMessageChange}
        onSaveSheetIntegration={onSaveSheetIntegration}
        onSaveBrowserUseIntegration={onSaveBrowserUseIntegration}
        onSaveTelegramIntegration={onSaveTelegramIntegration}
        onSaveWhatsappIntegration={onSaveWhatsappIntegration}
        onSaveMatonIntegration={onSaveMatonIntegration}
        onChooseProviderRoute={onChooseProviderRoute}
        onAttachExistingIntegration={onAttachExistingIntegration}
        onSelectConnectionBinding={onSelectConnectionBinding}
        onSaveCustomProcess={onSaveCustomProcess}
        onRunCustomProcessPreview={onRunCustomProcessPreview}
        onPreviewRun={onStartRun}
      />
    ) : null}

    {mode === 'run' ? (
      <AgentScenarioPanel
        blueprint={blueprint}
        blueprintDetails={blueprintDetails}
        bindingStatus={agentBindingStatus}
        actionLoading={actionLoading}
        onStartRun={onStartRun}
        runSource={runSource}
        runCity={runCity}
        runCategory={runCategory}
        runLimit={runLimit}
        onRunSourceChange={onRunSourceChange}
        onRunCityChange={onRunCityChange}
        onRunCategoryChange={onRunCategoryChange}
        onRunLimitChange={onRunLimitChange}
      />
    ) : null}

    {mode === 'results' ? (
      <div className="space-y-4">
        <AgentBusinessHistoryPanel
          blueprintDetails={blueprintDetails}
          activeRun={activeRun}
        />
        {activeRun ? (
          <PreviewRunSummaryPanel
            summary={activeRun.observability?.preview_summary}
            runInput={activeRun.input_json && typeof activeRun.input_json === 'object' ? activeRun.input_json : {}}
            activationGate={activationGate}
            currentActiveVersionId={activeVersionId}
            actionLoading={actionLoading}
            onNextStepAction={handlePreviewNextStep}
            onActivateVersion={onActivateVersion}
          />
        ) : null}
        {pendingApproval ? (
          <AgentApprovalDecisionPanel
            approval={pendingApproval}
            actionLoading={actionLoading}
            onApprove={onApprove}
            onReject={onReject}
          />
        ) : null}
        {queuedButNotDispatched ? (
          <DashboardActionPanel
            title="Поставлено в очередь, но не отправлено"
            description="Агент поставил batch в безопасную очередь. Dispatcher не запускался из этого экрана."
            tone="amber"
          />
        ) : null}
        <details className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Как агент дошёл до результата
          </summary>
          <div className="mt-4">
            {blueprint.category === 'outreach' ? (
              <OutreachRunProgress review={agentReview} activeRun={activeRun} />
            ) : (
              <GenericRunProgress
                category={blueprint.category}
                review={agentReview}
                activeRun={activeRun}
                pendingApproval={pendingApproval}
              />
            )}
          </div>
        </details>
        <details className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Журнал и подробности
          </summary>
          <div className="mt-4">
            <AgentRunReviewPanel
              review={agentReview}
              latestVersionNumber={latestVersionNumber}
              feedbackText={feedbackText}
              feedbackTrigger={feedbackTrigger}
              feedbackVersionNotice={feedbackVersionNotice}
              actionLoading={actionLoading}
              onFeedbackTextChange={onFeedbackTextChange}
              onFeedbackTriggerChange={onFeedbackTriggerChange}
              onSubmitFeedback={onSubmitFeedback}
              onActivateFeedbackVersion={onActivateFeedbackVersion}
              onRollbackFeedbackVersion={onRollbackFeedbackVersion}
            />
          </div>
        </details>
        {activeRun ? null : (
          <DashboardEmptyState title="Нет активных запусков" description="Запустите агента из карточки, чтобы увидеть результат." />
        )}
      </div>
    ) : null}
    {mode === 'voice' ? (
      <AgentVoiceStylePanel
        blueprint={blueprint}
        availablePersonaAgents={availablePersonaAgents}
      />
    ) : null}
    {showAdvancedTools && mode === 'advanced' ? (
      <AgentAdvancedPanel
        activeRun={activeRun}
        versions={versions}
        activationGate={activationGate}
        actionLoading={actionLoading}
        onPreviewNextStepAction={handlePreviewNextStep}
        onActivateVersion={onActivateVersion}
        onApplyFinanceRequests={onApplyFinanceRequests}
      />
    ) : null}
    </div>
  </DashboardSection>
  );
};

export const AgentBusinessHistoryPanel = ({
  blueprintDetails,
  activeRun,
}: {
  blueprintDetails: AgentBlueprintDetails | null;
  activeRun: AgentRun | null;
}) => {
  const events = buildBusinessHistoryEvents(blueprintDetails, activeRun);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-950">История работы</div>
          <div className="mt-1 text-sm leading-6 text-slate-600">События бизнеса: что подготовлено, что ждёт решения и чем завершился запуск.</div>
        </div>
        <span className="rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
          {events.length ? `${events.length} событий` : 'пусто'}
        </span>
      </div>
      <div className="mt-4 grid gap-2">
        {events.length ? (
          events.map((event) => (
            <div key={event.key} className="grid gap-2 rounded-xl bg-slate-50 px-3 py-3 text-sm ring-1 ring-slate-100 sm:grid-cols-[6rem_minmax(0,1fr)]">
              <div className="text-xs font-medium text-slate-500">{event.time}</div>
              <div>
                <div className="font-semibold text-slate-950">{event.title}</div>
                <div className="mt-1 leading-6 text-slate-600">{event.description}</div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-600 ring-1 ring-slate-100">
            История появится после первого запуска или ручного решения.
          </div>
        )}
      </div>
    </div>
  );
};

const getSettingsHubCopy = (language: ReturnType<typeof useLanguage>['language']) => {
  switch (language) {
    case 'ru': return { title: 'Ещё настройки', description: 'Подключения, голос, версии и диагностика доступны здесь, но не мешают обычному просмотру результата.', connections: 'Подключения', voice: 'Голос и стиль', diagnostics: 'Диагностика' };
    case 'en': return { title: 'More settings', description: 'Connections, voice, versions, and diagnostics are available here without distracting from the result.', connections: 'Connections', voice: 'Voice and style', diagnostics: 'Diagnostics' };
    case 'fr': return { title: 'Plus de réglages', description: 'Les connexions, la voix, les versions et le diagnostic restent accessibles ici sans gêner la lecture du résultat.', connections: 'Connexions', voice: 'Voix et style', diagnostics: 'Diagnostic' };
    case 'es': return { title: 'Más ajustes', description: 'Aquí puedes gestionar conexiones, voz, versiones y diagnóstico sin distraerte del resultado.', connections: 'Conexiones', voice: 'Voz y estilo', diagnostics: 'Diagnóstico' };
    case 'de': return { title: 'Weitere Einstellungen', description: 'Verbindungen, Stimme, Versionen und Diagnose sind hier verfügbar, ohne vom Ergebnis abzulenken.', connections: 'Verbindungen', voice: 'Stimme und Stil', diagnostics: 'Diagnose' };
    case 'el': return { title: 'Περισσότερες ρυθμίσεις', description: 'Οι συνδέσεις, η φωνή, οι εκδόσεις και τα διαγνωστικά είναι διαθέσιμα εδώ χωρίς να αποσπούν από το αποτέλεσμα.', connections: 'Συνδέσεις', voice: 'Φωνή και ύφος', diagnostics: 'Διαγνωστικά' };
    case 'th': return { title: 'การตั้งค่าเพิ่มเติม', description: 'จัดการการเชื่อมต่อ น้ำเสียง เวอร์ชัน และการวินิจฉัยได้ที่นี่ โดยไม่รบกวนการดูผลลัพธ์', connections: 'การเชื่อมต่อ', voice: 'น้ำเสียงและสไตล์', diagnostics: 'การวินิจฉัย' };
    case 'ar': return { title: 'إعدادات إضافية', description: 'يمكن إدارة الاتصالات والصوت والإصدارات والتشخيص هنا من دون تشتيت عرض النتيجة.', connections: 'الاتصالات', voice: 'الصوت والأسلوب', diagnostics: 'التشخيص' };
    case 'ha': return { title: 'Ƙarin saituna', description: 'Ana samun haɗi, murya, sigogi da bincike a nan ba tare da dagula kallon sakamako ba.', connections: 'Haɗi', voice: 'Murya da salo', diagnostics: 'Bincike' };
    case 'tr': return { title: 'Diğer ayarlar', description: 'Bağlantılar, ses, sürümler ve tanılama; sonuç görünümünü kalabalıklaştırmadan burada bulunur.', connections: 'Bağlantılar', voice: 'Ses ve stil', diagnostics: 'Tanılama' };
    case 'hy': return { title: 'Լրացուցիչ կարգավորումներ', description: 'Այստեղ կարող եք կառավարել կապերը, տոնը և տարբերակները կամ բացել ախտորոշումը։', connections: 'Կապեր', voice: 'Տոն և ոճ', diagnostics: 'Ախտորոշում' };
    case 'kk': return { title: 'Қосымша баптаулар', description: 'Мұнда қосылымдарды, сөйлеу мәнерін және нұсқаларды басқарып, диагностика жүргізуге болады.', connections: 'Қосылымдар', voice: 'Сөйлеу мәнері', diagnostics: 'Диагностика' };
  }
};

export const AgentSettingsHub = ({
  showAdvancedTools,
  onOpenConnections,
  onOpenVoice,
  onOpenAdvanced,
}: {
  showAdvancedTools: boolean;
  onOpenConnections: () => void;
  onOpenVoice: () => void;
  onOpenAdvanced: () => void;
}) => {
  const { language } = useLanguage();
  const copy = getSettingsHubCopy(language);
  return (
  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
    <div className="text-sm font-semibold text-slate-950">{copy.title}</div>
    <div className="mt-1 text-sm leading-6 text-slate-600">
      {copy.description}
    </div>
    <div className="mt-4 grid gap-2 sm:grid-cols-3">
      <Button type="button" variant="outline" onClick={onOpenConnections}>
        <Database className="mr-2 h-4 w-4" />
        {copy.connections}
      </Button>
      <Button type="button" variant="outline" onClick={onOpenVoice}>
        <MessageSquareText className="mr-2 h-4 w-4" />
        {copy.voice}
      </Button>
      {showAdvancedTools ? (
        <Button type="button" variant="outline" onClick={onOpenAdvanced}>
          <Wrench className="mr-2 h-4 w-4" />
          {copy.diagnostics}
        </Button>
      ) : null}
    </div>
  </div>
  );
};

export const AgentScenarioPanel = ({
  blueprint,
  blueprintDetails,
  bindingStatus,
  actionLoading,
  onStartRun,
  runSource,
  runCity,
  runCategory,
  runLimit,
  onRunSourceChange,
  onRunCityChange,
  onRunCategoryChange,
  onRunLimitChange,
}: {
  blueprint: AgentBlueprint;
  blueprintDetails: AgentBlueprintDetails | null;
  bindingStatus: AgentIntegrationBindingStatus[];
  actionLoading: boolean;
  onStartRun: () => void;
  runSource: string;
  runCity: string;
  runCategory: string;
  runLimit: string;
  onRunSourceChange: (value: string) => void;
  onRunCityChange: (value: string) => void;
  onRunCategoryChange: (value: string) => void;
  onRunLimitChange: (value: string) => void;
}) => {
  const steps = buildScenarioPipeline(blueprint, blueprintDetails, bindingStatus);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-950">Что будет делать агент</div>
            <div className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              Это рабочий сценарий человеческим языком. Техническое представление скрыто ниже и не меняет опубликованную логику само по себе.
            </div>
          </div>
          <Button type="button" onClick={onStartRun} disabled={actionLoading}>
            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
            Проверить без отправки
          </Button>
        </div>
        <div className="mt-5 grid gap-3">
          {steps.map((step, index) => (
            <div key={step.key} className="grid gap-3 rounded-xl bg-slate-50 px-3 py-3 ring-1 ring-slate-100 sm:grid-cols-[auto_minmax(0,1fr)]">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-semibold text-slate-800 ring-1 ring-slate-200">
                {index + 1}
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-950">{step.title}</div>
                <div className="mt-1 text-sm leading-6 text-slate-600">{step.description}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {blueprint.category === 'outreach' ? (
        <details className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">Параметры проверки поиска</summary>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400" value={runSource} onChange={(event) => onRunSourceChange(event.target.value)} placeholder="Источник" />
            <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400" value={runCity} onChange={(event) => onRunCityChange(event.target.value)} placeholder="Город" />
            <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400" value={runCategory} onChange={(event) => onRunCategoryChange(event.target.value)} placeholder="Категория" />
            <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400" value={runLimit} onChange={(event) => onRunLimitChange(event.target.value)} placeholder="Лимит" />
          </div>
        </details>
      ) : null}

      <details className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">Показать техническое представление</summary>
        <div className="mt-4 rounded-xl bg-slate-950 px-3 py-3 text-xs leading-5 text-slate-100">
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap">{JSON.stringify(blueprintDetails?.active_version || blueprintDetails?.versions?.[0] || {}, null, 2)}</pre>
        </div>
      </details>
    </div>
  );
};

export const AgentApprovalDecisionPanel = ({
  approval,
  actionLoading,
  onApprove,
  onReject,
  compact = false,
}: {
  approval: AgentApproval;
  actionLoading: boolean;
  onApprove?: () => void;
  onReject?: () => void;
  compact?: boolean;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [decision, requested, waiting, approveHint, rejectHint] = automationApprovalCopy[language];
  const labels = approvalActionLabels(approval, language);
  const previewItems = getApprovalPreviewItems(approval, language);
  const needsDraftReview = approval.approval_type === 'drafts' && !hasCompleteDraftApprovalSnapshot(approval);
  return (
    <div className={cn(
      'rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-amber-950',
      compact ? 'text-sm' : '',
    )}>
      {approval.approval_type === 'drafts' ? <ApprovalPayloadSummary approval={approval} /> : null}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="text-sm font-semibold uppercase tracking-wide text-amber-700">{decision}</div>
          <h3 className="mt-1 text-lg font-semibold leading-7 text-slate-950">
            {approvalDecisionTitle(approval, language)}
          </h3>
          <div className="mt-2 text-sm leading-6 text-amber-900">
            {approval.title}{' · '}{language === 'ru' ? explainApproval(approval) : waiting}
          </div>
        </div>
        {onApprove && onReject ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button type="button" onClick={onApprove} disabled={actionLoading || needsDraftReview}>
              {labels.approve}
            </Button>
            <Button type="button" variant="outline" onClick={onReject} disabled={actionLoading}>
              {labels.reject}
            </Button>
          </div>
        ) : null}
      </div>

      {previewItems.length ? (
        <div className="mt-4 grid gap-2 lg:grid-cols-2">
          {previewItems.map((item) => (
            <div key={`${item.label}-${item.value}`} className="rounded-xl bg-white/85 px-3 py-2 text-sm leading-6 text-slate-800 ring-1 ring-amber-100">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.label}</div>
              <div className="mt-1 line-clamp-4">{item.value}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-white/85 px-3 py-2 text-sm leading-6 text-slate-800 ring-1 ring-amber-100">
          <span className="font-semibold text-slate-950">{requested}{' · '}</span>{approval.title}. {waiting}
        </div>
      )}

      <div className="mt-4 grid gap-2 md:grid-cols-2">
        <div className="rounded-xl bg-white/85 px-3 py-2 text-sm leading-6 text-slate-800 ring-1 ring-amber-100">
          <span className="font-semibold text-slate-950">{approveHint}{' · '}</span>{labels.approve}
        </div>
        <div className="rounded-xl bg-white/85 px-3 py-2 text-sm leading-6 text-slate-800 ring-1 ring-amber-100">
          <span className="font-semibold text-slate-950">{rejectHint}{' · '}</span>{labels.reject}
        </div>
      </div>
    </div>
  );
};

export const AgentOverviewPanel = ({
  blueprint,
  detailsBlueprint,
  latestVersionNumber,
  voiceName,
  listStatus,
  pendingApproval,
  review,
  metrics,
  activationGate,
  bindingStatus,
  actionLoading,
  onStartRun,
  onActivateVersion,
  onOpenLogic,
  onOpenResults,
  onOpenConnections,
  onOpenVoice,
}: {
  blueprint: AgentBlueprint;
  detailsBlueprint?: AgentBlueprint;
  latestVersionNumber: number | null;
  voiceName: string;
  listStatus: string;
  pendingApproval: AgentApproval | null;
  review: AgentReview | null;
  metrics?: AgentMetricsSummary;
  activationGate?: AgentActivationGate;
  bindingStatus: AgentIntegrationBindingStatus[];
  actionLoading: boolean;
  onStartRun: () => void;
  onActivateVersion: (versionId: string) => void;
  onOpenLogic: () => void;
  onOpenResults: () => void;
  onOpenConnections: () => void;
  onOpenVoice: () => void;
}) => {
  const { language } = useLanguage();
  const [, , , , configure, approval, connect, fix, test, enable, approvalNeeded,
    missingConnections, validate, preview, noBlockers, noRuns, approvalHelp, openApproval, editLogic] =
    automationReadinessCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const statusLabel = (status: string) => automationRunStatusCopy(language, status, humanizeStatus(status));
  const [cost, billingIntro] = automationBillingCopy[language];
  const [, , voiceLabel] = automationDetailCopy[language];
  const needsApproval = Boolean(pendingApproval || blueprint.pending_approvals_count);
  const compiledValid = metrics?.compiled?.validation_valid === true;
  const compiledKnown = Boolean(metrics?.compiled?.validation_status || metrics?.compiled?.candidate_status);
  const missingBindings = bindingStatus.filter((binding) => binding.status !== 'connected' && binding.status !== 'ready').length;
  const requiredBindings = bindingStatus.length || Number(metrics?.setup?.required_bindings || 0);
  const connectorsReady = requiredBindings === 0 || missingBindings === 0;
  const previewReady = activationGate?.preview_run_status?.ready === true;
  const activationVersionId = activationGate?.active_version_id || blueprint.active_version_id || '';
  const builderPreview = getBlueprintBuilderPreview(detailsBlueprint || blueprint);
  const taskAnswer = blueprint.metadata_json?.template_key === 'maps_initial_setup' ? buildEmployeeDescription(blueprint) : builderPreview?.understood_task || blueprint.description || blueprint.active_goal || blueprint.latest_goal || configure;
  const readyAnswer = needsApproval
    ? approval
    : !connectorsReady
      ? connect
      : compiledKnown && !compiledValid
        ? fix
        : !previewReady
          ? test
          : activationGate?.can_activate
            ? enable
            : statusLabel(listStatus);
  const readyTone: 'default' | 'warning' = needsApproval || !connectorsReady || (compiledKnown && !compiledValid) ? 'warning' : 'default';
  const missingAnswer = needsApproval
    ? approvalNeeded
    : !connectorsReady
      ? missingConnections.replace('{missing}', numbers.format(missingBindings)).replace('{total}', numbers.format(requiredBindings))
    : compiledKnown && !compiledValid
        ? validate
        : !previewReady
          ? preview
          : noBlockers;
  const lastRunDate = formatVersionDate(blueprint.last_run_started_at || blueprint.last_run_completed_at || '', language);
  const lastRunAnswer = blueprint.last_run_id
    ? [statusLabel(blueprint.last_run_status || 'running'), lastRunDate].filter(Boolean).join(' · ')
    : noRuns;

  return (
    <div className="space-y-4">
      {needsApproval ? (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-950">
              {pendingApproval ? approvalDecisionTitle(pendingApproval, language) : approval}
            </div>
            <div className="mt-1 text-sm leading-6 text-amber-900">
              {pendingApproval
                ? (language === 'ru' ? explainApproval(pendingApproval) : automationApprovalCopy[language][2])
                : approvalHelp}
            </div>
            {pendingApproval ? (
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {getApprovalPreviewItems(pendingApproval, language).slice(0, 2).map((item) => (
                  <div key={`${item.label}-${item.value}`} className="rounded-xl bg-white/80 px-3 py-2 text-xs leading-5 text-amber-900 ring-1 ring-amber-100">
                    <span className="font-semibold text-slate-800">{item.label}: </span>{item.value}
                  </div>
                ))}
                <div className="rounded-xl bg-white/80 px-3 py-2 text-xs leading-5 text-amber-900 ring-1 ring-amber-100">
                  <span className="font-semibold text-slate-800">{automationApprovalCopy[language][3]}{' · '}</span>{approvalActionLabels(pendingApproval, language).approve}
                </div>
              </div>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button type="button" onClick={onOpenResults}>
              {openApproval}
            </Button>
            <Button type="button" variant="outline" onClick={onOpenLogic}>
              {editLogic}
            </Button>
          </div>
        </div>
      </div>
      ) : null}

      <AgentFourAnswerStrip
        task={taskAnswer}
        ready={readyAnswer}
        missing={missingAnswer}
        lastRun={lastRunAnswer}
        readyTone={readyTone}
        missingTone={missingAnswer === noBlockers ? 'default' : 'warning'}
      />

      <AgentProductCockpit
        blueprint={blueprint}
        preview={builderPreview}
        activationGate={activationGate}
        connectorsReady={connectorsReady}
        compiledReady={!compiledKnown || compiledValid}
        previewReady={previewReady}
        activationVersionId={activationVersionId}
        needsApproval={needsApproval}
        actionLoading={actionLoading}
        onOpenConnections={onOpenConnections}
        onOpenLogic={onOpenLogic}
        onOpenResults={onOpenResults}
        onStartRun={onStartRun}
        onActivateVersion={onActivateVersion}
      />

      <AgentConfidencePanel facts={buildConfidenceFacts(activationGate, [], language)} />

      {activationGate && !needsApproval ? (
        <ActivationGateDecisionCard
          gate={activationGate}
        />
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.55fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
          <div className="text-sm font-semibold text-slate-950">Управление</div>
          <div className="mt-2 text-sm leading-7 text-slate-700">
            Здесь можно перейти к настройкам агента. Технические версии и журналы доступны в разделе “Техническое”.
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={onOpenLogic}>
              Логика и данные
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onOpenResults}>
              Запуски и обучение
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onOpenConnections}>
              Подключения
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onOpenVoice}>
              Голос и стиль
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
          <div className="text-sm font-semibold text-slate-950">{cost}</div>
          <div className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
            {voiceName ? <>{voiceLabel}{' · '}{voiceName}{'. '}</> : null}
            {billingIntro}
          </div>
          <AgentBillingBreakdownPanel metrics={metrics} />
        </div>
      </div>
    </div>
  );
};

export const AgentProductCockpit = ({
  blueprint,
  preview,
  activationGate,
  connectorsReady,
  compiledReady,
  previewReady,
  activationVersionId,
  needsApproval,
  actionLoading,
  onOpenConnections,
  onOpenLogic,
  onOpenResults,
  onStartRun,
  onActivateVersion,
}: {
  blueprint: AgentBlueprint;
  preview: AgentBuilderPreview | null;
  activationGate?: AgentActivationGate;
  connectorsReady: boolean;
  compiledReady: boolean;
  previewReady: boolean;
  activationVersionId: string;
  needsApproval: boolean;
  actionLoading: boolean;
  onOpenConnections: () => void;
  onOpenLogic: () => void;
  onOpenResults: () => void;
  onStartRun: () => void;
  onActivateVersion: (versionId: string) => void;
}) => {
  const { language } = useLanguage();
  const [heading, runTest, history, data, access, test, configureFirst, accessReady, checkAccess,
    inHistory, afterSetup, reviewHint, connectHint, testHint, historyHint, firstTestHint, connectService,
    chooseConnection, draftReady] = automationCockpitCopy[language];
  const [, openConnections, openLogic, reviewDecisions, , , enableVersion] = automationNextStepCopy[language];
  const [, , , , configure, , , , readyToTest, readyToEnable] = automationReadinessCopy[language];
  const summary = preview?.connection_summary;
  const missingItems = (summary?.items || []).filter((item) => item.action && !['ready', 'native_ready'].includes(item.action));
  const readyItems = (summary?.items || []).filter((item) => item.action === 'ready' || item.action === 'native_ready');
  const setupFlow = preview?.setup_flow;
  const nextStep = activationGate?.next_step || setupFlow?.post_create_next_step || setupFlow?.next_step || '';
  const needsConnections = !connectorsReady || missingItems.length > 0 || nextStep === 'connect_required_integrations';
  const needsLogic = !compiledReady || nextStep === 'fix_compiled_workflow';
  const canActivate = !needsApproval && activationGate?.can_activate === true && Boolean(activationVersionId);
  const canPreview = connectorsReady && compiledReady && !previewReady;
  const primaryLabel = needsApproval
    ? reviewDecisions
    : canActivate
    ? enableVersion
    : needsConnections
    ? openConnections
    : canPreview
      ? runTest
      : needsLogic
        ? openLogic
        : previewReady ? automationNextStepCopy[language][5] : runTest;
  const PrimaryIcon = needsApproval ? ShieldCheck : canActivate ? CheckCircle2 : needsConnections ? Database : canPreview ? Play : needsLogic ? Workflow : previewReady ? FileCheck2 : Play;
  const primaryAction = needsApproval ? onOpenResults : canActivate ? () => onActivateVersion(activationVersionId) : needsConnections ? onOpenConnections : canPreview ? onStartRun : needsLogic ? onOpenLogic : previewReady ? onOpenResults : onStartRun;
  const primaryVariant: 'default' | 'outline' = needsApproval || canActivate || needsConnections || canPreview || needsLogic ? 'default' : 'outline';
  const task = blueprint.metadata_json?.template_key === 'maps_initial_setup' ? buildEmployeeDescription(blueprint) : preview?.understood_task || blueprint.description || blueprint.active_goal || blueprint.latest_goal || configure;
  const uniqueReadyTitles = Array.from(new Set(readyItems.map((item) => item.title || connectorLabel(item.provider)).filter(Boolean)));
  const uniqueMissingTitles = Array.from(new Set(missingItems.map((item) => item.title || connectorLabel(item.provider)).filter(Boolean)));
  const dataText = preview?.data_sources?.length
    ? builderPreviewDataText(preview, task)
    : readyItems.length
      ? uniqueReadyTitles.join(', ')
      : configureFirst;
  const requiredText = missingItems.length
    ? uniqueMissingTitles.join(', ')
    : connectorsReady
      ? accessReady
      : checkAccess;
  const proofHint = needsApproval
    ? reviewHint
    : needsConnections
      ? connectHint
      : canPreview
        ? testHint
        : previewReady
          ? historyHint
          : firstTestHint;
  const flowStatus = setupFlow?.status || (activationGate?.can_activate ? 'ready' : 'draft');
  const flowLabels = new Map([
    ['ready', readyToEnable], ['needs_connection', checkAccess], ['needs_connections', checkAccess],
    ['needs_connection_choice', chooseConnection], ['ready_for_draft', draftReady],
    ['ready_for_preview', readyToTest], ['ready_for_activation', readyToEnable],
  ]);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-sm font-semibold text-slate-950">{heading}</div>
            <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
              {flowLabels.get(flowStatus) || automationRunStatusCopy(language, flowStatus, agentFlowStatusLabel(flowStatus))}
            </span>
          </div>
          <div className="mt-2 text-sm leading-7 text-slate-700">{task}</div>
        </div>
        <Button type="button" variant={primaryVariant} onClick={primaryAction} disabled={actionLoading} className="shrink-0">
          {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PrimaryIcon className="mr-2 h-4 w-4" />}
          {primaryLabel}
        </Button>
      </div>
      <div className="mt-4 grid gap-2 md:grid-cols-3">
        <AgentCockpitFact icon={Database} label={data} value={dataText} ready={Boolean(preview?.data_sources?.length || readyItems.length)} />
        <AgentCockpitFact icon={ShieldCheck} label={access} value={requiredText} ready={!needsConnections} />
        <AgentCockpitFact icon={Play} label={test} value={previewReady ? inHistory : canPreview ? readyToTest : afterSetup} ready={previewReady || canPreview} />
      </div>
      <div className="mt-3 flex flex-col gap-3 rounded-xl bg-sky-50 px-3 py-3 text-sm leading-6 text-sky-950 ring-1 ring-sky-100 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">{proofHint}</div>
        <Button type="button" size="sm" variant="outline" onClick={onOpenResults} className="shrink-0 bg-white/80">
          {history}
        </Button>
      </div>
      {missingItems.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {missingItems.slice(0, 4).map((item) => (
            <button
              key={item.key || item.provider || item.title}
              type="button"
              onClick={onOpenConnections}
              className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100"
            >
              {(language === 'ru' && userFacingAgentTechText(item.setup_cta?.label)) ||
                connectService.replace('{service}', () => item.title || connectorLabel(item.provider))}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const AgentConfidencePanel = ({ facts }: { facts: AgentConfidenceFact[] }) => {
  const { language } = useLanguage();
  const [heading, intro] = automationChecksCopy[language];
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-emerald-950">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-950">{heading}</div>
          <div className="mt-1 text-sm leading-6 text-emerald-900">
            {intro}
          </div>
        </div>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {facts.map((fact) => (
          <div key={fact.key} className="flex items-start gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm leading-6 ring-1 ring-emerald-100">
            {fact.ready ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <span className="text-slate-800">{fact.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AgentFourAnswerStrip = ({
  task,
  ready,
  missing,
  lastRun,
  readyTone,
  missingTone,
}: {
  task: string;
  ready: string;
  missing: string;
  lastRun: string;
  readyTone: 'default' | 'warning';
  missingTone: 'default' | 'warning';
}) => {
  const { language } = useLanguage();
  const [taskLabel, readyLabel, missingLabel, lastRunLabel] = automationReadinessCopy[language];
  return (
    <div className="grid gap-3 xl:grid-cols-4">
      <AgentAnswerCard label={taskLabel} value={task} />
      <AgentAnswerCard label={readyLabel} value={ready} tone={readyTone} />
      <AgentAnswerCard label={missingLabel} value={missing} tone={missingTone} />
      <AgentAnswerCard label={lastRunLabel} value={lastRun} />
    </div>
  );
};

export const AgentAnswerCard = ({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'warning';
}) => (
  <div className={cn(
    'rounded-2xl border px-4 py-3',
    tone === 'warning' ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white',
  )}>
    <div className={cn(
      'text-xs font-semibold uppercase',
      tone === 'warning' ? 'text-amber-700' : 'text-slate-500',
    )}>
      {label}
    </div>
    <div className="mt-1 line-clamp-3 text-sm font-semibold leading-6 text-slate-950">{value}</div>
  </div>
);

export const AgentCockpitFact = ({
  icon: Icon,
  label,
  value,
  ready,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  ready: boolean;
}) => (
  <div className="rounded-xl bg-slate-50 px-3 py-3 ring-1 ring-slate-200">
    <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
      <Icon className={cn('h-4 w-4', ready ? 'text-emerald-600' : 'text-amber-600')} />
      {label}
    </div>
    <div className="mt-1 text-sm leading-6 text-slate-800">{value}</div>
  </div>
);

export const ActivationGateDecisionCard = ({
  gate,
}: {
  gate: AgentActivationGate;
}) => {
  const { language } = useLanguage();
  const [heading, pending, readyNote, , , , , , , , version, schedule, mode, capability, details, route, service] = automationActivationCopy[language];
  const [, , , , , awaiting, connect, fix, test, enable] = automationReadinessCopy[language];
  const [, , , , , , , , checkAccess, , , reviewHint, connectHint, testHint] = automationCockpitCopy[language];
  const [, , , , , workflowCheck, , , , , , approvalCheck] = automationChecksCopy[language];
  const decision = buildActivationGateDecision(gate);
  const ready = decision.tone === 'ready';
  const choice = decision.tone === 'choice';
  const blocked = decision.tone === 'blocked';
  const needsAction = decision.tone === 'needs_action';
  const blockerText = activationBlockerText(gate);
  const titles = new Map([
    ['connect_required_integrations', connect], ['fix_compiled_workflow', fix],
    ['create_version', version], ['run_preview', test], ['review_approvals', awaiting],
  ]);
  const descriptions = new Map([
    ['connect_required_integrations', connectHint], ['fix_compiled_workflow', workflowCheck],
    ['run_preview', testHint], ['review_approvals', reviewHint],
  ]);
  const reasons = new Map([
    ['version', version], ['schedule', schedule], ['execution_mode', mode], ['capability', capability],
    ['compiled_validation', workflowCheck], ['approval_policy', approvalCheck], ['preview_run', testHint], ['preflight', checkAccess],
  ]);
  const localizedReasons = Array.from(new Set([...(gate.human_blockers || []), ...(gate.blockers || [])].flatMap((item) => {
    if (item.type === 'connection' || item.type === 'route') {
      const template = item.type === 'route' ? route : service;
      return [item.provider ? template.replace('{service}', () => connectorLabel(item.provider)) : checkAccess];
    }
    const label = reasons.get(item.type || '');
    return label ? [label] : [];
  })));
  const pathSteps = buildActivationPathSteps(gate);
  return (
    <div className={cn(
      'rounded-2xl border px-4 py-4 text-sm leading-6',
      ready ? 'border-emerald-200 bg-emerald-50 text-emerald-950' : '',
      choice ? 'border-sky-200 bg-sky-50 text-sky-950' : '',
      needsAction ? 'border-amber-200 bg-amber-50 text-amber-950' : '',
      blocked ? 'border-rose-200 bg-rose-50 text-rose-950' : '',
      !ready && !choice && !needsAction && !blocked ? 'border-slate-200 bg-slate-50 text-slate-700' : '',
    )}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="font-semibold">{ready ? enable : titles.get(gate.next_step || '') || pending}</div>
          {ready || descriptions.has(gate.next_step || '') ? (
            <div className="mt-1 text-xs leading-5">{ready ? readyNote : descriptions.get(gate.next_step || '')}</div>
          ) : null}
          {!ready && localizedReasons.length ? (
            <ul className="mt-2 list-inside list-disc space-y-1 rounded-xl bg-white/80 px-3 py-2 text-xs leading-5 ring-1 ring-current/10">
              {localizedReasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
          ) : null}
          {!ready && blockerText ? (
            <details className="mt-2 text-xs">
              <summary className="cursor-pointer">{details}</summary>
              <p className="mt-1">{userFacingAgentTechText(blockerText)}</p>
            </details>
          ) : null}
          <AgentActivationPathStrip steps={pathSteps} />
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium ring-1 ring-current/10">
          {heading}
        </span>
      </div>
      {!ready && gate.connection_plan ? (
        <AgentConnectionPlanPanel connectionPlan={gate.connection_plan} compact />
      ) : null}
    </div>
  );
};

export const AgentActivationPathStrip = ({ steps }: { steps: AgentActivationPathStep[] }) => {
  const { language } = useLanguage();
  const [, , , task, workflow, approval, activation, complete, actionNeeded, wait] = automationActivationCopy[language];
  const [, , , , access, test] = automationCockpitCopy[language];
  const labels = new Map([['task', task], ['compiled', workflow], ['policy', approval],
    ['connections', access], ['preview', test], ['activate', activation]]);
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {steps.map((step, index) => {
        const done = step.status === 'done';
        const current = step.status === 'current';
        return (
          <div
            key={step.key}
            className={cn(
              'rounded-xl border bg-white/75 px-3 py-2 ring-1 ring-current/5',
              done ? 'border-emerald-200 text-emerald-900' : '',
              current ? 'border-sky-200 text-sky-900' : '',
              !done && !current ? 'border-slate-200 text-slate-500' : '',
            )}
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className={cn(
                'flex h-5 w-5 items-center justify-center rounded-full text-[11px]',
                done ? 'bg-emerald-100 text-emerald-700' : '',
                current ? 'bg-sky-100 text-sky-700' : '',
                !done && !current ? 'bg-slate-100 text-slate-500' : '',
              )}>
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : index + 1}
              </span>
              {labels.get(step.key) || step.label}
            </div>
            <div className="mt-1 text-[11px] leading-4 opacity-80">{step.status === 'done' ? complete : step.status === 'current' ? actionNeeded : wait}</div>
          </div>
        );
      })}
    </div>
  );
};

export const AgentBillingBreakdownPanel = ({ metrics }: { metrics?: AgentMetricsSummary }) => {
  const { language } = useLanguage();
  const [, , empty, history, estimateBefore, actualAfter, estimate, actual] = automationBillingCopy[language];
  const ledger = metrics?.unified_billing_ledger;
  const items = ledger?.items || metrics?.billing_breakdown?.items || metrics?.cost_tokens?.breakdown || [];
  const visibleItems = items.filter((item) => Boolean(
    item.count
    || item.charged_credits
    || item.actual_credits
    || item.estimated_credits
    || item.estimated_tokens
    || item.actual_tokens
    || item.settled_tokens
    || item.actual_cost
    || item.total_cost,
  ));
  if (!visibleItems.length) {
    return (
      <div className="mt-3 rounded-xl bg-white px-3 py-2 text-xs leading-5 text-slate-500 ring-1 ring-slate-200">
        {empty}
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-xl bg-white px-3 py-3 ring-1 ring-slate-200">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
          <ReceiptText className="h-4 w-4 text-slate-500" />
          {history}
        </div>
        <div className="text-xs leading-5 text-slate-500">
          {estimateBefore}{' · '}{formatBillingEstimateSummary(ledger, language)}
          <span className="mx-1 text-slate-300"> / </span>
          {actualAfter}{' · '}{formatBillingActualSummary(ledger, language)}
        </div>
      </div>
      <div className="mt-2 space-y-1.5">
        {visibleItems.slice(0, 5).map((item) => (
          <div key={item.key || item.label} className="grid gap-1 rounded-lg bg-slate-50 px-2.5 py-2 text-xs leading-5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
            <span className="min-w-0 truncate font-medium text-slate-700">{billingItemLabel(item.key, language) || userFacingAgentTechText(item.label || humanizeMeta(item.key || 'cost'))}</span>
            <span className="text-slate-500">{estimate} {formatBillingEstimateValue(item, language)}</span>
            <span className="font-semibold text-slate-950">{actual} {formatBillingActualValue(item, language)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
