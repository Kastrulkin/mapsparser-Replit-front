import type { Language } from './LanguageContext.logic';

export const dashboardAccessCopy: Record<Language, readonly [title: string, instruction: string, close: string]> = {
  ru: ['Доступ к LocalOS', 'Чтобы получить доступ, напишите нам на электронную почту.', 'Понятно'],
  en: ['Access to LocalOS', 'Email us to request access.', 'Got it'],
  es: ['Acceso a LocalOS', 'Escríbenos por correo para solicitar acceso.', 'Entendido'],
  fr: ['Accès à LocalOS', 'Écrivez-nous par e-mail pour demander un accès.', 'Compris'],
  de: ['Zugang zu LocalOS', 'Schreiben Sie uns eine E-Mail, um Zugang zu erhalten.', 'Verstanden'],
  el: ['Πρόσβαση στο LocalOS', 'Στείλτε μας email για να ζητήσετε πρόσβαση.', 'Εντάξει'],
  tr: ['LocalOS erişimi', 'Erişim istemek için bize e-posta gönderin.', 'Anladım'],
  ar: ['الوصول إلى LocalOS', 'راسلنا عبر البريد الإلكتروني لطلب الوصول.', 'حسنًا'],
  th: ['การเข้าถึง LocalOS', 'ส่งอีเมลถึงเราเพื่อขอสิทธิ์เข้าใช้งาน', 'รับทราบ'],
  hy: ['Մուտք դեպի LocalOS', 'Մուտքի թույլտվություն ստանալու համար գրեք մեզ էլեկտրոնային փոստով։', 'Հասկացա'],
  ha: ['Izinin shiga LocalOS', 'Aiko mana da imel don neman izinin shiga.', 'Na gane'],
  kk: ['LocalOS жүйесіне кіру', 'Кіруге рұқсат алу үшін бізге электрондық хат жазыңыз.', 'Түсінікті'],
};
