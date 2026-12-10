import { describe, expect, it } from 'vitest';

import type { Language } from './LanguageContext.logic';
import { partnershipIntakeActionCopy } from './partnershipIntakeActionCopy';
import { localizePartnershipGeoWarnings } from './partnershipGeoWarnings';

const googleUnavailable = 'Google geo-search сейчас недоступен: интеграция OpenClaw не настроена на стороне LocalOS.';
const googleNoResults = 'Google geo-provider в OpenClaw сейчас работает в режиме provider=none, поэтому результат может быть пустым.';
const yandexUnavailable = 'Yandex geo-search недоступен: APIFY_TOKEN не настроен на стороне LocalOS.';
const yandexQuery = 'Для поиска по Яндекс.Картам укажите категорию или поисковый запрос.';
const languages: Language[] = ['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'];

describe('map search warnings', () => {
  it.each(languages)('keeps the four distinct explanations in %s', (language) => {
    const fallback = partnershipIntakeActionCopy[language][6];
    const warnings = [googleUnavailable, googleNoResults, yandexUnavailable, yandexQuery];
    const messages = localizePartnershipGeoWarnings(language, [...warnings, yandexQuery, null, ' '], null, fallback);
    expect(messages).toHaveLength(4);
    expect(messages).not.toContain(fallback);
    for (const message of messages) expect(warnings).not.toContain(message);
  });

  it('keeps a legacy warning when the array has no usable entries', () => {
    expect(localizePartnershipGeoWarnings('en', [null, ' '], yandexQuery, 'Fallback'))
      .toEqual(['Enter a category or search query to search Yandex Maps.']);
  });

  it('shows one translated fallback for unrecognized provider warnings', () => {
    expect(localizePartnershipGeoWarnings('en', ['Неизвестная причина', 'Другая причина'], null, 'Fallback'))
      .toEqual(['Fallback']);
  });
});
