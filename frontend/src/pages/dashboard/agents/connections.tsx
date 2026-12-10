import { ConnectionMissingFields } from './connection-missing-fields';
import { useContext } from 'react';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { automationConnectionsCopy } from '@/i18n/automationConnectionsCopy';
import { agentPolicyFacts, connectionActionTone, localizedProviderRouteName, localizedProviderRouteState, providerActionLabel, providerRouteTone } from './connections.logic';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
	humanizeMeta,
	humanizeStatus,
	statusTone
} from './model';
import {
	bindingActionHint,
	connectorLabel,
	userFacingAgentTechText
} from './normalization';
import type {
	AgentConnectionPlan,
	AgentExternalAuthOption,
	AgentIntegration,
	AgentIntegrationBindingStatus,
	AgentIntegrationCatalogItem,
	AgentPostCreateHandoff,
	AgentProviderRoute
} from './types';

import {
	RecommendedProviderRouteNote
} from './builder_setup';
import {
	AgentIntegrationsPanel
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

export const AgentConnectionsPanel = ({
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
  onSelectConnectionBinding,
  onSaveCustomProcess,
  onRunCustomProcessPreview,
  onPreviewRun,
}: {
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
  onSelectConnectionBinding: (bindingKey: string) => void;
  onSaveCustomProcess: () => void;
  onRunCustomProcessPreview: () => void;
  onPreviewRun: () => void;
}) => (
  <div className="space-y-4">
    {postCreateHandoff?.status === 'needs_connections' ? (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
        <div className="font-semibold">{userFacingAgentTechText(postCreateHandoff.title || 'Остались подключения')}</div>
        <div className="mt-1">{userFacingAgentTechText(postCreateHandoff.description || 'Заполните обязательные подключения, затем проверьте агента на примере.')}</div>
        {postCreateHandoff.missing_bindings?.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {postCreateHandoff.missing_bindings.slice(0, 4).map((binding) => (
              <span key={binding.key || binding.provider} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-amber-900 ring-1 ring-amber-200">
                {connectorLabel(binding.provider)}<ConnectionMissingFields fields={binding.missing_config} className="block" />
              </span>
            ))}
          </div>
        ) : null}
      </div>
    ) : null}
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
      <div className="text-sm font-semibold text-slate-950">Подключения агента</div>
          <div className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
	        Настройте один следующий доступ. После сохранения LocalOS покажет тест без внешних действий.
      </div>
    </div>
    <AgentIntegrationsPanel
      integrations={agentIntegrations}
      availableIntegrations={availableAgentIntegrations}
      providerCatalog={agentIntegrationCatalog}
      authOptions={agentExternalAuthOptions}
      bindingStatus={agentBindingStatus}
      connectionPlan={agentConnectionPlan}
      selectedBindingKey={selectedConnectionBindingKey}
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
      onSelectBinding={onSelectConnectionBinding}
      onSaveCustomProcess={onSaveCustomProcess}
      onRunCustomProcessPreview={onRunCustomProcessPreview}
      onPreviewRun={onPreviewRun}
    />
    <details className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold text-slate-950">Технические детали</summary>
      <div className="mt-3">
        <AgentConnectionPlanPanel
          connectionPlan={agentConnectionPlan}
          availableIntegrations={availableAgentIntegrations}
          actionLoading={actionLoading}
          onAttachExistingIntegration={onAttachExistingIntegration}
          onConfigureBinding={onSelectConnectionBinding}
          onChooseProviderRoute={onChooseProviderRoute}
        />
      </div>
    </details>
  </div>
);

