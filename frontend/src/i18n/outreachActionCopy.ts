import type { Language } from './LanguageContext.logic';

const sourceLabels = [
  'Посмотреть компании', 'Посмотреть письма', 'Посмотреть отправку', 'Посмотреть ответы',
  'Пополнить баланс', 'Проверить письма', 'Настроить отправителя', 'Посмотреть условия поиска',
  'Продолжить подготовку писем', 'Продолжить поиск и проверку', 'Начать поиск',
  'Приостановить поиск', 'Приостановить подготовку писем', 'Приостановить работу',
  'Разобрать причину', 'Подготовить письма',
];

type ActionLabels = readonly [string, string, string, string, string, string, string, string, string, string, string, string, string, string, string, string];

const actionCopy: Record<Exclude<Language, 'ru'>, ActionLabels> = {
  en: ['View businesses', 'View emails', 'View sending queue', 'View replies', 'Add credits', 'Review emails', 'Set up the sender', 'View search criteria', 'Resume drafting emails', 'Resume search and review', 'Start search', 'Pause search', 'Pause email drafting', 'Pause work', 'Find out what happened', 'Draft emails'],
  es: ['Ver negocios', 'Ver correos', 'Ver cola de envío', 'Ver respuestas', 'Añadir créditos', 'Revisar correos', 'Configurar el remitente', 'Ver criterios de búsqueda', 'Reanudar la redacción', 'Reanudar la búsqueda y la revisión', 'Iniciar búsqueda', 'Pausar búsqueda', 'Pausar la redacción', 'Pausar el trabajo', 'Ver qué ha pasado', 'Redactar correos'],
  fr: ['Voir les entreprises', 'Voir les e-mails', 'Voir la file d’envoi', 'Voir les réponses', 'Ajouter des crédits', 'Vérifier les e-mails', 'Configurer l’expéditeur', 'Voir les critères de recherche', 'Reprendre la rédaction', 'Reprendre la recherche et la vérification', 'Lancer la recherche', 'Mettre la recherche en pause', 'Mettre la rédaction en pause', 'Mettre le travail en pause', 'Voir ce qui s’est passé', 'Rédiger les e-mails'],
  de: ['Unternehmen ansehen', 'E-Mails ansehen', 'Versandwarteschlange ansehen', 'Antworten ansehen', 'Guthaben aufladen', 'E-Mails prüfen', 'Absender einrichten', 'Suchkriterien ansehen', 'E-Mails weiter vorbereiten', 'Suche und Prüfung fortsetzen', 'Suche starten', 'Suche pausieren', 'E-Mail-Erstellung pausieren', 'Bearbeitung pausieren', 'Grund ansehen', 'E-Mails vorbereiten'],
  kk: ['Компанияларды көру', 'Хаттарды көру', 'Жіберу кезегін көру', 'Жауаптарды көру', 'Теңгерімді толтыру', 'Хаттарды тексеру', 'Жіберушіні баптау', 'Іздеу шарттарын көру', 'Хат дайындауды жалғастыру', 'Іздеу мен тексеруді жалғастыру', 'Іздеуді бастау', 'Іздеуді уақытша тоқтату', 'Хат дайындауды уақытша тоқтату', 'Жұмысты уақытша тоқтату', 'Себебін білу', 'Хаттарды дайындау'],
  tr: ['İşletmeleri gör', 'E-postaları gör', 'Gönderim sırasını gör', 'Yanıtları gör', 'Bakiye yükle', 'E-postaları incele', 'Göndereni ayarla', 'Arama ölçütlerini gör', 'E-posta hazırlamaya devam et', 'Arama ve kontrole devam et', 'Aramayı başlat', 'Aramayı duraklat', 'E-posta hazırlamayı duraklat', 'Çalışmayı duraklat', 'Nedenini gör', 'E-posta taslaklarını hazırla'],
  el: ['Δείτε τις επιχειρήσεις', 'Δείτε τα email', 'Δείτε την ουρά αποστολής', 'Δείτε τις απαντήσεις', 'Προσθέστε μονάδες', 'Ελέγξτε τα email', 'Ρυθμίστε τον αποστολέα', 'Δείτε τα κριτήρια αναζήτησης', 'Συνεχίστε τη σύνταξη email', 'Συνεχίστε την αναζήτηση και τον έλεγχο', 'Ξεκινήστε την αναζήτηση', 'Παύση αναζήτησης', 'Παύση σύνταξης email', 'Παύση εργασίας', 'Δείτε τι συνέβη', 'Συντάξτε τα email'],
  ar: ['عرض الأنشطة التجارية', 'عرض الرسائل', 'عرض قائمة الإرسال', 'عرض الردود', 'شحن الرصيد', 'مراجعة الرسائل', 'إعداد المرسِل', 'عرض معايير البحث', 'متابعة إعداد الرسائل', 'متابعة البحث والتحقق', 'بدء البحث', 'إيقاف البحث مؤقتًا', 'إيقاف إعداد الرسائل مؤقتًا', 'إيقاف العمل مؤقتًا', 'معرفة السبب', 'إعداد الرسائل'],
  ha: ['Duba kamfanoni', 'Duba imel', 'Duba jerin imel da za a aika', 'Duba amsoshi', 'Ƙara kiredit', 'Bincika imel', 'Saita mai aikawa', 'Duba sharuddan bincike', 'Ci gaba da shirya imel', 'Ci gaba da bincike da tantancewa', 'Fara bincike', 'Dakata da bincike', 'Dakata da shirya imel', 'Dakata da aikin', 'Duba dalilin', 'Shirya imel'],
  hy: ['Դիտել ընկերությունները', 'Դիտել նամակները', 'Դիտել ուղարկման հերթը', 'Դիտել պատասխանները', 'Համալրել հաշվեկշիռը', 'Ստուգել նամակները', 'Կարգավորել ուղարկողին', 'Դիտել որոնման չափանիշները', 'Շարունակել նամակների պատրաստումը', 'Շարունակել որոնումն ու ստուգումը', 'Սկսել որոնումը', 'Ժամանակավորապես դադարեցնել որոնումը', 'Ժամանակավորապես դադարեցնել նամակների պատրաստումը', 'Ժամանակավորապես դադարեցնել աշխատանքը', 'Պարզել պատճառը', 'Պատրաստել նամակները'],
  th: ['ดูรายชื่อธุรกิจ', 'ดูอีเมล', 'ดูคิวส่งอีเมล', 'ดูคำตอบ', 'เติมเครดิต', 'ตรวจอีเมล', 'ตั้งค่าผู้ส่ง', 'ดูเกณฑ์การค้นหา', 'ร่างอีเมลต่อ', 'ค้นหาและตรวจสอบต่อ', 'เริ่มค้นหา', 'พักการค้นหา', 'พักการร่างอีเมล', 'พักงาน', 'ดูสาเหตุ', 'ร่างอีเมล'],
};

export function outreachActionLabel(label: string, language: Language) {
  if (language === 'ru') return label;
  return actionCopy[language][sourceLabels.indexOf(label)] ?? label;
}
