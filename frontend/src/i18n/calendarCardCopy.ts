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

export const calendarEmptyCopy: Record<Language, readonly [
  label: string, title: string, description: string, create: string, example: string,
]> = {
  ru: ['ИИ-маркетолог', 'Ваш календарь пока пуст', 'LocalOS подготовит план публикаций для карт и соцсетей. В календаре можно проверить темы и даты.', 'Создать первый план', 'Пост готов'],
  en: ['AI marketing assistant', 'Your calendar is empty', 'LocalOS can plan posts for maps and social media. Review the topics and dates in your calendar.', 'Create your first plan', 'Post ready'],
  es: ['Asistente de marketing con IA', 'Tu calendario está vacío', 'LocalOS puede planificar publicaciones para mapas y redes sociales. Revisa los temas y las fechas en tu calendario.', 'Crear tu primer plan', 'Publicación lista'],
  fr: ['Assistant marketing IA', 'Votre calendrier est vide', 'LocalOS peut préparer un calendrier de publications pour les cartes et les réseaux sociaux. Vérifiez les sujets et les dates dans votre calendrier.', 'Créer votre premier calendrier', 'Texte prêt'],
  de: ['KI-Marketingassistent', 'Ihr Kalender ist leer', 'LocalOS kann Beiträge für Kartendienste und soziale Medien planen. Prüfen Sie Themen und Termine im Kalender.', 'Ersten Plan erstellen', 'Beitrag fertig'],
  el: ['Βοηθός μάρκετινγκ με ΤΝ', 'Το ημερολόγιό σας είναι κενό', 'Το LocalOS μπορεί να προγραμματίσει περιεχόμενο για χάρτες και κοινωνικά δίκτυα. Δείτε τα θέματα και τις ημερομηνίες στο ημερολόγιό σας.', 'Δημιουργία πρώτου πλάνου', 'Κείμενο έτοιμο'],
  tr: ['Yapay zekâ pazarlama asistanı', 'Takviminiz boş', 'LocalOS haritalar ve sosyal medya için gönderi planı hazırlayabilir. Konuları ve tarihleri takvimde inceleyin.', 'İlk planı oluştur', 'Gönderi hazır'],
  ar: ['مساعد تسويق بالذكاء الاصطناعي', 'تقويمك فارغ', 'يمكن لـ LocalOS إعداد خطة منشورات للخرائط ووسائل التواصل. راجع المواضيع والتواريخ في التقويم.', 'إنشاء خطتك الأولى', 'المنشور جاهز'],
  th: ['ผู้ช่วยการตลาด AI', 'ปฏิทินของคุณยังว่าง', 'LocalOS ช่วยวางแผนโพสต์สำหรับแผนที่และโซเชียลมีเดียได้ คุณตรวจสอบหัวข้อและวันที่ได้ในปฏิทิน', 'สร้างแผนแรก', 'โพสต์พร้อมแล้ว'],
  hy: ['Մարքեթինգի ԱԲ օգնական', 'Ձեր օրացույցը դատարկ է', 'LocalOS-ը կարող է պլանավորել հրապարակումներ քարտեզների և սոցիալական ցանցերի համար։ Ստուգեք թեմաներն ու ամսաթվերը օրացույցում։', 'Ստեղծել առաջին պլանը', 'Գրառումը պատրաստ է'],
  ha: ['Mataimakin tallatawa na AI', 'Kalandarku babu komai', 'LocalOS zai iya tsara wallafe-wallafe don taswira da kafofin sada zumunta. Duba batutuwa da ranaku a kalandarku.', 'Ƙirƙiri shirinku na farko', 'Wallafa ta shirya'],
  kk: ['ЖИ маркетинг көмекшісі', 'Күнтізбеңіз бос', 'LocalOS карталар мен әлеуметтік желілерге жазба жоспарын дайындай алады. Тақырыптар мен күндерді күнтізбеден тексеріңіз.', 'Алғашқы жоспарды жасау', 'Жазба дайын'],
};

export const calendarMoveCopy: Record<Language, readonly [moved: string, failed: string]> = {
  ru: ['Публикация перенесена на {date}.', 'Не удалось перенести публикацию'],
  en: ['Post moved to {date}.', 'Couldn’t move the post.'],
  es: ['Publicación movida al {date}.', 'No se pudo mover la publicación.'],
  fr: ['Publication déplacée au {date}.', 'Impossible de déplacer la publication.'],
  de: ['Beitrag auf den {date} verschoben.', 'Der Beitrag konnte nicht verschoben werden.'],
  el: ['Η δημοσίευση μεταφέρθηκε στις {date}.', 'Δεν ήταν δυνατή η μεταφορά της δημοσίευσης.'],
  tr: ['Gönderi {date} tarihine taşındı.', 'Gönderi taşınamadı.'],
  ar: ['تم نقل المنشور إلى {date}.', 'تعذّر نقل المنشور.'],
  th: ['ย้ายโพสต์ไปวันที่ {date} แล้ว', 'ย้ายโพสต์ไม่ได้'],
  hy: ['Գրառումը տեղափոխվել է նոր ամսաթվի՝ {date}։', 'Չհաջողվեց տեղափոխել գրառումը։'],
  ha: ['An matsar da wallafar zuwa {date}.', 'An kasa matsar da wallafar.'],
  kk: ['Жазба {date} күніне ауыстырылды.', 'Жазбаны ауыстыру мүмкін болмады.'],
};

export const contentLoadFailure: Record<Language, string> = {
  ru: 'Не удалось загрузить контент.',
  en: 'Couldn’t load your content.',
  es: 'No se pudo cargar el contenido.',
  fr: 'Impossible de charger votre contenu.',
  de: 'Ihre Inhalte konnten nicht geladen werden.',
  el: 'Δεν ήταν δυνατή η φόρτωση του περιεχομένου σας.',
  tr: 'İçerikleriniz yüklenemedi.',
  ar: 'تعذّر تحميل المحتوى.',
  th: 'โหลดเนื้อหาไม่ได้',
  hy: 'Չհաջողվեց բեռնել բովանդակությունը։',
  ha: 'An kasa loda abun cikinku.',
  kk: 'Контентті жүктеу мүмкін болмады.',
};
