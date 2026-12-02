import type { Language } from '@/i18n/LanguageContext.logic';

export const clientHandoffCopy: Record<Language, readonly [
  region: string, title: string, list: string, empty: string, refresh: string,
  back: string, selected: string, messages: string, loadingMessages: string, noMessages: string,
]> = {
  ru: ["Передача сотруднику", "Обращения сотрудникам", "Список обращений", "Обращений пока нет. Когда клиент попросит помощи, его диалог появится здесь.", "Обновить", "Все обращения", "Выбранный диалог", "Переписка", "Загружаем переписку…", "Сообщений пока нет."],
  en: ["Staff handoff", "Requests for staff", "Request list", "No requests yet. When a customer asks for help, their conversation will appear here.", "Refresh", "All requests", "Selected conversation", "Messages", "Loading messages…", "No messages yet."],
  es: ["Derivación al equipo", "Solicitudes para el equipo", "Lista de solicitudes", "Aún no hay solicitudes. Cuando un cliente pida ayuda, su conversación aparecerá aquí.", "Actualizar", "Todas las solicitudes", "Conversación seleccionada", "Mensajes", "Cargando mensajes…", "Aún no hay mensajes."],
  fr: ["Transfert à l’équipe", "Demandes adressées à l’équipe", "Liste des demandes", "Aucune demande pour le moment. Dès qu’un client demandera de l’aide, sa conversation apparaîtra ici.", "Actualiser", "Toutes les demandes", "Conversation sélectionnée", "Messages", "Chargement des messages…", "Aucun message pour le moment."],
  de: ["Übergabe ans Team", "Anfragen ans Team", "Anfragenliste", "Noch keine Anfragen. Sobald jemand um Hilfe bittet, erscheint das Gespräch hier.", "Aktualisieren", "Alle Anfragen", "Ausgewähltes Gespräch", "Nachrichten", "Nachrichten werden geladen…", "Noch keine Nachrichten."],
  el: ["Προώθηση στην ομάδα", "Αιτήματα προς την ομάδα", "Λίστα αιτημάτων", "Δεν υπάρχουν ακόμη αιτήματα. Όταν κάποιος πελάτης ζητήσει βοήθεια, η συνομιλία του θα εμφανιστεί εδώ.", "Ανανέωση", "Όλα τα αιτήματα", "Επιλεγμένη συνομιλία", "Μηνύματα", "Φόρτωση μηνυμάτων…", "Δεν υπάρχουν ακόμη μηνύματα."],
  tr: ["Ekibe devir", "Ekibe iletilen talepler", "Talep listesi", "Henüz talep yok. Bir müşteri yardım istediğinde görüşmesi burada görünür.", "Yenile", "Tüm talepler", "Seçilen görüşme", "Mesajlar", "Mesajlar yükleniyor…", "Henüz mesaj yok."],
  ar: ["الإحالة إلى الفريق", "الطلبات المحالة إلى الفريق", "قائمة الطلبات", "لا توجد طلبات بعد. عندما يطلب عميل المساعدة، ستظهر محادثته هنا.", "تحديث", "كل الطلبات", "المحادثة المحددة", "الرسائل", "جارٍ تحميل الرسائل…", "لا توجد رسائل بعد."],
  th: ["ส่งต่อให้ทีม", "คำขอที่ส่งถึงทีม", "รายการคำขอ", "ยังไม่มีคำขอ เมื่อลูกค้าขอความช่วยเหลือ บทสนทนาจะปรากฏที่นี่", "รีเฟรช", "คำขอทั้งหมด", "บทสนทนาที่เลือก", "ข้อความ", "กำลังโหลดข้อความ…", "ยังไม่มีข้อความ"],
  hy: ["Փոխանցում թիմին", "Թիմին ուղղված հարցումներ", "Հարցումների ցանկ", "Դեռ հարցումներ չկան։ Երբ հաճախորդն օգնություն խնդրի, նրա զրույցը կհայտնվի այստեղ։", "Թարմացնել", "Բոլոր հարցումները", "Ընտրված զրույցը", "Հաղորդագրություններ", "Հաղորդագրությունները բեռնվում են…", "Դեռ հաղորդագրություններ չկան։"],
  ha: ["Miƙa wa ma’aikata", "Buƙatun da aka miƙa wa ma’aikata", "Jerin buƙatu", "Babu buƙata tukuna. Idan abokin ciniki ya nemi taimako, hirarsa za ta bayyana a nan.", "Sabunta", "Duk buƙatu", "Hirar da aka zaɓa", "Saƙonni", "Ana loda saƙonni…", "Babu saƙonni tukuna."],
  kk: ["Қызметкерге беру", "Қызметкерлерге берілген өтініштер", "Өтініштер тізімі", "Әзірге өтініш жоқ. Клиент көмек сұраса, оның диалогы осында шығады.", "Жаңарту", "Барлық өтініштер", "Таңдалған диалог", "Хабарламалар", "Хабарламалар жүктелуде…", "Әзірге хабарлама жоқ."],
};

