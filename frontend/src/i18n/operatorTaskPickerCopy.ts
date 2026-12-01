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
