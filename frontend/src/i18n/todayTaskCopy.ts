import type { Language } from './LanguageContext.logic';
import { workNavigationCopy } from '@/lib/workNavigation';

const taskCopy: Record<Language, readonly [plan: string, openPlan: string, openPost: string, openTask: string, continueWork: string, chosen: string]> = {
  ru: ['Контент-план', 'Открыть контент-план', 'Открыть пост', 'Разобрать задачу', 'Продолжить работу', 'Ваше выбранное направление работы.'],
  en: ['Content plan', 'Open content plan', 'Open post', 'Open task', 'Continue working', 'The area you chose to focus on.'],
  es: ['Plan de contenidos', 'Abrir plan de contenidos', 'Abrir publicación', 'Abrir tarea', 'Continuar', 'El área que elegiste como prioridad.'],
  fr: ['Plan de contenu', 'Ouvrir le plan de contenu', 'Ouvrir la publication', 'Ouvrir la tâche', 'Reprendre le travail', 'Le domaine sur lequel vous avez choisi de travailler.'],
  de: ['Redaktionsplan', 'Redaktionsplan öffnen', 'Beitrag öffnen', 'Aufgabe öffnen', 'Weiterarbeiten', 'Der Bereich, auf den Sie sich konzentrieren möchten.'],
  el: ['Πλάνο περιεχομένου', 'Άνοιγμα πλάνου περιεχομένου', 'Άνοιγμα ανάρτησης', 'Άνοιγμα εργασίας', 'Συνέχεια εργασίας', 'Ο τομέας στον οποίο επιλέξατε να εστιάσετε.'],
  tr: ['İçerik planı', 'İçerik planını aç', 'Gönderiyi aç', 'Görevi aç', 'Çalışmaya devam et', 'Öncelik verdiğiniz çalışma alanı.'],
  ar: ['خطة المحتوى', 'فتح خطة المحتوى', 'فتح المنشور', 'فتح المهمة', 'متابعة العمل', 'المجال الذي اخترت التركيز عليه.'],
  th: ['แผนคอนเทนต์', 'เปิดแผนคอนเทนต์', 'เปิดโพสต์', 'เปิดงาน', 'ทำงานต่อ', 'ด้านงานที่คุณเลือกให้ความสำคัญ'],
  hy: ['Բովանդակության պլան', 'Բացել բովանդակության պլանը', 'Բացել գրառումը', 'Բացել առաջադրանքը', 'Շարունակել աշխատանքը', 'Ուղղությունը, որի վրա ընտրել եք կենտրոնանալ։'],
  ha: ['Tsarin abun ciki', 'Buɗe tsarin abun ciki', 'Buɗe wallafar', 'Buɗe aiki', 'Ci gaba da aiki', 'Fannin da ka zaɓa ka fi mayar da hankali a kai.'],
  kk: ['Контент жоспары', 'Контент жоспарын ашу', 'Жазбаны ашу', 'Тапсырманы ашу', 'Жұмысты жалғастыру', 'Сіз басымдық берген жұмыс бағыты.'],
};

export function todayTaskCopy(language: Language) {
  const [plan, openPlan, openPost, openTask, continueWork, chosen] = taskCopy[language];
  const navigation = workNavigationCopy(language);
  return {
    openPlan, openPost, openTask, continueWork, chosen,
    flowTitle: (flow: string) => flow === 'content' ? plan : navigation.label(flow),
  };
}

const unansweredReviewsCopy: Record<Language, readonly [title: string, reason: string, open: string]> = {
  ru: ['Отзывы без ответа', 'Подготовьте ответы и проверьте их перед публикацией.', 'Открыть отзывы'],
  en: ['Unanswered reviews', 'Draft replies and review them before publishing.', 'Open reviews'],
  es: ['Reseñas sin responder', 'Prepara las respuestas y revísalas antes de publicarlas.', 'Abrir reseñas'],
  fr: ['Avis sans réponse', 'Préparez vos réponses et relisez-les avant de les publier.', 'Ouvrir les avis'],
  de: ['Unbeantwortete Bewertungen', 'Entwerfen Sie Antworten und prüfen Sie sie vor der Veröffentlichung.', 'Bewertungen öffnen'],
  el: ['Κριτικές χωρίς απάντηση', 'Ετοιμάστε απαντήσεις και ελέγξτε τες πριν τις δημοσιεύσετε.', 'Άνοιγμα κριτικών'],
  tr: ['Yanıtlanmamış yorumlar', 'Yanıt taslakları hazırlayın ve yayımlamadan önce gözden geçirin.', 'Yorumları aç'],
  ar: ['تقييمات بلا رد', 'جهّز مسودات الردود وراجعها قبل النشر.', 'فتح التقييمات'],
  th: ['รีวิวที่ยังไม่ได้ตอบ', 'ร่างคำตอบและตรวจสอบก่อนเผยแพร่', 'เปิดรีวิว'],
  hy: ['Անպատասխան կարծիքներ', 'Պատրաստեք պատասխանները և ստուգեք դրանք հրապարակելուց առաջ։', 'Բացել կարծիքները'],
  ha: ['Ra’ayoyin da ba a amsa ba', 'Shirya amsoshi ka duba su kafin wallafawa.', 'Buɗe ra’ayoyi'],
  kk: ['Жауапсыз пікірлер', 'Жауап нобайларын дайындап, жариялар алдында тексеріңіз.', 'Пікірлерді ашу'],
};

