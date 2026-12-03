import type { Language } from "./LanguageContext.logic";

export const publicMenuCopy: Record<Language, readonly [
  directions: string, process: string, cases: string, pricing: string, questions: string, demo: string,
]> = {
  ru: ["Направления", "Как работаем", "Кейсы", "Тарифы", "Вопросы", "Посмотреть демо"],
  en: ["Features", "How we work", "Cases", "Pricing", "Questions", "View demo"],
  es: ["Funciones", "Cómo trabajamos", "Casos", "Precios", "Preguntas", "Ver demo"],
  fr: ["Services", "Notre méthode", "Études de cas", "Tarifs", "Questions", "Voir la démo"],
  de: ["Leistungen", "So arbeiten wir", "Fallstudien", "Preise", "Fragen", "Demo ansehen"],
  el: ["Υπηρεσίες", "Πώς δουλεύουμε", "Μελέτες περίπτωσης", "Τιμές", "Ερωτήσεις", "Δείτε το demo"],
  th: ["บริการ", "วิธีที่เราทำงาน", "กรณีศึกษา", "ราคา", "คำถาม", "ดูตัวอย่าง"],
  ar: ["الخدمات", "كيف نعمل", "دراسات الحالة", "الأسعار", "الأسئلة", "شاهد العرض التجريبي"],
  ha: ["Ayyuka", "Yadda muke aiki", "Misalan ayyuka", "Farashi", "Tambayoyi", "Duba samfurin"],
  tr: ["Hizmetler", "Nasıl çalışıyoruz", "Örnek çalışmalar", "Fiyatlar", "Sorular", "Demoyu görüntüle"],
  hy: ["Հնարավորություններ", "Ինչպես ենք աշխատում", "Օրինակներ", "Սակագներ", "Հարցեր", "Դիտել ցուցադրումը"],
  kk: ["Мүмкіндіктер", "Қалай жұмыс істейміз", "Жұмыс мысалдары", "Тарифтер", "Сұрақтар", "Демоны көру"],
};

export const publicMenuDetails: Record<Language, readonly [
  maps: string, bloggers: string, partners: string, aboutDescription: string,
  contact: string, contactDescription: string, navigation: string, open: string, close: string,
]> = {
  ru: ["Карты", "Локальные блогеры", "Локальные партнёры", "Команда и история LocalOS", "Контакты", "Связаться с командой", "Основная навигация", "Открыть меню", "Закрыть меню"],
  en: ["Maps", "Local creators", "Nearby partners", "The LocalOS team and story", "Contact", "Contact the team", "Main navigation", "Open menu", "Close menu"],
  es: ["Mapas", "Creadores locales", "Socios cercanos", "El equipo y la historia de LocalOS", "Contacto", "Contacta con el equipo", "Navegación principal", "Abrir menú", "Cerrar menú"],
  fr: ["Cartes", "Créateurs locaux", "Partenaires de proximité", "L’équipe et l’histoire de LocalOS", "Contact", "Contacter l’équipe", "Navigation principale", "Ouvrir le menu", "Fermer le menu"],
  de: ["Karten", "Lokale Content-Creator", "Partner in der Nähe", "Das Team und die Geschichte von LocalOS", "Kontakt", "Das Team kontaktieren", "Hauptnavigation", "Menü öffnen", "Menü schließen"],
  el: ["Χάρτες", "Τοπικοί δημιουργοί", "Κοντινοί συνεργάτες", "Η ομάδα και η ιστορία του LocalOS", "Επικοινωνία", "Επικοινωνήστε με την ομάδα", "Κύρια πλοήγηση", "Άνοιγμα μενού", "Κλείσιμο μενού"],
  th: ["แผนที่", "ครีเอเตอร์ในพื้นที่", "พาร์ตเนอร์ใกล้เคียง", "ทีมงานและเรื่องราวของ LocalOS", "ติดต่อ", "ติดต่อทีมงาน", "เมนูหลัก", "เปิดเมนู", "ปิดเมนู"],
  ar: ["الخرائط", "صنّاع المحتوى المحليون", "الشركاء القريبون", "فريق LocalOS وقصته", "اتصل بنا", "تواصل مع الفريق", "التنقل الرئيسي", "فتح القائمة", "إغلاق القائمة"],
  ha: ["Taswirori", "Masu ƙirƙirar abun ciki na gida", "Abokan hulɗa na kusa", "Tawagar LocalOS da tarihinta", "Tuntuɓe mu", "Tuntuɓi tawagar", "Babban menu", "Buɗe menu", "Rufe menu"],
  tr: ["Haritalar", "Yerel içerik üreticileri", "Yakındaki iş ortakları", "LocalOS ekibi ve hikâyesi", "İletişim", "Ekiple iletişime geçin", "Ana menü", "Menüyü aç", "Menüyü kapat"],
  hy: ["Քարտեզներ", "Տեղացի բովանդակություն ստեղծողներ", "Մոտակա գործընկերներ", "LocalOS-ի թիմն ու պատմությունը", "Կապ", "Կապ հաստատեք թիմի հետ", "Հիմնական ընտրացանկ", "Բացել ընտրացանկը", "Փակել ընտրացանկը"],
  kk: ["Карталарда ілгерілету", "Жергілікті блогерлер", "Жергілікті серіктестер", "LocalOS командасы мен тарихы", "Байланыс", "Командамен байланысу", "Негізгі мәзір", "Мәзірді ашу", "Мәзірді жабу"],
};
