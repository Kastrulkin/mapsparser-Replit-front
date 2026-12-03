import type { Language } from './LanguageContext.logic';

export const calendarCardCopy: Record<Language, readonly [
  move: string, locked: string, channels: string, connected: string, disconnected: string,
]> = {
  ru: ['Перетащите публикацию на другую дату', 'Публикацию уже начали размещать или разместили. Перенести её нельзя.', 'Каналы публикации', 'подключён', 'не подключён'],
  en: ['Drag the post to another date', 'Publishing has started or finished, so the date can’t be changed.', 'Publishing channels', 'connected', 'not connected'],
  es: ['Arrastra la publicación a otra fecha', 'La publicación ya empezó o terminó, por lo que la fecha no se puede cambiar.', 'Canales de publicación', 'conectado', 'sin conectar'],
  fr: ['Faites glisser la publication vers une autre date', 'La mise en ligne a commencé ou est terminée. La date ne peut plus être modifiée.', 'Canaux de publication', 'connecté', 'non connecté'],
  de: ['Ziehen Sie den Beitrag auf ein anderes Datum', 'Die Veröffentlichung läuft bereits oder ist abgeschlossen. Das Datum kann nicht mehr geändert werden.', 'Veröffentlichungskanäle', 'verbunden', 'nicht verbunden'],
  el: ['Σύρετε τη δημοσίευση σε άλλη ημερομηνία', 'Η δημοσίευση έχει ήδη ξεκινήσει ή ολοκληρωθεί. Η ημερομηνία δεν μπορεί να αλλάξει.', 'Κανάλια δημοσίευσης', 'συνδεδεμένο', 'μη συνδεδεμένο'],
  tr: ['Gönderiyi başka bir tarihe sürükleyin', 'Yayımlama başladı veya tamamlandı. Tarih değiştirilemez.', 'Yayın kanalları', 'bağlı', 'bağlı değil'],
  ar: ['اسحب المنشور إلى تاريخ آخر', 'بدأ النشر أو اكتمل، لذا لا يمكن تغيير التاريخ.', 'قنوات النشر', 'متصلة', 'غير متصلة'],
  th: ['ลากโพสต์ไปยังวันที่อื่น', 'เริ่มเผยแพร่หรือเผยแพร่เสร็จแล้ว จึงเปลี่ยนวันที่ไม่ได้', 'ช่องทางเผยแพร่', 'เชื่อมต่อแล้ว', 'ยังไม่เชื่อมต่อ'],
  hy: ['Քաշեք գրառումը մեկ այլ ամսաթվի վրա', 'Հրապարակումը սկսվել կամ ավարտվել է։ Ամսաթիվը փոխել հնարավոր չէ։', 'Հրապարակման ալիքներ', 'միացված է', 'միացված չէ'],
  ha: ['Ja wallafar zuwa wata rana', 'An fara wallafawa ko an gama. Ba za a iya canza ranar ba.', 'Tashoshin wallafawa', 'an haɗa', 'ba a haɗa ba'],
  kk: ['Жазбаны басқа күнге сүйреңіз', 'Жариялау басталып кетті немесе аяқталды. Күнін өзгерту мүмкін емес.', 'Жариялау арналары', 'қосылған', 'қосылмаған'],
};
