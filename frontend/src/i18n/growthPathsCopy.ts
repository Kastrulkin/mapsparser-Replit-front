import type { Language } from './LanguageContext.logic';

type DirectionCopy = { title: string; description: string; cta: string };

type GrowthPathsCopy = {
  eyebrow: string;
  title: string;
  intro: string;
  chooseBusiness: string;
  loading: string;
  loadError: string;
  retry: string;
  emptyTitle: string;
  emptyDescription: string;
  accessTitle: string;
  lockedReason: string;
  lockedCta: string;
  obstacle: string;
  statuses: { payment: string; blocked: string; action: string; available: string };
  directions: Record<string, DirectionCopy>;
};

const ru: GrowthPathsCopy = {
  eyebrow: 'Пути роста', title: 'Выберите направление', intro: 'Выберите, с какой задачей хотите начать. Текущий маршрут всегда будет первым.',
  chooseBusiness: 'Выберите бизнес, чтобы увидеть направления.', loading: 'Загрузка направлений', loadError: 'Не удалось загрузить направления.', retry: 'Повторить',
  emptyTitle: 'Направления пока не загрузились', emptyDescription: 'Обновите страницу или попробуйте ещё раз позже.', accessTitle: 'Что откроется',
  lockedReason: 'Полный раздел доступен на подходящем тарифе.', lockedCta: 'Посмотреть тарифы', obstacle: 'Что мешает:',
  statuses: { payment: 'Нужен другой тариф', blocked: 'Нужно внимание', action: 'Есть следующий шаг', available: 'Можно начать' },
  directions: {
    maps: { title: 'Привести карточки в порядок', description: 'Проверить услуги и цены, фото, рейтинг, отзывы и запись в Яндексе и 2ГИС. Понять, что поправить первым.', cta: 'Проверить карточку' },
    maps_content: { title: 'Привести карточки в порядок', description: 'Проверить услуги и цены, фото, рейтинг, отзывы и запись в Яндексе и 2ГИС. Понять, что поправить первым.', cta: 'Проверить карточку' },
    influencer: { title: 'Найти местных блогеров', description: 'Подобрать авторов рядом, согласовать условия и следить за визитами и публикациями.', cta: 'Посмотреть авторов' },
    partnership: { title: 'Найти бизнесы для взаимных рекомендаций', description: 'Увидеть, с кем рядом можно обмениваться клиентами и какое предложение сделать.', cta: 'Посмотреть бизнесы' },
    content: { title: 'Не думать каждый раз, что публиковать', description: 'Получать темы и черновики из услуг, отзывов и событий бизнеса.', cta: 'Открыть контент' },
    average_ticket: { title: 'Понять, что ещё предложить клиенту', description: 'Увидеть подходящие дополнения и следить, предлагают ли их сотрудники и записывают ли клиента на следующий визит.', cta: 'Посмотреть варианты' },
    automation: { title: 'Снять с себя повторяющиеся задачи', description: 'Выбрать регулярную работу и видеть, что сделано и где требуется ваше решение.', cta: 'Посмотреть задачи' },
  },
};

const en: GrowthPathsCopy = {
  eyebrow: 'Features', title: 'What would you like to work on?', intro: 'Pick a task to get started. The feature you’re using now appears first.',
  chooseBusiness: 'Select a business to see its features.', loading: 'Loading features…', loadError: 'Could not load features.', retry: 'Try again',
  emptyTitle: 'No features to show yet', emptyDescription: 'Refresh the page or try again later.', accessTitle: 'What’s included',
  lockedReason: 'The full section is available on the relevant plan.', lockedCta: 'View plans', obstacle: 'What is getting in the way:',
  statuses: { payment: 'Another plan is required', blocked: 'Needs attention', action: 'Next step ready', available: 'Ready to start' },
  directions: {
    maps: { title: 'Put your listings in order', description: 'Check services and prices, photos, ratings, reviews, and booking links. See what to fix first.', cta: 'Check a listing' },
    maps_content: { title: 'Put your listings in order', description: 'Check services and prices, photos, ratings, reviews, and booking links. See what to fix first.', cta: 'Check a listing' },
    influencer: { title: 'Find local creators', description: 'Find nearby creators, agree on terms, and keep track of visits and posts.', cta: 'View creators' },
    partnership: { title: 'Find businesses for mutual referrals', description: 'See which nearby businesses can exchange referrals with you and what to offer them.', cta: 'View businesses' },
    content: { title: 'Stop wondering what to publish', description: 'Get topics and drafts based on your services, reviews, and business events.', cta: 'Open content' },
    average_ticket: { title: 'See what else to offer each client', description: 'Find relevant add-ons and track whether the team offers them and books the next visit.', cta: 'View options' },
    automation: { title: 'Take repetitive tasks off your plate', description: 'Choose recurring work and see what is done and where your decision is needed.', cta: 'View tasks' },
  },
};

