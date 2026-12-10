import type { Language } from './LanguageContext.logic';

type OperationsCopy = readonly [
  estimate: string, limit: string, automatic: string, manual: string, queued: string,
  syncOff: string, syncAttention: string, syncOn: string, lastCheck: string, updated: string,
];

export const outreachGroupOperationsCopy: Record<Language, OperationsCopy> = {
  ru: ['Оценка до', 'Лимит', 'Автоматическая отправка по согласованным правилам', 'Отправка после проверки и подтверждения', 'В очереди', 'Проверка ответов не подключена', 'Проверка ответов требует внимания', 'Ответы проверяются автоматически', 'Последняя проверка', 'Обновлено'],
  en: ['Estimated maximum', 'Limit', 'Sends automatically under the agreed rules', 'Sends after review and approval', 'Queued', 'Reply checking is off', 'Reply checking needs attention', 'Replies are checked automatically', 'Last checked', 'Updated'],
  es: ['Máximo estimado', 'Límite', 'Envío automático según las reglas acordadas', 'Envío tras la revisión y aprobación', 'En cola', 'La comprobación de respuestas está desactivada', 'La comprobación de respuestas requiere atención', 'Las respuestas se comprueban automáticamente', 'Última comprobación', 'Actualizado'],
  fr: ['Maximum estimé', 'Limite', 'Envoi automatique selon les règles convenues', 'Envoi après vérification et validation', 'En file d’attente', 'La vérification des réponses est désactivée', 'La vérification des réponses requiert votre attention', 'Les réponses sont vérifiées automatiquement', 'Dernière vérification', 'Mis à jour'],
  de: ['Geschätzter Höchstwert', 'Limit', 'Automatischer Versand nach den vereinbarten Regeln', 'Versand nach Prüfung und Freigabe', 'In der Warteschlange', 'Die Antwortprüfung ist deaktiviert', 'Die Antwortprüfung erfordert Aufmerksamkeit', 'Antworten werden automatisch geprüft', 'Zuletzt geprüft', 'Aktualisiert'],
  kk: ['Болжамды ең көп шығын', 'Шек', 'Келісілген ережелер бойынша автоматты түрде жіберіледі', 'Тексеріп, растағаннан кейін жіберіледі', 'Кезекте', 'Жауаптарды тексеру қосылмаған', 'Жауаптарды тексеру жүйесін қарап шығыңыз', 'Жауаптар автоматты түрде тексеріледі', 'Соңғы тексеріс', 'Жаңартылды'],
  tr: ['Tahmini üst sınır', 'Sınır', 'Belirlenen kurallara göre otomatik gönderim', 'İnceleme ve onaydan sonra gönderim', 'Kuyrukta', 'Yanıt kontrolü kapalı', 'Yanıt kontrolünü gözden geçirin', 'Yanıtlar otomatik kontrol ediliyor', 'Son kontrol', 'Güncellendi'],
  el: ['Εκτιμώμενο μέγιστο', 'Όριο', 'Αυτόματη αποστολή με τους συμφωνημένους κανόνες', 'Αποστολή μετά από έλεγχο και έγκριση', 'Στην ουρά', 'Ο έλεγχος απαντήσεων είναι απενεργοποιημένος', 'Ο έλεγχος απαντήσεων χρειάζεται προσοχή', 'Οι απαντήσεις ελέγχονται αυτόματα', 'Τελευταίος έλεγχος', 'Ενημερώθηκε'],
  ar: ['الحد الأقصى المقدّر', 'الحد', 'الإرسال تلقائيًا وفق القواعد المتفق عليها', 'الإرسال بعد المراجعة والموافقة', 'في قائمة الانتظار', 'التحقق من الردود غير مفعّل', 'التحقق من الردود يحتاج إلى متابعة', 'يتم التحقق من الردود تلقائيًا', 'آخر تحقق', 'آخر تحديث'],
  ha: ['Mafi girman kuɗin da ake hasashe', 'Iyaka', 'Ana aikawa kai tsaye bisa ƙa’idojin da aka amince da su', 'Ana aikawa bayan dubawa da amincewa', 'Suna jiran aikawa', 'Ba a kunna duba amsoshi ba', 'A duba saitin amsoshi', 'Ana duba amsoshi kai tsaye', 'An duba na ƙarshe', 'An sabunta'],
  hy: ['Մոտավոր առավելագույն ծախս', 'Սահմանաչափ', 'Ավտոմատ ուղարկում ըստ համաձայնեցված կանոնների', 'Ուղարկում ստուգումից և հաստատումից հետո', 'Հերթում', 'Պատասխանների ստուգումն անջատված է', 'Պատասխանների ստուգումը ձեր ուշադրության կարիքն ունի', 'Պատասխաններն ավտոմատ ստուգվում են', 'Վերջին ստուգումը', 'Թարմացվել է'],
  th: ['ค่าใช้จ่ายสูงสุดโดยประมาณ', 'ขีดจำกัด', 'ส่งอัตโนมัติตามกฎที่ตกลงไว้', 'ส่งหลังจากตรวจสอบและอนุมัติ', 'รอส่ง', 'ยังไม่ได้เปิดการตรวจคำตอบ', 'โปรดตรวจสอบการทำงานของระบบตรวจคำตอบ', 'ระบบตรวจคำตอบโดยอัตโนมัติ', 'ตรวจล่าสุด', 'อัปเดตล่าสุด'],
};
