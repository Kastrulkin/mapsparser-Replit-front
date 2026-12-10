import type { Language } from '@/i18n/LanguageContext.logic';

type TimelineCopy = readonly [
  business: string, monitoring: string, summary: string, period: string,
  all: string, month: string, quarter: string, custom: string, pick: string,
  previousMonth: string, nextMonth: string,
];

export const timelineCopy: Record<Language, TimelineCopy> = {
  ru: ['Обзор бизнеса', 'Мониторинг показателей', 'Как менялись средний рейтинг и число отзывов за выбранный период.', 'Период', 'За всё время', 'За месяц', 'За квартал', 'Произвольный период', 'Выберите даты', 'Предыдущий месяц', 'Следующий месяц'],
  en: ['Business overview', 'Track your business metrics', 'See how the average rating and review count changed over the selected period.', 'Period', 'All time', 'Last month', 'Last quarter', 'Custom period', 'Choose dates', 'Previous month', 'Next month'],
  es: ['Resumen del negocio', 'Consulta los indicadores de tu negocio', 'Consulta cómo cambiaron la valoración media y el número de reseñas en el periodo elegido.', 'Periodo', 'Todo el historial', 'Último mes', 'Último trimestre', 'Periodo personalizado', 'Elegir fechas', 'Mes anterior', 'Mes siguiente'],
  fr: ['Vue d’ensemble de l’établissement', 'Suivez les indicateurs de votre établissement', 'Suivez l’évolution de la note moyenne et du nombre d’avis sur la période choisie.', 'Période', 'Tout l’historique', 'Dernier mois', 'Dernier trimestre', 'Période personnalisée', 'Choisir les dates', 'Mois précédent', 'Mois suivant'],
  de: ['Unternehmensübersicht', 'Kennzahlen Ihres Unternehmens im Blick', 'So haben sich die Durchschnittsbewertung und die Zahl der Rezensionen im gewählten Zeitraum entwickelt.', 'Zeitraum', 'Gesamter Zeitraum', 'Letzter Monat', 'Letztes Quartal', 'Eigener Zeitraum', 'Daten auswählen', 'Vorheriger Monat', 'Nächster Monat'],
  el: ['Επισκόπηση επιχείρησης', 'Παρακολουθήστε τους δείκτες σας', 'Δείτε πώς άλλαξαν η μέση βαθμολογία και ο αριθμός κριτικών στην επιλεγμένη περίοδο.', 'Περίοδος', 'Όλο το ιστορικό', 'Τελευταίος μήνας', 'Τελευταίο τρίμηνο', 'Προσαρμοσμένη περίοδος', 'Επιλέξτε ημερομηνίες', 'Προηγούμενος μήνας', 'Επόμενος μήνας'],
  tr: ['İşletmeye genel bakış', 'İşletme göstergelerinizi takip edin', 'Seçilen dönemde ortalama puanın ve yorum sayısının nasıl değiştiğini görün.', 'Dönem', 'Tüm zamanlar', 'Son ay', 'Son çeyrek', 'Özel tarih aralığı', 'Tarihleri seçin', 'Önceki ay', 'Sonraki ay'],
  ar: ['نظرة عامة على النشاط', 'تابع مؤشرات نشاطك', 'تابع تغيّر متوسط التقييم وعدد المراجعات خلال الفترة المحددة.', 'الفترة', 'كل الفترات', 'الشهر الأخير', 'الربع الأخير', 'فترة مخصصة', 'اختر التواريخ', 'الشهر السابق', 'الشهر التالي'],
  th: ['ภาพรวมธุรกิจ', 'ติดตามตัวชี้วัดของธุรกิจ', 'ดูการเปลี่ยนแปลงของคะแนนเฉลี่ยและจำนวนรีวิวในช่วงที่เลือก', 'ช่วงเวลา', 'ทุกช่วงเวลา', 'เดือนที่ผ่านมา', 'ไตรมาสที่ผ่านมา', 'กำหนดช่วงเวลาเอง', 'เลือกวันที่', 'เดือนก่อนหน้า', 'เดือนถัดไป'],
  hy: ['Բիզնեսի ընդհանուր պատկերը', 'Հետևեք բիզնեսի ցուցանիշներին', 'Տեսեք, թե ինչպես են փոխվել միջին գնահատականը և կարծիքների թիվը ընտրված ժամանակահատվածում։', 'Ժամանակահատված', 'Ամբողջ պատմությունը', 'Վերջին ամիսը', 'Վերջին եռամսյակը', 'Ընտրովի ժամանակահատված', 'Ընտրեք ամսաթվերը', 'Նախորդ ամիս', 'Հաջորդ ամիս'],
  ha: ['Bayanin kasuwanci a taƙaice', 'Duba alkaluman kasuwancinka', 'Duba yadda matsakaicin ƙima da yawan sharhi suka canza a lokacin da ka zaɓa.', 'Lokaci', 'Duk lokacin', 'Watan da ya gabata', 'Watanni uku da suka gabata', 'Zaɓi zangon lokaci', 'Zaɓi ranaku', 'Watan baya', 'Wata na gaba'],
  kk: ['Бизнеске шолу', 'Бизнес көрсеткіштерін бақылаңыз', 'Таңдалған кезеңде орташа рейтинг пен пікір саны қалай өзгергенін қараңыз.', 'Кезең', 'Барлық уақыт', 'Соңғы ай', 'Соңғы тоқсан', 'Кезеңді таңдау', 'Күндерді таңдаңыз', 'Алдыңғы ай', 'Келесі ай'],
};
