import type { Language } from './LanguageContext.logic';

type SignalCopy = readonly [
  request: string, problem: string, advice: string, competitor: string, keyword: string, other: string,
  score: string, searchWords: string, matchingPhrases: string, updateError: string, unknownStatus: string,
];

export const telegramRadarSignalCopy: Record<Language, SignalCopy> = {
  ru: ['Запрос от клиента', 'Проблема владельца', 'Запрос совета', 'Сигнал о конкуренте', 'Совпадение по словам', 'Другой сигнал', 'Оценка', 'Слова поиска', 'Совпавшие фразы', 'Не удалось изменить статус сообщения.', 'Статус неизвестен'],
  en: ['Customer request', 'Business owner concern', 'Request for advice', 'Competitor mention', 'Keyword match', 'Other signal', 'Score', 'Search terms', 'Matching phrases', 'Could not update the message status.', 'Unknown status'],
  es: ['Solicitud de un cliente', 'Problema de un negocio', 'Petición de consejo', 'Mención de un competidor', 'Coincidencia de palabras clave', 'Otra señal', 'Puntuación', 'Términos de búsqueda', 'Frases coincidentes', 'No se pudo cambiar el estado del mensaje.', 'Estado desconocido'],
  fr: ['Demande d’un client', 'Difficulté d’un professionnel', 'Demande de conseil', 'Mention d’un concurrent', 'Mot-clé repéré', 'Autre signal', 'Score', 'Termes recherchés', 'Expressions repérées', 'Impossible de modifier le statut du message.', 'Statut inconnu'],
  de: ['Kundenanfrage', 'Anliegen eines Betriebs', 'Frage nach Rat', 'Erwähnung eines Mitbewerbers', 'Passendes Stichwort', 'Anderer Hinweis', 'Bewertung', 'Suchbegriffe', 'Passende Ausdrücke', 'Der Nachrichtenstatus konnte nicht geändert werden.', 'Unbekannter Status'],
  el: ['Αίτημα πελάτη', 'Πρόβλημα επιχείρησης', 'Αίτημα για συμβουλή', 'Αναφορά σε ανταγωνιστή', 'Αντιστοίχιση λέξεων-κλειδιών', 'Άλλο εύρημα', 'Βαθμολογία', 'Όροι αναζήτησης', 'Φράσεις που εντοπίστηκαν', 'Δεν ήταν δυνατή η αλλαγή κατάστασης του μηνύματος.', 'Άγνωστη κατάσταση'],
  tr: ['Müşteri talebi', 'İşletme sahibinin sorunu', 'Tavsiye isteği', 'Rakipten bahsedilmesi', 'Anahtar kelime eşleşmesi', 'Diğer bulgu', 'Puan', 'Arama terimleri', 'Eşleşen ifadeler', 'Mesaj durumu güncellenemedi.', 'Bilinmeyen durum'],
  ar: ['طلب من عميل', 'مشكلة لدى صاحب النشاط', 'طلب مشورة', 'ذكر أحد المنافسين', 'تطابق كلمة مفتاحية', 'إشارة أخرى', 'التقييم', 'عبارات البحث', 'العبارات المطابقة', 'تعذّر تغيير حالة الرسالة.', 'حالة غير معروفة'],
  th: ['คำขอจากลูกค้า', 'ปัญหาของเจ้าของธุรกิจ', 'ขอคำแนะนำ', 'กล่าวถึงคู่แข่ง', 'ตรงกับคำค้น', 'สัญญาณอื่น', 'คะแนน', 'คำค้น', 'วลีที่ตรงกัน', 'เปลี่ยนสถานะข้อความไม่สำเร็จ', 'ไม่ทราบสถานะ'],
  hy: ['Հաճախորդի հարցում', 'Բիզնեսի սեփականատիրոջ խնդիր', 'Խորհրդի խնդրանք', 'Մրցակցի հիշատակում', 'Բանալի բառի համընկնում', 'Այլ ազդանշան', 'Գնահատական', 'Որոնման բառեր', 'Համընկնող արտահայտություններ', 'Չհաջողվեց փոխել հաղորդագրության կարգավիճակը։', 'Անհայտ կարգավիճակ'],
  ha: ['Buƙatar kwastoma', 'Matsalar mai kasuwanci', 'Neman shawara', 'An ambaci mai gasa', 'An sami kalmar da ta dace', 'Wata alama', 'Maki', 'Kalmomin bincike', 'Jumlolin da suka dace', 'An kasa sauya matsayin saƙon.', 'Ba a san matsayin ba'],
  kk: ['Клиент сұрағы', 'Бизнес иесінің мәселесі', 'Кеңес сұрау', 'Бәсекелес туралы айтылды', 'Кілт сөз сәйкес келді', 'Басқа белгі', 'Ұпай', 'Іздеу сөздері', 'Сәйкес тіркестер', 'Хабарлама күйін өзгерту мүмкін болмады.', 'Күйі белгісіз'],
};

const signalIndex = new Map([
  ['sales_request', 0], ['owner_pain', 1], ['expertise_window', 2],
  ['competitor_signal', 3], ['keyword_match', 4],
]);

export function telegramRadarSignalLabel(language: Language, signal: string) {
  return telegramRadarSignalCopy[language][signalIndex.get(signal) ?? 5];
}

export function localizeTelegramRadarReason(language: Language, reason: string) {
  const [, , , , , , , words, phrases] = telegramRadarSignalCopy[language];
  return reason.split(' · ').map((part) => part
    .replace(/^Слова поиска:/u, () => `${words}:`)
    .replace(/^Найдены маркеры:/u, () => `${phrases}:`)).join(' · ');
}
