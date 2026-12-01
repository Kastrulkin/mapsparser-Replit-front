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

type InviteResultCopy = readonly [sent: string, copied: string, copyFailed: string, failed: string];

export const passwordInviteResultCopy: Record<Language, InviteResultCopy> = {
  ru: ['Приглашение отправлено', 'Письмо не отправилось. Ссылка скопирована.', 'Письмо не отправилось. Не удалось скопировать ссылку.', 'Не удалось создать приглашение.'],
  en: ['Invitation sent', 'The email wasn’t sent. The link was copied.', 'The email wasn’t sent and the link couldn’t be copied.', 'Couldn’t create the invitation.'],
  es: ['Invitación enviada', 'No se envió el correo. Se copió el enlace.', 'No se envió el correo ni se pudo copiar el enlace.', 'No se pudo crear la invitación.'],
  fr: ['Invitation envoyée', 'L’e-mail n’a pas été envoyé. Le lien a été copié.', 'L’e-mail n’a pas été envoyé et le lien n’a pas pu être copié.', 'Impossible de créer l’invitation.'],
  de: ['Einladung gesendet', 'Die E-Mail wurde nicht gesendet. Der Link wurde kopiert.', 'Die E-Mail wurde nicht gesendet und der Link konnte nicht kopiert werden.', 'Die Einladung konnte nicht erstellt werden.'],
  kk: ['Шақыру жіберілді', 'Хат жіберілмеді. Сілтеме көшірілді.', 'Хат жіберілмеді, сілтемені де көшіру мүмкін болмады.', 'Шақыру жасау мүмкін болмады.'],
  tr: ['Davet gönderildi', 'E-posta gönderilemedi. Bağlantı kopyalandı.', 'E-posta gönderilemedi ve bağlantı kopyalanamadı.', 'Davet oluşturulamadı.'],
  el: ['Η πρόσκληση στάλθηκε', 'Το email δεν στάλθηκε. Ο σύνδεσμος αντιγράφηκε.', 'Το email δεν στάλθηκε και ο σύνδεσμος δεν μπόρεσε να αντιγραφεί.', 'Δεν ήταν δυνατή η δημιουργία της πρόσκλησης.'],
  ar: ['تم إرسال الدعوة', 'لم تُرسل الرسالة. تم نسخ الرابط.', 'لم تُرسل الرسالة وتعذّر نسخ الرابط.', 'تعذّر إنشاء الدعوة.'],
  ha: ['An aika gayyata', 'Ba a aika imel ba. An kwafi mahaɗin.', 'Ba a aika imel ba kuma an kasa kwafin mahaɗin.', 'An kasa ƙirƙirar gayyata.'],
  hy: ['Հրավերն ուղարկվել է', 'Նամակը չի ուղարկվել։ Հղումը պատճենվել է։', 'Նամակը չի ուղարկվել, և հղումը չի հաջողվել պատճենել։', 'Չհաջողվեց ստեղծել հրավերը։'],
  th: ['ส่งคำเชิญแล้ว', 'ส่งอีเมลไม่ได้ แต่คัดลอกลิงก์แล้ว', 'ส่งอีเมลไม่ได้และคัดลอกลิงก์ไม่สำเร็จ', 'สร้างคำเชิญไม่ได้'],
};

export const passwordInviteAvailabilityCopy: Record<Language, readonly [unknown: string, passwordSet: string, paused: string]> = {
  ru: ['Статус пароля неизвестен', 'Пароль уже установлен', 'Доступ пользователя приостановлен'],
  en: ['Password status is unknown', 'A password is already set', 'User access is paused'],
  es: ['Se desconoce el estado de la contraseña', 'Ya hay una contraseña configurada', 'El acceso del usuario está suspendido'],
  fr: ['Statut du mot de passe inconnu', 'Un mot de passe est déjà défini', 'L’accès de cet utilisateur est suspendu'],
  de: ['Passwortstatus unbekannt', 'Ein Passwort ist bereits eingerichtet', 'Der Benutzerzugang ist vorübergehend gesperrt'],
  kk: ['Құпиясөздің күйі белгісіз', 'Құпиясөз орнатылған', 'Пайдаланушының кіру рұқсаты уақытша тоқтатылған'],
  tr: ['Şifre durumu bilinmiyor', 'Şifre zaten belirlenmiş', 'Kullanıcının erişimi askıya alınmış'],
  el: ['Η κατάσταση του κωδικού είναι άγνωστη', 'Έχει ήδη οριστεί κωδικός πρόσβασης', 'Η πρόσβαση του χρήστη έχει ανασταλεί'],
  ar: ['حالة كلمة المرور غير معروفة', 'تم تعيين كلمة مرور بالفعل', 'تم تعليق وصول المستخدم'],
  ha: ['Ba a san matsayin kalmar sirri ba', 'An riga an saita kalmar sirri', 'An dakatar da izinin mai amfani na ɗan lokaci'],
  hy: ['Գաղտնաբառի կարգավիճակն անհայտ է', 'Գաղտնաբառն արդեն սահմանված է', 'Օգտատիրոջ հասանելիությունը ժամանակավորապես կասեցված է'],
  th: ['ไม่ทราบสถานะรหัสผ่าน', 'ตั้งรหัสผ่านไว้แล้ว', 'ระงับสิทธิ์เข้าถึงของผู้ใช้ชั่วคราว'],
};
