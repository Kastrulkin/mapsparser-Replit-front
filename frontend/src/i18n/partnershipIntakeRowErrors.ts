import type { Language } from './LanguageContext.logic';

const rowErrors: Record<Language, readonly [objectRequired: string, linkRequired: string, invalid: string]> = {
  ru: ['Запись должна быть объектом с полями.', 'Укажите ссылку в поле source_url или link.', 'Не удалось проверить запись.'],
  en: ['Expected a record with named fields.', 'Enter a link in the source_url or link field.', 'Couldn’t validate this record.'],
  es: ['Se esperaba un registro con campos identificados.', 'Introduce un enlace en el campo source_url o link.', 'No se pudo validar este registro.'],
  fr: ['Cette ligne doit contenir un objet avec des champs nommés.', 'Indiquez un lien dans le champ source_url ou link.', 'Impossible de valider cet enregistrement.'],
  de: ['Hier wird ein Datensatz mit benannten Feldern erwartet.', 'Geben Sie einen Link im Feld source_url oder link ein.', 'Der Datensatz konnte nicht geprüft werden.'],
  el: ['Αναμενόταν εγγραφή με ονομασμένα πεδία.', 'Εισαγάγετε έναν σύνδεσμο στο πεδίο source_url ή link.', 'Δεν ήταν δυνατός ο έλεγχος της εγγραφής.'],
  tr: ['Adlandırılmış alanları olan bir kayıt bekleniyor.', 'source_url veya link alanına bir bağlantı girin.', 'Kayıt doğrulanamadı.'],
  ar: ['يجب أن يحتوي السجل على حقول مسمّاة.', 'أدخل رابطًا في حقل source_url أو link.', 'تعذّر التحقق من هذا السجل.'],
  th: ['รายการต้องมีฟิลด์ที่ระบุชื่อ', 'ใส่ลิงก์ในฟิลด์ source_url หรือ link', 'ตรวจสอบรายการนี้ไม่ได้'],
  hy: ['Սպասվում է անվանված դաշտերով գրառում։', 'Հղումը գրեք source_url կամ link դաշտում։', 'Չհաջողվեց ստուգել այս գրառումը։'],
  ha: ['Ana buƙatar rikodin da ke da filaye masu suna.', 'Saka hanyar haɗi a filin source_url ko link.', 'An kasa tantance wannan rikodin.'],
  kk: ['Жазба атауы бар өрістерден тұруы керек.', 'Сілтемені source_url немесе link өрісіне енгізіңіз.', 'Жазбаны тексеру мүмкін болмады.'],
};

export function partnershipIntakeRowError(language: Language, error?: string): string {
  const [objectRequired, linkRequired, invalid] = rowErrors[language];
  switch (error?.trim()) {
    case 'row is not an object':
      return objectRequired;
    case 'missing source_url/link':
      return linkRequired;
    default:
      return invalid;
  }
}
