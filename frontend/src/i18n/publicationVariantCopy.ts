import type { Language } from './LanguageContext.logic';

export const publicationVariantCopy: Record<Language, readonly [
  rewriting: string, rewrite: string, previewHint: string, status: string, preparing: string, refresh: string, prepare: string,
]> = {
  ru: ['Обновляем версии...', 'Переписать автоматические версии', 'LocalOS подготовит черновики для выбранных каналов. Публикацию вы подтвердите отдельно.', 'Статус', 'Подготавливаем версии...', 'Обновить версии для каналов', 'Подготовить версии для каналов'],
  en: ['Updating versions…', 'Rewrite automatically generated versions', 'LocalOS will draft text for the selected channels. You can confirm publishing separately.', 'Status', 'Preparing versions…', 'Update channel versions', 'Prepare channel versions'],
  es: ['Actualizando versiones…', 'Reescribir versiones generadas automáticamente', 'LocalOS preparará borradores para los canales seleccionados. Podrás confirmar la publicación por separado.', 'Estado', 'Preparando versiones…', 'Actualizar versiones por canal', 'Preparar versiones por canal'],
  fr: ['Mise à jour des versions…', 'Réécrire les versions générées automatiquement', 'LocalOS préparera des brouillons pour les canaux sélectionnés. Vous pourrez confirmer la publication séparément.', 'Statut', 'Préparation des versions…', 'Mettre à jour les versions par canal', 'Préparer les versions par canal'],
  de: ['Versionen werden aktualisiert…', 'Automatisch erstellte Versionen überarbeiten', 'LocalOS erstellt Entwürfe für die ausgewählten Kanäle. Die Veröffentlichung bestätigen Sie separat.', 'Status', 'Versionen werden vorbereitet…', 'Kanalversionen aktualisieren', 'Kanalversionen vorbereiten'],
  el: ['Ενημέρωση εκδόσεων…', 'Ξαναγράψτε τις αυτόματα παραγόμενες εκδόσεις', 'Το LocalOS θα ετοιμάσει κείμενα για τα επιλεγμένα κανάλια. Θα επιβεβαιώσετε τη δημοσίευση ξεχωριστά.', 'Κατάσταση', 'Προετοιμασία εκδόσεων…', 'Ενημέρωση εκδόσεων ανά κανάλι', 'Προετοιμασία εκδόσεων ανά κανάλι'],
  tr: ['Sürümler güncelleniyor…', 'Otomatik oluşturulan sürümleri yeniden yaz', 'LocalOS seçilen kanallar için taslak hazırlar. Yayımlamayı ayrıca onaylayabilirsiniz.', 'Durum', 'Sürümler hazırlanıyor…', 'Kanal sürümlerini güncelle', 'Kanal sürümlerini hazırla'],
  ar: ['جارٍ تحديث النسخ…', 'إعادة كتابة النسخ المُنشأة تلقائيًا', 'سيعدّ LocalOS مسودات للقنوات المحددة. يمكنك تأكيد النشر في خطوة مستقلة.', 'الحالة', 'جارٍ إعداد النسخ…', 'تحديث نسخ القنوات', 'إعداد نسخ القنوات'],
  th: ['กำลังอัปเดตฉบับร่าง…', 'เขียนฉบับที่สร้างอัตโนมัติใหม่', 'LocalOS จะร่างข้อความสำหรับช่องทางที่เลือก คุณยืนยันการเผยแพร่ได้ในอีกขั้นตอนหนึ่ง', 'สถานะ', 'กำลังเตรียมฉบับร่าง…', 'อัปเดตฉบับร่างรายช่องทาง', 'เตรียมฉบับร่างรายช่องทาง'],
  hy: ['Տարբերակները թարմացվում են…', 'Վերաշարադրել ավտոմատ ստեղծված տարբերակները', 'LocalOS-ը սևագրեր կպատրաստի ընտրված ալիքների համար։ Հրապարակումը կհաստատեք առանձին։', 'Կարգավիճակ', 'Տարբերակները պատրաստվում են…', 'Թարմացնել ալիքների տարբերակները', 'Պատրաստել ալիքների տարբերակները'],
  ha: ['Ana sabunta sigogi…', 'Sake rubuta sigogin da aka ƙirƙira ta atomatik', 'LocalOS zai shirya daftari don tashoshin da aka zaɓa. Za ku tabbatar da wallafawa a wani mataki dabam.', 'Matsayi', 'Ana shirya sigogi…', 'Sabunta sigogin tashoshi', 'Shirya sigogin tashoshi'],
  kk: ['Нұсқалар жаңартылып жатыр…', 'Автоматты нұсқаларды қайта жазу', 'LocalOS таңдалған арналар үшін нобайлар дайындайды. Жариялауды бөлек растайсыз.', 'Күйі', 'Нұсқалар дайындалып жатыр…', 'Арналарға арналған нұсқаларды жаңарту', 'Арналарға арналған нұсқаларды дайындау'],
};