const platformTaskCopy: Record<Language, readonly [
  failedJobs: string, failedJobsHint: string, approvals: string, approvalsHint: string,
  replies: string, repliesHint: string, delivery: string, deliveryHint: string,
  publications: string, publicationsHint: string,
]> = {
  ru: ["Ошибки обновлений", "Проверьте сбои обновления и задачи, остановленные CAPTCHA.", "Действия ждут решения", "Проверьте действия, которым нужно ваше подтверждение.", "Ответы на предложения", "Просмотрите новые ответы перед продолжением переписки.", "Проблемы с отправкой", "Проверьте ошибки доставки и просроченные ручные действия.", "Публикации требуют внимания", "Проверьте черновики и ошибки публикации."],
  en: ["Update errors", "Check failed updates and jobs stopped by a CAPTCHA.", "Actions awaiting approval", "Review the actions that need your approval.", "Replies to outreach", "Read new replies before following up.", "Sending issues", "Check delivery failures and overdue manual steps.", "Publications need attention", "Review drafts and publication errors."],
  es: ["Errores de actualización", "Revisa las actualizaciones fallidas y las tareas bloqueadas por un CAPTCHA.", "Acciones pendientes de aprobación", "Revisa las acciones que requieren tu aprobación.", "Respuestas a propuestas", "Lee las nuevas respuestas antes de continuar la conversación.", "Problemas de envío", "Revisa los fallos de entrega y las acciones manuales vencidas.", "Publicaciones que requieren atención", "Revisa los borradores y los errores de publicación."],
  fr: ["Erreurs de mise à jour", "Vérifiez les mises à jour en échec et les tâches bloquées par un CAPTCHA.", "Actions en attente de validation", "Vérifiez les actions qui nécessitent votre accord.", "Réponses aux propositions", "Lisez les nouvelles réponses avant de reprendre les échanges.", "Problèmes d’envoi", "Vérifiez les échecs de livraison et les actions manuelles en retard.", "Publications à vérifier", "Vérifiez les brouillons et les erreurs de publication."],
  de: ["Fehler bei Aktualisierungen", "Prüfen Sie fehlgeschlagene Aktualisierungen und durch CAPTCHA blockierte Aufgaben.", "Aktionen warten auf Freigabe", "Prüfen Sie die Aktionen, die Ihre Freigabe benötigen.", "Antworten auf Anfragen", "Lesen Sie neue Antworten, bevor Sie nachfassen.", "Probleme beim Versand", "Prüfen Sie Zustellfehler und überfällige manuelle Schritte.", "Veröffentlichungen prüfen", "Prüfen Sie Entwürfe und Veröffentlichungsfehler."],
  el: ["Σφάλματα ενημέρωσης", "Ελέγξτε τις αποτυχημένες ενημερώσεις και τις εργασίες που σταμάτησαν λόγω CAPTCHA.", "Ενέργειες σε αναμονή έγκρισης", "Ελέγξτε τις ενέργειες που χρειάζονται την έγκρισή σας.", "Απαντήσεις σε προτάσεις", "Διαβάστε τις νέες απαντήσεις πριν συνεχίσετε την επικοινωνία.", "Προβλήματα αποστολής", "Ελέγξτε τις αποτυχίες παράδοσης και τις εκπρόθεσμες μη αυτόματες ενέργειες.", "Δημοσιεύσεις προς έλεγχο", "Ελέγξτε τα πρόχειρα και τα σφάλματα δημοσίευσης."],
  tr: ["Güncelleme hataları", "Başarısız güncellemeleri ve CAPTCHA nedeniyle duran görevleri kontrol edin.", "Onay bekleyen işlemler", "Onayınızı gerektiren işlemleri inceleyin.", "Tekliflere gelen yanıtlar", "Yeniden iletişime geçmeden önce yeni yanıtları okuyun.", "Gönderim sorunları", "Teslimat hatalarını ve süresi geçen manuel adımları kontrol edin.", "Paylaşımlar kontrol bekliyor", "Taslakları ve yayınlama hatalarını inceleyin."],
  ar: ["أخطاء التحديث", "راجع التحديثات التي فشلت والمهام التي أوقفها اختبار CAPTCHA.", "إجراءات بانتظار الموافقة", "راجع الإجراءات التي تتطلب موافقتك.", "ردود على عروض التواصل", "اقرأ الردود الجديدة قبل إرسال متابعة.", "مشكلات الإرسال", "راجع حالات فشل التسليم والخطوات اليدوية المتأخرة.", "منشورات تحتاج إلى مراجعة", "راجع المسودات وأخطاء النشر."],
  th: ["ข้อผิดพลาดในการอัปเดต", "ตรวจสอบการอัปเดตที่ไม่สำเร็จและงานที่หยุดเพราะ CAPTCHA", "การดำเนินการที่รออนุมัติ", "ตรวจสอบรายการที่ต้องให้คุณอนุมัติ", "คำตอบจากผู้ที่ติดต่อ", "อ่านคำตอบใหม่ก่อนส่งข้อความติดตาม", "ปัญหาการส่ง", "ตรวจสอบรายการที่ส่งไม่สำเร็จและขั้นตอนที่เลยกำหนด", "โพสต์ที่ต้องตรวจสอบ", "ตรวจสอบฉบับร่างและข้อผิดพลาดในการเผยแพร่"],
  hy: ["Թարմացման սխալներ", "Ստուգեք ձախողված թարմացումներն ու CAPTCHA-ի պատճառով կանգ առած առաջադրանքները։", "Գործողություններ, որոնք սպասում են հաստատման", "Ստուգեք ձեր հաստատումը պահանջող գործողությունները։", "Առաջարկների պատասխաններ", "Կարդացեք նոր պատասխանները, նախքան նորից կապ հաստատելը։", "Ուղարկման խնդիրներ", "Ստուգեք առաքման սխալներն ու ժամկետանց ձեռքով քայլերը։", "Ստուգման ենթակա հրապարակումներ", "Ստուգեք սևագրերն ու հրապարակման սխալները։"],
  ha: ["Kurakuran sabuntawa", "Duba sabuntawar da ta gaza da ayyukan da CAPTCHA ya tsayar.", "Ayyukan da ke jiran amincewa", "Duba ayyukan da ke buƙatar amincewarka.", "Amsoshin tayin haɗin gwiwa", "Karanta sababbin amsoshi kafin ka sake tuntuɓa.", "Matsalolin aikawa", "Duba saƙonnin da ba su isa ba da matakan da wa’adinsu ya wuce.", "Wallafe-wallafe na buƙatar dubawa", "Duba daftari da kurakuran wallafawa."],
  kk: ["Жаңарту қателері", "Сәтсіз жаңартуларды және CAPTCHA тоқтатқан тапсырмаларды тексеріңіз.", "Әрекеттер мақұлдауды күтіп тұр", "Мақұлдауыңызды қажет ететін әрекеттерді тексеріңіз.", "Ұсыныстарға келген жауаптар", "Қайта хабарласпас бұрын жаңа жауаптарды оқыңыз.", "Жіберу мәселелері", "Жеткізу қателерін және мерзімі өткен қолмен орындалатын әрекеттерді тексеріңіз.", "Жарияланымдарды тексеру керек", "Нобайлар мен жариялау қателерін тексеріңіз."],
};

