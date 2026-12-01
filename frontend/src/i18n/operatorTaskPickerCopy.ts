import type { Language } from "./LanguageContext.logic";

type TaskPickerCopy = readonly [
  description: string, noSelection: string, empty: string, search: string, status: string,
];

export const operatorTaskPickerCopy: Record<Language, TaskPickerCopy> = {
  ru: ["Выберите поиск, чтобы продолжить работу в чате.", "Без выбранного поиска", "Поисков пока нет. Опишите задачу в чате.", "Поиск компаний", "Посмотреть состояние"],
  en: ["Choose a search to continue working on it in chat.", "Continue without a search", "No searches yet. Describe what you’re looking for in chat.", "Business search", "View status"],
  es: ["Elige una búsqueda para continuar en el chat.", "Continuar sin elegir una búsqueda", "Aún no hay búsquedas. Cuéntanos qué buscas en el chat.", "Búsqueda de negocios", "Ver estado"],
  fr: ["Choisissez une recherche pour la reprendre dans le chat.", "Continuer sans choisir de recherche", "Aucune recherche pour le moment. Indiquez ce que vous cherchez dans le chat.", "Recherche d’entreprises", "Voir le statut"],
  de: ["Wählen Sie eine Suche aus, um sie im Chat fortzusetzen.", "Ohne ausgewählte Suche fortfahren", "Es gibt noch keine Suchen. Beschreiben Sie im Chat, was Sie suchen.", "Unternehmenssuche", "Status ansehen"],
  kk: ["Чатта жалғастыру үшін іздеуді таңдаңыз.", "Іздеуді таңдамай жалғастыру", "Әзірге іздеу жоқ. Не іздейтініңізді чатта жазыңыз.", "Компанияларды іздеу", "Күйін көру"],
  tr: ["Sohbette devam etmek için bir arama seçin.", "Arama seçmeden devam et", "Henüz arama yok. Ne aradığınızı sohbette anlatın.", "İşletme araması", "Durumu gör"],
  el: ["Επιλέξτε μια αναζήτηση για να τη συνεχίσετε στη συνομιλία.", "Συνέχεια χωρίς επιλογή αναζήτησης", "Δεν υπάρχουν ακόμα αναζητήσεις. Περιγράψτε στη συνομιλία τι ψάχνετε.", "Αναζήτηση επιχειρήσεων", "Δείτε την κατάσταση"],
  ar: ["اختر عملية بحث لمتابعتها في المحادثة.", "المتابعة دون اختيار بحث", "لا توجد عمليات بحث بعد. اكتب في المحادثة ما تبحث عنه.", "البحث عن أنشطة تجارية", "عرض الحالة"],
  ha: ["Zaɓi binciken da kake son ci gaba da shi a hira.", "Ci gaba ba tare da zaɓen bincike ba", "Babu bincike tukuna. Faɗi abin da kake nema a hira.", "Binciken kamfanoni", "Duba matsayin bincike"],
  hy: ["Ընտրեք որոնումը՝ զրույցում այն շարունակելու համար։", "Շարունակել առանց որոնում ընտրելու", "Որոնումներ դեռ չկան։ Զրույցում գրեք՝ ինչ եք փնտրում։", "Ընկերությունների որոնում", "Դիտել կարգավիճակը"],
  th: ["เลือกการค้นหาที่ต้องการทำต่อในแชต", "ทำต่อโดยไม่เลือกการค้นหา", "ยังไม่มีการค้นหา บอกในแชตว่าคุณกำลังหาอะไร", "ค้นหาธุรกิจ", "ดูสถานะ"],
};

const statusLabels = [
  "Проверяем компании и контакты", "Ищем компании", "Готовим письма", "Отправляем",
  "Ожидаем ответы", "Результаты готовы", "Требуется действие", "Поиск остановлен",
  "На паузе", "Ожидает запуска", "Есть ответы", "Отправка ожидает запуска", "Письма готовы",
];

type TaskStatusCopy = readonly [
  checking: string, searching: string, drafting: string, sending: string, awaitingReplies: string,
  completed: string, needsAttention: string, stopped: string, paused: string, queued: string,
  replies: string, sendingQueued: string, draftsReady: string,
];

