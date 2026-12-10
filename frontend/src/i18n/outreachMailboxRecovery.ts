import type { Language } from './LanguageContext.logic';

export const outreachMailboxRecovery: Record<Language, readonly [
  server: string, credentials: string, inbox: string,
]> = {
  ru: ['Проверьте {protocol}-сервер, порт и режим защиты SSL/STARTTLS.', 'Проверьте логин и пароль приложения в настройках почтового сервиса.', 'Проверьте, что IMAP включён и папка INBOX доступна.'],
  en: ['Check the {protocol} server, port, and SSL/STARTTLS setting.', 'Check the username and app password in your mail provider’s settings.', 'Make sure IMAP is enabled and the INBOX folder is available.'],
  es: ['Comprueba el servidor {protocol}, el puerto y la configuración de SSL/STARTTLS.', 'Comprueba el usuario y la contraseña de aplicación en los ajustes de tu proveedor de correo.', 'Comprueba que IMAP esté habilitado y que la carpeta INBOX esté disponible.'],
  fr: ['Vérifiez le serveur {protocol}, le port et le réglage SSL/STARTTLS.', 'Vérifiez l’identifiant et le mot de passe d’application dans les paramètres de votre messagerie.', 'Vérifiez qu’IMAP est activé et que le dossier INBOX est accessible.'],
  de: ['Prüfen Sie den {protocol}-Server, den Port und die SSL/STARTTLS-Einstellung.', 'Prüfen Sie den Benutzernamen und das App-Passwort in den Einstellungen Ihres E-Mail-Anbieters.', 'Prüfen Sie, ob IMAP aktiviert und der Ordner INBOX verfügbar ist.'],
  el: ['Ελέγξτε τον διακομιστή {protocol}, τη θύρα και τη ρύθμιση SSL/STARTTLS.', 'Ελέγξτε το όνομα χρήστη και τον κωδικό εφαρμογής στις ρυθμίσεις του παρόχου email.', 'Βεβαιωθείτε ότι το IMAP είναι ενεργό και ότι ο φάκελος INBOX είναι διαθέσιμος.'],
  tr: ['{protocol} sunucusunu, bağlantı noktasını ve SSL/STARTTLS ayarını kontrol edin.', 'E-posta sağlayıcınızın ayarlarında kullanıcı adını ve uygulama şifresini kontrol edin.', 'IMAP’in etkin ve INBOX klasörünün erişilebilir olduğundan emin olun.'],
  ar: ['تحقق من خادم {protocol} والمنفذ وإعداد SSL/STARTTLS.', 'تحقق من اسم المستخدم وكلمة مرور التطبيق في إعدادات مزوّد البريد.', 'تأكد من تفعيل IMAP وإمكانية الوصول إلى مجلد INBOX.'],
  th: ['ตรวจสอบเซิร์ฟเวอร์ {protocol} พอร์ต และการตั้งค่า SSL/STARTTLS', 'ตรวจสอบชื่อผู้ใช้และรหัสผ่านสำหรับแอปในการตั้งค่าของผู้ให้บริการอีเมล', 'ตรวจสอบว่าเปิดใช้ IMAP แล้วและเข้าถึงโฟลเดอร์ INBOX ได้'],
  hy: ['Ստուգեք {protocol} սերվերը, պորտը և SSL/STARTTLS կարգավորումը։', 'Փոստի ծառայության կարգավորումներում ստուգեք օգտանունը և հավելվածի գաղտնաբառը։', 'Ստուգեք, որ IMAP-ը միացված է, իսկ INBOX պանակը՝ հասանելի։'],
  ha: ['Duba sabar {protocol}, lambar tashar sadarwa da saitin SSL/STARTTLS.', 'Duba sunan mai amfani da kalmar sirrin manhaja a saitunan mai ba da sabis na imel.', 'Tabbatar an kunna IMAP kuma ana iya shiga babban fayil ɗin INBOX.'],
  kk: ['{protocol} серверін, портты және SSL/STARTTLS параметрін тексеріңіз.', 'Пошта қызметінің баптауларынан логин мен қолданба құпиясөзін тексеріңіз.', 'IMAP қосулы екенін және INBOX қалтасы қолжетімді екенін тексеріңіз.'],
};
