import type { PublicLeadJourneyCopy } from "../content/publicGrowthCopy";
export type { PublicLeadJourneyCopy } from "../content/publicGrowthCopy";
import { publicGrowthCopy as ru } from "../content/publicGrowthCopy";
import type { LeadJourneyDirection } from '@/lib/leadJourney';
import type { Language } from './LanguageContext.logic';
import { growthPathsCopyFor } from './growthPathsCopy';




const en: PublicLeadJourneyCopy = {
  seoTitle: 'LocalOS features for your business',
  seoDescription: 'Explore six LocalOS features: local creators, nearby businesses, listings, content, average ticket, or automation.',
  loading: 'Loading your opportunities…', unavailableTitle: 'This personal link is unavailable', unavailableBack: 'Back to LocalOS',
  allDirections: 'All features', home: 'Back to home', eyebrow: '6 features', title: 'Explore LocalOS features',
  intro: 'See what each feature does and how to get started.', customers: 'Customers', customersIntro: 'Local creators, nearby businesses, and listings.', work: 'Content and automation',
  moreOptions: 'More options:', secondary: 'Available to explore after registration', defaultChoice: 'View opportunity', resultPreview: 'This is a preview of what the result contains, not completed work.',
  howItWorks: 'How it works', processRoles: 'Roles in the process', businessRoleTitle: 'What your business does', localosRoleTitle: 'What LocalOS does', publicExample: 'View a public example',
  continueTitle: 'Continue with this feature', continueText: 'After registration, LocalOS opens the relevant workspace. Nothing is sent or published automatically.', continueButton: 'Continue in LocalOS',
  recommendedMechanic: 'Recommended approach', openDirection: 'Open this feature', openDirectionText: 'Create a business profile. LocalOS will save your choice and open the right workspace.',
  approvalNote: 'External messages and changes still require your approval.', otherTitle: 'What else you can improve', otherText: 'You can review other areas later. Your selected action will stay saved.', prepareError: 'Could not prepare the result',
  genericSteps: [
    { title: 'Add the business context', description: 'Provide only the details needed to get started.' },
    { title: 'Review the prepared result', description: 'LocalOS shows the candidates, checks, or draft before anything is used.' },
    { title: 'Approve the next step', description: 'External messages, publications, and changes wait for your confirmation.' },
  ],
  businessRole: 'You choose a feature, review the prepared result, and approve any external action.',
  localosRole: 'LocalOS checks the available data, prepares a useful next step, and keeps the result in one workspace.',
  prepareLabel: 'Show a personal preview', directionResultTitle: 'Your preview is ready',
  directionResultPreview: ['A clear first step', 'The evidence used for the recommendation', 'The next action waiting for your review'],
  lockedResult: 'Create a business profile to open the full result.',
};

