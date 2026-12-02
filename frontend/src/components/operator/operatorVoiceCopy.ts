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

export const operatorTranscriptCopy: Record<Language, readonly [
  processing: string, check: string, transcribe: string, transcript: string, retry: string, command: string, failed: string, permission: string,
]> = {
  ru: ["Распознаю…", "Проверить распознавание", "Распознать запись", "Распознано", "Повторить отправку", "Команда", "Не удалось отправить. Повторите с тем же текстом.", "Разрешите доступ к микрофону в приложении или браузере. Запись ещё не началась."],
  en: ["Transcribing…", "Check transcription", "Transcribe recording", "Transcript", "Retry sending", "Command", "Couldn't send. Try again with the same text.", "Allow microphone access in the app or browser. Recording hasn’t started yet."],
  es: ["Transcribiendo…", "Comprobar la transcripción", "Transcribir grabación", "Transcripción", "Volver a enviar", "Instrucción", "No se pudo enviar. Inténtalo de nuevo con el mismo texto.", "Permite el acceso al micrófono en la app o el navegador. La grabación aún no ha empezado."],
  fr: ["Transcription en cours…", "Vérifier la transcription", "Transcrire l’enregistrement", "Transcription", "Relancer l’envoi", "Instruction", "L’envoi a échoué. Réessayez avec le même texte.", "Autorisez l’accès au micro dans l’application ou le navigateur. L’enregistrement n’a pas encore commencé."],
  de: ["Wird transkribiert…", "Transkription prüfen", "Aufnahme transkribieren", "Transkription", "Erneut senden", "Anweisung", "Senden fehlgeschlagen. Versuchen Sie es mit demselben Text erneut.", "Erlauben Sie den Mikrofonzugriff in der App oder im Browser. Die Aufnahme hat noch nicht begonnen."],
  el: ["Απομαγνητοφώνηση…", "Έλεγχος απομαγνητοφώνησης", "Απομαγνητοφώνηση εγγραφής", "Κείμενο ηχογράφησης", "Επανάληψη αποστολής", "Οδηγία", "Η αποστολή απέτυχε. Δοκιμάστε ξανά με το ίδιο κείμενο.", "Επιτρέψτε την πρόσβαση στο μικρόφωνο στην εφαρμογή ή στο πρόγραμμα περιήγησης. Η εγγραφή δεν έχει ακόμη ξεκινήσει."],
  ar: ["جارٍ تحويل الصوت إلى نص…", "التحقق من حالة التحويل", "تحويل التسجيل إلى نص", "النص المستخرج", "إعادة الإرسال", "التعليمات", "تعذّر الإرسال. حاول مجددًا بالنص نفسه.", "اسمح بالوصول إلى الميكروفون في التطبيق أو المتصفح. التسجيل لم يبدأ بعد."],
  th: ["กำลังถอดเสียง…", "ตรวจสถานะการถอดเสียง", "ถอดเสียงจากไฟล์บันทึก", "ข้อความถอดเสียง", "ลองส่งอีกครั้ง", "คำสั่ง", "ส่งไม่สำเร็จ ลองส่งข้อความเดิมอีกครั้ง", "อนุญาตให้แอปหรือเบราว์เซอร์ใช้ไมโครโฟน การอัดเสียงยังไม่เริ่ม"],
  tr: ["Yazıya dökülüyor…", "Yazıya dökme durumunu kontrol et", "Kaydı yazıya dök", "Yazıya dökülen metin", "Tekrar gönder", "Komut", "Gönderilemedi. Aynı metinle tekrar deneyin.", "Uygulamada veya tarayıcıda mikrofon erişimine izin verin. Kayıt henüz başlamadı."],
  hy: ["Փոխարկվում է տեքստի…", "Ստուգել փոխարկման վիճակը", "Փոխարկել ձայնագրությունը տեքստի", "Ձայնագրության տեքստը", "Կրկին ուղարկել", "Հրահանգ", "Չհաջողվեց ուղարկել։ Նորից փորձեք նույն տեքստով։", "Թույլատրեք խոսափողի օգտագործումը հավելվածում կամ դիտարկիչում։ Ձայնագրությունը դեռ չի սկսվել։"],
  ha: ["Ana mayar da murya zuwa rubutu…", "Duba matsayin rubutawa", "Mayar da rikodi zuwa rubutu", "Rubutun rikodi", "Sake aikawa", "Umarni", "An kasa aikawa. Sake gwadawa da rubutun nan.", "Ba manhajar ko burauzar izinin amfani da makirufo. Ba a fara rikodi ba tukuna."],
  kk: ["Дауыс мәтінге айналып жатыр…", "Мәтінге айналдыру күйін тексеру", "Дауыс жазбасын мәтінге айналдыру", "Танылған мәтін", "Қайта жіберу", "Пәрмен", "Жіберілмеді. Сол мәтінді қайта жіберіп көріңіз.", "Қолданбада немесе браузерде микрофонға рұқсат беріңіз. Жазу әлі басталған жоқ."],
};
