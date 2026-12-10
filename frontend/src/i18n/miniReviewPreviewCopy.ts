import type { Language } from './LanguageContext.logic';

export const miniReviewPreviewCopy: Record<Language, readonly [
  title: string, description: string, close: string, count: string, location: string,
  estimatedCost: string, cancel: string, working: string, confirm: string,
]> = {
  ru: ["Проверьте, на какие отзывы подготовить ответы", "LocalOS создаст черновики. Опубликовать ответы можно вручную.", "Закрыть окно", "Отзывов", "Выбранная точка", "Стоимость в кредитах", "Отмена", "Готовим черновики…", "Подготовить ответы"],
  en: ["Review your selection", "LocalOS will draft replies for you to publish manually.", "Close preview", "Reviews", "Selected location", "Estimated credits", "Cancel", "Drafting replies…", "Draft replies"],
  es: ["Revisa las reseñas seleccionadas", "LocalOS preparará borradores para que publiques las respuestas manualmente.", "Cerrar vista previa", "Reseñas", "Sede seleccionada", "Créditos estimados", "Cancelar", "Redactando respuestas…", "Preparar respuestas"],
  fr: ["Vérifiez les avis sélectionnés", "LocalOS préparera les réponses. Vous pourrez ensuite les publier vous-même.", "Fermer l’aperçu", "Avis", "Établissement sélectionné", "Crédits estimés", "Annuler", "Rédaction des réponses…", "Préparer les réponses"],
  de: ["Ausgewählte Bewertungen prüfen", "LocalOS erstellt Antwortentwürfe, die Sie selbst veröffentlichen können.", "Vorschau schließen", "Bewertungen", "Ausgewählter Standort", "Voraussichtliche Kosten in Credits", "Abbrechen", "Antworten werden erstellt…", "Antworten entwerfen"],
  el: ["Ελέγξτε τις επιλεγμένες κριτικές", "Το LocalOS θα ετοιμάσει πρόχειρες απαντήσεις που μπορείτε να δημοσιεύσετε εσείς.", "Κλείσιμο προεπισκόπησης", "Κριτικές", "Επιλεγμένο σημείο", "Εκτιμώμενες πιστώσεις", "Ακύρωση", "Σύνταξη απαντήσεων…", "Ετοιμάστε απαντήσεις"],
  tr: ["Seçtiğiniz yorumları kontrol edin", "LocalOS yanıt taslakları hazırlar. Yanıtları siz yayımlayabilirsiniz.", "Önizlemeyi kapat", "Yorumlar", "Seçilen şube", "Tahmini kredi tutarı", "İptal", "Yanıtlar hazırlanıyor…", "Yanıt taslağı hazırla"],
  ar: ["راجع التقييمات المحدّدة", "سيُعدّ LocalOS مسودات يمكنك نشرها بنفسك.", "إغلاق المعاينة", "التقييمات", "الفرع المحدّد", "التكلفة التقديرية بالرصيد", "إلغاء", "جارٍ إعداد الردود…", "إعداد مسودات الردود"],
  th: ["ตรวจสอบรีวิวที่เลือก", "LocalOS จะร่างคำตอบให้ คุณสามารถเผยแพร่คำตอบได้เอง", "ปิดตัวอย่าง", "จำนวนรีวิว", "สาขาที่เลือก", "เครดิตที่คาดว่าจะใช้", "ยกเลิก", "กำลังร่างคำตอบ…", "ร่างคำตอบ"],
  hy: ["Ստուգեք ընտրված կարծիքները", "LocalOS-ը կպատրաստի պատասխանների սևագրեր, որոնք կարող եք հրապարակել ինքներդ։", "Փակել նախադիտումը", "Կարծիքներ", "Ընտրված մասնաճյուղ", "Մոտավոր արժեքը կրեդիտներով", "Չեղարկել", "Պատրաստում ենք պատասխանները…", "Պատրաստել պատասխաններ"],
  ha: ["Duba ra’ayoyin da ka zaɓa", "LocalOS zai tsara amsoshin da za ka iya wallafawa da kanka.", "Rufe samfoti", "Ra’ayoyi", "Wurin da aka zaɓa", "Kiredit da ake tsammanin za a kashe", "Soke", "Ana tsara amsoshi…", "Shirya amsoshi"],
  kk: ["Таңдалған пікірлерді тексеріңіз", "LocalOS жауап нобайларын дайындайды. Жауаптарды өзіңіз жариялай аласыз.", "Алдын ала қарауды жабу", "Пікірлер", "Таңдалған нүкте", "Кредитпен есептелген болжамды құны", "Бас тарту", "Жауаптар дайындалып жатыр…", "Жауап нобайларын дайындау"],
};
