import type { Language } from '@/i18n/LanguageContext.logic';

export const clientDialogueCopy: Record<Language, readonly [
  loading: string, error: string, region: string, heading: string, current: string,
  overviewHint: string, showTransitions: string, focused: string, overview: string,
  history: string, emptyHistory: string,
]> = {
  ru: ["Загружаем схему диалога…", "Не удалось загрузить схему. Попробуйте обновить страницу.", "Состояния диалога", "Состояния и переходы", "Текущий этап", "Выберите диалог, чтобы увидеть его текущий этап и историю.", "Показать переходы из этапа", "Выбранный этап", "Вся схема", "История этапов", "Записанных переходов пока нет."],
  en: ["Loading the conversation diagram…", "Couldn’t load the diagram. Try refreshing the page.", "Conversation states", "States and transitions", "Current step", "Select a conversation to see its current step and history.", "Show transitions from", "Selected step", "Full diagram", "Step history", "No transitions recorded yet."],
  es: ["Cargando el diagrama de la conversación…", "No se pudo cargar el diagrama. Prueba a actualizar la página.", "Estados de la conversación", "Estados y transiciones", "Etapa actual", "Selecciona una conversación para ver su etapa actual y su historial.", "Mostrar transiciones desde", "Etapa seleccionada", "Diagrama completo", "Historial de etapas", "Aún no hay transiciones registradas."],
  fr: ["Chargement du schéma de la conversation…", "Impossible de charger le schéma. Essayez d’actualiser la page.", "États de la conversation", "États et transitions", "Étape actuelle", "Sélectionnez une conversation pour afficher son étape actuelle et son historique.", "Afficher les transitions depuis", "Étape sélectionnée", "Schéma complet", "Historique des étapes", "Aucune transition enregistrée pour le moment."],
  de: ["Gesprächsdiagramm wird geladen…", "Das Diagramm konnte nicht geladen werden. Laden Sie die Seite erneut.", "Gesprächsstatus", "Zustände und Übergänge", "Aktueller Schritt", "Wählen Sie ein Gespräch aus, um den aktuellen Schritt und den Verlauf zu sehen.", "Übergänge anzeigen ab", "Ausgewählter Schritt", "Gesamtes Diagramm", "Schrittverlauf", "Noch keine Übergänge aufgezeichnet."],
  el: ["Φόρτωση διαγράμματος συνομιλίας…", "Δεν φορτώθηκε το διάγραμμα. Δοκιμάστε να ανανεώσετε τη σελίδα.", "Καταστάσεις συνομιλίας", "Καταστάσεις και μεταβάσεις", "Τρέχον βήμα", "Επιλέξτε συνομιλία για να δείτε το τρέχον βήμα και το ιστορικό της.", "Εμφάνιση μεταβάσεων από", "Επιλεγμένο βήμα", "Πλήρες διάγραμμα", "Ιστορικό βημάτων", "Δεν έχουν καταγραφεί ακόμη μεταβάσεις."],
  tr: ["Sohbet şeması yükleniyor…", "Şema yüklenemedi. Sayfayı yenilemeyi deneyin.", "Sohbet durumları", "Durumlar ve geçişler", "Geçerli adım", "Güncel adımını ve geçmişini görmek için bir sohbet seçin.", "Şu adımdan başlayan geçişleri göster", "Seçilen adım", "Tüm şema", "Adım geçmişi", "Henüz geçiş kaydedilmedi."],
  ar: ["جارٍ تحميل مخطط المحادثة…", "تعذّر تحميل المخطط. جرّب تحديث الصفحة.", "حالات المحادثة", "الحالات والانتقالات", "المرحلة الحالية", "اختر محادثة لعرض مرحلتها الحالية وسجلها.", "عرض الانتقالات من", "المرحلة المحددة", "المخطط الكامل", "سجل المراحل", "لم تُسجّل أي انتقالات بعد."],
  th: ["กำลังโหลดแผนผังบทสนทนา…", "โหลดแผนผังไม่สำเร็จ ลองรีเฟรชหน้า", "สถานะบทสนทนา", "สถานะและการเปลี่ยนขั้นตอน", "ขั้นตอนปัจจุบัน", "เลือกบทสนทนาเพื่อดูขั้นตอนปัจจุบันและประวัติ", "แสดงการเปลี่ยนจากขั้นตอน", "ขั้นตอนที่เลือก", "แผนผังทั้งหมด", "ประวัติขั้นตอน", "ยังไม่มีการเปลี่ยนขั้นตอนที่บันทึกไว้"],
  hy: ["Զրույցի գծապատկերը բեռնվում է…", "Չհաջողվեց բեռնել գծապատկերը։ Փորձեք թարմացնել էջը։", "Զրույցի վիճակներ", "Վիճակներ և անցումներ", "Ընթացիկ քայլ", "Ընտրեք զրույցը, որպեսզի տեսնեք դրա ընթացիկ քայլն ու պատմությունը։", "Ցույց տալ անցումները հետևյալ քայլից", "Ընտրված քայլ", "Ամբողջ գծապատկերը", "Քայլերի պատմություն", "Դեռ անցումներ չեն գրանցվել։"],
  ha: ["Ana loda zanen hirar…", "An kasa loda zanen. Gwada sabunta shafin.", "Matsayin hira", "Matsayi da sauye-sauye", "Matakin yanzu", "Zaɓi hira don ganin matakinta na yanzu da tarihinta.", "Nuna sauye-sauye daga", "Matakin da aka zaɓa", "Cikakken zane", "Tarihin matakai", "Ba a rubuta wani sauyi ba tukuna."],
  kk: ["Диалог сызбасы жүктелуде…", "Сызбаны жүктеу мүмкін болмады. Бетті жаңартып көріңіз.", "Диалог күйлері", "Күйлер мен ауысулар", "Ағымдағы кезең", "Ағымдағы кезеңі мен тарихын көру үшін диалогты таңдаңыз.", "Кезеңнен басталатын ауысуларды көрсету", "Таңдалған кезең", "Толық сызба", "Кезеңдер тарихы", "Әзірге ауысулар тіркелмеген."],
};

