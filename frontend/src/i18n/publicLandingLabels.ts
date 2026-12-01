import type { Language } from "./LanguageContext.logic";

type LandingLabels = readonly [trustBefore: string, trustEmphasis: string, trustAfter: string, faqHeading: string, faqLink: string];

export const publicLandingLabels: Record<Language, LandingLabels> = {
  ru: ["LocalOS уже работает в", "240+ точках малого бизнеса", "— от отдельных компаний до сетей.", "Вопросы и ответы", "Все вопросы и ответы"],
  en: ["LocalOS already works across", "240+ small-business locations", "— from independent businesses to chains.", "Questions and answers", "All questions and answers"],
  es: ["LocalOS ya está presente en", "más de 240 establecimientos", "de pequeños negocios, tanto independientes como de cadenas.", "Preguntas frecuentes", "Ver todas las preguntas"],
  fr: ["LocalOS accompagne déjà", "plus de 240 établissements", "de petites entreprises, indépendantes ou en réseau.", "Questions fréquentes", "Voir toutes les questions"],
  de: ["LocalOS ist bereits an", "mehr als 240 Standorten kleiner Unternehmen", "im Einsatz – vom Einzelbetrieb bis zur Filialkette.", "Häufig gestellte Fragen", "Alle Fragen und Antworten"],
  el: ["Το LocalOS χρησιμοποιείται ήδη σε", "πάνω από 240 σημεία μικρών επιχειρήσεων", "– από ανεξάρτητα καταστήματα μέχρι αλυσίδες.", "Συχνές ερωτήσεις", "Όλες οι ερωτήσεις και απαντήσεις"],
  tr: ["LocalOS bugün", "240’tan fazla küçük işletme noktasında", "kullanılıyor. Bunların arasında bağımsız işletmeler de zincirler de var.", "Sık sorulan sorular", "Tüm soru ve yanıtları görün"],
  ar: ["تُستخدم LocalOS بالفعل في", "أكثر من 240 موقعًا للأعمال الصغيرة", "، من المتاجر المستقلة إلى فروع السلاسل التجارية.", "الأسئلة الشائعة", "عرض جميع الأسئلة والأجوبة"],
  ha: ["Ana amfani da LocalOS a", "wuraren ƙananan kasuwanci sama da 240", "daga shaguna masu zaman kansu zuwa rassa na kamfanoni.", "Tambayoyin da aka fi yi", "Duba duk tambayoyi da amsoshi"],
  hy: ["LocalOS-ն արդեն օգտագործվում է", "փոքր բիզնեսի ավելի քան 240 կետում", "՝ անկախ խանութներից մինչև ցանցերի մասնաճյուղեր։", "Հաճախ տրվող հարցեր", "Բոլոր հարցերն ու պատասխանները"],
  kk: ["LocalOS қазір шағын бизнестің", "240-тан астам нүктесінде", "қолданылады. Олардың арасында жеке кәсіптер де, желілер де бар.", "Жиі қойылатын сұрақтар", "Барлық сұрақ пен жауапты көру"],
  th: ["ปัจจุบันมีธุรกิจขนาดเล็กใช้ LocalOS แล้ว", "กว่า 240 แห่ง", "ทั้งร้านอิสระและสาขาของร้านเครือข่าย", "คำถามที่พบบ่อย", "ดูคำถามและคำตอบทั้งหมด"],
};

export const landingTrustSeparator = (language: Language) =>
  language === "ar" || language === "hy" ? "" : " ";
