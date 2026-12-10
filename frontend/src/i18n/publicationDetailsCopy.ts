import type { Language } from './LanguageContext.logic';

export const publicationDetailsCopy: Record<Language, readonly [
  details: string, type: string, currentType: string, news: string, service: string, faq: string,
  story: string, caseStudy: string, date: string, channelTexts: string, channels: string, destination: string,
]> = {
  ru: ['Детали', 'Тип публикации', 'Текущий тип', 'Обычная новость', 'Об услуге', 'Вопрос и ответ', 'Реальная история', 'Реальный кейс', 'Дата', 'Тексты для каналов', 'Каналы', 'Куда должна выйти публикация'],
  en: ['Details', 'Post type', 'Current type', 'News update', 'About a service', 'Q&A', 'True story', 'Case study', 'Date', 'Text by channel', 'Channels', 'Where to publish'],
  es: ['Detalles', 'Tipo de publicación', 'Tipo actual', 'Novedad', 'Sobre un servicio', 'Pregunta y respuesta', 'Historia real', 'Caso práctico', 'Fecha', 'Textos por canal', 'Canales', 'Dónde publicar'],
  fr: ['Détails', 'Type de publication', 'Type actuel', 'Actualité', 'Présentation d’une prestation', 'Question et réponse', 'Histoire vraie', 'Étude de cas', 'Date', 'Textes par canal', 'Canaux', 'Où publier'],
  de: ['Details', 'Beitragsart', 'Aktuelle Beitragsart', 'Neuigkeit', 'Über eine Leistung', 'Frage und Antwort', 'Wahre Geschichte', 'Fallbeispiel', 'Datum', 'Texte je Kanal', 'Kanäle', 'Wo veröffentlichen?'],
  el: ['Λεπτομέρειες', 'Τύπος δημοσίευσης', 'Τρέχων τύπος', 'Νέα', 'Παρουσίαση υπηρεσίας', 'Ερώτηση και απάντηση', 'Αληθινή ιστορία', 'Μελέτη περίπτωσης', 'Ημερομηνία', 'Κείμενα ανά κανάλι', 'Κανάλια', 'Πού να δημοσιευτεί'],
  tr: ['Ayrıntılar', 'Gönderi türü', 'Mevcut tür', 'Haber', 'Hizmet tanıtımı', 'Soru ve cevap', 'Gerçek hikâye', 'Vaka çalışması', 'Tarih', 'Kanallara göre metinler', 'Kanallar', 'Nerede yayımlansın?'],
  ar: ['التفاصيل', 'نوع المنشور', 'النوع الحالي', 'خبر', 'عن خدمة', 'سؤال وجواب', 'قصة حقيقية', 'دراسة حالة', 'التاريخ', 'النصوص حسب القناة', 'القنوات', 'أين تريد النشر؟'],
  th: ['รายละเอียด', 'ประเภทโพสต์', 'ประเภทปัจจุบัน', 'ข่าวสาร', 'แนะนำบริการ', 'ถาม-ตอบ', 'เรื่องจริง', 'กรณีศึกษา', 'วันที่', 'ข้อความแยกตามช่องทาง', 'ช่องทาง', 'เผยแพร่ที่ไหน'],
  hy: ['Մանրամասներ', 'Հրապարակման տեսակը', 'Ընթացիկ տեսակը', 'Նորություն', 'Ծառայության մասին', 'Հարց ու պատասխան', 'Իրական պատմություն', 'Դեպքի ուսումնասիրություն', 'Ամսաթիվ', 'Տեքստերն ըստ ալիքի', 'Ալիքներ', 'Որտե՞ղ հրապարակել'],
  ha: ['Cikakkun bayanai', 'Nau’in wallafa', 'Nau’in yanzu', 'Sabon labari', 'Game da hidima', 'Tambaya da amsa', 'Labari na gaskiya', 'Misali daga aiki', 'Kwanan wata', 'Rubutu bisa tasha', 'Tashoshi', 'Inda za a wallafa'],
  kk: ['Мәліметтер', 'Жазба түрі', 'Ағымдағы түрі', 'Жаңалық', 'Қызмет туралы', 'Сұрақ-жауап', 'Шынайы оқиға', 'Тәжірибеден мысал', 'Күні', 'Арналар бойынша мәтіндер', 'Арналар', 'Қайда жариялау керек?'],
};