export const publicationSaveCopy: Record<Language, readonly [
  save: string, saving: string, chooseChannel: string, saved: string, failed: string,
]> = {
  ru: ['Сохранить изменения', 'Сохраняем...', 'Выберите хотя бы один канал публикации.', 'Изменения сохранены.', 'Не удалось сохранить публикацию'],
  en: ['Save changes', 'Saving…', 'Choose at least one channel.', 'Changes saved.', 'Couldn’t save the post.'],
  es: ['Guardar cambios', 'Guardando…', 'Elige al menos un canal.', 'Cambios guardados.', 'No se pudo guardar la publicación.'],
  fr: ['Enregistrer les modifications', 'Enregistrement…', 'Choisissez au moins un canal.', 'Modifications enregistrées.', 'Impossible d’enregistrer la publication.'],
  de: ['Änderungen speichern', 'Wird gespeichert…', 'Wählen Sie mindestens einen Kanal aus.', 'Änderungen gespeichert.', 'Der Beitrag konnte nicht gespeichert werden.'],
  el: ['Αποθήκευση αλλαγών', 'Αποθήκευση…', 'Επιλέξτε τουλάχιστον ένα κανάλι.', 'Οι αλλαγές αποθηκεύτηκαν.', 'Δεν ήταν δυνατή η αποθήκευση της δημοσίευσης.'],
  tr: ['Değişiklikleri kaydet', 'Kaydediliyor…', 'En az bir kanal seçin.', 'Değişiklikler kaydedildi.', 'Gönderi kaydedilemedi.'],
  ar: ['حفظ التغييرات', 'جارٍ الحفظ…', 'اختر قناة واحدة على الأقل.', 'تم حفظ التغييرات.', 'تعذّر حفظ المنشور.'],
  th: ['บันทึกการเปลี่ยนแปลง', 'กำลังบันทึก…', 'เลือกอย่างน้อยหนึ่งช่องทาง', 'บันทึกการเปลี่ยนแปลงแล้ว', 'บันทึกโพสต์ไม่ได้'],
  hy: ['Պահպանել փոփոխությունները', 'Պահպանվում է…', 'Ընտրեք առնվազն մեկ ալիք։', 'Փոփոխությունները պահպանվել են։', 'Չհաջողվեց պահպանել գրառումը։'],
  ha: ['Adana canje-canje', 'Ana adanawa…', 'Zaɓi aƙalla tasha ɗaya.', 'An adana canje-canje.', 'An kasa adana wallafar.'],
  kk: ['Өзгерістерді сақтау', 'Сақталып жатыр…', 'Кемінде бір арнаны таңдаңыз.', 'Өзгерістер сақталды.', 'Жазбаны сақтау мүмкін болмады.'],
};

