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

export const cardServiceDraftCopy: Record<Language, readonly [
  findQueries: string, queryHint: string, name: string, similar: string,
  namePending: string, issues: string, description: string, descriptionPending: string,
]> = {
  ru: ['Подобрать поисковые запросы', 'LocalOS найдёт запросы в Вордстате и сохранит их в услуге. Карточка на картах останется прежней.', 'Предложенное название', 'Похоже на текущее', 'Предложение появится после оптимизации услуги.', 'Что требует внимания', 'Предложенное описание', 'Предложение появится после оптимизации услуги.'],
  en: ['Find search terms', 'LocalOS finds search terms in Wordstat and saves them to the service. Your map listing stays the same.', 'Suggested name', 'Similar to the current version', 'A suggestion will appear after you optimize this service.', 'What needs attention', 'Suggested description', 'A suggestion will appear after you optimize this service.'],
  es: ['Buscar términos de búsqueda', 'LocalOS busca términos en Wordstat y los guarda en el servicio. Tu ficha en los mapas seguirá igual.', 'Nombre sugerido', 'Similar a la versión actual', 'Verás una sugerencia al optimizar el servicio.', 'Qué necesita atención', 'Descripción sugerida', 'Verás una sugerencia al optimizar el servicio.'],
  fr: ['Trouver des termes de recherche', 'LocalOS recherche des termes dans Wordstat et les enregistre dans la fiche du service. Votre fiche sur les cartes reste inchangée.', 'Nom proposé', 'Proche de la version actuelle', 'Une suggestion apparaîtra après l’optimisation de ce service.', 'Points à vérifier', 'Description proposée', 'Une suggestion apparaîtra après l’optimisation de ce service.'],
  de: ['Suchbegriffe finden', 'LocalOS findet Suchbegriffe in Wordstat und speichert sie bei der Leistung. Ihr Karteneintrag bleibt unverändert.', 'Vorgeschlagener Name', 'Ähnlich wie die aktuelle Fassung', 'Nach der Optimierung dieser Leistung erscheint hier ein Vorschlag.', 'Das sollten Sie prüfen', 'Vorgeschlagene Beschreibung', 'Nach der Optimierung dieser Leistung erscheint hier ein Vorschlag.'],
  el: ['Εύρεση όρων αναζήτησης', 'Το LocalOS βρίσκει όρους στο Wordstat και τους αποθηκεύει στην υπηρεσία. Η καταχώρισή σας στους χάρτες παραμένει ίδια.', 'Προτεινόμενο όνομα', 'Παρόμοιο με την τρέχουσα εκδοχή', 'Η πρόταση θα εμφανιστεί μετά τη βελτιστοποίηση της υπηρεσίας.', 'Τι χρειάζεται προσοχή', 'Προτεινόμενη περιγραφή', 'Η πρόταση θα εμφανιστεί μετά τη βελτιστοποίηση της υπηρεσίας.'],
  tr: ['Arama terimlerini bul', 'LocalOS, Wordstat’ta terimleri bulur ve hizmete kaydeder. Harita kaydınız aynı kalır.', 'Önerilen ad', 'Mevcut sürüme benzer', 'Bu hizmeti iyileştirdikten sonra öneri burada görünür.', 'Dikkat edilmesi gerekenler', 'Önerilen açıklama', 'Bu hizmeti iyileştirdikten sonra öneri burada görünür.'],
  ar: ['البحث عن عبارات البحث', 'يعثر LocalOS على عبارات في Wordstat ويحفظها ضمن الخدمة. تبقى بطاقة نشاطك على الخرائط كما هي.', 'الاسم المقترح', 'مشابه للصيغة الحالية', 'سيظهر اقتراح بعد تحسين هذه الخدمة.', 'ما يحتاج إلى مراجعة', 'الوصف المقترح', 'سيظهر اقتراح بعد تحسين هذه الخدمة.'],
  th: ['ค้นหาคำค้น', 'LocalOS ค้นหาคำใน Wordstat แล้วบันทึกไว้กับบริการ ข้อมูลบนแผนที่ยังคงเดิม', 'ชื่อที่แนะนำ', 'คล้ายกับข้อความปัจจุบัน', 'คำแนะนำจะปรากฏหลังปรับปรุงบริการนี้', 'สิ่งที่ควรตรวจสอบ', 'คำอธิบายที่แนะนำ', 'คำแนะนำจะปรากฏหลังปรับปรุงบริการนี้'],
  hy: ['Գտնել որոնման արտահայտություններ', 'LocalOS-ը Wordstat-ում կգտնի որոնման արտահայտություններ և կպահպանի դրանք ծառայության մեջ։ Քարտեզներում գրանցումը չի փոխվի։', 'Առաջարկվող անվանում', 'Նման է ընթացիկ տարբերակին', 'Առաջարկը կհայտնվի ծառայության բարելավումից հետո։', 'Ինչը պետք է ստուգել', 'Առաջարկվող նկարագրություն', 'Առաջարկը կհայտնվի ծառայության բարելավումից հետո։'],
  ha: ['Nemo kalmomin bincike', 'LocalOS zai nemo kalmomi a Wordstat ya adana su a bayanan hidimar. Bayanan kasuwancinku a taswira za su kasance yadda suke.', 'Sunan da aka ba da shawara', 'Ya yi kama da na yanzu', 'Shawara za ta bayyana bayan ka inganta wannan hidimar.', 'Abin da ya kamata a duba', 'Bayanin da aka ba da shawara', 'Shawara za ta bayyana bayan ka inganta wannan hidimar.'],
  kk: ['Іздеу сұрауларын табу', 'LocalOS сұрауларды Wordstat арқылы тауып, қызметке сақтайды. Картадағы карточка сол күйінде қалады.', 'Ұсынылған атау', 'Қазіргі нұсқаға ұқсас', 'Қызметті оңтайландырғаннан кейін ұсыныс пайда болады.', 'Нені тексеру керек', 'Ұсынылған сипаттама', 'Қызметті оңтайландырғаннан кейін ұсыныс пайда болады.'],
};

