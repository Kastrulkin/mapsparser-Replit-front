import { RecommendedProviderRouteNote } from './builder_setup';
import { AgentConnectionPlanPanel } from './connections';
import { buildConfidenceFacts } from './results';
import { AgentApprovalDecisionPanel, ActivationGateDecisionCard, AgentBillingBreakdownPanel, AgentConfidencePanel, AgentFourAnswerStrip, AgentProductCockpit, AgentSettingsHub } from './detail';
import { automationCategoryLabel } from '@/i18n/automationDetailCopy';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AgentRunObservabilityPanel, AgentRunReviewPanel, CompiledPreviewSimulationPanel, DomainRequestItem, GenericRunProgress, HumanPayloadView, HumanResultView, JournalEntryCard, OpenClawPreviewActionPlanPanel, PreviewRunSummaryPanel } from './runs';
import { AgentIntegrationsPanel, AgentSourcesList, DatahubCatalogList, LearningHistoryPanel, VersionSummary } from './workspace';
import type { AgentRunObservability } from './types';

type DomainRequest = NonNullable<NonNullable<AgentRunObservability['domain_requests']>['items']>[number];

const renderSheetRequest = (applyState: string) => {
  const item: DomainRequest = {
    kind: 'sheet_operation_request',
    title: 'Обновить таблицу заявок',
    summary: 'Подтверждённая запись в Google Sheets',
    approval_state: 'approved',
    apply_state: applyState,
  };
  render(
    <DomainRequestItem
      item={item}
      runId="run-sheet-1"
      actionLoading={false}
      onApplyFinanceRequests={() => undefined}
    />,
  );
};

