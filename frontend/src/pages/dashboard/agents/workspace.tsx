import { automationBindingCopy } from '@/i18n/automationBindingCopy';
import { automationRunStatusCopy } from '@/i18n/automationRunStatusCopy';
import { automationConnectionOverviewCopy } from '@/i18n/automationConnectionOverviewCopy';
import { automationConnectionsCopy } from '@/i18n/automationConnectionsCopy';
import { automationCockpitCopy } from '@/i18n/automationCockpitCopy';
import { automationServiceFormsCopy } from '@/i18n/automationServiceFormsCopy';
import { automationSheetsCopy } from '@/i18n/automationSheetsCopy';
import { ConnectionMissingFields } from './connection-missing-fields';
import { automationVersionHistoryCopy } from '@/i18n/automationVersionHistoryCopy';
import { useContext } from 'react';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { automationCatalogCopy } from '@/i18n/automationCatalogCopy';
import { automationSourcesCopy } from '@/i18n/automationSourcesCopy';
import {
	CheckCircle2,
	Clock3,
	Database,
	FileCheck2,
	Loader2,
	MessageSquareText,
	Play,
	ShieldCheck,
	Upload,
	Workflow,
	Zap
} from 'lucide-react';
import { formatVersionDate, humanizeLearningTrigger, humanizeVersionAction, humanizeVersionState, versionDiffFields, versionDiffSummary } from './workspace.logic';

import {
	DashboardEmptyState,
	DashboardSection
} from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
	getAgentVoiceName,
	getVersionNumber,
	humanizeMeta,
	humanizeStatus,
	humanizeStep,
	statusTone
} from './model';
import {
	bindingActionHint,
	bindingUserFacingRole,
	buildAgentConnectionDecision,
	connectionResourceFacts,
	connectorLabel,
	userFacingAgentTechText
} from './normalization';
import {
	formatSourceSize,
	humanizeSourceState,
	humanizeSourceType
} from './results';
import type {
	AgentActivationGate,
	AgentBlueprint,
	AgentConnectionDecision,
	AgentConnectionPlan,
	AgentExternalAuthOption,
	AgentIntegration,
	AgentIntegrationBindingStatus,
	AgentIntegrationCatalogItem,
	AgentLearningEvent,
	AgentProviderRoute,
	AgentReview,
	AgentRun,
	AgentSource,
	AgentSourceCatalogItem,
	AgentVersionEvent,
	PersonaAgent
} from './types';

import { ProviderActionPill } from './connections';
import { localizedProviderRouteState, providerActionDescription } from './connections.logic';
import {
	AgentSummaryPill
} from './employee';
import {
	AgentRunObservabilityPanel,
	ArtifactItem,
	RunColumn,
	TimelineItem
} from './runs';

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
  return (
  <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1', statusTone[status] || 'bg-slate-50 text-slate-600 ring-slate-200')}>
    {userFacingAgentTechText(automationRunStatusCopy(language, status, humanizeStatus(status)))}
  </span>
  );
};

export const AgentAdvancedPanel = ({
  activeRun,
  versions,
  activationGate,
  actionLoading,
  onPreviewNextStepAction,
  onActivateVersion,
  onApplyFinanceRequests,
}: {
  activeRun: AgentRun | null;
  versions: Array<Record<string, unknown>>;
  activationGate?: AgentActivationGate;
  actionLoading: boolean;
  onPreviewNextStepAction: (nextStep: string) => void;
  onActivateVersion: (versionId: string) => void;
  onApplyFinanceRequests: (runId: string) => void;
}) => (
  <div className="space-y-4">
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
      <div className="text-sm font-semibold text-slate-950">Технический запуск</div>
      <div className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
        Технический слой для superadmin/debug: версии логики, журнал действий, списания, артефакты, подтверждения и экспорт поддержки.
      </div>
    </div>
    {activeRun ? (
      <>
        <AgentRunObservabilityPanel
          run={activeRun}
          activationGate={activationGate}
          actionLoading={actionLoading}
          onPreviewNextStepAction={onPreviewNextStepAction}
          onActivateVersion={onActivateVersion}
          onApplyFinanceRequests={onApplyFinanceRequests}
        />
        <div className="grid gap-4 xl:grid-cols-3">
          <RunColumn title="Шаги выполнения" icon={Clock3}>
            {(activeRun.steps || []).map((step) => (
              <TimelineItem key={step.id} title={humanizeStep(step.step_key)} meta={humanizeMeta(step.step_type)} status={step.status} />
            ))}
          </RunColumn>
          <RunColumn title="Сохранённые результаты" icon={FileCheck2}>
            {(activeRun.artifacts || []).map((artifact) => <ArtifactItem key={artifact.id} artifact={artifact} />)}
          </RunColumn>
          <RunColumn title="Решения" icon={ShieldCheck}>
            {(activeRun.approvals || []).map((approval) => (
              <TimelineItem key={approval.id} title={approval.title} meta={humanizeMeta(approval.approval_type)} status={approval.status} />
            ))}
          </RunColumn>
        </div>
      </>
    ) : (
      <DashboardEmptyState
        title="Нет выбранного запуска"
        description="Запустите агента или откройте результат, чтобы увидеть технический журнал и экспорт поддержки."
      />
    )}
    <details className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold text-slate-700 hover:text-slate-950">
        Raw versions payload
      </summary>
      <pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-950 p-3 text-[11px] leading-5 text-slate-100">
        {JSON.stringify(versions.slice(0, 5), null, 2)}
      </pre>
    </details>
  </div>
);