const platformTasks = [
  ['failed_jobs', 'tasks', 'diagnostics'],
  ['pending_approvals', 'tasks', 'settings'],
  ['outreach_replies', 'partnerships'],
  ['outreach_attention', 'partnerships'],
  ['pending_posts', 'content'],
];

const businessTaskCopy: Record<Language, readonly [
  unanswered: string, unansweredHint: string, replyDrafts: string, replyDraftsHint: string,
  newsDrafts: string, newsDraftsHint: string,
  staleMaps: string, staleMapsHint: string, partners: string, partnersHint: string,
]> = {
  ru: ["Отзывы без ответа", "Показаны сохранённые отзывы. Для обновления данных карт нужны кредиты.", "Черновики ответов готовы", "Проверьте ответы и опубликуйте их вручную на картах.", "Черновики новостей ждут проверки", "Проверьте сохранённые материалы перед публикацией.", "Данные карт устарели", "Показаны сохранённые данные. Обновление карт расходует кредиты.", "Подборка партнёров готова", "Просмотрите подборку, выберите канал связи и подготовьте черновик сообщения."],
  en: ["Unanswered reviews", "These are saved reviews. Refreshing map data uses credits.", "Reply drafts are ready", "Review the replies and publish them manually on the map platform.", "News drafts ready for review", "Check your saved drafts before publishing.", "Map data is out of date", "You’re seeing saved data. Refreshing map data uses credits.", "Partner shortlist is ready", "Review your shortlist, choose a contact channel and draft a message."],
  es: ["Reseñas sin responder", "Se muestran las reseñas guardadas. Actualizar los datos de mapas consume créditos.", "Respuestas listas para revisar", "Revisa las respuestas y publícalas manualmente en la plataforma de mapas.", "Borradores de noticias por revisar", "Revisa los borradores guardados antes de publicarlos.", "Datos de mapas desactualizados", "Estás viendo datos guardados. Actualizar los mapas consume créditos.", "Lista de socios lista para revisar", "Revisa la lista, elige un canal de contacto y redacta un mensaje."],
  fr: ["Avis sans réponse", "Les avis affichés sont ceux déjà enregistrés. L’actualisation des données cartographiques utilise des crédits.", "Brouillons de réponse prêts", "Relisez les réponses et publiez-les manuellement sur la plateforme cartographique.", "Brouillons d’actualités à vérifier", "Vérifiez les brouillons enregistrés avant de les publier.", "Données cartographiques à actualiser", "Les données affichées sont celles déjà enregistrées. Leur actualisation utilise des crédits.", "Sélection de partenaires prête", "Consultez la sélection, choisissez un canal de contact et préparez un message."],
  de: ["Unbeantwortete Bewertungen", "Hier sehen Sie gespeicherte Bewertungen. Die Aktualisierung der Kartendaten kostet Credits.", "Antwortentwürfe sind fertig", "Prüfen Sie die Antworten und veröffentlichen Sie sie manuell auf der Kartenplattform.", "Entwürfe für Neuigkeiten prüfen", "Prüfen Sie die gespeicherten Entwürfe vor der Veröffentlichung.", "Kartendaten sind veraltet", "Sie sehen gespeicherte Daten. Die Aktualisierung der Kartendaten kostet Credits.", "Partnerauswahl ist fertig", "Prüfen Sie die Auswahl, wählen Sie einen Kontaktkanal und entwerfen Sie eine Nachricht."],
  el: ["Κριτικές χωρίς απάντηση", "Εμφανίζονται οι αποθηκευμένες κριτικές. Η ενημέρωση των δεδομένων χάρτη χρησιμοποιεί πιστώσεις.", "Έτοιμα προσχέδια απαντήσεων", "Ελέγξτε τις απαντήσεις και δημοσιεύστε τις χειροκίνητα στην πλατφόρμα χαρτών.", "Πρόχειρες ενημερώσεις για έλεγχο", "Ελέγξτε τα αποθηκευμένα πρόχειρα πριν τα δημοσιεύσετε.", "Τα δεδομένα χάρτη χρειάζονται ενημέρωση", "Βλέπετε αποθηκευμένα δεδομένα. Η ενημέρωσή τους χρησιμοποιεί πιστώσεις.", "Η λίστα συνεργατών είναι έτοιμη", "Ελέγξτε τη λίστα, επιλέξτε κανάλι επικοινωνίας και ετοιμάστε ένα μήνυμα."],
  tr: ["Yanıtlanmamış yorumlar", "Kayıtlı yorumlar gösteriliyor. Harita verilerini yenilemek kredi kullanır.", "Yanıt taslakları hazır", "Yanıtları kontrol edin ve harita platformunda kendiniz yayımlayın.", "Haber taslakları inceleme bekliyor", "Kayıtlı taslakları yayımlamadan önce inceleyin.", "Harita verileri güncel değil", "Kayıtlı verileri görüyorsunuz. Harita verilerini yenilemek kredi kullanır.", "İş ortağı listesi hazır", "Listeyi gözden geçirin, iletişim kanalını seçin ve bir mesaj taslağı hazırlayın."],
  ar: ["تقييمات بلا رد", "تظهر التقييمات المحفوظة. تحديث بيانات الخرائط يستهلك أرصدة.", "مسودات الردود جاهزة", "راجع الردود وانشرها يدويًا على منصة الخرائط.", "مسودات الأخبار جاهزة للمراجعة", "راجع المسودات المحفوظة قبل النشر.", "بيانات الخرائط قديمة", "تظهر البيانات المحفوظة. تحديث بيانات الخرائط يستهلك أرصدة.", "قائمة الشركاء المختصرة جاهزة", "راجع القائمة واختر قناة للتواصل وجهّز مسودة رسالة."],
  th: ["รีวิวที่ยังไม่ได้ตอบ", "ระบบแสดงรีวิวที่บันทึกไว้ การรีเฟรชข้อมูลแผนที่ใช้เครดิต", "ร่างคำตอบพร้อมแล้ว", "ตรวจสอบคำตอบแล้วนำไปโพสต์ด้วยตนเองบนแพลตฟอร์มแผนที่", "ร่างข่าวรอตรวจสอบ", "ตรวจสอบร่างข่าวที่บันทึกไว้ก่อนเผยแพร่", "ข้อมูลแผนที่ยังไม่เป็นปัจจุบัน", "ระบบแสดงข้อมูลที่บันทึกไว้ การอัปเดตข้อมูลแผนที่ใช้เครดิต", "รายชื่อพาร์ตเนอร์พร้อมแล้ว", "ตรวจสอบรายชื่อ เลือกช่องทางติดต่อ แล้วร่างข้อความ"],
  hy: ["Անպատասխան կարծիքներ", "Ցուցադրվում են պահպանված կարծիքները։ Քարտեզի տվյալները թարմացնելու համար վարկեր են օգտագործվում։", "Պատասխանների սևագրերը պատրաստ են", "Ստուգեք պատասխանները և ձեռքով հրապարակեք դրանք քարտեզային հարթակում։", "Նորությունների սևագրերը ստուգման են սպասում", "Ստուգեք պահպանված սևագրերը հրապարակելուց առաջ։", "Քարտեզի տվյալները հնացել են", "Ցուցադրվում են պահպանված տվյալները։ Թարմացման համար վարկեր են օգտագործվում։", "Գործընկերների ընտրանին պատրաստ է", "Դիտեք ընտրանին, ընտրեք կապի միջոցը և պատրաստեք հաղորդագրության սևագիր։"],
  ha: ["Ra’ayoyin da ba a amsa ba", "Ana nuna ra’ayoyin da aka adana. Sabunta bayanan taswira na amfani da kiredit.", "Daftarin amsoshi sun shirya", "Duba amsoshin ka wallafa su da hannu a dandalin taswira.", "Daftarin labarai na jiran dubawa", "Duba daftarin da aka adana kafin ka wallafa su.", "Bayanan taswira sun tsufa", "Kana ganin bayanan da aka adana. Sabunta bayanan taswira na amfani da kiredit.", "Jerin abokan haɗin gwiwa ya shirya", "Duba jerin, zaɓi hanyar tuntuɓa sannan ka shirya daftarin saƙo."],
  kk: ["Жауапсыз пікірлер", "Сақталған пікірлер көрсетілген. Карта деректерін жаңарту үшін кредиттер қажет.", "Жауап нобайлары дайын", "Жауаптарды тексеріп, карта платформасында қолмен жариялаңыз.", "Жаңалық нобайлары тексеруді күтіп тұр", "Сақталған нобайларды жарияламас бұрын тексеріңіз.", "Карта деректері ескірген", "Сақталған деректер көрсетіліп тұр. Карта деректерін жаңарту үшін кредиттер жұмсалады.", "Серіктестер тізімі дайын", "Тізімді қарап, байланыс арнасын таңдаңыз да, хабарлама нобайын дайындаңыз."],
};

const businessTasks = [
  ['reviews_without_response', 'reviews'],
  ['review_reply_drafts', 'reviews'],
  ['pending_news', 'tasks', 'content'],
  ['map_data_stale', 'cards'],
  ['partnership_leads_ready', 'partnerships'],
];

export function todaySystemTaskCopy(language: Language, id?: string, screen?: string) {
  if (id === 'reviews_unanswered' && screen === 'reviews') {
    const [title, reason, open] = unansweredReviewsCopy[language];
    return { title, reason, open };
  }
  const businessIndex = businessTasks.findIndex(([task, ...destinations]) => task === id && screen !== undefined && destinations.includes(screen));
  if (businessIndex >= 0) {
    const labels = businessTaskCopy[language];
    const open = screen === 'reviews' ? unansweredReviewsCopy[language][2] : taskCopy[language][3];
    return { title: labels[businessIndex * 2], reason: labels[businessIndex * 2 + 1], open };
  }
  const index = platformTasks.findIndex(([task, ...destinations]) => task === id && screen !== undefined && destinations.includes(screen));
  if (index < 0) return undefined;
  const labels = platformTaskCopy[language];
  return { title: labels[index * 2], reason: labels[index * 2 + 1], open: taskCopy[language][3] };
}
