import type { Language } from './LanguageContext.logic';

type ResultsCopy = readonly [
  results: string, awaitingCheck: string, replies: string, sent: string,
  review: string, prepared: string, enriched: string, duplicates: string,
];

export const outreachResultsCopy: Record<Language, ResultsCopy> = {
  ru: ['Результаты работы', 'Компания и контакт ещё не проверены', 'Получено ответов', 'Отправлено писем · подтверждено провайдером', 'Черновики требуют проверки', 'Письма подготовлены', 'Собраны сведения о компаниях', 'Исключено дублей'],
  en: ['Results', 'Businesses and contacts awaiting verification', 'Replies received', 'Emails sent and confirmed by the provider', 'Drafts awaiting review', 'Emails drafted', 'Businesses researched', 'Duplicates removed'],
  es: ['Resultados', 'Negocios y contactos pendientes de verificar', 'Respuestas recibidas', 'Envíos confirmados por el proveedor', 'Borradores pendientes de revisión', 'Correos preparados', 'Negocios investigados', 'Duplicados eliminados'],
  fr: ['Résultats', 'Entreprises et contacts à vérifier', 'Réponses reçues', 'Envois confirmés par le prestataire', 'Brouillons à vérifier', 'E-mails préparés', 'Entreprises documentées', 'Doublons écartés'],
  de: ['Ergebnisse', 'Unternehmen und Kontakte noch nicht geprüft', 'Antworten erhalten', 'Vom Anbieter bestätigte E-Mail-Sendungen', 'Entwürfe zur Prüfung', 'E-Mails vorbereitet', 'Unternehmen recherchiert', 'Dubletten entfernt'],
  kk: ['Жұмыс нәтижелері', 'Компаниясы мен байланыс дерегі әлі тексерілмеген', 'Келген жауаптар', 'Жіберілгенін провайдер растаған хаттар', 'Тексеруді қажет ететін хат жобалары', 'Дайындалған хаттар', 'Деректері жиналған компаниялар', 'Алып тасталған қайталанған жазбалар'],
  tr: ['Sonuçlar', 'Doğrulama bekleyen işletme ve iletişim bilgileri', 'Alınan yanıtlar', 'Gönderimi sağlayıcı tarafından doğrulanan e-postalar', 'İnceleme bekleyen taslaklar', 'Hazırlanan e-postalar', 'Bilgileri toplanan işletmeler', 'Çıkarılan tekrarlar'],
  el: ['Αποτελέσματα', 'Επιχειρήσεις και επαφές προς επαλήθευση', 'Απαντήσεις που ελήφθησαν', 'Αποστολές email που επιβεβαίωσε ο πάροχος', 'Προσχέδια προς έλεγχο', 'Email που ετοιμάστηκαν', 'Επιχειρήσεις για τις οποίες συλλέχθηκαν στοιχεία', 'Διπλότυπα που αφαιρέθηκαν'],
  ar: ['النتائج', 'أنشطة وبيانات اتصال بانتظار التحقق', 'الردود الواردة', 'الرسائل التي أكّد مزوّد الخدمة إرسالها', 'مسودات بانتظار المراجعة', 'الرسائل التي أُعدّت', 'الأنشطة التي جُمعت بياناتها', 'السجلات المكرّرة المستبعدة'],
  ha: ['Sakamakon aiki', 'Kamfanoni da bayanan tuntuɓa da ba a tabbatar ba tukuna', 'Amsoshin da aka samu', 'Imel da mai ba da sabis ya tabbatar an aika', 'Daftarin imel da ke jiran dubawa', 'Imel da aka shirya', 'Kamfanonin da aka tattara bayanansu', 'Bayanan da aka cire saboda sun maimaitu'],
  hy: ['Արդյունքներ', 'Դեռ չստուգված ընկերություններ և կոնտակտներ', 'Ստացված պատասխաններ', 'Մատակարարի կողմից հաստատված ուղարկումներ', 'Ստուգման սպասող սևագրեր', 'Պատրաստված նամակներ', 'Ընկերություններ, որոնց տվյալները հավաքվել են', 'Հեռացված կրկնօրինակներ'],
  th: ['ผลการทำงาน', 'ธุรกิจและช่องทางติดต่อที่รอตรวจสอบ', 'คำตอบที่ได้รับ', 'อีเมลที่ผู้ให้บริการยืนยันการส่งแล้ว', 'แบบร่างที่รอตรวจสอบ', 'อีเมลที่ร่างแล้ว', 'ธุรกิจที่รวบรวมข้อมูลแล้ว', 'รายการซ้ำที่ตัดออก'],
};
