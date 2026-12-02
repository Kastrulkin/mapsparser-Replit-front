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

export const creatorOfferExamples: Record<Language, readonly [
  title: string, service: string, category: string, benefit: string, condition: string,
  district: string, metro: string, topics: string, formats: string,
]> = {
  ru: ['Например, стрижка за новых клиентов', 'Детская стрижка', 'Семейные услуги', 'Бесплатная стрижка', 'Если придут 3 новых клиента', 'Название района', 'Название станции', 'семья, дети, места', 'пост, сторис, видео'],
  en: ['e.g. A haircut for customer referrals', 'Children’s haircut', 'Family services', 'Complimentary haircut', 'Refer 3 new customers', 'District name', 'Station name', 'family, children, local places', 'post, story, video'],
  es: ['P. ej., un corte de pelo por recomendar el negocio', 'Corte de pelo infantil', 'Servicios para familias', 'Corte de pelo gratis', 'Recomendar el negocio a 3 clientes nuevos', 'Nombre del barrio', 'Nombre de la estación', 'familia, niños, lugares cercanos', 'publicación, historia, vídeo'],
  fr: ['Ex. une coupe offerte pour des recommandations', 'Coupe enfant', 'Services aux familles', 'Coupe offerte', 'Amener 3 nouveaux clients', 'Nom du quartier', 'Nom de la station', 'famille, enfants, adresses locales', 'publication, story, vidéo'],
  de: ['Z. B. ein Haarschnitt für Kundenempfehlungen', 'Kinderhaarschnitt', 'Angebote für Familien', 'Kostenloser Haarschnitt', '3 neue Kunden vermitteln', 'Name des Stadtteils', 'Name der Station', 'Familie, Kinder, Orte in der Nähe', 'Beitrag, Story, Video'],
  el: ['Π.χ. κούρεμα για συστάσεις πελατών', 'Παιδικό κούρεμα', 'Υπηρεσίες για οικογένειες', 'Δωρεάν κούρεμα', 'Να φέρει 3 νέους πελάτες', 'Όνομα γειτονιάς', 'Όνομα σταθμού', 'οικογένεια, παιδιά, μέρη στη γειτονιά', 'ανάρτηση, story, βίντεο'],
  tr: ['Örn. müşteri yönlendirme karşılığında saç kesimi', 'Çocuk saç kesimi', 'Ailelere yönelik hizmetler', 'Ücretsiz saç kesimi', '3 yeni müşteri yönlendirme', 'Semt adı', 'İstasyon adı', 'aile, çocuklar, yakın yerler', 'gönderi, hikâye, video'],
  ar: ['مثال: قص شعر مقابل إحالة عملاء جدد', 'قص شعر للأطفال', 'خدمات للعائلات', 'قص شعر مجانًا', 'إحالة ٣ عملاء جدد', 'اسم الحي', 'اسم المحطة', 'العائلة، الأطفال، أماكن قريبة', 'منشور، قصة، فيديو'],
  th: ['เช่น ตัดผมฟรีเมื่อแนะนำลูกค้าใหม่', 'ตัดผมเด็ก', 'บริการสำหรับครอบครัว', 'ตัดผมฟรี', 'แนะนำลูกค้าใหม่ 3 คน', 'ชื่อย่าน', 'ชื่อสถานี', 'ครอบครัว เด็ก สถานที่ใกล้เคียง', 'โพสต์ สตอรี่ วิดีโอ'],
  hy: ['Օրինակ՝ սանրվածք նոր հաճախորդներ բերելու դիմաց', 'Մանկական սանրվածք', 'Ընտանեկան ծառայություններ', 'Անվճար սանրվածք', 'Բերել 3 նոր հաճախորդ', 'Թաղամասի անունը', 'Կայարանի անունը', 'ընտանիք, երեխաներ, մոտակա վայրեր', 'գրառում, սթորի, տեսանյութ'],
  ha: ['Misali: aski idan an kawo sababbin kwastomomi', 'Askin yara', 'Sabis na iyali', 'Aski kyauta', 'Kawo sababbin kwastomomi 3', 'Sunan unguwa', 'Sunan tasha', 'iyali, yara, wuraren kusa', 'wallafa, stori, bidiyo'],
  kk: ['Мысалы, жаңа клиент әкелгені үшін шаш қию', 'Балалардың шашын қию', 'Отбасылық қызметтер', 'Тегін шаш қию', '3 жаңа клиент әкелу', 'Аудан атауы', 'Бекет атауы', 'отбасы, балалар, маңайдағы орындар', 'жазба, сторис, видео'],
};
