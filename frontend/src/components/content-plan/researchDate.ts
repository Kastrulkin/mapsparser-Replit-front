import type { Language } from '@/i18n/LanguageContext.logic';

export function researchDate(value: string, language: Language) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(language, { day: '2-digit', month: '2-digit', year: 'numeric' });
}
