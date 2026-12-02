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

export const cardKeywordScoreCopy: Record<Language, readonly [
  exact: string, normalized: string, close: string, empty: string, found: string, missing: string,
]> = {
  ru: ['точное', 'словоформа', 'близкое', 'Запросы не найдены', 'Найдено {found} из {total}', 'Не хватает'],
  en: ['exact match', 'word form', 'close match', 'No search terms found', 'Found {found} of {total}', 'Missing'],
  es: ['coincidencia exacta', 'variante de la palabra', 'coincidencia aproximada', 'No se encontraron términos', 'Encontrados {found} de {total}', 'Faltan'],
  fr: ['correspondance exacte', 'variante du mot', 'correspondance proche', 'Aucun terme de recherche trouvé', '{found} sur {total} trouvés', 'Manquants'],
  de: ['exakte Übereinstimmung', 'Wortform', 'ähnliche Übereinstimmung', 'Keine Suchbegriffe gefunden', '{found} von {total} gefunden', 'Fehlend'],
  el: ['ακριβής αντιστοίχιση', 'μορφή της λέξης', 'παρόμοια αντιστοίχιση', 'Δεν βρέθηκαν όροι αναζήτησης', 'Βρέθηκαν {found} από {total}', 'Λείπουν'],
  tr: ['tam eşleşme', 'sözcük biçimi', 'yakın eşleşme', 'Arama terimi bulunamadı', '{total} terimin {found} tanesi bulundu', 'Eksik'],
  ar: ['تطابق تام', 'صيغة أخرى للكلمة', 'تطابق قريب', 'لم يُعثر على عبارات بحث', 'تم العثور على {found} من {total}', 'العبارات الناقصة'],
  th: ['ตรงกันทุกคำ', 'รูปคำอื่น', 'ใกล้เคียง', 'ไม่พบคำค้นหา', 'พบ {found} จาก {total} คำ', 'คำที่ขาด'],
  hy: ['Ճշգրիտ համընկնում', 'Բառաձև', 'Մոտ համընկնում', 'Որոնման արտահայտություններ չեն գտնվել', 'Գտնվել է {found}՝ {total}-ից', 'Բացակայում է'],
  ha: ['Daidaito cikakke', 'Wani nau’in kalmar', 'Daidaito na kusa', 'Ba a sami kalmomin bincike ba', 'An sami {found} cikin {total}', 'Waɗanda suka ɓace'],
  kk: ['Дәл сәйкестік', 'Сөздің басқа түрі', 'Жақын сәйкестік', 'Іздеу сұраулары табылмады', '{total} сұраудың {found} табылды', 'Жетіспейтін сұраулар'],
};
