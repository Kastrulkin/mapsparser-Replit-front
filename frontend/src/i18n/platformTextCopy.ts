import type { Language } from './LanguageContext.logic';

export const platformTextCopy: Record<Language, readonly [
  edit: string, field: string, save: string, saving: string, cancel: string, saved: string, error: string,
]> = {
  ru: ['Изменить текст', 'Текст публикации', 'Сохранить текст', 'Сохраняем…', 'Отмена', '{platform}: текст сохранён. Проверьте и подтвердите публикацию.', 'Не удалось сохранить текст публикации.'],
  en: ['Edit text', 'Post text', 'Save text', 'Saving…', 'Cancel', 'Text saved for {platform}. Review and confirm the post.', 'Couldn’t save the post text.'],
  es: ['Editar texto', 'Texto de la publicación', 'Guardar texto', 'Guardando…', 'Cancelar', 'Texto guardado para {platform}. Revisa y confirma la publicación.', 'No se pudo guardar el texto de la publicación.'],
  fr: ['Modifier le texte', 'Texte de la publication', 'Enregistrer le texte', 'Enregistrement…', 'Annuler', 'Texte enregistré pour {platform}. Vérifiez et confirmez la publication.', 'Impossible d’enregistrer le texte de la publication.'],
  de: ['Text bearbeiten', 'Beitragstext', 'Text speichern', 'Wird gespeichert…', 'Abbrechen', 'Text für {platform} gespeichert. Prüfen und bestätigen Sie den Beitrag.', 'Der Beitragstext konnte nicht gespeichert werden.'],
  el: ['Επεξεργασία κειμένου', 'Κείμενο δημοσίευσης', 'Αποθήκευση κειμένου', 'Αποθήκευση…', 'Ακύρωση', 'Το κείμενο για το {platform} αποθηκεύτηκε. Ελέγξτε και επιβεβαιώστε τη δημοσίευση.', 'Δεν ήταν δυνατή η αποθήκευση του κειμένου.'],
  tr: ['Metni düzenle', 'Gönderi metni', 'Metni kaydet', 'Kaydediliyor…', 'İptal', '{platform} için metin kaydedildi. Gönderiyi inceleyip onaylayın.', 'Gönderi metni kaydedilemedi.'],
  ar: ['تعديل النص', 'نص المنشور', 'حفظ النص', 'جارٍ الحفظ…', 'إلغاء', 'تم حفظ النص لمنصة {platform}. راجع المنشور وأكّده.', 'تعذّر حفظ نص المنشور.'],
  th: ['แก้ไขข้อความ', 'ข้อความโพสต์', 'บันทึกข้อความ', 'กำลังบันทึก…', 'ยกเลิก', 'บันทึกข้อความสำหรับ {platform} แล้ว ตรวจสอบและยืนยันโพสต์', 'บันทึกข้อความโพสต์ไม่ได้'],
  hy: ['Խմբագրել տեքստը', 'Հրապարակման տեքստը', 'Պահպանել տեքստը', 'Պահպանվում է…', 'Չեղարկել', '{platform} հարթակի տեքստը պահպանվել է։ Ստուգեք և հաստատեք հրապարակումը։', 'Չհաջողվեց պահպանել հրապարակման տեքստը։'],
  ha: ['Gyara rubutu', 'Rubutun wallafa', 'Adana rubutu', 'Ana adanawa…', 'Soke', 'An adana rubutun don {platform}. Duba wallafar sannan ku tabbatar.', 'An kasa adana rubutun wallafar.'],
  kk: ['Мәтінді өңдеу', 'Жазба мәтіні', 'Мәтінді сақтау', 'Сақталып жатыр…', 'Бас тарту', '{platform} платформасына арналған мәтін сақталды. Жазбаны тексеріп, растаңыз.', 'Жазба мәтінін сақтау мүмкін болмады.'],
};
