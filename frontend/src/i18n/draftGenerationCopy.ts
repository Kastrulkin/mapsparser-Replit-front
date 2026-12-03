import type { Language } from './LanguageContext.logic';

export const draftGenerationCopy: Record<Language, readonly [
  preparing: string, ready: string, failed: string, contextFailed: string, variantSelected: string, variantFailed: string,
]> = {
  ru: ['LocalOS готовит черновик', 'Текст готов. Проверьте его и утвердите публикацию.', 'Не удалось написать текст. Попробуйте ещё раз.', 'Не удалось сохранить детали', 'Вариант выбран. Проверьте текст перед утверждением.', 'Не удалось выбрать вариант'],
  en: ['LocalOS is drafting your post', 'The draft is ready. Review it before approving.', 'Couldn’t write the draft. Try again.', 'Couldn’t save the details.', 'Version selected. Review the text before approving.', 'Couldn’t select the version.'],
  es: ['LocalOS está preparando el borrador', 'El borrador está listo. Revísalo antes de aprobarlo.', 'No se pudo preparar el borrador. Inténtalo de nuevo.', 'No se pudieron guardar los detalles.', 'Versión seleccionada. Revisa el texto antes de aprobarlo.', 'No se pudo seleccionar la versión.'],
  fr: ['LocalOS prépare le brouillon', 'Le brouillon est prêt. Relisez-le avant de le valider.', 'Impossible de rédiger le brouillon. Réessayez.', 'Impossible d’enregistrer les précisions.', 'Version sélectionnée. Relisez le texte avant de le valider.', 'Impossible de sélectionner cette version.'],
  de: ['LocalOS erstellt den Entwurf', 'Der Entwurf ist fertig. Prüfen Sie ihn vor der Freigabe.', 'Der Entwurf konnte nicht erstellt werden. Versuchen Sie es erneut.', 'Die Angaben konnten nicht gespeichert werden.', 'Version ausgewählt. Prüfen Sie den Text vor der Freigabe.', 'Die Version konnte nicht ausgewählt werden.'],
  el: ['Το LocalOS ετοιμάζει το πρόχειρο', 'Το πρόχειρο είναι έτοιμο. Ελέγξτε το πριν το εγκρίνετε.', 'Δεν ήταν δυνατή η δημιουργία του προχείρου. Δοκιμάστε ξανά.', 'Δεν ήταν δυνατή η αποθήκευση των λεπτομερειών.', 'Η έκδοση επιλέχθηκε. Ελέγξτε το κείμενο πριν το εγκρίνετε.', 'Δεν ήταν δυνατή η επιλογή της έκδοσης.'],
  tr: ['LocalOS taslağı hazırlıyor', 'Taslak hazır. Onaylamadan önce inceleyin.', 'Taslak yazılamadı. Tekrar deneyin.', 'Ayrıntılar kaydedilemedi.', 'Sürüm seçildi. Onaylamadan önce metni inceleyin.', 'Sürüm seçilemedi.'],
  ar: ['يعدّ LocalOS المسودة', 'المسودة جاهزة. راجعها قبل اعتمادها.', 'تعذّر إعداد المسودة. حاول مرة أخرى.', 'تعذّر حفظ التفاصيل.', 'تم اختيار النسخة. راجع النص قبل اعتماده.', 'تعذّر اختيار النسخة.'],
  th: ['LocalOS กำลังเขียนฉบับร่าง', 'ฉบับร่างพร้อมแล้ว ตรวจสอบก่อนอนุมัติ', 'เขียนฉบับร่างไม่ได้ โปรดลองอีกครั้ง', 'บันทึกรายละเอียดไม่ได้', 'เลือกฉบับแล้ว ตรวจสอบข้อความก่อนอนุมัติ', 'เลือกฉบับนี้ไม่ได้'],
  hy: ['LocalOS-ը պատրաստում է սևագիրը', 'Սևագիրը պատրաստ է։ Ստուգեք այն հաստատելուց առաջ։', 'Չհաջողվեց գրել սևագիրը։ Փորձեք կրկին։', 'Չհաջողվեց պահպանել մանրամասները։', 'Տարբերակն ընտրվել է։ Ստուգեք տեքստը հաստատելուց առաջ։', 'Չհաջողվեց ընտրել տարբերակը։'],
  ha: ['LocalOS na shirya daftarin wallafar', 'Daftarin ya shirya. Ku duba kafin amincewa.', 'An kasa rubuta daftarin. Sake gwadawa.', 'An kasa adana bayanan.', 'An zaɓi sigar. Ku duba rubutun kafin amincewa.', 'An kasa zaɓar sigar.'],
  kk: ['LocalOS нобай дайындап жатыр', 'Нобай дайын. Бекітпес бұрын тексеріңіз.', 'Нобай дайындау мүмкін болмады. Қайталап көріңіз.', 'Мәліметтерді сақтау мүмкін болмады.', 'Нұсқа таңдалды. Мәтінді бекітпес бұрын тексеріңіз.', 'Нұсқаны таңдау мүмкін болмады.'],
};