export const clientHandoffActions: Record<Language, readonly [
  waiting: string, active: string, closed: string, paused: string, accept: string,
  close: string, customer: string, employee: string, assistant: string, sendingUnavailable: string,
]> = {
  ru: ["Ожидает сотрудника", "Сотрудник подключился", "Завершён", "Автоответы на паузе", "Взять диалог", "Завершить диалог без включения агента", "Клиент", "Сотрудник", "Помощник", "Вы сможете ответить клиенту после подключения и проверки канала связи."],
  en: ["Waiting for staff", "Staff member joined", "Closed", "Auto-replies paused", "Take conversation", "Close without turning the agent back on", "Customer", "Staff member", "Assistant", "You can reply to the customer once their messaging channel is connected and verified."],
  es: ["En espera del equipo", "Un miembro del equipo se ha unido", "Cerrada", "Respuestas automáticas en pausa", "Atender la conversación", "Cerrar sin reactivar el agente", "Cliente", "Equipo", "Asistente", "Podrás responder al cliente cuando conectes y verifiques su canal de comunicación."],
  fr: ["En attente de l’équipe", "Un membre de l’équipe a pris le relais", "Clôturée", "Réponses automatiques en pause", "Prendre en charge", "Clôturer sans réactiver l’agent", "Client", "Équipe", "Assistant", "Vous pourrez répondre au client après avoir connecté et vérifié son canal de messagerie."],
  de: ["Wartet auf das Team", "Teammitglied hat übernommen", "Abgeschlossen", "Automatische Antworten pausiert", "Gespräch übernehmen", "Abschließen, ohne den Agenten zu reaktivieren", "Kunde", "Teammitglied", "Assistent", "Sie können dem Kunden antworten, sobald sein Nachrichtenkanal verbunden und geprüft ist."],
  el: ["Αναμονή για την ομάδα", "Μέλος της ομάδας ανέλαβε", "Έκλεισε", "Οι αυτόματες απαντήσεις έχουν παύσει", "Ανάληψη συνομιλίας", "Κλείσιμο χωρίς επανενεργοποίηση του βοηθού", "Πελάτης", "Μέλος της ομάδας", "Βοηθός", "Μπορείτε να απαντήσετε στον πελάτη αφού συνδέσετε και ελέγξετε το κανάλι επικοινωνίας του."],
  tr: ["Ekip bekleniyor", "Ekip üyesi katıldı", "Kapandı", "Otomatik yanıtlar duraklatıldı", "Sohbeti devral", "Asistanı yeniden açmadan kapat", "Müşteri", "Ekip üyesi", "Asistan", "Müşterinin iletişim kanalı bağlanıp doğrulandıktan sonra yanıt gönderebilirsiniz."],
  ar: ["بانتظار الفريق", "انضم أحد أعضاء الفريق", "مغلقة", "الردود التلقائية متوقفة مؤقتًا", "تولّي المحادثة", "إغلاق المحادثة دون إعادة تشغيل المساعد", "العميل", "عضو الفريق", "المساعد", "يمكنك الرد على العميل بعد ربط قناة التواصل الخاصة به والتحقق منها."],
  th: ["รอเจ้าหน้าที่", "เจ้าหน้าที่เข้าร่วมแล้ว", "ปิดแล้ว", "พักการตอบกลับอัตโนมัติ", "รับบทสนทนา", "ปิดบทสนทนาโดยไม่เปิดผู้ช่วยอีกครั้ง", "ลูกค้า", "เจ้าหน้าที่", "ผู้ช่วย", "คุณจะตอบลูกค้าได้เมื่อเชื่อมต่อและตรวจสอบช่องทางติดต่อของลูกค้าแล้ว"],
  hy: ["Սպասում է աշխատակցի", "Աշխատակիցը միացել է", "Փակված է", "Ինքնապատասխանները դադարեցված են", "Ստանձնել զրույցը", "Փակել զրույցը՝ առանց օգնականին կրկին միացնելու", "Հաճախորդ", "Աշխատակից", "Օգնական", "Հաճախորդին կարող եք պատասխանել նրա կապի ալիքը միացնելուց և ստուգելուց հետո։"],
  ha: ["Ana jiran ma’aikaci", "Ma’aikaci ya shiga", "An rufe", "An dakatar da amsoshin atomatik", "Karɓi hirar", "Rufe hirar ba tare da sake kunna mataimakin ba", "Abokin ciniki", "Ma’aikaci", "Mataimaki", "Za ka iya amsa wa abokin ciniki bayan an haɗa kuma an tabbatar da hanyar sadarwarsa."],
  kk: ["Қызметкерді күтіп тұр", "Қызметкер қосылды", "Жабылды", "Автожауаптар уақытша тоқтатылды", "Диалогты қабылдау", "Көмекшіні қайта қоспай диалогты жабу", "Клиент", "Қызметкер", "Көмекші", "Клиенттің байланыс арнасын қосып, тексергеннен кейін оған жауап бере аласыз."],
};
