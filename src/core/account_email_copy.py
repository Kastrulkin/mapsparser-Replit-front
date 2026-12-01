"""Plain-text subjects and instructions for account emails."""

VERIFICATION_COPY = {
    "ru": ("Подтвердите почту в LocalOS", "Откройте ссылку, чтобы подтвердить адрес почты и завершить регистрацию.", "Если вы не регистрировались в LocalOS, проигнорируйте это письмо."),
    "en": ("Verify your email for LocalOS", "Open the link to verify your email address and finish signing up.", "If you didn’t sign up for LocalOS, you can ignore this email."),
    "es": ("Confirma tu correo para LocalOS", "Abre el enlace para confirmar tu correo y terminar el registro.", "Si no te registraste en LocalOS, puedes ignorar este correo."),
    "fr": ("Confirmez votre adresse e-mail pour LocalOS", "Ouvrez le lien pour confirmer votre adresse et terminer votre inscription.", "Si vous ne vous êtes pas inscrit à LocalOS, vous pouvez ignorer ce message."),
    "de": ("Bestätigen Sie Ihre E-Mail-Adresse für LocalOS", "Öffnen Sie den Link, um Ihre E-Mail-Adresse zu bestätigen und die Registrierung abzuschließen.", "Wenn Sie sich nicht bei LocalOS registriert haben, können Sie diese E-Mail ignorieren."),
    "kk": ("LocalOS-та пошта мекенжайыңызды растаңыз", "Пошта мекенжайыңызды растау және тіркеуді аяқтау үшін сілтемені ашыңыз.", "Егер LocalOS-та тіркелмеген болсаңыз, бұл хатты елемей-ақ қойыңыз."),
    "tr": ("LocalOS için e-posta adresini doğrula", "E-posta adresini doğrulamak ve kaydı tamamlamak için bağlantıyı aç.", "LocalOS’a kaydolmadıysan bu e-postayı yok sayabilirsin."),
    "el": ("Επιβεβαιώστε το email σας για το LocalOS", "Ανοίξτε τον σύνδεσμο για να επιβεβαιώσετε το email σας και να ολοκληρώσετε την εγγραφή.", "Αν δεν κάνατε εγγραφή στο LocalOS, μπορείτε να αγνοήσετε αυτό το μήνυμα."),
    "ar": ("أكّد بريدك الإلكتروني في LocalOS", "افتح الرابط لتأكيد عنوان بريدك الإلكتروني وإكمال التسجيل.", "إذا لم تسجّل في LocalOS، يمكنك تجاهل هذه الرسالة."),
    "ha": ("Tabbatar da adireshin imel ɗinka a LocalOS", "Buɗe mahaɗin don tabbatar da adireshin imel ɗinka da kammala rajista.", "Idan ba ka yi rajista a LocalOS ba, ka yi watsi da wannan imel."),
    "hy": ("Հաստատեք ձեր էլփոստի հասցեն LocalOS-ում", "Բացեք հղումը՝ էլփոստի հասցեն հաստատելու և գրանցումն ավարտելու համար։", "Եթե չեք գրանցվել LocalOS-ում, կարող եք անտեսել այս նամակը։"),
    "th": ("ยืนยันอีเมลของคุณใน LocalOS", "เปิดลิงก์เพื่อยืนยันอีเมลและสมัครให้เสร็จ", "หากคุณไม่ได้สมัคร LocalOS ให้ข้ามอีเมลฉบับนี้ได้เลย"),
}

RESET_COPY = {
    "ru": ("Восстановление пароля LocalOS", "Откройте ссылку, чтобы задать новый пароль. Она действует один час.", "Если вы не запрашивали новый пароль, проигнорируйте это письмо."),
    "en": ("Reset your LocalOS password", "Open the link to set a new password. It’s valid for one hour.", "If you didn’t request a new password, you can ignore this email."),
    "es": ("Restablece tu contraseña de LocalOS", "Abre el enlace para crear una contraseña nueva. Es válido durante una hora.", "Si no pediste una contraseña nueva, puedes ignorar este correo."),
    "fr": ("Réinitialisez votre mot de passe LocalOS", "Ouvrez le lien pour définir un nouveau mot de passe. Il est valable une heure.", "Si vous n’avez pas demandé de nouveau mot de passe, vous pouvez ignorer ce message."),
    "de": ("Setzen Sie Ihr LocalOS-Passwort zurück", "Öffnen Sie den Link, um ein neues Passwort festzulegen. Der Link ist eine Stunde gültig.", "Wenn Sie kein neues Passwort angefordert haben, können Sie diese E-Mail ignorieren."),
    "kk": ("LocalOS құпиясөзін қалпына келтіру", "Жаңа құпиясөз орнату үшін сілтемені ашыңыз. Сілтеме бір сағат жарамды.", "Егер жаңа құпиясөз сұрамаған болсаңыз, бұл хатты елемей-ақ қойыңыз."),
    "tr": ("LocalOS şifreni sıfırla", "Yeni bir şifre belirlemek için bağlantıyı aç. Bağlantı bir saat geçerli.", "Yeni şifre istemediysen bu e-postayı yok sayabilirsin."),
    "el": ("Επαναφορά κωδικού πρόσβασης στο LocalOS", "Ανοίξτε τον σύνδεσμο για να ορίσετε νέο κωδικό πρόσβασης. Ισχύει για μία ώρα.", "Αν δεν ζητήσατε νέο κωδικό, μπορείτε να αγνοήσετε αυτό το μήνυμα."),
    "ar": ("إعادة تعيين كلمة مرور LocalOS", "افتح الرابط لتعيين كلمة مرور جديدة. الرابط صالح لمدة ساعة واحدة.", "إذا لم تطلب كلمة مرور جديدة، يمكنك تجاهل هذه الرسالة."),
    "ha": ("Saita sabuwar kalmar sirri ta LocalOS", "Buɗe mahaɗin don saita sabuwar kalmar sirri. Mahaɗin yana aiki na awa ɗaya.", "Idan ba ka nemi sabon kalmar sirri ba, ka yi watsi da wannan imel."),
    "hy": ("Վերակայեք ձեր LocalOS-ի գաղտնաբառը", "Բացեք հղումը՝ նոր գաղտնաբառ սահմանելու համար։ Հղումը վավեր է մեկ ժամ։", "Եթե նոր գաղտնաբառ չեք խնդրել, կարող եք անտեսել այս նամակը։"),
    "th": ("ตั้งรหัสผ่าน LocalOS ใหม่", "เปิดลิงก์เพื่อตั้งรหัสผ่านใหม่ ลิงก์ใช้ได้หนึ่งชั่วโมง", "หากคุณไม่ได้ขอตั้งรหัสผ่านใหม่ ให้ข้ามอีเมลฉบับนี้ได้เลย"),
}
