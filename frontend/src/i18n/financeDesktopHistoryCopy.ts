import type { Language } from './LanguageContext.logic';

export const financeDesktopHistoryCopy: Record<Language, readonly [
  history: string, empty: string, unchanged: string, comparison: string, points: string, show: string, hide: string, noComparison: string,
]> = {
  ru: ['История периодов', 'Добавьте данные за несколько месяцев, чтобы увидеть историю.', 'Без изменений', '{amount} к прошлому периоду', '{amount} п. п.', "Показать изменения", "Скрыть изменения", "Нет данных для сравнения"],
  en: ['Period history', 'Add data for several months to see the history.', 'No change', '{amount} vs. previous period', '{amount} pp', "Show changes", "Hide changes", "No comparison available"],
  es: ['Historial por período', 'Añade datos de varios meses para ver el historial.', 'Sin cambios', '{amount} respecto al período anterior', '{amount} p. p.', "Ver cambios", "Ocultar cambios", "Sin datos para comparar"],
  fr: ['Historique par période', 'Ajoutez des données sur plusieurs mois pour afficher l’historique.', 'Aucun changement', '{amount} par rapport à la période précédente', '{amount} pts', "Afficher les changements", "Masquer les changements", "Pas de données pour comparer"],
  de: ['Zeitraumverlauf', 'Erfassen Sie Daten für mehrere Monate, um den Verlauf zu sehen.', 'Unverändert', '{amount} gegenüber dem Vorzeitraum', '{amount} Pp.', "Änderungen anzeigen", "Änderungen ausblenden", "Keine Vergleichsdaten"],
  el: ['Ιστορικό περιόδων', 'Προσθέστε δεδομένα για αρκετούς μήνες για να δείτε το ιστορικό.', 'Χωρίς αλλαγή', '{amount} σε σχέση με την προηγούμενη περίοδο', '{amount} π.μ.', "Εμφάνιση αλλαγών", "Απόκρυψη αλλαγών", "Δεν υπάρχουν δεδομένα σύγκρισης"],
  tr: ['Dönem geçmişi', 'Geçmişi görmek için birkaç aylık veri ekleyin.', 'Değişiklik yok', 'Önceki döneme göre {amount}', '{amount} yüzde puan', "Değişiklikleri göster", "Değişiklikleri gizle", "Karşılaştırma verisi yok"],
  ar: ['سجل الفترات', 'أضف بيانات لعدة أشهر لعرض السجل.', 'بلا تغيير', '{amount} مقارنةً بالفترة السابقة', '{amount} نقطة مئوية', "عرض التغييرات", "إخفاء التغييرات", "لا توجد بيانات للمقارنة"],
  th: ['ประวัติตามช่วงเวลา', 'เพิ่มข้อมูลหลายเดือนเพื่อดูประวัติ', 'ไม่เปลี่ยนแปลง', '{amount} เทียบกับช่วงก่อนหน้า', '{amount} จุดเปอร์เซ็นต์', "แสดงการเปลี่ยนแปลง", "ซ่อนการเปลี่ยนแปลง", "ไม่มีข้อมูลสำหรับเปรียบเทียบ"],
  hy: ['Ժամանակահատվածների պատմություն', 'Պատմությունը տեսնելու համար ավելացրեք մի քանի ամսվա տվյալներ։', 'Առանց փոփոխության', '{amount} նախորդ ժամանակահատվածի համեմատ', '{amount} տ. կ.', "Ցուցադրել փոփոխությունները", "Թաքցնել փոփոխությունները", "Համեմատության տվյալներ չկան"],
  ha: ['Tarihin lokuta', 'Ƙara bayanan watanni da dama don ganin tarihi.', 'Babu canji', '{amount} idan aka kwatanta da lokacin baya', '{amount} maki na kashi ɗari', "Nuna canje-canje", "Ɓoye canje-canje", "Babu bayanan kwatantawa"],
  kk: ['Кезеңдер тарихы', 'Тарихты көру үшін бірнеше айдың деректерін қосыңыз.', 'Өзгеріс жоқ', 'Өткен кезеңмен салыстырғанда {amount}', '{amount} п. т.', "Өзгерістерді көрсету", "Өзгерістерді жасыру", "Салыстыруға дерек жоқ"],
};
