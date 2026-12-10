import type { Language } from './LanguageContext.logic';

type DraftLabels = readonly [all: string, pending: string, approved: string];
type QueueLabels = readonly [all: string, review: string, manualSend: string, outcome: string, failed: string];
type ReactionLabels = readonly [all: string, pending: string, interested: string, question: string, noReply: string, declined: string];

export const partnershipOutreachFilterCopy: Record<Language, readonly [DraftLabels, QueueLabels, ReactionLabels]> = {
  ru: [['Все письма', 'Ждут утверждения', 'Утверждённые'], ['Вся очередь', 'Ждёт проверки', 'Ждут ручной отправки', 'Ждут результата', 'С ошибкой отправки'], ['Все реакции', 'Требуют подтверждения', 'Интерес', 'Вопрос', 'Нет ответа', 'Отказ']],
  en: [['All messages', 'Awaiting approval', 'Approved'], ['Entire queue', 'Awaiting review', 'Ready to send manually', 'Awaiting outcome', 'Delivery failed'], ['All reactions', 'Awaiting confirmation', 'Interested', 'Question', 'No reply', 'Declined']],
  es: [['Todos los mensajes', 'Pendientes de aprobación', 'Aprobados'], ['Toda la cola', 'Pendientes de revisión', 'Listos para enviar manualmente', 'Pendientes de resultado', 'Error de envío'], ['Todas las reacciones', 'Pendientes de confirmar', 'Interés', 'Pregunta', 'Sin respuesta', 'Rechazo']],
  fr: [['Tous les messages', 'En attente de validation', 'Validés'], ['Toute la file', 'À vérifier', 'Prêts pour un envoi manuel', 'En attente de résultat', 'Échec de l’envoi'], ['Toutes les réactions', 'À confirmer', 'Intérêt', 'Question', 'Sans réponse', 'Refus']],
  de: [['Alle Nachrichten', 'Freigabe ausstehend', 'Freigegeben'], ['Gesamte Warteschlange', 'Prüfung ausstehend', 'Bereit für manuellen Versand', 'Ergebnis ausstehend', 'Versand fehlgeschlagen'], ['Alle Reaktionen', 'Bestätigung ausstehend', 'Interesse', 'Frage', 'Keine Antwort', 'Absage']],
  el: [['Όλα τα μηνύματα', 'Σε αναμονή έγκρισης', 'Εγκεκριμένα'], ['Όλη η ουρά', 'Σε αναμονή ελέγχου', 'Έτοιμα για χειροκίνητη αποστολή', 'Σε αναμονή αποτελέσματος', 'Αποτυχία αποστολής'], ['Όλες οι αντιδράσεις', 'Χρειάζονται επιβεβαίωση', 'Ενδιαφέρον', 'Ερώτηση', 'Χωρίς απάντηση', 'Άρνηση']],
  tr: [['Tüm mesajlar', 'Onay bekliyor', 'Onaylananlar'], ['Tüm kuyruk', 'İnceleme bekliyor', 'Elle gönderime hazır', 'Sonuç bekliyor', 'Gönderilemedi'], ['Tüm tepkiler', 'Doğrulama bekliyor', 'İlgileniyor', 'Soru', 'Yanıt yok', 'Reddedildi']],
  ar: [['جميع الرسائل', 'بانتظار الموافقة', 'تمت الموافقة'], ['قائمة الانتظار كاملة', 'بانتظار المراجعة', 'جاهزة للإرسال اليدوي', 'بانتظار النتيجة', 'تعذّر الإرسال'], ['جميع الردود', 'بانتظار التأكيد', 'مهتم', 'سؤال', 'بلا رد', 'رفض']],
  th: [['ข้อความทั้งหมด', 'รออนุมัติ', 'อนุมัติแล้ว'], ['คิวทั้งหมด', 'รอตรวจสอบ', 'พร้อมส่งด้วยตนเอง', 'รอผล', 'ส่งไม่สำเร็จ'], ['ปฏิกิริยาทั้งหมด', 'รอการยืนยัน', 'สนใจ', 'คำถาม', 'ยังไม่ตอบ', 'ปฏิเสธ']],
  ha: [['Duk saƙonni', 'Ana jiran amincewa', 'An amince'], ['Duk jerin aiki', 'Ana jiran dubawa', 'A shirye a aika da hannu', 'Ana jiran sakamako', 'An kasa aikawa'], ['Duk martani', 'Ana jiran tabbatarwa', 'Mai sha’awa', 'Tambaya', 'Babu amsa', 'An ƙi']],
  hy: [['Բոլոր հաղորդագրությունները', 'Սպասում են հաստատման', 'Հաստատված'], ['Ամբողջ հերթը', 'Սպասում են ստուգման', 'Պատրաստ են ձեռքով ուղարկման', 'Սպասում են արդյունքի', 'Ուղարկումը ձախողվել է'], ['Բոլոր արձագանքները', 'Սպասում են հաստատման', 'Հետաքրքրված է', 'Հարց', 'Պատասխան չկա', 'Մերժում']],
  kk: [['Барлық хат', 'Мақұлдауды күтіп тұр', 'Мақұлданған'], ['Бүкіл кезек', 'Тексеруді күтіп тұр', 'Қолмен жіберуге дайын', 'Нәтижені күтіп тұр', 'Жіберу сәтсіз аяқталды'], ['Барлық реакция', 'Растауды күтіп тұр', 'Қызығушылық', 'Сұрақ', 'Жауап жоқ', 'Бас тартты']],
};
