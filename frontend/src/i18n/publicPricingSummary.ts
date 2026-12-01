import { publicSubscriptionPrices, subscriptionPlanCopy } from "@/content/subscriptionPlanCopy";
import type { Language } from "./LanguageContext.logic";
import { publicMenuCopy } from "./publicMenuCopy";

type Plan = readonly [name: string, lead: string];
type Summary = readonly [note: string, link: string, period: string, plans?: readonly [Plan, Plan, Plan]];
const summaries: Record<Exclude<Language, "ru" | "en">, Summary> = {
  es: ["Estos son los precios de suscripción a LocalOS. Acordamos el coste del acompañamiento y de las publicaciones antes de empezar.", "Todos los planes y condiciones", "al mes", [
    ["Mapas", "Ayuda a tus clientes a encontrarte y elegirte en los mapas."], ["Captación", "Atrae clientes a través de creadores y socios locales."], ["Gestión", "Delega tareas recurrentes a la IA y supervisa el resultado."],
  ]],
  fr: ["Il s’agit des prix de l’abonnement LocalOS. Les frais d’accompagnement et de diffusion sont convenus avant le début des travaux.", "Tous les forfaits et conditions", "par mois", [
    ["Cartes", "Aidez vos clients à vous trouver et à vous choisir sur les cartes."], ["Acquisition", "Attirez des clients grâce à des créateurs et partenaires locaux."], ["Gestion", "Confiez les tâches récurrentes à l’IA et suivez le résultat."],
  ]],
  de: ["Das sind die Preise für das LocalOS-Abonnement. Die Kosten für Betreuung und Platzierungen werden vor Arbeitsbeginn vereinbart.", "Alle Tarife und Bedingungen", "pro Monat", [
    ["Karten", "Helfen Sie Kunden, Sie auf Karten zu finden und sich für Sie zu entscheiden."], ["Kundengewinnung", "Gewinnen Sie Kunden über lokale Creator und Partner."], ["Verwaltung", "Übergeben Sie wiederkehrende Aufgaben an KI und prüfen Sie die Ergebnisse."],
  ]],
  el: ["Αυτές είναι οι τιμές συνδρομής του LocalOS. Το κόστος υποστήριξης και προβολής συμφωνείται πριν ξεκινήσει η εργασία.", "Όλα τα προγράμματα και οι όροι", "τον μήνα", [
    ["Χάρτες", "Βοηθήστε τους πελάτες να σας βρουν και να σας επιλέξουν στους χάρτες."], ["Προσέλκυση", "Προσελκύστε πελάτες μέσω τοπικών δημιουργών και συνεργατών."], ["Διαχείριση", "Αναθέστε επαναλαμβανόμενες εργασίες στην ΤΝ και ελέγξτε τα αποτελέσματα."],
  ]],
  th: ["นี่คือราคาสมัครสมาชิก LocalOS เราจะตกลงค่าดูแลและค่าเผยแพร่ก่อนเริ่มงาน", "ดูแพ็กเกจและเงื่อนไขทั้งหมด", "ต่อเดือน", [
    ["แผนที่", "ช่วยให้ลูกค้าค้นหาและเลือกธุรกิจของคุณบนแผนที่"], ["หาลูกค้า", "ดึงดูดลูกค้าผ่านครีเอเตอร์และพาร์ตเนอร์ในพื้นที่"], ["จัดการ", "มอบหมายงานประจำให้ AI และตรวจสอบผลลัพธ์"],
  ]],
  ar: ["هذه أسعار الاشتراك في LocalOS. نتفق على تكلفة الدعم والنشر قبل بدء العمل.", "جميع الخطط والشروط", "شهريًا", [
    ["الخرائط", "ساعد العملاء على العثور عليك واختيارك على الخرائط."], ["جذب العملاء", "اجذب العملاء من خلال صنّاع المحتوى والشركاء المحليين."], ["الإدارة", "فوّض المهام المتكررة إلى الذكاء الاصطناعي وتابع النتائج."],
  ]],
  ha: ["Waɗannan su ne farashin biyan kuɗin LocalOS. Za mu amince da kuɗin tallafi da wallafawa kafin fara aiki.", "Duk tsare-tsare da sharuɗɗa", "a wata", [
    ["Taswirori", "Taimaka wa abokan ciniki su same ka kuma su zaɓe ka a taswirori."], ["Jawo abokan ciniki", "Jawo abokan ciniki ta hanyar masu ƙirƙira da abokan hulɗa na gida."], ["Gudanarwa", "Ba wa AI ayyukan yau da kullum kuma ka duba sakamakon."],
  ]],
  tr: ["Bunlar LocalOS abonelik fiyatlarıdır. Ekip desteği ve yayın giderlerini işe başlamadan önce kararlaştırırız.", "Tüm planlar ve koşullar", "aylık"],
  hy: ["Սրանք LocalOS-ի բաժանորդագրության գներն են։ Աջակցության և հրապարակումների ծախսերը համաձայնեցնում ենք մինչև աշխատանքը սկսելը։", "Բոլոր սակագներն ու պայմանները", "ամսական"],
  kk: ["Бұл LocalOS жазылымының бағалары. Сүйемелдеу мен жариялау шығындарын жұмыс басталғанға дейін келісеміз.", "Барлық тарифтер мен шарттар", "айына"],
};

export function localizedPricingSummary(language: Exclude<Language, "ru" | "en">) {
  const [note, link, period, plans] = summaries[language];
  const shared = subscriptionPlanCopy(language);
  const ids = ["starter", "professional", "concierge"] satisfies Array<keyof typeof publicSubscriptionPrices>;

  return {
    title: publicMenuCopy[language][3],
    note,
    link,
    plans: ids.map((id, index) => ({
      id,
      name: plans?.[index]?.[0] ?? shared[id].name,
      lead: plans?.[index]?.[1] ?? shared[id].lead,
      price: `$${publicSubscriptionPrices[id].usd} ${period}`,
    })),
  };
}