export const publicationChannelSummary: Record<Language, readonly [
  confirm: string, rewrite: string, review: string, ready: string, planned: string, selected: string, choose: string,
]> = {
  ru: ['Проверить отправку', 'Нужно переписать', 'Нужно проверить', 'Текст готов', 'Каналы в плане', 'Выбрано', 'Выберите каналы'],
  en: ['Check publishing status', 'Needs rewriting', 'Needs review', 'Text ready', 'Channels in plan', 'Selected', 'Choose channels'],
  es: ['Comprobar el envío', 'Por reescribir', 'Por revisar', 'Texto listo', 'Canales en el plan', 'Seleccionados', 'Elige los canales'],
  fr: ['Vérifier l’envoi', 'À réécrire', 'À vérifier', 'Texte prêt', 'Canaux dans le plan', 'Sélectionnés', 'Choisissez les canaux'],
  de: ['Veröffentlichungsstatus prüfen', 'Zu überarbeiten', 'Zu prüfen', 'Text fertig', 'Kanäle im Plan', 'Ausgewählt', 'Kanäle auswählen'],
  el: ['Έλεγχος αποστολής', 'Χρειάζεται ξαναγράψιμο', 'Χρειάζεται έλεγχο', 'Κείμενο έτοιμο', 'Κανάλια στο πλάνο', 'Επιλεγμένα', 'Επιλέξτε κανάλια'],
  tr: ['Gönderim durumunu kontrol et', 'Yeniden yazılmalı', 'İnceleme gerekiyor', 'Metin hazır', 'Plandaki kanallar', 'Seçilenler', 'Kanalları seçin'],
  ar: ['تحقّق من حالة النشر', 'بحاجة إلى إعادة كتابة', 'بحاجة إلى مراجعة', 'النص جاهز', 'القنوات في الخطة', 'القنوات المحددة', 'اختر القنوات'],
  th: ['ตรวจสอบสถานะการส่ง', 'ต้องเขียนใหม่', 'รอตรวจสอบ', 'ข้อความพร้อมแล้ว', 'ช่องทางในแผน', 'เลือกแล้ว', 'เลือกช่องทาง'],
  hy: ['Ստուգել ուղարկման արդյունքը', 'Պետք է վերաշարադրել', 'Պետք է ստուգել', 'Տեքստը պատրաստ է', 'Պլանի ալիքներ', 'Ընտրված է', 'Ընտրեք ալիքները'],
  ha: ['Duba matsayin wallafawa', 'A sake rubutawa', 'A duba', 'Rubutu ya shirya', 'Tashoshin shirin', 'An zaɓa', 'Zaɓi tashoshi'],
  kk: ['Жіберу күйін тексеру', 'Қайта жазу керек', 'Тексеру керек', 'Мәтін дайын', 'Жоспардағы арналар', 'Таңдалды', 'Арналарды таңдаңыз'],
};

export const publicationChannelStatus: Record<Language, readonly [
  published: string, queued: string, manual: string, failed: string, draft: string, outdated: string,
  versionReady: string, blocked: string,
]> = {
  ru: ['Опубликовано', 'Запланировано', 'Нужно разместить', 'Не удалось', 'Черновик', 'Версия устарела', 'Версия готова', 'Нужно проверить настройки'],
  en: ['Published', 'Scheduled', 'Ready for manual posting', 'Publishing failed', 'Draft', 'Version out of date', 'Version ready', 'Check settings'],
  es: ['Publicado', 'Programado', 'Listo para publicar manualmente', 'Error al publicar', 'Borrador', 'Versión desactualizada', 'Versión lista', 'Revisa los ajustes'],
  fr: ['Publié', 'Programmé', 'Prêt pour la publication manuelle', 'Échec de la publication', 'Brouillon', 'Version obsolète', 'Version prête', 'Vérifiez les paramètres'],
  de: ['Veröffentlicht', 'Geplant', 'Bereit zur manuellen Veröffentlichung', 'Veröffentlichung fehlgeschlagen', 'Entwurf', 'Version veraltet', 'Version fertig', 'Einstellungen prüfen'],
  el: ['Δημοσιεύτηκε', 'Προγραμματίστηκε', 'Έτοιμο για μη αυτόματη δημοσίευση', 'Η δημοσίευση απέτυχε', 'Πρόχειρο', 'Η έκδοση είναι παλιά', 'Η έκδοση είναι έτοιμη', 'Ελέγξτε τις ρυθμίσεις'],
  tr: ['Yayımlandı', 'Zamanlandı', 'Elle yayımlamaya hazır', 'Yayımlanamadı', 'Taslak', 'Sürüm güncel değil', 'Sürüm hazır', 'Ayarları kontrol edin'],
  ar: ['تم النشر', 'مجدول', 'جاهز للنشر يدويًا', 'تعذّر النشر', 'مسودة', 'النسخة قديمة', 'النسخة جاهزة', 'تحقّق من الإعدادات'],
  th: ['เผยแพร่แล้ว', 'ตั้งเวลาแล้ว', 'พร้อมเผยแพร่ด้วยตนเอง', 'เผยแพร่ไม่สำเร็จ', 'ฉบับร่าง', 'เวอร์ชันล้าสมัย', 'เวอร์ชันพร้อมแล้ว', 'ตรวจสอบการตั้งค่า'],
  hy: ['Հրապարակվել է', 'Պլանավորված է', 'Պատրաստ է ձեռքով հրապարակման', 'Չհաջողվեց հրապարակել', 'Սևագիր', 'Տարբերակը հնացել է', 'Տարբերակը պատրաստ է', 'Ստուգեք կարգավորումները'],
  ha: ['An wallafa', 'An tsara lokaci', 'A shirye a wallafa da hannu', 'An kasa wallafawa', 'Daftari', 'Sigar ta tsufa', 'Sigar ta shirya', 'Duba saituna'],
  kk: ['Жарияланды', 'Жоспарланды', 'Қолмен жариялауға дайын', 'Жарияланбады', 'Нобай', 'Нұсқа ескірген', 'Нұсқа дайын', 'Параметрлерді тексеріңіз'],
};

