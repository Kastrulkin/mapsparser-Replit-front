import type { Language } from './LanguageContext.logic';

export const partnershipManualContactCopy: Record<Language, readonly [
  fields: readonly [heading: string, channel: string, contact: string, telegramUsage: string, recipient: string, signal: string, owner: string,
    company: string, person: string, name: string, role: string],
  channelLabels: readonly [phone: string, email: string, websiteForm: string, other: string, otherHint: string, telegramHint: string, whatsappHint: string],
  status: readonly [signalHint: string, contactHint: string, sourceSaved: string, contactSaved: string, error: string,
    saving: string, addChannel: string, saveContact: string, telegramChannel: string, source: string, verified: string, awaiting: string],
]> = {
  ru: [
    ['Добавить контакт или соцсеть вручную','Канал','Контакт или ссылка','Как использовать Telegram-ссылку','Личный аккаунт или чат — получатель','Публичный канал — источник сигналов','Кому принадлежит контакт','Компании — общий контакт','Конкретному человеку','Имя человека','Должность или роль'],
    ['Телефон','Эл. почта','Форма на сайте','Другой канал','Контакт или инструкция для связи','@username или ссылка t.me','Номер телефона или ссылка wa.me'],
    ['Публичный канал используется только как источник. После проверки публикации можно использовать для персонализации.','Контакт сохранится с отметкой о ручном добавлении. Чтобы считать его проверенным, нужна отдельная проверка.','Канал Telegram добавлен в источники и ожидает проверки.','Контакт сохранён. Его можно выбрать при подготовке обращения.','Не удалось сохранить контакт','Сохраняем…','Добавить канал','Сохранить контакт','Канал Telegram','Источник','Проверен радаром','Ожидает проверки радара'],
  ],
  en: [
    ['Add a contact or social profile manually','Channel','Contact or link','How to use the Telegram link','Personal account or chat — recipient','Public channel — signal source','Who owns this contact?','Shared business contact','A specific person','Person’s name','Job title or role'],
    ['Phone','Email','Website form','Other channel','Contact details or instructions','@username or t.me link','Phone number or wa.me link'],
    ['A public channel serves as a source. After its posts are verified, you can use them to personalize messages.','The contact is marked as added manually. Verification is a separate step.','Telegram channel added to sources and awaiting verification.','Contact saved. You can select it when preparing outreach.','Could not save the contact','Saving…','Add channel','Save contact','Telegram channel','Source','Checked by Radar','Awaiting Radar check'],
  ],
  es: [
    ['Añadir un contacto o perfil social manualmente','Canal','Contacto o enlace','Cómo usar el enlace de Telegram','Cuenta personal o chat — destinatario','Canal público — fuente de señales','¿A quién pertenece el contacto?','Contacto general del negocio','Una persona concreta','Nombre de la persona','Cargo o función'],
    ['Teléfono','Correo electrónico','Formulario web','Otro canal','Datos o instrucciones de contacto','@usuario o enlace t.me','Número de teléfono o enlace wa.me'],
    ['El canal público se usa como fuente. Tras verificar las publicaciones, puedes usarlas para personalizar los mensajes.','El contacto se marcará como añadido manualmente. La verificación se realiza por separado.','Canal de Telegram añadido a las fuentes y pendiente de verificación.','Contacto guardado. Puedes seleccionarlo al preparar un mensaje.','No se pudo guardar el contacto','Guardando…','Añadir canal','Guardar contacto','Canal de Telegram','Fuente','Comprobado por Radar','Pendiente de revisión por Radar'],
  ],
  fr: [
    ['Ajouter un contact ou un profil social manuellement','Canal','Contact ou lien','Utilisation du lien Telegram','Compte personnel ou discussion — destinataire','Canal public — source de signaux','À qui appartient ce contact ?','Contact général de l’établissement','Une personne précise','Nom de la personne','Fonction ou rôle'],
    ['Téléphone','E-mail','Formulaire sur le site','Autre canal','Coordonnées ou instructions de contact','@identifiant ou lien t.me','Numéro de téléphone ou lien wa.me'],
    ['Un canal public sert de source. Après vérification, ses publications peuvent servir à personnaliser les messages.','Le contact sera signalé comme ajouté manuellement. La vérification se fait à part.','Canal Telegram ajouté aux sources et en attente de vérification.','Contact enregistré. Vous pouvez le sélectionner pour préparer une prise de contact.','Impossible d’enregistrer le contact','Enregistrement…','Ajouter le canal','Enregistrer le contact','Canal Telegram','Source','Vérifié par Radar','En attente de vérification par Radar'],
  ],
  de: [
    ['Kontakt oder Social-Media-Profil manuell hinzufügen','Kanal','Kontakt oder Link','Verwendung des Telegram-Links','Persönliches Konto oder Chat – Empfänger','Öffentlicher Kanal – Signalquelle','Wem gehört der Kontakt?','Allgemeiner Unternehmenskontakt','Einer bestimmten Person','Name der Person','Position oder Funktion'],
    ['Telefon','E-Mail','Kontaktformular','Anderer Kanal','Kontaktdaten oder Hinweise zur Kontaktaufnahme','@Benutzername oder t.me-Link','Telefonnummer oder wa.me-Link'],
    ['Ein öffentlicher Kanal dient als Quelle. Nach der Prüfung können seine Beiträge zur Personalisierung verwendet werden.','Der Kontakt wird als manuell hinzugefügt gekennzeichnet. Die Prüfung erfolgt separat.','Telegram-Kanal zu den Quellen hinzugefügt. Die Prüfung steht noch aus.','Kontakt gespeichert. Sie können ihn bei der Vorbereitung einer Nachricht auswählen.','Kontakt konnte nicht gespeichert werden','Wird gespeichert…','Kanal hinzufügen','Kontakt speichern','Telegram-Kanal','Quelle','Von Radar geprüft','Radar-Prüfung ausstehend'],
  ],
  el: [
    ['Χειροκίνητη προσθήκη επαφής ή κοινωνικού προφίλ','Κανάλι','Επαφή ή σύνδεσμος','Πώς θα χρησιμοποιηθεί ο σύνδεσμος Telegram','Προσωπικός λογαριασμός ή συνομιλία — παραλήπτης','Δημόσιο κανάλι — πηγή σημάτων','Σε ποιον ανήκει η επαφή;','Γενική επαφή επιχείρησης','Σε συγκεκριμένο άτομο','Όνομα ατόμου','Θέση ή ρόλος'],
    ['Τηλέφωνο','Email','Φόρμα ιστοτόπου','Άλλο κανάλι','Στοιχεία ή οδηγίες επικοινωνίας','@όνομα ή σύνδεσμος t.me','Αριθμός τηλεφώνου ή σύνδεσμος wa.me'],
    ['Το δημόσιο κανάλι χρησιμεύει ως πηγή. Μετά την επαλήθευση, οι δημοσιεύσεις του μπορούν να βοηθήσουν στην εξατομίκευση μηνυμάτων.','Η επαφή σημειώνεται ως χειροκίνητη καταχώριση. Η επαλήθευση γίνεται χωριστά.','Το κανάλι Telegram προστέθηκε στις πηγές και περιμένει έλεγχο.','Η επαφή αποθηκεύτηκε. Μπορείτε να την επιλέξετε κατά την προετοιμασία μηνύματος.','Η επαφή δεν αποθηκεύτηκε','Αποθήκευση…','Προσθήκη καναλιού','Αποθήκευση επαφής','Κανάλι Telegram','Πηγή','Ελέγχθηκε από το Radar','Αναμονή ελέγχου από το Radar'],
  ],
  tr: [
    ['Kişiyi veya sosyal medya hesabını elle ekle','Kanal','İletişim bilgisi veya bağlantı','Telegram bağlantısı ne için kullanılacak?','Kişisel hesap veya sohbet — alıcı','Herkese açık kanal — sinyal kaynağı','İletişim bilgisi kime ait?','İşletmenin genel iletişim bilgisi','Belirli bir kişi','Kişinin adı','Unvan veya görev'],
    ['Telefon','E-posta','Web sitesi formu','Diğer kanal','İletişim bilgisi veya talimatı','@kullanıcıadı veya t.me bağlantısı','Telefon numarası veya wa.me bağlantısı'],
    ['Herkese açık kanal kaynak olarak kullanılır. Gönderiler doğrulandıktan sonra mesajları kişiselleştirmek için kullanılabilir.','Kişi elle eklenmiş olarak işaretlenir. Doğrulama ayrı yapılır.','Telegram kanalı kaynaklara eklendi ve doğrulama bekliyor.','İletişim bilgisi kaydedildi. Mesaj hazırlarken seçebilirsiniz.','İletişim bilgisi kaydedilemedi','Kaydediliyor…','Kanal ekle','İletişim bilgisini kaydet','Telegram kanalı','Kaynak','Radar tarafından kontrol edildi','Radar kontrolü bekliyor'],
  ],
  ar: [
    ['إضافة جهة اتصال أو حساب اجتماعي يدويًا','القناة','بيانات الاتصال أو الرابط','طريقة استخدام رابط تيليجرام','حساب شخصي أو محادثة — جهة مستلِمة','قناة عامة — مصدر إشارات','لمن تعود بيانات الاتصال؟','جهة اتصال عامة للنشاط','شخص محدد','اسم الشخص','المسمى الوظيفي أو الدور'],
    ['الهاتف','البريد الإلكتروني','نموذج الموقع','قناة أخرى','بيانات أو تعليمات الاتصال','اسم مستخدم أو رابط t.me','رقم هاتف أو رابط wa.me'],
    ['تُستخدم القناة العامة كمصدر. بعد التحقق من منشوراتها يمكن استخدامها لتخصيص الرسائل.','تُحفظ جهة الاتصال كإضافة يدوية. يجري التحقق منها في خطوة منفصلة.','أُضيفت قناة تيليجرام إلى المصادر وهي بانتظار التحقق.','حُفظت جهة الاتصال. يمكنك اختيارها عند إعداد رسالة.','تعذّر حفظ جهة الاتصال','جارٍ الحفظ…','إضافة القناة','حفظ جهة الاتصال','قناة تيليجرام','المصدر','تحقّق منها Radar','بانتظار تحقق Radar'],
  ],
  th: [
    ['เพิ่มข้อมูลติดต่อหรือโซเชียลด้วยตนเอง','ช่องทาง','ข้อมูลติดต่อหรือลิงก์','วิธีใช้ลิงก์ Telegram','บัญชีส่วนตัวหรือแชต — ผู้รับ','ช่องสาธารณะ — แหล่งข้อมูล','เป็นข้อมูลติดต่อของใคร','ข้อมูลติดต่อกลางของธุรกิจ','บุคคลที่ระบุ','ชื่อบุคคล','ตำแหน่งหรือหน้าที่'],
    ['โทรศัพท์','อีเมล','แบบฟอร์มบนเว็บไซต์','ช่องทางอื่น','ข้อมูลติดต่อหรือวิธีติดต่อ','@username หรือลิงก์ t.me','หมายเลขโทรศัพท์หรือลิงก์ wa.me'],
    ['ช่องสาธารณะใช้เป็นแหล่งข้อมูล หลังตรวจสอบแล้วจึงนำโพสต์มาช่วยปรับข้อความให้เหมาะกับผู้รับได้','ระบบจะระบุว่าเพิ่มข้อมูลติดต่อด้วยตนเอง การตรวจสอบเป็นอีกขั้นตอนหนึ่ง','เพิ่มช่อง Telegram เป็นแหล่งข้อมูลแล้ว กำลังรอตรวจสอบ','บันทึกข้อมูลติดต่อแล้ว เลือกใช้ได้เมื่อเตรียมข้อความ','บันทึกข้อมูลติดต่อไม่ได้','กำลังบันทึก…','เพิ่มช่อง','บันทึกข้อมูลติดต่อ','ช่อง Telegram','แหล่งข้อมูล','Radar ตรวจสอบแล้ว','รอ Radar ตรวจสอบ'],
  ],
  hy: [
    ['Ձեռքով ավելացնել կոնտակտ կամ սոցիալական էջ','Կապի ալիք','Կոնտակտ կամ հղում','Ինչպես օգտագործել Telegram-ի հղումը','Անձնական հաշիվ կամ չատ՝ ստացող','Հանրային ալիք՝ ազդակների աղբյուր','Ո՞ւմ է պատկանում կոնտակտը','Բիզնեսի ընդհանուր կոնտակտ','Կոնկրետ անձի','Անձի անունը','Պաշտոն կամ դեր'],
    ['Հեռախոս','Էլ․ փոստ','Կայքի ձև','Այլ ալիք','Կոնտակտի տվյալներ կամ կապի ցուցումներ','@օգտանուն կամ t.me հղում','Հեռախոսահամար կամ wa.me հղում'],
    ['Հանրային ալիքն օգտագործվում է որպես աղբյուր։ Ստուգված հրապարակումները կարող են օգնել անհատականացնել հաղորդագրությունները։','Կոնտակտը կնշվի որպես ձեռքով ավելացված։ Ստուգումը կատարվում է առանձին։','Telegram-ի ալիքն ավելացվել է աղբյուրներին և սպասում է ստուգման։','Կոնտակտը պահպանվել է։ Այն կարող եք ընտրել հաղորդագրություն պատրաստելիս։','Չհաջողվեց պահպանել կոնտակտը','Պահպանվում է…','Ավելացնել ալիքը','Պահպանել կոնտակտը','Telegram-ի ալիք','Աղբյուր','Ստուգված է Radar-ով','Սպասում է Radar-ի ստուգմանը'],
  ],
  ha: [
    ['Ƙara hanyar tuntuɓa ko shafin sada zumunta da hannu','Hanyar tuntuɓa','Bayanan tuntuɓa ko mahaɗi','Yadda za a yi amfani da mahaɗin Telegram','Asusun mutum ko hira — mai karɓa','Tashar jama’a — tushen sigina','Wane ne ke da wannan hanyar tuntuɓa?','Hanyar tuntuɓar kamfani gaba ɗaya','Wani mutum na musamman','Sunan mutum','Matsayi ko aiki'],
    ['Waya','Imel','Fom a shafin yanar gizo','Wata hanyar tuntuɓa','Bayani ko umarnin tuntuɓa','@suna ko mahaɗin t.me','Lambar waya ko mahaɗin wa.me'],
    ['Tashar da kowa zai iya gani tana zama tushe. Bayan an tantance wallafe-wallafenta, za a iya amfani da su wajen tsara saƙo ga mai karɓa.','Za a nuna cewa an ƙara wannan hanyar da hannu. Ana tantance ta dabam.','An ƙara tashar Telegram cikin tushe. Tana jiran tantancewa.','An adana hanyar tuntuɓa. Za ku iya zaɓarta yayin tsara saƙo.','Ba a iya adana hanyar tuntuɓa ba','Ana adanawa…','Ƙara tasha','Adana hanyar tuntuɓa','Tashar Telegram','Tushe','Radar ya duba','Ana jiran dubawar Radar'],
  ],
  kk: [
    ['Байланыс дерегін немесе әлеуметтік желі парағын қолмен қосу','Байланыс арнасы','Байланыс дерегі немесе сілтеме','Telegram сілтемесін қалай қолдану керек','Жеке аккаунт немесе чат — алушы','Ашық арна — сигнал дереккөзі','Байланыс дерегі кімдікі?','Компанияның ортақ байланыс дерегі','Нақты адамдікі','Адамның аты','Лауазымы немесе міндеті'],
    ['Телефон','Электрондық пошта','Сайттағы форма','Басқа арна','Байланыс дерегі немесе нұсқаулығы','@пайдаланушы немесе t.me сілтемесі','Телефон нөмірі немесе wa.me сілтемесі'],
    ['Ашық арна дереккөз ретінде қолданылады. Жарияланымдары тексерілген соң оларды хабарламаны бейімдеуге қолдануға болады.','Байланыс дерегі қолмен қосылған деп белгіленеді. Тексеру бөлек жүргізіледі.','Telegram арнасы дереккөздерге қосылды және тексеруді күтіп тұр.','Байланыс дерегі сақталды. Оны хабарлама дайындағанда таңдауға болады.','Байланыс дерегін сақтау мүмкін болмады','Сақталып жатыр…','Арнаны қосу','Байланыс дерегін сақтау','Telegram арнасы','Дереккөз','Radar тексерді','Radar тексеруін күтіп тұр'],
  ],
};