const hy: PublicLeadJourneyCopy = {
  seoTitle: "Վեց LocalOS ուղղություններ ձեր բիզնեսի համար",
  seoDescription: "Ընտրեք վեց ուղղություններից մեկը՝ տեղական ստեղծողներ, մոտակա ձեռնարկություններ, ցուցակներ, բովանդակություն, միջին տոմս կամ ավտոմատացում:",
  loading: "Ձեր հնարավորությունները բեռնվում են…", unavailableTitle: "Այս անձնական հղումն անհասանելի է", unavailableBack: "Վերադարձ դեպի LocalOS",
  allDirections: "Բոլոր ուղղությունները", home: "Վերադարձ դեպի տուն", eyebrow: "6 ուղղություն", title: "Ընտրեք ուղղություն",
  intro: "Բացեք ուղղություն՝ տեսնելու, թե ինչպես է այն աշխատում և որտեղից սկսել:", customers: "Հաճախորդներ", customersIntro: "Տեղական հեղինակներ, մոտակա ձեռնարկություններ և ցանկեր:", work: "Բովանդակություն և ավտոմատացում",
  moreOptions: "Լրացուցիչ ընտրանքներ.", secondary: "Հասանելի է ուսումնասիրել գրանցումից հետո", defaultChoice: "Դիտեք հնարավորությունը", resultPreview: "Սա նախադիտում է, թե ինչ է պարունակում արդյունքը, այլ ոչ թե ավարտված աշխատանք:",
  howItWorks: "Ինչպես է այն աշխատում", processRoles: "Դերերը գործընթացում", businessRoleTitle: "Ինչ է անում ձեր բիզնեսը", localosRoleTitle: "Ինչ է անում LocalOS-ը", publicExample: "Դիտեք հանրային օրինակ",
  continueTitle: "Շարունակեք այս ուղղությամբ", continueText: "Գրանցվելուց հետո LocalOS-ը բացում է համապատասխան աշխատանքային տարածքը։ Ոչինչ ինքնաբերաբար չի ուղարկվում կամ հրապարակվում:", continueButton: "Շարունակեք LocalOS-ում",
  recommendedMechanic: "Առաջարկվող մոտեցում", openDirection: "Բացեք ընտրված ուղղությունը", openDirectionText: "Ստեղծեք բիզնեսի պրոֆիլ: LocalOS-ը կպահի ձեր ընտրությունը և կբացի ճիշտ աշխատանքային տարածքը:",
  approvalNote: "Արտաքին հաղորդագրություններն ու փոփոխությունները դեռ պահանջում են ձեր հաստատումը:", otherTitle: "Էլ ինչ կարող եք բարելավել", otherText: "Դուք կարող եք ավելի ուշ վերանայել այլ ոլորտներ: Ձեր ընտրած գործողությունը կպահպանվի:", prepareError: "Չհաջողվեց պատրաստել արդյունքը",
  genericSteps: [
    { title: "Ավելացրեք բիզնեսի համատեքստը", description: "Տրամադրեք միայն այս ուղղությունը վերանայելու համար անհրաժեշտ մանրամասները:" },
    { title: "Վերանայեք պատրաստված արդյունքը", description: "LocalOS-ը ցույց է տալիս թեկնածուներին, ստուգումները կամ նախագիծը նախքան որևէ բան օգտագործելը:" },
    { title: "Հաստատեք հաջորդ քայլը", description: "Արտաքին հաղորդագրությունները, հրապարակումները և փոփոխությունները սպասում են ձեր հաստատմանը:" },
  ],
  businessRole: "Դուք ընտրում եք ուղղությունը, վերանայում եք պատրաստված արդյունքը և հաստատում ցանկացած արտաքին գործողություն։",
  localosRole: "LocalOS-ը ստուգում է առկա տվյալները, պատրաստում է օգտակար հաջորդ քայլը և արդյունքը պահում մեկ աշխատանքային տարածքում:",
  prepareLabel: "Ցույց տալ անձնական նախադիտում", directionResultTitle: "Ձեր նախադիտումը պատրաստ է",
  directionResultPreview: ["Հստակ առաջին քայլ", "Առաջարկության համար օգտագործված ապացույցները", "Հաջորդ գործողությունը սպասում է ձեր վերանայմանը"],
  lockedResult: "Ստեղծեք բիզնեսի պրոֆիլ՝ ամբողջական արդյունքը բացելու համար:",
};
const kk: PublicLeadJourneyCopy = {
  seoTitle: "Бизнеске арналған LocalOS алты бағыты",
  seoDescription: "Алты аймақтың бірін таңдаңыз: авторлар, жақын маңдағы кәсіпорындар, карталар, мазмұн, орташа есепшот немесе автоматтандыру.",
  loading: "Жеке мүмкіндіктер жүктелуде...", unavailableTitle: "Жеке сілтеме қолжетімді емес", unavailableBack: "LocalOS дегенге қайта келу",
  allDirections: "Барлық бағыттар", home: "Үй", eyebrow: "6 бағыт", title: "Бағытты таңдаңыз",
  intro: "Оның қалай жұмыс істейтінін және неден бастау керектігін көру үшін бағытты ашыңыз.", customers: "Клиенттер", customersIntro: "Авторлар, жақын маңдағы кәсіпорындар және карталар.", work: "Мазмұн және автоматтандыру",
  moreOptions: "Қосымша опциялар:", secondary: "Тіркелгеннен кейін зерттеуге болады", defaultChoice: "Мүмкіндік көру", resultPreview: "Бұл аяқталмаған жұмыс емес, нәтиже құрамының алдын ала көрінісі.",
  howItWorks: "Бұл қалай жұмыс істейді", processRoles: "Процесстегі рөлдер", businessRoleTitle: "Бизнес не істейді", localosRoleTitle: "LocalOS не істейді?", publicExample: "Жалпыға ортақ мысалды қараңыз",
  continueTitle: "Осы бағытты жалғастырыңыз", continueText: "Тіркелгеннен кейін қажетті бөлім ашылады. Біріншіден, сіз бизнес мәліметтерін толтырып, кандидаттарды немесе шолуларды көресіз - автоматты түрде жіберу немесе жариялау жоқ.", continueButton: "LocalOS жүйесіне өтіңіз",
  recommendedMechanic: "Ұсынылатын механика", openDirection: "Таңдалған бағытты ашыңыз", openDirectionText: "Бизнес профилін жасаңыз. Таңдау сақталады, ал тіркелгі қажетті бөлімді ашады.",
  approvalNote: "Сыртқы жіберулер мен өзгертулер қолмен растауға жатады.", otherTitle: "Тағы нені жақсартуға болады", otherText: "Басқа аймақтарды кейінірек көруге болады - таңдалған әрекет сақталады.", prepareError: "Нәтижені дайындау мүмкін болмады",
  genericSteps: [], businessRole: '', localosRole: '', prepareLabel: '', directionResultTitle: '', directionResultPreview: [], lockedResult: '',
};

