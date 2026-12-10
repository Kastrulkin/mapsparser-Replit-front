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

export const creatorOfferTracking: Record<Language, readonly [
  title: string, hint: string, method: string, creatorCode: string, bookingQuestion: string,
  trackedLink: string, manual: string, days: string, code: string, bookingLink: string,
]> = {
  ru: ['Как подтвердить результат', 'Выберите один способ. Автор увидит его в условиях предложения.', 'Способ учёта', 'Промокод автора', 'Вопрос при записи', 'Отслеживаемая ссылка', 'Ручное подтверждение', 'Период учёта, дни', 'Промокод', 'Ссылка на запись'],
  en: ['How to verify results', 'Choose one method. The creator will see it in the offer terms.', 'Tracking method', 'Creator’s promo code', 'Ask at booking', 'Tracked link', 'Manual confirmation', 'Tracking period (days)', 'Promo code', 'Booking link'],
  es: ['Cómo confirmar los resultados', 'Elige un método. El creador lo verá en las condiciones de la propuesta.', 'Método de seguimiento', 'Código promocional del creador', 'Pregunta al reservar', 'Enlace con seguimiento', 'Confirmación manual', 'Periodo de seguimiento (días)', 'Código promocional', 'Enlace de reserva'],
  fr: ['Comment vérifier les résultats', 'Choisissez une méthode. Le créateur la verra dans les conditions de l’offre.', 'Méthode de suivi', 'Code promo du créateur', 'Question à la réservation', 'Lien avec suivi', 'Confirmation manuelle', 'Période de suivi (jours)', 'Code promo', 'Lien de réservation'],
  de: ['Wie werden Ergebnisse bestätigt?', 'Wählen Sie eine Methode. Sie erscheint in den Angebotsbedingungen für den Creator.', 'Erfassungsmethode', 'Aktionscode des Creators', 'Bei der Buchung nachfragen', 'Tracking-Link', 'Manuelle Bestätigung', 'Erfassungszeitraum (Tage)', 'Aktionscode', 'Buchungslink'],
  el: ['Πώς επιβεβαιώνονται τα αποτελέσματα', 'Επιλέξτε μία μέθοδο. Ο δημιουργός θα τη δει στους όρους της πρότασης.', 'Μέθοδος παρακολούθησης', 'Κωδικός προσφοράς του δημιουργού', 'Ερώτηση κατά την κράτηση', 'Σύνδεσμος παρακολούθησης', 'Μη αυτόματη επιβεβαίωση', 'Περίοδος παρακολούθησης (ημέρες)', 'Κωδικός προσφοράς', 'Σύνδεσμος κράτησης'],
  tr: ['Sonuç nasıl doğrulanır?', 'Bir yöntem seçin. İçerik üreticisi bu yöntemi teklif koşullarında görecek.', 'Takip yöntemi', 'İçerik üreticisinin promosyon kodu', 'Randevu sırasında sorun', 'Takip bağlantısı', 'Elle doğrulama', 'Takip süresi (gün)', 'Promosyon kodu', 'Randevu bağlantısı'],
  ar: ['كيف تتحقّق من النتيجة؟', 'اختر طريقة واحدة. سيطّلع عليها صانع المحتوى في شروط العرض.', 'طريقة التتبّع', 'رمز صانع المحتوى الترويجي', 'سؤال عند الحجز', 'رابط قابل للتتبّع', 'تأكيد يدوي', 'مدة التتبّع بالأيام', 'الرمز الترويجي', 'رابط الحجز'],
  th: ['วิธียืนยันผลลัพธ์', 'เลือกหนึ่งวิธี ครีเอเตอร์จะเห็นวิธีนี้ในเงื่อนไขข้อเสนอ', 'วิธีติดตามผล', 'โค้ดส่วนลดของครีเอเตอร์', 'ถามตอนจอง', 'ลิงก์ติดตามผล', 'ยืนยันด้วยตนเอง', 'ระยะเวลาติดตามผล (วัน)', 'โค้ดส่วนลด', 'ลิงก์จอง'],
  hy: ['Ինչպե՞ս հաստատել արդյունքը', 'Ընտրեք մեկ եղանակ։ Հեղինակը կտեսնի այն առաջարկի պայմաններում։', 'Հաշվառման եղանակը', 'Հեղինակի զեղչի կոդը', 'Հարց ամրագրման պահին', 'Հետևման հղում', 'Ձեռքով հաստատում', 'Հաշվառման ժամկետը (օր)', 'Զեղչի կոդը', 'Ամրագրման հղումը'],
  ha: ['Yadda za a tabbatar da sakamako', 'Zaɓi hanya ɗaya. Mai ƙirƙirar abun ciki zai gan ta a sharuɗɗan tayin.', 'Hanyar bin diddigi', 'Lambar tallar mai ƙirƙira', 'Tambaya lokacin ajiyar lokaci', 'Hanyar haɗin da ake bibiyarta', 'Tabbatarwa da hannu', 'Lokacin bin diddigi (kwanaki)', 'Lambar talla', 'Hanyar haɗin ajiyar lokaci'],
  kk: ['Нәтижені қалай растайсыз?', 'Бір тәсілді таңдаңыз. Автор оны ұсыныс шарттарынан көреді.', 'Есепке алу тәсілі', 'Автордың промокоды', 'Жазылу кезіндегі сұрақ', 'Бақыланатын сілтеме', 'Қолмен растау', 'Есепке алу мерзімі (күн)', 'Промокод', 'Жазылу сілтемесі'],
};

