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
