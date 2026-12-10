import type { Language } from './LanguageContext.logic';
import { financeImportDisplay } from './miniAppFinanceImportFields';

const copy: Record<Language, readonly [
  required: string, numeric: string, nonnegative: string, transactionType: string, recordType: string, unknown: string,
]> = {
  ru: ['Заполните поле «{field}».', 'Введите число в поле «{field}».', 'В поле «{field}» укажите ноль или положительное число.', 'Укажите тип операции: доход (revenue) или расход (expense).', 'Укажите тип записи: entry, service, staff или workplace.', 'Проверьте значения в этой строке.'],
  en: ['Fill in “{field}”.', 'Enter a number in “{field}”.', 'Enter zero or a positive number in “{field}”.', 'Set the transaction type to income (revenue) or expense (expense).', 'Use entry, service, staff, or workplace for the record type.', 'Check the values in this row.'],
  es: ['Rellena el campo «{field}».', 'Introduce un número en «{field}».', 'Introduce cero o un número positivo en «{field}».', 'Indica el tipo de operación: ingreso (revenue) o gasto (expense).', 'Usa entry, service, staff o workplace como tipo de registro.', 'Revisa los valores de esta fila.'],
  fr: ['Renseignez le champ « {field} ».', 'Saisissez un nombre dans le champ « {field} ».', 'Saisissez zéro ou un nombre positif dans le champ « {field} ».', 'Indiquez le type d’opération : recette (revenue) ou dépense (expense).', 'Utilisez entry, service, staff ou workplace comme type de ligne.', 'Vérifiez les valeurs de cette ligne.'],
  de: ['Füllen Sie das Feld „{field}“ aus.', 'Geben Sie im Feld „{field}“ eine Zahl ein.', 'Geben Sie im Feld „{field}“ null oder eine positive Zahl ein.', 'Wählen Sie als Buchungsart Einnahme (revenue) oder Ausgabe (expense).', 'Verwenden Sie entry, service, staff oder workplace als Datensatzart.', 'Prüfen Sie die Werte in dieser Zeile.'],
  el: ['Συμπληρώστε το πεδίο «{field}».', 'Εισαγάγετε αριθμό στο πεδίο «{field}».', 'Εισαγάγετε μηδέν ή θετικό αριθμό στο πεδίο «{field}».', 'Δηλώστε τον τύπο συναλλαγής: έσοδο (revenue) ή έξοδο (expense).', 'Χρησιμοποιήστε entry, service, staff ή workplace ως τύπο εγγραφής.', 'Ελέγξτε τις τιμές αυτής της γραμμής.'],
  tr: ['“{field}” alanını doldurun.', '“{field}” alanına bir sayı girin.', '“{field}” alanına sıfır veya pozitif bir sayı girin.', 'İşlem türünü gelir (revenue) veya gider (expense) olarak belirtin.', 'Kayıt türü olarak entry, service, staff veya workplace kullanın.', 'Bu satırdaki değerleri kontrol edin.'],
  ar: ['املأ حقل «{field}».', 'أدخل رقمًا في حقل «{field}».', 'أدخل صفرًا أو رقمًا موجبًا في حقل «{field}».', 'حدّد نوع المعاملة: إيراد (revenue) أو مصروف (expense).', 'استخدم entry أو service أو staff أو workplace لنوع السجل.', 'راجع القيم في هذا الصف.'],
  th: ['กรอกข้อมูลในช่อง “{field}”', 'กรอกตัวเลขในช่อง “{field}”', 'กรอกศูนย์หรือจำนวนบวกในช่อง “{field}”', 'ระบุประเภทธุรกรรมเป็นรายได้ (revenue) หรือค่าใช้จ่าย (expense)', 'ระบุประเภทข้อมูลเป็น entry, service, staff หรือ workplace', 'ตรวจสอบข้อมูลในแถวนี้'],
  hy: ['Լրացրեք «{field}» դաշտը։', '«{field}» դաշտում թիվ մուտքագրեք։', '«{field}» դաշտում մուտքագրեք զրո կամ դրական թիվ։', 'Նշեք գործարքի տեսակը՝ եկամուտ (revenue) կամ ծախս (expense)։', 'Որպես գրառման տեսակ օգտագործեք entry, service, staff կամ workplace։', 'Ստուգեք այս տողի արժեքները։'],
  ha: ['Cika filin “{field}”.', 'Shigar da lamba a filin “{field}”.', 'Shigar da sifili ko lamba mai girma da sifili a filin “{field}”.', 'Saka nau’in ma’amala: kuɗin shiga (revenue) ko kuɗin kashewa (expense).', 'Yi amfani da entry, service, staff ko workplace a matsayin nau’in rajista.', 'Duba ƙimomin da ke wannan layin.'],
  kk: ['«{field}» өрісін толтырыңыз.', '«{field}» өрісіне сан енгізіңіз.', '«{field}» өрісіне нөл немесе оң сан енгізіңіз.', 'Операция түрін көрсетіңіз: кіріс (revenue) немесе шығыс (expense).', 'Жазба түрі ретінде entry, service, staff немесе workplace мәнін қолданыңыз.', 'Осы жолдағы мәндерді тексеріңіз.'],
};

const requiredFields = new Map([
  ['нужна дата', 'date'],
  ['нужно название услуги', 'service_name'],
  ['нужно имя мастера', 'staff_name'],
  ['нужно название рабочего места', 'workplace_name'],
]);

export function financeImportRowErrors(language: Language, errors: string[] | undefined) {
  const [required, numeric, nonnegative, transactionType, recordType, unknown] = copy[language];
  const { fields } = financeImportDisplay(language);
  const withField = (message: string, field: string) => message.replace('{field}', fields.get(field) ?? field);
  const messages = (errors || []).map(error => {
    const requiredField = requiredFields.get(error);
    if (requiredField) return withField(required, requiredField);
    if (error === 'сумма должна быть числом') return withField(numeric, 'amount');
    if (error === 'type должен быть revenue или expense') return transactionType;
    if (error === 'record_type должен быть entry, service, staff или workplace') return recordType;
    const match = /^([a-z_]+) (должно быть числом|не может быть отрицательным)$/.exec(error);
    if (match) return withField(match[2] === 'должно быть числом' ? numeric : nonnegative, match[1]);
    return language === 'ru' ? error : unknown;
  });
  return [...new Set(messages.length ? messages : [unknown])];
}
