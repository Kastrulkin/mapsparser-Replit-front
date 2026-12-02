import type { Language } from './LanguageContext.logic';

export const creatorOfferFields: Record<Language, readonly [
  title: string, service: string, category: string, reward: string, serviceReward: string,
  moneyReward: string, trigger: string, posts: string, results: string, benefit: string,
  amount: string, currency: string,
]> = {
  ru: ['Название', 'Что продвигаем', 'Категория', 'Что получит автор?', 'Услугу', 'Деньги', 'За что?', 'За публикации', 'За результат', 'Какую услугу получит автор', 'Сумма', 'Валюта'],
  en: ['Offer name', 'Service to promote', 'Category', 'What will the creator receive?', 'A service', 'Payment', 'What earns the reward?', 'Posts', 'Results', 'Service offered to the creator', 'Amount', 'Currency'],
  es: ['Nombre de la propuesta', 'Servicio que promocionarás', 'Categoría', '¿Qué recibirá el creador?', 'Un servicio', 'Un pago', '¿A cambio de qué?', 'Publicaciones', 'Resultados', 'Servicio para el creador', 'Importe', 'Moneda'],
  fr: ['Nom de l’offre', 'Prestation à promouvoir', 'Catégorie', 'Que recevra le créateur ?', 'Une prestation', 'Un paiement', 'En échange de quoi ?', 'Publications', 'Résultats', 'Prestation offerte au créateur', 'Montant', 'Devise'],
  de: ['Name des Angebots', 'Zu bewerbende Leistung', 'Kategorie', 'Was erhält der Creator?', 'Eine Leistung', 'Geld', 'Wofür?', 'Für Beiträge', 'Für Ergebnisse', 'Leistung für den Creator', 'Betrag', 'Währung'],
  el: ['Όνομα πρότασης', 'Υπηρεσία προς προώθηση', 'Κατηγορία', 'Τι θα λάβει ο δημιουργός;', 'Μια υπηρεσία', 'Πληρωμή', 'Με ποιο αντάλλαγμα;', 'Δημοσιεύσεις', 'Αποτελέσματα', 'Υπηρεσία για τον δημιουργό', 'Ποσό', 'Νόμισμα'],
  tr: ['Teklif adı', 'Tanıtılacak hizmet', 'Kategori', 'İçerik üreticisi ne alacak?', 'Hizmet', 'Ödeme', 'Ne karşılığında?', 'Paylaşım karşılığında', 'Sonuç karşılığında', 'İçerik üreticisine sunulan hizmet', 'Tutar', 'Para birimi'],
  ar: ['اسم العرض', 'الخدمة المراد الترويج لها', 'الفئة', 'ماذا سيحصل عليه صانع المحتوى؟', 'خدمة', 'مبلغ مالي', 'مقابل ماذا؟', 'مقابل المنشورات', 'مقابل النتائج', 'الخدمة المقدّمة لصانع المحتوى', 'المبلغ', 'العملة'],
  th: ['ชื่อข้อเสนอ', 'บริการที่ต้องการโปรโมต', 'หมวดหมู่', 'ครีเอเตอร์จะได้รับอะไร', 'บริการ', 'ค่าตอบแทน', 'ให้เมื่อทำอะไร', 'เมื่อเผยแพร่โพสต์', 'เมื่อได้ผลตามเป้า', 'บริการที่มอบให้ครีเอเตอร์', 'จำนวนเงิน', 'สกุลเงิน'],
  hy: ['Առաջարկի անունը', 'Գովազդվող ծառայությունը', 'Կատեգորիա', 'Ի՞նչ կստանա հեղինակը', 'Ծառայություն', 'Վճար', 'Ինչի՞ դիմաց', 'Հրապարակումների դիմաց', 'Արդյունքի դիմաց', 'Հեղինակին առաջարկվող ծառայությունը', 'Գումար', 'Արժույթ'],
  ha: ['Sunan tayin', 'Sabis da za a tallata', 'Rukuni', 'Me mai ƙirƙirar abun ciki zai samu?', 'Sabis', 'Kuɗi', 'A madadin me?', 'Wallafe-wallafe', 'Sakamako', 'Sabis da za a ba mai ƙirƙirar abun ciki', 'Adadi', 'Nau’in kuɗi'],
  kk: ['Ұсыныс атауы', 'Жарнамаланатын қызмет', 'Санат', 'Автор не алады?', 'Қызмет', 'Ақша', 'Не үшін?', 'Жарияланым үшін', 'Нәтиже үшін', 'Авторға ұсынылатын қызмет', 'Сома', 'Валюта'],
};
