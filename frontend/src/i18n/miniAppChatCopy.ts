import type { Language } from './LanguageContext.logic';

export const miniAppChatCopy: Record<Language, readonly [
  intro: string, done: string, rejected: string, approval: string, reject: string,
  confirm: string, result: string, waiting: string, placeholder: string, send: string,
  emptyTitle: string, emptyHint: string,
]> = {
  ru: ['Напишите задачу своими словами. Ответ появится в чате или в нужном разделе.', 'Готово', 'Отклонено', 'Проверьте действие перед подтверждением.', 'Отклонить', 'Подтвердить', 'Открыть результат', 'Готовлю ответ…', 'Напишите задачу', 'Отправить задачу', 'Что поручить?', 'Например: «Подготовь ответы на негативные отзывы» или «Проверь, когда обновлялась карточка».'],
  en: ['Describe the task in your own words. Find the result here or in the relevant section.', 'Done', 'Declined', 'Review the action before confirming.', 'Decline', 'Confirm', 'View result', 'Preparing a response…', 'Describe a task', 'Send task', 'What can I do for you?', 'Try “Draft replies to negative reviews” or “Check when my listing was last updated”.'],
  es: ['Describe la tarea con tus propias palabras. El resultado aparecerá aquí o en la sección correspondiente.', 'Listo', 'Rechazada', 'Revisa la acción antes de confirmarla.', 'Rechazar', 'Confirmar', 'Ver resultado', 'Preparando una respuesta…', 'Describe una tarea', 'Enviar tarea', '¿En qué puedo ayudarte?', 'Prueba con «Prepara respuestas a las reseñas negativas» o «Comprueba cuándo se actualizó mi ficha».'],
  fr: ['Décrivez votre demande avec vos mots. Le résultat apparaîtra ici ou dans la rubrique concernée.', 'Terminé', 'Refusé', 'Vérifiez l’action avant de la confirmer.', 'Refuser', 'Confirmer', 'Voir le résultat', 'Préparation de la réponse…', 'Décrivez une tâche', 'Envoyer la demande', 'Que puis-je faire pour vous ?', 'Par exemple : « Prépare des réponses aux avis négatifs » ou « Vérifie la dernière mise à jour de ma fiche ».'],
  de: ['Beschreiben Sie die Aufgabe in eigenen Worten. Das Ergebnis erscheint hier oder im passenden Bereich.', 'Erledigt', 'Abgelehnt', 'Prüfen Sie die Aktion, bevor Sie sie bestätigen.', 'Ablehnen', 'Bestätigen', 'Ergebnis ansehen', 'Antwort wird vorbereitet…', 'Aufgabe beschreiben', 'Aufgabe senden', 'Was kann ich für Sie tun?', 'Zum Beispiel: „Entwirf Antworten auf negative Bewertungen“ oder „Prüfe, wann mein Eintrag zuletzt aktualisiert wurde“.'],
  el: ['Περιγράψτε την εργασία με δικά σας λόγια. Το αποτέλεσμα θα εμφανιστεί εδώ ή στη σχετική ενότητα.', 'Ολοκληρώθηκε', 'Απορρίφθηκε', 'Ελέγξτε την ενέργεια πριν την επιβεβαιώσετε.', 'Απόρριψη', 'Επιβεβαίωση', 'Προβολή αποτελέσματος', 'Ετοιμάζω την απάντηση…', 'Περιγράψτε μια εργασία', 'Αποστολή εργασίας', 'Τι μπορώ να κάνω για εσάς;', 'Δοκιμάστε «Ετοίμασε απαντήσεις στις αρνητικές κριτικές» ή «Δες πότε ενημερώθηκε τελευταία η καταχώρισή μου».'],
  tr: ['Görevi kendi sözlerinizle anlatın. Sonucu burada veya ilgili bölümde görebilirsiniz.', 'Tamamlandı', 'Reddedildi', 'Onaylamadan önce işlemi kontrol edin.', 'Reddet', 'Onayla', 'Sonucu gör', 'Yanıt hazırlanıyor…', 'Görevi yazın', 'Görevi gönder', 'Sizin için ne yapabilirim?', 'Örneğin “Olumsuz yorumlara yanıt taslağı hazırla” veya “İşletme profilimin en son ne zaman güncellendiğine bak”.'],
  ar: ['صِف المهمة بكلماتك. ستظهر النتيجة هنا أو في القسم المعني.', 'تمّ', 'رُفض', 'راجع الإجراء قبل تأكيده.', 'رفض', 'تأكيد', 'عرض النتيجة', 'جارٍ إعداد الرد…', 'اكتب المهمة', 'إرسال المهمة', 'كيف يمكنني مساعدتك؟', 'جرّب «أعدّ مسودات للرد على التقييمات السلبية» أو «تحقّق من تاريخ آخر تحديث لملف نشاطي».'],
  th: ['อธิบายงานด้วยคำของคุณเอง ผลลัพธ์จะแสดงที่นี่หรือในส่วนที่เกี่ยวข้อง', 'เสร็จแล้ว', 'ปฏิเสธแล้ว', 'ตรวจสอบการดำเนินการก่อนยืนยัน', 'ปฏิเสธ', 'ยืนยัน', 'ดูผลลัพธ์', 'กำลังเตรียมคำตอบ…', 'พิมพ์งานที่ต้องการ', 'ส่งงาน', 'ให้ช่วยอะไรดี?', 'ลองพิมพ์ “ร่างคำตอบสำหรับรีวิวเชิงลบ” หรือ “ตรวจสอบว่าโปรไฟล์ร้านอัปเดตล่าสุดเมื่อไร”'],
  hy: ['Նկարագրեք առաջադրանքը ձեր բառերով։ Արդյունքը կհայտնվի այստեղ կամ համապատասխան բաժնում։', 'Կատարված է', 'Մերժված է', 'Ստուգեք գործողությունը հաստատելուց առաջ։', 'Մերժել', 'Հաստատել', 'Դիտել արդյունքը', 'Պատրաստում եմ պատասխանը…', 'Նկարագրեք առաջադրանքը', 'Ուղարկել առաջադրանքը', 'Ինչո՞վ օգնեմ։', 'Փորձեք գրել «Պատրաստիր պատասխաններ բացասական կարծիքներին» կամ «Ստուգիր, թե երբ է վերջին անգամ թարմացվել իմ բիզնեսի էջը»։'],
  ha: ['Bayyana aikin da kalmominka. Za ka ga sakamakon a nan ko a sashen da ya dace.', 'An gama', 'An ƙi', 'Duba aikin kafin ka tabbatar.', 'Ƙi', 'Tabbatar', 'Duba sakamakon', 'Ana shirya amsa…', 'Bayyana aikin', 'Aika aikin', 'Me zan taimaka maka da shi?', 'Gwada rubuta “Shirya amsoshi ga munanan ra’ayoyi” ko “Duba lokacin da aka sabunta bayanan kasuwancina na ƙarshe”.'],
  kk: ['Тапсырманы өз сөзіңізбен жазыңыз. Нәтиже осы чатта немесе тиісті бөлімде шығады.', 'Дайын', 'Қабылданбады', 'Растамас бұрын әрекетті тексеріңіз.', 'Қабылдамау', 'Растау', 'Нәтижені көру', 'Жауап дайындап жатырмын…', 'Тапсырманы жазыңыз', 'Тапсырманы жіберу', 'Қалай көмектесейін?', 'Мысалы, «Теріс пікірлерге жауап нобайларын дайында» немесе «Бизнес карточкам соңғы рет қашан жаңартылғанын тексер».'],
};

