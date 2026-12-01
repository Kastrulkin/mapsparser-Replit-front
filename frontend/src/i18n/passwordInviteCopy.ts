import type { Language } from './LanguageContext.logic';

export const passwordInviteCopy: Record<Language, readonly [title: string, recipientLanguage: string, send: string]> = {
  ru: ['Приглашение в LocalOS', 'Язык письма', 'Отправить приглашение'],
  en: ['LocalOS invitation', 'Email language', 'Send invitation'],
  es: ['Invitación a LocalOS', 'Idioma del correo', 'Enviar invitación'],
  fr: ['Invitation à LocalOS', 'Langue de l’e-mail', 'Envoyer l’invitation'],
  de: ['Einladung zu LocalOS', 'Sprache der E-Mail', 'Einladung senden'],
  kk: ['LocalOS-қа шақыру', 'Хат тілі', 'Шақыру жіберу'],
  tr: ['LocalOS daveti', 'E-posta dili', 'Daveti gönder'],
  el: ['Πρόσκληση στο LocalOS', 'Γλώσσα του email', 'Αποστολή πρόσκλησης'],
  ar: ['دعوة إلى LocalOS', 'لغة الرسالة', 'إرسال الدعوة'],
  ha: ['Gayyatar LocalOS', 'Harshen imel', 'Aika gayyata'],
  hy: ['LocalOS-ի հրավեր', 'Նամակի լեզուն', 'Ուղարկել հրավերը'],
  th: ['คำเชิญเข้าใช้ LocalOS', 'ภาษาอีเมล', 'ส่งคำเชิญ'],
};
