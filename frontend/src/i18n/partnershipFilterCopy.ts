import type { Language } from './LanguageContext.logic';

type PipelineStage =
  | 'all' | 'unprocessed' | 'in_progress' | 'contacted' | 'second_message_sent'
  | 'replied' | 'converted' | 'postponed' | 'not_relevant';

export type PartnershipLeadView =
  | 'all' | 'deferred' | 'overdue_return' | 'no_parse' | 'ready_for_letter' | 'errors'
  | 'last_geo_search' | 'requires_action' | 'ready_next_step' | 'parsed' | 'with_contacts' | 'best_source';

const stages: readonly PipelineStage[] = [
  'all', 'unprocessed', 'in_progress', 'contacted', 'second_message_sent',
  'replied', 'converted', 'postponed', 'not_relevant',
];

export const partnershipLeadViews: readonly PartnershipLeadView[] = [
  'all', 'deferred', 'overdue_return', 'no_parse', 'ready_for_letter', 'errors',
  'last_geo_search', 'requires_action', 'ready_next_step', 'parsed', 'with_contacts', 'best_source',
];

const copy: Record<Language, readonly [
  stages: readonly [string, string, string, string, string, string, string, string, string],
  views: readonly [string, string, string, string, string, string, string, string, string, string, string, string],
  manual: string,
]> = {
  ru: [
    ['Все этапы','Кандидат','В работе','Первое письмо отправлено','Предложение отправлено','Есть ответ','Партнёр','Отложен','Неактуален'],
    ['Все кандидаты','Отложенные','Просрочено к возврату','Данные ещё не собраны','Готовы к письму','Ошибки','Последний поиск на картах','Требуют действия','Готовы к следующему шагу','Данные собраны','С контактами','Лучший источник недели'],
    'Вручную',
  ],
  en: [
    ['All stages','Candidate','In progress','First message sent','Proposal sent','Replied','Partner','Deferred','No longer relevant'],
    ['All candidates','Deferred','Overdue for follow-up','Data not yet collected','Ready for a message','Errors','Last map search','Needs action','Ready for the next step','Data collected','With contact details','Top source this week'],
    'Manual',
  ],
  es: [
    ['Todas las etapas','Candidato','En curso','Primer mensaje enviado','Propuesta enviada','Ha respondido','Socio','Aplazado','Ya no es relevante'],
    ['Todos los candidatos','Aplazados','Seguimiento pendiente fuera de plazo','Datos aún sin recopilar','Listos para un mensaje','Errores','Última búsqueda en mapas','Requieren una acción','Listos para el siguiente paso','Datos recopilados','Con datos de contacto','Mejor fuente de la semana'],
    'Manual',
  ],
  fr: [
    ['Toutes les étapes','Candidat','En cours','Premier message envoyé','Proposition envoyée','A répondu','Partenaire','Reporté','Plus pertinent'],
    ['Tous les candidats','Reportés','Relance en retard','Données à collecter','Prêts à recevoir un message','Erreurs','Dernière recherche sur les cartes','Action requise','Prêts pour la prochaine étape','Données collectées','Avec coordonnées','Meilleure source de la semaine'],
    'Manuel',
  ],
  de: [
    ['Alle Phasen','Kandidat','In Bearbeitung','Erste Nachricht gesendet','Angebot gesendet','Antwort erhalten','Partner','Zurückgestellt','Nicht mehr relevant'],
    ['Alle Kandidaten','Zurückgestellt','Wiedervorlage überfällig','Daten noch nicht erfasst','Bereit für eine Nachricht','Fehler','Letzte Kartensuche','Handlungsbedarf','Bereit für den nächsten Schritt','Daten erfasst','Mit Kontaktdaten','Beste Quelle dieser Woche'],
    'Manuell',
  ],
  el: [
    ['Όλα τα στάδια','Υποψήφιος','Σε εξέλιξη','Στάλθηκε το πρώτο μήνυμα','Στάλθηκε πρόταση','Απάντησε','Συνεργάτης','Σε αναβολή','Δεν είναι πλέον σχετικό'],
    ['Όλοι οι υποψήφιοι','Σε αναβολή','Εκπρόθεσμη επανεπικοινωνία','Δεν έχουν συλλεχθεί στοιχεία','Έτοιμοι για μήνυμα','Σφάλματα','Τελευταία αναζήτηση στους χάρτες','Χρειάζεται ενέργεια','Έτοιμοι για το επόμενο βήμα','Συλλέχθηκαν στοιχεία','Με στοιχεία επικοινωνίας','Καλύτερη πηγή της εβδομάδας'],
    'Χειροκίνητα',
  ],
  tr: [
    ['Tüm aşamalar','Aday','İşlemde','İlk mesaj gönderildi','Teklif gönderildi','Yanıt geldi','İş ortağı','Ertelendi','Artık uygun değil'],
    ['Tüm adaylar','Ertelenenler','Takip tarihi geçti','Veri henüz toplanmadı','Mesaj göndermeye hazır','Hatalar','Son harita araması','İşlem gerekiyor','Sonraki adıma hazır','Veri toplandı','İletişim bilgisi olanlar','Haftanın en iyi kaynağı'],
    'Elle',
  ],
  ar: [
    ['كل المراحل','مرشّح','قيد العمل','أُرسلت الرسالة الأولى','أُرسل العرض','وصل رد','شريك','مؤجل','لم يعد مناسبًا'],
    ['كل المرشحين','المؤجلون','تأخرت المتابعة','لم تُجمع البيانات بعد','جاهزون لتلقّي رسالة','أخطاء','آخر بحث على الخرائط','يتطلب إجراءً','جاهزون للخطوة التالية','جُمعت البيانات','مع بيانات اتصال','أفضل مصدر هذا الأسبوع'],
    'يدويًا',
  ],
  th: [
    ['ทุกขั้นตอน','ผู้ที่อยู่ระหว่างพิจารณา','กำลังดำเนินการ','ส่งข้อความแรกแล้ว','ส่งข้อเสนอแล้ว','ตอบกลับแล้ว','พาร์ตเนอร์','เลื่อนไว้','ไม่ตรงเงื่อนไขแล้ว'],
    ['รายชื่อทั้งหมด','เลื่อนไว้','เลยกำหนดติดตาม','ยังไม่ได้เก็บข้อมูล','พร้อมส่งข้อความ','ข้อผิดพลาด','การค้นหาบนแผนที่ล่าสุด','ต้องดำเนินการ','พร้อมสำหรับขั้นต่อไป','เก็บข้อมูลแล้ว','มีข้อมูลติดต่อ','แหล่งข้อมูลที่ดีที่สุดสัปดาห์นี้'],
    'ดำเนินการเอง',
  ],
  hy: [
    ['Բոլոր փուլերը','Թեկնածու','Ընթացքի մեջ է','Առաջին հաղորդագրությունն ուղարկվել է','Առաջարկն ուղարկվել է','Պատասխանել է','Գործընկեր','Հետաձգված է','Այլևս արդիական չէ'],
    ['Բոլոր թեկնածուները','Հետաձգվածները','Կրկին կապվելու ժամկետն անցել է','Տվյալները դեռ չեն հավաքվել','Պատրաստ են հաղորդագրության','Սխալներ','Վերջին որոնումը քարտեզում','Գործողություն է պահանջվում','Պատրաստ են հաջորդ քայլին','Տվյալները հավաքված են','Կոնտակտային տվյալներով','Շաբաթվա լավագույն աղբյուրը'],
    'Ձեռքով',
  ],
  ha: [
    ['Duk matakai','Ɗan takara','Ana aiki','An aika saƙon farko','An aika tayin','Ya amsa','Abokin hulɗa','An ɗage','Bai dace ba yanzu'],
    ['Duk ’yan takara','Waɗanda aka ɗage','Lokacin sake tuntuɓa ya wuce','Ba a tattara bayanai ba tukuna','A shirye don karɓar saƙo','Kurakurai','Binciken ƙarshe a taswira','Ana buƙatar ɗaukar mataki','A shirye don mataki na gaba','An tattara bayanai','Masu bayanan tuntuɓa','Mafi kyawun tushe a makon nan'],
    'Da hannu',
  ],
  kk: [
    ['Барлық кезең','Үміткер','Жұмыс жүріп жатыр','Алғашқы хат жіберілді','Ұсыныс жіберілді','Жауап бар','Серіктес','Кейінге қалдырылды','Енді өзекті емес'],
    ['Барлық үміткер','Кейінге қалдырылғандар','Қайта байланысу мерзімі өтті','Деректер әлі жиналмаған','Хат жіберуге дайын','Қателер','Карталардағы соңғы іздеу','Әрекет қажет','Келесі қадамға дайын','Деректер жиналды','Байланыс деректері бар','Аптаның үздік дереккөзі'],
    'Қолмен',
  ],
};

