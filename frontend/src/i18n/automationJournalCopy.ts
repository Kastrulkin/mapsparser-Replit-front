import type { Language } from './LanguageContext.logic';

type JournalCopy = readonly [
  step: string, detail: string, technical: string, task: string, sources: string,
  connected: string, extracted: string, processed: string, status: string,
];

export const automationJournalCopy: Record<Language, JournalCopy> = {
  ru: ['Шаг запуска', 'Деталь', 'Технический журнал', 'Задача', 'Источники', 'Подключено источников', 'Извлечено элементов', 'Что обработано', 'Статус'],
  en: ['Run step', 'Detail', 'Technical log', 'Task', 'Sources', 'Connected sources', 'Items extracted', 'What was processed', 'Status'],
  es: ['Paso de la ejecución', 'Detalle', 'Registro técnico', 'Tarea', 'Fuentes', 'Fuentes conectadas', 'Elementos extraídos', 'Qué se procesó', 'Estado'],
  fr: ['Étape de l’exécution', 'Détail', 'Journal technique', 'Tâche', 'Sources', 'Sources connectées', 'Éléments extraits', 'Éléments traités', 'Statut'],
  de: ['Ausführungsschritt', 'Detail', 'Technisches Protokoll', 'Aufgabe', 'Quellen', 'Verbundene Quellen', 'Extrahierte Elemente', 'Verarbeitete Daten', 'Status'],
  el: ['Βήμα εκτέλεσης', 'Λεπτομέρεια', 'Τεχνικό αρχείο καταγραφής', 'Εργασία', 'Πηγές', 'Συνδεδεμένες πηγές', 'Στοιχεία που εξήχθησαν', 'Τι υποβλήθηκε σε επεξεργασία', 'Κατάσταση'],
  tr: ['Çalışma adımı', 'Ayrıntı', 'Teknik günlük', 'Görev', 'Kaynaklar', 'Bağlı kaynaklar', 'Çıkarılan öğeler', 'İşlenen veriler', 'Durum'],
  ar: ['خطوة التنفيذ', 'تفصيل', 'السجل التقني', 'المهمة', 'المصادر', 'المصادر المتصلة', 'العناصر المستخرجة', 'ما تمت معالجته', 'الحالة'],
  th: ['ขั้นตอนการทำงาน', 'รายละเอียด', 'บันทึกทางเทคนิค', 'งาน', 'แหล่งข้อมูล', 'แหล่งข้อมูลที่เชื่อมต่อ', 'รายการที่ดึงออกมา', 'สิ่งที่ประมวลผล', 'สถานะ'],
  hy: ['Կատարման քայլ', 'Մանրամասն', 'Տեխնիկական մատյան', 'Առաջադրանք', 'Աղբյուրներ', 'Միացված աղբյուրներ', 'Քաղված տարրեր', 'Ինչ է մշակվել', 'Կարգավիճակ'],
  ha: ['Matakin aiki', 'Ƙarin bayani', 'Rajistar fasaha', 'Aiki', 'Majiyoyi', 'Majiyoyin da aka haɗa', 'Abubuwan da aka ciro', 'Abin da aka sarrafa', 'Matsayi'],
  kk: ['Іске қосу қадамы', 'Мәлімет', 'Техникалық журнал', 'Тапсырма', 'Дереккөздер', 'Қосылған дереккөздер', 'Алынған элементтер', 'Өңделген деректер', 'Күйі'],
};
