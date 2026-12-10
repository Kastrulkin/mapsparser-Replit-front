import type { Language } from './LanguageContext.logic';

export const partnershipIntakeFeedback: Record<Language, readonly [
  open: string, loaded: string, choose: string, failed: string, result: string,
]> = {
  ru: ['Добавить компании вручную или из файла', 'Файл выбран: {file}', 'Выберите файл CSV, JSON или JSONL', 'Не удалось импортировать файл партнёров', 'Добавлено: {added}. Пропущено: {skipped}. Всего строк: {total}.'],
  en: ['Add companies manually or from a file', 'File selected: {file}', 'Choose a CSV, JSON, or JSONL file', 'Couldn’t import the partner file', 'Added: {added}. Skipped: {skipped}. Total rows: {total}.'],
  es: ['Añadir empresas manualmente o desde un archivo', 'Archivo seleccionado: {file}', 'Selecciona un archivo CSV, JSON o JSONL', 'No se pudo importar el archivo de socios', 'Añadidas: {added}. Omitidas: {skipped}. Total de filas: {total}.'],
  fr: ['Ajouter des entreprises à la main ou depuis un fichier', 'Fichier sélectionné : {file}', 'Sélectionnez un fichier CSV, JSON ou JSONL', 'Impossible d’importer le fichier de partenaires', 'Entreprises ajoutées : {added}. Lignes ignorées : {skipped}. Total de lignes : {total}.'],
  de: ['Unternehmen manuell oder aus einer Datei hinzufügen', 'Datei ausgewählt: {file}', 'Wählen Sie eine CSV-, JSON- oder JSONL-Datei', 'Die Partnerdatei konnte nicht importiert werden', 'Hinzugefügt: {added}. Übersprungen: {skipped}. Zeilen insgesamt: {total}.'],
  el: ['Προσθήκη επιχειρήσεων χειροκίνητα ή από αρχείο', 'Επιλεγμένο αρχείο: {file}', 'Επιλέξτε αρχείο CSV, JSON ή JSONL', 'Δεν ήταν δυνατή η εισαγωγή του αρχείου συνεργατών', 'Προστέθηκαν: {added}. Παραλείφθηκαν: {skipped}. Σύνολο γραμμών: {total}.'],
  tr: ['Şirketleri elle veya dosyadan ekle', 'Seçilen dosya: {file}', 'CSV, JSON veya JSONL dosyası seçin', 'İş ortağı dosyası içe aktarılamadı', 'Eklenen: {added}. Atlanan: {skipped}. Toplam satır: {total}.'],
  ar: ['إضافة شركات يدويًا أو من ملف', 'الملف المحدد: {file}', 'اختر ملف CSV أو JSON أو JSONL', 'تعذّر استيراد ملف الشركاء', 'أُضيف: {added}. تم تخطّيه: {skipped}. إجمالي الصفوف: {total}.'],
  th: ['เพิ่มบริษัทด้วยตนเองหรือจากไฟล์', 'ไฟล์ที่เลือก: {file}', 'เลือกไฟล์ CSV, JSON หรือ JSONL', 'นำเข้าไฟล์พาร์ตเนอร์ไม่ได้', 'เพิ่มแล้ว {added} รายการ ข้าม {skipped} รายการ รวม {total} แถว'],
  hy: ['Ավելացնել ընկերություններ ձեռքով կամ ֆայլից', 'Ընտրված ֆայլը՝ {file}', 'Ընտրեք CSV, JSON կամ JSONL ֆայլ', 'Չհաջողվեց ներմուծել գործընկերների ֆայլը', 'Ավելացվել է՝ {added}։ Բաց է թողնվել՝ {skipped}։ Ընդամենը տող՝ {total}։'],
  ha: ['Ƙara kamfanoni da hannu ko daga fayil', 'Fayil da aka zaɓa: {file}', 'Zaɓi fayil na CSV, JSON ko JSONL', 'An kasa shigo da fayil ɗin abokan hulɗa', 'An ƙara: {added}. An tsallake: {skipped}. Jimillar layuka: {total}.'],
  kk: ['Компанияларды қолмен немесе файлдан қосу', 'Таңдалған файл: {file}', 'CSV, JSON немесе JSONL файлын таңдаңыз', 'Серіктестер файлын импорттау мүмкін болмады', 'Қосылды: {added}. Өткізілді: {skipped}. Барлық жол: {total}.'],
};