export type PartnershipPilotCohort = 'all' | 'pilot' | 'backlog' | 'watchlist';
export const partnershipPilotCohorts: readonly PartnershipPilotCohort[] = ['all', 'pilot', 'backlog', 'watchlist'];

const cohortCopy: Record<Language, readonly [string, string, string, string]> = {
  ru: ['Все группы','Пилотная группа','Позже','Наблюдение'],
  en: ['All groups','Pilot group','Later','Watchlist'],
  es: ['Todos los grupos','Grupo piloto','Para más adelante','En observación'],
  fr: ['Tous les groupes','Groupe pilote','Pour plus tard','À surveiller'],
  de: ['Alle Gruppen','Pilotgruppe','Für später','Beobachtungsliste'],
  el: ['Όλες οι ομάδες','Πιλοτική ομάδα','Για αργότερα','Υπό παρακολούθηση'],
  tr: ['Tüm gruplar','Pilot grup','Daha sonra','İzleme listesi'],
  ar: ['كل المجموعات','المجموعة التجريبية','لاحقًا','قائمة المتابعة'],
  th: ['ทุกกลุ่ม','กลุ่มทดลอง','ไว้ทีหลัง','รายการเฝ้าดู'],
  hy: ['Բոլոր խմբերը','Փորձնական խումբ','Ավելի ուշ','Դիտարկման ցանկ'],
  ha: ['Duk ƙungiyoyi','Ƙungiyar gwaji','Daga baya','Jerin sa ido'],
  kk: ['Барлық топ','Пилоттық топ','Кейін','Бақылау тізімі'],
};