const hy: GrowthPathsCopy = {
  eyebrow: "Հնարավորություններ", title: "Ինչի՞ց եք ուզում սկսել", intro: "Ընտրեք, թե ինչ գործով եք ուզում զբաղվել։ Այն բաժինը, որից այժմ օգտվում եք, ցուցակում առաջինը կլինի։",
  chooseBusiness: "Հնարավորությունները տեսնելու համար ընտրեք բիզնեսը։", loading: "Հնարավորությունները բեռնվում են…", loadError: "Չհաջողվեց բեռնել հնարավորությունները։", retry: "Կրկին փորձել",
  emptyTitle: "Ցուցադրելու հնարավորություններ առայժմ չկան", emptyDescription: "Թարմացրեք էջը կամ փորձեք ավելի ուշ։", accessTitle: "Ինչ կա այս բաժնում",
  lockedReason: "Բաժինն ամբողջությամբ հասանելի է համապատասխան սակագնով։", lockedCta: "Տեսնել սակագները", obstacle: "Ի՞նչն է խանգարում",
  statuses: { payment: "Անհրաժեշտ է այլ սակագին", blocked: "Ուշադրություն է պահանջվում", action: "Հաջորդ քայլը պատրաստ է", available: "Կարող եք սկսել" },
  directions: {
    maps: { title: "Կարգի բերեք ձեր բիզնեսի էջը քարտեզներում", description: "Ստուգեք ծառայությունները, գները, լուսանկարները, գնահատականները, կարծիքներն ու գրանցման հղումները։ Տեսեք՝ ինչն է պետք առաջինը շտկել։", cta: "Ստուգել բիզնեսի էջը" },
    maps_content: { title: "Կարգի բերեք ձեր բիզնեսի էջը քարտեզներում", description: "Ստուգեք ծառայությունները, գները, լուսանկարները, գնահատականները, կարծիքներն ու գրանցման հղումները։ Տեսեք՝ ինչն է պետք առաջինը շտկել։", cta: "Ստուգել բիզնեսի էջը" },
    influencer: { title: "Գտեք տեղացի բլոգերների", description: "Ընտրեք մոտակայքում աշխատող բլոգերներին, պայմանավորվեք նրանց հետ և հետևեք նրանց այցերին ու հրապարակումներին։", cta: "Տեսնել բլոգերներին" },
    partnership: { title: "Գտեք գործընկերներ, որոնց հետ կարող եք միմյանց խորհուրդ տալ", description: "Տեսեք՝ մոտակայքում որ բիզնեսների հետ կարող եք համագործակցել և ինչ առաջարկ անել նրանց։", cta: "Տեսնել հնարավոր գործընկերներին" },
    content: { title: "Գտեք հրապարակումների թեմաներ", description: "Ստացեք թեմաների առաջարկներ ու հրապարակումների սևագրեր՝ ձեր ծառայությունների, հաճախորդների կարծիքների և բիզնեսի նորությունների հիման վրա։", cta: "Բացել հրապարակումների բաժինը" },
    average_ticket: { title: "Ի՞նչ լրացուցիչ ծառայություն առաջարկել հաճախորդին", description: "Ընտրեք համապատասխան լրացուցիչ ծառայությունները և հետևեք՝ արդյոք աշխատակիցներն առաջարկում են դրանք ու գրանցում հաճախորդին հաջորդ այցի համար։", cta: "Տեսնել լրացուցիչ ծառայությունները" },
    automation: { title: "Ավտոմատացրեք կրկնվող գործերը", description: "Ընտրեք կրկնվող առաջադրանքները և տեսեք՝ ինչն է արդեն արված, իսկ ինչի համար է դեռ պետք ձեր որոշումը։", cta: "Տեսնել առաջադրանքները" },
  },
};
const kk: GrowthPathsCopy = {
  eyebrow: "Мүмкіндіктер", title: "Неден бастағыңыз келеді?", intro: "Алдымен қолға алғыңыз келетін жұмысты таңдаңыз. Қазір пайдаланып жүрген мүмкіндік тізімнің басында тұрады.",
  chooseBusiness: "Мүмкіндіктерді көру үшін компанияны таңдаңыз.", loading: "Мүмкіндіктер жүктеліп жатыр…", loadError: "Мүмкіндіктерді жүктеу мүмкін болмады.", retry: "Қайталап көру",
  emptyTitle: "Әзірге көрсететін мүмкіндік жоқ", emptyDescription: "Бетті жаңартыңыз немесе кейінірек қайталап көріңіз.", accessTitle: "Бұл бөлімде не бар",
  lockedReason: "Бөлімнің толық нұсқасы тиісті тарифте қолжетімді.", lockedCta: "Тарифтерді көру", obstacle: "Не кедергі болып тұр?",
  statuses: { payment: "Басқа тариф қажет", blocked: "Назар аудару қажет", action: "Келесі қадам дайын", available: "Бастауға болады" },
  directions: {
    maps: { title: "Картадағы компания парақшаңызды реттеңіз", description: "Яндекс Карталар мен 2GIS-тегі қызметтерді, бағаларды, фотоларды, рейтингті, пікірлерді және жазылу сілтемелерін тексеріңіз. Алдымен нені түзету керегін біліңіз.", cta: "Парақшаны тексеру" },
    maps_content: { title: "Картадағы компания парақшаңызды реттеңіз", description: "Яндекс Карталар мен 2GIS-тегі қызметтерді, бағаларды, фотоларды, рейтингті, пікірлерді және жазылу сілтемелерін тексеріңіз. Алдымен нені түзету керегін біліңіз.", cta: "Парақшаны тексеру" },
    influencer: { title: "Жергілікті блогерлерді табыңыз", description: "Маңайдағы блогерлерді таңдап, шарттарын келісіңіз. Кімнің қашан келгенін және не жариялағанын қадағалаңыз.", cta: "Блогерлерді көру" },
    partnership: { title: "Клиенттерге бір-біріңізді ұсынатын серіктес табыңыз", description: "Маңайдағы қандай кәсіппен серіктесуге болатынын және оларға не ұсына алатыныңызды көріңіз.", cta: "Ықтимал серіктестерді көру" },
    content: { title: "Жарияланымға тақырып табыңыз", description: "Қызметтеріңізге, клиент пікірлеріне және кәсіптегі жаңалықтарға сүйеніп, тақырыптар мен мәтін нобайларын дайындаңыз.", cta: "Жарияланымдарды ашу" },
    average_ticket: { title: "Клиентке қандай қосымша қызмет ұсынуға болады?", description: "Әр қызметке сай қосымша ұсыныстарды таңдаңыз. Қызметкерлер оларды ұсынып жүр ме, клиент келесі қабылдауға жазылды ма — соны қадағалаңыз.", cta: "Қосымша қызметтерді көру" },
    automation: { title: "Қайталанатын жұмысты автоматтандырыңыз", description: "Күнделікті қайталанатын тапсырмаларды таңдаңыз. Не орындалғанын және қай жерде шешіміңіз қажет екенін көріңіз.", cta: "Тапсырмаларды көру" },
  },
};