export const serviceNameRequired: Record<Language, string> = {
  ru: 'Введите название услуги.',
  en: 'Enter a service name.',
  es: 'Introduce el nombre del servicio.',
  fr: 'Saisissez le nom du service.',
  de: 'Geben Sie einen Namen für die Leistung ein.',
  el: 'Εισαγάγετε το όνομα της υπηρεσίας.',
  tr: 'Hizmet adını girin.',
  ar: 'أدخل اسم الخدمة.',
  th: 'กรอกชื่อบริการ',
  hy: 'Մուտքագրեք ծառայության անվանումը։',
  ha: 'Shigar da sunan hidimar.',
  kk: 'Қызметтің атауын енгізіңіз.',
};

export const cardServiceOverviewCopy: Record<Language, readonly [
  description: string, currentDescription: string, keywords: string, noKeywords: string, close: string,
]> = {
  ru: ['Описание', 'Текущее описание', 'SEO-запросы', 'Запросы ещё не подобраны', 'Закрыть карточку услуги'],
  en: ['Description', 'Current description', 'Search terms', 'No search terms yet', 'Close service details'],
  es: ['Descripción', 'Descripción actual', 'Términos de búsqueda', 'Todavía no hay términos', 'Cerrar detalles del servicio'],
  fr: ['Description', 'Description actuelle', 'Termes de recherche', 'Aucun terme pour le moment', 'Fermer les détails du service'],
  de: ['Beschreibung', 'Aktuelle Beschreibung', 'Suchbegriffe', 'Noch keine Suchbegriffe', 'Leistungsdetails schließen'],
  el: ['Περιγραφή', 'Τρέχουσα περιγραφή', 'Όροι αναζήτησης', 'Δεν υπάρχουν ακόμη όροι αναζήτησης', 'Κλείσιμο στοιχείων υπηρεσίας'],
  tr: ['Açıklama', 'Mevcut açıklama', 'Arama terimleri', 'Henüz arama terimi yok', 'Hizmet ayrıntılarını kapat'],
  ar: ['الوصف', 'الوصف الحالي', 'عبارات البحث', 'لا توجد عبارات بحث بعد', 'إغلاق تفاصيل الخدمة'],
  th: ['คำอธิบาย', 'คำอธิบายปัจจุบัน', 'คำค้นหา', 'ยังไม่มีคำค้นหา', 'ปิดรายละเอียดบริการ'],
  hy: ['Նկարագրություն', 'Ընթացիկ նկարագրությունը', 'Որոնման արտահայտություններ', 'Որոնման արտահայտություններ դեռ չկան', 'Փակել ծառայության մանրամասները'],
  ha: ['Bayani', 'Bayanin yanzu', 'Kalmomin bincike', 'Babu kalmomin bincike tukuna', 'Rufe bayanan hidimar'],
  kk: ['Сипаттама', 'Қазіргі сипаттама', 'Іздеу сұраулары', 'Іздеу сұраулары әлі жоқ', 'Қызмет мәліметтерін жабу'],
};

