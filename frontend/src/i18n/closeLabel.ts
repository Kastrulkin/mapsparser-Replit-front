import { useContext } from 'react';
import { LanguageContext, type Language } from './LanguageContext.logic';

const closeLabels: Record<Language, string> = {
  ru: 'Закрыть',
  en: 'Close',
  es: 'Cerrar',
  fr: 'Fermer',
  de: 'Schließen',
  kk: 'Жабу',
  tr: 'Kapat',
  el: 'Κλείσιμο',
  ar: 'إغلاق',
  ha: 'Rufe',
  hy: 'Փակել',
  th: 'ปิด',
};

export function useCloseLabel() {
  const language = useContext(LanguageContext)?.language ?? 'en';
  return closeLabels[language];
}
