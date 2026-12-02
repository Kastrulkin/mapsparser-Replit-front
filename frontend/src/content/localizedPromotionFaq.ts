import type { Language } from "../i18n/LanguageContext.logic";
import { publicPartnersFaq } from "../i18n/publicPartnersFaq";
import { publicCreatorsFaq } from "../i18n/publicCreatorsFaq";
import { publicMapsFaq } from "../i18n/publicMapsFaq";
import { publicLandingFaq } from "../i18n/publicLandingFaq";
import { publicFaqPageCopy } from "../i18n/publicFaqPageCopy";
import { publicMenuDetails } from "../i18n/publicMenuCopy";
import { promotionFaqGroups } from "./promotionContent";

export function localizedPromotionFaq(language: Language) {
  const [,,,,, start, access, prices] = publicFaqPageCopy[language];
  const [maps, bloggers, partners] = publicMenuDetails[language];
  const groupTitles = new Map(Object.entries({ start, access, pricing: prices, maps, bloggers, partners }));
  const english = language !== 'ru';
  const sharedQuestions = language === 'ru' || language === 'en'
    ? undefined
    : publicLandingFaq[language].map(([question, answer]) => ({ question, answer }));
  const commonGroups = { start: sharedQuestions?.slice(0, 2), access: sharedQuestions?.slice(2, 4), pricing: sharedQuestions?.slice(4) };
  const serviceFaqs = new Map<string, Record<Exclude<Language, 'ru' | 'en'>, ReadonlyArray<readonly [string, string]>>>([
    ['maps', publicMapsFaq],
    ['bloggers', publicCreatorsFaq],
    ['partners', publicPartnersFaq],
  ]);
  return promotionFaqGroups(english).map(group => {
    const { id } = group;
    const common = id === 'start' || id === 'access' || id === 'pricing';
    const serviceFaq = serviceFaqs.get(id);
    const serviceQuestions = language === 'ru' || language === 'en'
      ? undefined
      : serviceFaq?.[language].map(([question, answer]) => ({ question, answer }));
    return {
      ...group,
      title: groupTitles.get(id) ?? group.title,
      questions: (common ? commonGroups[id] : undefined) ?? serviceQuestions ?? group.questions,
    };
  });
}
