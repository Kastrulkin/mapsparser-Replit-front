import type { Language } from './LanguageContext.logic';

export const miniAppReviewsCopy: Record<Language, readonly [
  title: string, onMaps: string, imported: string, unanswered: string, drafts: string,
  all: string, filters: string, source: string, rating: string, location: string,
  selected: string, clear: string, prepare: string, empty: string, emptyHint: string,
  more: string,
]> = {
  ru: ["Отзывы", "На карте", "Загружено", "Без ответа", "Черновики", "Все", "Фильтры", "Источник", "Оценка", "Точка", "Выбрано: {n}", "Сбросить", "Подготовить ответы", "Отзывов нет", "Попробуйте изменить фильтры.", "Показать ещё"],
  en: ["Reviews", "On maps", "Imported", "Unanswered", "Drafts", "All", "Filters", "Source", "Rating", "Location", "Selected: {n}", "Clear", "Draft replies", "No reviews", "Try changing the filters.", "Show more"],
  es: ["Reseñas", "En mapas", "Importadas", "Sin responder", "Borradores", "Todas", "Filtros", "Fuente", "Valoración", "Sede", "Seleccionadas: {n}", "Borrar selección", "Preparar respuestas", "No hay reseñas", "Prueba a cambiar los filtros.", "Mostrar más"],
  fr: ["Avis", "Sur les cartes", "Importés", "Sans réponse", "Brouillons", "Tous", "Filtres", "Source", "Note", "Établissement", "Sélectionnés : {n}", "Effacer", "Préparer les réponses", "Aucun avis", "Essayez de modifier les filtres.", "Afficher plus"],
  de: ["Bewertungen", "Auf Karten", "Importiert", "Unbeantwortet", "Entwürfe", "Alle", "Filter", "Quelle", "Bewertung", "Standort", "Ausgewählt: {n}", "Auswahl löschen", "Antworten entwerfen", "Keine Bewertungen", "Ändern Sie die Filter.", "Mehr anzeigen"],
  el: ["Κριτικές", "Στους χάρτες", "Εισαγμένες", "Χωρίς απάντηση", "Πρόχειρα", "Όλες", "Φίλτρα", "Πηγή", "Βαθμολογία", "Σημείο", "Επιλεγμένες: {n}", "Εκκαθάριση", "Ετοιμάστε απαντήσεις", "Δεν υπάρχουν κριτικές", "Δοκιμάστε να αλλάξετε τα φίλτρα.", "Εμφάνιση περισσότερων"],
  tr: ["Yorumlar", "Haritalarda", "İçe aktarılan", "Yanıtsız", "Taslaklar", "Tümü", "Filtreler", "Kaynak", "Puan", "Şube", "Seçilen: {n}", "Seçimi temizle", "Yanıt taslağı hazırla", "Yorum yok", "Filtreleri değiştirmeyi deneyin.", "Daha fazla göster"],
  ar: ["التقييمات", "على الخرائط", "مستوردة", "بلا رد", "المسودات", "الكل", "عوامل التصفية", "المصدر", "التقييم", "الفرع", "المحددة: {n}", "مسح التحديد", "إعداد مسودات الردود", "لا توجد تقييمات", "جرّب تغيير عوامل التصفية.", "عرض المزيد"],
  th: ["รีวิว", "บนแผนที่", "นำเข้าแล้ว", "ยังไม่ได้ตอบ", "ฉบับร่าง", "ทั้งหมด", "ตัวกรอง", "แหล่งที่มา", "คะแนน", "สาขา", "เลือกแล้ว {n} รายการ", "ล้างที่เลือก", "ร่างคำตอบ", "ไม่มีรีวิว", "ลองเปลี่ยนตัวกรอง", "แสดงเพิ่ม"],
  hy: ["Կարծիքներ", "Քարտեզներում", "Ներմուծված", "Անպատասխան", "Սևագրեր", "Բոլորը", "Զտիչներ", "Աղբյուր", "Գնահատական", "Մասնաճյուղ", "Ընտրված է՝ {n}", "Մաքրել ընտրությունը", "Պատրաստել պատասխաններ", "Կարծիքներ չկան", "Փորձեք փոխել զտիչները։", "Ցույց տալ ավելին"],
  ha: ["Ra’ayoyi", "A taswira", "An shigo da su", "Ba a amsa ba", "Daftari", "Duka", "Matatun bincike", "Tushe", "Ƙima", "Wurin aiki", "An zaɓa: {n}", "Cire zaɓi", "Shirya amsoshi", "Babu ra’ayoyi", "Gwada canza matatun bincike.", "Nuna ƙari"],
  kk: ["Пікірлер", "Карталарда", "Жүктелген", "Жауапсыз", "Нобайлар", "Барлығы", "Сүзгілер", "Дереккөз", "Баға", "Нүкте", "Таңдалғаны: {n}", "Таңдауды тазарту", "Жауап нобайларын дайындау", "Пікірлер жоқ", "Сүзгілерді өзгертіп көріңіз.", "Тағы көрсету"],
};