const es: GrowthPathsCopy = {
  eyebrow: 'Rutas de crecimiento', title: 'Elige una dirección', intro: 'Elige la tarea con la que quieres empezar. Tu ruta actual aparecerá siempre primero.',
  chooseBusiness: 'Elige un negocio para ver las direcciones.', loading: 'Cargando direcciones', loadError: 'No se pudieron cargar las direcciones.', retry: 'Reintentar',
  emptyTitle: 'Las direcciones aún no se han cargado', emptyDescription: 'Actualiza la página o inténtalo de nuevo más tarde.', accessTitle: 'Qué se desbloquea',
  lockedReason: 'La sección completa está disponible con el plan correspondiente.', lockedCta: 'Ver planes', obstacle: 'Qué lo impide:',
  statuses: { payment: 'Necesita otro plan', blocked: 'Necesita atención', action: 'Hay un siguiente paso', available: 'Puedes empezar' },
  directions: {
    maps: { title: 'Pon tus fichas al día', description: 'Revisa servicios y precios, fotos, valoración, reseñas y reserva. Descubre qué corregir primero.', cta: 'Revisar una ficha' },
    maps_content: { title: 'Pon tus fichas al día', description: 'Revisa servicios y precios, fotos, valoración, reseñas y reserva. Descubre qué corregir primero.', cta: 'Revisar una ficha' },
    influencer: { title: 'Encuentra creadores locales', description: 'Encuentra creadores cercanos, acuerda las condiciones y sigue las visitas y publicaciones.', cta: 'Ver creadores' },
    partnership: { title: 'Encuentra negocios para recomendaros', description: 'Descubre con qué negocios cercanos puedes intercambiar clientes y qué propuesta hacerles.', cta: 'Ver negocios' },
    content: { title: 'Deja de pensar cada vez qué publicar', description: 'Recibe temas y borradores basados en tus servicios, reseñas y novedades.', cta: 'Abrir contenido' },
    average_ticket: { title: 'Descubre qué más ofrecer a cada cliente', description: 'Encuentra complementos adecuados y comprueba si el equipo los ofrece y reserva la próxima visita.', cta: 'Ver opciones' },
    automation: { title: 'Quita de encima las tareas repetitivas', description: 'Elige el trabajo periódico y comprueba qué está hecho y dónde hace falta tu decisión.', cta: 'Ver tareas' },
  },
};

