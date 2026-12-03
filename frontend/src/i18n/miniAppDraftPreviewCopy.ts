import type { Language } from './LanguageContext.logic';

export const miniAppDraftPreviewCopy: Record<Language, { title: string; description: string; failed: string }> = {
  ru: {"title": "Подготовить черновик?", "description": "LocalOS напишет текст для выбранной темы. Перед публикацией его можно проверить и отредактировать.", "failed": "Не удалось подготовить подтверждение."},
  en: {"title": "Write a draft?", "description": "LocalOS will draft the post for the selected topic. You can review and edit it before publishing.", "failed": "Could not load the draft preview."},
  es: {"title": "¿Preparar un borrador?", "description": "LocalOS redactará la publicación sobre el tema elegido. Podrás revisarla y editarla antes de publicarla.", "failed": "No se pudo cargar la vista previa."},
  fr: {"title": "Préparer un brouillon ?", "description": "LocalOS rédigera une publication sur le sujet choisi. Vous pourrez la relire et la modifier avant de la publier.", "failed": "Impossible de charger l’aperçu."},
  de: {"title": "Entwurf schreiben?", "description": "LocalOS erstellt einen Entwurf zum ausgewählten Thema. Sie können ihn vor der Veröffentlichung prüfen und bearbeiten.", "failed": "Die Vorschau konnte nicht geladen werden."},
  el: {"title": "Να ετοιμαστεί προσχέδιο;", "description": "Το LocalOS θα γράψει ένα κείμενο για το επιλεγμένο θέμα. Μπορείτε να το ελέγξετε και να το επεξεργαστείτε πριν το δημοσιεύσετε.", "failed": "Δεν ήταν δυνατή η φόρτωση της προεπισκόπησης."},
  tr: {"title": "Taslak yazılsın mı?", "description": "LocalOS seçilen konuyla ilgili bir taslak hazırlayacak. Yayımlamadan önce inceleyip düzenleyebilirsiniz.", "failed": "Önizleme yüklenemedi."},
  ar: {"title": "هل تريد إعداد مسودة؟", "description": "سيكتب LocalOS مسودة للموضوع المحدّد. يمكنك مراجعتها وتعديلها قبل النشر.", "failed": "تعذّر تحميل المعاينة."},
  th: {"title": "ให้จัดทำฉบับร่างไหม", "description": "LocalOS จะร่างโพสต์ตามหัวข้อที่เลือก คุณตรวจและแก้ไขได้ก่อนเผยแพร่", "failed": "โหลดตัวอย่างไม่ได้"},
  hy: {"title": "Պատրաստե՞լ սևագիր։", "description": "LocalOS-ը կգրի ընտրված թեմայով տեքստ։ Հրապարակելուց առաջ կարող եք կարդալ և խմբագրել այն։", "failed": "Չհաջողվեց բեռնել նախադիտումը։"},
  ha: {"title": "A shirya daftari?", "description": "LocalOS zai rubuta daftari kan batun da ka zaɓa. Za ka iya karantawa da gyarawa kafin wallafawa.", "failed": "An kasa loda samfotin."},
  kk: {"title": "Нобай дайындау керек пе?", "description": "LocalOS таңдалған тақырыпқа мәтін жазады. Жарияламас бұрын оны қарап, өңдей аласыз.", "failed": "Алдын ала көріністі жүктеу мүмкін болмады."},
};