export const publicationHandoffCopy: Record<Language, readonly [
  label: string, verify: string, failed: string, sent: string, pending: string,
]> = {
  ru: ['Передача сотруднику', 'Передачу нужно сверить', 'Ошибка передачи', 'Передано сотруднику', 'Не передавалось'],
  en: ['Handoff to staff', 'Check delivery', 'Delivery failed', 'Sent to staff', 'Not sent'],
  es: ['Envío al equipo', 'Comprobar el envío', 'Error en el envío', 'Enviado al equipo', 'Sin enviar'],
  fr: ['Transmission à l’équipe', 'Vérifier l’envoi', 'Échec de l’envoi', 'Transmis à l’équipe', 'Non envoyé'],
  de: ['Übergabe ans Team', 'Zustellung prüfen', 'Zustellung fehlgeschlagen', 'Ans Team gesendet', 'Nicht gesendet'],
  el: ['Παράδοση στην ομάδα', 'Έλεγχος παράδοσης', 'Αποτυχία παράδοσης', 'Στάλθηκε στην ομάδα', 'Δεν στάλθηκε'],
  tr: ['Ekibe iletme', 'Teslimatı kontrol edin', 'İletilemedi', 'Ekibe gönderildi', 'Gönderilmedi'],
  ar: ['التسليم لفريق العمل', 'تحقّق من التسليم', 'تعذّر التسليم', 'أُرسل إلى فريق العمل', 'لم يُرسل'],
  th: ['ส่งต่อให้ทีมงาน', 'ตรวจสอบการส่ง', 'ส่งไม่สำเร็จ', 'ส่งให้ทีมงานแล้ว', 'ยังไม่ได้ส่ง'],
  hy: ['Փոխանցում աշխատակցին', 'Ստուգել առաքումը', 'Չհաջողվեց փոխանցել', 'Ուղարկվել է աշխատակցին', 'Չի ուղարկվել'],
  ha: ['Miƙawa ga ma’aikata', 'Duba isarwa', 'An kasa isarwa', 'An aika wa ma’aikata', 'Ba a aika ba'],
  kk: ['Қызметкерге жіберу', 'Жіберілгенін тексеріңіз', 'Жіберу сәтсіз аяқталды', 'Қызметкерге жіберілді', 'Жіберілмеген'],
};

export const publicationPhotoActionCopy: Record<Language, readonly [add: string, replace: string, choose: string]> = {
  ru: ['Добавить фото', 'Заменить фото', 'Выбрать фото'],
  en: ['Add photo', 'Replace photo', 'Choose photo'],
  es: ['Añadir foto', 'Cambiar foto', 'Elegir foto'],
  fr: ['Ajouter une photo', 'Remplacer la photo', 'Choisir une photo'],
  de: ['Foto hinzufügen', 'Foto ersetzen', 'Foto auswählen'],
  el: ['Προσθήκη φωτογραφίας', 'Αντικατάσταση φωτογραφίας', 'Επιλογή φωτογραφίας'],
  tr: ['Fotoğraf ekle', 'Fotoğrafı değiştir', 'Fotoğraf seç'],
  ar: ['إضافة صورة', 'استبدال الصورة', 'اختيار صورة'],
  th: ['เพิ่มรูป', 'เปลี่ยนรูป', 'เลือกรูป'],
  hy: ['Ավելացնել լուսանկար', 'Փոխարինել լուսանկարը', 'Ընտրել լուսանկար'],
  ha: ['Ƙara hoto', 'Sauya hoto', 'Zaɓi hoto'],
  kk: ['Фото қосу', 'Фотоны ауыстыру', 'Фото таңдау'],
};
