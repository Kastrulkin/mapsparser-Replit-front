import type { Language } from './LanguageContext.logic';

export const financeCrmErrorCopy: Record<Language, readonly [
  load: string, connect: string, preview: string, sync: string, network: string, recheck: string,
]> = {
  ru: ['Не удалось загрузить список CRM.', 'Не удалось подключить CRM.', 'Не удалось проверить данные CRM.', 'Не удалось импортировать данные CRM.', 'Ошибка соединения с сервером.', 'Проверьте данные CRM заново перед импортом.'],
  en: ['Couldn’t load the CRM list.', 'Couldn’t connect the CRM.', 'Couldn’t check the CRM data.', 'Couldn’t import the CRM data.', 'Couldn’t reach the server.', 'Check the CRM data again before importing.'],
  es: ['No se pudo cargar la lista de CRM.', 'No se pudo conectar el CRM.', 'No se pudieron comprobar los datos del CRM.', 'No se pudieron importar los datos del CRM.', 'No se pudo conectar con el servidor.', 'Vuelve a comprobar los datos del CRM antes de importarlos.'],
  fr: ['Impossible de charger la liste des CRM.', 'Impossible de connecter le CRM.', 'Impossible de vérifier les données du CRM.', 'Impossible d’importer les données du CRM.', 'Impossible de joindre le serveur.', 'Vérifiez à nouveau les données du CRM avant de les importer.'],
  de: ['Die CRM-Liste konnte nicht geladen werden.', 'Das CRM konnte nicht verbunden werden.', 'Die CRM-Daten konnten nicht geprüft werden.', 'Die CRM-Daten konnten nicht importiert werden.', 'Der Server war nicht erreichbar.', 'Prüfen Sie die CRM-Daten vor dem Import erneut.'],
  el: ['Δεν ήταν δυνατή η φόρτωση της λίστας CRM.', 'Δεν ήταν δυνατή η σύνδεση του CRM.', 'Δεν ήταν δυνατός ο έλεγχος των δεδομένων CRM.', 'Δεν ήταν δυνατή η εισαγωγή των δεδομένων CRM.', 'Δεν ήταν δυνατή η σύνδεση με τον διακομιστή.', 'Ελέγξτε ξανά τα δεδομένα CRM πριν τα εισαγάγετε.'],
  tr: ['CRM listesi yüklenemedi.', 'CRM bağlanamadı.', 'CRM verileri kontrol edilemedi.', 'CRM verileri içe aktarılamadı.', 'Sunucuya bağlanılamadı.', 'İçe aktarmadan önce CRM verilerini yeniden kontrol edin.'],
  ar: ['تعذّر تحميل قائمة أنظمة CRM.', 'تعذّر ربط نظام CRM.', 'تعذّر التحقّق من بيانات CRM.', 'تعذّر استيراد بيانات CRM.', 'تعذّر الاتصال بالخادم.', 'راجع بيانات CRM مجددًا قبل الاستيراد.'],
  th: ['โหลดรายการ CRM ไม่สำเร็จ', 'เชื่อมต่อ CRM ไม่สำเร็จ', 'ตรวจสอบข้อมูล CRM ไม่สำเร็จ', 'นำเข้าข้อมูล CRM ไม่สำเร็จ', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'ตรวจสอบข้อมูล CRM อีกครั้งก่อนนำเข้า'],
  hy: ['Չհաջողվեց բեռնել CRM համակարգերի ցանկը։', 'Չհաջողվեց միացնել CRM-ը։', 'Չհաջողվեց ստուգել CRM-ի տվյալները։', 'Չհաջողվեց ներմուծել CRM-ի տվյալները։', 'Չհաջողվեց կապվել սերվերի հետ։', 'Ներմուծելուց առաջ նորից ստուգեք CRM-ի տվյալները։'],
  ha: ['An kasa loda jerin CRM.', 'An kasa haɗa CRM.', 'An kasa duba bayanan CRM.', 'An kasa shigo da bayanan CRM.', 'An kasa haɗuwa da uwar garken.', 'Sake duba bayanan CRM kafin shigo da su.'],
  kk: ['CRM тізімі жүктелмеді.', 'CRM жүйесін қосу мүмкін болмады.', 'CRM деректерін тексеру мүмкін болмады.', 'CRM деректерін импорттау мүмкін болмады.', 'Серверге қосылу мүмкін болмады.', 'Импорттау алдында CRM деректерін қайта тексеріңіз.'],
};