export const clientDialogueStages = [
  'greeting', 'clarify_need', 'service_selection', 'answer_question', 'booking_request',
  'waiting_for_staff', 'human_active', 'closing', 'needs_attention',
];

export const clientDialogueStageLabels: Record<Language, readonly [
  greeting: string, clarify: string, service: string, answer: string, booking: string,
  waiting: string, active: string, closing: string, attention: string,
]> = {
  ru: ["Начало", "Уточнение", "Подбор услуги", "Ответ на вопрос", "Запрос на запись", "Ожидает сотрудника", "Сотрудник подключился", "Завершение", "Требует внимания"],
  en: ["Start", "Clarify the request", "Choose a service", "Answer a question", "Booking request", "Waiting for staff", "Staff member joined", "Closing", "Needs attention"],
  es: ["Inicio", "Aclarar la solicitud", "Elegir servicio", "Responder una pregunta", "Solicitud de cita", "En espera del equipo", "El equipo tomó el relevo", "Cierre", "Requiere atención"],
  fr: ["Début", "Préciser la demande", "Choisir une prestation", "Répondre à une question", "Demande de rendez-vous", "En attente de l’équipe", "L’équipe a pris le relais", "Clôture", "Demande d’attention"],
  de: ["Beginn", "Anliegen klären", "Leistung auswählen", "Frage beantworten", "Terminanfrage", "Wartet auf das Team", "Teammitglied hat übernommen", "Abschluss", "Erfordert Aufmerksamkeit"],
  el: ["Έναρξη", "Διευκρίνιση αιτήματος", "Επιλογή υπηρεσίας", "Απάντηση σε ερώτηση", "Αίτημα ραντεβού", "Αναμονή για την ομάδα", "Η ομάδα ανέλαβε", "Κλείσιμο", "Χρειάζεται προσοχή"],
  tr: ["Başlangıç", "Talebi netleştirme", "Hizmet seçimi", "Soruyu yanıtlama", "Randevu talebi", "Ekip bekleniyor", "Ekip üyesi devraldı", "Kapanış", "İlgilenilmesi gerekiyor"],
  ar: ["البداية", "توضيح الطلب", "اختيار الخدمة", "الإجابة عن سؤال", "طلب موعد", "بانتظار الفريق", "تولّى الفريق المحادثة", "الإغلاق", "يتطلب الانتباه"],
  th: ["เริ่มต้น", "สอบถามรายละเอียด", "เลือกบริการ", "ตอบคำถาม", "ขอนัดหมาย", "รอเจ้าหน้าที่", "เจ้าหน้าที่รับช่วงแล้ว", "ปิดบทสนทนา", "ต้องตรวจสอบ"],
  hy: ["Սկիզբ", "Հարցման հստակեցում", "Ծառայության ընտրություն", "Հարցի պատասխան", "Ամրագրման հարցում", "Սպասում է աշխատակցի", "Աշխատակիցը ստանձնել է զրույցը", "Ավարտ", "Ուշադրություն է պահանջում"],
  ha: ["Farawa", "Fayyace buƙata", "Zaɓin sabis", "Amsa tambaya", "Buƙatar alƙawari", "Ana jiran ma’aikaci", "Ma’aikaci ya karɓi hirar", "Rufewa", "Yana buƙatar kulawa"],
  kk: ["Басталуы", "Өтінішті нақтылау", "Қызмет таңдау", "Сұраққа жауап", "Жазылу туралы өтініш", "Қызметкерді күтіп тұр", "Қызметкер диалогты қабылдады", "Аяқталуы", "Назар аудару қажет"],
};

