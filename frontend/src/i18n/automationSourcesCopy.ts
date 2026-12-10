import type { Language } from './LanguageContext.logic';

type SourceCopy = readonly [
  source: string, text: string, file: string, internal: string,
  ready: string, available: string, empty: string, unsupported: string, needsExport: string, failed: string,
  characters: string, noText: string, hint: string, connected: string, connect: string,
];

export const automationSourcesCopy: Record<Language, SourceCopy> = {
  ru: ['Источник', 'Текст', 'Файл', 'Источник LocalOS', 'готово', 'доступно', 'нет данных', 'неподдерживаемый файл', 'нужно извлечь текст', 'не удалось прочитать', 'зн.', 'без текста', 'Добавьте текст, файл или источник LocalOS.', 'Уже подключено', 'Подключить'],
  en: ['Source', 'Text', 'File', 'LocalOS source', 'ready', 'available', 'no data', 'unsupported file', 'text extraction needed', 'could not read', 'chars', 'no text', 'Add text, a file or a LocalOS source.', 'Already connected', 'Connect'],
  es: ['Fuente', 'Texto', 'Archivo', 'Fuente de LocalOS', 'lista', 'disponible', 'sin datos', 'archivo no compatible', 'hay que extraer el texto', 'error de lectura', 'car.', 'sin texto', 'Añade texto, un archivo o una fuente de LocalOS.', 'Ya conectada', 'Conectar'],
  fr: ['Source', 'Texte', 'Fichier', 'Source LocalOS', 'prête', 'disponible', 'aucune donnée', 'fichier non pris en charge', 'texte à extraire', 'lecture impossible', 'car.', 'sans texte', 'Ajoutez du texte, un fichier ou une source LocalOS.', 'Déjà connectée', 'Connecter'],
  de: ['Quelle', 'Text', 'Datei', 'LocalOS-Quelle', 'bereit', 'verfügbar', 'keine Daten', 'Dateiformat nicht unterstützt', 'Text muss extrahiert werden', 'Lesen fehlgeschlagen', 'Zeichen', 'kein Text', 'Fügen Sie Text, eine Datei oder eine LocalOS-Quelle hinzu.', 'Bereits verbunden', 'Verbinden'],
  el: ['Πηγή', 'Κείμενο', 'Αρχείο', 'Πηγή LocalOS', 'έτοιμη', 'διαθέσιμη', 'χωρίς δεδομένα', 'μη υποστηριζόμενο αρχείο', 'απαιτείται εξαγωγή κειμένου', 'αποτυχία ανάγνωσης', 'χαρ.', 'χωρίς κείμενο', 'Προσθέστε κείμενο, ένα αρχείο ή μια πηγή LocalOS.', 'Ήδη συνδεδεμένη', 'Σύνδεση'],
  tr: ['Kaynak', 'Metin', 'Dosya', 'LocalOS kaynağı', 'hazır', 'kullanılabilir', 'veri yok', 'dosya desteklenmiyor', 'metin çıkarılmalı', 'okunamadı', 'karakter', 'metin yok', 'Metin, dosya veya LocalOS kaynağı ekleyin.', 'Zaten bağlı', 'Bağla'],
  ar: ['مصدر', 'نص', 'ملف', 'مصدر من LocalOS', 'جاهز', 'متاح', 'لا توجد بيانات', 'ملف غير مدعوم', 'يلزم استخراج النص', 'تعذّرت القراءة', 'حرف', 'لا يوجد نص', 'أضف نصًا أو ملفًا أو مصدرًا من LocalOS.', 'متصل بالفعل', 'اتصال'],
  th: ['แหล่งข้อมูล', 'ข้อความ', 'ไฟล์', 'แหล่งข้อมูล LocalOS', 'พร้อม', 'ใช้ได้', 'ไม่มีข้อมูล', 'ไม่รองรับไฟล์นี้', 'ต้องดึงข้อความจากไฟล์', 'อ่านไม่ได้', 'อักขระ', 'ไม่มีข้อความ', 'เพิ่มข้อความ ไฟล์ หรือแหล่งข้อมูลจาก LocalOS', 'เชื่อมต่อแล้ว', 'เชื่อมต่อ'],
  hy: ['Աղբյուր', 'Տեքստ', 'Ֆայլ', 'LocalOS-ի աղբյուր', 'պատրաստ է', 'հասանելի է', 'տվյալներ չկան', 'ֆայլի ձևաչափը չի աջակցվում', 'պետք է քաղել տեքստը', 'չհաջողվեց կարդալ', 'նիշ', 'տեքստ չկա', 'Ավելացրեք տեքստ, ֆայլ կամ LocalOS-ի աղբյուր։', 'Արդեն միացված է', 'Միացնել'],
  ha: ['Majiya', 'Rubutu', 'Fayil', 'Majiyar LocalOS', 'a shirye', 'akwai', 'babu bayanai', 'ba a tallafa wa irin fayil ɗin ba', 'ana buƙatar ciro rubutu', 'an kasa karantawa', 'haruffa', 'babu rubutu', 'Ƙara rubutu, fayil ko majiyar LocalOS.', 'An riga an haɗa', 'Haɗa'],
  kk: ['Дереккөз', 'Мәтін', 'Файл', 'LocalOS дереккөзі', 'дайын', 'қолжетімді', 'дерек жоқ', 'файл түріне қолдау көрсетілмейді', 'мәтінді шығару қажет', 'оқу мүмкін болмады', 'таңба', 'мәтін жоқ', 'Мәтін, файл немесе LocalOS дереккөзін қосыңыз.', 'Қосылып тұр', 'Қосу'],
};
