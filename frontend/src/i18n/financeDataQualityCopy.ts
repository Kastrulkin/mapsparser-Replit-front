import type { Language } from './LanguageContext.logic';
import { financeThresholdMetricLabel } from './financeThresholdCopy';
import { getFinanceWorkspaceCopy } from './financeWorkspaceCopy';
import { financeManualFieldLabels } from './miniAppFinanceManualCopy';
import { miniAppFinanceNavigationCopy } from './miniAppFinanceNavigationCopy';

export const financeDataQualityCopy: Record<Language, readonly [
  missing: string, complete: string, analyzable: string, notEnough: string, approximate: string,
  noAssumptions: string, expenses: string, duration: string, materialCost: string, staffPayouts: string,
  availableHours: string, bookedHours: string, serviceSales: string, visitsAndBookings: string,
  missedAndRepeat: string, marginAndHourly: string, serviceMargin: string, serviceProfitability: string,
  hourlyRevenue: string, idleWorkstations: string, other: string,
]> = {
  ru: ['Не хватает', 'Основные данные заполнены', 'Можно анализировать', 'Пока недостаточно данных', 'Приблизительные оценки', 'Существенных допущений нет', 'расходы', 'длительность услуг', 'себестоимость материалов', 'выплаты мастерам', 'доступные часы рабочих мест', 'занятые часы рабочих мест', 'продажи услуг', 'визиты и записи', 'неявки и повторные записи', 'маржа и выручка услуг за час', 'валовая маржа услуг', 'прибыльность услуг', 'выручка за час работы кресла', 'простой рабочих мест', 'другие показатели'],
  en: ['Missing data', 'Essential data is complete', 'Ready to analyze', 'Not enough data yet', 'Estimates', 'No significant assumptions', 'expenses', 'service duration', 'material costs', 'staff payouts', 'available workstation hours', 'booked workstation hours', 'service sales', 'visits and bookings', 'no-shows and rebookings', 'service margin and hourly revenue', 'gross service margin', 'service profitability', 'revenue per chair hour', 'workstation idle time', 'other metrics'],
  es: ['Datos que faltan', 'Los datos básicos están completos', 'Listo para analizar', 'Aún no hay suficientes datos', 'Estimaciones', 'Sin supuestos importantes', 'gastos', 'duración de los servicios', 'coste de los materiales', 'pagos a profesionales', 'horas disponibles de los puestos', 'horas reservadas de los puestos', 'ventas de servicios', 'visitas y reservas', 'ausencias y nuevas reservas', 'margen e ingresos por hora de los servicios', 'margen bruto de los servicios', 'rentabilidad de los servicios', 'ingresos por hora de sillón', 'tiempo sin actividad de los puestos', 'otros indicadores'],
  fr: ['Données manquantes', 'Les données essentielles sont complètes', 'Prêt pour l’analyse', 'Pas encore assez de données', 'Estimations', 'Aucune hypothèse importante', 'dépenses', 'durée des prestations', 'coût des fournitures', 'rémunération des prestataires', 'heures disponibles des postes', 'heures réservées des postes', 'ventes de prestations', 'visites et rendez-vous', 'rendez-vous manqués et reprises de rendez-vous', 'marge et chiffre d’affaires horaire des prestations', 'marge brute des prestations', 'rentabilité des prestations', 'chiffre d’affaires par heure de fauteuil', 'temps inoccupé des postes', 'autres indicateurs'],
  de: ['Fehlende Daten', 'Die wichtigsten Daten sind vollständig', 'Bereit zur Analyse', 'Noch nicht genügend Daten', 'Schätzwerte', 'Keine wesentlichen Annahmen', 'Ausgaben', 'Leistungsdauer', 'Materialkosten', 'Vergütung der Mitarbeitenden', 'verfügbare Arbeitsplatzstunden', 'gebuchte Arbeitsplatzstunden', 'Leistungsverkäufe', 'Besuche und Buchungen', 'versäumte Termine und Folgetermine', 'Marge und Stundenumsatz der Leistungen', 'Bruttomarge der Leistungen', 'Rentabilität der Leistungen', 'Umsatz pro Stuhlstunde', 'Leerlauf an Arbeitsplätzen', 'weitere Kennzahlen'],
  el: ['Δεδομένα που λείπουν', 'Τα βασικά δεδομένα είναι πλήρη', 'Έτοιμα για ανάλυση', 'Δεν υπάρχουν ακόμη αρκετά δεδομένα', 'Εκτιμήσεις', 'Χωρίς σημαντικές παραδοχές', 'έξοδα', 'διάρκεια υπηρεσιών', 'κόστος υλικών', 'αμοιβές επαγγελματιών', 'διαθέσιμες ώρες θέσεων εργασίας', 'κρατημένες ώρες θέσεων εργασίας', 'πωλήσεις υπηρεσιών', 'επισκέψεις και κρατήσεις', 'χαμένα και νέα ραντεβού', 'περιθώριο και ωριαία έσοδα υπηρεσιών', 'μικτό περιθώριο υπηρεσιών', 'κερδοφορία υπηρεσιών', 'έσοδα ανά ώρα καρέκλας', 'κενές ώρες θέσεων εργασίας', 'άλλοι δείκτες'],
  tr: ['Eksik veriler', 'Temel veriler tamamlandı', 'Analize hazır', 'Henüz yeterli veri yok', 'Tahminler', 'Önemli bir varsayım yok', 'giderler', 'hizmet süresi', 'malzeme maliyeti', 'çalışan ödemeleri', 'çalışma alanlarının uygun saatleri', 'çalışma alanlarının dolu saatleri', 'hizmet satışları', 'ziyaretler ve randevular', 'kaçırılan ve yeniden alınan randevular', 'hizmet marjı ve saatlik gelir', 'hizmetlerin brüt marjı', 'hizmetlerin kârlılığı', 'koltuk başına saatlik gelir', 'çalışma alanlarının boş saatleri', 'diğer göstergeler'],
  ar: ['البيانات الناقصة', 'البيانات الأساسية مكتملة', 'جاهز للتحليل', 'البيانات غير كافية بعد', 'التقديرات', 'لا توجد افتراضات مؤثرة', 'المصروفات', 'مدة الخدمات', 'تكلفة المواد', 'أجور مقدمي الخدمات', 'الساعات المتاحة لأماكن العمل', 'الساعات المحجوزة لأماكن العمل', 'مبيعات الخدمات', 'الزيارات والحجوزات', 'المواعيد الفائتة وإعادة الحجز', 'هامش الخدمات والإيرادات لكل ساعة', 'الهامش الإجمالي للخدمات', 'ربحية الخدمات', 'الإيرادات لكل ساعة من استخدام الكرسي', 'وقت خمول أماكن العمل', 'مؤشرات أخرى'],
  th: ['ข้อมูลที่ขาด', 'ข้อมูลพื้นฐานครบแล้ว', 'พร้อมวิเคราะห์', 'ข้อมูลยังไม่เพียงพอ', 'ค่าประมาณ', 'ไม่มีข้อสมมติที่ส่งผลสำคัญ', 'ค่าใช้จ่าย', 'ระยะเวลาให้บริการ', 'ต้นทุนวัสดุ', 'ค่าตอบแทนผู้ให้บริการ', 'ชั่วโมงที่เปิดให้จองของจุดให้บริการ', 'ชั่วโมงที่จองแล้วของจุดให้บริการ', 'ยอดขายบริการ', 'การเข้ารับบริการและการจอง', 'การไม่มาตามนัดและการนัดครั้งถัดไป', 'อัตรากำไรและรายได้ต่อชั่วโมงของบริการ', 'อัตรากำไรขั้นต้นของบริการ', 'ความสามารถในการทำกำไรของบริการ', 'รายได้ต่อชั่วโมงของเก้าอี้', 'เวลาว่างของจุดให้บริการ', 'ตัวชี้วัดอื่น ๆ'],
  hy: ['Բացակայող տվյալներ', 'Հիմնական տվյալները լրացված են', 'Պատրաստ է վերլուծության', 'Տվյալները դեռ բավարար չեն', 'Մոտավոր գնահատականներ', 'Էական ենթադրություններ չկան', 'ծախսեր', 'ծառայությունների տևողություն', 'նյութերի ինքնարժեք', 'մասնագետների վճարներ', 'աշխատատեղերի հասանելի ժամեր', 'աշխատատեղերի ամրագրված ժամեր', 'ծառայությունների վաճառքներ', 'այցեր և ամրագրումներ', 'բաց թողնված այցեր և նոր ամրագրումներ', 'ծառայությունների մարժա և ժամային հասույթ', 'ծառայությունների համախառն մարժա', 'ծառայությունների շահութաբերություն', 'հասույթ մեկ աթոռի ժամում', 'աշխատատեղերի պարապուրդ', 'այլ ցուցանիշներ'],
  ha: ['Bayanan da suka ɓace', 'An cika muhimman bayanai', 'A shirye don nazari', 'Bayanai ba su isa ba tukuna', 'Ƙididdigar kusanci', 'Babu wani muhimmin zato', 'kuɗin kashewa', 'tsawon hidimomi', 'kuɗin kayan aiki', 'ladan masu yin hidima', 'awannin da wuraren aiki suke a buɗe', 'awannin da aka yi wa ajiyar wuri', 'cinikin hidimomi', 'ziyara da alƙawura', 'rashin zuwa alƙawari da sake yin alƙawari', 'kason riba da kuɗin shiga a awa ɗaya na hidimomi', 'kason babbar ribar hidimomi', 'ribar hidimomi', 'kuɗin shiga a awa ɗaya ta kujera', 'lokacin da wuraren aiki ba su da aiki', 'sauran ma’aunai'],
  kk: ['Жетіспейтін деректер', 'Негізгі деректер толтырылған', 'Талдауға дайын', 'Деректер әзірге жеткіліксіз', 'Шамамен бағаланған', 'Маңызды болжамдар жоқ', 'шығындар', 'қызмет ұзақтығы', 'материалдардың өзіндік құны', 'мамандарға төлем', 'жұмыс орындарының қолжетімді сағаттары', 'жұмыс орындарының жазылған сағаттары', 'қызмет сатылымдары', 'қабылдаулар және жазылулар', 'келмей қалу және қайта жазылу', 'қызмет маржасы және сағаттық түсім', 'қызметтердің жалпы маржасы', 'қызметтердің табыстылығы', 'креслоның бір сағаттық түсімі', 'жұмыс орындарының бос уақыты', 'басқа көрсеткіштер'],
};

