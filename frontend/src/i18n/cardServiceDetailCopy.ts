import type { Language } from './LanguageContext.logic';

export const cardServiceDetailCopy: Record<Language, readonly [
  back: string, duplicates: string, updated: string, noDescription: string, review: string,
]> = {
  ru: ['К услуге', 'Дубликаты', 'Обновлено', 'Описание пока не добавлено.', 'Проверить предложение'],
  en: ['Back to service', 'Duplicates', 'Updated', 'No description yet.', 'Review suggestion'],
  es: ['Volver al servicio', 'Duplicados', 'Actualizado', 'Todavía no hay descripción.', 'Revisar sugerencia'],
  fr: ['Retour au service', 'Doublons', 'Mis à jour', 'Aucune description pour le moment.', 'Vérifier la suggestion'],
  de: ['Zurück zur Leistung', 'Duplikate', 'Aktualisiert', 'Noch keine Beschreibung.', 'Vorschlag prüfen'],
  el: ['Πίσω στην υπηρεσία', 'Διπλότυπα', 'Ενημερώθηκε', 'Δεν υπάρχει ακόμη περιγραφή.', 'Έλεγχος πρότασης'],
  tr: ['Hizmete dön', 'Yinelenen kayıtlar', 'Güncellendi', 'Henüz açıklama yok.', 'Öneriyi incele'],
  ar: ['العودة إلى الخدمة', 'العناصر المكررة', 'آخر تحديث', 'لا يوجد وصف بعد.', 'مراجعة الاقتراح'],
  th: ['กลับไปที่บริการ', 'รายการซ้ำ', 'อัปเดตเมื่อ', 'ยังไม่มีคำอธิบาย', 'ตรวจสอบคำแนะนำ'],
  hy: ['Վերադառնալ ծառայությանը', 'Կրկնօրինակներ', 'Թարմացվել է', 'Նկարագրություն դեռ չկա։', 'Ստուգել առաջարկը'],
  ha: ['Koma ga hidimar', 'Kwafi', 'An sabunta', 'Babu bayani tukuna.', 'Duba shawara'],
  kk: ['Қызметке оралу', 'Қайталанған қызметтер', 'Жаңартылған күні', 'Сипаттама әлі қосылмаған.', 'Ұсынысты тексеру'],
};