describe('Google Sheets domain request presentation', () => {
  it.each([
    ['provider_request_queued', 'Ожидает записи'],
    ['provider_executing', 'Запись выполняется'],
    ['provider_reconciliation_required', 'Результат требует сверки'],
    ['approval_invalid', 'Подтверждение недействительно'],
  ])('shows %s instead of the prior approval state', (applyState, expectedStatus) => {
    renderSheetRequest(applyState);

    expect(screen.getByText(expectedStatus)).toBeInTheDocument();
    expect(screen.queryByText('Подтверждено')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('explains that an uncertain write may have happened', () => {
    renderSheetRequest('provider_reconciliation_required');

    expect(screen.getByText('Данные могли уже записаться. Проверьте таблицу.')).toBeInTheDocument();
  });

  it('does not describe an unknown effect as a safe completed preview', () => {
    render(<CompiledPreviewSimulationPanel steps={[]} safePreview externalActionsPerformed={false} externalActionsUncertain />);
    expect(screen.getByText('результат внешнего действия не подтверждён')).toBeInTheDocument();
    expect(screen.queryByText('внешних действий не было')).not.toBeInTheDocument();
  });
});

it('shows localized automation stages before journal details arrive', () => {
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <GenericRunProgress category="documents" review={{ has_run: true, run_status: 'waiting_approval' }} activeRun={null} pendingApproval={null} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Progreso de la ejecución')).toBeVisible();
  expect(screen.getByText('Datos de entrada')).toBeVisible();
  expect(screen.getByText('Aprobación')).toBeVisible();
  expect(screen.getByText('A la espera de una decisión')).toBeVisible();
  expect(screen.queryByText('Результат появится после запуска.')).not.toBeInTheDocument();
});

it('localizes journal labels and preserves the source value', () => {
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <JournalEntryCard entry={{ kind: 'input', title: 'Проверка входных данных', summary: 'Агент получил задачу и источники.', details: [{ label: 'Источники', value: 'Informe mensual' }] }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Datos de entrada')).toBeVisible();
  expect(screen.getByText('Fuentes')).toBeVisible();
  expect(screen.getByText('Informe mensual')).toBeVisible();
  expect(screen.getByText('Comprobación de datos de entrada')).toBeVisible();
  expect(screen.getByText('Se recibieron la tarea y las fuentes.')).toBeVisible();
  expect(screen.getByText('Registro técnico')).toBeVisible();
});

it('localizes prepared email labels without changing the result text', () => {
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <HumanPayloadView payload={{ provenance: ['CRM'], result: { body: 'Hola, equipo', subject: 'Resumen' } }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Fuentes: CRM')).toBeVisible();
  expect(screen.getByText('Correo preparado')).toBeVisible();
  expect(screen.getByText('Asunto: Resumen')).toBeVisible();
  expect(screen.getByText('Hola, equipo')).toBeVisible();
});

it('explains the review requirement and blocked result in Arabic', () => {
  render(
    <LanguageContext.Provider value={{ language: 'ar', t: en, setLanguage: vi.fn() }}>
      <HumanResultView resultState="blocked" result={{ message: 'مسودة', risks: ['تحتاج إلى مراجعة'], manual_review_reason: 'تأكيد الموعد' }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('النتيجة جاهزة. الخطوة التالية بانتظار قرارك.')).toBeVisible();
  expect(screen.getByText('راجع قبل الاستخدام')).toBeVisible();
  expect(screen.getByText('المخاطر')).toBeVisible();
  expect(screen.getByText('مسودة')).toBeVisible();
});

it.each([
  [false, 'Borrador de Telegram listo para revisar', 'Abrir borrador'],
  [true, 'Mensaje enviado a Telegram', 'Abrir mensaje'],
])('localizes Telegram results with external dispatch set to %s', (sent, title, link) => {
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <HumanResultView result={{ provider: 'telegram', message: 'Hola', url: 'https://t.me/example', external_dispatch_performed: sent }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText(title)).toBeVisible();
  expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', 'https://t.me/example');
});

it('uses the localized warning when preview reports an external action', () => {
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <PreviewRunSummaryPanel
        summary={{ is_preview: true, preflight_ready: false, completed_steps: ['test'], external_actions_performed: true, headline: 'Русский заголовок' }}
        runInput={{ external_side_effects_allowed: false }}
      />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Resultados de la prueba')).toBeVisible();
  expect(screen.getAllByText('Revisa las acciones externas')).toHaveLength(3);
  expect(screen.queryByText('Sin acciones externas')).not.toBeInTheDocument();
  expect(screen.getByText('Faltan conexiones')).toBeInTheDocument();
  expect(screen.getByText('Pasos completados: 1')).toBeInTheDocument();
});

it('opens the approval from the localized next-step action', () => {
  const onNextStepAction = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <PreviewRunSummaryPanel
        summary={{ is_preview: true, pending_approvals: [{ status: 'pending' }] }}
        runInput={{ external_side_effects_allowed: false }}
        onNextStepAction={onNextStepAction}
      />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Decisión: Pendiente')).toBeInTheDocument();
  expect(screen.getByText('El resultado aparecerá cuando esté listo.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Revisar decisiones' }));
  expect(onNextStepAction).toHaveBeenCalledWith('review_approvals');
});

it('shows the approval requirement and counts in the Spanish action plan', () => {
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <OpenClawPreviewActionPlanPanel actions={[{ requires_approval: true }]}
        approvalGate={{ pending_approvals_count: 1, waiting_actions_count: 2 }}
        policyEnvelope={{ approval_owner: 'LocalOS' }} safePreview />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Plan de acciones externas')).toBeVisible();
  expect(screen.getByText('Requiere una decisión')).toBeVisible();
  expect(screen.getByText('Aprobaciones: 1 · Acciones: 2')).toBeVisible();
});

it('shows the journal setup and its empty state in Spanish', () => {
  const noop = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: noop }}>
      <AgentRunReviewPanel review={null} latestVersionNumber={3} feedbackText="" feedbackTrigger=""
        feedbackVersionNotice={null} actionLoading={false}
        onFeedbackTextChange={noop} onFeedbackTriggerChange={noop} onSubmitFeedback={noop}
        onActivateFeedbackVersion={noop} onRollbackFeedbackVersion={noop} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Registro de ejecución')).toBeVisible();
  expect(screen.getByText(/La siguiente ejecución usará la versión v3/)).toBeVisible();
  expect(screen.getByText('Resultado:')).toBeVisible();
  expect(screen.getByText('El registro aparecerá tras la ejecución')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Resultado rechazado' }));
  expect(noop).toHaveBeenCalledWith('approval_rejected');
  expect(screen.getByRole('button', { name: 'Guardar comentario' })).toBeDisabled();
});


it('localizes source details and the empty state without rewriting a file name', () => {
  const language: Language = 'es';
  const context = { language, t: en, setLanguage: vi.fn() };
  const { rerender } = render(
    <LanguageContext.Provider value={context}>
      <AgentSourcesList sources={[{ id: 'file-1', file_name: 'Отчёт.pdf', source_type: 'file', extraction_state: 'needs_text_export', file_size_bytes: 2048 }]} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Отчёт.pdf')).toBeVisible();
  expect(screen.getByText('Archivo · hay que extraer el texto · 2 KB')).toBeVisible();
  rerender(
    <LanguageContext.Provider value={context}>
      <AgentSourcesList sources={[]} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Añade texto, un archivo o una fuente de LocalOS.')).toBeVisible();
});


it('localizes the catalog and connects a stock source by its original key', () => {
  const language: Language = 'kk';
  const context = { language, t: en, setLanguage: vi.fn() };
  const onConnect = vi.fn();
  const { rerender } = render(
    <LanguageContext.Provider value={context}>
      <DatahubCatalogList catalog={[{ key: 'services', title: 'Услуги', description: 'Текущий список услуг', state: 'available', available_count: 2 }]} actionLoading={false} onConnect={onConnect} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Қызметтер')).toBeVisible();
  expect(screen.getByText('Қазіргі қызметтер мен бағалар.')).toBeVisible();
  expect(screen.getByText('Әзірге ешбір дереккөз қосылмаған.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Қосу' }));
  expect(onConnect).toHaveBeenCalledWith('services');
  rerender(
    <LanguageContext.Provider value={context}>
      <DatahubCatalogList catalog={[]} actionLoading={false} onConnect={onConnect} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Дереккөздерін көру үшін тапсырманы таңдаңыз.')).toBeVisible();
});


it('displays French version history and keeps actions tied to the original version ID', () => {
  const onActivateVersion = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'fr', t: en, setLanguage: vi.fn() }}>
      <VersionSummary versions={[{ id: 'candidate', version_number: 2, created_at: '2026-12-10T12:00:00Z', diff_from_previous: { summary: 'Изменено: Формат результата, Ручной контроль.', changed_fields: ['output_schema', 'approval_policy'] } }]} latestVersionNumber={2} activeVersionId="" onActivateVersion={onActivateVersion} onRollbackVersion={vi.fn()} onStartVersionRun={vi.fn()} />
      <LearningHistoryPanel learningEvents={[{ trigger_type: 'manual_edit', feedback: 'Note originale' }]} versionEvents={[{ action: 'rollback' }]} legacyMigration={{}} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Aucune version active')).toBeVisible();
  expect(screen.getByText('Ces paramètres ont changé.')).toBeVisible();
  expect(screen.getByText('Format du résultat')).toBeVisible();
  expect(screen.getByText('Règles de validation')).toBeVisible();
  expect(screen.getByText(/^Créée le /)).toBeVisible();
  expect(screen.getByText('Retouche manuelle du texte')).toBeVisible();
  expect(screen.getByText('Note originale')).toBeVisible();
  expect(screen.getByText('Version restaurée')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Activer' }));
  expect(onActivateVersion).toHaveBeenCalledWith('candidate');
});

it.each([
  ['candidate', 'Las ejecuciones seguirán usando la versión actual'],
  ['active', 'Las próximas ejecuciones usarán la nueva versión.'],
  ['rolled_back', 'Las próximas ejecuciones usarán la versión restaurada.'],
])('explains which version runs next when the notice is %s', (activation_state, message) => {
  const noop = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: noop }}>
      <AgentRunReviewPanel review={null} latestVersionNumber={3} feedbackText="" feedbackTrigger=""
        feedbackVersionNotice={{ version_id: 'v4', previous_version_id: 'v3', version_number: 4, activation_state, feedback: 'Comentario del usuario' }}
        actionLoading={false} onFeedbackTextChange={noop} onFeedbackTriggerChange={noop} onSubmitFeedback={noop}
        onActivateFeedbackVersion={noop} onRollbackFeedbackVersion={noop} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText((text) => text.includes(message))).toBeVisible();
  expect(screen.getByText(/Comentario del usuario/)).toBeVisible();
});


it.each([
  ['hy', 'Կապեր', 'Քարտեզներ'],
  ['kk', 'Қосылымдар', 'Карталар'],
] satisfies Array<[Language, string, string]>)('opens connections from extra settings in %s', (language, button, maps) => {
  const onOpenConnections = vi.fn();
  render(
    <LanguageContext.Provider value={{ language, t: en, setLanguage: vi.fn() }}>
      <AgentSettingsHub showAdvancedTools onOpenConnections={onOpenConnections} onOpenVoice={vi.fn()} onOpenAdvanced={vi.fn()} />
    </LanguageContext.Provider>,
  );
  expect(automationCategoryLabel('local_seo', language)).toBe(maps);
  fireEvent.click(screen.getByRole('button', { name: button }));
  expect(onOpenConnections).toHaveBeenCalledOnce();
});


it('shows all four readiness labels in Thai', () => {
  render(
    <LanguageContext.Provider value={{ language: 'th', t: en, setLanguage: vi.fn() }}>
      <AgentFourAnswerStrip task="LocalOS" ready="พร้อมทดสอบ" missing="ทดสอบโดยไม่ส่งข้อมูล"
        lastRun="ยังไม่เคยเริ่มงาน" readyTone="default" missingTone="warning" />
    </LanguageContext.Provider>,
  );
  for (const label of ['ทำอะไร', 'ความพร้อม', 'ยังขาดอะไร', 'การทำงานล่าสุด']) {
    expect(screen.getByText(label)).toBeVisible();
  }
});


it('shows and runs the appropriate action as a French automation becomes testable', () => {
  const onOpenConnections = vi.fn();
  const onStartRun = vi.fn();
  const noop = vi.fn();
  const renderCockpit = (connectorsReady: boolean) => (
    <LanguageContext.Provider value={{ language: 'fr', t: en, setLanguage: noop }}>
      <AgentProductCockpit blueprint={{ id: 'test', business_id: 'test', name: 'LocalOS', category: 'custom', status: 'draft' }}
        preview={null} connectorsReady={connectorsReady} compiledReady previewReady={false} activationVersionId=""
        needsApproval={false} actionLoading={false} onOpenConnections={onOpenConnections}
        onOpenLogic={noop} onOpenResults={noop} onStartRun={onStartRun} onActivateVersion={noop} />
    </LanguageContext.Provider>
  );
  const { rerender } = render(renderCockpit(false));
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir les connexions' }));
  expect(onOpenConnections).toHaveBeenCalledOnce();
  expect(onStartRun).not.toHaveBeenCalled();
  rerender(renderCockpit(true));
  fireEvent.click(screen.getByRole('button', { name: 'Lancer un test' }));
  expect(onStartRun).toHaveBeenCalledOnce();
});


it('distinguishes completed checks from missing results in German', () => {
  const facts = buildConfidenceFacts({
    compiled_validation: { ready: true },
    approval_policy_status: { ready: false },
  }, [], 'de');
  render(
    <LanguageContext.Provider value={{ language: 'de', t: en, setLanguage: vi.fn() }}>
      <AgentConfidencePanel facts={facts} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Prüfungen vor der Ausführung')).toBeVisible();
  expect(screen.getByText('Ablauf geprüft')).toBeVisible();
  expect(screen.getByText('Kein Prüfergebnis verfügbar: Verbindungen')).toBeVisible();
  expect(screen.getByText('Manuelle Freigabe hinzufügen')).toBeVisible();
  expect(screen.queryByText('Verbindungen geprüft')).not.toBeInTheDocument();
});


it('explains scheduling blockers in Spanish while retaining the diagnostic detail', () => {
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <ActivationGateDecisionCard gate={{
        can_activate: false,
        next_step: 'fix_compiled_workflow',
        human_blockers: [{ type: 'schedule', message: 'Укажите расписание.' }],
      }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Preparación para la activación')).toBeVisible();
  expect(screen.getByText('Indica la hora de ejecución y la zona horaria.')).toBeVisible();
  expect(screen.getByText('Detalles de la comprobación')).toBeVisible();
  expect(screen.getByText('Укажите расписание.')).not.toBeVisible();
});


it('opens the correct connection from the Kazakh plan', () => {
  const configure = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'kk', t: en, setLanguage: vi.fn() }}>
      <AgentConnectionPlanPanel connectionPlan={{ items: [{
        key: 'sheet', title: 'Google Sheets', provider: 'google_sheets', action: 'complete_config',
        primary_label: 'Заполните недостающие поля', why_blocked: 'Укажите таблицу.', missing_config: ['spreadsheet_id', 'sheet_name'],
      }] }} onConfigureBinding={configure} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Қосылымдар жоспары')).toBeVisible();
  expect(screen.getByText('Жетіспейтін өрістерді толтырыңыз')).toBeVisible();
  expect(screen.getByText(/кесте идентификаторы.*парақ атауы/)).toBeVisible();
  expect(screen.getByText('Укажите таблицу.')).not.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Google Sheets сервисін баптау' }));
  expect(configure).toHaveBeenCalledWith('sheet');
});


it('translates a saved manual route recommendation in English', () => {
  render(
    <LanguageContext.Provider value={{ language: 'en', t: en, setLanguage: vi.fn() }}>
      <RecommendedProviderRouteNote route={{ provider: 'manual', state: 'manual', label: 'Ручной режим' }}
        reason="Ручной режим оставит результат на проверке до действия человека." />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Recommended method')).toBeVisible();
  expect(screen.getByText('In manual mode, the result waits for review before any external action.')).toBeVisible();
  expect(screen.queryByText(/Ручной режим/)).not.toBeInTheDocument();
});


it.each([
  ['google_sheets', 'Tabellenlink oder ID', 'Speichern und zum Test'],
  ['browser_use', 'Seiten-URLs', 'Für diesen Schritt speichern'],
  ['telegram', 'Bot-Modus', 'Für diesen Schritt speichern'],
  ['whatsapp', 'Kanalmodus', 'Für diesen Schritt speichern'],
  ['maton', 'Maton-Schlüssel', 'Für diesen Schritt speichern'],
])('saves the %s connection from the German form', (provider, field, button) => {
  const noop = vi.fn();
  const save = vi.fn();
  const changeSpreadsheet = vi.fn();
  const selectConnection = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'de', t: en, setLanguage: noop }}>
      <AgentIntegrationsPanel integrations={[]} availableIntegrations={[]} providerCatalog={[]} authOptions={[{ id: 'saved-maton-key', source: 'maton', display_name: 'Maton' }]}
        bindingStatus={[{ key: 'sheet', provider, capability: provider === 'google_sheets' ? 'google_sheets.read_rows' : undefined, status: 'missing', answer_config: provider === 'google_sheets' ? { sheet_name: 'Operations' } : undefined }]}
        connectionPlan={null} selectedBindingKey="sheet" sheetSpreadsheetId="existing-id" sheetName="Sheet1"
        sheetAuthRef="" sheetDailyCap="50" browserTargetUrls="https://example.com" browserDailyCap="" telegramBotMode="business_bot"
        telegramDailyCap="" whatsappChannelMode="whatsapp_business" whatsappDailyCap="" matonAuthRef="saved-maton-key" matonChannel=""
        matonDailyCap="" processRowValues="" processPreviewMessage="" actionLoading={false}
        onSheetSpreadsheetIdChange={changeSpreadsheet} onSheetNameChange={noop} onSheetAuthRefChange={noop}
        onSheetDailyCapChange={noop} onBrowserTargetUrlsChange={noop} onBrowserDailyCapChange={noop}
        onTelegramBotModeChange={noop} onTelegramDailyCapChange={noop} onWhatsappChannelModeChange={noop}
        onWhatsappDailyCapChange={noop} onMatonAuthRefChange={noop} onMatonChannelChange={noop}
        onMatonDailyCapChange={noop} onProcessRowValuesChange={noop} onProcessPreviewMessageChange={noop}
        onSaveSheetIntegration={save} onSaveBrowserUseIntegration={save} onSaveTelegramIntegration={save}
        onSaveWhatsappIntegration={save} onSaveMatonIntegration={save} onChooseProviderRoute={noop}
        onAttachExistingIntegration={noop} onSelectBinding={selectConnection} onSaveCustomProcess={noop}
        onRunCustomProcessPreview={noop} onPreviewRun={noop} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Quellen und Kanäle')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Test starten' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Verbindungen öffnen' }));
  expect(selectConnection).toHaveBeenCalledWith('sheet');
  expect(screen.getByLabelText(field)).toBeVisible();
  if (provider === 'google_sheets') {
    fireEvent.click(screen.getByText('Weitere Verbindungen'));
    expect(screen.getAllByText('Datenquelle · Google Sheets · Zeilen lesen').length).toBeGreaterThan(0);
    expect(screen.getByText(/Tabellenblatt: Operations/)).toBeVisible();
    expect(screen.getByLabelText('Tabellenblatt')).toHaveValue('Sheet1');
    fireEvent.change(screen.getByLabelText(field), { target: { value: 'new-id' } });
    expect(changeSpreadsheet).toHaveBeenCalledWith('new-id');
  }
  fireEvent.click(screen.getByRole('button', { name: button }));
  expect(save).toHaveBeenCalledOnce();
});


it('shows the French billing labels and preserves the estimate and actual values', () => {
  render(
    <LanguageContext.Provider value={{ language: 'fr', t: en, setLanguage: vi.fn() }}>
      <AgentBillingBreakdownPanel metrics={{ unified_billing_ledger: {
        summary: { estimated_credits: 2.5, actual_credits: 1.5 },
        items: [{ key: 'preview_run', label: 'Пробный запуск', estimated_credits: 2.5, charged_credits: 1.5 }],
      } }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Exécution de test')).toBeVisible();
  expect(screen.getByText('Estimation 2,5 cr.')).toBeVisible();
  expect(screen.getByText('Débité 1,5 cr.')).toBeVisible();
  expect(screen.queryByText('Пробный запуск')).not.toBeInTheDocument();
});


it('localizes estimates and charges in a single Spanish run', () => {
  const noop = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: noop }}>
      <AgentRunObservabilityPanel run={{
        id: 'run', blueprint_id: 'agent', status: 'completed',
        observability: {
          recovery_actions: [{ code: 'create_fixed_agent_version', label: 'Use run feedback to create a corrected blueprint version.' }],
          delivery_status: { state: 'delivery_attention', attempts_success: 1, attempts_total: 2 },
          source_result_chain: { source_step_present: true, provider_connected: true, provider_read_attempted: true, result_generated: true, blocker_code: 'SOURCE_NOT_VERIFIED' },
          unified_billing_ledger: {
          summary: { estimated_credits: 2.5, actual_credits: 1.5 },
          items: [{ key: 'preview_run', label: 'Пробный запуск', estimated_credits: 2.5, charged_credits: 1.5 }],
        } },
      }} actionLoading={false} onPreviewNextStepAction={noop} onActivateVersion={noop} onApplyFinanceRequests={noop} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Registro de acciones')).toBeVisible();
  expect(screen.getAllByText('Aún no hay registros')[0]).toBeVisible();
  expect(screen.getByRole('button', { name: 'Descargar informe para soporte' })).toBeVisible();
  expect(screen.getByText('Deja un comentario sobre esta ejecución para preparar una versión corregida.')).toBeVisible();
  expect(screen.getByText('Revisar entrega')).toBeVisible();
  expect(screen.getByText('Intentos correctos: 1 de 2')).toBeVisible();
  expect(screen.getByText('Vínculo sin verificar')).toBeVisible();
  expect(screen.getByText('SOURCE_NOT_VERIFIED')).toBeVisible();
  expect(screen.getByText('Ejecución de prueba')).toBeVisible();
  expect(screen.getByText('Estimación 2,5 cr. · Cobrado 1,5 cr.')).toBeVisible();
  expect(screen.queryByText('Пробный запуск')).not.toBeInTheDocument();
});

it('shows all finance row counts while requiring an explicit apply action', () => {
  const apply = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'fr', t: en, setLanguage: vi.fn() }}>
      <DomainRequestItem item={{
        kind: 'finance_transaction_request', title: 'Finance transaction import', apply_state: 'apply_ready',
        why_waiting: 'Human approved. Apply will write prepared transactions to LocalOS Finance.',
        summary: '18 finance rows prepared · 3 need review · 1 errors',
        can_apply: true, proposal_count: 18, rows_imported: 14, rows_skipped: 3, rows_failed: 1,
      }} runId="finance-run" actionLoading={false} onApplyFinanceRequests={apply} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText('Import d’opérations financières')).toBeVisible();
  expect(screen.getByText('Préparées 18 · À vérifier 3 · Erreurs 1')).toBeVisible();
  expect(screen.getByText(/L’import est validé\. Appliquez-le/)).toBeVisible();
  for (const label of ['Préparées', 'Importées', 'Ignorées', 'En échec']) {
    expect(screen.getByText(label)).toBeVisible();
  }
  expect(screen.getByText('1')).toBeVisible();
  expect(apply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Appliquer aux finances' }));
  expect(apply).toHaveBeenCalledWith('finance-run');
});

