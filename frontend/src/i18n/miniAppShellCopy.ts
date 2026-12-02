import type { Language } from './LanguageContext.logic';

export const miniAppShellCopy: Record<Language, readonly [
  network: string, platform: string, location: string, business: string, online: string,
  navigation: string, offline: string,
]> = {
  ru: ['Сеть · Точек: {count}', 'Вся платформа', 'Точка сети', 'Ваш бизнес', 'Работает', 'Главное меню', 'Нет сети. Открытые данные останутся на экране. Подключитесь и повторите действие.'],
  en: ['Network · Locations: {count}', 'Entire platform', 'Network location', 'Your business', 'Online', 'Main menu', 'You’re offline. Open data stays on screen. Reconnect and try again.'],
  es: ['Red · Sedes: {count}', 'Toda la plataforma', 'Sede de la red', 'Tu negocio', 'En línea', 'Menú principal', 'Sin conexión. Los datos abiertos siguen en pantalla. Vuelve a conectarte e inténtalo otra vez.'],
  fr: ['Réseau · Établissements : {count}', 'Toute la plateforme', 'Établissement du réseau', 'Votre entreprise', 'En ligne', 'Menu principal', 'Hors ligne. Les données ouvertes restent affichées. Reconnectez-vous et réessayez.'],
  de: ['Netzwerk · Standorte: {count}', 'Gesamte Plattform', 'Standort im Netzwerk', 'Ihr Unternehmen', 'Online', 'Hauptmenü', 'Keine Verbindung. Geöffnete Daten bleiben sichtbar. Stellen Sie die Verbindung wieder her und versuchen Sie es erneut.'],
  el: ['Δίκτυο · Σημεία: {count}', 'Ολόκληρη η πλατφόρμα', 'Σημείο του δικτύου', 'Η επιχείρησή σας', 'Σε σύνδεση', 'Κύριο μενού', 'Δεν υπάρχει σύνδεση. Τα ανοιχτά στοιχεία παραμένουν στην οθόνη. Συνδεθείτε ξανά και δοκιμάστε πάλι.'],
  tr: ['Ağ · Şube sayısı: {count}', 'Tüm platform', 'Ağ şubesi', 'İşletmeniz', 'Çevrimiçi', 'Ana menü', 'Bağlantınız yok. Açık veriler ekranda kalır. Yeniden bağlanıp tekrar deneyin.'],
  ar: ['الشبكة · عدد الفروع: {count}', 'المنصة بالكامل', 'فرع في الشبكة', 'نشاطك التجاري', 'متصل', 'القائمة الرئيسية', 'أنت غير متصل. ستظل البيانات المفتوحة على الشاشة. أعد الاتصال وحاول مجددًا.'],
  th: ['เครือข่าย · จำนวนสาขา: {count}', 'ทั้งแพลตฟอร์ม', 'สาขาในเครือข่าย', 'ธุรกิจของคุณ', 'ออนไลน์', 'เมนูหลัก', 'ไม่มีการเชื่อมต่อ ข้อมูลที่เปิดไว้ยังอยู่บนหน้าจอ เชื่อมต่อแล้วลองอีกครั้ง'],
  hy: ['Ցանց · Մասնաճյուղերի քանակը՝ {count}', 'Ամբողջ հարթակը', 'Ցանցի մասնաճյուղ', 'Ձեր բիզնեսը', 'Առցանց', 'Հիմնական ընտրացանկ', 'Կապ չկա։ Բացված տվյալները մնում են էկրանին։ Վերականգնեք կապը և կրկին փորձեք։'],
  ha: ['Cibiyar kamfanoni · Yawan wurare: {count}', 'Duk dandalin', 'Wurin aiki a cikin cibiyar', 'Kasuwancinka', 'A kan layi', 'Babban menu', 'Babu haɗi. Bayanan da aka buɗe za su ci gaba da bayyana. Sake haɗawa ka sake gwadawa.'],
  kk: ['Желі · Нүкте саны: {count}', 'Бүкіл платформа', 'Желі нүктесі', 'Бизнесіңіз', 'Онлайн', 'Басты мәзір', 'Байланыс жоқ. Ашық деректер экранда қалады. Қайта қосылып, әрекетті қайталаңыз.'],
};