export const creatorOfferRecipients: Record<Language, readonly [
  title: string, eligible: string, active: string, pending: string, shortlisted: string, excluded: string,
]> = {
  ru: ['Кто получит предложение после проверки', 'Подходят', 'С активным кабинетом', 'После активации', 'В подборке', 'Исключены'],
  en: ['Who will receive the offer after review', 'Eligible', 'Active accounts', 'After activation', 'Shortlisted', 'Excluded'],
  es: ['Quién recibirá la propuesta tras la revisión', 'Cumplen los criterios', 'Cuentas activas', 'Tras la activación', 'Seleccionados', 'Excluidos'],
  fr: ['Qui recevra l’offre après vérification', 'Éligibles', 'Comptes actifs', 'Après activation', 'Présélectionnés', 'Écartés'],
  de: ['Wer das Angebot nach der Prüfung erhält', 'Geeignet', 'Aktive Konten', 'Nach Aktivierung', 'Vorgemerkt', 'Ausgeschlossen'],
  el: ['Ποιοι θα λάβουν την πρόταση μετά τον έλεγχο', 'Κατάλληλοι', 'Ενεργοί λογαριασμοί', 'Μετά την ενεργοποίηση', 'Επιλεγμένοι', 'Εξαιρέθηκαν'],
  tr: ['İncelemeden sonra teklifi kimler alacak?', 'Uygun olanlar', 'Etkin hesaplar', 'Hesap etkinleşince', 'Kısa listedekiler', 'Hariç tutulanlar'],
  ar: ['من سيستلم العرض بعد المراجعة؟', 'المؤهّلون', 'الحسابات النشطة', 'بعد التفعيل', 'في القائمة المختصرة', 'المستبعدون'],
  th: ['ใครจะได้รับข้อเสนอหลังตรวจสอบ', 'ตรงเงื่อนไข', 'บัญชีที่ใช้งานอยู่', 'หลังเปิดใช้งานบัญชี', 'อยู่ในรายการคัดเลือก', 'ตัดออกแล้ว'],
  hy: ['Ո՞վ կստանա առաջարկը ստուգումից հետո', 'Համապատասխան', 'Ակտիվ հաշիվներ', 'Ակտիվացումից հետո', 'Ընտրյալներ', 'Բացառվածներ'],
  ha: ['Wa zai karɓi tayin bayan an duba shi?', 'Masu dacewa', 'Asusu masu aiki', 'Bayan kunna asusu', 'Waɗanda aka zaɓa', 'Waɗanda aka cire'],
  kk: ['Тексеруден кейін ұсынысты кім алады?', 'Сәйкес келгендер', 'Белсенді аккаунттар', 'Іске қосылғаннан кейін', 'Іріктелгендер', 'Алып тасталғандар'],
};