it('clarifies that an approved Sheets request in the queue has not started a write', () => {
  const noop = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: noop }}>
      <DomainRequestItem item={{
        kind: 'sheet_operation_request', approval_state: 'approved', apply_state: 'provider_request_queued',
        why_waiting: 'Human approved; controlled Google Sheets provider request is queued. No spreadsheet write has run yet.',
        summary: 'append_row -> Clientes activos',
        row_values: ['Cliente registrado'],
      }} runId="sheets-run" actionLoading={false} onApplyFinanceRequests={noop} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText(/La solicitud aprobada está en cola\. La escritura aún no ha comenzado\./)).toBeVisible();
  expect(screen.getByText('Escribir filas · Clientes activos')).toBeVisible();
  expect(screen.getByText(/Cliente registrado/)).toBeVisible();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});


it('makes the two external sending decisions explicit in Spanish', () => {
  const approve = vi.fn();
  const reject = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'es', t: en, setLanguage: vi.fn() }}>
      <AgentApprovalDecisionPanel approval={{
        id: 'review', approval_type: 'external_delivery', status: 'pending',
        title: 'Campaña de diciembre', payload_json: { draft_text: 'Mensaje preparado' },
      }} actionLoading={false} onApprove={approve} onReject={reject} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByRole('heading', { name: '¿Permitir el envío?' })).toBeVisible();
  expect(screen.getByText('Borrador o resultado')).toBeVisible();
  expect(screen.getByText('Mensaje preparado')).toBeVisible();
  expect(approve).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'No enviar' }));
  expect(reject).toHaveBeenCalledOnce();
  expect(approve).not.toHaveBeenCalled();
});
