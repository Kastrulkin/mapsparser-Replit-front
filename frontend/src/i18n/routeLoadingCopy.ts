import type { Language } from './LanguageContext.logic';

type RouteLoadingCopy = {
  loading: string;
  slow: string;
  reload: string;
};

export const routeLoadingCopy: Record<Language, RouteLoadingCopy> = {
  ru: { loading: 'Загружаем страницу…', slow: 'Страница загружается дольше обычного.', reload: 'Обновить страницу' },
  en: { loading: 'Loading page…', slow: 'This page is taking longer than usual to load.', reload: 'Reload page' },
  es: { loading: 'Cargando la página…', slow: 'La página tarda más de lo habitual en cargar.', reload: 'Recargar la página' },
  fr: { loading: 'Chargement de la page…', slow: 'La page met plus de temps que prévu à se charger.', reload: 'Recharger la page' },
  de: { loading: 'Seite wird geladen…', slow: 'Das Laden der Seite dauert länger als üblich.', reload: 'Seite neu laden' },
  kk: { loading: 'Бет жүктеліп жатыр…', slow: 'Бет әдеттегіден ұзақ жүктеліп жатыр.', reload: 'Бетті қайта жүктеу' },
  tr: { loading: 'Sayfa yükleniyor…', slow: 'Sayfanın yüklenmesi normalden uzun sürüyor.', reload: 'Sayfayı yenile' },
  el: { loading: 'Φόρτωση σελίδας…', slow: 'Η σελίδα αργεί περισσότερο από το συνηθισμένο να φορτώσει.', reload: 'Επαναφόρτωση σελίδας' },
  ar: { loading: 'جارٍ تحميل الصفحة…', slow: 'يستغرق تحميل الصفحة وقتًا أطول من المعتاد.', reload: 'إعادة تحميل الصفحة' },
  ha: { loading: 'Ana loda shafin…', slow: 'Loda shafin na ɗaukar lokaci fiye da yadda aka saba.', reload: 'Sake loda shafin' },
  hy: { loading: 'Էջը բեռնվում է…', slow: 'Էջի բեռնումը սովորականից երկար է տևում։', reload: 'Վերբեռնել էջը' },
  th: { loading: 'กำลังโหลดหน้า…', slow: 'หน้านี้ใช้เวลาโหลดนานกว่าปกติ', reload: 'โหลดหน้าใหม่' },
};
