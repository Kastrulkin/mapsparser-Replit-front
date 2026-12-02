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
