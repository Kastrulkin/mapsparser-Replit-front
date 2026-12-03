import type { Language } from './LanguageContext.logic';

export const publicationDrawerCopy: Record<Language, readonly [
  unscheduled: string, nextStep: string, showChannels: string, discardTitle: string,
  discardDescription: string, keepEditing: string, discard: string,
]> = {
  ru: ['Отправка пока не запланирована', 'Что нужно сделать', 'Показать каналы', 'Закрыть без сохранения?', 'Изменения публикации ещё не сохранены. Можно вернуться к редактированию или закрыть пост без этих правок.', 'Продолжить редактирование', 'Не сохранять и закрыть'],
  en: ['Publishing hasn’t been scheduled yet', 'What to do next', 'Show channels', 'Close without saving?', 'You have unsaved changes to this post. Keep editing or close the post and discard your changes.', 'Keep editing', 'Discard and close'],
  es: ['El envío aún no está programado', 'Qué hacer ahora', 'Mostrar canales', '¿Cerrar sin guardar?', 'La publicación tiene cambios sin guardar. Puedes seguir editándola o cerrarla y descartar los cambios.', 'Seguir editando', 'Descartar y cerrar'],
  fr: ['L’envoi n’est pas encore programmé', 'Que faire ensuite ?', 'Afficher les canaux', 'Fermer sans enregistrer ?', 'Cette publication contient des modifications non enregistrées. Vous pouvez continuer à la modifier ou la fermer en abandonnant les changements.', 'Continuer à modifier', 'Ignorer et fermer'],
  de: ['Die Veröffentlichung ist noch nicht geplant', 'Nächster Schritt', 'Kanäle anzeigen', 'Ohne Speichern schließen?', 'Dieser Beitrag enthält ungespeicherte Änderungen. Sie können weiterarbeiten oder die Änderungen verwerfen und den Beitrag schließen.', 'Weiter bearbeiten', 'Verwerfen und schließen'],
  el: ['Η δημοσίευση δεν έχει ακόμη προγραμματιστεί', 'Επόμενο βήμα', 'Εμφάνιση καναλιών', 'Κλείσιμο χωρίς αποθήκευση;', 'Υπάρχουν μη αποθηκευμένες αλλαγές. Συνεχίστε την επεξεργασία ή κλείστε τη δημοσίευση και απορρίψτε τις αλλαγές.', 'Συνέχεια επεξεργασίας', 'Απόρριψη και κλείσιμο'],
  tr: ['Gönderim henüz zamanlanmadı', 'Sonraki adım', 'Kanalları göster', 'Kaydetmeden kapatılsın mı?', 'Bu gönderide kaydedilmemiş değişiklikler var. Düzenlemeye devam edebilir veya değişiklikleri silip gönderiyi kapatabilirsiniz.', 'Düzenlemeye devam et', 'Değişiklikleri sil ve kapat'],
  ar: ['لم تتم جدولة النشر بعد', 'الخطوة التالية', 'عرض القنوات', 'هل تريد الإغلاق دون حفظ؟', 'هناك تغييرات غير محفوظة في هذا المنشور. يمكنك متابعة التعديل أو إغلاق المنشور والتخلّي عن التغييرات.', 'متابعة التعديل', 'تجاهل التغييرات والإغلاق'],
  th: ['ยังไม่ได้ตั้งเวลาเผยแพร่', 'สิ่งที่ต้องทำต่อ', 'แสดงช่องทาง', 'ปิดโดยไม่บันทึกหรือไม่', 'โพสต์นี้มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก คุณแก้ไขต่อหรือปิดโพสต์และทิ้งการเปลี่ยนแปลงได้', 'แก้ไขต่อ', 'ทิ้งการเปลี่ยนแปลงและปิด'],
  hy: ['Հրապարակումը դեռ պլանավորված չէ', 'Հաջորդ քայլը', 'Ցույց տալ ալիքները', 'Փակե՞լ առանց պահպանելու։', 'Այս գրառման փոփոխությունները պահպանված չեն։ Կարող եք շարունակել խմբագրումը կամ փակել գրառումը և չպահպանել փոփոխությունները։', 'Շարունակել խմբագրումը', 'Չպահպանել և փակել'],
  ha: ['Ba a tsara lokacin aikawa ba tukuna', 'Mataki na gaba', 'Nuna tashoshi', 'A rufe ba tare da adanawa ba?', 'Akwai canje-canjen da ba a adana ba. Ku ci gaba da gyara ko ku yi watsi da canje-canjen ku rufe wallafar.', 'Ci gaba da gyara', 'Yi watsi da canje-canje kuma rufe'],
  kk: ['Жіберу әлі жоспарланған жоқ', 'Келесі қадам', 'Арналарды көрсету', 'Сақтамай жабу керек пе?', 'Жазбадағы өзгерістер сақталмаған. Өңдеуді жалғастыра аласыз немесе өзгерістерді сақтамай, жазбаны жаба аласыз.', 'Өңдеуді жалғастыру', 'Сақтамай жабу'],
};

export const publicationDetailsPrompt: Record<Language, readonly [title: string, hint: string, action: string]> = {
  ru: ['Нужно добавить детали', 'Ответьте на несколько вопросов, чтобы LocalOS подготовил конкретный текст.', 'Добавить детали'],
  en: ['More details needed', 'Answer a few questions so LocalOS can write a more specific draft.', 'Add details'],
  es: ['Faltan detalles', 'Responde unas preguntas para que LocalOS pueda preparar un borrador más concreto.', 'Añadir detalles'],
  fr: ['Il manque des précisions', 'Répondez à quelques questions pour que LocalOS puisse rédiger un brouillon plus précis.', 'Ajouter des précisions'],
  de: ['Weitere Angaben nötig', 'Beantworten Sie ein paar Fragen, damit LocalOS einen konkreteren Entwurf schreiben kann.', 'Angaben ergänzen'],
  el: ['Λείπουν λεπτομέρειες', 'Απαντήστε σε μερικές ερωτήσεις ώστε το LocalOS να ετοιμάσει πιο συγκεκριμένο κείμενο.', 'Προσθήκη λεπτομερειών'],
  tr: ['Daha fazla ayrıntı gerekli', 'LocalOS’un daha somut bir taslak hazırlaması için birkaç soruyu yanıtlayın.', 'Ayrıntı ekle'],
  ar: ['نحتاج إلى مزيد من التفاصيل', 'أجب عن بضعة أسئلة كي يتمكن LocalOS من كتابة مسودة أكثر تحديدًا.', 'إضافة التفاصيل'],
  th: ['ต้องการรายละเอียดเพิ่มเติม', 'ตอบคำถามสั้น ๆ เพื่อให้ LocalOS เขียนฉบับร่างที่ตรงกับเรื่องของคุณมากขึ้น', 'เพิ่มรายละเอียด'],
  hy: ['Անհրաժեշտ են լրացուցիչ մանրամասներ', 'Պատասխանեք մի քանի հարցի, որպեսզի LocalOS-ը կարողանա ավելի կոնկրետ տեքստ պատրաստել։', 'Ավելացնել մանրամասներ'],
  ha: ['Ana buƙatar ƙarin bayani', 'Amsa wasu tambayoyi domin LocalOS ya rubuta daftari mai cikakken bayani.', 'Ƙara bayani'],
  kk: ['Қосымша мәлімет керек', 'LocalOS нақтырақ мәтін дайындауы үшін бірнеше сұраққа жауап беріңіз.', 'Мәлімет қосу'],
};