const exclusionCodes = ['excluded_for_business', 'creator_paused', 'category_blocked', 'geography_unknown', 'geography_mismatch', 'topic_mismatch', 'barter_unconfirmed', 'format_mismatch', 'brand_safety'] satisfies string[];

const creatorExclusions: Record<Language, readonly [...string[], string]> = {
  ru: ['Исключены компанией', 'Автор взял паузу', 'Автор исключил эту категорию', 'География не подтверждена', 'География не подходит', 'Тематика не подходит', 'Бартер не подтверждён', 'Формат не подходит', 'Профиль заблокирован', 'Другая причина'],
  en: ['Excluded by this business', 'Creator has paused collaborations', 'Creator opted out of this category', 'Location unverified', 'Location doesn’t match', 'Topic doesn’t match', 'Barter unconfirmed', 'Format doesn’t match', 'Profile blocked', 'Other reason'],
  es: ['Excluidos por el negocio', 'El creador pausó las colaboraciones', 'El creador excluyó esta categoría', 'Ubicación sin verificar', 'La ubicación no coincide', 'El tema no coincide', 'Intercambio sin confirmar', 'El formato no coincide', 'Perfil bloqueado', 'Otro motivo'],
  fr: ['Écartés par l’établissement', 'Le créateur a mis ses collaborations en pause', 'Le créateur a exclu cette catégorie', 'Localisation non vérifiée', 'Zone incompatible', 'Thème incompatible', 'Échange non confirmé', 'Format incompatible', 'Profil bloqué', 'Autre motif'],
  de: ['Vom Betrieb ausgeschlossen', 'Creator pausiert Kooperationen', 'Creator hat diese Kategorie ausgeschlossen', 'Ort nicht bestätigt', 'Ort passt nicht', 'Thema passt nicht', 'Tauschgeschäft nicht bestätigt', 'Format passt nicht', 'Profil gesperrt', 'Anderer Grund'],
  el: ['Εξαιρέθηκαν από την επιχείρηση', 'Ο δημιουργός έχει θέσει τις συνεργασίες σε παύση', 'Ο δημιουργός έχει αποκλείσει αυτή την κατηγορία', 'Μη επαληθευμένη τοποθεσία', 'Η τοποθεσία δεν ταιριάζει', 'Το θέμα δεν ταιριάζει', 'Η ανταλλαγή δεν έχει επιβεβαιωθεί', 'Η μορφή δεν ταιριάζει', 'Το προφίλ έχει αποκλειστεί', 'Άλλος λόγος'],
  tr: ['İşletme tarafından hariç tutuldu', 'İçerik üreticisi iş birliklerine ara verdi', 'İçerik üreticisi bu kategoriyi hariç tuttu', 'Konum doğrulanmadı', 'Konum uygun değil', 'Konu uygun değil', 'Takas doğrulanmadı', 'Biçim uygun değil', 'Profil engellendi', 'Diğer neden'],
  ar: ['استبعدها النشاط التجاري', 'أوقف صانع المحتوى التعاون مؤقتًا', 'استبعد صانع المحتوى هذه الفئة', 'الموقع غير موثّق', 'الموقع لا يطابق الشروط', 'الموضوع لا يطابق الشروط', 'المقايضة غير مؤكّدة', 'الصيغة لا تطابق الشروط', 'الملف محظور', 'سبب آخر'],
  th: ['ธุรกิจตัดออก', 'ครีเอเตอร์พักรับงานร่วมกัน', 'ครีเอเตอร์ไม่รับงานหมวดนี้', 'ยังไม่ยืนยันพื้นที่', 'พื้นที่ไม่ตรงเงื่อนไข', 'หัวข้อไม่ตรงเงื่อนไข', 'ยังไม่ยืนยันการแลกสินค้า', 'รูปแบบไม่ตรงเงื่อนไข', 'โปรไฟล์ถูกระงับ', 'เหตุผลอื่น'],
  hy: ['Բիզնեսը բացառել է', 'Հեղինակը դադար է վերցրել', 'Հեղինակը բացառել է այս կատեգորիան', 'Տեղադրությունը ստուգված չէ', 'Տեղադրությունը չի համապատասխանում', 'Թեման չի համապատասխանում', 'Փոխանակումը հաստատված չէ', 'Ձևաչափը չի համապատասխանում', 'Էջն արգելափակված է', 'Այլ պատճառ'],
  ha: ['Kasuwancin ya cire su', 'Mai ƙirƙira ya dakatar da haɗin gwiwa', 'Mai ƙirƙira ya cire wannan rukuni', 'Ba a tabbatar da wurin ba', 'Wurin bai dace ba', 'Batun bai dace ba', 'Ba a tabbatar da musaya ba', 'Tsarin bai dace ba', 'An toshe shafin', 'Wani dalili'],
  kk: ['Компания алып тастаған', 'Автор серіктестікке үзіліс алды', 'Автор бұл санатты алып тастаған', 'Орналасқан жері расталмаған', 'Орналасқан жері сәйкес келмейді', 'Тақырыбы сәйкес келмейді', 'Бартер расталмаған', 'Форматы сәйкес келмейді', 'Профиль бұғатталған', 'Басқа себеп'],
};

