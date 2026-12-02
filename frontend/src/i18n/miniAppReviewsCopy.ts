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

export const miniReviewCardCopy: Record<Language, readonly [
  noDate: string, deselect: string, select: string, guest: string, noText: string,
  published: string, draft: string, cancel: string, edit: string, copy: string,
  saving: string, save: string, markPublished: string, checking: string, prepare: string,
]> = {
  ru: ["Дата не указана", "Убрать из выбранных", "Выбрать отзыв", "Гость", "Клиент оставил оценку без текста.", "Опубликованный ответ", "Черновик LocalOS", "Отмена", "Изменить", "Скопировать", "Сохраняем…", "Сохранить черновик", "Я опубликовал ответ вручную", "Проверяем…", "Подготовить ответ"],
  en: ["Date unavailable", "Deselect review", "Select review", "Guest", "The customer left a rating without a comment.", "Published reply", "LocalOS draft", "Cancel", "Edit", "Copy", "Saving…", "Save draft", "I published the reply manually", "Checking…", "Draft a reply"],
  es: ["Fecha no disponible", "Quitar de la selección", "Seleccionar reseña", "Invitado", "El cliente dejó una valoración sin comentario.", "Respuesta publicada", "Borrador de LocalOS", "Cancelar", "Editar", "Copiar", "Guardando…", "Guardar borrador", "Publiqué la respuesta manualmente", "Comprobando…", "Preparar una respuesta"],
  fr: ["Date non disponible", "Désélectionner l’avis", "Sélectionner l’avis", "Client anonyme", "Le client a laissé une note sans commentaire.", "Réponse publiée", "Brouillon LocalOS", "Annuler", "Modifier", "Copier", "Enregistrement…", "Enregistrer le brouillon", "J’ai publié la réponse manuellement", "Vérification…", "Préparer une réponse"],
  de: ["Datum nicht verfügbar", "Auswahl für Bewertung aufheben", "Bewertung auswählen", "Gast", "Der Kunde hat eine Bewertung ohne Kommentar abgegeben.", "Veröffentlichte Antwort", "LocalOS-Entwurf", "Abbrechen", "Bearbeiten", "Kopieren", "Wird gespeichert…", "Entwurf speichern", "Ich habe die Antwort manuell veröffentlicht", "Wird geprüft…", "Antwort entwerfen"],
  el: ["Η ημερομηνία δεν είναι διαθέσιμη", "Αποεπιλογή κριτικής", "Επιλογή κριτικής", "Επισκέπτης", "Ο πελάτης άφησε βαθμολογία χωρίς σχόλιο.", "Δημοσιευμένη απάντηση", "Πρόχειρο LocalOS", "Ακύρωση", "Επεξεργασία", "Αντιγραφή", "Αποθήκευση…", "Αποθήκευση πρόχειρου", "Δημοσίευσα την απάντηση χειροκίνητα", "Έλεγχος…", "Ετοιμάστε απάντηση"],
  tr: ["Tarih belirtilmemiş", "Yorumun seçimini kaldır", "Yorumu seç", "Misafir", "Müşteri yorum yazmadan puan verdi.", "Yayımlanan yanıt", "LocalOS taslağı", "İptal", "Düzenle", "Kopyala", "Kaydediliyor…", "Taslağı kaydet", "Yanıtı kendim yayımladım", "Kontrol ediliyor…", "Yanıt taslağı hazırla"],
  ar: ["التاريخ غير متاح", "إلغاء تحديد التقييم", "تحديد التقييم", "زائر", "ترك العميل تقييمًا دون تعليق.", "الرد المنشور", "مسودة LocalOS", "إلغاء", "تعديل", "نسخ", "جارٍ الحفظ…", "حفظ المسودة", "نشرتُ الرد يدويًا", "جارٍ التحقق…", "إعداد مسودة رد"],
  th: ["ไม่ระบุวันที่", "ยกเลิกการเลือกรีวิว", "เลือกรีวิว", "ผู้ใช้ไม่ระบุชื่อ", "ลูกค้าให้คะแนนโดยไม่ได้เขียนความคิดเห็น", "คำตอบที่เผยแพร่แล้ว", "ร่างจาก LocalOS", "ยกเลิก", "แก้ไข", "คัดลอก", "กำลังบันทึก…", "บันทึกฉบับร่าง", "ฉันเผยแพร่คำตอบเองแล้ว", "กำลังตรวจสอบ…", "ร่างคำตอบ"],
  hy: ["Ամսաթիվը նշված չէ", "Հանել կարծիքի ընտրությունը", "Ընտրել կարծիքը", "Հյուր", "Հաճախորդը գնահատական է թողել առանց մեկնաբանության։", "Հրապարակված պատասխան", "LocalOS-ի սևագիր", "Չեղարկել", "Խմբագրել", "Պատճենել", "Պահպանվում է…", "Պահպանել սևագիրը", "Պատասխանը հրապարակել եմ ձեռքով", "Ստուգվում է…", "Պատրաստել պատասխան"],
  ha: ["Ba a nuna kwanan wata ba", "Cire zaɓin ra’ayi", "Zaɓi ra’ayi", "Baƙo", "Abokin ciniki ya ba da ƙima ba tare da rubuta sharhi ba.", "Amsar da aka wallafa", "Daftarin LocalOS", "Soke", "Gyara", "Kwafa", "Ana ajiyewa…", "Ajiye daftari", "Na wallafa amsar da hannu", "Ana dubawa…", "Shirya amsa"],
  kk: ["Күні көрсетілмеген", "Пікірді таңдаудан алып тастау", "Пікірді таңдау", "Қонақ", "Клиент түсініктеме жазбай, баға қалдырды.", "Жарияланған жауап", "LocalOS нобайы", "Болдырмау", "Өзгерту", "Көшіру", "Сақталып жатыр…", "Нобайды сақтау", "Жауапты қолмен жарияладым", "Тексеріліп жатыр…", "Жауап нобайын дайындау"],
};