const statusCopy: Record<Exclude<Language, "ru">, TaskStatusCopy> = {
  en: ["Checking businesses and contacts", "Finding businesses", "Drafting emails", "Sending", "Waiting for replies", "Results ready", "Action needed", "Search stopped", "Paused", "Waiting to start", "Replies received", "Waiting to send", "Drafts ready"],
  es: ["Comprobando negocios y contactos", "Buscando negocios", "Preparando correos", "Enviando", "Esperando respuestas", "Resultados listos", "Requiere una acción", "Búsqueda detenida", "En pausa", "Pendiente de inicio", "Hay respuestas", "Pendiente de envío", "Borradores listos"],
  fr: ["Vérification des entreprises et des contacts", "Recherche d’entreprises", "Préparation des e-mails", "Envoi en cours", "En attente de réponses", "Résultats disponibles", "Action requise", "Recherche arrêtée", "En pause", "En attente de lancement", "Réponses reçues", "En attente d’envoi", "Brouillons prêts"],
  de: ["Unternehmen und Kontakte werden geprüft", "Unternehmen werden gesucht", "E-Mails werden vorbereitet", "Wird gesendet", "Wartet auf Antworten", "Ergebnisse liegen vor", "Aktion erforderlich", "Suche gestoppt", "Pausiert", "Wartet auf Start", "Antworten eingegangen", "Wartet auf Versand", "Entwürfe sind fertig"],
  kk: ["Компаниялар мен байланыс деректерін тексеріп жатырмыз", "Компанияларды іздеп жатырмыз", "Хаттарды дайындап жатырмыз", "Жіберіліп жатыр", "Жауап күтіп отырмыз", "Нәтижелер дайын", "Әрекет қажет", "Іздеу тоқтатылды", "Уақытша тоқтатылды", "Басталуды күтуде", "Жауаптар келді", "Жіберуді күтуде", "Хат жобалары дайын"],
  tr: ["İşletmeler ve iletişim bilgileri kontrol ediliyor", "İşletmeler aranıyor", "E-postalar hazırlanıyor", "Gönderiliyor", "Yanıt bekleniyor", "Sonuçlar hazır", "İşlem gerekiyor", "Arama durduruldu", "Duraklatıldı", "Başlamayı bekliyor", "Yanıt geldi", "Gönderim bekleniyor", "Taslaklar hazır"],
  el: ["Έλεγχος επιχειρήσεων και επαφών", "Αναζήτηση επιχειρήσεων", "Προετοιμασία email", "Αποστολή", "Αναμονή απαντήσεων", "Τα αποτελέσματα είναι έτοιμα", "Χρειάζεται ενέργεια", "Η αναζήτηση σταμάτησε", "Σε παύση", "Αναμονή έναρξης", "Έχουν έρθει απαντήσεις", "Αναμονή αποστολής", "Τα προσχέδια είναι έτοιμα"],
  ar: ["جارٍ التحقق من الأنشطة وبيانات الاتصال", "جارٍ البحث عن أنشطة", "جارٍ إعداد الرسائل", "جارٍ الإرسال", "بانتظار الردود", "النتائج جاهزة", "يلزم إجراء", "توقف البحث", "متوقف مؤقتًا", "بانتظار البدء", "وصلت ردود", "بانتظار الإرسال", "المسودات جاهزة"],
  ha: ["Ana duba kamfanoni da bayanan tuntuɓa", "Ana neman kamfanoni", "Ana shirya imel", "Ana aikawa", "Ana jiran amsoshi", "Sakamako ya shirya", "Ana buƙatar mataki", "An dakatar da bincike", "An ɗan dakata", "Ana jiran farawa", "An samu amsoshi", "Ana jiran aikawa", "Daftarin imel ya shirya"],
  hy: ["Ստուգվում են ընկերություններն ու կոնտակտները", "Ընկերությունների որոնում", "Նամակների պատրաստում", "Ուղարկվում է", "Սպասում է պատասխանների", "Արդյունքները պատրաստ են", "Գործողություն է պետք", "Որոնումը դադարեցվել է", "Ժամանակավորապես դադարեցված է", "Սպասում է մեկնարկի", "Պատասխաններ կան", "Սպասում է ուղարկման", "Սևագրերը պատրաստ են"],
  th: ["กำลังตรวจข้อมูลธุรกิจและช่องทางติดต่อ", "กำลังค้นหาธุรกิจ", "กำลังร่างอีเมล", "กำลังส่ง", "รอคำตอบ", "ผลลัพธ์พร้อมแล้ว", "ต้องดำเนินการ", "หยุดค้นหาแล้ว", "พักไว้", "รอเริ่มงาน", "มีคำตอบแล้ว", "รอส่ง", "แบบร่างพร้อมแล้ว"],
};

export function operatorTaskStatusLabel(label: string | undefined, language: Language) {
  if (!label) return undefined;
  if (language === "ru") return label;
  const index = statusLabels.indexOf(label);
  return index < 0 ? undefined : statusCopy[language][index];
}
