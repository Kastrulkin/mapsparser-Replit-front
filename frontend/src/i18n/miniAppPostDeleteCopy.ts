import type { Language } from './LanguageContext.logic';

export const miniAppPostDeleteCopy: Record<Language, {
  remove: string;
  title: string;
  description: string;
  failed: string;
  removeSelectedPlan: string;
}> = {
  ru: {"remove": "Удалить пост", "title": "Удалить пост «{post}»?", "description": "Удаление без восстановления. Фотографии останутся в медиатеке.", "failed": "Не удалось удалить пост.", "removeSelectedPlan": "Удалить выбранный план"},
  en: {"remove": "Delete post", "title": "Delete “{post}”?", "description": "You can’t restore the post after deleting it. Its photos will stay in the media library.", "failed": "Could not delete the post.", "removeSelectedPlan": "Delete selected plan"},
  es: {"remove": "Eliminar publicación", "title": "¿Eliminar «{post}»?", "description": "La publicación no se puede recuperar. Sus fotos seguirán en la biblioteca multimedia.", "failed": "No se pudo eliminar la publicación.", "removeSelectedPlan": "Eliminar el plan seleccionado"},
  fr: {"remove": "Supprimer la publication", "title": "Supprimer « {post} » ?", "description": "La suppression est définitive. Les photos resteront dans la médiathèque.", "failed": "Impossible de supprimer la publication.", "removeSelectedPlan": "Supprimer le plan sélectionné"},
  de: {"remove": "Beitrag löschen", "title": "„{post}“ löschen?", "description": "Der Beitrag lässt sich danach nicht wiederherstellen. Die Fotos bleiben in der Mediathek.", "failed": "Der Beitrag konnte nicht gelöscht werden.", "removeSelectedPlan": "Ausgewählten Plan löschen"},
  el: {"remove": "Διαγραφή δημοσίευσης", "title": "Να διαγραφεί η δημοσίευση «{post}»;", "description": "Η διαγραφή είναι οριστική. Οι φωτογραφίες θα παραμείνουν στη βιβλιοθήκη πολυμέσων.", "failed": "Δεν ήταν δυνατή η διαγραφή της δημοσίευσης.", "removeSelectedPlan": "Διαγραφή επιλεγμένου πλάνου"},
  tr: {"remove": "Gönderiyi sil", "title": "“{post}” silinsin mi?", "description": "Gönderi silindikten sonra geri alınamaz. Fotoğraflar medya kitaplığında kalır.", "failed": "Gönderi silinemedi.", "removeSelectedPlan": "Seçili planı sil"},
  ar: {"remove": "حذف المنشور", "title": "هل تريد حذف «{post}»؟", "description": "الحذف نهائي. ستبقى الصور في مكتبة الوسائط.", "failed": "تعذّر حذف المنشور.", "removeSelectedPlan": "حذف الخطة المحددة"},
  th: {"remove": "ลบโพสต์", "title": "ลบ “{post}” หรือไม่", "description": "ลบแล้วกู้คืนโพสต์ไม่ได้ รูปจะยังอยู่ในคลังสื่อ", "failed": "ลบโพสต์ไม่ได้", "removeSelectedPlan": "ลบแผนที่เลือก"},
  hy: {"remove": "Ջնջել հրապարակումը", "title": "Ջնջե՞լ «{post}» հրապարակումը։", "description": "Հրապարակումը հնարավոր չի լինի վերականգնել։ Լուսանկարները կմնան մեդիադարանում։", "failed": "Չհաջողվեց ջնջել հրապարակումը։", "removeSelectedPlan": "Ջնջել ընտրված պլանը"},
  ha: {"remove": "Goge wallafa", "title": "A goge “{post}”?", "description": "Ba za a iya dawo da wallafar bayan gogewa ba. Hotuna za su kasance a ma’ajiyar hotuna.", "failed": "An kasa goge wallafar.", "removeSelectedPlan": "Goge tsarin da aka zaɓa"},
  kk: {"remove": "Жарияланымды жою", "title": "«{post}» жарияланымын жою керек пе?", "description": "Жойылған жарияланымды қалпына келтіру мүмкін емес. Фотолар медиатекада қалады.", "failed": "Жарияланымды жою мүмкін болмады.", "removeSelectedPlan": "Таңдалған жоспарды жою"},
};
