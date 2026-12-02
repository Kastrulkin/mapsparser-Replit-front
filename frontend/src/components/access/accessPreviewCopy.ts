import type { Language } from '@/i18n/LanguageContext.logic';
import type { AccessState } from './AccessBoundary';

type AccessMessage = readonly [reason: string, action: string];
type AccessMessages = readonly [
  registration: AccessMessage, payment: AccessMessage, setup: AccessMessage,
  approval: AccessMessage, unavailable: AccessMessage,
];

const messages: Record<Exclude<Language, 'ru'>, AccessMessages> = {
  en: [["Sign in to use this feature.", "Sign in"], ["This feature is included in another plan.", "View plans"], ["Finish setup to use this feature.", "Open settings"], ["Approve this action before continuing.", "Review action"], ["This feature is currently unavailable.", "View details"]],
  es: [["Inicia sesión para usar esta función.", "Iniciar sesión"], ["Esta función está incluida en otro plan.", "Ver planes"], ["Completa la configuración para usar esta función.", "Abrir ajustes"], ["Aprueba esta acción antes de continuar.", "Revisar acción"], ["Esta función no está disponible por ahora.", "Ver detalles"]],
  fr: [["Connectez-vous pour utiliser cette fonctionnalité.", "Se connecter"], ["Cette fonctionnalité est incluse dans une autre offre.", "Voir les offres"], ["Terminez la configuration pour utiliser cette fonctionnalité.", "Ouvrir les paramètres"], ["Validez cette action avant de continuer.", "Vérifier l’action"], ["Cette fonctionnalité est actuellement indisponible.", "Voir les détails"]],
  de: [["Melden Sie sich an, um diese Funktion zu nutzen.", "Anmelden"], ["Diese Funktion ist in einem anderen Tarif enthalten.", "Tarife ansehen"], ["Schließen Sie die Einrichtung ab, um diese Funktion zu nutzen.", "Einstellungen öffnen"], ["Geben Sie die Aktion frei, bevor Sie fortfahren.", "Aktion prüfen"], ["Diese Funktion ist derzeit nicht verfügbar.", "Details ansehen"]],
  el: [["Συνδεθείτε για να χρησιμοποιήσετε αυτή τη λειτουργία.", "Σύνδεση"], ["Αυτή η λειτουργία περιλαμβάνεται σε άλλο πρόγραμμα.", "Δείτε τα προγράμματα"], ["Ολοκληρώστε τη ρύθμιση για να χρησιμοποιήσετε τη λειτουργία.", "Άνοιγμα ρυθμίσεων"], ["Εγκρίνετε την ενέργεια για να συνεχίσετε.", "Έλεγχος ενέργειας"], ["Η λειτουργία δεν είναι διαθέσιμη αυτή τη στιγμή.", "Δείτε λεπτομέρειες"]],
  tr: [["Bu özelliği kullanmak için giriş yapın.", "Giriş yap"], ["Bu özellik başka bir pakete dahildir.", "Paketleri görüntüle"], ["Bu özelliği kullanmak için kurulumu tamamlayın.", "Ayarları aç"], ["Devam etmeden önce işlemi onaylayın.", "İşlemi incele"], ["Bu özellik şu anda kullanılamıyor.", "Ayrıntıları gör"]],
  ar: [["سجّل الدخول لاستخدام هذه الميزة.", "تسجيل الدخول"], ["هذه الميزة متاحة ضمن باقة أخرى.", "عرض الباقات"], ["أكمل الإعداد لاستخدام هذه الميزة.", "فتح الإعدادات"], ["وافق على هذا الإجراء قبل المتابعة.", "مراجعة الإجراء"], ["هذه الميزة غير متاحة حاليًا.", "عرض التفاصيل"]],
  th: [["เข้าสู่ระบบเพื่อใช้ฟีเจอร์นี้", "เข้าสู่ระบบ"], ["ฟีเจอร์นี้อยู่ในแพ็กเกจอื่น", "ดูแพ็กเกจ"], ["ตั้งค่าให้เสร็จเพื่อใช้ฟีเจอร์นี้", "เปิดการตั้งค่า"], ["อนุมัติการดำเนินการนี้ก่อนทำต่อ", "ตรวจสอบการดำเนินการ"], ["ยังใช้ฟีเจอร์นี้ไม่ได้ในขณะนี้", "ดูรายละเอียด"]],
  hy: [["Մուտք գործեք՝ այս գործառույթն օգտագործելու համար։", "Մուտք գործել"], ["Այս գործառույթը ներառված է մեկ այլ փաթեթում։", "Դիտել փաթեթները"], ["Ավարտեք կարգավորումը՝ այս գործառույթն օգտագործելու համար։", "Բացել կարգավորումները"], ["Շարունակելուց առաջ հաստատեք այս գործողությունը։", "Դիտարկել գործողությունը"], ["Այս գործառույթն այս պահին հասանելի չէ։", "Դիտել մանրամասները"]],
  ha: [["Shiga asusunka don amfani da wannan fasalin.", "Shiga"], ["Wannan fasali yana cikin wani tsarin biyan kuɗi.", "Duba tsare-tsare"], ["Kammala saitin don amfani da wannan fasalin.", "Buɗe saituna"], ["Amince da aikin kafin ka ci gaba.", "Duba aikin"], ["Ba a samun wannan fasalin a yanzu.", "Duba cikakkun bayanai"]],
  kk: [["Бұл мүмкіндікті пайдалану үшін жүйеге кіріңіз.", "Жүйеге кіру"], ["Бұл мүмкіндік басқа тарифке кіреді.", "Тарифтерді көру"], ["Бұл мүмкіндікті пайдалану үшін баптауды аяқтаңыз.", "Баптауларды ашу"], ["Жалғастыру үшін әрекетті мақұлдаңыз.", "Әрекетті қарау"], ["Бұл мүмкіндік әзірге қолжетімсіз.", "Толығырақ көру"]],
};

const messageIndex: Record<Exclude<AccessState, 'available'>, 0 | 1 | 2 | 3 | 4> = {
  registration_required: 0,
  payment_required: 1,
  setup_required: 2,
  approval_required: 3,
  unavailable: 4,
};

export function accessPreviewCopy(language: Language, state: Exclude<AccessState, 'available'>) {
  return language === 'ru' ? undefined : messages[language][messageIndex[state]];
}
