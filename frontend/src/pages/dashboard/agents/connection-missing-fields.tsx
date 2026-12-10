import { useContext } from 'react';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { formatMissingConnectionFields } from '@/i18n/automationConnectionFieldsCopy';

export const ConnectionMissingFields = ({ fields = [], className }: { fields?: readonly string[]; className?: string }) => {
  const language = useContext(LanguageContext)?.language || 'ru';
  const label = formatMissingConnectionFields(fields, language);
  return label ? <span className={className}>{label}</span> : null;
};
