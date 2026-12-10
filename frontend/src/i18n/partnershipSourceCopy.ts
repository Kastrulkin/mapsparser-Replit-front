import type { Language } from './LanguageContext.logic';
import { partnershipIntakeMapCopy } from './partnershipIntakeMapCopy';

type SourceCopy = readonly [
  document: string, manual: string, noSource: string, documentImport: string,
  manualAddition: string, mapSearch: string, noProvider: string, filtered: string,
];

export const partnershipSourceCopy: Record<Language, SourceCopy> = {
  ru: ['Документ', 'Ручной ввод', 'Источник не указан', 'Импорт из документа', 'Добавлено вручную', 'Поиск на картах', 'Провайдер не указан', 'Показаны компании из лучшего источника: {source}'],
  en: ['Document', 'Manual entry', 'Source not specified', 'Imported from a document', 'Added manually', 'Map search', 'Provider not specified', 'Showing companies from the top source: {source}'],
  es: ['Documento', 'Entrada manual', 'Fuente sin indicar', 'Importado desde un documento', 'Añadido manualmente', 'Búsqueda en mapas', 'Proveedor sin indicar', 'Empresas de la mejor fuente: {source}'],
  fr: ['Document', 'Saisie manuelle', 'Source non indiquée', 'Importé depuis un document', 'Ajouté manuellement', 'Recherche sur la carte', 'Fournisseur non indiqué', 'Entreprises de la meilleure source : {source}'],
  de: ['Dokument', 'Manuelle Eingabe', 'Keine Quelle angegeben', 'Aus einem Dokument importiert', 'Manuell hinzugefügt', 'Kartensuche', 'Kein Anbieter angegeben', 'Unternehmen aus der besten Quelle: {source}'],
  el: ['Έγγραφο', 'Χειροκίνητη εισαγωγή', 'Δεν δηλώθηκε πηγή', 'Εισαγωγή από έγγραφο', 'Προστέθηκε χειροκίνητα', 'Αναζήτηση στον χάρτη', 'Δεν δηλώθηκε πάροχος', 'Επιχειρήσεις από την καλύτερη πηγή: {source}'],
  tr: ['Belge', 'Elle giriş', 'Kaynak belirtilmedi', 'Belgeden içe aktarıldı', 'Elle eklendi', 'Haritada arama', 'Sağlayıcı belirtilmedi', 'En iyi kaynaktan gelen şirketler: {source}'],
  ar: ['مستند', 'إدخال يدوي', 'المصدر غير محدد', 'استيراد من مستند', 'أُضيف يدويًا', 'بحث على الخرائط', 'المزوّد غير محدد', 'عرض الشركات من أفضل مصدر: {source}'],
  th: ['เอกสาร', 'กรอกเอง', 'ไม่ระบุแหล่งที่มา', 'นำเข้าจากเอกสาร', 'เพิ่มด้วยตนเอง', 'ค้นหาบนแผนที่', 'ไม่ระบุผู้ให้บริการ', 'แสดงบริษัทจากแหล่งที่ดีที่สุด: {source}'],
  ha: ['Takarda', 'Shigar da hannu', 'Ba a bayyana tushe ba', 'An shigo daga takarda', 'An ƙara da hannu', 'Bincike a taswira', 'Ba a bayyana mai samarwa ba', 'Kamfanoni daga mafi kyawun tushe: {source}'],
  hy: ['Փաստաթուղթ', 'Ձեռքով մուտքագրում', 'Աղբյուրը նշված չէ', 'Ներմուծված է փաստաթղթից', 'Ավելացված է ձեռքով', 'Որոնում քարտեզում', 'Մատակարարը նշված չէ', 'Ցուցադրվում են լավագույն աղբյուրի ընկերությունները՝ {source}'],
  kk: ['Құжат', 'Қолмен енгізу', 'Дереккөз көрсетілмеген', 'Құжаттан импортталған', 'Қолмен қосылған', 'Картадан іздеу', 'Провайдер көрсетілмеген', 'Үздік дереккөзден табылған компаниялар: {source}'],
};

export function partnershipSourceLabel(language: Language, kind?: string, provider?: string): string {
  const [document, manual, noSource, documentImport, manualAddition, mapSearch, noProvider] = partnershipSourceCopy[language];
  const yandex = partnershipIntakeMapCopy[language][3];
  const rawKind = String(kind || '').trim();
  const rawProvider = String(provider || '').trim();
  const normalizedKind = rawKind.toLowerCase();
  const normalizedProvider = rawProvider.toLowerCase();
  const kindLabel = normalizedKind.includes('yandex') ? yandex
    : normalizedKind.includes('2gis') ? (language === 'ru' ? '2ГИС' : '2GIS')
    : normalizedKind.includes('google_doc') ? document
    : normalizedKind === 'google_maps' ? 'Google Maps'
    : normalizedKind.includes('manual') ? manual
    : rawKind || noSource;
  const providerLabel = normalizedProvider.includes('google_doc') ? documentImport
    : normalizedProvider.includes('manual') ? manualAddition
    : ['yandex', '2gis', 'google_maps'].some(map => normalizedProvider.includes(map)) ? mapSearch
    : rawProvider || noProvider;
  return `${kindLabel} · ${providerLabel}`;
}
