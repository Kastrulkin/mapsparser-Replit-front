import type { Language } from '@/i18n/LanguageContext.logic';

type FinanceCopy = readonly [hint: string, revenue: string, sales: string, ticket: string, explanation: string, entry: string, example: string];

const copy: Record<Language, FinanceCopy> = {
  ru: ['Учебная финансовая сводка. Реальные операции и импорт здесь недоступны.', 'Выручка за учебный день', 'Продаж за учебный день', 'Средний чек', 'Расходы не указаны. Для расчёта прибыли нужны данные о расходах.', 'Как передать данные', 'В своём кабинете отправьте дневную выручку и число продаж через чат или откройте импорт. В демо данные не сохраняются.'],
  en: ['Sample financial summary. Transactions and imports are unavailable in the demo.', 'Sample-day revenue', 'Sample-day sales', 'Average ticket', 'Profit requires expense data. This example includes revenue only.', 'How to enter data', 'In your workspace, share daily revenue and sales in chat or use import. The demo doesn’t save these figures.'],
  es: ['Resumen financiero de ejemplo. La demo no admite operaciones ni importaciones.', 'Ingresos del día de ejemplo', 'Ventas del día de ejemplo', 'Ticket medio', 'Para calcular el beneficio hacen falta los gastos. El ejemplo solo incluye ingresos.', 'Cómo introducir los datos', 'En tu cuenta, envía los ingresos diarios y el número de ventas por el chat o usa la opción de importar. La demo no guarda estos datos.'],
  fr: ['Bilan financier d’exemple. Les opérations et l’import sont indisponibles dans la démo.', 'Chiffre d’affaires de la journée', 'Ventes de la journée', 'Panier moyen', 'Le calcul du bénéfice nécessite les dépenses. Cet exemple présente uniquement le chiffre d’affaires.', 'Comment saisir les données', 'Dans votre espace, envoyez le chiffre d’affaires et le nombre de ventes du jour dans le chat ou utilisez l’import. La démo ne conserve pas ces données.'],
  de: ['Finanzübersicht mit Beispieldaten. Buchungen und Importe sind in der Demo nicht verfügbar.', 'Umsatz am Beispieltag', 'Verkäufe am Beispieltag', 'Durchschnittlicher Bon', 'Für die Gewinnberechnung fehlen die Ausgaben. Das Beispiel zeigt nur den Umsatz.', 'Daten eingeben', 'Melden Sie Tagesumsatz und Anzahl der Verkäufe im Chat Ihres Kontos oder nutzen Sie den Import. Die Demo speichert diese Zahlen nicht.'],
  kk: ['Оқу мысалындағы қаржы есебі. Демода нақты операциялар мен импорт қолжетімсіз.', 'Мысал күніндегі түсім', 'Мысал күніндегі сатылым саны', 'Орташа чек', 'Пайданы есептеу үшін шығын деректері керек. Бұл мысалда тек түсім берілген.', 'Деректерді қалай енгізуге болады', 'Өз кабинетіңізде күндік түсім мен сатылым санын чатқа жазыңыз немесе импортты ашыңыз. Демода бұл деректер сақталмайды.'],
  tr: ['Örnek finans özeti. Demoda işlem veya veri aktarımı yapılamaz.', 'Örnek günün cirosu', 'Örnek günün satış adedi', 'Ortalama fiş tutarı', 'Kârı hesaplamak için gider bilgisi gerekir. Bu örnekte yalnızca ciro var.', 'Verileri nasıl girersin?', 'Kendi hesabında günlük ciroyu ve satış adedini sohbette paylaş veya içe aktarma aracını kullan. Demo bu verileri kaydetmez.'],
  el: ['Οικονομική σύνοψη με ενδεικτικά στοιχεία. Οι συναλλαγές και η εισαγωγή δεδομένων δεν είναι διαθέσιμες στη δοκιμαστική έκδοση.', 'Έσοδα ημέρας', 'Πωλήσεις ημέρας', 'Μέση αξία συναλλαγής', 'Για τον υπολογισμό του κέρδους χρειάζονται τα έξοδα. Το παράδειγμα περιλαμβάνει μόνο έσοδα.', 'Πώς να καταχωρίσετε στοιχεία', 'Στον λογαριασμό σας, στείλτε τα ημερήσια έσοδα και τον αριθμό πωλήσεων στη συνομιλία ή χρησιμοποιήστε την εισαγωγή. Η δοκιμαστική έκδοση δεν αποθηκεύει αυτά τα στοιχεία.'],
  ar: ['ملخص مالي ببيانات توضيحية. المعاملات والاستيراد غير متاحين في النسخة التجريبية.', 'إيرادات اليوم في المثال', 'عدد المبيعات في المثال', 'متوسط قيمة الفاتورة', 'يتطلب حساب الربح بيانات المصروفات. يعرض المثال الإيرادات فقط.', 'كيفية إدخال البيانات', 'في حسابك، أرسل الإيرادات اليومية وعدد المبيعات في المحادثة أو استخدم الاستيراد. لا تحفظ النسخة التجريبية هذه الأرقام.'],
  ha: ['Taƙaitaccen bayanin kuɗi na misali. Ba a iya yin mu’amala ko shigo da bayanai a gwajin.', 'Kuɗin da aka samu a ranar misali', 'Yawan tallace-tallace a ranar misali', 'Matsakaicin kuɗin ciniki', 'Ana buƙatar bayanan kashe kuɗi don lissafin riba. Wannan misalin yana nuna kuɗin shiga kawai.', 'Yadda ake shigar da bayanai', 'A asusunka, rubuta kuɗin shiga na rana da yawan tallace-tallace a hira ko ka yi amfani da shigo da bayanai. Gwajin ba ya adana waɗannan bayanan.'],
  hy: ['Ֆինանսական ամփոփման օրինակ։ Փորձնական տարբերակում գործարքներ գրանցել կամ տվյալներ ներմուծել հնարավոր չէ։', 'Օրինակի օրվա հասույթը', 'Օրինակի օրվա վաճառքների թիվը', 'Միջին կտրոն', 'Շահույթը հաշվարկելու համար անհրաժեշտ են ծախսերի տվյալները։ Այս օրինակում տրված է միայն հասույթը։', 'Ինչպես մուտքագրել տվյալները', 'Ձեր հաշվում օրվա հասույթն ու վաճառքների թիվը գրեք զրույցում կամ օգտվեք ներմուծումից։ Փորձնական տարբերակում այս տվյալները չեն պահպանվում։'],
  th: ['สรุปการเงินจากข้อมูลตัวอย่าง เดโมไม่รองรับการบันทึกรายการจริงหรือการนำเข้าข้อมูล', 'รายได้ในวันตัวอย่าง', 'จำนวนการขายในวันตัวอย่าง', 'ยอดเฉลี่ยต่อบิล', 'การคำนวณกำไรต้องใช้ข้อมูลค่าใช้จ่าย ตัวอย่างนี้มีเฉพาะรายได้', 'วิธีป้อนข้อมูล', 'ในบัญชีของคุณ ให้ส่งรายได้รายวันและจำนวนการขายผ่านแชตหรือใช้เมนูนำเข้า เดโมจะไม่บันทึกข้อมูลเหล่านี้'],
};

export function demoFinanceCopy(language: Language) {
  const [financeHint, revenue, sales, ticket, explanation, financeEntry, financeExample] = copy[language];
  const formatMoney = new Intl.NumberFormat(language, {
    style: 'currency', currency: 'RUB', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0,
  });
  const demoRevenue = formatMoney.format(18000);
  const demoTicket = formatMoney.format(1800);
  const demoSales = (10).toLocaleString(language);
  return {
    financeHint, revenue, sales, ticket, financeEntry, financeExample, demoRevenue, demoTicket, demoSales,
    financeWhy: `${demoSales} × ${demoTicket} = ${demoRevenue}. ${explanation}`,
  };
}