export function partnershipFilterOptions(language: Language) {
  const [stageLabels, viewLabels, manual] = copy[language];
  const stageOptions = stages.map((value, index) => ({ value, label: stageLabels[index] }));
  return {
    stageOptions,
    pilotCohortOptions: partnershipPilotCohorts.map((value, index) => ({ value, label: cohortCopy[language][index] })),
    bulkStageOptions: stageOptions.slice(2),
    leadViewOptions: partnershipLeadViews.map((value, index) => ({ value, label: viewLabels[index] })),
    channelOptions: [
      { value: 'telegram', label: 'Telegram' },
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'email', label: 'Email' },
      { value: 'manual', label: manual },
    ],
  };
}

export const partnershipPipelineFilterCopy: Record<Language, readonly [
  title: string, hint: string, search: string, stage: string, group: string, filter: string,
  refresh: string, active: string, deferred: string,
]> = {
  ru: ['Отбор партнёров','Выберите подходящие компании, укажите канал связи и подготовьте письмо.','Поиск по названию или ссылке','Этап','Группа','Фильтр','Обновить','В работе','Отложенные'],
  en: ['Shortlist partners','Choose suitable businesses, select a contact channel, and draft a message.','Search by name or link','Stage','Group','Filter','Refresh','In progress','Deferred'],
  es: ['Seleccionar socios','Elige las empresas adecuadas, selecciona un canal de contacto y prepara un mensaje.','Buscar por nombre o enlace','Etapa','Grupo','Filtro','Actualizar','En curso','Aplazados'],
  fr: ['Présélection des partenaires','Choisissez les entreprises qui vous intéressent, sélectionnez un canal de contact et préparez un message.','Rechercher par nom ou lien','Étape','Groupe','Filtre','Actualiser','En cours','Reportés'],
  de: ['Partner auswählen','Wählen Sie passende Unternehmen und einen Kontaktkanal aus und entwerfen Sie eine Nachricht.','Nach Name oder Link suchen','Phase','Gruppe','Filter','Aktualisieren','In Bearbeitung','Zurückgestellt'],
  el: ['Επιλογή συνεργατών','Επιλέξτε επιχειρήσεις, ορίστε τρόπο επικοινωνίας και ετοιμάστε μήνυμα.','Αναζήτηση βάσει ονόματος ή συνδέσμου','Στάδιο','Ομάδα','Φίλτρο','Ανανέωση','Σε εξέλιξη','Σε αναβολή'],
  tr: ['İş ortağı seçimi','Uygun işletmeleri ve iletişim kanalını seçin, ardından bir mesaj hazırlayın.','Ada veya bağlantıya göre ara','Aşama','Grup','Filtre','Yenile','İşlemde','Ertelenenler'],
  ar: ['اختيار الشركاء','اختر الأنشطة المناسبة وحدد قناة التواصل وجهّز رسالة.','البحث بالاسم أو الرابط','المرحلة','المجموعة','عامل التصفية','تحديث','قيد العمل','المؤجلون'],
  th: ['คัดเลือกพาร์ตเนอร์','เลือกธุรกิจที่เหมาะสม เลือกช่องทางติดต่อ แล้วร่างข้อความ','ค้นหาด้วยชื่อหรือลิงก์','ขั้นตอน','กลุ่ม','ตัวกรอง','รีเฟรช','กำลังดำเนินการ','เลื่อนไว้'],
  hy: ['Գործընկերների ընտրություն','Ընտրեք համապատասխան բիզնեսներն ու կապի ալիքը, ապա պատրաստեք հաղորդագրություն։','Որոնել անունով կամ հղումով','Փուլ','Խումբ','Զտիչ','Թարմացնել','Ընթացքի մեջ է','Հետաձգվածները'],
  ha: ['Zaɓin abokan hulɗa','Ku zaɓi kamfanonin da suka dace da hanyar tuntuɓa, sannan ku shirya saƙo.','Bincika da suna ko mahaɗi','Mataki','Rukuni','Tacewa','Sabunta','Ana aiki','Waɗanda aka ɗage'],
  kk: ['Серіктестерді іріктеу','Лайық компанияларды және байланыс арнасын таңдап, хабарлама дайындаңыз.','Атауы немесе сілтемесі бойынша іздеу','Кезең','Топ','Сүзгі','Жаңарту','Жұмыс жүріп жатыр','Кейінге қалдырылғандар'],
};
