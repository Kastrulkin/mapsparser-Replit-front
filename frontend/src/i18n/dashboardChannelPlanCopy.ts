import type { Language } from './LanguageContext.logic';

type Preview = readonly [title: string, hint: string, first: string, second: string, third: string, nextAction: string];

export const dashboardChannelPlanCopy: Record<Language, { radar: Preview; chats: Preview }> = {
  ru: {
    radar: ['Telegram-радар входит в тариф «Карты»', 'Следите за публикациями в Telegram по темам вашего бизнеса.', 'Обсуждения в вашей отрасли', 'Новые возможности и риски', 'Краткая ежедневная сводка', 'Подключите тариф и выберите темы для мониторинга.'],
    chats: ['Рабочие чаты входят в тариф «Управление»', 'Подключите каналы, в которых вам пишут клиенты.', 'Все входящие диалоги в одной очереди', 'Черновики ответов', 'Статус канала и ручная отправка', 'После подключения тарифа добавьте первый канал и проверьте его в тестовом диалоге.'],
  },
  en: {
    radar: ['Telegram monitoring is included in the Maps plan', 'Follow Telegram posts about topics that matter to your business.', 'Industry conversations', 'New opportunities and risks', 'A short daily digest', 'Activate the plan and choose which topics to follow.'],
    chats: ['Team inbox is included in the Management plan', 'Connect the channels your customers use to message you.', 'All incoming conversations in one queue', 'Reply drafts', 'Channel status and manual sending', 'Once the plan is active, connect your first channel and test it with a message.'],
  },
  es: {
    radar: ['El seguimiento de Telegram está incluido en el plan Mapas', 'Sigue en Telegram los temas que interesan a tu negocio.', 'Conversaciones de tu sector', 'Nuevas oportunidades y riesgos', 'Un resumen diario breve', 'Activa el plan y elige los temas que quieres seguir.'],
    chats: ['La bandeja del equipo está incluida en el plan Gestión', 'Conecta los canales por los que te escriben tus clientes.', 'Todas las conversaciones entrantes en una sola cola', 'Borradores de respuesta', 'Estado del canal y envío manual', 'Una vez activado el plan, conecta tu primer canal y haz una prueba con un mensaje.'],
  },
  fr: {
    radar: ['La veille Telegram est incluse dans le forfait Cartes', 'Suivez sur Telegram les sujets qui concernent votre activité.', 'Discussions dans votre secteur', 'Nouvelles opportunités et nouveaux risques', 'Un bref récapitulatif quotidien', 'Activez le forfait et choisissez les sujets à suivre.'],
    chats: ['La messagerie d’équipe est incluse dans le forfait Gestion', 'Connectez les canaux que vos clients utilisent pour vous écrire.', 'Toutes les conversations entrantes au même endroit', 'Brouillons de réponse', 'État du canal et envoi manuel', 'Une fois le forfait activé, connectez votre premier canal et testez-le avec un message.'],
  },
  de: {
    radar: ['Telegram-Monitoring ist im Tarif Karten enthalten', 'Verfolgen Sie auf Telegram die Themen, die für Ihr Unternehmen wichtig sind.', 'Diskussionen in Ihrer Branche', 'Neue Chancen und Risiken', 'Eine kurze tägliche Übersicht', 'Aktivieren Sie den Tarif und wählen Sie die Themen aus, die Sie verfolgen möchten.'],
    chats: ['Der Team-Posteingang ist im Tarif Management enthalten', 'Verbinden Sie die Kanäle, über die Ihre Kundschaft Ihnen schreibt.', 'Alle eingehenden Gespräche an einem Ort', 'Antwortentwürfe', 'Kanalstatus und manueller Versand', 'Verbinden Sie nach der Aktivierung Ihren ersten Kanal und testen Sie ihn mit einer Nachricht.'],
  },
  el: {
    radar: ['Η παρακολούθηση του Telegram περιλαμβάνεται στο πακέτο Χάρτες', 'Παρακολουθήστε στο Telegram θέματα που αφορούν την επιχείρησή σας.', 'Συζητήσεις στον κλάδο σας', 'Νέες ευκαιρίες και κίνδυνοι', 'Σύντομη καθημερινή σύνοψη', 'Ενεργοποιήστε το πακέτο και επιλέξτε τα θέματα που θέλετε να παρακολουθείτε.'],
    chats: ['Τα εισερχόμενα ομάδας περιλαμβάνονται στο πακέτο Διαχείριση', 'Συνδέστε τα κανάλια που χρησιμοποιούν οι πελάτες για να σας γράψουν.', 'Όλες οι εισερχόμενες συνομιλίες σε ένα σημείο', 'Προσχέδια απαντήσεων', 'Κατάσταση καναλιού και χειροκίνητη αποστολή', 'Ενεργοποιήστε το πακέτο, συνδέστε το πρώτο κανάλι και δοκιμάστε το με ένα μήνυμα.'],
  },
  tr: {
    radar: ['Telegram takibi Haritalar planına dahil', 'İşletmenizi ilgilendiren konuları Telegram’da takip edin.', 'Sektörünüzdeki tartışmalar', 'Yeni fırsatlar ve riskler', 'Kısa günlük özet', 'Planı etkinleştirin ve takip etmek istediğiniz konuları seçin.'],
    chats: ['Ekip gelen kutusu Yönetim planına dahil', 'Müşterilerinizin size mesaj gönderdiği kanalları bağlayın.', 'Gelen tüm sohbetler tek yerde', 'Yanıt taslakları', 'Kanal durumu ve elle gönderim', 'Planı etkinleştirdikten sonra ilk kanalınızı bağlayın ve bir mesajla deneyin.'],
  },
  ar: {
    radar: ['متابعة تيليغرام ضمن خطة الخرائط', 'تابع منشورات تيليغرام حول المواضيع التي تهم نشاطك التجاري.', 'نقاشات في مجالك', 'فرص ومخاطر جديدة', 'ملخص يومي موجز', 'فعّل الخطة واختر المواضيع التي تريد متابعتها.'],
    chats: ['صندوق رسائل الفريق ضمن خطة الإدارة', 'اربط القنوات التي يراسلك عملاؤك من خلالها.', 'جميع المحادثات الواردة في مكان واحد', 'مسودات الردود', 'حالة القناة والإرسال اليدوي', 'بعد تفعيل الخطة، اربط أول قناة وجرّبها برسالة.'],
  },
  th: {
    radar: ['แพ็กเกจแผนที่รวมการติดตาม Telegram', 'ติดตามโพสต์ใน Telegram เกี่ยวกับเรื่องที่สำคัญต่อธุรกิจของคุณ', 'ประเด็นที่คนในวงการกำลังพูดถึง', 'โอกาสและความเสี่ยงใหม่ ๆ', 'สรุปสั้น ๆ รายวัน', 'เปิดใช้แพ็กเกจแล้วเลือกหัวข้อที่คุณต้องการติดตาม'],
    chats: ['แพ็กเกจการจัดการรวมกล่องข้อความของทีม', 'เชื่อมต่อช่องทางที่ลูกค้าใช้ส่งข้อความถึงคุณ', 'รวมแชตขาเข้าทั้งหมดไว้ในที่เดียว', 'ข้อความตอบกลับฉบับร่าง', 'สถานะช่องทางและการส่งด้วยตนเอง', 'หลังเปิดใช้แพ็กเกจ ให้เชื่อมต่อช่องทางแรกและลองส่งข้อความทดสอบ'],
  },
  ha: {
    radar: ['Tsarin Taswirori ya haɗa da bibiyar Telegram', 'Bi wallafe-wallafen Telegram kan batutuwan da suka shafi kasuwancinku.', 'Tattaunawa a ɓangaren kasuwancinku', 'Sabbin damammaki da haɗurra', 'Taƙaitaccen bayani na kullum', 'Kunna tsarin sannan ku zaɓi batutuwan da kuke son bi.'],
    chats: ['Tsarin Gudanarwa ya haɗa da akwatin saƙonnin ƙungiya', 'Haɗa hanyoyin da kwastomomi ke amfani da su wajen turo muku saƙo.', 'Duk tattaunawar da ta shigo a wuri ɗaya', 'Daftarin amsoshi', 'Halin tashar da aika saƙo da hannu', 'Bayan kun kunna tsarin, ku haɗa tasharku ta farko ku gwada ta da saƙo.'],
  },
  hy: {
    radar: ['Telegram-ի մշտադիտարկումը ներառված է «Քարտեզներ» փաթեթում', 'Հետևեք ձեր բիզնեսին վերաբերող թեմաներով Telegram-ի հրապարակումներին։', 'Քննարկումներ ձեր ոլորտում', 'Նոր հնարավորություններ և ռիսկեր', 'Ամենօրյա ամփոփագիր', 'Ակտիվացրեք փաթեթը և ընտրեք թեմաները, որոնց ուզում եք հետևել։'],
    chats: ['Թիմի հաղորդագրությունների բաժինը ներառված է «Կառավարում» փաթեթում', 'Միացրեք այն ալիքները, որոնցով հաճախորդները գրում են ձեզ։', 'Բոլոր մուտքային զրույցները մեկ տեղում', 'Պատասխանների սևագրեր', 'Ալիքի կարգավիճակ և ձեռքով ուղարկում', 'Փաթեթն ակտիվացնելուց հետո միացրեք առաջին ալիքը և փորձարկեք այն հաղորդագրությամբ։'],
  },
  kk: {
    radar: ['Telegram-ды бақылау «Карталар» тарифіне кіреді', 'Бизнесіңізге қатысты тақырыптар бойынша Telegram жазбаларын бақылаңыз.', 'Салаңыздағы талқылаулар', 'Жаңа мүмкіндіктер мен тәуекелдер', 'Күнделікті қысқаша шолу', 'Тарифті қосып, қадағалағыңыз келетін тақырыптарды таңдаңыз.'],
    chats: ['Команданың хабарламалар жәшігі «Басқару» тарифіне кіреді', 'Клиенттер сізге жазатын арналарды қосыңыз.', 'Барлық кіріс диалог бір жерде', 'Жауап нобайлары', 'Арнаның күйі және қолмен жіберу', 'Тарифті қосқан соң, алғашқы арнаны байланыстырып, хабарлама жіберіп көріңіз.'],
  },
};
