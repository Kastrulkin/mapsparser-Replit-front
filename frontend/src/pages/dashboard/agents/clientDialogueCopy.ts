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
