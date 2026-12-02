import type { Language } from './LanguageContext.logic';

export const todayMobileChatCopy: Record<Language, readonly [
  title: string, example: string, send: string, review: string,
]> = {
  ru: ['Поручить ЛокалОС', 'Например: подготовь ответы', 'Отправить поручение', 'Опишите, что нужно сделать. Перед публикацией, отправкой или оплатой LocalOS попросит подтверждение.'],
  en: ['Ask LocalOS', 'For example: draft replies to reviews', 'Send request', 'Describe what you’d like done. LocalOS will ask you to confirm before publishing, sending or paying.'],
  es: ['Pídeselo a LocalOS', 'Por ejemplo: prepara respuestas a las reseñas', 'Enviar solicitud', 'Describe qué necesitas. LocalOS te pedirá confirmación antes de publicar, enviar o pagar.'],
  fr: ['Confier une tâche à LocalOS', 'Par exemple : prépare des réponses aux avis', 'Envoyer la demande', 'Décrivez ce que vous souhaitez faire. LocalOS vous demandera de confirmer avant de publier, d’envoyer ou de payer.'],
  de: ['LocalOS beauftragen', 'Zum Beispiel: Beantworte die Bewertungen als Entwurf', 'Auftrag senden', 'Beschreiben Sie, was erledigt werden soll. Vor dem Veröffentlichen, Versenden oder Bezahlen bittet LocalOS um Ihre Bestätigung.'],
  el: ['Αναθέστε μια εργασία στο LocalOS', 'Για παράδειγμα: ετοίμασε απαντήσεις στις κριτικές', 'Αποστολή αιτήματος', 'Περιγράψτε τι θέλετε να γίνει. Το LocalOS θα ζητήσει επιβεβαίωση πριν από δημοσίευση, αποστολή ή πληρωμή.'],
  tr: ['LocalOS’a görev verin', 'Örneğin: yorumlara yanıt taslakları hazırla', 'İsteği gönder', 'Ne yapılmasını istediğinizi anlatın. LocalOS yayımlamadan, göndermeden veya ödeme yapmadan önce onayınızı ister.'],
  ar: ['اطلب من LocalOS', 'مثلًا: جهّز مسودات ردود على التقييمات', 'إرسال الطلب', 'صف ما تريد إنجازه. سيطلب LocalOS تأكيدك قبل النشر أو الإرسال أو الدفع.'],
  th: ['มอบหมายงานให้ LocalOS', 'เช่น ช่วยร่างคำตอบสำหรับรีวิว', 'ส่งคำขอ', 'บอกว่าต้องการให้ทำอะไร LocalOS จะขอให้คุณยืนยันก่อนเผยแพร่ ส่ง หรือชำระเงิน'],
  hy: ['Առաջադրանք տվեք LocalOS-ին', 'Օրինակ՝ պատրաստիր կարծիքների պատասխանների սևագրեր', 'Ուղարկել առաջադրանքը', 'Նկարագրեք, թե ինչ է պետք անել։ LocalOS-ը հաստատում կխնդրի հրապարակելուց, ուղարկելուց կամ վճարելուց առաջ։'],
  ha: ['Ba LocalOS aiki', 'Misali: shirya daftarin amsoshin ra’ayoyi', 'Aika buƙata', 'Faɗi abin da kake so a yi. LocalOS zai nemi amincewarka kafin wallafawa, aikawa ko biyan kuɗi.'],
  kk: ['LocalOS-қа тапсырма беру', 'Мысалы: пікірлерге жауап нобайларын дайында', 'Тапсырманы жіберу', 'Не істеу керек екенін жазыңыз. Жариялау, жіберу немесе төлеу алдында LocalOS растауыңызды сұрайды.'],
};

export const todayOpenChatCopy: Record<Language, string> = {
  ru: 'Открыть чат',
  en: 'Open chat',
  es: 'Abrir chat',
  fr: 'Ouvrir le chat',
  de: 'Chat öffnen',
  el: 'Άνοιγμα συνομιλίας',
  tr: 'Sohbeti aç',
  ar: 'فتح المحادثة',
  th: 'เปิดแชท',
  hy: 'Բացել զրույցը',
  ha: 'Buɗe hira',
  kk: 'Чатты ашу',
};
