import type { Language } from '@/i18n/LanguageContext.logic';

export function localizedNumberFormat(language: Language, options?: Intl.NumberFormatOptions): Pick<Intl.NumberFormat, 'format'> {
    if (language === 'ha' && !Intl.NumberFormat.supportedLocalesOf('ha').length) {
        return new Intl.NumberFormat('en-US', options);
    }
    if (language !== 'hy' || Intl.NumberFormat.supportedLocalesOf('hy').length) {
        return new Intl.NumberFormat(language, options);
    }

    // Armenian uses a decimal comma, groups from five digits, and attaches the percent sign.
    const formatter = new Intl.NumberFormat('es', options);
    return {
        format: value => formatter.formatToParts(value).map(part => {
            if (part.type === 'group') return '\u00a0';
            if (options?.style === 'percent' && part.type === 'literal' && !part.value.trim()) return '';
            return part.value;
        }).join(''),
    };
}
