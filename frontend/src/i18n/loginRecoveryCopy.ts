import type { Language } from './LanguageContext.logic';

export const loginRecoveryCopy: Record<Language, readonly [unverifiedEmail: string, journeyUnavailable: string]> = {
  ru: ['Подтвердите адрес почты. Откройте письмо со ссылкой или запросите его повторно.', 'Вы вошли в аккаунт, но выбранный раздел пока не открылся. Попробуйте ещё раз.'],
  en: ['Verify your email address. Open the link in your inbox or ask for a new email.', 'You’re signed in, but we couldn’t open the section you selected. Try again.'],
  es: ['Confirma tu correo. Abre el enlace que te enviamos o solicita un nuevo mensaje.', 'Has iniciado sesión, pero no se pudo abrir la sección que elegiste. Inténtalo otra vez.'],
  fr: ['Confirmez votre adresse e-mail. Ouvrez le lien reçu ou demandez un nouvel e-mail.', 'Vous êtes connecté, mais la rubrique choisie n’a pas pu s’ouvrir. Réessayez.'],
  de: ['Bestätigen Sie Ihre E-Mail-Adresse. Öffnen Sie den Link in Ihrem Postfach oder fordern Sie eine neue E-Mail an.', 'Sie sind angemeldet, aber der ausgewählte Bereich konnte nicht geöffnet werden. Versuchen Sie es erneut.'],
  kk: ['Электрондық пошта мекенжайын растаңыз. Хаттағы сілтемені ашыңыз немесе жаңа хат сұраңыз.', 'Аккаунтқа кірдіңіз, бірақ таңдаған бөлім ашылмады. Қайталап көріңіз.'],
  tr: ['E-posta adresinizi doğrulayın. Gelen kutunuzdaki bağlantıyı açın veya yeni bir e-posta isteyin.', 'Giriş yaptınız ancak seçtiğiniz bölüm açılamadı. Tekrar deneyin.'],
  el: ['Επιβεβαιώστε τη διεύθυνση email σας. Ανοίξτε τον σύνδεσμο που λάβατε ή ζητήστε νέο email.', 'Συνδεθήκατε, αλλά η ενότητα που επιλέξατε δεν άνοιξε. Δοκιμάστε ξανά.'],
  ar: ['أكّد عنوان بريدك الإلكتروني. افتح الرابط في الرسالة أو اطلب رسالة جديدة.', 'سجّلت الدخول، لكن تعذّر فتح القسم الذي اخترته. حاول مرة أخرى.'],
  ha: ['Tabbatar da adireshin imel ɗinka. Buɗe mahaɗin da aka aiko maka ko nemi sabon imel.', 'Ka shiga asusunka, amma an kasa buɗe sashen da ka zaɓa. Sake gwadawa.'],
  hy: ['Հաստատեք ձեր էլփոստի հասցեն։ Բացեք ստացված հղումը կամ նոր նամակ խնդրեք։', 'Մուտք եք գործել, բայց ընտրված բաժինը չբացվեց։ Կրկին փորձեք։'],
  th: ['ยืนยันอีเมลของคุณ เปิดลิงก์ในอีเมลที่ได้รับหรือขอให้ส่งอีเมลใหม่', 'เข้าสู่ระบบแล้ว แต่เปิดส่วนที่คุณเลือกไม่ได้ โปรดลองอีกครั้ง'],
};
