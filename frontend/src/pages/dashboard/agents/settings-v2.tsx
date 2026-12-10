import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { automationDataSettingsCopy } from '@/i18n/automationDataSettingsCopy';
import { automationSourcesCopy } from '@/i18n/automationSourcesCopy';
import { automationLaunchCopy } from '@/i18n/automationLaunchCopy';
import { Button } from '@/components/ui/button';
import { DatahubCatalogList, AgentSourcesList, LearningHistoryPanel, VersionSummary, WizardTextArea } from './workspace';
import { getActiveVersionId, getActiveVersionNumber, getAgentVoiceName } from './model';
import { TimezoneSelect } from './timezone-select';
import { allowedExecutionModes, mapAgentKind, type AgentSettingsDraft, type ExecutionSettingsDraft } from './settings-v2.logic';
import type { AgentBlueprint, AgentBlueprintDetails, AgentReview, AgentSourceCatalogItem, AgentWorkspaceMode, AgentConnectionPlan, AgentIntegrationBindingStatus } from './types';

type SettingsScope = {
  selectedBlueprint: AgentBlueprint; blueprintDetails: AgentBlueprintDetails | null; agentReview: AgentReview | null;
  agentConnectionPlan: AgentConnectionPlan | null; agentBindingStatus: AgentIntegrationBindingStatus[];
  sourceCatalog: AgentSourceCatalogItem[]; actionLoading: boolean; error: string | null;
  selectedExecutionMode: ExecutionSettingsDraft['mode']; scheduleTime: string; scheduleTimezone: string;
  setupDataSources: string; setupExtractionRules: string; setupProcessingRules: string; setupOutputFormat: string; setupManualControl: string;
  saveExecutionMode: (draft?: ExecutionSettingsDraft, stayInSettings?: boolean) => Promise<boolean | undefined>;
  saveAgentSetup: (draft?: AgentSettingsDraft) => Promise<boolean | undefined>;
  addInternalSourceByKey: (key: string) => void; addTextSource: () => void; addFileSource: (file?: File | null) => void;
  sourceName: string; sourceText: string; setSourceName: (value: string) => void; setSourceText: (value: string) => void;
  setWorkspaceMode: (mode: AgentWorkspaceMode) => void; showAdvancedAgentTools: boolean;
  startRun: (blueprint: AgentBlueprint, versionId?: string) => void;
  activateVersion: (id: string, action: string) => void; deleteSelectedAgent: () => void;
};
const cardClass = 'space-y-4 rounded-2xl border border-border bg-background p-4 sm:p-5';

