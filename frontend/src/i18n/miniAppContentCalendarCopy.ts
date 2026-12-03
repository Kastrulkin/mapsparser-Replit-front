import type { Language } from './LanguageContext.logic';

export const miniAppContentCalendarCopy: Record<Language, {
  navigation: string;
  calendar: string;
  posts: string;
  title: string;
  previous: string;
  next: string;
  empty: string;
  ready: string;
  needsDraft: string;
  planned: string;
}> = {
  ru: {"navigation": "Разделы контент-плана", "calendar": "Календарь", "posts": "Посты", "title": "Календарь публикаций", "previous": "Предыдущий месяц", "next": "Следующий месяц", "empty": "Публикаций нет", "ready": "Текст готов", "needsDraft": "Нужно подготовить", "planned": "Посты по плану"},
  en: {"navigation": "Content plan sections", "calendar": "Calendar", "posts": "Posts", "title": "Publishing calendar", "previous": "Previous month", "next": "Next month", "empty": "No posts", "ready": "Text ready", "needsDraft": "Draft needed", "planned": "Planned posts"},
  es: {"navigation": "Secciones del plan de contenido", "calendar": "Calendario", "posts": "Publicaciones", "title": "Calendario de publicaciones", "previous": "Mes anterior", "next": "Mes siguiente", "empty": "Sin publicaciones", "ready": "Texto listo", "needsDraft": "Falta el borrador", "planned": "Publicaciones del plan"},
  fr: {"navigation": "Sections du plan de contenu", "calendar": "Calendrier", "posts": "Publications", "title": "Calendrier de publication", "previous": "Mois précédent", "next": "Mois suivant", "empty": "Aucune publication", "ready": "Texte prêt", "needsDraft": "Brouillon à préparer", "planned": "Publications prévues"},
  de: {"navigation": "Bereiche des Redaktionsplans", "calendar": "Kalender", "posts": "Beiträge", "title": "Veröffentlichungskalender", "previous": "Vorheriger Monat", "next": "Nächster Monat", "empty": "Keine Beiträge", "ready": "Text fertig", "needsDraft": "Entwurf fehlt", "planned": "Geplante Beiträge"},
  el: {"navigation": "Ενότητες πλάνου περιεχομένου", "calendar": "Ημερολόγιο", "posts": "Δημοσιεύσεις", "title": "Ημερολόγιο δημοσιεύσεων", "previous": "Προηγούμενος μήνας", "next": "Επόμενος μήνας", "empty": "Καμία δημοσίευση", "ready": "Το κείμενο είναι έτοιμο", "needsDraft": "Χρειάζεται προσχέδιο", "planned": "Προγραμματισμένες δημοσιεύσεις"},
  tr: {"navigation": "İçerik planı bölümleri", "calendar": "Takvim", "posts": "Gönderiler", "title": "Yayın takvimi", "previous": "Önceki ay", "next": "Sonraki ay", "empty": "Gönderi yok", "ready": "Metin hazır", "needsDraft": "Taslak gerekli", "planned": "Plandaki gönderiler"},
  ar: {"navigation": "أقسام خطة المحتوى", "calendar": "التقويم", "posts": "المنشورات", "title": "تقويم النشر", "previous": "الشهر السابق", "next": "الشهر التالي", "empty": "لا توجد منشورات", "ready": "النص جاهز", "needsDraft": "يلزم إعداد مسودة", "planned": "منشورات الخطة"},
  th: {"navigation": "ส่วนต่าง ๆ ของแผนเนื้อหา", "calendar": "ปฏิทิน", "posts": "โพสต์", "title": "ปฏิทินการเผยแพร่", "previous": "เดือนก่อนหน้า", "next": "เดือนถัดไป", "empty": "ไม่มีโพสต์", "ready": "ข้อความพร้อมแล้ว", "needsDraft": "ต้องเตรียมฉบับร่าง", "planned": "โพสต์ในแผน"},
  hy: {"navigation": "Բովանդակության պլանի բաժիններ", "calendar": "Օրացույց", "posts": "Հրապարակումներ", "title": "Հրապարակումների օրացույց", "previous": "Նախորդ ամիս", "next": "Հաջորդ ամիս", "empty": "Հրապարակումներ չկան", "ready": "Տեքստը պատրաստ է", "needsDraft": "Սևագիր է պետք", "planned": "Պլանավորված հրապարակումներ"},
  ha: {"navigation": "Sassan tsarin wallafe-wallafe", "calendar": "Kalanda", "posts": "Wallafe-wallafe", "title": "Kalanda na wallafe-wallafe", "previous": "Watan da ya gabata", "next": "Wata na gaba", "empty": "Babu wallafe-wallafe", "ready": "Rubutu ya shirya", "needsDraft": "Ana buƙatar daftari", "planned": "Wallafe-wallafen da aka tsara"},
  kk: {"navigation": "Контент жоспарының бөлімдері", "calendar": "Күнтізбе", "posts": "Жарияланымдар", "title": "Жарияланым күнтізбесі", "previous": "Алдыңғы ай", "next": "Келесі ай", "empty": "Жарияланым жоқ", "ready": "Мәтін дайын", "needsDraft": "Нобай дайындау қажет", "planned": "Жоспардағы жарияланымдар"},
};