export const creatorExclusionLabel = (language: Language, code: string) => {
  const labels = creatorExclusions[language];
  return labels[exclusionCodes.indexOf(code)] ?? labels[labels.length - 1];
};

export const creatorOfferTerms: Record<Language, readonly [
  heading: string, title: string, condition: string, target: string, postCount: string,
  districts: string, metro: string, topics: string, formats: string, capacity: string,
  deadline: string, verification: string, requirements: string, restrictions: string,
]> = {
  ru: ['Новое предложение', 'Что получит автор и за что?', 'Условие результата', 'Целевое количество', 'Сколько публикаций нужно', 'Районы', 'Метро', 'Темы', 'Форматы', 'Количество мест', 'Принимать отклики до', 'Учитываются проверенные публикации, ссылки на которые автор передаст в LocalOS.', 'Требования к публикации', 'Ограничения'],
  en: ['New offer', 'What will the creator receive, and for what?', 'What counts as a result?', 'Target count', 'Number of posts needed', 'Districts', 'Metro stations', 'Topics', 'Formats', 'Available spots', 'Accept replies until', 'Verified posts count once the creator shares their links in LocalOS.', 'Post requirements', 'Restrictions'],
  es: ['Nueva propuesta', '¿Qué recibirá el creador y a cambio de qué?', '¿Qué cuenta como resultado?', 'Cantidad objetivo', 'Publicaciones necesarias', 'Barrios', 'Estaciones de metro', 'Temas', 'Formatos', 'Plazas disponibles', 'Aceptar respuestas hasta', 'Se cuentan las publicaciones verificadas cuyos enlaces comparta el creador en LocalOS.', 'Requisitos de publicación', 'Restricciones'],
  fr: ['Nouvelle offre', 'Que recevra le créateur et en échange de quoi ?', 'Quel résultat est attendu ?', 'Objectif chiffré', 'Nombre de publications nécessaires', 'Quartiers', 'Stations de métro', 'Thèmes', 'Formats', 'Places disponibles', 'Accepter les réponses jusqu’au', 'Les publications vérifiées sont comptabilisées lorsque le créateur transmet leurs liens dans LocalOS.', 'Exigences de publication', 'Restrictions'],
  de: ['Neues Angebot', 'Was erhält der Creator und wofür?', 'Was zählt als Ergebnis?', 'Zielanzahl', 'Benötigte Beiträge', 'Stadtteile', 'U-Bahn-Stationen', 'Themen', 'Formate', 'Verfügbare Plätze', 'Antworten annehmen bis', 'Überprüfte Beiträge zählen, sobald der Creator die Links in LocalOS teilt.', 'Anforderungen an Beiträge', 'Einschränkungen'],
  el: ['Νέα πρόταση', 'Τι θα λάβει ο δημιουργός και με ποιο αντάλλαγμα;', 'Τι μετρά ως αποτέλεσμα;', 'Αριθμητικός στόχος', 'Απαιτούμενες δημοσιεύσεις', 'Γειτονιές', 'Σταθμοί μετρό', 'Θέματα', 'Μορφές', 'Διαθέσιμες θέσεις', 'Αποδοχή απαντήσεων έως', 'Μετρούν οι επαληθευμένες δημοσιεύσεις των οποίων τους συνδέσμους υποβάλλει ο δημιουργός στο LocalOS.', 'Απαιτήσεις δημοσίευσης', 'Περιορισμοί'],
  tr: ['Yeni teklif', 'İçerik üreticisi ne alacak ve ne karşılığında?', 'Hangi sonuç sayılır?', 'Hedef sayı', 'Gerekli paylaşım sayısı', 'Semtler', 'Metro istasyonları', 'Konular', 'Biçimler', 'Kontenjan', 'Son yanıt tarihi', 'İçerik üreticisinin bağlantılarını LocalOS’a ilettiği doğrulanmış paylaşımlar sayılır.', 'Paylaşım gereksinimleri', 'Kısıtlamalar'],
  ar: ['عرض جديد', 'ماذا سيحصل عليه صانع المحتوى ومقابل ماذا؟', 'ما النتيجة المطلوبة؟', 'العدد المستهدف', 'عدد المنشورات المطلوبة', 'الأحياء', 'محطات المترو', 'المواضيع', 'الصيغ', 'الأماكن المتاحة', 'قبول الردود حتى', 'تُحتسب المنشورات الموثّقة التي يرسل صانع المحتوى روابطها عبر LocalOS.', 'متطلبات النشر', 'القيود'],
  th: ['ข้อเสนอใหม่', 'ครีเอเตอร์จะได้รับอะไรและต้องทำอะไร', 'ผลลัพธ์แบบไหนที่นับ', 'จำนวนเป้าหมาย', 'จำนวนโพสต์ที่ต้องการ', 'ย่าน', 'สถานีรถไฟฟ้า', 'หัวข้อ', 'รูปแบบ', 'จำนวนที่เปิดรับ', 'รับการตอบกลับถึงวันที่', 'นับเฉพาะโพสต์ที่ตรวจสอบแล้วและครีเอเตอร์ส่งลิงก์ผ่าน LocalOS', 'ข้อกำหนดของโพสต์', 'ข้อจำกัด'],
  hy: ['Նոր առաջարկ', 'Ի՞նչ կստանա հեղինակը և ինչի՞ դիմաց', 'Ի՞նչն է համարվում արդյունք', 'Թիրախային քանակը', 'Անհրաժեշտ հրապարակումների քանակը', 'Թաղամասեր', 'Մետրոյի կայարաններ', 'Թեմաներ', 'Ձևաչափեր', 'Ազատ տեղերի քանակը', 'Ընդունել պատասխաններ մինչև', 'Հաշվվում են ստուգված հրապարակումները, որոնց հղումները հեղինակը փոխանցել է LocalOS-ում։', 'Հրապարակման պահանջները', 'Սահմանափակումներ'],
  ha: ['Sabon tayin', 'Me mai ƙirƙira zai samu, kuma a madadin me?', 'Me ake ɗauka a matsayin sakamako?', 'Adadin da ake son cimmawa', 'Adadin wallafe-wallafen da ake buƙata', 'Unguwanni', 'Tashoshin metro', 'Batutuwa', 'Tsare-tsare', 'Guraben da ake da su', 'Karɓi amsoshi har zuwa', 'Ana ƙirga wallafe-wallafen da aka tabbatar idan mai ƙirƙira ya turo hanyoyin haɗinsu a LocalOS.', 'Bukatun wallafawa', 'Ƙuntatawa'],
  kk: ['Жаңа ұсыныс', 'Автор не алады және не үшін?', 'Қандай нәтиже есептеледі?', 'Мақсатты сан', 'Қажет жарияланым саны', 'Аудандар', 'Метро бекеттері', 'Тақырыптар', 'Форматтар', 'Бос орын саны', 'Жауап қабылдаудың соңғы күні', 'Автор сілтемелерін LocalOS арқылы жіберген, тексерілген жарияланымдар есептеледі.', 'Жарияланымға қойылатын талаптар', 'Шектеулер'],
};