export const miniAppMenuCopy: Record<Language, readonly [
  readOnly: string, limited: string, settings: string, chooseBusiness: string,
]> = {
  ru: ['Доступно для просмотра.', 'Можно просматривать каталог и сохранять варианты. Для сообщений и отправки нужен подходящий тариф.', 'Город, валюта и уведомления', 'Выберите бизнес, чтобы настроить город и валюту.'],
  en: ['Available to view only.', 'You can browse and shortlist. Messaging and sending require an eligible plan.', 'City, currency, and notifications', 'Select a business to set its city and currency.'],
  es: ['Disponible solo para consulta.', 'Puedes consultar el catálogo y guardar opciones. Para enviar mensajes necesitas un plan compatible.', 'Ciudad, moneda y notificaciones', 'Selecciona un negocio para configurar su ciudad y moneda.'],
  fr: ['Accessible en consultation uniquement.', 'Vous pouvez consulter le catalogue et présélectionner des profils. Un abonnement compatible est nécessaire pour envoyer des messages.', 'Ville, devise et notifications', 'Sélectionnez un établissement pour configurer sa ville et sa devise.'],
  de: ['Nur zur Ansicht verfügbar.', 'Sie können den Katalog durchsuchen und eine Auswahl speichern. Zum Versenden von Nachrichten benötigen Sie einen passenden Tarif.', 'Stadt, Währung und Benachrichtigungen', 'Wählen Sie ein Unternehmen aus, um Stadt und Währung einzustellen.'],
  el: ['Διαθέσιμο μόνο για προβολή.', 'Μπορείτε να περιηγηθείτε στον κατάλογο και να αποθηκεύσετε επιλογές. Για αποστολή μηνυμάτων απαιτείται κατάλληλο πρόγραμμα.', 'Πόλη, νόμισμα και ειδοποιήσεις', 'Επιλέξτε επιχείρηση για να ορίσετε πόλη και νόμισμα.'],
  tr: ['Yalnızca görüntüleyebilirsiniz.', 'Kataloğa göz atabilir ve adayları listenize ekleyebilirsiniz. Mesaj göndermek için uygun bir paket gerekir.', 'Şehir, para birimi ve bildirimler', 'Şehir ve para birimini ayarlamak için bir işletme seçin.'],
  ar: ['متاح للعرض فقط.', 'يمكنك تصفّح الدليل وحفظ خياراتك. يتطلّب إرسال الرسائل خطة مناسبة.', 'المدينة والعملة والإشعارات', 'اختر نشاطًا تجاريًا لتحديد مدينته وعملته.'],
  th: ['ดูข้อมูลได้อย่างเดียว', 'คุณเปิดดูแค็ตตาล็อกและบันทึกรายชื่อได้ หากต้องการส่งข้อความ ต้องใช้แพ็กเกจที่รองรับ', 'เมือง สกุลเงิน และการแจ้งเตือน', 'เลือกธุรกิจเพื่อตั้งค่าเมืองและสกุลเงิน'],
  hy: ['Հասանելի է միայն դիտման համար։', 'Կարող եք դիտել կատալոգը և պահել ընտրած տարբերակները։ Հաղորդագրություն ուղարկելու համար անհրաժեշտ է համապատասխան փաթեթ։', 'Քաղաք, արժույթ և ծանուցումներ', 'Ընտրեք բիզնեսը՝ քաղաքը և արժույթը կարգավորելու համար։'],
  ha: ['Ana iya dubawa kawai.', 'Za ka iya duba kundin ka ajiye waɗanda ka zaɓa. Sai da tsarin biyan kuɗi mai dacewa za ka iya aika saƙo.', 'Birni, kuɗi da sanarwa', 'Zaɓi kasuwanci don saita birninsa da kuɗinsa.'],
  kk: ['Тек көруге болады.', 'Каталогты қарап, ұнаған нұсқаларды сақтай аласыз. Хабарлама жіберу үшін тиісті тариф қажет.', 'Қала, валюта және хабарландырулар', 'Қала мен валютаны баптау үшін бизнесті таңдаңыз.'],
};
