import { automationRunDiagnosticsCopy } from './automationRunDiagnosticsCopy';
import { automationSheetsCopy } from './automationSheetsCopy';
import type { Language } from './LanguageContext.logic';

type RequestCopy = readonly [
  sheet: string, finance: string, waiting: string, rows: string, limits: string, consent: string,
  delivery: string, publication: string, provider: string, error: string, values: string,
  changes: string, suggestions: string, prepared: string, imported: string, skipped: string, failed: string,
];

export const automationDomainRequestCopy: Record<Language, RequestCopy> = {
  ru: ['Запись в Google Sheets', 'Импорт финансовых операций', 'Причина ожидания', 'Строки импорта', 'Лимиты', 'Согласие', 'Журнал доставки', 'Запросы на публикацию', 'Данные для сервиса', 'Ошибка', 'Значения строки', 'Изменения', 'Предложения', 'Подготовлено', 'Импортировано', 'Пропущено', 'Ошибки'],
  en: ['Google Sheets update', 'Import financial transactions', 'Reason for waiting', 'Import rows', 'Limits', 'Consent', 'Delivery log', 'Publication requests', 'Provider details', 'Error', 'Row values', 'Changes', 'Suggestions', 'Prepared', 'Imported', 'Skipped', 'Failed'],
  es: ['Actualización de Google Sheets', 'Importación de operaciones financieras', 'Motivo de la espera', 'Filas de la importación', 'Límites', 'Consentimiento', 'Registro de entregas', 'Solicitudes de publicación', 'Datos del proveedor', 'Error', 'Valores de la fila', 'Cambios', 'Sugerencias', 'Preparadas', 'Importadas', 'Omitidas', 'Con errores'],
  fr: ['Mise à jour de Google Sheets', 'Import d’opérations financières', 'Motif de l’attente', 'Lignes de l’import', 'Limites', 'Consentement', 'Journal des livraisons', 'Demandes de publication', 'Informations du fournisseur', 'Erreur', 'Valeurs de la ligne', 'Modifications', 'Suggestions', 'Préparées', 'Importées', 'Ignorées', 'En échec'],
  de: ['Google Sheets aktualisieren', 'Finanztransaktionen importieren', 'Grund für die Wartezeit', 'Importzeilen', 'Limits', 'Einwilligung', 'Zustellprotokoll', 'Veröffentlichungsanfragen', 'Anbieterdaten', 'Fehler', 'Zeilenwerte', 'Änderungen', 'Vorschläge', 'Vorbereitet', 'Importiert', 'Übersprungen', 'Fehlgeschlagen'],
  el: ['Ενημέρωση Google Sheets', 'Εισαγωγή οικονομικών συναλλαγών', 'Λόγος αναμονής', 'Γραμμές εισαγωγής', 'Όρια', 'Συγκατάθεση', 'Αρχείο παραδόσεων', 'Αιτήματα δημοσίευσης', 'Στοιχεία παρόχου', 'Σφάλμα', 'Τιμές γραμμής', 'Αλλαγές', 'Προτάσεις', 'Έτοιμες', 'Εισήχθησαν', 'Παραλείφθηκαν', 'Απέτυχαν'],
  tr: ['Google Sheets güncellemesi', 'Finansal işlemleri içe aktar', 'Bekleme nedeni', 'İçe aktarma satırları', 'Sınırlar', 'Rıza', 'Teslimat günlüğü', 'Yayımlama istekleri', 'Sağlayıcı ayrıntıları', 'Hata', 'Satır değerleri', 'Değişiklikler', 'Öneriler', 'Hazırlanan', 'İçe aktarılan', 'Atlanan', 'Başarısız'],
  ar: ['تحديث Google Sheets', 'استيراد المعاملات المالية', 'سبب الانتظار', 'صفوف الاستيراد', 'الحدود', 'الموافقة', 'سجل التسليم', 'طلبات النشر', 'تفاصيل مزوّد الخدمة', 'خطأ', 'قيم الصف', 'التغييرات', 'الاقتراحات', 'معدّة', 'مستوردة', 'متخطّاة', 'فشل استيرادها'],
  th: ['อัปเดต Google Sheets', 'นำเข้ารายการทางการเงิน', 'เหตุผลที่รอ', 'แถวที่จะนำเข้า', 'ขีดจำกัด', 'ความยินยอม', 'บันทึกการส่ง', 'คำขอเผยแพร่', 'รายละเอียดผู้ให้บริการ', 'ข้อผิดพลาด', 'ค่าในแถว', 'การเปลี่ยนแปลง', 'ข้อเสนอแนะ', 'เตรียมแล้ว', 'นำเข้าแล้ว', 'ข้าม', 'ล้มเหลว'],
  hy: ['Թարմացնել Google Sheets-ը', 'Ներմուծել ֆինանսական գործարքները', 'Սպասման պատճառ', 'Ներմուծվող տողեր', 'Սահմանաչափեր', 'Համաձայնություն', 'Առաքման մատյան', 'Հրապարակման հարցումներ', 'Ծառայության տվյալներ', 'Սխալ', 'Տողի արժեքներ', 'Փոփոխություններ', 'Առաջարկներ', 'Պատրաստված', 'Ներմուծված', 'Բաց թողնված', 'Ձախողված'],
  ha: ['Sabunta Google Sheets', 'Shigo da hada-hadar kuɗi', 'Dalilin jira', 'Layukan shigo da bayanai', 'Iyakoki', 'Yarda', 'Rajistar isarwa', 'Buƙatun wallafawa', 'Bayanan mai ba da sabis', 'Kuskure', 'Ƙimomin layi', 'Canje-canje', 'Shawarwari', 'An shirya', 'An shigo da su', 'An tsallake', 'Sun gaza'],
  kk: ['Google Sheets кестесін жаңарту', 'Қаржы операцияларын импорттау', 'Күту себебі', 'Импорт жолдары', 'Шектеулер', 'Келісім', 'Жеткізу журналы', 'Жариялау сұраулары', 'Сервис деректері', 'Қате', 'Жол мәндері', 'Өзгерістер', 'Ұсыныстар', 'Дайындалды', 'Импортталды', 'Өткізілді', 'Қате шықты'],
};


export function localizeAutomationRequestSummary(summary: string, kind: string | undefined, language: Language) {
  if (kind === 'sheet_operation_request') {
    const prefix = 'append_row -> ';
    if (!summary.startsWith(prefix)) return summary;
    const destination = summary.slice(prefix.length);
    const [, , , , writeRows] = automationSheetsCopy[language];
    return `${writeRows} · ${destination}`;
  }
  if (kind !== 'finance_transaction_request') return summary;

  const [, , , , , , , , , , , , , prepared, imported, skipped, failed] = automationDomainRequestCopy[language];
  const [, , , , , , errors, needsReview] = automationRunDiagnosticsCopy[language];
  const number = new Intl.NumberFormat(language);
  const format = (value: string) => number.format(Number(value));
  const pending = /^(\d+) finance rows prepared · (\d+) need review · (\d+) errors$/.exec(summary);
  if (pending) return `${prepared} ${format(pending[1])} · ${needsReview} ${format(pending[2])} · ${errors} ${format(pending[3])}`;

  const completed = /^(\d+)\/(\d+) finance rows imported · (\d+) skipped · (\d+) failed$/.exec(summary);
  if (!completed) return summary;
  return `${imported} ${format(completed[1])}/${format(completed[2])} · ${skipped} ${format(completed[3])} · ${failed} ${format(completed[4])}`;
}
