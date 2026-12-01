import type { Language } from './LanguageContext.logic';

type ErrorCopy = { title: string; description: string; home: string; notFound: string };

export const routeErrorCopy: Record<Language, ErrorCopy> = {
  ru: { title: 'Не удалось открыть страницу', description: 'Попробуйте обновить страницу или вернуться на главную.', home: 'На главную', notFound: 'Страница не найдена' },
  en: { title: 'This page couldn’t open', description: 'Try reloading the page or going back to the home page.', home: 'Go to home page', notFound: 'Page not found' },
  es: { title: 'No se pudo abrir la página', description: 'Prueba a recargar la página o volver al inicio.', home: 'Volver al inicio', notFound: 'Página no encontrada' },
  fr: { title: 'Impossible d’ouvrir cette page', description: 'Essayez de recharger la page ou de revenir à l’accueil.', home: 'Retour à l’accueil', notFound: 'Page introuvable' },
  de: { title: 'Die Seite konnte nicht geöffnet werden', description: 'Laden Sie die Seite neu oder kehren Sie zur Startseite zurück.', home: 'Zur Startseite', notFound: 'Seite nicht gefunden' },
  kk: { title: 'Бетті ашу мүмкін болмады', description: 'Бетті қайта жүктеп көріңіз немесе басты бетке оралыңыз.', home: 'Басты бетке', notFound: 'Бет табылмады' },
  tr: { title: 'Sayfa açılamadı', description: 'Sayfayı yenilemeyi deneyin veya ana sayfaya dönün.', home: 'Ana sayfaya dön', notFound: 'Sayfa bulunamadı' },
  el: { title: 'Δεν ήταν δυνατό να ανοίξει η σελίδα', description: 'Δοκιμάστε να φορτώσετε ξανά τη σελίδα ή επιστρέψτε στην αρχική.', home: 'Επιστροφή στην αρχική', notFound: 'Η σελίδα δεν βρέθηκε' },
  ar: { title: 'تعذّر فتح الصفحة', description: 'حاول إعادة تحميل الصفحة أو العودة إلى الصفحة الرئيسية.', home: 'العودة إلى الرئيسية', notFound: 'الصفحة غير موجودة' },
  ha: { title: 'An kasa buɗe shafin', description: 'Gwada sake loda shafin ko koma shafin farko.', home: 'Koma shafin farko', notFound: 'Ba a sami shafin ba' },
  hy: { title: 'Չհաջողվեց բացել էջը', description: 'Փորձեք նորից բեռնել էջը կամ վերադառնալ գլխավոր էջ։', home: 'Գլխավոր էջ', notFound: 'Էջը չի գտնվել' },
  th: { title: 'เปิดหน้านี้ไม่ได้', description: 'ลองโหลดหน้าใหม่หรือกลับไปหน้าแรก', home: 'กลับหน้าแรก', notFound: 'ไม่พบหน้านี้' },
};
