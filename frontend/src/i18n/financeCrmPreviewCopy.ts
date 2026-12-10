import type { Language } from './LanguageContext.logic';

export const financeCrmPreviewCopy: Record<Language, readonly [
  title: string, ready: string, writes: string, checking: string, received: string, recognized: string, row: string,
  appointments: string, payments: string, clients: string, services: string, staff: string, workplaces: string, entries: string,
]> = {
  ru: ['Предпросмотр импорта', 'Готово к подтверждению', 'Данные будут записаны', 'Только проверка', 'Получено из CRM', 'Распознано в LocalOS', 'Строка', 'Записи', 'Оплаты', 'Клиенты', 'Услуги', 'Мастера', 'Рабочие места', 'Доходы и расходы'],
  en: ['Import preview', 'Ready to confirm', 'Data will be saved', 'Check only', 'Received from CRM', 'Recognized by LocalOS', 'Row', 'Appointments', 'Payments', 'Customers', 'Services', 'Staff', 'Workstations', 'Income and expenses'],
  es: ['Vista previa de la importación', 'Lista para confirmar', 'Los datos se guardarán', 'Solo comprobación', 'Recibido del CRM', 'Reconocido por LocalOS', 'Fila', 'Citas', 'Pagos', 'Clientes', 'Servicios', 'Personal', 'Puestos de trabajo', 'Ingresos y gastos'],
  fr: ['Aperçu de l’import', 'Prêt à confirmer', 'Les données seront enregistrées', 'Vérification seule', 'Reçu du CRM', 'Reconnu par LocalOS', 'Ligne', 'Rendez-vous', 'Paiements', 'Clients', 'Prestations', 'Équipe', 'Postes de travail', 'Recettes et dépenses'],
  de: ['Importvorschau', 'Bereit zur Bestätigung', 'Daten werden gespeichert', 'Nur Prüfung', 'Vom CRM erhalten', 'Von LocalOS erkannt', 'Zeile', 'Termine', 'Zahlungen', 'Kunden', 'Leistungen', 'Mitarbeitende', 'Arbeitsplätze', 'Einnahmen und Ausgaben'],
  el: ['Προεπισκόπηση εισαγωγής', 'Έτοιμο για επιβεβαίωση', 'Τα δεδομένα θα αποθηκευτούν', 'Μόνο έλεγχος', 'Λήφθηκαν από το CRM', 'Αναγνωρίστηκαν από το LocalOS', 'Γραμμή', 'Ραντεβού', 'Πληρωμές', 'Πελάτες', 'Υπηρεσίες', 'Προσωπικό', 'Θέσεις εργασίας', 'Έσοδα και έξοδα'],
  tr: ['İçe aktarma önizlemesi', 'Onaya hazır', 'Veriler kaydedilecek', 'Yalnızca kontrol', 'CRM’den alınanlar', 'LocalOS’un tanıdıkları', 'Satır', 'Randevular', 'Ödemeler', 'Müşteriler', 'Hizmetler', 'Çalışanlar', 'Çalışma alanları', 'Gelir ve giderler'],
  ar: ['معاينة الاستيراد', 'جاهز للتأكيد', 'ستُحفظ البيانات', 'للتحقّق فقط', 'البيانات الواردة من CRM', 'البيانات التي تعرّف عليها LocalOS', 'الصف', 'المواعيد', 'المدفوعات', 'العملاء', 'الخدمات', 'الموظفون', 'محطات العمل', 'الإيرادات والمصروفات'],
  th: ['ตัวอย่างก่อนนำเข้า', 'พร้อมยืนยัน', 'ระบบจะบันทึกข้อมูล', 'ตรวจสอบเท่านั้น', 'ข้อมูลที่ได้รับจาก CRM', 'ข้อมูลที่ LocalOS อ่านได้', 'แถว', 'การนัดหมาย', 'การชำระเงิน', 'ลูกค้า', 'บริการ', 'พนักงาน', 'จุดให้บริการ', 'รายรับและรายจ่าย'],
  hy: ['Ներմուծման նախադիտում', 'Պատրաստ է հաստատման', 'Տվյալները կպահպանվեն', 'Միայն ստուգում', 'Ստացվել է CRM-ից', 'Ճանաչվել է LocalOS-ում', 'Տող', 'Ամրագրումներ', 'Վճարումներ', 'Հաճախորդներ', 'Ծառայություններ', 'Աշխատակիցներ', 'Աշխատատեղեր', 'Եկամուտներ և ծախսեր'],
  ha: ['Samfotin shigo da bayanai', 'A shirye don tabbatarwa', 'Za a adana bayanan', 'Dubawa kawai', 'An karɓa daga CRM', 'LocalOS ya gane', 'Layi', 'Alƙawura', 'Biyan kuɗi', 'Kwastomomi', 'Ayyuka', 'Ma’aikata', 'Wuraren aiki', 'Kuɗin shiga da kashewa'],
  kk: ['Импортты алдын ала қарау', 'Растауға дайын', 'Деректер сақталады', 'Тек тексеру', 'CRM жүйесінен алынды', 'LocalOS таныған деректер', 'Жол', 'Жазылулар', 'Төлемдер', 'Клиенттер', 'Қызметтер', 'Қызметкерлер', 'Жұмыс орындары', 'Кірістер мен шығыстар'],
};
