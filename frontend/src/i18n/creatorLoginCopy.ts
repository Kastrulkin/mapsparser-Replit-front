import type { Language } from './LanguageContext.logic';

export const creatorLoginCopy: Record<Language, readonly [title: string, intro: string, invite: string]> = {
  ru: ['Вход для автора', 'Здесь хранятся предложения, условия и переписка с LocalOS.', 'Для первого входа нужно личное приглашение LocalOS.'],
  en: ['Creator sign-in', 'Find your offers, terms, and messages from LocalOS here.', 'You need a personal LocalOS invitation to sign in for the first time.'],
  es: ['Acceso para creadores', 'Consulta aquí tus propuestas, condiciones y mensajes de LocalOS.', 'Para entrar por primera vez necesitas una invitación personal de LocalOS.'],
  fr: ['Connexion créateur', 'Retrouvez ici vos propositions, leurs conditions et vos échanges avec LocalOS.', 'Une invitation personnelle de LocalOS est nécessaire pour votre première connexion.'],
  de: ['Anmeldung für Creator', 'Hier finden Sie Angebote, Konditionen und Nachrichten von LocalOS.', 'Für die erste Anmeldung benötigen Sie eine persönliche Einladung von LocalOS.'],
  el: ['Σύνδεση δημιουργού', 'Εδώ θα βρείτε τις προτάσεις, τους όρους και τα μηνύματα του LocalOS.', 'Για την πρώτη σύνδεση χρειάζεστε προσωπική πρόσκληση από το LocalOS.'],
  tr: ['İçerik üreticisi girişi', 'Tekliflerinizi, koşulları ve LocalOS mesajlarını burada bulabilirsiniz.', 'İlk giriş için LocalOS’tan kişisel bir davet gerekir.'],
  ar: ['دخول صنّاع المحتوى', 'هنا تجد عروضك وشروطها ورسائلك مع LocalOS.', 'تحتاج إلى دعوة شخصية من LocalOS لتسجيل الدخول لأول مرة.'],
  th: ['เข้าสู่ระบบสำหรับครีเอเตอร์', 'ดูข้อเสนอ เงื่อนไข และข้อความจาก LocalOS ได้ที่นี่', 'การเข้าสู่ระบบครั้งแรกต้องใช้คำเชิญส่วนตัวจาก LocalOS'],
  hy: ['Մուտք հեղինակների համար', 'Այստեղ են ձեր առաջարկները, դրանց պայմաններն ու LocalOS-ի հետ նամակագրությունը։', 'Առաջին մուտքի համար անհրաժեշտ է LocalOS-ի անձնական հրավեր։'],
  ha: ['Shiga don masu ƙirƙirar abun ciki', 'A nan za ka ga tayin, sharuɗɗa da saƙonninka da LocalOS.', 'Sai kana da gayyatar kai tsaye daga LocalOS kafin shiga a karon farko.'],
  kk: ['Авторларға арналған кіру', 'Ұсыныстарды, шарттарды және LocalOS-пен хат алмасуды осы жерден көресіз.', 'Алғаш кіру үшін LocalOS-тың жеке шақыруы қажет.'],
};

export const creatorAuthHeaderCopy: Record<Language, readonly [eyebrow: string, opening: string]> = {
  ru: ['Для авторов', 'Открываем кабинет…'],
  en: ['For creators', 'Opening your workspace…'],
  es: ['Para creadores', 'Abriendo tu espacio…'],
  fr: ['Pour les créateurs', 'Ouverture de votre espace…'],
  de: ['Für Creator', 'Ihr Bereich wird geöffnet…'],
  el: ['Για δημιουργούς', 'Ανοίγει ο χώρος εργασίας σας…'],
  tr: ['İçerik üreticileri için', 'Hesabınız açılıyor…'],
  ar: ['لصنّاع المحتوى', 'جارٍ فتح مساحتك…'],
  th: ['สำหรับครีเอเตอร์', 'กำลังเปิดพื้นที่ทำงานของคุณ…'],
  hy: ['Հեղինակների համար', 'Ձեր աշխատատարածքը բացվում է…'],
  ha: ['Don masu ƙirƙirar abun ciki', 'Ana buɗe filin aikinka…'],
  kk: ['Авторларға арналған', 'Кабинетіңіз ашылып жатыр…'],
};