export function financeQualityLabels(language: Language) {
  const [, , , , , , expenses, duration, materialCost, staffPayouts, availableHours,
    bookedHours, serviceSales, visitsAndBookings, missedAndRepeat, marginAndHourly,
    serviceMargin, serviceProfitability, hourlyRevenue, idleWorkstations, other] = financeDataQualityCopy[language];
  const workspace = getFinanceWorkspaceCopy(language);
  const [, , , services, team, workplaces] = miniAppFinanceNavigationCopy[language];
  const labels = new Map([
    ['выручка', workspace.revenue], ['средний чек', workspace.averageTicket], ['продажи услуг', serviceSales],
    ['визиты и записи', visitsAndBookings], ['no-show и повторные записи', missedAndRepeat],
    ['загрузка рабочих мест', financeThresholdMetricLabel(language, 'workplace_occupancy')],
    ['расходы', expenses], ['услуги', services], ['длительность услуг', duration],
    ['себестоимость материалов', materialCost], ['выплаты мастерам', staffPayouts], ['мастера', team],
    ['no-show', financeManualFieldLabels[language][16]], ['повторная запись', workspace.rebooking],
    ['кресла, кабинеты или рабочие места', workplaces], ['доступные часы рабочих мест', availableHours],
    ['занятые часы рабочих мест', bookedHours], ['маржа и выручка на час по услугам', marginAndHourly],
    ['валовая маржа услуг', serviceMargin], ['прибыльность услуг', serviceProfitability],
    ['выручка на кресло-час', hourlyRevenue], ['простой рабочих мест', idleWorkstations],
  ]);
  return (key: string) => labels.get(key) ?? (language === 'ru' ? key : other);
}
