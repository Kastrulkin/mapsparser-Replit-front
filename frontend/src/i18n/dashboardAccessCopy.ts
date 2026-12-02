import type { Language } from './LanguageContext.logic';

export const dashboardAccessCopy: Record<Language, readonly [title: string, instruction: string, close: string, login: string]> = {
  ru: ['Доступ к LocalOS', 'Чтобы получить доступ, напишите нам на электронную почту.', 'Понятно', 'Вход'],
  en: ['Access to LocalOS', 'Email us to request access.', 'Got it', 'Log in'],
  es: ['Acceso a LocalOS', 'Escríbenos por correo para solicitar acceso.', 'Entendido', 'Iniciar sesión'],
  fr: ['Accès à LocalOS', 'Écrivez-nous par e-mail pour demander un accès.', 'Compris', 'Connexion'],
  de: ['Zugang zu LocalOS', 'Schreiben Sie uns eine E-Mail, um Zugang zu erhalten.', 'Verstanden', 'Anmelden'],
  el: ['Πρόσβαση στο LocalOS', 'Στείλτε μας email για να ζητήσετε πρόσβαση.', 'Εντάξει', 'Σύνδεση'],
  tr: ['LocalOS erişimi', 'Erişim istemek için bize e-posta gönderin.', 'Anladım', 'Giriş'],
  ar: ['الوصول إلى LocalOS', 'راسلنا عبر البريد الإلكتروني لطلب الوصول.', 'حسنًا', 'تسجيل الدخول'],
  th: ['การเข้าถึง LocalOS', 'ส่งอีเมลถึงเราเพื่อขอสิทธิ์เข้าใช้งาน', 'รับทราบ', 'เข้าสู่ระบบ'],
  hy: ['Մուտք դեպի LocalOS', 'Մուտքի թույլտվություն ստանալու համար գրեք մեզ էլեկտրոնային փոստով։', 'Հասկացա', 'Մուտք գործել'],
  ha: ['Izinin shiga LocalOS', 'Aiko mana da imel don neman izinin shiga.', 'Na gane', 'Shiga'],
  kk: ['LocalOS жүйесіне кіру', 'Кіруге рұқсат алу үшін бізге электрондық хат жазыңыз.', 'Түсінікті', 'Жүйеге кіру'],
};