export const creatorOfferReview: Record<Language, readonly [
  hint: string, preview: string, submit: string, previewError: string, stale: string, success: string, submitError: string,
]> = {
  ru: ['LocalOS проверит условия и покажет предложение подходящим авторам. Авторы из подборки получат приоритет.', 'Рассчитать получателей', 'Передать LocalOS', 'Не удалось рассчитать получателей.', 'Условия изменились. Пересчитайте получателей перед отправкой.', 'Предложение передано LocalOS. До проверки авторы его не увидят.', 'Не удалось передать предложение.'],
  en: ['LocalOS will review the terms and share the offer with eligible creators. Shortlisted creators get priority.', 'Preview recipients', 'Submit for review', 'Could not preview recipients.', 'The terms changed. Refresh the recipient preview before submitting.', 'LocalOS received the offer. Creators will see it after review.', 'Could not submit the offer.'],
  es: ['LocalOS revisará las condiciones y mostrará la propuesta a los creadores que cumplan los criterios. Los preseleccionados tendrán prioridad.', 'Ver destinatarios', 'Enviar a revisión', 'No se pudieron calcular los destinatarios.', 'Las condiciones han cambiado. Actualiza la lista antes de enviar.', 'LocalOS recibió la propuesta. Los creadores la verán tras la revisión.', 'No se pudo enviar la propuesta.'],
  fr: ['LocalOS vérifiera les conditions et présentera l’offre aux créateurs éligibles. Les créateurs présélectionnés sont prioritaires.', 'Voir les destinataires', 'Soumettre pour vérification', 'Impossible de calculer les destinataires.', 'Les conditions ont changé. Actualisez l’aperçu avant l’envoi.', 'LocalOS a reçu l’offre. Les créateurs la verront après vérification.', 'Impossible de soumettre l’offre.'],
  de: ['LocalOS prüft die Bedingungen und zeigt das Angebot passenden Creatorn. Vorgemerkte Creator haben Vorrang.', 'Empfängervorschau', 'Zur Prüfung einreichen', 'Die Empfänger konnten nicht ermittelt werden.', 'Die Bedingungen wurden geändert. Aktualisieren Sie vor dem Einreichen die Vorschau.', 'LocalOS hat das Angebot erhalten. Creator sehen es nach der Prüfung.', 'Das Angebot konnte nicht eingereicht werden.'],
  el: ['Το LocalOS θα ελέγξει τους όρους και θα παρουσιάσει την πρόταση στους κατάλληλους δημιουργούς. Προτεραιότητα έχουν όσοι είναι στη λίστα επιλογής.', 'Προεπισκόπηση παραληπτών', 'Υποβολή για έλεγχο', 'Δεν ήταν δυνατός ο υπολογισμός των παραληπτών.', 'Οι όροι άλλαξαν. Ενημερώστε τη λίστα πριν από την υποβολή.', 'Το LocalOS έλαβε την πρόταση. Οι δημιουργοί θα τη δουν μετά τον έλεγχο.', 'Δεν ήταν δυνατή η υποβολή της πρότασης.'],
  tr: ['LocalOS koşulları inceleyip teklifi uygun içerik üreticilerine gösterir. Kısa listedekilere öncelik verilir.', 'Alıcıları önizle', 'İncelemeye gönder', 'Alıcılar hesaplanamadı.', 'Koşullar değişti. Göndermeden önce alıcıları yeniden hesaplayın.', 'LocalOS teklifi aldı. İçerik üreticileri incelemeden sonra görecek.', 'Teklif gönderilemedi.'],
  ar: ['يراجع LocalOS الشروط ويعرض العرض على صنّاع المحتوى المؤهّلين. تُعطى الأولوية لمن في القائمة المختصرة.', 'معاينة المستلمين', 'إرسال للمراجعة', 'تعذّر تحديد المستلمين.', 'تغيّرت الشروط. حدّث معاينة المستلمين قبل الإرسال.', 'استلم LocalOS العرض. سيظهر لصنّاع المحتوى بعد المراجعة.', 'تعذّر إرسال العرض.'],
  th: ['LocalOS จะตรวจสอบเงื่อนไขและแสดงข้อเสนอแก่ครีเอเตอร์ที่ตรงเงื่อนไข โดยให้สิทธิ์ครีเอเตอร์ในรายการคัดเลือกก่อน', 'ดูรายชื่อผู้รับ', 'ส่งให้ตรวจสอบ', 'คำนวณรายชื่อผู้รับไม่สำเร็จ', 'เงื่อนไขเปลี่ยนแล้ว โปรดคำนวณผู้รับใหม่ก่อนส่ง', 'LocalOS ได้รับข้อเสนอแล้ว ครีเอเตอร์จะเห็นหลังตรวจสอบ', 'ส่งข้อเสนอไม่สำเร็จ'],
  hy: ['LocalOS-ը կստուգի պայմանները և առաջարկը ցույց կտա համապատասխան հեղինակներին։ Առաջնահերթությունը տրվում է ընտրյալներին։', 'Դիտել ստացողներին', 'Ուղարկել ստուգման', 'Չհաջողվեց որոշել ստացողներին։', 'Պայմանները փոխվել են։ Ուղարկելուց առաջ թարմացրեք ստացողների ցանկը։', 'LocalOS-ը ստացել է առաջարկը։ Հեղինակները այն կտեսնեն ստուգումից հետո։', 'Չհաջողվեց ուղարկել առաջարկը։'],
  ha: ['LocalOS zai duba sharuɗɗan sannan ya nuna tayin ga waɗanda suka dace. Waɗanda ke jerin zaɓaɓɓu za su samu fifiko.', 'Duba masu karɓa', 'Aika don dubawa', 'An kasa tantance masu karɓa.', 'Sharuɗɗan sun canza. Sabunta jerin masu karɓa kafin aikawa.', 'LocalOS ya karɓi tayin. Masu ƙirƙira za su gan shi bayan dubawa.', 'An kasa aika tayin.'],
  kk: ['LocalOS шарттарды тексеріп, ұсынысты лайықты авторларға көрсетеді. Іріктелген авторларға басымдық беріледі.', 'Алушыларды алдын ала көру', 'Тексеруге жіберу', 'Алушыларды анықтау мүмкін болмады.', 'Шарттар өзгерді. Жібермес бұрын алушылар тізімін жаңартыңыз.', 'LocalOS ұсынысты алды. Авторлар оны тексеруден кейін көреді.', 'Ұсынысты жіберу мүмкін болмады.'],
};

