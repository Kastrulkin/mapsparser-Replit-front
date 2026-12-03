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