export const AgentSettingsPage = ({ scope: s, supportTools, onOpenResult }: { scope: SettingsScope; supportTools: ReactNode; onOpenResult: () => void }) => {
  const { language } = useLanguage();
  const [
    settings, intro, launchTitle, editMode, edit, modeLabel, manual, once, scheduled,
    time, timezoneLabel, preparation, note, saving, save, cancel, saveFailure,
  ] = automationLaunchCopy[language];
  const [
    dataTitle, mapIntro, sourceCount, editSources,
    profile, profileDetails, services, serviceDetails, listings, listingDetails, media, mediaDetails,
    mapNote, openReport, choosePlatform, addSource, localosData, sourceName, sourceContent, sourceExample,
    addText, uploadFile, done, configureConnections, noConnections,
  ] = automationDataSettingsCopy[language];
  const [, textSource, fileSource] = automationSourcesCopy[language];
  const modeNames = { manual, one_off: once, scheduled };
  const root = useRef<HTMLDivElement>(null);
  const kind = mapAgentKind(s.selectedBlueprint);
  const [editing, setEditing] = useState<'launch' | 'data' | 'result' | null>(null);
  const [execution, setExecution] = useState<ExecutionSettingsDraft>({ mode: s.selectedExecutionMode, time: s.scheduleTime, timezone: s.scheduleTimezone });
  const currentSetup = (): AgentSettingsDraft => ({ dataSources: s.setupDataSources, extractionRules: s.setupExtractionRules, processingRules: s.setupProcessingRules, outputFormat: s.setupOutputFormat, manualControl: s.setupManualControl });
  const [draft, setDraft] = useState(currentSetup);
  useEffect(() => {
    if (editing) root.current?.querySelector<HTMLElement>('form input:checked, form textarea, select')?.focus();
  }, [editing]);
  const [saveError, setSaveError] = useState(false);
  const launchButton = useRef<HTMLButtonElement>(null);
  const dataButton = useRef<HTMLButtonElement>(null);
  const resultButton = useRef<HTMLButtonElement>(null);
  const closeEditor = (section: 'launch' | 'data' | 'result') => {
    setEditing(null); setSaveError(false);
    window.requestAnimationFrame(() => (section === 'launch' ? launchButton : section === 'data' ? dataButton : resultButton).current?.focus());
  };
  const [sourceKind, setSourceKind] = useState('localos');
  const latestVersion = getActiveVersionNumber(s.selectedBlueprint, s.blueprintDetails);
  const connectedSources = s.agentReview?.sources || [];
  const hasConnections = Boolean(s.agentConnectionPlan?.items?.length || s.agentBindingStatus?.length);
  const voice = getAgentVoiceName(s.selectedBlueprint, s.blueprintDetails);
  const summaryMode = s.blueprintDetails?.execution_mode || s.selectedBlueprint.execution_mode || s.selectedExecutionMode;
  const executionDirty = execution.mode !== s.selectedExecutionMode || (execution.mode === 'scheduled' && (execution.time !== s.scheduleTime || execution.timezone !== s.scheduleTimezone));
  const errorMessage = saveError ? (s.error || saveFailure) : '';
  return (
    <div ref={root} className="space-y-4" aria-label={`${settings} · ${s.selectedBlueprint.name}`}>
      <header><h2 className="text-xl font-semibold">{settings}</h2><p className="mt-1 text-sm text-muted-foreground">{s.selectedBlueprint.name}. {intro}</p></header>
      <section aria-labelledby="agent-settings-launch" className={cardClass}>
        <div className="flex items-start justify-between gap-3"><div><h3 id="agent-settings-launch" className="font-semibold">{launchTitle}</h3><p className="mt-1 text-sm text-muted-foreground">{modeNames[summaryMode]}{summaryMode === 'scheduled' ? ` · ${s.scheduleTime} · ${s.scheduleTimezone}` : ''}</p></div>
          {editing === null ? <Button ref={launchButton} variant="outline" aria-label={editMode} onClick={() => { setExecution({ mode: s.selectedExecutionMode, time: s.scheduleTime, timezone: s.scheduleTimezone }); setSaveError(false); setEditing('launch'); }}>{edit}</Button> : null}</div>
        {editing === 'launch' ? <form className="space-y-4" onSubmit={async (event) => { event.preventDefault(); if (!executionDirty) { closeEditor('launch'); return; } const saved = await s.saveExecutionMode(execution, true); if (saved) closeEditor('launch'); else setSaveError(true); }}><fieldset disabled={s.actionLoading} className="space-y-4">
          <fieldset disabled={s.actionLoading}><legend className="mb-2 text-sm font-medium">{modeLabel}</legend><div className="flex flex-wrap gap-4">{allowedExecutionModes(s.selectedBlueprint).map((mode) => <label key={mode} className="flex min-h-10 items-center gap-2 text-sm"><input type="radio" name="agent-start-mode" checked={execution.mode === mode} onChange={() => setExecution({ ...execution, mode })} />{modeNames[mode]}</label>)}</div></fieldset>
          {kind === 'preparation' ? <p className="text-sm text-muted-foreground">{preparation}</p> : null}
          {execution.mode === 'scheduled' ? <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">{time}<input autoFocus type="time" required value={execution.time} onChange={(event) => setExecution({ ...execution, time: event.target.value })} className="mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-3" disabled={s.actionLoading} /></label><label className="text-sm">{timezoneLabel}<TimezoneSelect value={execution.timezone} onChange={(timezone) => setExecution({ ...execution, timezone })} className="mt-1" /></label></div> : null}
          <p className="text-sm text-muted-foreground">{note}</p>
          {errorMessage ? <p role="alert" className="text-sm text-destructive">{errorMessage}</p> : null}
          <div className="flex flex-wrap gap-2"><Button type="submit" disabled={s.actionLoading || !executionDirty || !allowedExecutionModes(s.selectedBlueprint).includes(execution.mode)}>{s.actionLoading ? saving : save}</Button><Button type="button" variant="outline" disabled={s.actionLoading} onClick={() => closeEditor('launch')}>{cancel}</Button></div>
        </fieldset></form> : null}
      </section>
      <section aria-labelledby="agent-settings-data" className={cardClass}>
        <div className="flex items-start justify-between gap-3"><div><h3 id="agent-settings-data" className="font-semibold">{dataTitle}</h3><p className="mt-1 text-sm text-muted-foreground">{kind ? mapIntro : sourceCount.replace('{count}', new Intl.NumberFormat(language).format(connectedSources.length))}</p></div>{!kind && editing === null ? <Button ref={dataButton} variant="outline" aria-label={editSources} onClick={() => setEditing('data')}>{edit}</Button> : null}</div>
        {kind ? <><ul className="space-y-2 text-sm"><li><Link className="underline" to="/dashboard/profile">{profile}</Link> — {profileDetails}</li><li><Link className="underline" to="/dashboard/card?tab=services">{services}</Link> — {serviceDetails}</li><li><Link className="underline" to="/dashboard/card">{listings}</Link> — {listingDetails}</li>{kind === 'preparation' ? <li><Link className="underline" to="/dashboard/content?section=media">{media}</Link> — {mediaDetails}</li> : null}</ul><p className="text-sm text-muted-foreground">{mapNote}</p><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={editing !== null} onClick={onOpenResult}>{openReport}</Button><Button variant="outline" disabled={editing !== null} onClick={() => s.setWorkspaceMode('overview')}>{choosePlatform}</Button></div></> : <>
          {editing === 'data' ? <div className="space-y-3"><label className="block text-sm">{addSource}<select autoFocus className="mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-3" value={sourceKind} onChange={(event) => setSourceKind(event.target.value)}><option value="localos">{localosData}</option><option value="text">{textSource}</option><option value="file">{fileSource}</option></select></label>
            {sourceKind === 'localos' ? <DatahubCatalogList catalog={s.sourceCatalog} actionLoading={s.actionLoading} onConnect={s.addInternalSourceByKey} /> : sourceKind === 'text' ? <div className="space-y-3"><label className="block text-sm">{sourceName}<input value={s.sourceName} onChange={(e) => s.setSourceName(e.target.value)} className="mt-1 block min-h-10 w-full rounded-md border border-input px-3" /></label><WizardTextArea label={sourceContent} value={s.sourceText} onChange={s.setSourceText} placeholder={sourceExample} /><Button disabled={s.actionLoading || !s.sourceText.trim()} onClick={s.addTextSource}>{addText}</Button></div> : <label className="block text-sm">{uploadFile}<input type="file" disabled={s.actionLoading} className="mt-2 block max-w-full" onChange={(event) => { s.addFileSource(event.target.files?.[0]); event.target.value = ''; }} /></label>}
            <Button variant="outline" disabled={s.actionLoading} onClick={() => { s.setSourceName(''); s.setSourceText(''); closeEditor('data'); }}>{done}</Button></div> : <AgentSourcesList sources={connectedSources} compact />}
          {hasConnections ? <Button variant="outline" disabled={editing !== null} onClick={() => s.setWorkspaceMode('connections')}>{configureConnections}</Button> : <p className="text-sm text-muted-foreground">{noConnections}</p>}
        </>}
      </section>
      <section aria-labelledby="agent-settings-result" className={cardClass}>
        <div className="flex items-start justify-between gap-3"><div><h3 id="agent-settings-result" className="font-semibold">Результат и согласование</h3><p className="mt-1 text-sm text-muted-foreground">{kind === 'preparation' ? 'Пакет оформления и пошаговый мастер переноса на карты.' : kind === 'check' ? 'Отчёт по площадкам: замечания, источники и ограничения проверки.' : s.setupOutputFormat || 'Формат результата задаётся сценарием агента.'}</p></div>{!kind && editing === null ? <Button ref={resultButton} variant="outline" aria-label="Изменить формат результата" onClick={() => { setDraft(currentSetup()); setSaveError(false); setEditing('result'); }}>Изменить</Button> : null}</div>
        {editing === 'result' ? <form className="space-y-3" onSubmit={async (event) => { event.preventDefault(); const saved = await s.saveAgentSetup(draft); if (saved) closeEditor('result'); else setSaveError(true); }}><fieldset disabled={s.actionLoading} className="space-y-4"><WizardTextArea label="Какой результат подготовить" value={draft.outputFormat} onChange={(outputFormat) => setDraft({ ...draft, outputFormat })} placeholder="Например: список замечаний и следующих действий" /><WizardTextArea label="Где нужен ручной контроль" value={draft.manualControl} onChange={(manualControl) => setDraft({ ...draft, manualControl })} placeholder="Перед внешними действиями" /><p className="text-sm text-muted-foreground">Изменения сохранятся как новая версия. Работающая версия не заменяется автоматически.</p>{errorMessage ? <p role="alert" className="text-sm text-destructive">{errorMessage}</p> : null}<div className="flex gap-2"><Button type="submit" disabled={s.actionLoading}>Сохранить изменения</Button><Button type="button" variant="outline" disabled={s.actionLoading} onClick={() => closeEditor('result')}>Отмена</Button></div></fieldset></form> : <><p className="text-sm">{kind === 'preparation' ? 'Google: название, телефон, сайт, описание и услуги можно отправить через мастер при подключении Google Business и после подтверждения правок. Адрес, часы и фото Google, а также Яндекс и 2ГИС — ручной перенос.' : kind === 'check' ? 'Проверка карточек не публикует изменения. Для оформления используйте отдельного агента первичного оформления.' : s.setupManualControl || 'Внешние действия требуют подтверждения человека.'}</p><p className="text-sm text-muted-foreground">{kind ? 'Пример: площадка → что известно → что уточнить → что сделать. Успешный запуск не означает, что карточка оформлена или визуально проверена.' : 'Подробные правила выполнения доступны во вкладке «Сценарий».'}</p><Button variant="outline" disabled={editing !== null} onClick={onOpenResult}>Открыть последний результат</Button></>}
      </section>
      <details className={cardClass}><summary className="min-h-10 cursor-pointer font-semibold">Дополнительно</summary><div className="space-y-4"><p className="text-sm text-muted-foreground">Версии, история изменений и инструменты поддержки. Обычно менять их не требуется.</p>
        <details><summary className="min-h-10 cursor-pointer text-sm font-medium">Версии и история изменений</summary><div className="space-y-3"><VersionSummary versions={s.blueprintDetails?.versions || []} latestVersionNumber={latestVersion} activeVersionId={getActiveVersionId(s.selectedBlueprint, s.blueprintDetails)} onStartVersionRun={(id) => s.startRun(s.selectedBlueprint, id)} onActivateVersion={(id) => s.activateVersion(id, 'activate')} onRollbackVersion={(id) => s.activateVersion(id, 'rollback')} /><LearningHistoryPanel learningEvents={s.blueprintDetails?.learning_events || []} versionEvents={s.blueprintDetails?.version_events || []} legacyMigration={s.blueprintDetails?.legacy_migration || {}} /></div></details>
        {voice ? <Button variant="outline" onClick={() => s.setWorkspaceMode('voice')}>Голос и стиль: {voice}</Button> : null}
        {s.showAdvancedAgentTools ? <Button variant="outline" onClick={() => s.setWorkspaceMode('advanced')}>Диагностика агента</Button> : null}
        {supportTools}
        <Button variant="outline" className="text-destructive" disabled={s.actionLoading} onClick={s.deleteSelectedAgent}>Архивировать агента</Button>
      </div></details>
    </div>
  );
};
