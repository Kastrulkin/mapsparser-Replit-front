import type { Language } from './LanguageContext.logic';

export const partnershipSearchSummaryCopy: Record<Language, readonly [
  overview: readonly [total: string, active: string, deferred: string, returnOverdue: string, bestFilter: string],
  search: readonly [heading: string, hint: string, source: string, topSource: string],
  metrics: readonly [total: string, read: string, enriched: string, contacts: string, ready: string, audited: string, matched: string, drafted: string, approved: string, queued: string, sent: string, interested: string],
  actions: readonly [enrich: string, pilot: string, quickFlow: string, prepareQueue: string, clear: string],
]> = {
  ru: [
    ['Всего','В работе','Отложены','Вернуть просроченные','Фильтр по лучшему источнику недели'],
    ['Последний поиск на картах · найдено {count}','Для этих компаний можно собрать контакты, проверить карточки, подобрать предложение и подготовить письма.','Источник','Лучший источник недели'],
    ['Всего','Данные собраны','Данные дополнены','С контактами','Готовы к письму','Проверены','Предложение подобрано','Письмо готово','Письмо утверждено','В очереди','Отправлено','Есть интерес'],
    ['Дополнить контакты','В пилотную группу','Быстрый сценарий','Подготовить очередь','Сбросить фильтр'],
  ],
  en: [
    ['Total','In progress','Deferred','Return overdue companies','Filter by this week’s top source'],
    ['Last map search · {count} found','For these companies, you can find contact details, audit their listings, match an offer, and draft messages.','Source','This week’s top source'],
    ['Total','Data collected','Data enriched','With contact details','Ready for a message','Audited','Offer matched','Message drafted','Message approved','Queued','Sent','Interested'],
    ['Enrich contacts','Move to pilot group','Quick workflow','Prepare queue','Clear filter'],
  ],
  es: [
    ['Total','En curso','Aplazadas','Recuperar las empresas atrasadas','Filtro por la mejor fuente de la semana'],
    ['Última búsqueda en mapas · {count} resultados','Para estas empresas puedes buscar datos de contacto, revisar sus fichas, elegir una oferta y preparar mensajes.','Fuente','Mejor fuente de la semana'],
    ['Total','Datos recopilados','Datos ampliados','Con datos de contacto','Listas para un mensaje','Revisadas','Oferta seleccionada','Mensaje preparado','Mensaje aprobado','En cola','Enviado','Con interés'],
    ['Completar datos de contacto','Mover al grupo piloto','Flujo rápido','Preparar la cola','Borrar filtro'],
  ],
  fr: [
    ['Total','En cours','Reportées','Réactiver les entreprises en retard','Filtre sur la meilleure source de la semaine'],
    ['Dernière recherche sur les cartes · {count} résultats','Pour ces entreprises, vous pouvez trouver les coordonnées, vérifier les fiches, choisir une offre et préparer les messages.','Source','Meilleure source de la semaine'],
    ['Total','Données collectées','Données complétées','Avec coordonnées','Prêtes pour un message','Fiches vérifiées','Offre sélectionnée','Message préparé','Message approuvé','En file d’attente','Envoyé','Intérêt manifesté'],
    ['Compléter les coordonnées','Ajouter au groupe pilote','Parcours rapide','Préparer la file d’attente','Effacer le filtre'],
  ],
  de: [
    ['Gesamt','In Bearbeitung','Zurückgestellt','Überfällige Unternehmen zurückholen','Filter für die beste Quelle dieser Woche'],
    ['Letzte Kartensuche · {count} Ergebnisse','Für diese Unternehmen können Sie Kontaktdaten ergänzen, Einträge prüfen, ein Angebot auswählen und Nachrichten vorbereiten.','Quelle','Beste Quelle dieser Woche'],
    ['Gesamt','Daten erfasst','Daten ergänzt','Mit Kontaktdaten','Bereit für eine Nachricht','Einträge geprüft','Angebot ausgewählt','Nachricht vorbereitet','Nachricht freigegeben','In der Warteschlange','Gesendet','Interesse gezeigt'],
    ['Kontaktdaten ergänzen','Zur Pilotgruppe hinzufügen','Schnellablauf','Warteschlange vorbereiten','Filter zurücksetzen'],
  ],
  el: [
    ['Σύνολο','Σε εξέλιξη','Σε αναβολή','Επαναφορά εκπρόθεσμων επιχειρήσεων','Φίλτρο καλύτερης πηγής της εβδομάδας'],
    ['Τελευταία αναζήτηση στους χάρτες · {count} αποτελέσματα','Για αυτές τις επιχειρήσεις μπορείτε να βρείτε στοιχεία επικοινωνίας, να ελέγξετε καταχωρίσεις, να επιλέξετε προσφορά και να ετοιμάσετε μηνύματα.','Πηγή','Καλύτερη πηγή της εβδομάδας'],
    ['Σύνολο','Συλλέχθηκαν στοιχεία','Συμπληρώθηκαν στοιχεία','Με στοιχεία επικοινωνίας','Έτοιμες για μήνυμα','Ελέγχθηκαν','Επιλέχθηκε προσφορά','Ετοιμάστηκε μήνυμα','Εγκρίθηκε μήνυμα','Σε αναμονή','Στάλθηκε','Υπάρχει ενδιαφέρον'],
    ['Συμπλήρωση στοιχείων επικοινωνίας','Μεταφορά στην πιλοτική ομάδα','Γρήγορη διαδικασία','Προετοιμασία ουράς','Εκκαθάριση φίλτρου'],
  ],
  tr: [
    ['Toplam','İşlemde','Ertelenenler','Takip tarihi geçenleri geri al','Haftanın en iyi kaynağı filtresi'],
    ['Son harita araması · {count} sonuç','Bu işletmeler için iletişim bilgilerini tamamlayabilir, kayıtları inceleyebilir, uygun teklif seçebilir ve mesaj hazırlayabilirsiniz.','Kaynak','Haftanın en iyi kaynağı'],
    ['Toplam','Veri toplandı','Veri tamamlandı','İletişim bilgisi var','Mesaja hazır','Kayıt incelendi','Teklif seçildi','Mesaj hazırlandı','Mesaj onaylandı','Sırada','Gönderildi','İlgi gösterdi'],
    ['İletişim bilgilerini tamamla','Pilot gruba taşı','Hızlı iş akışı','Sırayı hazırla','Filtreyi temizle'],
  ],
  ar: [
    ['الإجمالي','قيد العمل','المؤجلة','إعادة الأنشطة المتأخرة','تصفية حسب أفضل مصدر هذا الأسبوع'],
    ['آخر بحث على الخرائط · {count} نتيجة','يمكنك العثور على بيانات التواصل لهذه الأنشطة ومراجعة بطاقاتها واختيار عرض مناسب وإعداد الرسائل.','المصدر','أفضل مصدر هذا الأسبوع'],
    ['الإجمالي','جُمعت البيانات','استُكملت البيانات','مع بيانات اتصال','جاهزة لإعداد رسالة','تمت المراجعة','اختير العرض','أُعدت مسودة الرسالة','اعتُمدت الرسالة','في قائمة الانتظار','أُرسلت','أبدت اهتمامًا'],
    ['استكمال بيانات الاتصال','نقل إلى المجموعة التجريبية','سير عمل سريع','إعداد قائمة الانتظار','مسح عامل التصفية'],
  ],
  th: [
    ['ทั้งหมด','กำลังดำเนินการ','เลื่อนไว้','นำธุรกิจที่เลยกำหนดกลับมา','ตัวกรองตามแหล่งข้อมูลที่ดีที่สุดสัปดาห์นี้'],
    ['การค้นหาบนแผนที่ล่าสุด · พบ {count} รายการ','สำหรับธุรกิจเหล่านี้ คุณค้นหาข้อมูลติดต่อ ตรวจหน้าธุรกิจ เลือกข้อเสนอ และร่างข้อความได้','แหล่งที่มา','แหล่งข้อมูลที่ดีที่สุดสัปดาห์นี้'],
    ['ทั้งหมด','เก็บข้อมูลแล้ว','เติมข้อมูลแล้ว','มีข้อมูลติดต่อ','พร้อมร่างข้อความ','ตรวจสอบแล้ว','เลือกข้อเสนอแล้ว','ร่างข้อความแล้ว','อนุมัติข้อความแล้ว','อยู่ในคิว','ส่งแล้ว','แสดงความสนใจ'],
    ['เติมข้อมูลติดต่อ','ย้ายไปกลุ่มทดลอง','ขั้นตอนด่วน','เตรียมคิว','ล้างตัวกรอง'],
  ],
  hy: [
    ['Ընդամենը','Ընթացքի մեջ է','Հետաձգված','Վերադարձնել ժամկետանց բիզնեսները','Զտիչ ըստ շաբաթվա լավագույն աղբյուրի'],
    ['Վերջին որոնումը քարտեզում · գտնվել է {count} արդյունք','Այս բիզնեսների համար կարող եք գտնել կոնտակտները, ստուգել էջերը, ընտրել առաջարկ և պատրաստել հաղորդագրություններ։','Աղբյուր','Շաբաթվա լավագույն աղբյուր'],
    ['Ընդամենը','Տվյալները հավաքված են','Տվյալները լրացված են','Կոնտակտներով','Պատրաստ են հաղորդագրության','Էջերը ստուգված են','Առաջարկն ընտրված է','Հաղորդագրությունը պատրաստ է','Հաղորդագրությունը հաստատված է','Հերթում է','Ուղարկված է','Հետաքրքրված են'],
    ['Լրացնել կոնտակտները','Տեղափոխել փորձնական խումբ','Արագ աշխատանքային ընթացք','Պատրաստել հերթը','Մաքրել զտիչը'],
  ],
  ha: [
    ['Jimilla','Ana aiki','An ɗage','Mayar da kamfanonin da lokacinsu ya wuce','Tacewar mafi kyawun tushe a makon nan'],
    ['Binciken ƙarshe a taswira · an samu {count}','Ga waɗannan kamfanoni, za ku iya nemo bayanan tuntuɓa, duba shafukansu, zaɓar tayin da ya dace, da shirya saƙonni.','Tushe','Mafi kyawun tushe a makon nan'],
    ['Jimilla','An tattara bayanai','An ƙara bayanai','Masu bayanan tuntuɓa','A shirye don saƙo','An duba shafuka','An zaɓi tayi','An shirya saƙo','An amince da saƙo','A cikin jerin jira','An aika','Sun nuna sha’awa'],
    ['Cika bayanan tuntuɓa','Matsar zuwa ƙungiyar gwaji','Tsarin aiki mai sauri','Shirya jerin jira','Share tacewa'],
  ],
  kk: [
    ['Барлығы','Жұмыс жүріп жатыр','Кейінге қалдырылғандар','Мерзімі өткен компанияларды қайтару','Аптаның үздік дереккөзі бойынша сүзгі'],
    ['Карталардағы соңғы іздеу · {count} нәтиже','Бұл компаниялардың байланыс деректерін жинап, карточкаларын тексеруге, ұсыныс таңдауға және хат дайындауға болады.','Дереккөз','Аптаның үздік дереккөзі'],
    ['Барлығы','Деректер жиналды','Деректер толықтырылды','Байланыс деректері бар','Хатқа дайын','Карточка тексерілді','Ұсыныс таңдалды','Хат дайын','Хат мақұлданды','Кезекте','Жіберілді','Қызығушылық танытты'],
    ['Байланыс деректерін толықтыру','Пилоттық топқа ауыстыру','Жылдам жұмыс реті','Кезекті дайындау','Сүзгіні тазалау'],
  ],
};
