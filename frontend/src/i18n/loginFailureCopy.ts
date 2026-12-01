import type { Language } from './LanguageContext.logic';

export const loginFailureCopy: Record<Language, readonly [credentials: string, signIn: string, accountExists: string]> = {
  ru: ['Проверьте адрес почты и пароль.', 'Не удалось войти. Попробуйте ещё раз.', 'Аккаунт с таким адресом уже есть. Войдите или восстановите пароль.'],
  en: ['Check your email address and password.', 'We couldn’t sign you in. Try again.', 'An account already uses this email. Sign in or reset your password.'],
  es: ['Comprueba tu correo y contraseña.', 'No se pudo iniciar sesión. Inténtalo otra vez.', 'Ya existe una cuenta con ese correo. Inicia sesión o restablece tu contraseña.'],
  fr: ['Vérifiez votre adresse e-mail et votre mot de passe.', 'Impossible de vous connecter. Réessayez.', 'Un compte utilise déjà cette adresse. Connectez-vous ou réinitialisez votre mot de passe.'],
  de: ['Prüfen Sie Ihre E-Mail-Adresse und Ihr Passwort.', 'Die Anmeldung ist fehlgeschlagen. Versuchen Sie es erneut.', 'Für diese E-Mail-Adresse gibt es bereits ein Konto. Melden Sie sich an oder setzen Sie Ihr Passwort zurück.'],
  kk: ['Электрондық пошта мекенжайы мен құпиясөзді тексеріңіз.', 'Аккаунтқа кіру мүмкін болмады. Қайталап көріңіз.', 'Бұл мекенжайға аккаунт тіркелген. Аккаунтқа кіріңіз немесе құпиясөзді қалпына келтіріңіз.'],
  tr: ['E-posta adresini ve şifreni kontrol et.', 'Giriş yapılamadı. Tekrar dene.', 'Bu e-posta adresiyle açılmış bir hesap var. Giriş yap veya şifreni sıfırla.'],
  el: ['Ελέγξτε τη διεύθυνση email και τον κωδικό πρόσβασής σας.', 'Η σύνδεση απέτυχε. Δοκιμάστε ξανά.', 'Υπάρχει ήδη λογαριασμός με αυτό το email. Συνδεθείτε ή επαναφέρετε τον κωδικό σας.'],
  ar: ['تحقّق من عنوان بريدك الإلكتروني وكلمة المرور.', 'تعذّر تسجيل الدخول. حاول مرة أخرى.', 'يوجد حساب بهذا البريد الإلكتروني. سجّل الدخول أو أعد تعيين كلمة المرور.'],
  ha: ['Duba adireshin imel da kalmar sirrinka.', 'An kasa shiga asusu. Sake gwadawa.', 'An riga an buɗe asusu da wannan imel. Shiga ko saita sabuwar kalmar sirri.'],
  hy: ['Ստուգեք էլփոստի հասցեն և գաղտնաբառը։', 'Չհաջողվեց մուտք գործել։ Կրկին փորձեք։', 'Այս էլփոստով արդեն հաշիվ կա։ Մուտք գործեք կամ վերակայեք գաղտնաբառը։'],
  th: ['ตรวจสอบอีเมลและรหัสผ่านของคุณ', 'เข้าสู่ระบบไม่ได้ โปรดลองอีกครั้ง', 'อีเมลนี้มีบัญชีอยู่แล้ว เข้าสู่ระบบหรือตั้งรหัสผ่านใหม่'],
};
