import type { Language } from './LanguageContext.logic';

export const manualPlacementCopy: Record<Language, readonly [
  verified: string, open: string, copyText: string, copied: string, copyFailed: string, download: string, markPublished: string,
]> = {
  ru: ['Проверил на площадке: текст и выбранные фото отображаются правильно.', 'Открыть размещение', 'Скопировать текст', 'Текст скопирован.', 'Не удалось скопировать текст.', 'Скачать фото', 'Отметить размещённым'],
  en: ['I checked the platform and the text and selected photos look right.', 'Open on platform', 'Copy text', 'Text copied.', 'Couldn’t copy the text.', 'Download photo', 'Mark as published'],
  es: ['He comprobado que el texto y las fotos seleccionadas se ven correctamente en la plataforma.', 'Abrir en la plataforma', 'Copiar texto', 'Texto copiado.', 'No se pudo copiar el texto.', 'Descargar foto', 'Marcar como publicado'],
  fr: ['J’ai vérifié que le texte et les photos sélectionnées s’affichent correctement sur la plateforme.', 'Ouvrir sur la plateforme', 'Copier le texte', 'Texte copié.', 'Impossible de copier le texte.', 'Télécharger la photo', 'Marquer comme publié'],
  de: ['Ich habe geprüft, dass der Text und die ausgewählten Fotos auf der Plattform richtig angezeigt werden.', 'Auf der Plattform öffnen', 'Text kopieren', 'Text kopiert.', 'Der Text konnte nicht kopiert werden.', 'Foto herunterladen', 'Als veröffentlicht markieren'],
  el: ['Έλεγξα στην πλατφόρμα ότι το κείμενο και οι επιλεγμένες φωτογραφίες εμφανίζονται σωστά.', 'Άνοιγμα στην πλατφόρμα', 'Αντιγραφή κειμένου', 'Το κείμενο αντιγράφηκε.', 'Δεν ήταν δυνατή η αντιγραφή του κειμένου.', 'Λήψη φωτογραφίας', 'Σήμανση ως δημοσιευμένο'],
  tr: ['Metnin ve seçilen fotoğrafların platformda düzgün göründüğünü kontrol ettim.', 'Platformda aç', 'Metni kopyala', 'Metin kopyalandı.', 'Metin kopyalanamadı.', 'Fotoğrafı indir', 'Yayımlandı olarak işaretle'],
  ar: ['تحققت من ظهور النص والصور المحددة بشكل صحيح على المنصة.', 'فتح على المنصة', 'نسخ النص', 'تم نسخ النص.', 'تعذّر نسخ النص.', 'تنزيل الصورة', 'وضع علامة «تم النشر»'],
  th: ['ฉันตรวจแล้วว่าข้อความและรูปที่เลือกแสดงถูกต้องบนแพลตฟอร์ม', 'เปิดบนแพลตฟอร์ม', 'คัดลอกข้อความ', 'คัดลอกข้อความแล้ว', 'คัดลอกข้อความไม่ได้', 'ดาวน์โหลดรูป', 'ระบุว่าเผยแพร่แล้ว'],
  hy: ['Ստուգել եմ, որ հարթակում տեքստն ու ընտրված լուսանկարները ճիշտ են ցուցադրվում։', 'Բացել հարթակում', 'Պատճենել տեքստը', 'Տեքստը պատճենվել է։', 'Չհաջողվեց պատճենել տեքստը։', 'Ներբեռնել լուսանկարը', 'Նշել որպես հրապարակված'],
  ha: ['Na duba kuma rubutu da hotunan da aka zaɓa suna bayyana daidai a dandamalin.', 'Buɗe a dandamalin', 'Kwafi rubutu', 'An kwafi rubutun.', 'An kasa kwafin rubutun.', 'Sauke hoto', 'Yi alama cewa an wallafa'],
  kk: ['Платформада мәтін мен таңдалған фотолардың дұрыс көрінетінін тексердім.', 'Платформада ашу', 'Мәтінді көшіру', 'Мәтін көшірілді.', 'Мәтінді көшіру мүмкін болмады.', 'Фотоны жүктеп алу', 'Жарияланған деп белгілеу'],
};

export const manualPreparationCopy: Record<Language, readonly [prepare: string, preparing: string, ready: string, failed: string]> = {
  ru: ['Разместить вручную', 'Готовим…', '{platform}: подготовлено для ручного размещения.', 'Не удалось подготовить ручное размещение.'],
  en: ['Publish manually', 'Preparing…', 'Ready to publish manually on {platform}.', 'Couldn’t prepare the post for manual publishing.'],
  es: ['Publicar manualmente', 'Preparando…', 'Listo para publicar manualmente en {platform}.', 'No se pudo preparar la publicación manual.'],
  fr: ['Publier manuellement', 'Préparation…', 'Prêt à être publié manuellement sur {platform}.', 'Impossible de préparer la publication manuelle.'],
  de: ['Manuell veröffentlichen', 'Wird vorbereitet…', 'Bereit zur manuellen Veröffentlichung auf {platform}.', 'Der Beitrag konnte nicht für die manuelle Veröffentlichung vorbereitet werden.'],
  el: ['Μη αυτόματη δημοσίευση', 'Προετοιμασία…', 'Έτοιμο για μη αυτόματη δημοσίευση στο {platform}.', 'Δεν ήταν δυνατή η προετοιμασία για μη αυτόματη δημοσίευση.'],
  tr: ['Elle yayımla', 'Hazırlanıyor…', 'Gönderi {platform} üzerinde elle yayımlanmaya hazır.', 'Gönderi elle yayımlanmak üzere hazırlanamadı.'],
  ar: ['النشر يدويًا', 'جارٍ التجهيز…', 'المنشور جاهز للنشر يدويًا على {platform}.', 'تعذّر تجهيز المنشور للنشر يدويًا.'],
  th: ['เผยแพร่ด้วยตนเอง', 'กำลังเตรียม…', 'พร้อมเผยแพร่ด้วยตนเองบน {platform}', 'เตรียมโพสต์สำหรับเผยแพร่ด้วยตนเองไม่ได้'],
  hy: ['Հրապարակել ձեռքով', 'Նախապատրաստվում է…', 'Պատրաստ է ձեռքով հրապարակման {platform} հարթակում։', 'Չհաջողվեց պատրաստել գրառումը ձեռքով հրապարակման համար։'],
  ha: ['Wallafa da hannu', 'Ana shiryawa…', 'An shirya wallafar don wallafawa da hannu a {platform}.', 'An kasa shirya wallafar don wallafawa da hannu.'],
  kk: ['Қолмен жариялау', 'Дайындалып жатыр…', '{platform} платформасында қолмен жариялауға дайын.', 'Жазбаны қолмен жариялауға дайындау мүмкін болмады.'],
};
