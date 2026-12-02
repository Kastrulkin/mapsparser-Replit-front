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

export const cardServiceListCopy: Record<Language, readonly [title: string, review: string, open: string]> = {
  ru: ['Очередь услуг', 'Выберите услугу для проверки', 'Выберите услугу, чтобы открыть редактор'],
  en: ['Services', 'Choose a service to review', 'Select a service to open the editor'],
  es: ['Servicios', 'Elige un servicio para revisarlo', 'Selecciona un servicio para abrir el editor'],
  fr: ['Services', 'Choisissez un service à vérifier', 'Sélectionnez un service pour ouvrir l’éditeur'],
  de: ['Leistungen', 'Wählen Sie eine Leistung zur Prüfung aus', 'Wählen Sie eine Leistung aus, um den Editor zu öffnen'],
  el: ['Υπηρεσίες', 'Επιλέξτε υπηρεσία για έλεγχο', 'Επιλέξτε υπηρεσία για να την επεξεργαστείτε'],
  tr: ['Hizmetler', 'İncelemek için bir hizmet seçin', 'Düzenleyiciyi açmak için bir hizmet seçin'],
  ar: ['الخدمات', 'اختر خدمة لمراجعتها', 'اختر خدمة لفتح محرّرها'],
  th: ['รายการบริการ', 'เลือกบริการที่ต้องการตรวจสอบ', 'เลือกบริการเพื่อเปิดหน้าต่างแก้ไข'],
  hy: ['Ծառայություններ', 'Ընտրեք ծառայությունը՝ այն ստուգելու համար', 'Ընտրեք ծառայությունը՝ խմբագրիչը բացելու համար'],
  ha: ['Hidimomi', 'Zaɓi hidimar da za ka duba', 'Zaɓi hidima don buɗe wurin gyarawa'],
  kk: ['Қызметтер тізімі', 'Тексеретін қызметті таңдаңыз', 'Өңдеу терезесін ашу үшін қызметті таңдаңыз'],
};