const additionalGrowthPathsCopy: Partial<Record<Language, GrowthPathsCopy>> = {
  fr: {
    eyebrow: "Pistes de développement",
    title: "Choisissez par où commencer",
    intro: "Votre piste en cours apparaît en premier.",
    chooseBusiness: "Sélectionnez un établissement pour voir les pistes.",
    loading: "Chargement des pistes…",
    loadError: "Impossible de charger les pistes.",
    retry: "Réessayer",
    emptyTitle: "Aucune piste disponible",
    emptyDescription: "Actualisez la page ou réessayez plus tard.",
    accessTitle: "Ce qui sera disponible",
    lockedReason: "Cette rubrique est incluse dans une autre offre.",
    lockedCta: "Voir les offres",
    obstacle: "Point à résoudre",
    statuses: { payment: "Autre offre requise", blocked: "À vérifier", action: "Prochaine étape disponible", available: "Prêt à démarrer" },
    directions: {
      maps: { title: "Mettre vos fiches à jour", description: "Vérifiez les tarifs, les photos, les avis et les liens de réservation. Voyez quoi corriger en premier.", cta: "Vérifier une fiche" },
      influencer: { title: "Trouver des créateurs du quartier", description: "Repérez les créateurs proches, convenez des conditions et suivez les visites et les publications.", cta: "Voir les créateurs" },
      partnership: { title: "Trouver des partenaires de proximité", description: "Repérez les commerces avec lesquels échanger des recommandations et préparez une proposition.", cta: "Voir les commerces" },
      content: { title: "Préparer vos publications", description: "Trouvez des idées et des brouillons à partir de vos prestations, avis et actualités.", cta: "Ouvrir les contenus" },
      average_ticket: { title: "Proposer une prestation complémentaire", description: "Trouvez des compléments utiles et vérifiez si l’équipe les propose et prépare la prochaine visite.", cta: "Voir les options" },
      automation: { title: "Déléguer les tâches répétitives", description: "Choisissez les tâches récurrentes et voyez lesquelles sont terminées ou attendent votre décision.", cta: "Voir les tâches" },
      maps_content: { title: "Mettre vos fiches à jour", description: "Vérifiez les tarifs, les photos, les avis et les liens de réservation. Voyez quoi corriger en premier.", cta: "Vérifier une fiche" },
    },
  },
  de: {
    eyebrow: "Wachstumsmöglichkeiten",
    title: "Womit möchten Sie beginnen?",
    intro: "Ihr aktueller Schwerpunkt steht an erster Stelle.",
    chooseBusiness: "Wählen Sie ein Unternehmen aus, um die Möglichkeiten zu sehen.",
    loading: "Möglichkeiten werden geladen…",
    loadError: "Die Möglichkeiten konnten nicht geladen werden.",
    retry: "Erneut versuchen",
    emptyTitle: "Keine Möglichkeiten verfügbar",
    emptyDescription: "Laden Sie die Seite neu oder versuchen Sie es später erneut.",
    accessTitle: "Was Sie freischalten",
    lockedReason: "Dieser Bereich ist in einem anderen Tarif enthalten.",
    lockedCta: "Tarife ansehen",
    obstacle: "Was noch fehlt",
    statuses: { payment: "Anderer Tarif nötig", blocked: "Handlungsbedarf", action: "Nächster Schritt verfügbar", available: "Bereit zum Start" },
    directions: {
      maps: { title: "Karteneinträge aktualisieren", description: "Prüfen Sie Preise, Fotos, Bewertungen und Buchungslinks. Sehen Sie, was zuerst zu korrigieren ist.", cta: "Eintrag prüfen" },
      influencer: { title: "Lokale Creator finden", description: "Finden Sie passende Creator in der Nähe, vereinbaren Sie die Bedingungen und verfolgen Sie Besuche und Beiträge.", cta: "Creator ansehen" },
      partnership: { title: "Partner für Empfehlungen finden", description: "Sehen Sie, welche Betriebe in der Nähe Kunden empfehlen können und was Sie ihnen anbieten können.", cta: "Betriebe ansehen" },
      content: { title: "Beiträge vorbereiten", description: "Erhalten Sie Ideen und Entwürfe aus Ihren Leistungen, Bewertungen und Neuigkeiten.", cta: "Inhalte öffnen" },
      average_ticket: { title: "Passende Zusatzleistungen finden", description: "Sehen Sie, welche Extras passen und ob das Team sie anbietet und Folgetermine vereinbart.", cta: "Optionen ansehen" },
      automation: { title: "Wiederkehrende Aufgaben abgeben", description: "Wählen Sie wiederkehrende Aufgaben und sehen Sie, was erledigt ist oder Ihre Entscheidung braucht.", cta: "Aufgaben ansehen" },
      maps_content: { title: "Karteneinträge aktualisieren", description: "Prüfen Sie Preise, Fotos, Bewertungen und Buchungslinks. Sehen Sie, was zuerst zu korrigieren ist.", cta: "Eintrag prüfen" },
    },
  },
  el: {
    eyebrow: "Επιλογές ανάπτυξης",
    title: "Από πού θέλετε να ξεκινήσετε;",
    intro: "Η τρέχουσα επιλογή σας εμφανίζεται πρώτη.",
    chooseBusiness: "Επιλέξτε επιχείρηση για να δείτε τις επιλογές.",
    loading: "Φόρτωση επιλογών…",
    loadError: "Δεν φορτώθηκαν οι επιλογές.",
    retry: "Δοκιμάστε ξανά",
    emptyTitle: "Δεν υπάρχουν διαθέσιμες επιλογές",
    emptyDescription: "Ανανεώστε τη σελίδα ή δοκιμάστε αργότερα.",
    accessTitle: "Τι θα είναι διαθέσιμο",
    lockedReason: "Η ενότητα περιλαμβάνεται σε άλλο πρόγραμμα.",
    lockedCta: "Δείτε τα προγράμματα",
    obstacle: "Τι εκκρεμεί",
    statuses: { payment: "Απαιτείται άλλο πρόγραμμα", blocked: "Χρειάζεται προσοχή", action: "Υπάρχει επόμενο βήμα", available: "Έτοιμο για έναρξη" },
    directions: {
      maps: { title: "Ενημερώστε τις καταχωρίσεις σας", description: "Ελέγξτε τιμές, φωτογραφίες, κριτικές και συνδέσμους κρατήσεων. Δείτε τι να διορθώσετε πρώτα.", cta: "Ελέγξτε μια καταχώριση" },
      influencer: { title: "Βρείτε τοπικούς δημιουργούς", description: "Βρείτε δημιουργούς στην περιοχή, συμφωνήστε τους όρους και παρακολουθήστε επισκέψεις και αναρτήσεις.", cta: "Δείτε τους δημιουργούς" },
      partnership: { title: "Βρείτε γειτονικές επιχειρήσεις για συστάσεις", description: "Δείτε με ποιες επιχειρήσεις μπορείτε να ανταλλάσσετε συστάσεις και τι να τους προτείνετε.", cta: "Δείτε τις επιχειρήσεις" },
      content: { title: "Ετοιμάστε αναρτήσεις", description: "Βρείτε ιδέες και προσχέδια με βάση τις υπηρεσίες, τις κριτικές και τα νέα σας.", cta: "Ανοίξτε το περιεχόμενο" },
      average_ticket: { title: "Βρείτε χρήσιμες πρόσθετες υπηρεσίες", description: "Δείτε τι ταιριάζει σε κάθε πελάτη και αν η ομάδα το προτείνει και κλείνει επόμενο ραντεβού.", cta: "Δείτε τις επιλογές" },
      automation: { title: "Αναθέστε επαναλαμβανόμενες εργασίες", description: "Επιλέξτε τακτικές εργασίες και δείτε τι ολοκληρώθηκε και πού χρειάζεται η απόφασή σας.", cta: "Δείτε τις εργασίες" },
      maps_content: { title: "Ενημερώστε τις καταχωρίσεις σας", description: "Ελέγξτε τιμές, φωτογραφίες, κριτικές και συνδέσμους κρατήσεων. Δείτε τι να διορθώσετε πρώτα.", cta: "Ελέγξτε μια καταχώριση" },
    },
  },
  ar: {
    eyebrow: "خيارات النمو",
    title: "من أين تريد أن تبدأ؟",
    intro: "يظهر مسارك الحالي أولًا.",
    chooseBusiness: "اختر نشاطًا تجاريًا لعرض الخيارات.",
    loading: "جارٍ تحميل الخيارات…",
    loadError: "تعذّر تحميل الخيارات.",
    retry: "حاول مجددًا",
    emptyTitle: "لا توجد خيارات متاحة",
    emptyDescription: "حدّث الصفحة أو حاول لاحقًا.",
    accessTitle: "ما الذي سيصبح متاحًا",
    lockedReason: "هذا القسم متاح ضمن باقة أخرى.",
    lockedCta: "عرض الباقات",
    obstacle: "ما الذي يلزم إكماله",
    statuses: { payment: "يلزم اشتراك في باقة أخرى", blocked: "يحتاج إلى مراجعة", action: "الخطوة التالية متاحة", available: "جاهز للبدء" },
    directions: {
      maps: { title: "تحديث ملفات النشاط على الخرائط", description: "راجع الأسعار والصور والمراجعات وروابط الحجز، واعرف ما الذي ينبغي إصلاحه أولًا.", cta: "مراجعة ملف النشاط" },
      influencer: { title: "العثور على صنّاع محتوى محليين", description: "ابحث عن صنّاع محتوى قريبين، واتفق معهم على الشروط وتابع الزيارات والمنشورات.", cta: "عرض صنّاع المحتوى" },
      partnership: { title: "العثور على شركاء لتبادل التوصيات", description: "اعرف الأنشطة القريبة التي يمكنك تبادل إحالات العملاء معها وما الذي يمكنك عرضه عليها.", cta: "عرض الأنشطة" },
      content: { title: "إعداد المنشورات", description: "احصل على أفكار ومسودات مبنية على خدماتك ومراجعاتك وأخبار نشاطك.", cta: "فتح المحتوى" },
      average_ticket: { title: "اختيار خدمات إضافية مناسبة", description: "اعرف ما يناسب كل عميل، وتابع هل يعرضه الفريق ويحجز الموعد التالي.", cta: "عرض الخيارات" },
      automation: { title: "تفويض المهام المتكررة", description: "اختر المهام الدورية وتابع ما أُنجز وما يحتاج إلى قرار منك.", cta: "عرض المهام" },
      maps_content: { title: "تحديث ملفات النشاط على الخرائط", description: "راجع الأسعار والصور والمراجعات وروابط الحجز، واعرف ما الذي ينبغي إصلاحه أولًا.", cta: "مراجعة ملف النشاط" },
    },
  },
  th: {
    eyebrow: "ทางเลือกในการเติบโต",
    title: "อยากเริ่มจากเรื่องไหน",
    intro: "งานที่คุณกำลังทำอยู่จะแสดงเป็นอันดับแรก",
    chooseBusiness: "เลือกธุรกิจเพื่อดูทางเลือก",
    loading: "กำลังโหลดทางเลือก…",
    loadError: "โหลดทางเลือกไม่สำเร็จ",
    retry: "ลองอีกครั้ง",
    emptyTitle: "ยังไม่มีทางเลือก",
    emptyDescription: "รีเฟรชหน้าหรือลองอีกครั้งภายหลัง",
    accessTitle: "สิ่งที่จะเข้าถึงได้",
    lockedReason: "ส่วนนี้อยู่ในแพ็กเกจอื่น",
    lockedCta: "ดูแพ็กเกจ",
    obstacle: "สิ่งที่ต้องแก้ไข",
    statuses: { payment: "ต้องใช้แพ็กเกจอื่น", blocked: "ต้องตรวจสอบ", action: "มีขั้นตอนถัดไป", available: "พร้อมเริ่ม" },
    directions: {
      maps: { title: "อัปเดตโปรไฟล์บนแผนที่", description: "ตรวจราคา รูป รีวิว และลิงก์จอง แล้วดูว่าควรแก้อะไรก่อน", cta: "ตรวจโปรไฟล์" },
      influencer: { title: "หาครีเอเตอร์ในพื้นที่", description: "หาครีเอเตอร์ใกล้ร้าน ตกลงเงื่อนไข และติดตามการเข้าร้านกับโพสต์", cta: "ดูครีเอเตอร์" },
      partnership: { title: "หาธุรกิจที่แนะนำลูกค้าให้กันได้", description: "ดูว่าธุรกิจใกล้ร้านรายไหนส่งลูกค้าให้กันได้และควรเสนออะไร", cta: "ดูธุรกิจ" },
      content: { title: "เตรียมโพสต์", description: "รับไอเดียและร่างโพสต์จากบริการ รีวิว และข่าวของร้าน", cta: "เปิดหน้าคอนเทนต์" },
      average_ticket: { title: "หาบริการเสริมให้เหมาะกับลูกค้า", description: "ดูว่าควรเสนออะไรเพิ่ม แล้วติดตามว่าทีมเสนอและจองคิวครั้งถัดไปหรือยัง", cta: "ดูทางเลือก" },
      automation: { title: "แบ่งเบางานที่ต้องทำซ้ำ", description: "เลือกงานประจำแล้วดูว่างานไหนเสร็จแล้วและงานไหนรอคุณตัดสินใจ", cta: "ดูงาน" },
      maps_content: { title: "อัปเดตโปรไฟล์บนแผนที่", description: "ตรวจราคา รูป รีวิว และลิงก์จอง แล้วดูว่าควรแก้อะไรก่อน", cta: "ตรวจโปรไฟล์" },
    },
  },
  tr: {
    eyebrow: "Büyüme seçenekleri",
    title: "Nereden başlamak istersiniz?",
    intro: "Üzerinde çalıştığınız seçenek ilk sırada görünür.",
    chooseBusiness: "Seçenekleri görmek için bir işletme seçin.",
    loading: "Seçenekler yükleniyor…",
    loadError: "Seçenekler yüklenemedi.",
    retry: "Tekrar dene",
    emptyTitle: "Seçenek bulunamadı",
    emptyDescription: "Sayfayı yenileyin veya daha sonra tekrar deneyin.",
    accessTitle: "Neler açılacak?",
    lockedReason: "Bu bölüm başka bir pakete dahildir.",
    lockedCta: "Paketleri görüntüle",
    obstacle: "Tamamlanması gerekenler",
    statuses: { payment: "Farklı paket gerekiyor", blocked: "İnceleme gerekiyor", action: "Sonraki adım hazır", available: "Başlamaya hazır" },
    directions: {
      maps: { title: "Harita profillerinizi güncelleyin", description: "Fiyatları, fotoğrafları, yorumları ve randevu bağlantılarını kontrol edin. Önce neyi düzelteceğinizi görün.", cta: "Profili kontrol et" },
      influencer: { title: "Yerel içerik üreticileri bulun", description: "Yakındaki üreticileri bulun, koşulları belirleyin ve ziyaretlerle paylaşımları takip edin.", cta: "Üreticileri gör" },
      partnership: { title: "Karşılıklı tavsiye için işletmeler bulun", description: "Hangi işletmelerle müşteri yönlendirebileceğinizi ve onlara ne önerebileceğinizi görün.", cta: "İşletmeleri gör" },
      content: { title: "Gönderilerinizi hazırlayın", description: "Hizmetlerinizden, yorumlardan ve işletme haberlerinden konu ve taslaklar çıkarın.", cta: "İçeriği aç" },
      average_ticket: { title: "Müşteriye uygun ek hizmeti bulun", description: "Ekibin hangi ek hizmetleri sunduğunu ve sonraki randevuyu alıp almadığını takip edin.", cta: "Seçenekleri gör" },
      automation: { title: "Tekrarlanan işleri devredin", description: "Düzenli işleri seçin. Hangilerinin bittiğini ve hangilerinin kararınızı beklediğini görün.", cta: "Görevleri gör" },
      maps_content: { title: "Harita profillerinizi güncelleyin", description: "Fiyatları, fotoğrafları, yorumları ve randevu bağlantılarını kontrol edin. Önce neyi düzelteceğinizi görün.", cta: "Profili kontrol et" },
    },
  },
  ha: {
    eyebrow: "Hanyoyin bunƙasa",
    title: "A ina kake son farawa?",
    intro: "Aikin da kake yi yanzu zai fara bayyana.",
    chooseBusiness: "Zaɓi kasuwanci don ganin hanyoyin.",
    loading: "Ana loda hanyoyin…",
    loadError: "An kasa loda hanyoyin.",
    retry: "Sake gwadawa",
    emptyTitle: "Babu wata hanya tukuna",
    emptyDescription: "Sabunta shafin ko ka sake gwadawa daga baya.",
    accessTitle: "Abin da za ka samu",
    lockedReason: "Ana samun wannan sashe a wani tsarin biyan kuɗi.",
    lockedCta: "Duba tsare-tsaren biyan kuɗi",
    obstacle: "Abin da ya rage",
    statuses: { payment: "Ana buƙatar wani tsari", blocked: "Ana buƙatar dubawa", action: "Akwai mataki na gaba", available: "A shirye a fara" },
    directions: {
      maps: { title: "Sabunta bayananka a taswira", description: "Duba farashi, hotuna, ra’ayoyi da hanyoyin yin alƙawari. Gano abin da ya kamata ka fara gyarawa.", cta: "Duba bayanan taswira" },
      influencer: { title: "Nemo masu wallafa abun ciki na kusa", description: "Nemo masu wallafa abun ciki a yankin, ku amince da sharuɗɗa, ka bi diddigin ziyara da wallafe-wallafe.", cta: "Duba masu wallafa" },
      partnership: { title: "Nemo kasuwancin da za ku tura wa juna abokan ciniki", description: "Gano kasuwancin kusa da za ku iya tura wa juna abokan ciniki da irin tayin da za ka yi musu.", cta: "Duba kasuwanci" },
      content: { title: "Shirya abubuwan da za ka wallafa", description: "Samu ra’ayoyi da rubutun farko daga ayyukanka, ra’ayoyin abokan ciniki da labaran kasuwanci.", cta: "Buɗe abubuwan wallafawa" },
      average_ticket: { title: "Nemo ƙarin aikin da ya dace da abokin ciniki", description: "Gano ƙarin ayyukan da suka dace. Duba ko ma’aikata sun gabatar da su kuma sun tsara ziyara ta gaba.", cta: "Duba zaɓuɓɓuka" },
      automation: { title: "Miƙa ayyukan da ake maimaitawa", description: "Zaɓi ayyukan yau da kullum ka ga waɗanda aka kammala da waɗanda ke jiran shawararka.", cta: "Duba ayyuka" },
      maps_content: { title: "Sabunta bayananka a taswira", description: "Duba farashi, hotuna, ra’ayoyi da hanyoyin yin alƙawari. Gano abin da ya kamata ka fara gyarawa.", cta: "Duba bayanan taswira" },
    },
  },
};

export const growthPathsCopyFor = (language: Language): GrowthPathsCopy => {
  if (language === 'hy') return hy;
  if (language === 'kk') return kk;
  if (language === 'ru') return ru;
  if (language === 'es') return es;
  return additionalGrowthPathsCopy[language] ?? en;
};
