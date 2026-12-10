import { expect, it } from 'vitest';
import type { Language } from './LanguageContext.logic';
import { partnershipFilterOptions, partnershipPipelineFilterCopy } from './partnershipFilterCopy';

it.each<Language>(['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'])(
  'keeps every partnership filter value stable in %s',
  language => {
    const source = partnershipFilterOptions('ru');
    const localized = partnershipFilterOptions(language);
    for (const key of ['stageOptions', 'bulkStageOptions', 'leadViewOptions', 'channelOptions', 'pilotCohortOptions']) {
      const options = Object.entries(localized).find(([name]) => name === key)?.[1] ?? [];
      const original = Object.entries(source).find(([name]) => name === key)?.[1] ?? [];
      expect(options.map(option => option.value)).toEqual(original.map(option => option.value));
      expect(options.every(option => option.label.trim().length > 0)).toBe(true);
    }
    expect(partnershipPipelineFilterCopy[language]).toHaveLength(9);
    expect(localized.bulkStageOptions.map(option => option.value)).toEqual(source.stageOptions.slice(2).map(option => option.value));
  },
);
