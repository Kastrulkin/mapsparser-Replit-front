import { automationBillingCopy } from '@/i18n/automationBillingCopy';
import type { Language } from '@/i18n/LanguageContext.logic';
import type { AgentBillingBreakdownItem, AgentUnifiedBillingLedger } from './types';

export const formatCredits = (credits: number, language: Language) => {
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 20 }).format(credits);
  return `${number} ${automationBillingCopy[language][10]}`;
};

export const formatBillingEstimateSummary = (ledger?: AgentUnifiedBillingLedger, language: Language = 'ru') => {
  const credits = Number(ledger?.summary?.estimated_credits || 0);
  return credits ? formatCredits(credits, language) : automationBillingCopy[language][8];
};

export const formatBillingActualSummary = (ledger?: AgentUnifiedBillingLedger, language: Language = 'ru') => {
  const credits = Number(ledger?.summary?.actual_credits || 0);
  return credits ? formatCredits(credits, language) : automationBillingCopy[language][9];
};

export const formatBillingEstimateValue = (item: AgentBillingBreakdownItem, language: Language = 'ru') =>
  formatCredits(Number(item.estimated_credits || 0), language);

export const formatBillingActualValue = (item: AgentBillingBreakdownItem, language: Language = 'ru') =>
  formatCredits(Number(item.actual_credits || item.charged_credits || 0), language);

export const billingItemLabel = (key: string | undefined, language: Language) => {
  const [, , , , , , , , , , , creation, preview, run, external, chat] = automationBillingCopy[language];
  return new Map([
    ['agent_creation', creation], ['preview_run', preview], ['production_run', run],
    ['external_action', external], ['operator_chat', chat],
  ]).get(key || '');
};
