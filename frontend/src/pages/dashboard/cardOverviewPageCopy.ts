export type CardOverviewPageCopy = {
  title: string;
  refresh: string;
  refreshing: string;
  refreshAll: string;
  refreshHint: string;
  refreshAllHint: string;
  auditTitle: string;
  rating: string;
  reviews: string;
  lastRefresh: string;
  mapSources: string;
  now: string;
  supportedSources: string;
  collapse: string;
  expand: string;
  allMaps: string;
  yandex: string;
  servicesTab: string;
  reviewsTab: string;
  newsTab: string;
  keywordsTab: string;
  competitorsTab: string;
  processProblematic: string;
  processingProblematic: string;
  processProblematicHint: string;
  findQueries: string;
  findingQueries: string;
  findQueriesHint: string;
  optimizing: string;
  optimizeAllHint: string;
  compressMenu: string;
  compressMenuHint: string;
  addServiceHint: string;
  settings: string;
  settingsHint: string;
  listingUpdated: string;
  total: string;
  ready: string;
  needsReview: string;
  manualReview: string;
  noQueries: string;
  source: string;
  emptyFiltered: string;
  edit: string;
  automationLocked: string;
  parseAlreadyRunning: string;
  parseInProgress: string;
  parseQueued: string;
  parseDone: string;
  parseError: string;
  parseIdle: string;
  nextRefresh: string;
};

const en: CardOverviewPageCopy = {
  title: 'Maps management',
  refresh: 'Refresh selected listing', refreshing: 'Starting refresh...', refreshAll: 'Refresh all listings', refreshHint: 'About 10 credits, depending on data volume.', refreshAllHint: 'About 10 credits, depending on data volume.', auditTitle: 'Opens the listing audit, metrics, and change history.',
  rating: 'Rating', reviews: 'Reviews', lastRefresh: 'Updated', mapSources: 'Platform',
  now: 'Now:', supportedSources: 'Refresh is currently supported for Yandex, 2GIS, and Google.', collapse: 'Collapse', expand: 'Expand', allMaps: 'All maps', yandex: 'Yandex', servicesTab: 'Services', reviewsTab: 'Reviews', newsTab: 'News', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Competitors',
  processProblematic: 'Process weak services', processingProblematic: 'Processing...', processProblematicHint: 'Finds services with weak or missing descriptions and improves up to 10 of the weakest in one run.', findQueries: 'Find queries', findingQueries: 'Searching...', findQueriesHint: 'Finds SEO queries for services that do not have them using a safe Wordstat search.', optimizing: 'Optimizing...', optimizeAllHint: 'Generates SEO names and descriptions for all services. Use carefully for large lists.', compressMenu: 'Simplify service menu', compressMenuHint: 'Shows which services can be combined into categories and variants. Nothing changes automatically.', addServiceHint: 'Add a service manually when it is missing from the listing data or needs a separate wording review.', settings: 'Settings', settingsHint: 'Opens tone, language, region, file import, and additional generation options.', listingUpdated: 'Listing last updated:',
  total: 'Total', ready: 'Ready', needsReview: 'Needs improvement', manualReview: 'Manual review', noQueries: 'No queries', source: 'Source', emptyFiltered: 'Nothing found for the selected filters', edit: 'Edit', automationLocked: 'Automation is available with a paid plan.',
  parseAlreadyRunning: 'Data collection is already running', parseInProgress: 'Data collection in progress', parseQueued: 'Data collection is queued', parseDone: 'Card data updated', parseError: 'Could not update card data', parseIdle: 'Card data has not been collected yet', nextRefresh: 'Next refresh will be available on {date}',
};

