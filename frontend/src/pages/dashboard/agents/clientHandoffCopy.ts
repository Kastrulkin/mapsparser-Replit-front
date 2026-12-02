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