export const AgentConnectionPlanPanel = ({
  connectionPlan,
  compact = false,
  availableIntegrations = [],
  actionLoading = false,
  onAttachExistingIntegration,
  onConfigureBinding,
  onChooseProviderRoute,
}: {
  connectionPlan: AgentConnectionPlan | null;
  compact?: boolean;
  availableIntegrations?: AgentIntegration[];
  actionLoading?: boolean;
  onAttachExistingIntegration?: (integration: AgentIntegration, bindingKey?: string) => void;
  onConfigureBinding?: (bindingKey: string) => void;
  onChooseProviderRoute?: (bindingKey: string, route: AgentProviderRoute) => void;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const [heading, incomplete, complete, count, ready, native, route, existing, fields, connect, planned, review,
    details, use, configure, more] = automationConnectionsCopy[language];
  const numbers = new Intl.NumberFormat(language);
  const actionLabels = new Map([
    ['ready', ready], ['native_ready', native], ['choose_route', route], ['choose_existing', existing],
    ['complete_config', fields], ['connect_required', connect], ['planned_provider', planned],
  ]);
  const items = Array.isArray(connectionPlan?.items) ? connectionPlan.items : [];
  if (!items.length) {
    return null;
  }
  const missingCount = typeof connectionPlan?.missing_count === 'number'
    ? connectionPlan.missing_count
    : items.filter((item) => !['ready', 'native_ready'].includes(item.action || '')).length;
  return (
    <div className={cn(compact ? 'mt-3 rounded-xl border px-3 py-3' : 'rounded-2xl border px-4 py-4', missingCount ? 'border-amber-200 bg-amber-50/70' : 'border-emerald-200 bg-emerald-50/70')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-950">{heading}</div>
          <div className="mt-1 text-xs leading-5 text-slate-600">
            {missingCount ? incomplete : complete}
          </div>
        </div>
        <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium ring-1', missingCount ? 'bg-white text-amber-800 ring-amber-200' : 'bg-white text-emerald-800 ring-emerald-200')}>
          {missingCount ? count.replace('{count}', numbers.format(missingCount)) : ready}
        </span>
      </div>
      <div className={cn('mt-3 grid gap-2', compact ? 'sm:grid-cols-1' : 'lg:grid-cols-2')}>
        {(compact ? items.slice(0, 3) : items).map((item) => {
          const matchingExisting = (item.existing_integrations || [])
            .map((summary) => availableIntegrations.find((integration) => integration.id === summary.id))
            .filter((integration) => Boolean(integration));
          return (
          <div key={item.key || item.provider || item.title} className="rounded-xl bg-white px-3 py-3 text-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-slate-950">{item.title || connectorLabel(item.provider)}</div>
                {language === 'ru' ? <div className="mt-1 text-xs leading-5 text-slate-500">
                  {userFacingAgentTechText(humanizeMeta(item.capability || item.trigger || item.direction || item.provider || 'binding'))}
                </div> : null}
              </div>
              <span className={cn('max-w-full break-words rounded-full px-2 py-0.5 text-xs font-medium ring-1', connectionActionTone(item.action || ''))}>
                {actionLabels.get(item.action || '') || review}
              </span>
            </div>
            <ConnectionMissingFields fields={item.missing_config} className="mt-2 block break-words text-xs leading-5 text-amber-800" />
            <details className="mt-2 text-xs" open={language === 'ru' ? true : undefined}>
              <summary className="cursor-pointer">{details}</summary>
              <div className="mt-2 text-xs leading-5 text-slate-600">{userFacingAgentTechText(item.route_summary || item.explanation || bindingActionHint({ key: item.key || '', provider: item.provider || '', status: item.binding_status || '' }))}</div>
              {item.why_blocked && item.action !== 'ready' && item.action !== 'native_ready' ? (
                <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-xs leading-5 text-amber-900 ring-1 ring-amber-100">
                    {userFacingAgentTechText(item.why_blocked)}
                </div>
              ) : null}
              {item.policy_summary ? (
                <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs leading-5 text-slate-700 ring-1 ring-slate-100">
                    {userFacingAgentTechText(item.policy_summary)}
                </div>
              ) : null}
              {agentPolicyFacts(item).length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {agentPolicyFacts(item).map((fact) => (
                    <span key={`${item.key}-${fact}`} className="rounded-full bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                      {userFacingAgentTechText(humanizeMeta(fact))}
                    </span>
                  ))}
                </div>
              ) : null}
            </details>
            {item.provider_routes?.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {item.provider_routes.slice(0, 5).map((route) => (
                  <ProviderActionPill
                    key={`${item.key}-${route.provider}-${route.role}`}
                    route={route}
                    disabled={actionLoading || !item.key}
                    onChoose={compact ? undefined : onChooseProviderRoute ? () => onChooseProviderRoute(item.key || '', route) : undefined}
                  />
                ))}
              </div>
            ) : null}
            <RecommendedProviderRouteNote
              route={item.recommended_route}
              reason={item.recommended_route_reason}
            />
            {item.existing_integrations?.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {item.existing_integrations.slice(0, 3).map((integration) => (
                  <span key={integration.id || integration.display_name} className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 ring-1 ring-sky-100">
                    {integration.display_name || connectorLabel(integration.provider)}
                  </span>
                ))}
              </div>
            ) : null}
            {!compact && item.action === 'choose_existing' && matchingExisting.length && onAttachExistingIntegration ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {matchingExisting.slice(0, 3).map((integration) => integration ? (
                  <Button
                    key={integration.id}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAttachExistingIntegration(integration, item.key || '')}
                    disabled={actionLoading}
                  >
                    {use.replace('{service}', () => integration.display_name || connectorLabel(integration.provider))}
                  </Button>
                ) : null)}
              </div>
            ) : null}
            {!compact && item.action !== 'ready' && item.action !== 'native_ready' && onConfigureBinding ? (
              <div className="mt-2">
                <Button
                  type="button"
                  size="sm"
                  variant={item.action === 'choose_existing' ? 'outline' : 'default'}
                  onClick={() => onConfigureBinding(item.key || '')}
                  disabled={actionLoading || !item.key}
                >
                  {(language === 'ru' && userFacingAgentTechText(item.setup_cta?.label)) || configure.replace('{service}', () => connectorLabel(item.provider))}
                </Button>
              </div>
            ) : null}
            {item.provider_paths?.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {item.provider_paths.slice(0, 4).map((path) => (
                  <span key={`${path.provider}-${path.status}`} className="rounded-full bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200">
                    {language === 'ru' ? userFacingAgentTechText(path.label || connectorLabel(path.provider)) : localizedProviderRouteName(path.provider, language)}
                    {' · '}{localizedProviderRouteState(path.status || '', language)}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          );
        })}
      </div>
      {compact && items.length > 3 ? (
        <div className="mt-2 text-[11px] leading-4 text-slate-500">{more.replace('{count}', numbers.format(items.length - 3))}</div>
      ) : null}
    </div>
  );
};

export const ProviderActionPill = ({
  route,
  onChoose,
  disabled = false,
}: {
  route?: AgentProviderRoute | null;
  onChoose?: () => void;
  disabled?: boolean;
}) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const choose = automationConnectionsCopy[language][19];
  if (!route) {
    return null;
  }
  const state = route.state || route.status || '';
  const canChoose = Boolean(onChoose && ['openclaw', 'maton', 'manual'].includes(route.provider || '') && route.provider_action?.available !== false && ['available', 'connected', 'manual'].includes(state));
  const className = cn(
    'rounded-full px-2 py-0.5 text-[11px] font-medium ring-1',
    providerRouteTone(state),
    canChoose ? 'transition hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60' : '',
  );
  const provider = language === 'ru' ? userFacingAgentTechText(route.label || connectorLabel(route.provider)) : localizedProviderRouteName(route.provider, language);
  const action = language === 'ru' ? providerActionLabel(route) : canChoose ? choose : localizedProviderRouteState(state, language);
  const label = [provider, action].join(' · ');
  if (canChoose) {
    return (
      <button type="button" className={className} onClick={onChoose} disabled={disabled}>
        {label}
      </button>
    );
  }
  return (
    <span className={className}>
      {label}
    </span>
  );
};
