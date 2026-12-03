import type { Language } from './LanguageContext.logic';

export const financeDesktopHistoryCopy: Record<Language, readonly [
  history: string, empty: string, unchanged: string, comparison: string, points: string, show: string, hide: string, noComparison: string, loadFailed: string,
]> = {
  ru: ['История периодов', 'Добавьте данные за несколько месяцев, чтобы увидеть историю.', 'Без изменений', '{amount} к прошлому периоду', '{amount} п. п.', "Показать изменения", "Скрыть изменения", "Нет данных для сравнения", 'Не удалось загрузить историю. Повторите попытку.'],
  en: ['Period history', 'Add data for several months to see the history.', 'No change', '{amount} vs. previous period', '{amount} pp', "Show changes", "Hide changes", "No comparison available", 'Couldn’t load the history. Please try again.'],
  es: ['Historial por período', 'Añade datos de varios meses para ver el historial.', 'Sin cambios', '{amount} respecto al período anterior', '{amount} p. p.', "Ver cambios", "Ocultar cambios", "Sin datos para comparar", 'No se pudo cargar el historial. Inténtalo de nuevo.'],
  fr: ['Historique par période', 'Ajoutez des données sur plusieurs mois pour afficher l’historique.', 'Aucun changement', '{amount} par rapport à la période précédente', '{amount} pts', "Afficher les changements", "Masquer les changements", "Pas de données pour comparer", 'Impossible de charger l’historique. Réessayez.'],
  de: ['Zeitraumverlauf', 'Erfassen Sie Daten für mehrere Monate, um den Verlauf zu sehen.', 'Unverändert', '{amount} gegenüber dem Vorzeitraum', '{amount} Pp.', "Änderungen anzeigen", "Änderungen ausblenden", "Keine Vergleichsdaten", 'Der Verlauf konnte nicht geladen werden. Versuchen Sie es erneut.'],
  el: ['Ιστορικό περιόδων', 'Προσθέστε δεδομένα για αρκετούς μήνες για να δείτε το ιστορικό.', 'Χωρίς αλλαγή', '{amount} σε σχέση με την προηγούμενη περίοδο', '{amount} π.μ.', "Εμφάνιση αλλαγών", "Απόκρυψη αλλαγών", "Δεν υπάρχουν δεδομένα σύγκρισης", 'Δεν ήταν δυνατή η φόρτωση του ιστορικού. Δοκιμάστε ξανά.'],
  tr: ['Dönem geçmişi', 'Geçmişi görmek için birkaç aylık veri ekleyin.', 'Değişiklik yok', 'Önceki döneme göre {amount}', '{amount} yüzde puan', "Değişiklikleri göster", "Değişiklikleri gizle", "Karşılaştırma verisi yok", 'Geçmiş yüklenemedi. Tekrar deneyin.'],
  ar: ['سجل الفترات', 'أضف بيانات لعدة أشهر لعرض السجل.', 'بلا تغيير', '{amount} مقارنةً بالفترة السابقة', '{amount} نقطة مئوية', "عرض التغييرات", "إخفاء التغييرات", "لا توجد بيانات للمقارنة", 'تعذّر تحميل السجل. حاول مرة أخرى.'],
  th: ['ประวัติตามช่วงเวลา', 'เพิ่มข้อมูลหลายเดือนเพื่อดูประวัติ', 'ไม่เปลี่ยนแปลง', '{amount} เทียบกับช่วงก่อนหน้า', '{amount} จุดเปอร์เซ็นต์', "แสดงการเปลี่ยนแปลง", "ซ่อนการเปลี่ยนแปลง", "ไม่มีข้อมูลสำหรับเปรียบเทียบ", 'โหลดประวัติไม่สำเร็จ โปรดลองอีกครั้ง'],
  hy: ['Ժամանակահատվածների պատմություն', 'Պատմությունը տեսնելու համար ավելացրեք մի քանի ամսվա տվյալներ։', 'Առանց փոփոխության', '{amount} նախորդ ժամանակահատվածի համեմատ', '{amount} տ. կ.', "Ցուցադրել փոփոխությունները", "Թաքցնել փոփոխությունները", "Համեմատության տվյալներ չկան", 'Չհաջողվեց բեռնել պատմությունը։ Կրկին փորձեք։'],
  ha: ['Tarihin lokuta', 'Ƙara bayanan watanni da dama don ganin tarihi.', 'Babu canji', '{amount} idan aka kwatanta da lokacin baya', '{amount} maki na kashi ɗari', "Nuna canje-canje", "Ɓoye canje-canje", "Babu bayanan kwatantawa", 'Ba a iya loda tarihin ba. Sake gwadawa.'],
  kk: ['Кезеңдер тарихы', 'Тарихты көру үшін бірнеше айдың деректерін қосыңыз.', 'Өзгеріс жоқ', 'Өткен кезеңмен салыстырғанда {amount}', '{amount} п. т.', "Өзгерістерді көрсету", "Өзгерістерді жасыру", "Салыстыруға дерек жоқ", 'Тарихты жүктеу мүмкін болмады. Қайталап көріңіз.'],
};

export const financeHistoryPeriods: Record<Language, readonly [three: string, six: string, twelve: string]> = {
  ru: ['3 мес.', '6 мес.', '12 мес.'],
  en: ['3 months', '6 months', '12 months'],
  es: ['3 meses', '6 meses', '12 meses'],
  fr: ['3 mois', '6 mois', '12 mois'],
  de: ['3 Monate', '6 Monate', '12 Monate'],
  el: ['3 μήνες', '6 μήνες', '12 μήνες'],
  tr: ['3 ay', '6 ay', '12 ay'],
  ar: ['٣ أشهر', '٦ أشهر', '١٢ شهرًا'],
  th: ['3 เดือน', '6 เดือน', '12 เดือน'],
  hy: ['3 ամիս', '6 ամիս', '12 ամիս'],
  ha: ['Watanni 3', 'Watanni 6', 'Watanni 12'],
  kk: ['3 ай', '6 ай', '12 ай'],
};
