import type { Language } from './LanguageContext.logic';

export const creatorCatalogLabels: Record<Language, readonly [
  preview: string, catalog: string, creator: string, audience: string, description: string,
  topics: string, terms: string, price: string, evidence: string, actions: string,
]> = {
  ru: ['Превью каталога инфлюенсеров', 'Каталог инфлюенсеров', 'Автор', 'Аудитория', 'Описание', 'Темы и площадки', 'Условия', 'Стоимость', 'Подтверждение', 'Действия'],
  en: ['Creator catalog preview', 'Creator catalog', 'Creator', 'Audience', 'Description', 'Topics and platforms', 'Terms', 'Price', 'Evidence', 'Actions'],
  es: ['Vista previa del catálogo de creadores', 'Catálogo de creadores', 'Creador', 'Audiencia', 'Descripción', 'Temas y plataformas', 'Condiciones', 'Precio', 'Fuentes', 'Acciones'],
  fr: ['Aperçu du catalogue de créateurs', 'Catalogue de créateurs', 'Créateur', 'Audience', 'Description', 'Thèmes et plateformes', 'Conditions', 'Tarif', 'Sources', 'Actions'],
  de: ['Vorschau des Creator-Katalogs', 'Creator-Katalog', 'Creator', 'Publikum', 'Beschreibung', 'Themen und Plattformen', 'Konditionen', 'Preis', 'Belege', 'Aktionen'],
  el: ['Προεπισκόπηση καταλόγου δημιουργών', 'Κατάλογος δημιουργών', 'Δημιουργός', 'Κοινό', 'Περιγραφή', 'Θέματα και πλατφόρμες', 'Όροι', 'Κόστος', 'Πηγές', 'Ενέργειες'],
  tr: ['İçerik üreticisi kataloğu önizlemesi', 'İçerik üreticisi kataloğu', 'İçerik üreticisi', 'Kitle', 'Açıklama', 'Konular ve platformlar', 'Koşullar', 'Ücret', 'Kaynaklar', 'İşlemler'],
  ar: ['معاينة دليل صنّاع المحتوى', 'دليل صنّاع المحتوى', 'صانع المحتوى', 'الجمهور', 'الوصف', 'المواضيع والمنصات', 'الشروط', 'السعر', 'المصادر', 'الإجراءات'],
  th: ['ตัวอย่างรายชื่อครีเอเตอร์', 'รายชื่อครีเอเตอร์', 'ครีเอเตอร์', 'กลุ่มผู้ติดตาม', 'รายละเอียด', 'หัวข้อและแพลตฟอร์ม', 'เงื่อนไข', 'ค่าบริการ', 'แหล่งอ้างอิง', 'การดำเนินการ'],
  hy: ['Բովանդակություն ստեղծողների կատալոգի նախադիտում', 'Բովանդակություն ստեղծողների կատալոգ', 'Հեղինակ', 'Լսարան', 'Նկարագրություն', 'Թեմաներ և հարթակներ', 'Պայմաններ', 'Արժեք', 'Աղբյուրներ', 'Գործողություններ'],
  ha: ['Samfurin kundin masu ƙirƙirar abun ciki', 'Kundin masu ƙirƙirar abun ciki', 'Mai ƙirƙirar abun ciki', 'Masu bibiyar sa', 'Bayani', 'Batutuwa da dandamali', 'Sharuɗɗa', 'Farashi', 'Madogara', 'Ayyuka'],
  kk: ['Авторлар каталогының алдын ала көрінісі', 'Авторлар каталогы', 'Автор', 'Аудитория', 'Сипаттама', 'Тақырыптар мен платформалар', 'Шарттар', 'Бағасы', 'Дереккөздер', 'Әрекеттер'],
};
