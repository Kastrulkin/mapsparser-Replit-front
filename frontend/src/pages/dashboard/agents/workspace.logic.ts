import { automationVersionDiffCopy } from '@/i18n/automationVersionDiffCopy';
import { humanizeMeta } from './model';
import { automationFeedbackCopy } from '@/i18n/automationFeedbackCopy';
import { automationVersionHistoryCopy } from '@/i18n/automationVersionHistoryCopy';
import type { Language } from '@/i18n/LanguageContext.logic';

export const humanizeLearningTrigger = (trigger: string | undefined, language: Language) => {
  const [, , , , , , , , , , , , edit, rejected, poor, error, comment] = automationFeedbackCopy[language];
  const copy = automationVersionHistoryCopy[language];
  const labels: Record<string, string> = {
    manual_edit: edit, approval_rejected: rejected, bad_outcome: poor,
    runtime_error: error, manual_feedback: comment, run_review: copy[21],
  };
  return trigger && Object.prototype.hasOwnProperty.call(labels, trigger) ? labels[trigger] : trigger || copy[22];
};

export const humanizeVersionAction = (action: string | undefined, language: Language) => {
  const copy = automationVersionHistoryCopy[language];
  const labels: Record<string, string> = {
    created: copy[23], setup_updated: copy[24], activated: copy[25],
    rollback: copy[26], feedback_applied: copy[27], legacy_migration_created: copy[28],
  };
  return action && Object.prototype.hasOwnProperty.call(labels, action) ? labels[action] : action || copy[19];
};

export const humanizeVersionState = (state: string | undefined, language: Language) => {
  const copy = automationVersionHistoryCopy[language];
  const labels: Record<string, string> = {
    candidate: copy[5], active: copy[4], rolled_back: copy[26], archived: copy[29],
  };
  return state && Object.prototype.hasOwnProperty.call(labels, state) ? labels[state] : state || copy[5];
};

export const formatVersionDate = (value: string, language: Language) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const versionDiffFields = (fields: unknown, language: Language) => {
  if (!Array.isArray(fields)) return [];
  const [, , , goal, inputs, steps, voice, actions, approval, output, trigger, mode,
    schedule, sourceSettings, limits, connections] = automationVersionDiffCopy[language];
  const labels = new Map([
    ['goal', goal], ['inputs_schema', inputs], ['steps', steps], ['persona_agent_id', voice],
    ['capability_allowlist', actions], ['approval_policy', approval], ['output_schema', output],
    ['trigger', trigger], ['execution_mode', mode], ['schedule', schedule], ['runtime_config', sourceSettings],
    ['limits', limits], ['required_integration_bindings', connections],
  ]);
  return fields.filter((field): field is string => typeof field === 'string' && Boolean(field))
    .map((field) => ({ field, label: labels.get(field) || humanizeMeta(field) }));
};

export const versionDiffSummary = (summary: unknown, fieldCount: number, language: Language) => {
  const [created, unchanged, updated] = automationVersionDiffCopy[language];
  if (typeof summary !== 'string') return fieldCount ? updated : '';
  if (summary === 'Первая версия агента создана.') return created;
  if (summary === 'Изменений между версиями не найдено.') return unchanged;
  if (fieldCount && summary.startsWith('Изменено: ')) return updated;
  return summary || (fieldCount ? updated : '');
};