export const miniAppChatPromptCopy: Record<Language, readonly [
  conversation: string, attachments: string, suggestions: string, reviews: string, listings: string,
]> = {
  ru: ['Переписка', 'Голос и файлы', 'С чего начать', 'Подготовь ответы на отзывы', 'Проверь данные на картах'],
  en: ['Conversation', 'Voice and files', 'Suggested tasks', 'Draft replies to reviews', 'Check my map listings'],
  es: ['Conversación', 'Voz y archivos', 'Tareas sugeridas', 'Prepara respuestas a las reseñas', 'Revisa mis fichas en los mapas'],
  fr: ['Conversation', 'Voix et fichiers', 'Exemples de demandes', 'Prépare des réponses aux avis', 'Vérifie mes fiches sur les cartes'],
  de: ['Unterhaltung', 'Sprache und Dateien', 'Aufgabenvorschläge', 'Entwirf Antworten auf Bewertungen', 'Prüfe meine Karteneinträge'],
  el: ['Συνομιλία', 'Φωνή και αρχεία', 'Προτεινόμενες εργασίες', 'Ετοίμασε απαντήσεις στις κριτικές', 'Έλεγξε τις καταχωρίσεις μου στους χάρτες'],
  tr: ['Sohbet geçmişi', 'Ses ve dosyalar', 'Görev önerileri', 'Yorumlara yanıt taslağı hazırla', 'Haritalardaki işletme bilgilerimi kontrol et'],
  ar: ['المحادثة', 'الصوت والملفات', 'مهام مقترحة', 'أعدّ مسودات للرد على التقييمات', 'راجع بيانات نشاطي على الخرائط'],
  th: ['การสนทนา', 'เสียงและไฟล์', 'งานแนะนำ', 'ร่างคำตอบสำหรับรีวิว', 'ตรวจสอบข้อมูลร้านของฉันบนแผนที่'],
  hy: ['Զրույց', 'Ձայն և ֆայլեր', 'Առաջարկվող առաջադրանքներ', 'Պատրաստիր պատասխանների սևագրեր', 'Ստուգիր բիզնեսիս տվյալները քարտեզներում'],
  ha: ['Tattaunawa', 'Murya da fayiloli', 'Shawarwarin ayyuka', 'Shirya amsoshi ga ra’ayoyi', 'Duba bayanan kasuwancina a taswira'],
  kk: ['Әңгіме', 'Дауыс пен файлдар', 'Ұсынылатын тапсырмалар', 'Пікірлерге жауап нобайларын дайында', 'Карталардағы бизнес деректерімді тексер'],
};
