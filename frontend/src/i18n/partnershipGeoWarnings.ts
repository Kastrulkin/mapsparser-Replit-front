import type { Language } from './LanguageContext.logic';

const copy: Record<Language, readonly [googleUnavailable: string, googleNoResults: string, yandexUnavailable: string, yandexQuery: string]> = {
  ru: ['Поиск в Google Maps сейчас недоступен.', 'Источник Google Maps сейчас не возвращает результаты.', 'Поиск в Яндекс Картах сейчас недоступен.', 'Для поиска в Яндекс Картах укажите категорию или запрос.'],
  en: ['Google Maps search is unavailable right now.', 'The Google Maps source is not returning results right now.', 'Yandex Maps search is unavailable right now.', 'Enter a category or search query to search Yandex Maps.'],
  es: ['La búsqueda en Google Maps no está disponible en este momento.', 'La fuente Google Maps no devuelve resultados en este momento.', 'La búsqueda en Yandex Maps no está disponible en este momento.', 'Introduce una categoría o consulta para buscar en Yandex Maps.'],
  fr: ['La recherche sur Google Maps est momentanément indisponible.', 'La source Google Maps ne renvoie aucun résultat pour le moment.', 'La recherche sur Yandex Maps est momentanément indisponible.', 'Indiquez une catégorie ou une requête pour rechercher sur Yandex Maps.'],
  de: ['Die Suche in Google Maps ist derzeit nicht verfügbar.', 'Die Quelle Google Maps liefert derzeit keine Ergebnisse.', 'Die Suche in Yandex Maps ist derzeit nicht verfügbar.', 'Geben Sie für die Suche in Yandex Maps eine Kategorie oder einen Suchbegriff ein.'],
  el: ['Η αναζήτηση στο Google Maps δεν είναι διαθέσιμη αυτή τη στιγμή.', 'Η πηγή Google Maps δεν επιστρέφει αποτελέσματα αυτή τη στιγμή.', 'Η αναζήτηση στο Yandex Maps δεν είναι διαθέσιμη αυτή τη στιγμή.', 'Εισαγάγετε κατηγορία ή όρο αναζήτησης για το Yandex Maps.'],
  tr: ['Google Haritalar araması şu anda kullanılamıyor.', 'Google Haritalar kaynağı şu anda sonuç döndürmüyor.', 'Yandex Haritalar araması şu anda kullanılamıyor.', 'Yandex Haritalar’da aramak için kategori veya arama terimi girin.'],
  ar: ['البحث في خرائط Google غير متاح حاليًا.', 'لا يعرض مصدر خرائط Google نتائج حاليًا.', 'البحث في خرائط Yandex غير متاح حاليًا.', 'أدخل فئة أو عبارة بحث للبحث في خرائط Yandex.'],
  th: ['ขณะนี้ค้นหาใน Google Maps ไม่ได้', 'ขณะนี้ Google Maps ไม่ส่งผลการค้นหากลับมา', 'ขณะนี้ค้นหาใน Yandex Maps ไม่ได้', 'ระบุหมวดหมู่หรือคำค้นหาเพื่อค้นหาใน Yandex Maps'],
  hy: ['Google Maps-ում որոնումն այժմ հասանելի չէ։', 'Google Maps աղբյուրն այժմ արդյունքներ չի վերադարձնում։', 'Yandex Maps-ում որոնումն այժմ հասանելի չէ։', 'Yandex Maps-ում որոնելու համար նշեք կատեգորիան կամ որոնման բառերը։'],
  ha: ['Binciken Google Maps ba ya samuwa a yanzu.', 'Google Maps ba ya dawo da sakamako a yanzu.', 'Binciken Yandex Maps ba ya samuwa a yanzu.', 'Saka rukuni ko kalmomin bincike don bincika a Yandex Maps.'],
  kk: ['Google Maps іздеуі қазір қолжетімсіз.', 'Google Maps дереккөзі қазір нәтиже қайтармай тұр.', 'Яндекс Карталарда іздеу қазір қолжетімсіз.', 'Яндекс Карталарда іздеу үшін санат немесе сұрау енгізіңіз.'],
};

function localizePartnershipGeoWarning(language: Language, warning: string, fallback: string): string {
  const [googleUnavailable, googleNoResults, yandexUnavailable, yandexQuery] = copy[language];
  switch (warning.trim()) {
    case 'Google geo-search сейчас недоступен: интеграция OpenClaw не настроена на стороне LocalOS.':
      return googleUnavailable;
    case 'Google geo-provider в OpenClaw сейчас работает в режиме provider=none, поэтому результат может быть пустым.':
      return googleNoResults;
    case 'Yandex geo-search недоступен: APIFY_TOKEN не настроен на стороне LocalOS.':
      return yandexUnavailable;
    case 'Для поиска по Яндекс.Картам укажите категорию или поисковый запрос.':
      return yandexQuery;
    default:
      return language === 'ru' ? warning : fallback;
  }
}


export function localizePartnershipGeoWarnings(
  language: Language,
  warnings: unknown,
  legacyWarning: unknown,
  fallback: string,
): string[] {
  const messages = Array.isArray(warnings)
    ? warnings.filter((warning: unknown): warning is string => typeof warning === 'string' && Boolean(warning.trim()))
    : [];
  if (!messages.length && typeof legacyWarning === 'string' && legacyWarning.trim()) {
    messages.push(legacyWarning);
  }
  return [...new Set(messages.map(warning => localizePartnershipGeoWarning(language, warning, fallback)))];
}