export const creatorOfferDraft: Record<Language, readonly [title: string, goal: string, posts: string]> = {
  ru: ['Предложение: {service}', 'Получить отклики от местных авторов', 'Публикаций от автора: {count}'],
  en: ['Offer: {service}', 'Get replies from local creators', 'Posts per creator: {count}'],
  es: ['Propuesta: {service}', 'Recibir respuestas de creadores locales', 'Publicaciones por creador: {count}'],
  fr: ['Offre : {service}', 'Obtenir des réponses de créateurs locaux', 'Publications par créateur : {count}'],
  de: ['Angebot: {service}', 'Antworten von lokalen Creatorn erhalten', 'Beiträge pro Creator: {count}'],
  el: ['Πρόταση: {service}', 'Συγκέντρωση απαντήσεων από τοπικούς δημιουργούς', 'Δημοσιεύσεις ανά δημιουργό: {count}'],
  tr: ['Teklif: {service}', 'Yerel içerik üreticilerinden yanıt almak', 'İçerik üreticisi başına paylaşım: {count}'],
  ar: ['عرض: {service}', 'الحصول على ردود من صنّاع المحتوى المحليين', 'عدد المنشورات لكل صانع محتوى: {count}'],
  th: ['ข้อเสนอ: {service}', 'รับการตอบกลับจากครีเอเตอร์ในพื้นที่', 'จำนวนโพสต์ต่อครีเอเตอร์: {count}'],
  hy: ['Առաջարկ՝ {service}', 'Ստանալ պատասխաններ տեղացի հեղինակներից', 'Հրապարակումների քանակը մեկ հեղինակից՝ {count}'],
  ha: ['Tayin haɗin gwiwa: {service}', 'Samun amsoshi daga masu ƙirƙirar abun ciki na gida', 'Yawan wallafe-wallafe daga kowane mai ƙirƙira: {count}'],
  kk: ['Ұсыныс: {service}', 'Жергілікті авторлардан жауап алу', 'Әр автордың жарияланым саны: {count}'],
};