const es: PublicLeadJourneyCopy = {
  seoTitle: 'Seis direcciones de LocalOS para tu negocio',
  seoDescription: 'Elige una de seis direcciones: creadores locales, negocios cercanos, fichas, contenido, ticket medio o automatización.',
  loading: 'Cargando tus oportunidades…', unavailableTitle: 'Este enlace personal no está disponible', unavailableBack: 'Volver a LocalOS',
  allDirections: 'Todas las direcciones', home: 'Volver al inicio', eyebrow: '6 direcciones', title: 'Elige una dirección',
  intro: 'Abre una dirección para ver cómo funciona y por dónde empezar.', customers: 'Clientes', customersIntro: 'Creadores locales, negocios cercanos y fichas.', work: 'Contenido y automatización',
  moreOptions: 'Más opciones:', secondary: 'Disponible para explorar después de registrarte', defaultChoice: 'Ver oportunidad', resultPreview: 'Esta es una vista previa del resultado, no un trabajo ya realizado.',
  howItWorks: 'Cómo funciona', processRoles: 'Funciones en el proceso', businessRoleTitle: 'Qué hace tu negocio', localosRoleTitle: 'Qué hace LocalOS', publicExample: 'Ver un ejemplo público',
  continueTitle: 'Continuar con esta dirección', continueText: 'Después del registro, LocalOS abrirá el espacio adecuado. Nada se envía ni se publica automáticamente.', continueButton: 'Continuar en LocalOS',
  recommendedMechanic: 'Enfoque recomendado', openDirection: 'Abrir la dirección elegida', openDirectionText: 'Crea un perfil de negocio. LocalOS guardará tu elección y abrirá el espacio adecuado.',
  approvalNote: 'Los mensajes externos y los cambios siguen requiriendo tu aprobación.', otherTitle: 'Qué más puedes mejorar', otherText: 'Puedes revisar otras áreas más tarde. La acción elegida quedará guardada.', prepareError: 'No se pudo preparar el resultado',
  genericSteps: [
    { title: 'Añade el contexto del negocio', description: 'Indica solo los datos necesarios para revisar esta dirección.' },
    { title: 'Revisa el resultado preparado', description: 'LocalOS muestra los candidatos, comprobaciones o borradores antes de usarlos.' },
    { title: 'Aprueba el siguiente paso', description: 'Los mensajes, publicaciones y cambios externos esperan tu confirmación.' },
  ],
  businessRole: 'Eliges la dirección, revisas el resultado preparado y apruebas cualquier acción externa.',
  localosRole: 'LocalOS comprueba los datos disponibles, prepara un siguiente paso útil y guarda el resultado en un solo espacio.',
  prepareLabel: 'Mostrar una vista previa personal', directionResultTitle: 'Tu vista previa está lista',
  directionResultPreview: ['Un primer paso claro', 'Las pruebas usadas para la recomendación', 'La siguiente acción pendiente de tu revisión'],
  lockedResult: 'Crea un perfil de negocio para abrir el resultado completo.',
};

