import type { Language } from "./LanguageContext.logic";

type PricingPageCopy = readonly [
  heading: string, description: string, help: string, selected: string, discuss: string,
];

export const pricingPageCopy: Record<Language, PricingPageCopy> = {
  ru: ["Тарифы LocalOS", "Тарифы LocalOS: Карты — 1 200 ₽, Привлечение — 5 000 ₽, Управление — 25 000 ₽ в месяц. Публикации и отправки выполняются после подтверждения.", "Не знаете, какой тариф выбрать? Обсудим вашу задачу.", "Выбранное направление сохранится в заявке.", "Обсудить направление"],
  en: ["LocalOS pricing", "Compare LocalOS plans for maps, customer acquisition and business management. We publish content and send messages after your approval.", "Not sure which plan to choose? Tell us what you need.", "We’ll include the selected service in your request.", "Discuss this service"],
  es: ["Precios de LocalOS", "Compara los planes de LocalOS para mapas, captación y gestión. Publicamos y enviamos mensajes con tu aprobación.", "¿No sabes qué plan elegir? Cuéntanos qué necesitas.", "Incluiremos el servicio elegido en tu solicitud.", "Hablar de este servicio"],
  fr: ["Tarifs de LocalOS", "Comparez les offres LocalOS pour les cartes, l’acquisition et la gestion. Les publications et les envois se font après votre accord.", "Vous hésitez entre plusieurs offres ? Parlons de vos besoins.", "Le service choisi figurera dans votre demande.", "Parler de ce service"],
  de: ["LocalOS-Tarife", "Vergleichen Sie die LocalOS-Tarife für Karteneinträge, Kundengewinnung und Betriebsführung. Beiträge und Nachrichten gehen erst nach Ihrer Freigabe raus.", "Unsicher, welcher Tarif passt? Erzählen Sie uns, was Sie brauchen.", "Die gewählte Leistung übernehmen wir in Ihre Anfrage.", "Leistung besprechen"],
  kk: ["LocalOS тарифтері", "LocalOS тарифтері: Карталар, Клиент тарту және Басқару. Жарияланымдар мен хабарламалар тек сіз растағаннан кейін жіберіледі.", "Қай тарифті таңдауды білмейсіз бе? Не қажет екенін бірге талқылайық.", "Таңдалған қызмет өтінімде көрсетіледі.", "Қызметті талқылау"],
  tr: ["LocalOS fiyatları", "LocalOS fiyatları: Haritalar, Müşteri Kazanımı ve Yönetim planları. Paylaşımlar ve mesajlar yalnızca onayınızdan sonra gönderilir.", "Hangi paketi seçeceğinizden emin değil misiniz? İhtiyacınızı konuşalım.", "Seçtiğiniz hizmeti talebinize ekleyeceğiz.", "Bu hizmeti konuşalım"],
  el: ["Τιμές LocalOS", "Συγκρίνετε τα πακέτα LocalOS για χάρτες, προσέλκυση πελατών και διαχείριση. Οι δημοσιεύσεις και τα μηνύματα χρειάζονται την έγκρισή σας.", "Δεν ξέρετε ποιο πακέτο να επιλέξετε; Πείτε μας τι χρειάζεστε.", "Η υπηρεσία που επιλέξατε θα συμπεριληφθεί στο αίτημά σας.", "Συζητήστε για την υπηρεσία"],
  ar: ["أسعار LocalOS", "قارن خطط LocalOS للظهور على الخرائط وجذب العملاء وإدارة النشاط. ننشر المحتوى ونرسل الرسائل بعد موافقتك.", "لست متأكدًا من الخطة المناسبة؟ أخبرنا بما تحتاج إليه.", "سنضيف الخدمة التي اخترتها إلى طلبك.", "ناقش هذه الخدمة معنا"],
  ha: ["Farashin LocalOS", "Kwatanta tsare-tsaren LocalOS na taswira, jawo kwastomomi da gudanar da kasuwanci. Sai ka amince kafin mu wallafa ko mu aika saƙonni.", "Ba ka san tsarin da ya dace ba? Faɗa mana abin da kake buƙata.", "Za mu haɗa hidimar da ka zaɓa a cikin buƙatarka.", "Mu tattauna hidimar"],
  hy: ["LocalOS-ի սակագները", "LocalOS-ի սակագներ՝ Քարտեզներ, Ներգրավում և Կառավարում։ Հրապարակումներն ու հաղորդագրություններն ուղարկվում են ձեր հաստատումից հետո։", "Չգիտե՞ք՝ որ փաթեթն ընտրել։ Քննարկենք՝ ինչ է ձեզ պետք։", "Ընտրված ծառայությունը կներառվի ձեր հայտում։", "Քննարկել ծառայությունը"],
  th: ["ราคา LocalOS", "เปรียบเทียบแพ็กเกจ LocalOS สำหรับแผนที่ การหาลูกค้า และการจัดการธุรกิจ เราจะโพสต์หรือส่งข้อความหลังคุณอนุมัติ", "ยังไม่แน่ใจว่าจะเลือกแพ็กเกจไหนไหม? มาคุยกันว่าคุณต้องการอะไร", "เราจะระบุบริการที่คุณเลือกไว้ในคำขอ", "คุยเรื่องบริการนี้"],
};
