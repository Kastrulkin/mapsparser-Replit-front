import type { Language } from './LanguageContext.logic';

export const financeMetricKeys = ['revenue', 'refunds', 'net_revenue', 'checks', 'upsell_checks', 'average_check', 'upsell_share', 'expenses'];

export const financeDailyMetricsCopy: Record<Language, readonly [
  revenue: string, refunds: string, netRevenue: string, receipts: string,
  upsells: string, averageReceipt: string, upsellShare: string, expenses: string,
  daily: string, unknownCurrency: string, missing: string, noDailyData: string,
]> = {
  ru: ['Выручка до возвратов', 'Возвраты', 'Выручка после возвратов', 'Всего чеков', 'Чеки с допродажей', 'Средний чек', 'Доля чеков с допродажей, %', 'Расходы', 'По дневным данным', 'Валюта записей не указана', 'Не указано', 'Дневных данных пока нет.'],
  en: ['Revenue before refunds', 'Refunds', 'Revenue after refunds', 'Total receipts', 'Receipts with an upsell', 'Average ticket', 'Receipts with an upsell, %', 'Expenses', 'Based on daily records', 'Currency not specified', 'Not recorded', 'No daily records yet.'],
  es: ['Ingresos antes de devoluciones', 'Devoluciones', 'Ingresos tras devoluciones', 'Total de tickets', 'Tickets con venta adicional', 'Ticket medio', 'Tickets con venta adicional, %', 'Gastos', 'Según los registros diarios', 'Moneda sin indicar', 'Sin datos', 'Aún no hay registros diarios.'],
  fr: ['Chiffre d’affaires avant remboursements', 'Remboursements', 'Chiffre d’affaires après remboursements', 'Nombre de tickets', 'Tickets avec vente additionnelle', 'Panier moyen', 'Tickets avec vente additionnelle, %', 'Dépenses', 'D’après les données journalières', 'Devise non précisée', 'Non renseigné', 'Aucune donnée journalière pour le moment.'],
  de: ['Umsatz vor Erstattungen', 'Erstattungen', 'Umsatz nach Erstattungen', 'Belege insgesamt', 'Belege mit Zusatzverkauf', 'Durchschnittlicher Bon', 'Anteil der Belege mit Zusatzverkauf, %', 'Ausgaben', 'Laut Tagesdaten', 'Währung nicht angegeben', 'Nicht erfasst', 'Noch keine Tagesdaten vorhanden.'],
  el: ['Έσοδα πριν από επιστροφές', 'Επιστροφές χρημάτων', 'Έσοδα μετά τις επιστροφές', 'Σύνολο αποδείξεων', 'Αποδείξεις με πρόσθετη πώληση', 'Μέση αξία απόδειξης', 'Αποδείξεις με πρόσθετη πώληση, %', 'Έξοδα', 'Με βάση τα ημερήσια στοιχεία', 'Το νόμισμα δεν έχει οριστεί', 'Δεν καταγράφηκε', 'Δεν υπάρχουν ακόμη ημερήσια στοιχεία.'],
  tr: ['İade öncesi gelir', 'İadeler', 'İade sonrası gelir', 'Toplam fiş', 'Ek satış içeren fişler', 'Ortalama fiş tutarı', 'Ek satış içeren fişlerin oranı, %', 'Giderler', 'Günlük kayıtlara göre', 'Para birimi belirtilmedi', 'Kaydedilmedi', 'Henüz günlük kayıt yok.'],
  ar: ['الإيرادات قبل المبالغ المستردّة', 'المبالغ المستردّة', 'الإيرادات بعد المبالغ المستردّة', 'إجمالي الإيصالات', 'إيصالات تتضمن مبيعات إضافية', 'متوسط قيمة الإيصال', 'نسبة الإيصالات التي تتضمن مبيعات إضافية، ٪', 'المصروفات', 'حسب السجلات اليومية', 'العملة غير محدّدة', 'غير مسجّل', 'لا توجد سجلات يومية حتى الآن.'],
  th: ['รายได้ก่อนหักเงินคืน', 'เงินคืน', 'รายได้หลังหักเงินคืน', 'จำนวนใบเสร็จทั้งหมด', 'ใบเสร็จที่มีการขายเพิ่ม', 'ยอดเฉลี่ยต่อใบเสร็จ', 'สัดส่วนใบเสร็จที่มีการขายเพิ่ม (%)', 'ค่าใช้จ่าย', 'ตามข้อมูลรายวัน', 'ไม่ระบุสกุลเงิน', 'ไม่ได้บันทึก', 'ยังไม่มีข้อมูลรายวัน'],
  hy: ['Հասույթը մինչև վերադարձները', 'Վերադարձված գումարներ', 'Հասույթը վերադարձներից հետո', 'Կտրոնների ընդհանուր քանակը', 'Հավելյալ վաճառքով կտրոններ', 'Միջին կտրոն', 'Հավելյալ վաճառքով կտրոնների բաժինը, %', 'Ծախսեր', 'Ըստ օրական տվյալների', 'Արժույթը նշված չէ', 'Գրանցված չէ', 'Օրական տվյալներ դեռ չկան։'],
  ha: ['Kuɗin shiga kafin mayar da kuɗi', 'Kuɗin da aka mayar', 'Kuɗin shiga bayan mayar da kuɗi', 'Jimillar rasit', 'Rasit masu ƙarin sayarwa', 'Matsakaicin kuɗin rasit', 'Kason rasit masu ƙarin sayarwa, %', 'Kuɗaɗen kashewa', 'Bisa bayanan yau da kullum', 'Ba a bayyana nau’in kuɗi ba', 'Ba a rubuta ba', 'Babu bayanan yau da kullum tukuna.'],
  kk: ['Қайтарымға дейінгі түсім', 'Қайтарымдар', 'Қайтарымнан кейінгі түсім', 'Чектердің жалпы саны', 'Қосымша сатылымы бар чектер', 'Орташа чек', 'Қосымша сатылымы бар чектердің үлесі, %', 'Шығындар', 'Күндік деректер бойынша', 'Жазбалардың валютасы көрсетілмеген', 'Көрсетілмеген', 'Күндік деректер әзірге жоқ.'],
};
