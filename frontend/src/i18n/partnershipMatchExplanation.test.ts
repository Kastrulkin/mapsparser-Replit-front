import { expect, it } from 'vitest';
import type { Language } from './LanguageContext.logic';
import { localizePartnershipMatchExplanation, localizePartnershipMatchNextAction } from './partnershipMatchExplanation';

const normalized = 'Сопоставлено услуг: ваши 12, партнёра 8. Прямые пересечения: Coffee. Комплементарные направления у партнёра: Круассаны. Итоговый score 75% рассчитан по балансу пересечений и комплементарности.';
const short = 'Сопоставлено услуг: ваши 0, партнёра 8. Итоговый score 40% рассчитан по пересечениям и комплементарности.';
const noOverlap = 'Сопоставлено услуг: ваши 12, партнёра 8. Прямых пересечений по названиям услуг почти нет. Итоговый score 30% рассчитан по балансу пересечений и комплементарности.';

it.each<Language>(['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'])(
  'localizes standard explanations without rewriting business data (%s)',
  language => {
    const detailed = localizePartnershipMatchExplanation(normalized, language);
    expect(detailed).not.toBe(normalized);
    expect(detailed).toContain('Coffee');
    expect(detailed).toContain('Круассаны');
    expect(detailed).not.toContain('{score}');
    expect(localizePartnershipMatchExplanation(short, language)).not.toBe(short);
    expect(localizePartnershipMatchExplanation(noOverlap, language)).not.toBe(noOverlap);
  },
);

it('keeps original notes and translates only known next actions', () => {
  const custom = 'Предложение: дегустация в четверг';
  expect(localizePartnershipMatchExplanation(custom, 'en')).toBe(custom);
  expect(localizePartnershipMatchNextAction(custom, 'en')).toBe(custom);
  expect(localizePartnershipMatchExplanation(short, 'en')).toBe(
    'Services compared: yours 0, partner’s 8. The 40% score accounts for overlapping and complementary services.',
  );
  expect(localizePartnershipMatchNextAction('Заполните и подтвердите профиль отправителя', 'en')).toBe('Complete and confirm the sender profile.');
});
