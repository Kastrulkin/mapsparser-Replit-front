import type { Language } from '@/i18n/LanguageContext.logic';

export const journalServiceSearchCopy: Record<Language, readonly [
  region: string, source: string, reviewCost: string, preview: string, confirm: string, close: string,
]> = {
  ru: ["Поиск исполнителя по записи", "По записи сотрудника", "Проверить условия и расходы", "Проверьте перед запуском", "Подтвердить запуск поиска", "Закрыть без запуска"],
  en: ["Find a provider from a journal entry", "From a team member’s entry", "Review criteria and costs", "Review before starting", "Confirm and start search", "Close without starting"],
  es: ["Buscar un proveedor a partir de una nota", "Según la nota del equipo", "Revisar criterios y costes", "Revisa antes de iniciar la búsqueda", "Confirmar e iniciar búsqueda", "Cerrar sin iniciar"],
  fr: ["Rechercher un prestataire à partir d’une note", "D’après la note d’un membre de l’équipe", "Vérifier les critères et les coûts", "Vérifier avant de lancer la recherche", "Confirmer et lancer la recherche", "Fermer sans lancer"],
  de: ["Dienstleister zu einem Eintrag suchen", "Aus einem Eintrag des Teams", "Kriterien und Kosten prüfen", "Vor dem Start prüfen", "Suche bestätigen und starten", "Schließen, ohne zu starten"],
  el: ["Αναζήτηση επαγγελματία από σημείωση", "Από σημείωση μέλους της ομάδας", "Έλεγχος κριτηρίων και κόστους", "Ελέγξτε πριν ξεκινήσετε", "Επιβεβαίωση και έναρξη αναζήτησης", "Κλείσιμο χωρίς έναρξη"],
  ar: ["البحث عن مقدم خدمة انطلاقًا من ملاحظة", "من ملاحظة لأحد أعضاء الفريق", "مراجعة الشروط والتكاليف", "راجع قبل بدء البحث", "تأكيد البحث وبدؤه", "إغلاق دون بدء البحث"],
  th: ["หาผู้ให้บริการจากบันทึก", "จากบันทึกของสมาชิกในทีม", "ตรวจเงื่อนไขและค่าใช้จ่าย", "ตรวจสอบก่อนเริ่มค้นหา", "ยืนยันและเริ่มค้นหา", "ปิดโดยไม่เริ่มค้นหา"],
  tr: ["Kayıttan hizmet sağlayıcı bul", "Ekip üyesinin kaydından", "Koşulları ve maliyeti incele", "Başlatmadan önce kontrol edin", "Onayla ve aramayı başlat", "Başlatmadan kapat"],
  hy: ["Գտնել ծառայություն մատուցող՝ ըստ գրառման", "Աշխատակցի գրառումից", "Ստուգել պայմաններն ու ծախսերը", "Ստուգեք որոնումը սկսելուց առաջ", "Հաստատել և սկսել որոնումը", "Փակել առանց որոնելու"],
  ha: ["Nemo mai ba da sabis daga bayanin kundi", "Daga bayanin ma’aikaci", "Duba sharuɗɗa da kuɗin bincike", "Duba kafin fara bincike", "Tabbatar da fara binciken", "Rufe ba tare da farawa ba"],
  kk: ["Жазба бойынша орындаушы іздеу", "Қызметкердің жазбасы бойынша", "Шарттар мен шығынды тексеру", "Іздеуді бастамас бұрын тексеріңіз", "Растау және іздеуді бастау", "Іздеуді бастамай жабу"],
};