export const creatorJoinCopy: Record<Language, readonly [
  welcome: string, checking: string, intro: string, unavailable: string, failed: string,
]> = {
  ru: ['Добро пожаловать, {name}', 'Проверяем приглашение…', 'Создайте аккаунт по электронной почте. Затем сможете подключить уведомления в Telegram.', 'Приглашение недоступно.', 'Не удалось принять приглашение.'],
  en: ['Welcome, {name}', 'Checking your invitation…', 'Create an account with your email address. You can connect Telegram notifications afterward.', 'This invitation is unavailable.', 'We couldn’t accept the invitation.'],
  es: ['Te damos la bienvenida, {name}', 'Comprobando tu invitación…', 'Crea una cuenta con tu correo. Después podrás activar las notificaciones de Telegram.', 'Esta invitación no está disponible.', 'No se pudo aceptar la invitación.'],
  fr: ['Bienvenue, {name}', 'Vérification de votre invitation…', 'Créez un compte avec votre adresse e-mail. Vous pourrez ensuite activer les notifications Telegram.', 'Cette invitation est indisponible.', 'Impossible d’accepter l’invitation.'],
  de: ['Willkommen, {name}', 'Ihre Einladung wird geprüft…', 'Erstellen Sie ein Konto mit Ihrer E-Mail-Adresse. Danach können Sie Telegram-Benachrichtigungen verbinden.', 'Diese Einladung ist nicht verfügbar.', 'Die Einladung konnte nicht angenommen werden.'],
  el: ['Καλώς ήρθες, {name}', 'Έλεγχος της πρόσκλησης…', 'Δημιουργήστε λογαριασμό με το email σας. Έπειτα μπορείτε να ενεργοποιήσετε ειδοποιήσεις στο Telegram.', 'Η πρόσκληση δεν είναι διαθέσιμη.', 'Δεν ήταν δυνατή η αποδοχή της πρόσκλησης.'],
  tr: ['Hoş geldiniz, {name}', 'Davetiniz kontrol ediliyor…', 'E-posta adresinizle bir hesap oluşturun. Ardından Telegram bildirimlerini bağlayabilirsiniz.', 'Bu davet kullanılamıyor.', 'Davet kabul edilemedi.'],
  ar: ['مرحبًا، {name}', 'جارٍ التحقق من دعوتك…', 'أنشئ حسابًا باستخدام بريدك الإلكتروني. يمكنك تفعيل إشعارات Telegram بعد ذلك.', 'هذه الدعوة غير متاحة.', 'تعذّر قبول الدعوة.'],
  th: ['ยินดีต้อนรับ {name}', 'กำลังตรวจสอบคำเชิญ…', 'สร้างบัญชีด้วยอีเมลของคุณ แล้วเชื่อมต่อการแจ้งเตือนผ่าน Telegram ได้ภายหลัง', 'คำเชิญนี้ใช้ไม่ได้', 'ไม่สามารถรับคำเชิญได้'],
  hy: ['Բարի գալուստ, {name}', 'Ստուգում ենք ձեր հրավերը…', 'Ստեղծեք հաշիվ ձեր էլփոստով։ Այնուհետև կարող եք միացնել Telegram-ի ծանուցումները։', 'Այս հրավերն անհասանելի է։', 'Չհաջողվեց ընդունել հրավերը։'],
  ha: ['Barka da zuwa, {name}', 'Ana duba gayyatarka…', 'Ƙirƙiri asusu da adireshin imel. Bayan haka za ka iya haɗa sanarwar Telegram.', 'Wannan gayyatar ba ta samuwa.', 'An kasa karɓar gayyatar.'],
  kk: ['Қош келдіңіз, {name}', 'Шақыруыңызды тексеріп жатырмыз…', 'Электрондық пошта арқылы аккаунт ашыңыз. Содан кейін Telegram хабарландыруларын қоса аласыз.', 'Бұл шақыру қолжетімсіз.', 'Шақыруды қабылдау мүмкін болмады.'],
};