export const publicationVariantFeedback: Record<Language, readonly [
  preserved: string, removed: string, updated: string, prepared: string, failed: string,
]> = {
  ru: ['Версии обновлены. Запланированные или опубликованные тексты сохранены: {count}.', 'Версии обновлены. Ненужные черновики убраны: {count}.', 'Автоматические версии обновлены: {count}. Ручные правки сохранены.', 'Подготовлено версий для каналов: {count}.', 'Не удалось подготовить каналы'],
  en: ['Versions updated. Scheduled or published texts kept: {count}.', 'Versions updated. Unused drafts removed: {count}.', 'Automatic versions updated: {count}. Manual edits were kept.', 'Channel versions prepared: {count}.', 'Couldn’t prepare the channel versions.'],
  es: ['Versiones actualizadas. Textos programados o publicados conservados: {count}.', 'Versiones actualizadas. Borradores sin usar eliminados: {count}.', 'Versiones automáticas actualizadas: {count}. Se conservaron los cambios manuales.', 'Versiones para canales preparadas: {count}.', 'No se pudieron preparar las versiones por canal.'],
  fr: ['Versions mises à jour. Textes programmés ou publiés conservés : {count}.', 'Versions mises à jour. Brouillons inutilisés supprimés : {count}.', 'Versions automatiques mises à jour : {count}. Les modifications manuelles ont été conservées.', 'Versions préparées pour les canaux : {count}.', 'Impossible de préparer les versions par canal.'],
  de: ['Versionen aktualisiert. Geplante oder veröffentlichte Texte beibehalten: {count}.', 'Versionen aktualisiert. Nicht benötigte Entwürfe entfernt: {count}.', 'Automatisch erstellte Versionen aktualisiert: {count}. Manuelle Änderungen wurden beibehalten.', 'Kanalversionen vorbereitet: {count}.', 'Die Kanalversionen konnten nicht vorbereitet werden.'],
  el: ['Οι εκδόσεις ενημερώθηκαν. Προγραμματισμένα ή δημοσιευμένα κείμενα που διατηρήθηκαν: {count}.', 'Οι εκδόσεις ενημερώθηκαν. Πρόχειρα που αφαιρέθηκαν: {count}.', 'Αυτόματες εκδόσεις που ενημερώθηκαν: {count}. Οι χειροκίνητες αλλαγές διατηρήθηκαν.', 'Εκδόσεις που ετοιμάστηκαν για τα κανάλια: {count}.', 'Δεν ήταν δυνατή η προετοιμασία των εκδόσεων ανά κανάλι.'],
  tr: ['Sürümler güncellendi. Korunan zamanlanmış veya yayımlanmış metin sayısı: {count}.', 'Sürümler güncellendi. Kaldırılan gereksiz taslak sayısı: {count}.', 'Güncellenen otomatik sürüm sayısı: {count}. Elle yapılan değişiklikler korundu.', 'Hazırlanan kanal sürümü sayısı: {count}.', 'Kanal sürümleri hazırlanamadı.'],
  ar: ['تم تحديث النسخ. عدد النصوص المجدولة أو المنشورة التي حُفظت: {count}.', 'تم تحديث النسخ. عدد المسودات غير المستخدمة التي أُزيلت: {count}.', 'عدد النسخ التلقائية التي حُدّثت: {count}. تم الاحتفاظ بالتعديلات اليدوية.', 'عدد النسخ التي أُعدّت للقنوات: {count}.', 'تعذّر إعداد نسخ القنوات.'],
  th: ['อัปเดตฉบับร่างแล้ว เก็บข้อความที่ตั้งเวลาหรือเผยแพร่แล้วไว้ {count} รายการ', 'อัปเดตฉบับร่างแล้ว ลบฉบับที่ไม่ได้ใช้ {count} รายการ', 'อัปเดตฉบับที่สร้างอัตโนมัติ {count} รายการ โดยเก็บการแก้ไขด้วยตนเองไว้', 'เตรียมฉบับร่างสำหรับช่องทางแล้ว {count} รายการ', 'เตรียมฉบับร่างรายช่องทางไม่ได้'],
  hy: ['Տարբերակները թարմացվել են։ Պահպանված պլանավորված կամ հրապարակված տեքստեր՝ {count}։', 'Տարբերակները թարմացվել են։ Հեռացված ավելորդ սևագրեր՝ {count}։', 'Թարմացված ավտոմատ տարբերակներ՝ {count}։ Ձեռքով կատարված փոփոխությունները պահպանվել են։', 'Ալիքների համար պատրաստված տարբերակներ՝ {count}։', 'Չհաջողվեց պատրաստել ալիքների տարբերակները։'],
  ha: ['An sabunta sigogi. Rubutun da aka tsara ko aka wallafa da aka bar su: {count}.', 'An sabunta sigogi. An cire daftarin da ba a amfani da su: {count}.', 'An sabunta sigogi na atomatik: {count}. An riƙe gyaran da aka yi da hannu.', 'Sigogin da aka shirya wa tashoshi: {count}.', 'An kasa shirya sigogin tashoshi.'],
  kk: ['Нұсқалар жаңартылды. Сақталған жоспарлы немесе жарияланған мәтіндер: {count}.', 'Нұсқалар жаңартылды. Қажетсіз нобайлар өшірілді: {count}.', 'Автоматты нұсқалар жаңартылды: {count}. Қолмен жасалған түзетулер сақталды.', 'Арналарға дайындалған нұсқалар: {count}.', 'Арналарға нұсқа дайындау мүмкін болмады.'],
};