export const AgentVoiceStylePanel = ({
  blueprint,
  availablePersonaAgents,
}: {
  blueprint: AgentBlueprint;
  availablePersonaAgents: PersonaAgent[];
}) => {
  const voiceName = getAgentVoiceName(blueprint);
  const productAgent = blueprint.product_agent || {};
  const personaId = blueprint.active_persona_agent_id || blueprint.latest_persona_agent_id || productAgent.persona_agent_id || '';
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-950">Голос выбранного агента</div>
              <div className="mt-1 text-sm leading-6 text-slate-600">
                Голос задаёт стиль общения. Логика, ручные подтверждения и разрешённые действия остаются в настройках агента.
              </div>
            </div>
            <StatusBadge status={voiceName ? 'active' : 'draft'} />
          </div>
          <div className="mt-4 grid gap-2">
            <AgentSummaryPill label="Текущий голос" value={voiceName || 'не привязан'} />
            <AgentSummaryPill label="Связь" value={String(personaId || 'нет связи')} />
            <AgentSummaryPill label="Источник" value="старый голос AIAgents" />
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-sm font-semibold text-slate-950">Доступные голоса</div>
          <div className="mt-1 text-sm leading-6 text-slate-600">
            Эти записи больше не отдельные пользовательские агенты. Они ждут привязки как “Голос агента”.
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {availablePersonaAgents.length ? availablePersonaAgents.map((agent) => (
              <div key={agent.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-950">{agent.name || 'Голос агента'}</div>
                    <div className="mt-1 text-xs text-slate-500">{agent.type || 'голос'} · {agent.is_active === false ? 'выключен' : 'доступен'}</div>
                  </div>
                  {agent.id === personaId ? <StatusBadge status="active" /> : null}
                </div>
                <div className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">
                  {agent.description || agent.task || agent.identity || 'Стиль общения без отдельной логики запуска.'}
                </div>
              </div>
            )) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                Старых голосов пока нет. Их можно создать отдельно и потом привязать к версии агента.
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <div className="text-sm font-semibold text-amber-950">Старая логика больше не основной редактор</div>
        <div className="mt-1 text-sm leading-6 text-amber-900">
          AIAgents показываются как голоса. Логика агента редактируется через версии, diff, активацию и откат.
        </div>
      </div>
    </div>
  );
};

export const AgentWorkspacePanel = ({
  versions,
  learningEvents,
  versionEvents,
  legacyMigration,
  latestVersionNumber,
  activeVersionId,
  setupDataSources,
  setupExtractionRules,
  setupProcessingRules,
  setupOutputFormat,
  setupManualControl,
  sourceName,
  sourceText,
  internalSource,
  sourceCatalog,
  review,
  actionLoading,
  onSetupDataSourcesChange,
  onSetupExtractionRulesChange,
  onSetupProcessingRulesChange,
  onSetupOutputFormatChange,
  onSetupManualControlChange,
  onSourceNameChange,
  onSourceTextChange,
  onInternalSourceChange,
  onSaveSetup,
  onStartVersionRun,
  onActivateVersion,
  onRollbackVersion,
  onAddTextSource,
  onAddInternalSource,
  onAddCatalogSource,
  onAddFileSource,
}: {
  versions: Array<Record<string, unknown>>;
  learningEvents: AgentLearningEvent[];
  versionEvents: AgentVersionEvent[];
  legacyMigration: Record<string, unknown>;
  latestVersionNumber: number | null;
  activeVersionId: string;
  setupDataSources: string;
  setupExtractionRules: string;
  setupProcessingRules: string;
  setupOutputFormat: string;
  setupManualControl: string;
  sourceName: string;
  sourceText: string;
  internalSource: string;
  sourceCatalog: AgentSourceCatalogItem[];
  review: AgentReview | null;
  actionLoading: boolean;
  onSetupDataSourcesChange: (value: string) => void;
  onSetupExtractionRulesChange: (value: string) => void;
  onSetupProcessingRulesChange: (value: string) => void;
  onSetupOutputFormatChange: (value: string) => void;
  onSetupManualControlChange: (value: string) => void;
  onSourceNameChange: (value: string) => void;
  onSourceTextChange: (value: string) => void;
  onInternalSourceChange: (value: string) => void;
  onSaveSetup: () => void;
  onStartVersionRun: (versionId: string) => void;
  onActivateVersion: (versionId: string) => void;
  onRollbackVersion: (versionId: string) => void;
  onAddTextSource: () => void;
  onAddInternalSource: () => void;
  onAddCatalogSource: (sourceKey: string) => void;
  onAddFileSource: (file?: File | null) => void;
}) => (
  <DashboardSection
    title="Настройка агента"
    description="Данные, правила, результат и ручной контроль. Технический JSON спрятан в расширенном режиме."
  >
    <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
      <div className="grid gap-3">
        <VersionSummary
          versions={versions}
          latestVersionNumber={latestVersionNumber}
          activeVersionId={activeVersionId}
          onStartVersionRun={onStartVersionRun}
          onActivateVersion={onActivateVersion}
          onRollbackVersion={onRollbackVersion}
        />
        <LearningHistoryPanel
          learningEvents={learningEvents}
          versionEvents={versionEvents}
          legacyMigration={legacyMigration}
        />
        <WizardTextArea label="Какие данные использовать" value={setupDataSources} onChange={onSetupDataSourcesChange} placeholder="Например: профиль бизнеса, отзывы, файл с договором" />
        <WizardTextArea label="Что извлечь или понять" value={setupExtractionRules} onChange={onSetupExtractionRulesChange} placeholder="Например: риски, сроки, суммы, обязательства сторон" />
        <WizardTextArea label="Какие правила применить" value={setupProcessingRules} onChange={onSetupProcessingRulesChange} placeholder="Например: выделять спорные условия и не придумывать факты" />
        <WizardTextArea label="Какой результат подготовить" value={setupOutputFormat} onChange={onSetupOutputFormatChange} placeholder="Например: краткий отчёт, письмо клиенту, таблица исключений" />
        <WizardTextArea label="Где нужен ручной контроль" value={setupManualControl} onChange={onSetupManualControlChange} placeholder="Например: перед отправкой письма или публикацией ответа" />
        <div>
          <Button type="button" onClick={onSaveSetup} disabled={actionLoading}>
            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
            Сохранить настройку
          </Button>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Database className="h-4 w-4" />
          Данные агента
        </div>
        <div className="space-y-3">
          <input
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            value={sourceName}
            onChange={(event) => onSourceNameChange(event.target.value)}
            placeholder="Название источника"
          />
          <textarea
            className="min-h-24 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            value={sourceText}
            onChange={(event) => onSourceTextChange(event.target.value)}
            placeholder="Вставьте текст, шаблон письма, выдержку из документа или CSV"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={onAddTextSource} disabled={actionLoading || !sourceText.trim()}>
              Добавить текст
            </Button>
            <label className="inline-flex cursor-pointer items-center rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              <Upload className="mr-2 h-4 w-4" />
              Файл
              <input
                type="file"
                className="hidden"
                accept=".txt,.csv,.tsv,.md,.pdf,.docx,.xlsx"
                onChange={(event) => {
                  void onAddFileSource(event.target.files?.[0] || null);
                  event.target.value = '';
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <select
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
              value={internalSource}
              onChange={(event) => onInternalSourceChange(event.target.value)}
            >
              <option value="business_profile">Профиль бизнеса</option>
              <option value="services">Услуги</option>
              <option value="reviews">Отзывы</option>
              <option value="prospectingleads">Лиды</option>
              <option value="outreach_drafts">Черновики outreach</option>
            </select>
            <Button type="button" size="sm" variant="outline" onClick={onAddInternalSource} disabled={actionLoading}>
              Подключить
            </Button>
          </div>
          <DatahubCatalogList
            catalog={sourceCatalog}
            actionLoading={actionLoading}
            onConnect={onAddCatalogSource}
          />
          <AgentSourcesList sources={review?.sources || []} />
        </div>
      </div>
    </div>
  </DashboardSection>
);

export const WizardTextArea = ({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) => (
  <label className="text-xs font-medium text-slate-600">
    {label}
    <textarea
      className="mt-1 min-h-16 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
    />
  </label>
);

export const DatahubCatalogList = ({
  catalog,
  actionLoading,
  onConnect,
}: {
  catalog: AgentSourceCatalogItem[];
  actionLoading: boolean;
  onConnect: (sourceKey: string) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const copy = automationCatalogCopy[language];
  const connected = catalog.filter((item) => item.connected);
  const available = catalog.filter((item) => !item.connected);
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{copy.heading}</div>
        {catalog.length > 0 && (
          <span className="text-xs text-slate-500">
            <span className="sr-only">{copy.heading}{' '}</span>
            {new Intl.NumberFormat(language).format(catalog.length)}
          </span>
        )}
      </div>
      {catalog.length ? (
        <>
          <DatahubCatalogGroup
            title={copy.connected}
            emptyText={copy.noneConnected}
            items={connected}
            actionLoading={actionLoading}
            onConnect={onConnect}
          />
          <DatahubCatalogGroup
            title={copy.available}
            emptyText={copy.noneAvailable}
            items={available}
            actionLoading={actionLoading}
            onConnect={onConnect}
          />
        </>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-sm text-slate-500">
          {copy.empty}
        </div>
      )}
    </div>
  );
};

export const DatahubCatalogGroup = ({
  title,
  emptyText,
  items,
  actionLoading,
  onConnect,
}: {
  title: string;
  emptyText: string;
  items: AgentSourceCatalogItem[];
  actionLoading: boolean;
  onConnect: (sourceKey: string) => void;
}) => (
  <div className="space-y-2">
    <div className="text-xs font-semibold text-slate-700">{title}</div>
    {items.length ? items.map((item) => (
      <DatahubCatalogItem key={item.key} item={item} actionLoading={actionLoading} onConnect={onConnect} />
    )) : (
      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
        {emptyText}
      </div>
    )}
  </div>
);

export const DatahubCatalogItem = ({
  item,
  actionLoading,
  onConnect,
}: {
  item: AgentSourceCatalogItem;
  actionLoading: boolean;
  onConnect: (sourceKey: string) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const copy = automationSourcesCopy[language];
  const sourceLabels = automationCatalogCopy[language].sources;
  const stockLabel = Object.prototype.hasOwnProperty.call(sourceLabels, item.key) ? sourceLabels[item.key] : undefined;
  const title = stockLabel?.[0] || (item.title === 'Источник агента' ? copy[0] : item.title) || humanizeMeta(item.key);
  const description = stockLabel?.[1] || (item.source_type
    ? humanizeSourceType(item.source_type, language)
    : item.description || copy[3]);
  const state = item.extraction_state || item.state;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="break-words text-sm font-medium text-slate-950">{title}</div>
          <div className="mt-1 text-xs leading-5 text-slate-500">{description}</div>
        </div>
        <span className={cn(
          'max-w-full break-words rounded-full px-2 py-1 text-xs font-medium ring-1',
          item.connected ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : item.available_count ? 'bg-white text-slate-700 ring-slate-200' : 'bg-slate-100 text-slate-500 ring-slate-200',
        )}>
          {item.connected ? humanizeSourceState(state, language) : item.available_count ? new Intl.NumberFormat(language).format(item.available_count) : humanizeSourceState(state, language)}
        </span>
      </div>
      {item.error ? (
        <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-800">
          {item.error}
        </div>
      ) : null}
      {item.preview?.length ? (
        <div className="mt-2 space-y-1">
          {item.preview.slice(0, 2).map((line, index) => (
            <div key={`${item.key}-${index}`} className="truncate rounded-md bg-white px-2 py-1 text-xs text-slate-600 ring-1 ring-slate-100">
              {line}
            </div>
          ))}
        </div>
      ) : null}
      <div className="mt-2 flex justify-end">
        <Button
          type="button"
          size="sm"
          variant={item.connected ? 'outline' : 'default'}
          onClick={() => onConnect(item.key)}
          disabled={actionLoading || Boolean(item.connected) || item.state === 'empty'}
        >
          {item.connected ? copy[13] : copy[14]}
        </Button>
      </div>
    </div>
  );
};

export const AgentSourcesList = ({ sources, compact = false }: { sources: AgentSource[]; compact?: boolean }) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const copy = automationSourcesCopy[language];
  return (
    <div className={cn('space-y-2', compact && 'space-y-1')}>
      {sources.length ? sources.map((source) => (
        <div key={source.id || source.name || source.file_name || source.internal_source} className={cn('rounded-lg bg-white px-3 py-2 text-xs leading-5 text-slate-600 ring-1 ring-slate-200', compact && 'bg-emerald-50 ring-emerald-100')}>
          <div className="font-medium text-slate-900">{(source.name === 'Источник' ? copy[0] : source.name) || source.file_name || source.internal_source || copy[0]}</div>
          <div>
            {source.internal_source ? copy[3] : humanizeSourceType(source.source_type, language)}
            {' · '}
            {humanizeSourceState(source.extraction_state, language)}
            {' · '}
            {formatSourceSize(source.content_length, source.file_size_bytes, language)}
          </div>
          {source.extraction_error ? (
            <div className="mt-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-amber-800">
              {source.extraction_error}
            </div>
          ) : null}
        </div>
      )) : (
        <div className="rounded-lg border border-dashed border-slate-200 bg-white px-3 py-3 text-sm text-slate-500">
          {copy[12]}
        </div>
      )}
    </div>
  );
};

export const AgentConnectionDecisionBanner = ({
  decision,
  actionLoading,
  onConfigure,
  onPreview,
}: {
  decision: AgentConnectionDecision;
  actionLoading: boolean;
  onConfigure: (bindingKey: string) => void;
  onPreview: () => void;
}) => {
  const ready = decision.tone === 'ready';
  const choice = decision.tone === 'choice';
  const blocked = decision.tone === 'needs_action';
  const canClick = decision.action === 'preview' || (decision.action === 'configure' && Boolean(decision.bindingKey));
  return (
    <div className={cn(
      'rounded-xl border px-3 py-3',
      ready ? 'border-emerald-200 bg-emerald-50' : '',
      choice ? 'border-sky-200 bg-sky-50' : '',
      blocked ? 'border-amber-200 bg-amber-50' : '',
      !ready && !choice && !blocked ? 'border-slate-200 bg-slate-50' : '',
    )}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div>
          <div className={cn('text-sm font-semibold', ready ? 'text-emerald-950' : choice ? 'text-sky-950' : blocked ? 'text-amber-950' : 'text-slate-950')}>
            {decision.title}
          </div>
          <div className={cn('mt-1 text-xs leading-5', ready ? 'text-emerald-800' : choice ? 'text-sky-800' : blocked ? 'text-amber-900' : 'text-slate-600')}>
            {decision.description}
          </div>
        </div>
        {decision.cta ? (
          <Button
            type="button"
            size="sm"
            variant={ready ? 'default' : 'outline'}
            className={cn('h-auto min-h-9 max-w-full whitespace-normal', !ready && 'bg-white')}
            disabled={actionLoading || !canClick}
            onClick={() => {
              if (decision.action === 'preview') {
                onPreview();
                return;
              }
              if (decision.bindingKey) {
                onConfigure(decision.bindingKey);
              }
            }}
          >
            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : ready ? <Play className="mr-2 h-4 w-4" /> : <Zap className="mr-2 h-4 w-4" />}
            {decision.cta}
          </Button>
        ) : null}
      </div>
    </div>
  );
};

export const AgentIntegrationsPanel = ({
  integrations,
  availableIntegrations,
  providerCatalog,
  authOptions,
  bindingStatus,
  connectionPlan,
  selectedBindingKey,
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
  actionLoading,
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
  onSelectBinding,
  onSaveCustomProcess,
  onRunCustomProcessPreview,
  onPreviewRun,
}: {
  integrations: AgentIntegration[];
  availableIntegrations: AgentIntegration[];
  providerCatalog: AgentIntegrationCatalogItem[];
  authOptions: AgentExternalAuthOption[];
  bindingStatus: AgentIntegrationBindingStatus[];
  connectionPlan: AgentConnectionPlan | null;
  selectedBindingKey: string;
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
  actionLoading: boolean;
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
  onSelectBinding: (bindingKey: string) => void;
  onSaveCustomProcess: () => void;
  onRunCustomProcessPreview: () => void;
  onPreviewRun: () => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [other, resource, approval, configure, technical, current, selectRoute, existing, useStep, useConnection] = automationBindingCopy[language];
  const [heading, intro, noConnections, missing, testTitle, testIntro, beforeTest] = automationConnectionOverviewCopy[language];
  const [, , connectionsComplete] = automationConnectionsCopy[language];
  const [, runTest] = automationCockpitCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const [connectSheets, sheetsPreview, sheetsReadWrite, sheetsRead, sheetsWrite, spreadsheetLabel,
    sheetLabel, sheetLimit, googleAccess, automaticAccess, saveAndTest, saveSheet] = automationSheetsCopy[language];
  const [browserLabel, browserHelp, urlsLabel, pagesLimit, botMode, businessBot, controlBot, messagesLimit,
    channelMode, whatsappManual, matonHelp, matonKey, chooseKey, channel, actionsLimit, saveConnection, saveStep] =
    automationServiceFormsCopy[language];
  const sheetIntegration = integrations.find((item) => item.provider === 'google_sheets');
  const browserIntegration = integrations.find((item) => item.provider === 'browser_use');
  const telegramIntegration = integrations.find((item) => item.provider === 'telegram');
  const whatsappIntegration = integrations.find((item) => item.provider === 'whatsapp');
  const matonIntegration = integrations.find((item) => item.provider === 'maton');
  const selectedPlanItem = (connectionPlan?.items || []).find((item) => item.key === selectedBindingKey);
  const needsBrowserUse = bindingStatus.some((binding) => binding.provider === 'browser_use');
  const needsTelegram = bindingStatus.some((binding) => binding.provider === 'telegram');
  const needsWhatsapp = bindingStatus.some((binding) => binding.provider === 'whatsapp');
  const needsMaton = bindingStatus.some((binding) => binding.provider === 'maton') || (selectedPlanItem?.provider_routes || []).some((route) => route.provider === 'maton');
  const needsSheetsRead = bindingStatus.some((binding) => binding.provider === 'google_sheets' && binding.capability === 'google_sheets.read_rows');
  const needsSheetsAppend = bindingStatus.some((binding) => binding.provider === 'google_sheets' && binding.capability === 'sheets.append_row_request');
  const needsSheets = needsSheetsRead || needsSheetsAppend || bindingStatus.some((binding) => binding.provider === 'google_sheets');
  const isTelegramToSheetsProcess = needsTelegram && needsSheetsAppend;
  const sheetsAccess = needsSheetsRead && needsSheetsAppend ? sheetsReadWrite : needsSheetsRead ? sheetsRead : sheetsWrite;
  const sheetsTitle = `Google Sheets · ${sheetsAccess}`;
  const connectedBindings = bindingStatus.filter((binding) => binding.status === 'connected' || binding.status === 'ready').length;
  const missingBindings = bindingStatus.filter((binding) => binding.status !== 'connected' && binding.status !== 'ready').length;
  const canPreviewRun = !bindingStatus.length || missingBindings === 0;
  const connectionDecision = buildAgentConnectionDecision(connectionPlan, bindingStatus, canPreviewRun, language);
  const selectedBinding = bindingStatus.find((binding) => binding.key === selectedBindingKey)
    || bindingStatus.find((binding) => binding.status !== 'connected' && binding.status !== 'ready')
    || bindingStatus[0];
  const selectedProvider = selectedBinding?.provider || '';
  const hasRequiredBindings = bindingStatus.length > 0;
  const showBrowserUseForm = needsBrowserUse && (!hasRequiredBindings || selectedProvider === 'browser_use');
  const showTelegramForm = needsTelegram && (!hasRequiredBindings || selectedProvider === 'telegram');
  const showWhatsappForm = needsWhatsapp && (!hasRequiredBindings || selectedProvider === 'whatsapp');
  const showMatonForm = needsMaton && (!hasRequiredBindings || selectedProvider === 'maton');
  const showSheetsForm = needsSheets && (!hasRequiredBindings || selectedProvider === 'google_sheets');
  const showCustomProcessForm = isTelegramToSheetsProcess && !hasRequiredBindings;
  const otherBindings = bindingStatus.filter((binding) => binding.key !== selectedBinding?.key);
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{heading}</div>
          <div className="mt-1 text-xs leading-5 text-slate-500">{intro}</div>
        </div>
        <span className="shrink-0 text-xs text-slate-400">{bindingStatus.length ? `${numbers.format(connectedBindings)}/${numbers.format(bindingStatus.length)}` : noConnections}</span>
      </div>

      <AgentConnectionDecisionBanner
        decision={connectionDecision}
        actionLoading={actionLoading}
        onConfigure={onSelectBinding}
        onPreview={onPreviewRun}
      />

      {bindingStatus.length ? (
        <div className={cn('rounded-lg px-3 py-2 text-xs leading-5 ring-1', missingBindings ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-emerald-50 text-emerald-900 ring-emerald-200')}>
	          {missingBindings ? missing.replace('{count}', numbers.format(missingBindings)) : connectionsComplete}
        </div>
      ) : null}

      {!hasRequiredBindings ? (
      <div className={cn('rounded-lg px-3 py-3 ring-1', canPreviewRun ? 'bg-emerald-50 text-emerald-950 ring-emerald-200' : 'bg-slate-50 text-slate-600 ring-slate-200')}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
	            <div className="text-sm font-semibold">{testTitle}</div>
	            <div className="mt-1 text-xs leading-5">
	              {canPreviewRun
	                ? testIntro
	                : beforeTest}
            </div>
          </div>
          <Button type="button" size="sm" onClick={onPreviewRun} disabled={actionLoading || !canPreviewRun}>
            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
            {runTest}
          </Button>
        </div>
      </div>
      ) : null}

      {!hasRequiredBindings ? (
      <div className="grid gap-2">
        {needsBrowserUse ? <AgentIntegrationStatusItem integration={browserIntegration} provider="browser_use" fallbackTitle="Browser use" /> : null}
        {needsTelegram ? <AgentIntegrationStatusItem integration={telegramIntegration} provider="telegram" fallbackTitle="Telegram" /> : null}
        {needsWhatsapp ? <AgentIntegrationStatusItem integration={whatsappIntegration} provider="whatsapp" fallbackTitle="WhatsApp" /> : null}
        {needsMaton ? <AgentIntegrationStatusItem integration={matonIntegration} provider="maton" fallbackTitle="Maton.ai bridge" /> : null}
        {needsSheets ? <AgentIntegrationStatusItem integration={sheetIntegration} provider="google_sheets" fallbackTitle={sheetsTitle} /> : null}
      </div>
      ) : null}

      {showCustomProcessForm ? (
      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
          <Workflow className="h-4 w-4" />
          Логика канала Telegram → Google Sheets
        </div>
        <textarea
          className="min-h-20 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          value={processRowValues}
          onChange={(event) => onProcessRowValuesChange(event.target.value)}
          placeholder="{{received_at}}, {{telegram_username}}, {{message_text}}"
        />
        <div className="text-xs leading-5 text-slate-500">
          Значения идут в строку таблицы по порядку. Сохранение создаёт новую активную версию агента.
        </div>
        <textarea
          className="min-h-20 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          value={processPreviewMessage}
          onChange={(event) => onProcessPreviewMessageChange(event.target.value)}
          placeholder="Новая заявка: Анна, телефон +7..."
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onSaveCustomProcess} disabled={actionLoading}>
            Сохранить логику канала
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={onRunCustomProcessPreview} disabled={actionLoading}>
            {runTest}
          </Button>
        </div>
      </div>
      ) : null}

      {showBrowserUseForm ? (
      <div className={cn('space-y-2 rounded-lg border px-3 py-3', selectedProvider === 'browser_use' ? 'border-sky-200 bg-sky-50' : 'border-slate-200 bg-slate-50')}>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
          <Workflow className="h-4 w-4" />
          {browserLabel}
        </div>
        <div className="rounded-lg bg-white px-3 py-2 text-xs leading-5 text-slate-600 ring-1 ring-slate-200">
          {browserHelp}
        </div>
        <textarea
          className="min-h-20 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          aria-label={urlsLabel}
          value={browserTargetUrls}
          onChange={(event) => onBrowserTargetUrlsChange(event.target.value)}
          placeholder="https://example.com"
        />
        <input
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          value={browserDailyCap}
          onChange={(event) => onBrowserDailyCapChange(event.target.value)}
          placeholder={pagesLimit}
          aria-label={pagesLimit}
          inputMode="numeric"
        />
        <Button type="button" size="sm" className="h-auto min-h-9 max-w-full whitespace-normal" variant="outline" onClick={onSaveBrowserUseIntegration} disabled={actionLoading || !browserTargetUrls.trim()}>
          {selectedProvider === 'browser_use' ? saveStep : saveConnection}
        </Button>
      </div>
      ) : null}

      {showTelegramForm ? (
      <div className={cn('space-y-2 rounded-lg border px-3 py-3', selectedProvider === 'telegram' ? 'border-sky-200 bg-sky-50' : 'border-slate-200 bg-slate-50')}>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
          <MessageSquareText className="h-4 w-4" />
          Telegram
        </div>
        <select
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          aria-label={botMode}
          value={telegramBotMode}
          onChange={(event) => onTelegramBotModeChange(event.target.value)}
        >
          <option value="business_bot">{businessBot}</option>
          <option value="global_control_bot">{controlBot}</option>
        </select>
        <input
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          value={telegramDailyCap}
          onChange={(event) => onTelegramDailyCapChange(event.target.value)}
          placeholder={messagesLimit}
          aria-label={messagesLimit}
          inputMode="numeric"
        />
        <Button type="button" size="sm" className="h-auto min-h-9 max-w-full whitespace-normal" variant="outline" onClick={onSaveTelegramIntegration} disabled={actionLoading}>
          {selectedProvider === 'telegram' ? saveStep : saveConnection}
        </Button>
      </div>
      ) : null}

      {showWhatsappForm ? (
      <div className={cn('space-y-2 rounded-lg border px-3 py-3', selectedProvider === 'whatsapp' ? 'border-sky-200 bg-sky-50' : 'border-slate-200 bg-slate-50')}>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
          <MessageSquareText className="h-4 w-4" />
          WhatsApp
        </div>
        <select
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          aria-label={channelMode}
          value={whatsappChannelMode}
          onChange={(event) => onWhatsappChannelModeChange(event.target.value)}
        >
          <option value="whatsapp_business">WhatsApp Business</option>
          <option value="manual_whatsapp">{whatsappManual}</option>
        </select>
        <input
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          value={whatsappDailyCap}
          onChange={(event) => onWhatsappDailyCapChange(event.target.value)}
          placeholder={messagesLimit}
          aria-label={messagesLimit}
          inputMode="numeric"
        />
        <Button type="button" size="sm" className="h-auto min-h-9 max-w-full whitespace-normal" variant="outline" onClick={onSaveWhatsappIntegration} disabled={actionLoading}>
          {selectedProvider === 'whatsapp' ? saveStep : saveConnection}
        </Button>
      </div>
      ) : null}

      {showMatonForm ? (
      <div className={cn('space-y-2 rounded-lg border px-3 py-3', selectedProvider === 'maton' ? 'border-sky-200 bg-sky-50' : 'border-slate-200 bg-slate-50')}>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
          <Workflow className="h-4 w-4" />
          Maton.ai
        </div>
        <div className="rounded-lg bg-white px-3 py-2 text-xs leading-5 text-slate-600 ring-1 ring-slate-200">
          {matonHelp}
        </div>
        <select
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          aria-label={matonKey}
          value={matonAuthRef}
          onChange={(event) => onMatonAuthRefChange(event.target.value)}
        >
          <option value="">{chooseKey}</option>
          {authOptions.filter((option) => option.source === 'maton').map((option) => (
            <option key={option.id} value={option.id}>
              {option.display_name || 'Maton.ai'} · {option.id.slice(0, 8)}
            </option>
          ))}
        </select>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            aria-label={channel}
            value={matonChannel}
            onChange={(event) => onMatonChannelChange(event.target.value)}
            placeholder="maton_bridge"
          />
          <input
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            value={matonDailyCap}
            onChange={(event) => onMatonDailyCapChange(event.target.value)}
            placeholder={actionsLimit}
            aria-label={actionsLimit}
            inputMode="numeric"
          />
        </div>
        <Button type="button" size="sm" className="h-auto min-h-9 max-w-full whitespace-normal" onClick={onSaveMatonIntegration} disabled={actionLoading || !matonAuthRef.trim()}>
          {selectedProvider === 'maton' ? saveStep : saveConnection}
        </Button>
      </div>
      ) : null}

      {showSheetsForm ? (
      <div className={cn('space-y-3 rounded-lg border px-3 py-3', selectedProvider === 'google_sheets' ? 'border-sky-200 bg-sky-50' : 'border-slate-200 bg-slate-50')}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Database className="h-4 w-4" />
              {connectSheets}
            </div>
            <div className="mt-1 text-xs leading-5 text-slate-600">
              {sheetsPreview}
            </div>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-sky-800 ring-1 ring-sky-200">
            {sheetsAccess}
          </span>
        </div>
        <label className="block text-xs font-medium text-slate-700">
          {spreadsheetLabel}
          <input
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal outline-none transition focus:border-slate-400"
            value={sheetSpreadsheetId}
            onChange={(event) => onSheetSpreadsheetIdChange(event.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/..."
          />
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            {sheetLabel}
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal outline-none transition focus:border-slate-400"
              value={sheetName}
              onChange={(event) => onSheetNameChange(event.target.value)}
              placeholder="Sheet1"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            {sheetLimit}
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal outline-none transition focus:border-slate-400"
              value={sheetDailyCap}
              onChange={(event) => onSheetDailyCapChange(event.target.value)}
              placeholder="50"
              inputMode="numeric"
            />
          </label>
        </div>
        <label className="block text-xs font-medium text-slate-700">
          {googleAccess}
          <select
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal outline-none transition focus:border-slate-400"
            value={sheetAuthRef}
            onChange={(event) => onSheetAuthRefChange(event.target.value)}
          >
            <option value="">{automaticAccess}</option>
            {authOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.display_name || humanizeMeta(option.source)} · {option.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
        <Button type="button" size="sm" className="h-auto min-h-9 w-full max-w-full whitespace-normal sm:w-fit" onClick={onSaveSheetIntegration} disabled={actionLoading || !sheetSpreadsheetId.trim()}>
          {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Database className="mr-2 h-4 w-4" />}
          {selectedProvider === 'google_sheets' ? saveAndTest : saveSheet}
        </Button>
      </div>
      ) : null}

      {hasRequiredBindings ? (
      <div className={cn('rounded-lg px-3 py-3 ring-1', canPreviewRun ? 'bg-emerald-50 text-emerald-950 ring-emerald-200' : 'bg-slate-50 text-slate-600 ring-slate-200')}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold">{testTitle}</div>
            <div className="mt-1 text-xs leading-5">
              {canPreviewRun
                ? testIntro
                : beforeTest}
            </div>
          </div>
          <Button type="button" size="sm" onClick={onPreviewRun} disabled={actionLoading || !canPreviewRun}>
            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
            {runTest}
          </Button>
        </div>
      </div>
      ) : null}

      {bindingStatus.length ? (
        <details className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-500">{other}</summary>
          <div className="mt-2 space-y-2">
          {(otherBindings.length ? otherBindings : bindingStatus).map((binding) => {
            const resourceFacts = connectionResourceFacts(binding.provider, binding.answer_config || null, language);
            return (
              <div
                key={binding.key || binding.provider}
                className={cn(
                  'rounded-lg bg-white px-3 py-2 text-xs ring-1',
                  selectedBindingKey && binding.key === selectedBindingKey ? 'ring-sky-300' : 'ring-slate-200',
                )}
              >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900">{connectorLabel(binding.provider)}</div>
                  <div className="mt-1 text-slate-500">
                    {bindingUserFacingRole(binding, language)}
                  </div>
                </div>
                <StatusBadge status={binding.status} />
              </div>
              <div className="mt-1 text-slate-600">{language === 'ru' ? bindingActionHint(binding) : localizedProviderRouteState(binding.status, language)}</div>
              {resourceFacts.length ? (
                <div className="mt-2 rounded-lg bg-emerald-50 px-2 py-1.5 text-emerald-800 ring-1 ring-emerald-100">
                  {resource}{' · '}{resourceFacts.join(' · ')}
                </div>
              ) : null}
              <ConnectionMissingFields fields={binding.missing_config} className="mt-1 block break-words text-amber-700" />
              {binding.approval_required ? (
                <div className="mt-1 text-slate-500">{approval}</div>
              ) : null}
              {binding.status !== 'connected' && binding.status !== 'ready' ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-2"
                  onClick={() => onSelectBinding(binding.key || '')}
                  disabled={!binding.key}
                >
                  {configure}
                </Button>
              ) : null}
              </div>
            );
          })}
          </div>
        </details>
      ) : null}

      {selectedBinding ? (
        <details className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs leading-5 text-sky-950">
          <summary className="cursor-pointer font-semibold">{technical}</summary>
          <div className="mt-2 font-semibold">{current}{' · '}{connectorLabel(selectedBinding.provider)}</div>
            <div className="mt-1">
            {bindingUserFacingRole(selectedBinding, language)}
            <ConnectionMissingFields fields={selectedBinding.missing_config} className="block break-words" />
          </div>
          {selectedPlanItem?.route_summary ? (
            <div className="mt-2 rounded-lg bg-white/80 px-2 py-1.5 text-sky-900 ring-1 ring-sky-100">
              {userFacingAgentTechText(selectedPlanItem.route_summary)}
            </div>
          ) : null}
          {selectedPlanItem?.provider_routes?.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedPlanItem.provider_routes.slice(0, 5).map((route) => (
                <ProviderActionPill
                  key={`${selectedPlanItem.key}-${route.provider}-${route.role}`}
                  route={route}
                  disabled={actionLoading || !selectedPlanItem.key}
                  onChoose={() => onChooseProviderRoute(selectedPlanItem.key || '', route)}
                />
              ))}
            </div>
          ) : null}
          {selectedPlanItem?.provider_routes?.length ? (
            <div className="mt-2 rounded-lg bg-white/80 px-2 py-1.5 text-sky-900 ring-1 ring-sky-100">
              {userFacingAgentTechText(providerActionDescription(selectedPlanItem.provider_routes.find((route) => route.state === 'available') || selectedPlanItem.provider_routes[0]) || selectRoute)}
            </div>
          ) : null}
        </details>
      ) : null}

      {availableIntegrations.length ? (
        <details className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-500">{existing}</summary>
          <div className="mt-2 space-y-1">
          {availableIntegrations.slice(0, 3).map((integration) => (
            <div key={integration.id} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <AgentIntegrationStatusItem integration={integration} provider={integration.provider} fallbackTitle={integration.display_name || integration.provider_label || integration.provider} />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onAttachExistingIntegration(integration, selectedProvider === integration.provider ? selectedBindingKey : '')}
                disabled={actionLoading}
              >
                {selectedProvider === integration.provider ? useStep : useConnection}
              </Button>
            </div>
          ))}
          </div>
        </details>
      ) : null}
    </div>
  );
};

export const AgentIntegrationStatusItem = ({
  integration,
  provider,
  fallbackTitle,
}: {
  integration?: AgentIntegration;
  provider: string;
  fallbackTitle: string;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const copy = automationBindingCopy[language];
  const [, , readWrite, read, write] = automationSheetsCopy[language];
  const boundary = integration?.execution_boundary || {};
  const operation = String(integration?.config?.operation || '');
  const googleSheetsMode = operation === 'read_rows' ? read : operation === 'read_write' ? readWrite : write;
  const boundaryItems = [
    ...(boundary.triggers || []),
    ...(boundary.capabilities || []),
  ];
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-slate-950">{integration?.display_name || integration?.provider_label || fallbackTitle}</div>
          <div className="mt-1 text-xs text-slate-500">{provider === 'google_sheets' ? googleSheetsMode : copy[18]}</div>
        </div>
        <StatusBadge status={integration?.status || 'draft'} />
      </div>
      <div className="mt-2 text-xs leading-5 text-slate-600">
        {boundaryItems.length ? boundaryItems.slice(0, 3).map((item) => humanizeMeta(item)).join(', ') : copy[19]}
      </div>
      {integration?.has_auth_ref ? (
        <div className="mt-1 text-xs text-emerald-700">{copy[20]}</div>
      ) : provider === 'google_sheets' ? (
        <div className="mt-1 text-xs text-amber-700">{copy[21]}</div>
      ) : null}
    </div>
  );
};

export const VersionSummary = ({
  versions,
  latestVersionNumber,
  activeVersionId,
  onStartVersionRun,
  onActivateVersion,
  onRollbackVersion,
}: {
  versions: Array<Record<string, unknown>>;
  latestVersionNumber: number | null;
  activeVersionId: string;
  onStartVersionRun: (versionId: string) => void;
  onActivateVersion: (versionId: string) => void;
  onRollbackVersion: (versionId: string) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [heading, activeNumber, noActive, note, activeLabel, candidate, previous, versionLabel, createdOn, test, activate, restore] = automationVersionHistoryCopy[language];
  const newestVersions = versions.slice(0, 5);
  const activeVersion = versions.find((version) => version.is_active === true || (activeVersionId && version.id === activeVersionId));
  const activeVersionNumber = getVersionNumber(activeVersion);
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm leading-6 text-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold text-slate-950">{heading}</div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
          {activeVersionNumber ? activeNumber.replace('{version}', `v${activeVersionNumber}`) : noActive}
        </span>
      </div>
      <div className="mt-1 text-xs text-slate-500">
        {note}
      </div>
      {newestVersions.length ? (
        <div className="mt-3 space-y-2">
          {newestVersions.map((version, index) => {
            const versionNumber = getVersionNumber(version);
            const versionId = typeof version.id === 'string' ? version.id : '';
            const isActive = Boolean(version.is_active) || Boolean(versionId && versionId === activeVersionId);
            const diff = version.diff_from_previous && typeof version.diff_from_previous === 'object' ? version.diff_from_previous : {};
            const changedFields = versionDiffFields('changed_fields' in diff ? diff.changed_fields : [], language);
            const summary = versionDiffSummary('summary' in diff ? diff.summary : undefined, changedFields.length, language);
            const createdAt = typeof version.created_at === 'string' ? version.created_at : '';
            const versionRole = isActive ? activeLabel : index === 0 ? candidate : previous;
            return (
              <div key={String(version.id || versionNumber || 'version')} className={cn('rounded-lg px-2 py-2 text-xs text-slate-600 ring-1', isActive ? 'bg-emerald-50 ring-emerald-200' : 'bg-slate-50 ring-slate-200')}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-medium text-slate-900">{versionNumber ? `v${versionNumber}` : versionLabel}</span>
                  <span>{versionRole}</span>
                </div>
                {summary ? <div className="mt-1 text-slate-500">{summary}</div> : null}
                {changedFields.length ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {changedFields.map(({ field, label }) => (
                      <span key={`${versionId}-${field}`} className="rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200">
                        {label}
                      </span>
                    ))}
                  </div>
                ) : null}
                {createdAt ? <div className="mt-1 text-[11px] text-slate-400">{createdOn.replace('{date}', formatVersionDate(createdAt, language))}</div> : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => onStartVersionRun(versionId)} disabled={!versionId}>
                    {test}
                  </Button>
                  {!isActive ? (
                    <Button type="button" size="sm" onClick={() => onActivateVersion(versionId)} disabled={!versionId}>
                      {activate}
                    </Button>
                  ) : null}
                  {!isActive && versionNumber && latestVersionNumber && versionNumber < latestVersionNumber ? (
                    <Button type="button" size="sm" variant="outline" onClick={() => onRollbackVersion(versionId)} disabled={!versionId}>
                      {restore}
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

export const LearningHistoryPanel = ({
  learningEvents,
  versionEvents,
  legacyMigration,
}: {
  learningEvents: AgentLearningEvent[];
  versionEvents: AgentVersionEvent[];
  legacyMigration: Record<string, unknown>;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [, , , , , , , , , , , , heading, count, migrated, learning, saved, noLearning, history, versionEvent, noEvents] = automationVersionHistoryCopy[language];
  const legacySource = typeof legacyMigration.source === 'string' ? legacyMigration.source : '';
  const latestLearning = learningEvents.slice(-5).reverse();
  const latestVersionEvents = versionEvents.slice(-5).reverse();
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm leading-6 text-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold text-slate-950">{heading}</div>
        <span className="rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
          {count.replace('{count}', new Intl.NumberFormat(language).format(learningEvents.length))}
        </span>
      </div>
      {legacySource ? (
        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2 py-2 text-xs text-amber-900">
          {migrated.replace('{source}', () => legacySource)}
        </div>
      ) : null}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase text-slate-500">{learning}</div>
          {latestLearning.length ? latestLearning.map((event) => (
            <div key={`${event.run_id || 'run'}-${event.candidate_version_id || event.created_at}`} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-900">{humanizeLearningTrigger(event.trigger_type, language)}</span>
                <span className="text-slate-500">{event.candidate_version_number ? `v${event.candidate_version_number}` : humanizeVersionState(event.activation_state, language)}</span>
              </div>
              <div className="mt-1 line-clamp-2 text-slate-600">{event.feedback || saved}</div>
              <div className="mt-1 text-[11px] text-slate-400">{formatVersionDate(event.created_at || '', language)}</div>
            </div>
          )) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
              {noLearning}
            </div>
          )}
        </div>
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase text-slate-500">{history}</div>
          {latestVersionEvents.length ? latestVersionEvents.map((event) => (
            <div key={`${event.action || 'event'}-${event.created_at || event.active_version_id}`} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-900">{humanizeVersionAction(event.action, language)}</span>
                <span className="text-slate-500">{event.active_version_number ? `v${event.active_version_number}` : ''}</span>
              </div>
              <div className="mt-1 line-clamp-2 text-slate-600">{event.reason || versionEvent}</div>
              <div className="mt-1 text-[11px] text-slate-400">{formatVersionDate(event.created_at || '', language)}</div>
            </div>
          )) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
              {noEvents}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