const hy: CardOverviewPageCopy = {
  title: "Քարտեզների կառավարում",
  refresh: "Թարմացրեք ցանկի տվյալները", refreshing: "Սկսվում է թարմացում...", refreshAll: "Թարմացրեք քարտի տվյալները", refreshHint: "Թարմացնում է միայն ընտրված քարտեզի ցանկը: Արժեքը մոտ 10 վարկ՝ կախված ցուցակման տվյալների քանակից:", refreshAllHint: "Թարմացնում է բոլոր ավելացված քարտեզների ցանկերը: Արժեքը մոտ 10 վարկ՝ կախված ցուցակման տվյալների քանակից:", auditTitle: "Բացում է ցուցակման աուդիտը, չափումները և փոփոխությունների պատմությունը:",
  rating: "Վարկանիշ", reviews: "Կարծիքներ", lastRefresh: "Վերջին թարմացում", mapSources: "Քարտեզի աղբյուրներ",
  now: "Այժմ՝", supportedSources: "Թարմացումը ներկայումս աջակցվում է Yandex-ի, 2GIS-ի և Google-ի համար:", collapse: "Փլուզում", expand: "Ընդարձակել", allMaps: "Բոլոր քարտեզները", yandex: "Յանդեքս", servicesTab: "Ծառայություններ", reviewsTab: "Կարծիքներ", newsTab: "Նորություններ", keywordsTab: 'SEO (Wordstat)', competitorsTab: "Մրցակիցներ",
  processProblematic: "Գործընթացի թույլ ծառայություններ", processingProblematic: "Մշակվում է...", processProblematicHint: "Գտնում է թույլ կամ բացակայող նկարագրություններով ծառայություններ և բարելավում է մինչև 10 ամենաթույլը մեկ գործարկման ընթացքում:", findQueries: "Գտեք հարցումներ", findingQueries: "Որոնում...", findQueriesHint: "Գտնում է SEO հարցումներ ծառայությունների համար, որոնք չունեն դրանք՝ օգտագործելով անվտանգ Wordstat որոնում:", optimizing: "Օպտիմալացում...", optimizeAllHint: "Ստեղծում է SEO անուններ և նկարագրություններ բոլոր ծառայությունների համար: Զգուշորեն օգտագործեք մեծ ցուցակների համար:", compressMenu: "Պարզեցրեք ծառայության ընտրացանկը", compressMenuHint: "Ցույց է տալիս, թե որ ծառայությունները կարող են համակցվել կատեգորիաների և տարբերակների: Ոչինչ ինքնաբերաբար չի փոխվում:", addServiceHint: "Ձեռքով ավելացրեք ծառայություն, երբ այն բացակայում է ցանկի տվյալներից կամ կարիք ունի առանձին ձևակերպումների վերանայման:", settings: "Կարգավորումներ", settingsHint: "Բացում է հնչերանգը, լեզուն, տարածաշրջանը, ֆայլերի ներմուծումը և ստեղծման լրացուցիչ ընտրանքները:", listingUpdated: "Ցուցակը վերջին անգամ թարմացվել է.",
  total: "Ընդամենը", ready: "Պատրաստ", needsReview: "Բարելավման կարիք ունի", manualReview: "Ձեռնարկի վերանայում", noQueries: "Հարցումներ չկան", source: "Աղբյուր", emptyFiltered: "Ընտրված զտիչների համար ոչինչ չի գտնվել", edit: "Խմբագրել", automationLocked: "Ավտոմատացումը հասանելի է վճարովի պլանով:",
  parseAlreadyRunning: "Տվյալների հավաքագրումն արդեն աշխատում է", parseInProgress: "Տվյալների հավաքագրումն ընթացքի մեջ է", parseQueued: "Տվյալների հավաքագրումը հերթագրված է", parseDone: "Քարտի տվյալները թարմացվել են", parseError: "Չհաջողվեց թարմացնել քարտի տվյալները", parseIdle: "Քարտի տվյալները դեռ չեն հավաքվել", nextRefresh: "Հաջորդ թարմացումը հասանելի կլինի {date}-ին",
};
const kk: CardOverviewPageCopy = {
  ...en,
  title: "Карталарды басқару",
  refresh: "Карта мәліметтерін жаңартыңыз", refreshing: "Біз жаңартуды іске қосамыз...", refreshAll: "Карта мәліметтерін жаңартыңыз", refreshHint: "Тек таңдалған карта жаңартылады. Картадағы деректер көлеміне байланысты шамамен 10 кредитті құрайды.", refreshAllHint: "Барлық қосылған карталар жаңартылады. Карталардағы деректер көлеміне байланысты шамамен 10 кредитті құрайды.", auditTitle: "Карта аудитін, көрсеткіштерді және өзгерту тарихын ашады.",
  rating: "Рейтинг", reviews: "Пікірлер", lastRefresh: "Соңғы жаңарту", mapSources: "Карта көздері", now: "Қазір:", supportedSources: "Жаңарту енді Яндекс, 2GIS және Google үшін қолдау көрсетеді.", collapse: "Жыйрату", expand: "Кеңейту", allMaps: "Барлық карталар", yandex: "Яндекс", keywordsTab: 'SEO (Wordstat)', competitorsTab: "Бәсекелестер",
  processProblematic: "Процесс мәселесі", processingProblematic: "Өңдеуде...", processProblematicHint: "Сипаттамалары әлсіз немесе бос қызметтерді тауып, бір орында ең проблемалы 10-ға дейін жақсартады.", findQueries: "Сұраныстарды табыңыз", findingQueries: "Іздеуде...", findQueriesHint: "Ол қауіпсіз Wordstat іздеуі арқылы жоқ қызметтер үшін SEO сұрауларын таңдайды.", optimizing: "Оңтайландырайық...", optimizeAllHint: "Барлық қызметтер үшін SEO тақырыптары мен сипаттамаларын жасайды. Тізім үлкен болса, мұқият пайдаланыңыз.", compressMenu: "Қызметтер мәзірін қысқарту", compressMenuHint: "Ол санаттар мен опцияларға қай қызметтердің жақсы біріктірілгенін көрсетеді. Ештеңе автоматты түрде өзгермейді.", addServiceHint: "Қызмет карта деректерінде болмаса немесе бөлек сөзді тексеру қажет болса, оны қолмен қосыңыз.", settings: "Параметрлер", settingsHint: "Тонды, тілді, аймақты, файлды импорттауды және қосымша жасау опцияларын ашады.", listingUpdated: "Картаның соңғы жаңартуы:", total: "Барлығы", ready: "Дайын", needsReview: "Жақсартуды қажет етеді", manualReview: "Қолмен тексеру", noQueries: "Сұраныс жоқ", source: "Дереккөз", emptyFiltered: "Таңдалған сүзгілер үшін ештеңе табылмады", edit: "Өңдеу", automationLocked: "Автоматтандыру тарифті төлегеннен кейін ғана қолжетімді.",
};

const ru: CardOverviewPageCopy = {
  ...en,
  title: 'Управление картами',
  refresh: 'Обновить выбранную карту', refreshing: 'Запускаем обновление...', refreshAll: 'Обновить все карты', refreshHint: 'Около 10 кредитов, зависит от объёма данных.', refreshAllHint: 'Около 10 кредитов, зависит от объёма данных.', auditTitle: 'Открывает аудит карточки, метрики и историю изменений.',
  rating: 'Рейтинг', reviews: 'Отзывы', lastRefresh: 'Обновлено', mapSources: 'Площадка', now: 'Сейчас:', supportedSources: 'Обновление сейчас поддержано для Яндекс, 2ГИС и Google.', collapse: 'Свернуть', expand: 'Развернуть', allMaps: 'Все карты', yandex: 'Яндекс', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Конкуренты',
  processProblematic: 'Обработать проблемные', processingProblematic: 'Обрабатываем...', processProblematicHint: 'Найдёт услуги со слабыми или пустыми описаниями и улучшит до 10 самых проблемных за один запуск.', findQueries: 'Найти запросы', findingQueries: 'Ищем...', findQueriesHint: 'Подберёт SEO-запросы для услуг, где их нет, через безопасный Wordstat-поиск.', optimizing: 'Оптимизируем...', optimizeAllHint: 'Сгенерирует SEO-названия и описания для всех услуг. Используйте осторожно, если список большой.', compressMenu: 'Сократить меню услуг', compressMenuHint: 'Покажет, какие услуги лучше объединить в категории и варианты. Ничего не меняет автоматически.', addServiceHint: 'Добавить услугу вручную, если её нет в данных карточки или нужно проверить отдельную формулировку.', settings: 'Настройки', settingsHint: 'Открывает тон, язык, регион, импорт файла и дополнительные параметры генерации.', listingUpdated: 'Последнее обновление карточки:', total: 'Всего', ready: 'Готово', needsReview: 'Требуют доработки', manualReview: 'Ручная проверка', noQueries: 'Без запросов', source: 'Источник', emptyFiltered: 'Ничего не найдено по выбранным фильтрам', edit: 'Редактировать', automationLocked: 'Автоматизация доступна только после оплаты тарифа.',
};

