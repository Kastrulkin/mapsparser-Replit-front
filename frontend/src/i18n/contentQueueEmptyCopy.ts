import type { Language } from './LanguageContext.logic';

export const contentQueueEmptyCopy: Record<Language, readonly [
  loading: string, noPlan: string, noResults: string, searchHelp: string, filterHelp: string,
]> = {
  ru: ['Загружаем контент-планы…', 'Создайте первый контент-план, чтобы увидеть календарь публикаций.', 'Публикации не найдены', 'Попробуйте другой запрос или очистите поиск.', 'Выберите другой статус или период.'],
  en: ['Loading content plans…', 'Create your first content plan to see your publishing calendar.', 'No posts found', 'Try another search or clear the search field.', 'Choose a different status or date range.'],
  es: ['Cargando los planes de contenido…', 'Crea tu primer plan de contenido para ver el calendario de publicaciones.', 'No se encontraron publicaciones', 'Prueba otra búsqueda o borra el texto del buscador.', 'Elige otro estado o intervalo de fechas.'],
  fr: ['Chargement des plans de contenu…', 'Créez votre premier plan de contenu pour afficher le calendrier de publication.', 'Aucune publication trouvée', 'Essayez une autre recherche ou effacez votre saisie.', 'Choisissez un autre statut ou une autre période.'],
  de: ['Redaktionspläne werden geladen…', 'Erstellen Sie Ihren ersten Redaktionsplan, um den Veröffentlichungskalender zu sehen.', 'Keine Beiträge gefunden', 'Suchen Sie nach einem anderen Begriff oder leeren Sie das Suchfeld.', 'Wählen Sie einen anderen Status oder Zeitraum.'],
  el: ['Φόρτωση πλάνων περιεχομένου…', 'Δημιουργήστε το πρώτο σας πλάνο περιεχομένου για να δείτε το ημερολόγιο δημοσιεύσεων.', 'Δεν βρέθηκαν δημοσιεύσεις', 'Δοκιμάστε άλλη αναζήτηση ή καθαρίστε το πεδίο αναζήτησης.', 'Επιλέξτε άλλη κατάσταση ή περίοδο.'],
  tr: ['İçerik planları yükleniyor…', 'Yayın takviminizi görmek için ilk içerik planınızı oluşturun.', 'Gönderi bulunamadı', 'Başka bir arama yapın veya arama alanını temizleyin.', 'Başka bir durum veya tarih aralığı seçin.'],
  ar: ['جارٍ تحميل خطط المحتوى…', 'أنشئ خطة المحتوى الأولى لعرض تقويم النشر.', 'لم يتم العثور على منشورات', 'جرّب عبارة بحث أخرى أو امسح حقل البحث.', 'اختر حالة أخرى أو فترة زمنية مختلفة.'],
  th: ['กำลังโหลดแผนเนื้อหา…', 'สร้างแผนเนื้อหาแรกเพื่อดูปฏิทินการเผยแพร่', 'ไม่พบโพสต์', 'ลองใช้คำค้นอื่นหรือล้างช่องค้นหา', 'เลือกสถานะหรือช่วงวันที่อื่น'],
  hy: ['Բովանդակության պլանները բեռնվում են…', 'Ստեղծեք բովանդակության առաջին պլանը՝ հրապարակումների օրացույցը տեսնելու համար։', 'Հրապարակումներ չեն գտնվել', 'Փորձեք այլ բառերով որոնել կամ մաքրեք որոնման դաշտը։', 'Ընտրեք այլ կարգավիճակ կամ ժամանակահատված։'],
  ha: ['Ana loda tsare-tsaren wallafa…', 'Ƙirƙiri tsarin wallafa na farko don ganin jadawalin wallafe-wallafe.', 'Ba a sami wallafe-wallafe ba', 'Gwada wasu kalmomi ko share abin da ka rubuta a wajen bincike.', 'Zaɓi wani matsayi ko wani zangon ranaku.'],
  kk: ['Контент жоспарлары жүктеліп жатыр…', 'Жарияланым күнтізбесін көру үшін алғашқы контент жоспарыңызды жасаңыз.', 'Жарияланымдар табылмады', 'Басқа сұрау енгізіп көріңіз немесе іздеу жолағын тазалаңыз.', 'Басқа мәртебені немесе күн аралығын таңдаңыз.'],
};
