import type { Language } from './LanguageContext.logic';

type ApprovalFeedback = readonly [
  approved: string, approvalFailed: string, confirmed: string, confirmationFailed: string,
];

export const influencerApprovalFeedback: Record<Language, ApprovalFeedback> = {
  ru: ['Условия подтверждены. Теперь можно подготовить сообщение автору.', 'Не удалось подтвердить условия кампании.', 'Контакт подтверждён. Сообщение можно проверить перед отправкой.', 'Не удалось подтвердить контакт.'],
  en: ['Terms approved. You can now prepare a message for the creator.', 'Couldn’t approve the campaign terms.', 'Contact verified. You can review the message before sending it.', 'Couldn’t verify the contact.'],
  es: ['Condiciones aprobadas. Ya puedes preparar un mensaje para el creador.', 'No se pudieron aprobar las condiciones de la campaña.', 'Contacto verificado. Puedes revisar el mensaje antes de enviarlo.', 'No se pudo verificar el contacto.'],
  fr: ['Conditions approuvées. Vous pouvez maintenant préparer un message pour le créateur.', 'Impossible d’approuver les conditions de la campagne.', 'Contact vérifié. Vous pouvez relire le message avant de l’envoyer.', 'Impossible de vérifier le contact.'],
  de: ['Konditionen freigegeben. Sie können jetzt eine Nachricht an den Creator vorbereiten.', 'Die Kampagnenkonditionen konnten nicht freigegeben werden.', 'Kontakt bestätigt. Sie können die Nachricht vor dem Versand prüfen.', 'Der Kontakt konnte nicht bestätigt werden.'],
  el: ['Οι όροι εγκρίθηκαν. Μπορείτε τώρα να ετοιμάσετε μήνυμα για τον δημιουργό.', 'Δεν ήταν δυνατή η έγκριση των όρων της καμπάνιας.', 'Η επαφή επαληθεύτηκε. Μπορείτε να ελέγξετε το μήνυμα πριν το στείλετε.', 'Δεν ήταν δυνατή η επαλήθευση της επαφής.'],
  tr: ['Koşullar onaylandı. Artık içerik üreticisine bir mesaj hazırlayabilirsiniz.', 'Kampanya koşulları onaylanamadı.', 'İletişim bilgisi doğrulandı. Mesajı göndermeden önce inceleyebilirsiniz.', 'İletişim bilgisi doğrulanamadı.'],
  ar: ['تمت الموافقة على الشروط. يمكنك الآن إعداد رسالة لصانع المحتوى.', 'تعذّرت الموافقة على شروط الحملة.', 'تم التحقّق من جهة الاتصال. يمكنك مراجعة الرسالة قبل إرسالها.', 'تعذّر التحقّق من جهة الاتصال.'],
  th: ['อนุมัติเงื่อนไขแล้ว ตอนนี้เตรียมข้อความถึงครีเอเตอร์ได้', 'อนุมัติเงื่อนไขแคมเปญไม่สำเร็จ', 'ยืนยันข้อมูลติดต่อแล้ว คุณตรวจทานข้อความก่อนส่งได้', 'ยืนยันข้อมูลติดต่อไม่สำเร็จ'],
  hy: ['Պայմանները հաստատված են։ Այժմ կարող եք հաղորդագրություն պատրաստել հեղինակի համար։', 'Չհաջողվեց հաստատել արշավի պայմանները։', 'Կոնտակտը հաստատված է։ Կարող եք ստուգել հաղորդագրությունը նախքան ուղարկելը։', 'Չհաջողվեց հաստատել կոնտակտը։'],
  ha: ['An amince da sharuɗɗa. Yanzu za ka iya shirya saƙo ga mai ƙirƙira.', 'An kasa amincewa da sharuɗɗan kamfen.', 'An tabbatar da hanyar tuntuɓa. Za ka iya duba saƙon kafin ka aika.', 'An kasa tabbatar da hanyar tuntuɓa.'],
  kk: ['Шарттар расталды. Енді авторға хабарлама дайындай аласыз.', 'Науқан шарттарын растау мүмкін болмады.', 'Байланыс дерегі расталды. Хабарламаны жібермес бұрын тексеріңіз.', 'Байланыс дерегін растау мүмкін болмады.'],
};