const el: CardOverviewPageCopy = {
  ...en,
  title: 'Διαχείριση χαρτών',
  refresh: 'Ενημέρωση δεδομένων καταχώρισης', refreshing: 'Έναρξη ενημέρωσης...', refreshAll: 'Ενημέρωση όλων των καταχωρίσεων', refreshHint: 'Ενημερώνεται μόνο η επιλεγμένη καταχώριση. Κοστίζει περίπου 10 πιστώσεις, ανάλογα με τον όγκο των δεδομένων.', refreshAllHint: 'Ενημερώνονται όλες οι καταχωρίσεις. Κοστίζει περίπου 10 πιστώσεις, ανάλογα με τον όγκο των δεδομένων.', auditTitle: 'Ανοίγει τον έλεγχο της καταχώρισης, τις μετρήσεις και το ιστορικό αλλαγών.',
  rating: 'Βαθμολογία', reviews: 'Κριτικές', lastRefresh: 'Τελευταία ενημέρωση', mapSources: 'Πηγές χαρτών', now: 'Τώρα:', supportedSources: 'Η ενημέρωση υποστηρίζεται για Yandex, 2GIS και Google.', collapse: 'Σύμπτυξη', expand: 'Ανάπτυξη', allMaps: 'Όλοι οι χάρτες', yandex: 'Yandex', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Ανταγωνιστές',
  processProblematic: 'Βελτίωση προβληματικών', processingProblematic: 'Επεξεργασία...', processProblematicHint: 'Εντοπίζει υπηρεσίες με αδύναμες ή κενές περιγραφές και βελτιώνει έως 10 σε κάθε εκτέλεση.', findQueries: 'Εύρεση αναζητήσεων', findingQueries: 'Αναζήτηση...', findQueriesHint: 'Βρίσκει ασφαλώς αναζητήσεις SEO μέσω Wordstat για υπηρεσίες χωρίς λέξεις-κλειδιά.', optimizing: 'Βελτιστοποίηση...', optimizeAllHint: 'Δημιουργεί τίτλους και περιγραφές SEO για όλες τις υπηρεσίες. Χρησιμοποιήστε το προσεκτικά σε μεγάλες λίστες.', compressMenu: 'Απλοποίηση μενού υπηρεσιών', compressMenuHint: 'Δείχνει ποιες υπηρεσίες μπορούν να ενωθούν σε κατηγορίες και παραλλαγές. Δεν αλλάζει τίποτα αυτόματα.', addServiceHint: 'Προσθέστε χειροκίνητα μια υπηρεσία όταν λείπει από τα δεδομένα ή χρειάζεται ξεχωριστό έλεγχο.', settings: 'Ρυθμίσεις', settingsHint: 'Ανοίγει τον τόνο, τη γλώσσα, την περιοχή, την εισαγωγή αρχείου και πρόσθετες επιλογές δημιουργίας.', listingUpdated: 'Τελευταία ενημέρωση καταχώρισης:', total: 'Σύνολο', ready: 'Έτοιμα', needsReview: 'Χρειάζονται βελτίωση', manualReview: 'Χειροκίνητος έλεγχος', noQueries: 'Χωρίς αναζητήσεις', source: 'Πηγή', emptyFiltered: 'Δεν βρέθηκαν αποτελέσματα με τα επιλεγμένα φίλτρα', edit: 'Επεξεργασία', automationLocked: 'Η αυτοματοποίηση είναι διαθέσιμη με συνδρομή επί πληρωμή.',
};