export const clientDialogueTransitionLabels: Record<Language, readonly [
  humanHelp: string, booking: string, thanks: string, greeting: string, question: string,
  service: string, clarify: string, missingCrm: string, accepted: string, closed: string,
  conditions: string,
]> = {
  ru: ["Просьба позвать сотрудника, жалоба или вопрос безопасности", "Запись, перенос или отмена", "Благодарность или прощание", "Приветствие", "Вопрос о цене, длительности или процедуре", "Услуга определена", "Нужно уточнение", "CRM не подключена", "Сотрудник принял диалог", "Сотрудник завершил диалог", "Условия и порядок переходов"],
  en: ["Request for a person, complaint, or safety concern", "Book, reschedule, or cancel", "Thanks or goodbye", "Greeting", "Question about price, duration, or procedure", "Service identified", "More detail needed", "CRM isn’t connected", "Staff member took over", "Staff member closed the conversation", "Transition conditions and order"],
  es: ["Solicitud de hablar con alguien, queja o duda de seguridad", "Reservar, cambiar o cancelar una cita", "Agradecimiento o despedida", "Saludo", "Pregunta sobre precio, duración o procedimiento", "Servicio identificado", "Faltan detalles", "CRM sin conectar", "El equipo tomó el relevo", "El equipo cerró la conversación", "Condiciones y orden de las transiciones"],
  fr: ["Demande de parler à quelqu’un, réclamation ou question de sécurité", "Prendre, déplacer ou annuler un rendez-vous", "Remerciement ou au revoir", "Salutation", "Question sur le prix, la durée ou le déroulement", "Prestation identifiée", "Précisions nécessaires", "CRM non connecté", "L’équipe a pris le relais", "L’équipe a clos la conversation", "Conditions et ordre des transitions"],
  de: ["Wunsch nach einem Ansprechpartner, Beschwerde oder Sicherheitsfrage", "Termin buchen, verschieben oder absagen", "Dank oder Verabschiedung", "Begrüßung", "Frage zu Preis, Dauer oder Ablauf", "Leistung erkannt", "Weitere Angaben nötig", "CRM nicht verbunden", "Teammitglied hat übernommen", "Teammitglied hat das Gespräch abgeschlossen", "Bedingungen und Reihenfolge der Übergänge"],
  el: ["Αίτημα για υπάλληλο, παράπονο ή θέμα ασφάλειας", "Κράτηση, αλλαγή ή ακύρωση ραντεβού", "Ευχαριστίες ή αποχαιρετισμός", "Χαιρετισμός", "Ερώτηση για τιμή, διάρκεια ή διαδικασία", "Η υπηρεσία προσδιορίστηκε", "Χρειάζονται διευκρινίσεις", "Το CRM δεν είναι συνδεδεμένο", "Η ομάδα ανέλαβε", "Η ομάδα έκλεισε τη συνομιλία", "Συνθήκες και σειρά μεταβάσεων"],
  tr: ["Çalışanla görüşme isteği, şikâyet veya güvenlik endişesi", "Randevu alma, değiştirme veya iptal etme", "Teşekkür veya veda", "Selamlama", "Fiyat, süre veya işlem hakkında soru", "Hizmet belirlendi", "Ayrıntı gerekiyor", "CRM bağlı değil", "Ekip üyesi devraldı", "Ekip üyesi sohbeti kapattı", "Geçiş koşulları ve sırası"],
  ar: ["طلب التحدث مع موظف أو شكوى أو مسألة سلامة", "حجز موعد أو تغييره أو إلغاؤه", "شكر أو وداع", "تحية", "سؤال عن السعر أو المدة أو طريقة تقديم الخدمة", "تم تحديد الخدمة", "يلزم مزيد من التفاصيل", "نظام إدارة العملاء غير متصل", "تولّى الفريق المحادثة", "أغلق الفريق المحادثة", "شروط الانتقالات وترتيبها"],
  th: ["ขอคุยกับเจ้าหน้าที่ ร้องเรียน หรือกังวลเรื่องความปลอดภัย", "จอง เลื่อน หรือยกเลิกนัด", "ขอบคุณหรือลาก่อน", "ทักทาย", "ถามเรื่องราคา ระยะเวลา หรือขั้นตอน", "ระบุบริการได้แล้ว", "ต้องการรายละเอียดเพิ่ม", "ยังไม่ได้เชื่อมต่อ CRM", "เจ้าหน้าที่รับช่วงแล้ว", "เจ้าหน้าที่ปิดบทสนทนาแล้ว", "เงื่อนไขและลำดับการเปลี่ยนขั้นตอน"],
  hy: ["Աշխատակցի հետ խոսելու խնդրանք, բողոք կամ անվտանգության հարց", "Ամրագրել, տեղափոխել կամ չեղարկել այցը", "Շնորհակալություն կամ հրաժեշտ", "Ողջույն", "Հարց գնի, տևողության կամ ընթացքի մասին", "Ծառայությունը որոշված է", "Պետք են մանրամասներ", "CRM-ը միացված չէ", "Աշխատակիցը ստանձնեց զրույցը", "Աշխատակիցը փակեց զրույցը", "Անցումների պայմաններն ու հերթականությունը"],
  ha: ["Neman ma’aikaci, ƙorafi ko batun aminci", "Yi, canja ko soke alƙawari", "Godiya ko sallama", "Gaisuwa", "Tambaya kan farashi, tsawon lokaci ko yadda ake yin sabis", "An gano sabis ɗin", "Ana buƙatar ƙarin bayani", "Ba a haɗa CRM ba", "Ma’aikaci ya karɓi hirar", "Ma’aikaci ya rufe hirar", "Sharuɗɗa da jerin sauye-sauye"],
  kk: ["Қызметкерді шақыру, шағым немесе қауіпсіздік мәселесі", "Жазылу, уақытын ауыстыру немесе бас тарту", "Алғыс айту немесе қоштасу", "Амандасу", "Баға, ұзақтық немесе рәсім туралы сұрақ", "Қызмет анықталды", "Нақтылау қажет", "CRM қосылмаған", "Қызметкер диалогты қабылдады", "Қызметкер диалогты жапты", "Ауысу шарттары мен реті"],
};

