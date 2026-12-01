import type { Language } from './LanguageContext.logic';

export const publicOfferTabsCopy: Record<Language, readonly [audit: string, recommendations: string]> = {
  ru: ['Аудит карточки', 'Рекомендации и контент-план'],
  en: ['Listing audit', 'Recommendations and content plan'],
  es: ['Auditoría de la ficha', 'Recomendaciones y plan de contenidos'],
  fr: ['Audit de la fiche', 'Recommandations et plan de contenu'],
  de: ['Profilanalyse', 'Empfehlungen und Redaktionsplan'],
  kk: ['Бизнес карточкасын талдау', 'Ұсыныстар мен контент жоспары'],
  tr: ['İşletme profili analizi', 'Öneriler ve içerik planı'],
  el: ['Έλεγχος καταχώρισης', 'Προτάσεις και πλάνο περιεχομένου'],
  ar: ['تدقيق ملف النشاط التجاري', 'التوصيات وخطة المحتوى'],
  ha: ['Binciken bayanan kasuwanci', 'Shawarwari da tsarin wallafa bayanai'],
  hy: ['Բիզնեսի էջի ստուգում', 'Առաջարկներ և բովանդակության պլան'],
  th: ['ตรวจโปรไฟล์ธุรกิจ', 'คำแนะนำและแผนเนื้อหา'],
};