export const creatorWorkspaceCopy: Record<Language, readonly [
  newOffers: string, active: string, finished: string, profile: string,
  availability: string, signOut: string, workspace: string, reviewNote: string, empty: string,
]> = {
  ru: ['Новые', 'В работе', 'Завершённые', 'Мой профиль', 'Доступность', 'Выйти', 'Кабинет автора', 'Все предложения проходят проверку LocalOS.', 'Здесь пока пусто.'],
  en: ['New', 'In progress', 'Completed', 'My profile', 'Availability', 'Log out', 'Creator workspace', 'LocalOS reviews every offer.', 'No offers here yet.'],
  es: ['Nuevas', 'En curso', 'Finalizadas', 'Mi perfil', 'Disponibilidad', 'Cerrar sesión', 'Panel de creadores', 'LocalOS revisa todas las propuestas.', 'Aún no hay propuestas aquí.'],
  fr: ['Nouvelles', 'En cours', 'Terminées', 'Mon profil', 'Disponibilité', 'Se déconnecter', 'Espace créateur', 'LocalOS vérifie chaque proposition.', 'Aucune proposition pour le moment.'],
  de: ['Neu', 'In Arbeit', 'Abgeschlossen', 'Mein Profil', 'Verfügbarkeit', 'Abmelden', 'Creator-Bereich', 'LocalOS prüft jedes Angebot.', 'Hier gibt es noch keine Angebote.'],
  el: ['Νέες', 'Σε εξέλιξη', 'Ολοκληρωμένες', 'Το προφίλ μου', 'Διαθεσιμότητα', 'Αποσύνδεση', 'Χώρος δημιουργού', 'Το LocalOS ελέγχει κάθε πρόταση.', 'Δεν υπάρχουν ακόμη προτάσεις εδώ.'],
  tr: ['Yeni', 'Devam eden', 'Tamamlanan', 'Profilim', 'Müsaitlik', 'Çıkış yap', 'İçerik üreticisi paneli', 'LocalOS her teklifi inceler.', 'Burada henüz teklif yok.'],
  ar: ['جديدة', 'قيد التنفيذ', 'مكتملة', 'ملفي الشخصي', 'التفرغ', 'تسجيل الخروج', 'مساحة صنّاع المحتوى', 'يراجع LocalOS كل عرض.', 'لا توجد عروض هنا حتى الآن.'],
  th: ['ใหม่', 'กำลังดำเนินการ', 'เสร็จแล้ว', 'โปรไฟล์ของฉัน', 'ความพร้อมรับงาน', 'ออกจากระบบ', 'พื้นที่ทำงานของครีเอเตอร์', 'LocalOS ตรวจสอบข้อเสนอทุกข้อ', 'ยังไม่มีข้อเสนอในส่วนนี้'],
  hy: ['Նոր', 'Ընթացիկ', 'Ավարտված', 'Իմ պրոֆիլը', 'Հասանելիություն', 'Դուրս գալ', 'Հեղինակի աշխատատարածք', 'LocalOS-ը ստուգում է յուրաքանչյուր առաջարկ։', 'Այստեղ դեռ առաջարկներ չկան։'],
  ha: ['Sabbi', 'Ana aiki da su', 'An kammala', 'Bayanan martabata', 'Samuwar lokaci', 'Fita', 'Wurin aikin mai ƙirƙirar abun ciki', 'LocalOS na duba kowace tayin aiki.', 'Babu tayin aiki a nan tukuna.'],
  kk: ['Жаңа', 'Орындалып жатыр', 'Аяқталған', 'Профилім', 'Қолжетімділік', 'Шығу', 'Автор кабинеті', 'LocalOS әр ұсынысты тексереді.', 'Мұнда әзірге ұсыныс жоқ.'],
};

export const creatorWorkspaceErrors: Record<Language, readonly [
  load: string, open: string, respond: string, send: string, retry: string,
]> = {
  ru: ['Не удалось загрузить кабинет.', 'Не удалось открыть предложение.', 'Не удалось сохранить ответ.', 'Не удалось отправить сообщение.', 'Повторить'],
  en: ['Couldn’t load your workspace.', 'Couldn’t open the offer.', 'Couldn’t save your response.', 'Couldn’t send the message.', 'Try again'],
  es: ['No se pudo cargar tu panel.', 'No se pudo abrir la propuesta.', 'No se pudo guardar tu respuesta.', 'No se pudo enviar el mensaje.', 'Volver a intentar'],
  fr: ['Impossible de charger votre espace.', 'Impossible d’ouvrir la proposition.', 'Impossible d’enregistrer votre réponse.', 'Impossible d’envoyer le message.', 'Réessayer'],
  de: ['Ihr Bereich konnte nicht geladen werden.', 'Das Angebot konnte nicht geöffnet werden.', 'Ihre Antwort konnte nicht gespeichert werden.', 'Die Nachricht konnte nicht gesendet werden.', 'Erneut versuchen'],
  el: ['Δεν ήταν δυνατή η φόρτωση του χώρου σας.', 'Δεν ήταν δυνατό το άνοιγμα της πρότασης.', 'Η απάντησή σας δεν αποθηκεύτηκε.', 'Το μήνυμα δεν στάλθηκε.', 'Δοκιμάστε ξανά'],
  tr: ['Paneliniz yüklenemedi.', 'Teklif açılamadı.', 'Yanıtınız kaydedilemedi.', 'Mesaj gönderilemedi.', 'Tekrar dene'],
  ar: ['تعذّر تحميل مساحة عملك.', 'تعذّر فتح العرض.', 'تعذّر حفظ ردّك.', 'تعذّر إرسال الرسالة.', 'حاول مجددًا'],
  th: ['โหลดพื้นที่ทำงานไม่ได้', 'เปิดข้อเสนอไม่ได้', 'บันทึกคำตอบไม่ได้', 'ส่งข้อความไม่ได้', 'ลองอีกครั้ง'],
  hy: ['Չհաջողվեց բեռնել աշխատատարածքը։', 'Չհաջողվեց բացել առաջարկը։', 'Չհաջողվեց պահպանել պատասխանը։', 'Չհաջողվեց ուղարկել հաղորդագրությունը։', 'Կրկին փորձել'],
  ha: ['An kasa buɗe wurin aikinka.', 'An kasa buɗe tayin.', 'An kasa ajiye amsarka.', 'An kasa aika saƙon.', 'Sake gwadawa'],
  kk: ['Кабинетті жүктеу мүмкін болмады.', 'Ұсынысты ашу мүмкін болмады.', 'Жауапты сақтау мүмкін болмады.', 'Хабарды жіберу мүмкін болмады.', 'Қайталап көру'],
};
