import type { Language } from './LanguageContext.logic';

export const miniAppAnalyticsCopy: Record<Language, readonly [
  revenue: string, orders: string, pendingComparison: string, comparison: string,
  dailyRevenue: string, period: string, empty: string, setup: string,
]> = {
  ru: ['Выручка', 'Заказы', 'Сравнение появится позже', 'к прошлым 30 дням', 'Выручка по дням', 'Последние 14 дней по записанным заказам', 'Пока нет данных для аналитики', 'Добавьте продажи в разделе «Финансы», чтобы увидеть выручку, заказы и динамику.'],
  en: ['Revenue', 'Orders', 'Comparison pending', 'vs. the previous 30 days', 'Daily revenue', 'Recorded orders from the last 14 days', 'No analytics yet', 'Record sales in Finance to see revenue, orders and trends.'],
  es: ['Ingresos', 'Pedidos', 'Comparación pendiente', 'frente a los 30 días anteriores', 'Ingresos diarios', 'Pedidos registrados de los últimos 14 días', 'Aún no hay datos para el análisis', 'Registra ventas en Finanzas para ver los ingresos, los pedidos y su evolución.'],
  fr: ['Chiffre d’affaires', 'Commandes', 'Comparaison à venir', 'par rapport aux 30 jours précédents', 'Chiffre d’affaires par jour', 'Commandes enregistrées sur les 14 derniers jours', 'Aucune donnée à analyser pour le moment', 'Saisissez vos ventes dans Finances pour suivre le chiffre d’affaires, les commandes et leur évolution.'],
  de: ['Umsatz', 'Aufträge', 'Vergleich folgt', 'gegenüber den vorherigen 30 Tagen', 'Tagesumsatz', 'Erfasste Aufträge der letzten 14 Tage', 'Noch keine Daten zur Auswertung', 'Erfassen Sie Verkäufe unter Finanzen, um Umsatz, Aufträge und deren Entwicklung zu sehen.'],
  el: ['Έσοδα', 'Παραγγελίες', 'Η σύγκριση εκκρεμεί', 'σε σχέση με τις προηγούμενες 30 ημέρες', 'Ημερήσια έσοδα', 'Καταγεγραμμένες παραγγελίες των τελευταίων 14 ημερών', 'Δεν υπάρχουν ακόμη δεδομένα για ανάλυση', 'Καταχωρίστε πωλήσεις στα Οικονομικά για να δείτε τα έσοδα, τις παραγγελίες και την εξέλιξή τους.'],
  tr: ['Ciro', 'Siparişler', 'Karşılaştırma henüz hazır değil', 'önceki 30 güne göre', 'Günlük ciro', 'Son 14 günde kaydedilen siparişler', 'Henüz analiz verisi yok', 'Ciroyu, siparişleri ve değişimi görmek için Finans bölümüne satışları girin.'],
  ar: ['الإيرادات', 'الطلبات', 'المقارنة غير متاحة بعد', 'مقارنةً بالثلاثين يومًا السابقة', 'الإيرادات اليومية', 'الطلبات المسجّلة خلال آخر 14 يومًا', 'لا توجد بيانات للتحليل بعد', 'سجّل المبيعات في قسم المالية لعرض الإيرادات والطلبات وتغيّرها مع الوقت.'],
  th: ['รายได้', 'คำสั่งซื้อ', 'ยังไม่มีข้อมูลเปรียบเทียบ', 'เทียบกับ 30 วันก่อนหน้า', 'รายได้รายวัน', 'คำสั่งซื้อที่บันทึกใน 14 วันที่ผ่านมา', 'ยังไม่มีข้อมูลสำหรับวิเคราะห์', 'บันทึกยอดขายในส่วนการเงินเพื่อดูรายได้ คำสั่งซื้อ และแนวโน้ม'],
  hy: ['Հասույթ', 'Պատվերներ', 'Համեմատությունը դեռ հասանելի չէ', 'նախորդ 30 օրվա համեմատ', 'Օրական հասույթ', 'Վերջին 14 օրվա գրանցված պատվերները', 'Վերլուծության տվյալներ դեռ չկան', 'Գրանցեք վաճառքները «Ֆինանսներ» բաժնում՝ հասույթը, պատվերներն ու դրանց փոփոխությունը տեսնելու համար։'],
  ha: ['Kuɗin shiga', 'Oda', 'Ba a shirya kwatancen ba tukuna', 'idan aka kwatanta da kwanaki 30 da suka gabata', 'Kuɗin shiga na kowace rana', 'Odar da aka rubuta a kwanaki 14 da suka gabata', 'Babu bayanan nazari tukuna', 'Rubuta tallace-tallace a sashen Kuɗi don ganin kuɗin shiga, oda da yadda suke canzawa.'],
  kk: ['Түсім', 'Тапсырыстар', 'Салыстыру деректері әлі жоқ', 'алдыңғы 30 күнмен салыстырғанда', 'Күндік түсім', 'Соңғы 14 күнде тіркелген тапсырыстар', 'Талдауға дерек әлі жоқ', 'Түсімді, тапсырыстарды және олардың өзгерісін көру үшін «Қаржы» бөлімінде сатылымдарды тіркеңіз.'],
};