export const clientDialogueNotes: Record<Language, readonly [
  paused: string, visited: string, reserved: string, graphNote: string,
  historyNote: string, cappedHistory: string,
]> = {
  ru: ["Автоответы на паузе. Доступные действия сотрудника зависят от состояния обращения.", "Пройден", "Зарезервирован", "Правила проверяются по порядку. Агент пока не переходит автоматически на этап «Требует внимания».", "В истории видны только записанные переходы.", "Показаны только переходы из последних 500 событий."],
  en: ["Auto-replies are paused. Staff actions depend on the request’s current state.", "Visited", "Reserved", "Rules are checked in order. The agent doesn’t currently enter Needs attention automatically.", "The history shows recorded transitions only.", "Only transitions from the latest 500 events are shown."],
  es: ["Las respuestas automáticas están en pausa. Las acciones del equipo dependen del estado de la solicitud.", "Visitada", "Reservada", "Las reglas se comprueban en orden. Por ahora, el agente no pasa automáticamente a Requiere atención.", "El historial solo muestra las transiciones registradas.", "Solo se muestran las transiciones de los últimos 500 eventos."],
  fr: ["Les réponses automatiques sont en pause. Les actions de l’équipe dépendent de l’état de la demande.", "Parcourue", "Réservée", "Les règles sont vérifiées dans l’ordre. L’agent n’entre pas automatiquement dans l’étape qui demande une intervention.", "L’historique affiche uniquement les transitions enregistrées.", "Seules les transitions issues des 500 derniers événements sont affichées."],
  de: ["Automatische Antworten sind pausiert. Welche Aktionen dem Team zur Verfügung stehen, hängt vom Status der Anfrage ab.", "Durchlaufen", "Reserviert", "Die Regeln werden der Reihe nach geprüft. Der Agent wechselt derzeit nicht automatisch zu „Erfordert Aufmerksamkeit“.", "Im Verlauf erscheinen nur aufgezeichnete Übergänge.", "Es werden nur Übergänge aus den letzten 500 Ereignissen angezeigt."],
  el: ["Οι αυτόματες απαντήσεις έχουν παύσει. Οι διαθέσιμες ενέργειες της ομάδας εξαρτώνται από την κατάσταση του αιτήματος.", "Ολοκληρώθηκε", "Δεσμευμένο", "Οι κανόνες ελέγχονται με τη σειρά. Ο βοηθός προς το παρόν δεν μεταβαίνει αυτόματα στο βήμα «Χρειάζεται προσοχή».", "Το ιστορικό εμφανίζει μόνο καταγεγραμμένες μεταβάσεις.", "Εμφανίζονται μόνο μεταβάσεις από τα τελευταία 500 συμβάντα."],
  tr: ["Otomatik yanıtlar duraklatıldı. Ekibin yapabileceği işlemler talebin durumuna bağlıdır.", "Ziyaret edildi", "Ayrıldı", "Kurallar sırayla kontrol edilir. Asistan şu anda “İlgilenilmesi gerekiyor” adımına otomatik geçmez.", "Geçmişte yalnızca kaydedilen geçişler görünür.", "Yalnızca son 500 olaydaki geçişler gösterilir."],
  ar: ["الردود التلقائية متوقفة مؤقتًا. تعتمد الإجراءات المتاحة للفريق على حالة الطلب.", "تم المرور بها", "محجوزة", "تُفحص القواعد بالترتيب. لا ينتقل المساعد حاليًا بشكل تلقائي إلى مرحلة «يتطلب الانتباه».", "يعرض السجل الانتقالات المسجّلة فقط.", "تُعرض فقط الانتقالات الواردة ضمن آخر 500 حدث."],
  th: ["พักการตอบกลับอัตโนมัติแล้ว สิ่งที่เจ้าหน้าที่ทำได้ขึ้นอยู่กับสถานะของคำขอ", "ผ่านแล้ว", "สำรองไว้", "ระบบตรวจสอบกฎตามลำดับ ขณะนี้ผู้ช่วยจะไม่เข้าสู่ขั้นตอน «ต้องตรวจสอบ» โดยอัตโนมัติ", "ประวัติจะแสดงเฉพาะการเปลี่ยนขั้นตอนที่บันทึกไว้", "แสดงเฉพาะการเปลี่ยนขั้นตอนจาก 500 เหตุการณ์ล่าสุด"],
  hy: ["Ինքնապատասխանները դադարեցված են։ Աշխատակցին հասանելի գործողությունները կախված են հարցման վիճակից։", "Անցած", "Ամրագրված", "Կանոնները ստուգվում են հերթականությամբ։ Օգնականն առայժմ ինքնաբերաբար չի անցնում «Ուշադրություն է պահանջում» քայլին։", "Պատմության մեջ երևում են միայն գրանցված անցումները։", "Ցուցադրվում են միայն վերջին 500 իրադարձությունների անցումները։"],
  ha: ["An dakatar da amsoshin atomatik. Abin da ma’aikaci zai iya yi ya danganta da matsayin buƙatar.", "An wuce", "An ware", "Ana duba ƙa’idoji a jere. A yanzu mataimakin ba ya shiga matakin «Yana buƙatar kulawa» da kansa.", "Tarihi yana nuna sauye-sauyen da aka rubuta kawai.", "Ana nuna sauye-sauye daga abubuwa 500 na baya-bayan nan kawai."],
  kk: ["Автожауаптар уақытша тоқтатылды. Қызметкерге қолжетімді әрекеттер өтініштің күйіне байланысты.", "Өтілді", "Резервте", "Ережелер ретімен тексеріледі. Көмекші әзірге «Назар аудару қажет» кезеңіне автоматты түрде өтпейді.", "Тарихта тек тіркелген ауысулар көрінеді.", "Соңғы 500 оқиғадағы ауысулар ғана көрсетіледі."],
};
