import type { Language } from './LanguageContext.logic';

type FieldsCopy = readonly [
  missing: string, spreadsheet: string, sheet: string, urls: string, botMode: string,
  channel: string, channelMode: string, toolkit: string, transaction: string,
];

export const automationConnectionFieldsCopy: Record<Language, FieldsCopy> = {
  ru: ['Заполните эти поля: {fields}', 'ID таблицы', 'название листа', 'адреса страниц', 'режим бота', 'канал', 'режим канала', 'набор инструментов', 'тип операции'],
  en: ['Fill in these fields: {fields}', 'spreadsheet ID', 'sheet name', 'page URLs', 'bot mode', 'channel', 'channel mode', 'toolkit', 'transaction type'],
  es: ['Completa estos campos: {fields}', 'ID de la hoja de cálculo', 'nombre de la pestaña', 'URL de las páginas', 'modo del bot', 'canal', 'modo del canal', 'conjunto de herramientas', 'tipo de transacción'],
  fr: ['Renseignez ces champs : {fields}', 'identifiant du classeur', 'nom de l’onglet', 'URL des pages', 'mode du bot', 'canal', 'mode du canal', 'ensemble d’outils', 'type de transaction'],
  de: ['Füllen Sie diese Felder aus: {fields}', 'Tabellen-ID', 'Name des Tabellenblatts', 'Seiten-URLs', 'Bot-Modus', 'Kanal', 'Kanalmodus', 'Werkzeugsatz', 'Transaktionstyp'],
  el: ['Συμπληρώστε αυτά τα πεδία: {fields}', 'αναγνωριστικό υπολογιστικού φύλλου', 'όνομα καρτέλας', 'URL σελίδων', 'λειτουργία bot', 'κανάλι', 'λειτουργία καναλιού', 'σύνολο εργαλείων', 'τύπος συναλλαγής'],
  tr: ['Şu alanları doldurun: {fields}', 'e-tablo kimliği', 'sayfa adı', 'sayfa URL’leri', 'bot modu', 'kanal', 'kanal modu', 'araç seti', 'işlem türü'],
  ar: ['أكمل هذه الحقول: {fields}', 'معرّف جدول البيانات', 'اسم الورقة', 'عناوين الصفحات', 'وضع البوت', 'القناة', 'وضع القناة', 'مجموعة الأدوات', 'نوع المعاملة'],
  th: ['กรอกข้อมูลในช่องเหล่านี้: {fields}', 'รหัสสเปรดชีต', 'ชื่อชีต', 'URL ของหน้า', 'โหมดบอต', 'ช่องทาง', 'โหมดช่องทาง', 'ชุดเครื่องมือ', 'ประเภทรายการ'],
  hy: ['Լրացրեք այս դաշտերը՝ {fields}', 'աղյուսակի ID', 'թերթի անվանում', 'էջերի հասցեներ', 'բոտի ռեժիմ', 'կապուղի', 'կապուղու ռեժիմ', 'գործիքների հավաքածու', 'գործարքի տեսակ'],
  ha: ['Cika waɗannan filayen: {fields}', 'ID na teburin bayanai', 'sunan shafin tebur', 'adireshin shafuka', 'yanayin bot', 'tasha', 'yanayin tasha', 'tarin kayan aiki', 'nau’in ciniki'],
  kk: ['Мына өрістерді толтырыңыз: {fields}', 'кесте идентификаторы', 'парақ атауы', 'бет мекенжайлары', 'бот режимі', 'арна', 'арна режимі', 'құралдар жинағы', 'операция түрі'],
};

export function formatMissingConnectionFields(fields: readonly string[], language: Language) {
  const [missing, spreadsheet, sheet, urls, botMode, channel, channelMode, toolkit, transaction] = automationConnectionFieldsCopy[language];
  const labels = new Map([
    ['spreadsheet_id', spreadsheet], ['sheet_name', sheet], ['target_urls', urls],
    ['bot_mode', botMode], ['channel', channel], ['channel_mode', channelMode],
    ['toolkit', toolkit], ['transaction_type', transaction],
  ]);
  const names = [...new Set(fields.map((field) => field.trim()).filter(Boolean))].map((field) => labels.get(field) || field);
  if (!names.length) return '';
  const formatted = new Intl.ListFormat(language, { style: 'long', type: 'conjunction' }).format(names);
  return missing.replace('{fields}', () => formatted);
}
