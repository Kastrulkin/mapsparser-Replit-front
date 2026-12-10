import type { FinanceThreshold, FinanceValue } from '@/features/telegram/types';
import type { Language } from './LanguageContext.logic';
import { financeThresholdMetricLabel } from './financeThresholdCopy';
import { localizedNumberFormat } from './localizedNumberFormat';

const targetLabels: Record<Language, string> = {
  ru: 'Целевое значение', en: 'Target', es: 'Objetivo', fr: 'Objectif', de: 'Zielwert',
  el: 'Στόχος', tr: 'Hedef', ar: 'القيمة المستهدفة', th: 'เป้าหมาย',
  hy: 'Նպատակային արժեք', ha: 'Manufa', kk: 'Мақсатты мән',
};

function numericValue(value: FinanceValue): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export function financeRecommendationMetric(
  language: Language,
  key: string | null | undefined,
  kpis: Record<string, FinanceValue>,
  thresholds: Record<string, FinanceThreshold> | undefined,
) {
  if (language === 'ru' || !key) return undefined;
  const threshold = thresholds?.[key];
  const value = numericValue(kpis[key]);
  if (!threshold || value === undefined) return undefined;

  const percent = threshold.unit === '%';
  const formatter = localizedNumberFormat(language, {
    maximumFractionDigits: 2,
    style: percent ? 'percent' : 'decimal',
  });
  const format = (amount: number) => formatter.format(percent ? amount / 100 : amount);
  const min = numericValue(threshold.green_min);
  const max = numericValue(threshold.green_max);
  const target = min !== undefined && max !== undefined ? `${format(min)}–${format(max)}`
    : min !== undefined ? `≥ ${format(min)}`
    : max !== undefined ? `≤ ${format(max)}`
    : undefined;

  return { label: financeThresholdMetricLabel(language, key), value: format(value), targetLabel: targetLabels[language], target };
}