const publicFeatureHeadings: Partial<Record<Language, Pick<PublicLeadJourneyCopy, "seoTitle" | "seoDescription" | "allDirections" | "home" | "eyebrow" | "title" | "intro" | "customers" | "customersIntro" | "work">>> = {
  fr: {
    seoTitle: "Les fonctionnalités de LocalOS",
    seoDescription: "Découvrez six fonctionnalités pour attirer des clients, préparer vos contenus et automatiser vos tâches.",
    allDirections: "Toutes les fonctionnalités",
    home: "Retour à l’accueil",
    eyebrow: "6 fonctionnalités",
    title: "Découvrez les fonctionnalités de LocalOS",
    intro: "Voyez à quoi sert chaque fonctionnalité et comment démarrer.",
    customers: "Attirer des clients",
    customersIntro: "Créateurs locaux, commerces voisins et fiches sur les cartes.",
    work: "Contenu et automatisation",
  },
  de: {
    seoTitle: "Funktionen von LocalOS",
    seoDescription: "Entdecken Sie sechs Funktionen für Kundengewinnung, Inhalte und wiederkehrende Aufgaben.",
    allDirections: "Alle Funktionen",
    home: "Zur Startseite",
    eyebrow: "6 Funktionen",
    title: "Entdecken Sie die Funktionen von LocalOS",
    intro: "Sehen Sie, was jede Funktion bietet und wie Sie starten.",
    customers: "Kunden gewinnen",
    customersIntro: "Lokale Creator, Betriebe in der Nähe und Karteneinträge.",
    work: "Inhalte und Automatisierung",
  },
  el: {
    seoTitle: "Λειτουργίες του LocalOS",
    seoDescription: "Δείτε έξι λειτουργίες για προσέλκυση πελατών, περιεχόμενο και αυτοματοποίηση.",
    allDirections: "Όλες οι λειτουργίες",
    home: "Στην αρχική",
    eyebrow: "6 λειτουργίες",
    title: "Γνωρίστε τις λειτουργίες του LocalOS",
    intro: "Δείτε τι προσφέρει κάθε λειτουργία και πώς να ξεκινήσετε.",
    customers: "Προσέλκυση πελατών",
    customersIntro: "Τοπικοί δημιουργοί, γειτονικές επιχειρήσεις και καταχωρίσεις σε χάρτες.",
    work: "Περιεχόμενο και αυτοματοποίηση",
  },
  ar: {
    seoTitle: "ميزات LocalOS",
    seoDescription: "تعرّف على ست ميزات لجذب العملاء وإعداد المحتوى وأتمتة المهام.",
    allDirections: "كل الميزات",
    home: "العودة إلى الرئيسية",
    eyebrow: "6 ميزات",
    title: "استكشف ميزات LocalOS",
    intro: "تعرّف على ما تتيحه كل ميزة وكيف تبدأ باستخدامها.",
    customers: "جذب العملاء",
    customersIntro: "صنّاع محتوى محليون وأنشطة قريبة وملفات على الخرائط.",
    work: "المحتوى والأتمتة",
  },
  th: {
    seoTitle: "ฟีเจอร์ของ LocalOS",
    seoDescription: "สำรวจหกฟีเจอร์สำหรับหาลูกค้า เตรียมคอนเทนต์ และจัดการงานซ้ำ ๆ",
    allDirections: "ฟีเจอร์ทั้งหมด",
    home: "กลับหน้าแรก",
    eyebrow: "6 ฟีเจอร์",
    title: "สำรวจฟีเจอร์ของ LocalOS",
    intro: "ดูว่าแต่ละฟีเจอร์ช่วยอะไรและเริ่มใช้ได้อย่างไร",
    customers: "หาลูกค้า",
    customersIntro: "ครีเอเตอร์ในพื้นที่ ธุรกิจใกล้เคียง และโปรไฟล์บนแผนที่",
    work: "คอนเทนต์และระบบอัตโนมัติ",
  },
  tr: {
    seoTitle: "LocalOS özellikleri",
    seoDescription: "Müşteri bulmak, içerik hazırlamak ve tekrarlanan işleri otomatikleştirmek için altı özelliği keşfedin.",
    allDirections: "Tüm özellikler",
    home: "Ana sayfaya dön",
    eyebrow: "6 özellik",
    title: "LocalOS özelliklerini keşfedin",
    intro: "Her özelliğin ne işe yaradığını ve nasıl başlayacağınızı görün.",
    customers: "Müşteri kazanma",
    customersIntro: "Yerel içerik üreticileri, yakındaki işletmeler ve harita profilleri.",
    work: "İçerik ve otomasyon",
  },
  ha: {
    seoTitle: "Fasalolin LocalOS",
    seoDescription: "Gano fasali shida don samun abokan ciniki, shirya wallafe-wallafe da sauƙaƙa ayyuka.",
    allDirections: "Duk fasaloli",
    home: "Komawa shafin farko",
    eyebrow: "Fasali 6",
    title: "Gano fasalolin LocalOS",
    intro: "Duba abin da kowane fasali yake yi da yadda za ka fara.",
    customers: "Samun abokan ciniki",
    customersIntro: "Masu wallafawa na kusa, kasuwancin yankinku da bayanai a taswira.",
    work: "Wallafa abun ciki da sarrafa aiki ta atomatik",
  },
};