export const cardServiceQualityCopy: Record<Language, readonly [
  rewrite: string, claims: string, similarName: string, similarDescription: string, noSuggestion: string,
]> = {
  ru: ['Уточните описание', 'Проверьте смысл и обещания', 'Название почти не изменилось', 'Описание почти не изменилось', 'Нет SEO-предложения'],
  en: ['Make the description more specific', 'Check the meaning and claims', 'The name is nearly unchanged', 'The description is nearly unchanged', 'No SEO suggestion'],
  es: ['Haz la descripción más precisa', 'Revisa el sentido y las afirmaciones', 'El nombre apenas ha cambiado', 'La descripción apenas ha cambiado', 'No hay sugerencia SEO'],
  fr: ['Précisez la description', 'Vérifiez le sens et les affirmations', 'Le nom a peu changé', 'La description a peu changé', 'Aucune suggestion SEO'],
  de: ['Beschreibung präzisieren', 'Bedeutung und Aussagen prüfen', 'Der Name hat sich kaum geändert', 'Die Beschreibung hat sich kaum geändert', 'Kein SEO-Vorschlag'],
  el: ['Κάντε την περιγραφή πιο συγκεκριμένη', 'Ελέγξτε το νόημα και τους ισχυρισμούς', 'Το όνομα έχει αλλάξει ελάχιστα', 'Η περιγραφή έχει αλλάξει ελάχιστα', 'Δεν υπάρχει πρόταση SEO'],
  tr: ['Açıklamayı daha belirgin hâle getirin', 'Anlamı ve iddiaları kontrol edin', 'Ad neredeyse hiç değişmedi', 'Açıklama neredeyse hiç değişmedi', 'SEO önerisi yok'],
  ar: ['اجعل الوصف أكثر تحديدًا', 'راجع المعنى والادعاءات', 'الاسم لم يتغير إلا قليلًا', 'الوصف لم يتغير إلا قليلًا', 'لا يوجد اقتراح لتحسين الظهور في البحث'],
  th: ['เขียนคำอธิบายให้เจาะจงขึ้น', 'ตรวจสอบความหมายและคำกล่าวอ้าง', 'ชื่อแทบไม่เปลี่ยน', 'คำอธิบายแทบไม่เปลี่ยน', 'ยังไม่มีคำแนะนำ SEO'],
  hy: ['Հստակեցրեք նկարագրությունը', 'Ստուգեք իմաստն ու պնդումները', 'Անվանումը գրեթե չի փոխվել', 'Նկարագրությունը գրեթե չի փոխվել', 'SEO առաջարկ չկա'],
  ha: ['Ƙara bayyana bayanin hidimar', 'Duba ma’anar da iƙirarin', 'Sunan bai canza sosai ba', 'Bayanin bai canza sosai ba', 'Babu shawarar SEO'],
  kk: ['Сипаттаманы нақтылаңыз', 'Мағынасы мен уәделерін тексеріңіз', 'Атауы көп өзгермеген', 'Сипаттамасы көп өзгермеген', 'SEO ұсынысы жоқ'],
};
