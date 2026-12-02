import type { Language } from '@/i18n/LanguageContext.logic';

export const operatorVoiceCopy: Record<Language, readonly [
  region: string, record: string, stop: string, starting: string, upload: string, cancel: string, hint: string,
]> = {
  ru: ["Голосовая команда", "Записать голосом", "Остановить запись", "Включаем микрофон", "Загрузить аудио", "Отменить запись", "Запись до 2 минут. Перед отправкой можно проверить распознанный текст."],
  en: ["Voice input", "Record audio", "Stop recording", "Starting microphone", "Upload audio", "Cancel recording", "Record up to two minutes. You can review the transcript before sending."],
  es: ["Entrada de voz", "Grabar audio", "Detener grabación", "Activando el micrófono", "Subir audio", "Cancelar grabación", "Graba hasta dos minutos. Puedes revisar la transcripción antes de enviarla."],
  fr: ["Saisie vocale", "Enregistrer un message vocal", "Arrêter l’enregistrement", "Activation du micro", "Importer un fichier audio", "Annuler l’enregistrement", "Enregistrez jusqu’à deux minutes. Vous pourrez relire la transcription avant l’envoi."],
  de: ["Spracheingabe", "Audio aufnehmen", "Aufnahme stoppen", "Mikrofon wird aktiviert", "Audiodatei hochladen", "Aufnahme abbrechen", "Nehmen Sie bis zu zwei Minuten auf. Sie können den erkannten Text vor dem Senden prüfen."],
  el: ["Φωνητική εισαγωγή", "Ηχογράφηση", "Διακοπή ηχογράφησης", "Ενεργοποίηση μικροφώνου", "Μεταφόρτωση αρχείου ήχου", "Ακύρωση ηχογράφησης", "Ηχογραφήστε έως δύο λεπτά. Μπορείτε να ελέγξετε το κείμενο πριν το στείλετε."],
  ar: ["الإدخال الصوتي", "تسجيل صوت", "إيقاف التسجيل", "جارٍ تشغيل الميكروفون", "رفع ملف صوتي", "إلغاء التسجيل", "يمكنك التسجيل لمدة تصل إلى دقيقتين ومراجعة النص قبل إرساله."],
  th: ["ป้อนข้อมูลด้วยเสียง", "อัดเสียง", "หยุดอัดเสียง", "กำลังเปิดไมโครโฟน", "อัปโหลดไฟล์เสียง", "ยกเลิกการอัดเสียง", "อัดเสียงได้สูงสุดสองนาที ตรวจข้อความถอดเสียงได้ก่อนส่ง"],
  tr: ["Sesli giriş", "Ses kaydet", "Kaydı durdur", "Mikrofon açılıyor", "Ses dosyası yükle", "Kaydı iptal et", "En fazla iki dakika kayıt yapabilirsiniz. Göndermeden önce metni kontrol edebilirsiniz."],
  hy: ["Ձայնային մուտքագրում", "Ձայնագրել", "Կանգնեցնել ձայնագրությունը", "Խոսափողը միանում է", "Վերբեռնել ձայնային ֆայլ", "Չեղարկել ձայնագրությունը", "Կարող եք ձայնագրել մինչև երկու րոպե և ստուգել տեքստը ուղարկելուց առաջ։"],
  ha: ["Shigar da murya", "Yi rikodin murya", "Dakatar da rikodi", "Ana kunna makirufo", "Loda fayil ɗin sauti", "Soke rikodi", "Za ka iya yin rikodi na minti biyu. Duba rubutun kafin ka aika."],
  kk: ["Дауыспен енгізу", "Дауыс жазу", "Жазуды тоқтату", "Микрофон қосылып жатыр", "Аудио жүктеу", "Жазбадан бас тарту", "Екі минутқа дейін дауыс жаза аласыз. Жібермес бұрын танылған мәтінді тексеруге болады."],
};
