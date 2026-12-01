import type { Language } from './LanguageContext.logic';

type ErrorCopy = { title: string; description: string; home: string };

export const routeErrorCopy: Record<Language, ErrorCopy> = {
  ru: { title: 'Не удалось открыть страницу', description: 'Попробуйте обновить страницу или вернуться на главную.', home: 'На главную' },
  en: { title: 'This page couldn’t open', description: 'Try reloading the page or going back to the home page.', home: 'Go to home page' },
  es: { title: 'No se pudo abrir la página', description: 'Prueba a recargar la página o volver al inicio.', home: 'Volver al inicio' },
  fr: { title: 'Impossible d’ouvrir cette page', description: 'Essayez de recharger la page ou de revenir à l’accueil.', home: 'Retour à l’accueil' },
  de: { title: 'Die Seite konnte nicht geöffnet werden', description: 'Laden Sie die Seite neu oder kehren Sie zur Startseite zurück.', home: 'Zur Startseite' },
  kk: { title: 'Бетті ашу мүмкін болмады', description: 'Бетті қайта жүктеп көріңіз немесе басты бетке оралыңыз.', home: 'Басты бетке' },
  tr: { title: 'Sayfa açılamadı', description: 'Sayfayı yenilemeyi deneyin veya ana sayfaya dönün.', home: 'Ana sayfaya dön' },
  el: { title: 'Δεν ήταν δυνατό να ανοίξει η σελίδα', description: 'Δοκιμάστε να φορτώσετε ξανά τη σελίδα ή επιστρέψτε στην αρχική.', home: 'Επιστροφή στην αρχική' },
  ar: { title: 'تعذّر فتح الصفحة', description: 'حاول إعادة تحميل الصفحة أو العودة إلى الصفحة الرئيسية.', home: 'العودة إلى الرئيسية' },
  ha: { title: 'An kasa buɗe shafin', description: 'Gwada sake loda shafin ko koma shafin farko.', home: 'Koma shafin farko' },
  hy: { title: 'Չհաջողվեց բացել էջը', description: 'Փորձեք նորից բեռնել էջը կամ վերադառնալ գլխավոր էջ։', home: 'Գլխավոր էջ' },
  th: { title: 'เปิดหน้านี้ไม่ได้', description: 'ลองโหลดหน้าใหม่หรือกลับไปหน้าแรก', home: 'กลับหน้าแรก' },
};