const fr: CardOverviewPageCopy = { ...en, title: 'Gestion des cartes', refresh: 'Actualiser la fiche', refreshing: 'Actualisation...', refreshAll: 'Actualiser les fiches', rating: 'Note', reviews: 'Avis', lastRefresh: 'Dernière actualisation', mapSources: 'Sources cartographiques', now: 'Maintenant :', collapse: 'Réduire', expand: 'Développer', allMaps: 'Toutes les cartes', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Concurrents', total: 'Total', ready: 'Prêt', needsReview: 'À améliorer', manualReview: 'Vérification manuelle', noQueries: 'Sans requêtes', source: 'Source', edit: 'Modifier' };
const es: CardOverviewPageCopy = { ...en, title: 'Gestión de mapas', refresh: 'Actualizar ficha', refreshing: 'Actualizando...', refreshAll: 'Actualizar fichas', rating: 'Valoración', reviews: 'Reseñas', lastRefresh: 'Última actualización', mapSources: 'Fuentes de mapas', now: 'Ahora:', collapse: 'Contraer', expand: 'Ampliar', allMaps: 'Todos los mapas', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Competidores', total: 'Total', ready: 'Listo', needsReview: 'Necesita mejoras', manualReview: 'Revisión manual', noQueries: 'Sin consultas', source: 'Fuente', edit: 'Editar' };
const de: CardOverviewPageCopy = { ...en, title: 'Kartenverwaltung', refresh: 'Eintrag aktualisieren', refreshing: 'Aktualisierung...', refreshAll: 'Einträge aktualisieren', rating: 'Bewertung', reviews: 'Rezensionen', lastRefresh: 'Letzte Aktualisierung', mapSources: 'Kartenquellen', now: 'Jetzt:', collapse: 'Einklappen', expand: 'Ausklappen', allMaps: 'Alle Karten', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Wettbewerber', total: 'Gesamt', ready: 'Bereit', needsReview: 'Verbesserung nötig', manualReview: 'Manuelle Prüfung', noQueries: 'Ohne Suchbegriffe', source: 'Quelle', edit: 'Bearbeiten' };
const th: CardOverviewPageCopy = { ...en, title: 'การจัดการแผนที่', refresh: 'รีเฟรชข้อมูล', refreshing: 'กำลังรีเฟรช...', refreshAll: 'รีเฟรชทุกข้อมูล', rating: 'คะแนน', reviews: 'รีวิว', lastRefresh: 'อัปเดตล่าสุด', mapSources: 'แหล่งแผนที่', now: 'ตอนนี้:', collapse: 'ย่อ', expand: 'ขยาย', allMaps: 'ทุกแผนที่', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'คู่แข่ง', total: 'ทั้งหมด', ready: 'พร้อม', needsReview: 'ต้องปรับปรุง', manualReview: 'ตรวจสอบด้วยตนเอง', noQueries: 'ไม่มีคำค้นหา', source: 'แหล่งข้อมูล', edit: 'แก้ไข' };
const ar: CardOverviewPageCopy = { ...en, title: 'إدارة الخرائط', refresh: 'تحديث القائمة', refreshing: 'جارٍ التحديث...', refreshAll: 'تحديث القوائم', rating: 'التقييم', reviews: 'المراجعات', lastRefresh: 'آخر تحديث', mapSources: 'مصادر الخرائط', now: 'الآن:', collapse: 'طي', expand: 'توسيع', allMaps: 'كل الخرائط', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'المنافسون', total: 'الإجمالي', ready: 'جاهز', needsReview: 'يحتاج تحسينًا', manualReview: 'مراجعة يدوية', noQueries: 'بلا استعلامات', source: 'المصدر', edit: 'تعديل' };
const ha: CardOverviewPageCopy = { ...en, title: 'Gudanar da taswira', refresh: 'Sabunta jeri', refreshing: 'Ana sabuntawa...', refreshAll: 'Sabunta jerin', rating: 'Maki', reviews: 'Sharhi', lastRefresh: 'Sabuntawa ta ƙarshe', mapSources: 'Tushen taswira', now: 'Yanzu:', collapse: 'Rufe', expand: 'Buɗe', allMaps: 'Duk taswirori', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Masu gasa', total: 'Duka', ready: 'A shirye', needsReview: 'Na buƙatar gyara', manualReview: 'Binciken hannu', noQueries: 'Babu tambayoyi', source: 'Tushe', edit: 'Gyara' };
const tr: CardOverviewPageCopy = { ...en, title: 'Harita Yönetimi', refresh: 'Kaydı yenile', refreshing: 'Yenileniyor...', refreshAll: 'Kayıtları yenile', refreshHint: 'Yalnızca seçili harita kaydını yeniler. Kayıt verilerinin miktarına bağlı olarak yaklaşık 10 kredi tutar.', refreshAllHint: 'Eklenen tüm harita kayıtlarını yeniler. Kayıt verilerinin miktarına bağlı olarak yaklaşık 10 kredi tutar.', auditTitle: 'Kayıt denetimini, metrikleri ve değişiklik geçmişini açar.', rating: 'Puan', reviews: 'Yorumlar', lastRefresh: 'Son yenileme', mapSources: 'Harita kaynakları', now: 'Şimdi:', supportedSources: 'Yenileme şu anda Yandex, 2GIS ve Google için destekleniyor.', collapse: 'Daralt', expand: 'Genişlet', allMaps: 'Tüm haritalar', keywordsTab: 'SEO (Wordstat)', competitorsTab: 'Rakipler', total: 'Toplam', ready: 'Hazır', needsReview: 'Geliştirilmeli', manualReview: 'Elle inceleme', noQueries: 'Sorgu yok', source: 'Kaynak', edit: 'Düzenle' };

type CardRuntimeCopy = Pick<CardOverviewPageCopy, 'servicesTab' | 'reviewsTab' | 'newsTab' | 'parseAlreadyRunning' | 'parseInProgress' | 'parseQueued' | 'parseDone' | 'parseError' | 'parseIdle' | 'nextRefresh'>;
const runtimeByLanguage: Record<string, CardRuntimeCopy> = {
  hy: { servicesTab: 'Ծառայություններ', reviewsTab: 'Կարծիքներ', newsTab: 'Նորություններ', parseAlreadyRunning: 'Տվյալների հավաքագրումն արդեն ընթացքի մեջ է', parseInProgress: 'Տվյալները հավաքագրվում են', parseQueued: 'Տվյալների հավաքագրումը հերթում է', parseDone: 'Քարտի տվյալները թարմացվել են', parseError: 'Չհաջողվեց թարմացնել քարտի տվյալները', parseIdle: 'Քարտի տվյալները դեռ չեն հավաքագրվել', nextRefresh: 'Հաջորդ թարմացումը հասանելի կլինի {date}-ին' },
  kk: { servicesTab: "Қызметтер", reviewsTab: "Пікірлер", newsTab: "Жаңалықтар", parseAlreadyRunning: "Деректер жинау қазірдің өзінде жүріп жатыр", parseInProgress: "Деректерді жинау орындалуда", parseQueued: "Кезекте деректерді жинау", parseDone: "Карта мәліметтері жаңартылды", parseError: "Деректерді жаңарту мүмкін болмады", parseIdle: "Карта деректері әлі жаңартылған жоқ", nextRefresh: "Келесі жаңарту қолжетімді {date}" },
  en: { servicesTab: 'Services', reviewsTab: 'Reviews', newsTab: 'News', parseAlreadyRunning: 'Data collection is already running', parseInProgress: 'Data collection in progress', parseQueued: 'Data collection is queued', parseDone: 'Card data updated', parseError: 'Could not update card data', parseIdle: 'Card data has not been collected yet', nextRefresh: 'Next refresh will be available on {date}' },
  ru: { servicesTab: 'Услуги', reviewsTab: 'Отзывы', newsTab: 'Новости', parseAlreadyRunning: 'Сбор данных уже выполняется', parseInProgress: 'Сбор данных выполняется', parseQueued: 'Сбор данных в очереди', parseDone: 'Данные карточки обновлены', parseError: 'Не удалось обновить данные', parseIdle: 'Данные карточки ещё не обновлялись', nextRefresh: 'Следующее обновление доступно {date}' },
  fr: { servicesTab: 'Services', reviewsTab: 'Avis', newsTab: 'Actualités', parseAlreadyRunning: 'La collecte est déjà en cours', parseInProgress: 'Collecte des données en cours', parseQueued: 'Collecte des données en attente', parseDone: 'Données de la fiche actualisées', parseError: 'Impossible d’actualiser les données', parseIdle: 'Les données n’ont pas encore été collectées', nextRefresh: 'Prochaine actualisation disponible le {date}' },
  es: { servicesTab: 'Servicios', reviewsTab: 'Reseñas', newsTab: 'Noticias', parseAlreadyRunning: 'La recopilación ya está en curso', parseInProgress: 'Recopilando datos', parseQueued: 'Recopilación en cola', parseDone: 'Datos de la ficha actualizados', parseError: 'No se pudieron actualizar los datos', parseIdle: 'Los datos aún no se han recopilado', nextRefresh: 'Próxima actualización disponible el {date}' },
  el: { servicesTab: 'Υπηρεσίες', reviewsTab: 'Κριτικές', newsTab: 'Νέα', parseAlreadyRunning: 'Η συλλογή δεδομένων εκτελείται ήδη', parseInProgress: 'Η συλλογή δεδομένων βρίσκεται σε εξέλιξη', parseQueued: 'Η συλλογή δεδομένων βρίσκεται στην ουρά', parseDone: 'Τα δεδομένα της καταχώρισης ενημερώθηκαν', parseError: 'Δεν ήταν δυνατή η ενημέρωση των δεδομένων της καταχώρισης', parseIdle: 'Τα δεδομένα δεν έχουν συλλεχθεί ακόμη', nextRefresh: 'Η επόμενη ενημέρωση θα είναι διαθέσιμη στις {date}' },
  de: { servicesTab: 'Leistungen', reviewsTab: 'Rezensionen', newsTab: 'Neuigkeiten', parseAlreadyRunning: 'Datenerfassung läuft bereits', parseInProgress: 'Daten werden erfasst', parseQueued: 'Datenerfassung ist eingeplant', parseDone: 'Kartendaten aktualisiert', parseError: 'Kartendaten konnten nicht aktualisiert werden', parseIdle: 'Kartendaten wurden noch nicht erfasst', nextRefresh: 'Nächste Aktualisierung verfügbar am {date}' },
  th: { servicesTab: 'บริการ', reviewsTab: 'รีวิว', newsTab: 'ข่าว', parseAlreadyRunning: 'กำลังเก็บข้อมูลอยู่แล้ว', parseInProgress: 'กำลังเก็บข้อมูล', parseQueued: 'การเก็บข้อมูลอยู่ในคิว', parseDone: 'อัปเดตข้อมูลแล้ว', parseError: 'อัปเดตข้อมูลไม่ได้', parseIdle: 'ยังไม่ได้เก็บข้อมูล', nextRefresh: 'รีเฟรชครั้งถัดไปได้ใน {date}' },
  ar: { servicesTab: 'الخدمات', reviewsTab: 'المراجعات', newsTab: 'الأخبار', parseAlreadyRunning: 'جمع البيانات قيد التشغيل بالفعل', parseInProgress: 'جارٍ جمع البيانات', parseQueued: 'جمع البيانات في قائمة الانتظار', parseDone: 'تم تحديث بيانات القائمة', parseError: 'تعذر تحديث بيانات القائمة', parseIdle: 'لم تُجمع البيانات بعد', nextRefresh: 'يتاح التحديث التالي في {date}' },
  ha: { servicesTab: 'Ayyuka', reviewsTab: 'Sharhi', newsTab: 'Labarai', parseAlreadyRunning: 'Ana tattara bayanai yanzu', parseInProgress: 'Ana tattara bayanai', parseQueued: 'An saka tattara bayanai a layi', parseDone: 'An sabunta bayanan jeri', parseError: 'Ba a iya sabunta bayanan jeri ba', parseIdle: 'Ba a tattara bayanai ba tukuna', nextRefresh: 'Sabuntawa na gaba zai samu a {date}' },
  tr: { servicesTab: 'Hizmetler', reviewsTab: 'Yorumlar', newsTab: 'Haberler', parseAlreadyRunning: 'Veri toplama zaten çalışıyor', parseInProgress: 'Veriler toplanıyor', parseQueued: 'Veri toplama sırada', parseDone: 'Kayıt verileri güncellendi', parseError: 'Kayıt verileri güncellenemedi', parseIdle: 'Kayıt verileri henüz toplanmadı', nextRefresh: 'Sonraki yenileme {date} tarihinde kullanılabilir' },
};

export const getCardOverviewPageCopy = (language: string): CardOverviewPageCopy => {
  const localized = language === 'kk' ? kk : language === 'hy' ? hy : language === 'ru' ? ru : language === 'el' ? el : language === 'fr' ? fr : language === 'es' ? es : language === 'de' ? de : language === 'th' ? th : language === 'ar' ? ar : language === 'ha' ? ha : language === 'tr' ? tr : en;
  return { ...localized, ...(runtimeByLanguage[language] || runtimeByLanguage.en) };
};

export const cardServiceSettingsCopy: Record<import('@/i18n/LanguageContext.logic').Language, readonly [
  search: string, title: string, close: string, noNewServices: string,
]> = {
  ru: ['Найти услугу', 'Обработка услуг', 'Закрыть настройки', 'Новых услуг не найдено'],
  en: ['Find a service', 'Service processing', 'Close settings', 'No new services found'],
  es: ['Buscar un servicio', 'Procesamiento de servicios', 'Cerrar ajustes', 'No se encontraron servicios nuevos'],
  fr: ['Rechercher un service', 'Traitement des services', 'Fermer les paramètres', 'Aucun nouveau service trouvé'],
  de: ['Leistung suchen', 'Leistungen bearbeiten', 'Einstellungen schließen', 'Keine neuen Leistungen gefunden'],
  el: ['Αναζήτηση υπηρεσίας', 'Επεξεργασία υπηρεσιών', 'Κλείσιμο ρυθμίσεων', 'Δεν βρέθηκαν νέες υπηρεσίες'],
  tr: ['Hizmet ara', 'Hizmetleri işleme', 'Ayarları kapat', 'Yeni hizmet bulunamadı'],
  ar: ['البحث عن خدمة', 'معالجة الخدمات', 'إغلاق الإعدادات', 'لم يتم العثور على خدمات جديدة'],
  th: ['ค้นหาบริการ', 'ประมวลผลรายการบริการ', 'ปิดการตั้งค่า', 'ไม่พบบริการใหม่'],
  hy: ['Որոնել ծառայություն', 'Ծառայությունների մշակում', 'Փակել կարգավորումները', 'Նոր ծառայություններ չեն գտնվել'],
  ha: ['Nemo hidima', 'Sarrafa hidimomi', 'Rufe saituna', 'Ba a sami sabbin hidimomi ba'],
  kk: ['Қызметті іздеу', 'Қызметтерді өңдеу', 'Баптауларды жабу', 'Жаңа қызметтер табылмады'],
};

export const cardActionsCopy: Record<import('@/i18n/LanguageContext.logic').Language, readonly [
  competitorLink: string, competitorAdded: string, addFailed: string, auditRequested: string,
  auditFailed: string, confirmRemoval: string, competitorRemoved: string, removeFailed: string,
  refreshFailed: string, refreshingOne: string, refreshingAll: string,
]> = {
  ru: ["Укажите ссылку на конкурента.", "Конкурент добавлен.", "Не удалось добавить конкурента.", "Запрос на аудит отправлен.", "Не удалось отправить запрос на аудит.", "Удалить этого конкурента из списка?", "Конкурент удалён.", "Не удалось удалить конкурента.", "Не удалось запустить обновление карточки.", "Обновляем выбранную карточку. Аудит и показатели обновятся автоматически.", "Обновляем все добавленные карточки. Аудит и показатели обновятся автоматически."],
  en: ["Enter a link to the competitor.", "Competitor added.", "Could not add the competitor.", "Audit request sent.", "Could not send the audit request.", "Remove this competitor from the list?", "Competitor removed.", "Could not remove the competitor.", "Could not start the listing refresh.", "Refreshing the selected listing. The audit and metrics will update automatically.", "Refreshing all connected listings. The audit and metrics will update automatically."],
  es: ["Introduce el enlace del competidor.", "Competidor añadido.", "No se pudo añadir al competidor.", "Solicitud de auditoría enviada.", "No se pudo enviar la solicitud de auditoría.", "¿Quitar a este competidor de la lista?", "Competidor eliminado.", "No se pudo eliminar al competidor.", "No se pudo iniciar la actualización de la ficha.", "Estamos actualizando la ficha seleccionada. La auditoría y las métricas se actualizarán automáticamente.", "Estamos actualizando todas las fichas conectadas. La auditoría y las métricas se actualizarán automáticamente."],
  fr: ["Saisissez le lien vers le concurrent.", "Concurrent ajouté.", "Impossible d’ajouter le concurrent.", "Demande d’audit envoyée.", "Impossible d’envoyer la demande d’audit.", "Retirer ce concurrent de la liste ?", "Concurrent retiré.", "Impossible de retirer le concurrent.", "Impossible de lancer la mise à jour de la fiche.", "La fiche sélectionnée est en cours de mise à jour. L’audit et les indicateurs s’actualiseront automatiquement.", "Toutes les fiches connectées sont en cours de mise à jour. L’audit et les indicateurs s’actualiseront automatiquement."],
  de: ["Geben Sie einen Link zum Wettbewerber ein.", "Wettbewerber hinzugefügt.", "Der Wettbewerber konnte nicht hinzugefügt werden.", "Prüfung angefragt.", "Die Prüfung konnte nicht angefragt werden.", "Diesen Wettbewerber aus der Liste entfernen?", "Wettbewerber entfernt.", "Der Wettbewerber konnte nicht entfernt werden.", "Die Aktualisierung des Eintrags konnte nicht gestartet werden.", "Der ausgewählte Eintrag wird aktualisiert. Prüfung und Kennzahlen werden automatisch aktualisiert.", "Alle verknüpften Einträge werden aktualisiert. Prüfung und Kennzahlen werden automatisch aktualisiert."],
  el: ["Εισαγάγετε έναν σύνδεσμο προς τον ανταγωνιστή.", "Ο ανταγωνιστής προστέθηκε.", "Δεν ήταν δυνατή η προσθήκη του ανταγωνιστή.", "Το αίτημα ελέγχου στάλθηκε.", "Δεν ήταν δυνατή η αποστολή του αιτήματος ελέγχου.", "Να αφαιρεθεί αυτός ο ανταγωνιστής από τη λίστα;", "Ο ανταγωνιστής αφαιρέθηκε.", "Δεν ήταν δυνατή η αφαίρεση του ανταγωνιστή.", "Δεν ήταν δυνατή η έναρξη της ενημέρωσης της καταχώρισης.", "Η επιλεγμένη καταχώριση ενημερώνεται. Ο έλεγχος και οι δείκτες θα ενημερωθούν αυτόματα.", "Ενημερώνονται όλες οι συνδεδεμένες καταχωρίσεις. Ο έλεγχος και οι δείκτες θα ενημερωθούν αυτόματα."],
  tr: ["Rakibin bağlantısını girin.", "Rakip eklendi.", "Rakip eklenemedi.", "Denetim isteği gönderildi.", "Denetim isteği gönderilemedi.", "Bu rakip listeden kaldırılsın mı?", "Rakip kaldırıldı.", "Rakip kaldırılamadı.", "Kayıt güncellemesi başlatılamadı.", "Seçili kayıt güncelleniyor. Denetim ve göstergeler otomatik olarak güncellenecek.", "Bağlı tüm kayıtlar güncelleniyor. Denetim ve göstergeler otomatik olarak güncellenecek."],
  ar: ["أدخل رابط المنافس.", "تمت إضافة المنافس.", "تعذّرت إضافة المنافس.", "تم إرسال طلب التدقيق.", "تعذّر إرسال طلب التدقيق.", "هل تريد إزالة هذا المنافس من القائمة؟", "تمت إزالة المنافس.", "تعذّرت إزالة المنافس.", "تعذّر بدء تحديث بطاقة النشاط.", "يجري تحديث البطاقة المحددة. سيتم تحديث التدقيق والمؤشرات تلقائيًا.", "يجري تحديث جميع البطاقات المرتبطة. سيتم تحديث التدقيق والمؤشرات تلقائيًا."],
  th: ["กรอกลิงก์ของคู่แข่ง", "เพิ่มคู่แข่งแล้ว", "เพิ่มคู่แข่งไม่สำเร็จ", "ส่งคำขอตรวจสอบแล้ว", "ส่งคำขอตรวจสอบไม่สำเร็จ", "นำคู่แข่งรายนี้ออกจากรายการหรือไม่", "นำคู่แข่งออกแล้ว", "นำคู่แข่งออกไม่สำเร็จ", "เริ่มอัปเดตข้อมูลธุรกิจไม่สำเร็จ", "กำลังอัปเดตข้อมูลธุรกิจที่เลือก ผลการตรวจสอบและตัวชี้วัดจะอัปเดตโดยอัตโนมัติ", "กำลังอัปเดตข้อมูลธุรกิจที่เชื่อมโยงทั้งหมด ผลการตรวจสอบและตัวชี้วัดจะอัปเดตโดยอัตโนมัติ"],
  hy: ["Նշեք մրցակցի հղումը։", "Մրցակիցն ավելացվել է։", "Չհաջողվեց ավելացնել մրցակցին։", "Ստուգման հայտը ուղարկվել է։", "Չհաջողվեց ուղարկել ստուգման հայտը։", "Հեռացնե՞լ այս մրցակցին ցանկից։", "Մրցակիցը հեռացվել է։", "Չհաջողվեց հեռացնել մրցակցին։", "Չհաջողվեց սկսել տվյալների թարմացումը։", "Ընտրված քարտի տվյալները թարմացվում են։ Ստուգման արդյունքներն ու ցուցանիշները կթարմացվեն ինքնաբերաբար։", "Բոլոր միացված քարտերի տվյալները թարմացվում են։ Ստուգման արդյունքներն ու ցուցանիշները կթարմացվեն ինքնաբերաբար։"],
  ha: ["Shigar da mahaɗin abokin hamayya.", "An ƙara abokin hamayya.", "An kasa ƙara abokin hamayya.", "An aika buƙatar dubawa.", "An kasa aika buƙatar dubawa.", "A cire wannan abokin hamayya daga jerin?", "An cire abokin hamayya.", "An kasa cire abokin hamayya.", "An kasa fara sabunta bayanan kasuwancin.", "Ana sabunta bayanan da aka zaɓa. Sakamakon dubawa da ma’aunai za su sabunta da kansu.", "Ana sabunta duk bayanan kasuwancin da aka haɗa. Sakamakon dubawa da ma’aunai za su sabunta da kansu."],
  kk: ["Бәсекелестің сілтемесін енгізіңіз.", "Бәсекелес қосылды.", "Бәсекелесті қосу мүмкін болмады.", "Аудитке өтінім жіберілді.", "Аудитке өтінім жіберу мүмкін болмады.", "Бұл бәсекелесті тізімнен алып тастау керек пе?", "Бәсекелес тізімнен алынды.", "Бәсекелесті тізімнен алу мүмкін болмады.", "Карточканы жаңартуды бастау мүмкін болмады.", "Таңдалған карточка жаңартылып жатыр. Аудит пен көрсеткіштер автоматты түрде жаңарады.", "Барлық қосылған карточка жаңартылып жатыр. Аудит пен көрсеткіштер автоматты түрде жаңарады."],
};

export const cardLearningCopy: Record<import('@/i18n/LanguageContext.logic').Language, readonly [
  title: string, summary: string, tooltip: string, refresh: string,
  services: string, reviews: string, news: string, raw: string, edited: string, accepted: string, prompt: string,
]> = {
  ru: ["Обучение ИИ за 30 дней", "Как команда принимает рекомендации по услугам, отзывам и новостям", "ИИ учитывает ваши правки и постепенно подстраивает рекомендации под ваш стиль.", "Обновить метрики", "Оптимизация услуг", "Ответы на отзывы", "Подготовка новостей", "Принято без правок", "Принято после правок", "Всего принято", "Версия инструкции"],
  en: ["AI learning over 30 days", "How your team accepts suggestions for services, reviews, and posts", "AI learns from your edits and gradually adapts its suggestions to your style.", "Refresh metrics", "Service optimization", "Review replies", "News drafts", "Accepted as written", "Accepted after edits", "Total accepted", "Prompt version"],
  es: ["Aprendizaje de la IA en 30 días", "Cómo acepta tu equipo las sugerencias para servicios, reseñas y publicaciones", "La IA aprende de tus cambios y adapta poco a poco sus sugerencias a tu estilo.", "Actualizar métricas", "Optimización de servicios", "Respuestas a reseñas", "Borradores de publicaciones", "Aceptadas sin cambios", "Aceptadas tras editar", "Total aceptadas", "Versión de la instrucción"],
  fr: ["Apprentissage de l’IA sur 30 jours", "Comment votre équipe accepte les suggestions pour les services, avis et publications", "L’IA apprend de vos modifications et adapte progressivement ses suggestions à votre style.", "Actualiser les indicateurs", "Optimisation des services", "Réponses aux avis", "Brouillons de publications", "Acceptées sans modification", "Acceptées après modification", "Total accepté", "Version de la consigne"],
  de: ["KI-Lernen in den letzten 30 Tagen", "Wie Ihr Team Vorschläge zu Leistungen, Bewertungen und Beiträgen annimmt", "Die KI lernt aus Ihren Änderungen und passt ihre Vorschläge nach und nach an Ihren Stil an.", "Kennzahlen aktualisieren", "Leistungen optimieren", "Antworten auf Bewertungen", "Beitragsentwürfe", "Unverändert angenommen", "Nach Bearbeitung angenommen", "Insgesamt angenommen", "Prompt-Version"],
  el: ["Εκμάθηση AI σε 30 ημέρες", "Πώς εγκρίνει η ομάδα σας προτάσεις για υπηρεσίες, κριτικές και αναρτήσεις", "Η τεχνητή νοημοσύνη μαθαίνει από τις αλλαγές σας και προσαρμόζει σταδιακά τις προτάσεις της στο ύφος σας.", "Ανανέωση δεικτών", "Βελτιστοποίηση υπηρεσιών", "Απαντήσεις σε κριτικές", "Προσχέδια αναρτήσεων", "Εγκρίθηκαν χωρίς αλλαγές", "Εγκρίθηκαν μετά από αλλαγές", "Σύνολο εγκρίσεων", "Έκδοση οδηγίας"],
  tr: ["Son 30 günde yapay zekâ öğrenimi", "Ekibinizin hizmet, yorum ve gönderi önerilerini nasıl kabul ettiği", "Yapay zekâ düzenlemelerinizden öğrenir ve önerilerini zamanla üslubunuza uyarlar.", "Göstergeleri yenile", "Hizmetleri iyileştirme", "Yorum yanıtları", "Gönderi taslakları", "Değiştirilmeden kabul edildi", "Düzenlenerek kabul edildi", "Toplam kabul", "Talimat sürümü"],
  ar: ["تعلّم الذكاء الاصطناعي خلال 30 يومًا", "كيف يقبل فريقك اقتراحات الخدمات والردود والمنشورات", "يتعلّم الذكاء الاصطناعي من تعديلاتك ويكيّف اقتراحاته تدريجيًا مع أسلوبك.", "تحديث المؤشرات", "تحسين الخدمات", "الردود على التقييمات", "مسودات المنشورات", "مقبولة دون تعديل", "مقبولة بعد التعديل", "إجمالي المقبول", "إصدار التعليمات"],
  th: ["การเรียนรู้ของ AI ในช่วง 30 วัน", "ทีมของคุณรับคำแนะนำเกี่ยวกับบริการ รีวิว และโพสต์อย่างไร", "AI เรียนรู้จากสิ่งที่คุณแก้ไขและค่อย ๆ ปรับคำแนะนำให้เข้ากับสไตล์ของคุณ", "อัปเดตตัวชี้วัด", "ปรับปรุงรายการบริการ", "ตอบรีวิว", "ร่างโพสต์", "ยอมรับโดยไม่แก้ไข", "ยอมรับหลังแก้ไข", "ยอมรับทั้งหมด", "เวอร์ชันคำสั่ง"],
  hy: ["ԱԲ-ի ուսուցումը վերջին 30 օրում", "Ինչպես է ձեր թիմն ընդունում ծառայությունների, կարծիքների և հրապարակումների վերաբերյալ առաջարկները", "ԱԲ-ն սովորում է ձեր փոփոխություններից և աստիճանաբար հարմարեցնում առաջարկները ձեր ոճին։", "Թարմացնել ցուցանիշները", "Ծառայությունների բարելավում", "Կարծիքների պատասխաններ", "Հրապարակումների սևագրեր", "Ընդունվել է առանց փոփոխության", "Ընդունվել է փոփոխությունից հետո", "Ընդունվել է ընդհանուր", "Հրահանգի տարբերակ"],
  ha: ["Koyon AI na kwanaki 30", "Yadda ƙungiyarku ke karɓar shawarwari kan hidimomi, sharhi da wallafe-wallafe", "AI na koyo daga gyare-gyarenku kuma a hankali yana daidaita shawarwarinsa da salonku.", "Sabunta ma’aunai", "Inganta hidimomi", "Amsoshin sharhi", "Daftarin wallafe-wallafe", "An karɓa ba tare da gyara ba", "An karɓa bayan gyara", "Jimillar waɗanda aka karɓa", "Sigar umarni"],
  kk: ["ЖИ-дің соңғы 30 күндегі үйренуі", "Командаңыздың қызметтерге, пікірлерге және жазбаларға қатысты ұсыныстарды қалай қабылдайтыны", "ЖИ түзетулеріңізді ескеріп, ұсыныстарын біртіндеп жазу мәнеріңізге бейімдейді.", "Көрсеткіштерді жаңарту", "Қызметтерді оңтайландыру", "Пікірлерге жауаптар", "Жазба нобайлары", "Өзгеріссіз қабылданды", "Түзетуден кейін қабылданды", "Барлығы қабылданды", "Нұсқау нұсқасы"],
};
