import type { Language } from './LanguageContext.logic';

export function localizedCalendarDate(language: Language, value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return new Intl.DateTimeFormat(language, {
    calendar: 'gregory',
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(date);
}