export const publicLeadJourneyCopyFor = (language: Language): PublicLeadJourneyCopy => {
  if (language === 'hy') return hy;
  if (language === 'kk') return kk;
  if (language === 'ru') return ru;
  if (language === 'es') return es;
  return { ...en, ...publicFeatureHeadings[language] };
};

export const localizePublicLeadJourneyDirections = (
  directions: LeadJourneyDirection[],
  language: Language,
): LeadJourneyDirection[] => {
  if (language === 'ru') return directions;
  const pageCopy = publicLeadJourneyCopyFor(language);
  const directionCopy = growthPathsCopyFor(language).directions;
  return directions.map((direction) => {
    const flowKey = direction.key === 'influencers' ? 'influencer' : direction.key === 'partnerships' ? 'partnership' : direction.key;
    const localized = directionCopy[flowKey];
    return {
      ...direction,
      eyebrow: localized.title,
      title: localized.title,
      preview: localized.description,
      choiceCta: localized.cta,
      detailTitle: localized.title,
      detail: localized.description,
      steps: pageCopy.genericSteps,
      detailSections: undefined,
      continueTitle: pageCopy.continueTitle,
      continueText: pageCopy.continueText,
      today: { title: localized.title, description: localized.description, cta: localized.cta },
      businessRole: pageCopy.businessRole,
      localosRole: pageCopy.localosRole,
      prepareLabel: pageCopy.prepareLabel,
      resultTitle: pageCopy.directionResultTitle,
      resultPreview: pageCopy.directionResultPreview,
      lockedResult: pageCopy.lockedResult,
    };
  });
};
