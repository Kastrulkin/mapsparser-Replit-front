import type { Language } from './LanguageContext.logic';
import { partnershipIntakeMapCopy } from './partnershipIntakeMapCopy';

type SourceCopy = readonly [
  document: string, manual: string, noSource: string, documentImport: string,
  manualAddition: string, mapSearch: string, noProvider: string, filtered: string,
];

export const partnershipSourceCopy: Record<Language, SourceCopy> = {
  ru: ['Документ', 'Ручной ввод', 'Источник не указан', 'Импорт из документа', 'Добавлено вручную', 'Поиск на картах', 'Провайдер не указан', 'Показаны компании из лучшего источника: {source}'],
  en: ['Document', 'Manual entry', 'Source not specified', 'Imported from a document', 'Added manually', 'Map search', 'Provider not specified', 'Showing companies from the top source: {source}'],
  es: ['Documento', 'Entrada manual', 'Fuente sin indicar', 'Importado desde un documento', 'Añadido manualmente', 'Búsqueda en mapas', 'Proveedor sin indicar', 'Empresas de la mejor fuente: {source}'],
  fr: ['Document', 'Saisie manuelle', 'Source non indiquée', 'Importé depuis un document', 'Ajouté manuellement', 'Recherche sur la carte', 'Fournisseur non indiqué', 'Entreprises de la meilleure source : {source}'],
  de: ['Dokument', 'Manuelle Eingabe', 'Keine Quelle angegeben', 'Aus einem Dokument importiert', 'Manuell hinzugefügt', 'Kartensuche', 'Kein Anbieter angegeben', 'Unternehmen aus der besten Quelle: {source}'],
  el: ['Έγγραφο', 'Χειροκίνητη εισαγωγή', 'Δεν δηλώθηκε πηγή', 'Εισαγωγή από έγγραφο', 'Προστέθηκε χειροκίνητα', 'Αναζήτηση στον χάρτη', 'Δεν δηλώθηκε πάροχος', 'Επιχειρήσεις από την καλύτερη πηγή: {source}'],
  tr: ['Belge', 'Elle giriş', 'Kaynak belirtilmedi', 'Belgeden içe aktarıldı', 'Elle eklendi', 'Haritada arama', 'Sağlayıcı belirtilmedi', 'En iyi kaynaktan gelen şirketler: {source}'],
  ar: ['مستند', 'إدخال يدوي', 'المصدر غير محدد', 'استيراد من مستند', 'أُضيف يدويًا', 'بحث على الخرائط', 'المزوّد غير محدد', 'عرض الشركات من أفضل مصدر: {source}'],
  th: ['เอกสาร', 'กรอกเอง', 'ไม่ระบุแหล่งที่มา', 'นำเข้าจากเอกสาร', 'เพิ่มด้วยตนเอง', 'ค้นหาบนแผนที่', 'ไม่ระบุผู้ให้บริการ', 'แสดงบริษัทจากแหล่งที่ดีที่สุด: {source}'],
  ha: ['Takarda', 'Shigar da hannu', 'Ba a bayyana tushe ba', 'An shigo daga takarda', 'An ƙara da hannu', 'Bincike a taswira', 'Ba a bayyana mai samarwa ba', 'Kamfanoni daga mafi kyawun tushe: {source}'],
  hy: ['Փաստաթուղթ', 'Ձեռքով մուտքագրում', 'Աղբյուրը նշված չէ', 'Ներմուծված է փաստաթղթից', 'Ավելացված է ձեռքով', 'Որոնում քարտեզում', 'Մատակարարը նշված չէ', 'Ցուցադրվում են լավագույն աղբյուրի ընկերությունները՝ {source}'],
  kk: ['Құжат', 'Қолмен енгізу', 'Дереккөз көрсетілмеген', 'Құжаттан импортталған', 'Қолмен қосылған', 'Картадан іздеу', 'Провайдер көрсетілмеген', 'Үздік дереккөзден табылған компаниялар: {source}'],
};

export function partnershipSourceLabel(language: Language, kind?: string, provider?: string): string {
  const [document, manual, noSource, documentImport, manualAddition, mapSearch, noProvider] = partnershipSourceCopy[language];
  const yandex = partnershipIntakeMapCopy[language][3];
  const rawKind = String(kind || '').trim();
  const rawProvider = String(provider || '').trim();
  const normalizedKind = rawKind.toLowerCase();
  const normalizedProvider = rawProvider.toLowerCase();
  const kindLabel = normalizedKind.includes('yandex') ? yandex
    : normalizedKind.includes('2gis') ? (language === 'ru' ? '2ГИС' : '2GIS')
    : normalizedKind.includes('google_doc') ? document
    : normalizedKind === 'google_maps' ? 'Google Maps'
    : normalizedKind.includes('manual') ? manual
    : rawKind || noSource;
  const providerLabel = normalizedProvider.includes('google_doc') ? documentImport
    : normalizedProvider.includes('manual') ? manualAddition
    : ['yandex', '2gis', 'google_maps'].some(map => normalizedProvider.includes(map)) ? mapSearch
    : rawProvider || noProvider;
  return `${kindLabel} · ${providerLabel}`;
}

type SourceFeedback = readonly [
  alreadyInPilot: string, pilotError: string, moved: string, noCompanies: string,
  flowError: string, skipped: string, errors: string, noDrafts: string,
  queueError: string, noApproved: string, queueReady: string,
];

export const partnershipSourceFeedback: Record<Language, SourceFeedback> = {
  ru: ['Все компании из лучшего источника уже в пилотной группе.', 'Не удалось переместить компании в пилотную группу.', 'В пилотную группу добавлено: {count} · {source}', 'В лучшем источнике пока нет компаний.', 'Не удалось подготовить компании из лучшего источника.', 'Пропущены из-за нехватки данных', 'Ошибки', 'Для лучшего источника пока нет писем для очереди.', 'Не удалось подготовить очередь для лучшего источника.', 'Для очереди не осталось утверждённых писем.', 'Очередь подготовлена · {source}'],
  en: ['All companies from the top source are already in the pilot group.', 'Could not move companies to the pilot group.', 'Added to the pilot group: {count} · {source}', 'There are no companies from the top source yet.', 'Could not prepare companies from the top source.', 'Skipped because data was missing', 'Errors', 'There are no messages to queue for the top source yet.', 'Could not prepare the queue for the top source.', 'No approved messages remain to queue.', 'Queue prepared · {source}'],
  es: ['Todas las empresas de la mejor fuente ya están en el grupo piloto.', 'No se pudieron mover las empresas al grupo piloto.', 'Añadidas al grupo piloto: {count} · {source}', 'Aún no hay empresas de la mejor fuente.', 'No se pudieron preparar las empresas de la mejor fuente.', 'Omitidas por falta de datos', 'Errores', 'Aún no hay mensajes de la mejor fuente para poner en cola.', 'No se pudo preparar la cola para la mejor fuente.', 'No quedan mensajes aprobados para poner en cola.', 'Cola preparada · {source}'],
  fr: ['Toutes les entreprises de la meilleure source sont déjà dans le groupe pilote.', 'Impossible de déplacer les entreprises dans le groupe pilote.', 'Ajouts au groupe pilote : {count} · {source}', 'Aucune entreprise ne provient encore de la meilleure source.', 'Impossible de préparer les entreprises de la meilleure source.', 'Ignorées faute de données', 'Erreurs', 'Aucun message de la meilleure source à mettre en file pour le moment.', 'Impossible de préparer la file pour la meilleure source.', 'Il ne reste aucun message validé à mettre en file.', 'File préparée · {source}'],
  de: ['Alle Unternehmen aus der besten Quelle sind bereits in der Pilotgruppe.', 'Die Unternehmen konnten nicht in die Pilotgruppe verschoben werden.', 'Zur Pilotgruppe hinzugefügt: {count} · {source}', 'Es gibt noch keine Unternehmen aus der besten Quelle.', 'Die Unternehmen aus der besten Quelle konnten nicht vorbereitet werden.', 'Wegen fehlender Daten übersprungen', 'Fehler', 'Für die beste Quelle gibt es noch keine Nachrichten für die Warteschlange.', 'Die Warteschlange für die beste Quelle konnte nicht vorbereitet werden.', 'Es gibt keine weiteren freigegebenen Nachrichten für die Warteschlange.', 'Warteschlange vorbereitet · {source}'],
  el: ['Όλες οι επιχειρήσεις της καλύτερης πηγής είναι ήδη στην πιλοτική ομάδα.', 'Δεν ήταν δυνατή η μεταφορά στην πιλοτική ομάδα.', 'Προστέθηκαν στην πιλοτική ομάδα: {count} · {source}', 'Δεν υπάρχουν ακόμη επιχειρήσεις από την καλύτερη πηγή.', 'Δεν ήταν δυνατή η προετοιμασία των επιχειρήσεων της καλύτερης πηγής.', 'Παραλείφθηκαν λόγω ελλιπών δεδομένων', 'Σφάλματα', 'Δεν υπάρχουν μηνύματα από την καλύτερη πηγή για την ουρά.', 'Δεν ήταν δυνατή η προετοιμασία της ουράς για την καλύτερη πηγή.', 'Δεν απομένουν εγκεκριμένα μηνύματα για την ουρά.', 'Η ουρά είναι έτοιμη · {source}'],
  tr: ['En iyi kaynaktan gelen şirketlerin tümü pilot grupta.', 'Şirketler pilot gruba taşınamadı.', 'Pilot gruba eklenen: {count} · {source}', 'En iyi kaynaktan gelen şirket yok.', 'En iyi kaynaktan gelen şirketler hazırlanamadı.', 'Eksik veri nedeniyle atlandı', 'Hatalar', 'En iyi kaynak için kuyruğa alınacak mesaj yok.', 'En iyi kaynak için kuyruk hazırlanamadı.', 'Kuyruğa alınacak onaylı mesaj kalmadı.', 'Kuyruk hazır · {source}'],
  ar: ['جميع الشركات من أفضل مصدر موجودة بالفعل في المجموعة التجريبية.', 'تعذّر نقل الشركات إلى المجموعة التجريبية.', 'أُضيف إلى المجموعة التجريبية: {count} · {source}', 'لا توجد شركات من أفضل مصدر بعد.', 'تعذّر تجهيز الشركات من أفضل مصدر.', 'تم تخطيها بسبب نقص البيانات', 'الأخطاء', 'لا توجد رسائل من أفضل مصدر لإضافتها إلى قائمة الانتظار بعد.', 'تعذّر تجهيز قائمة الانتظار لأفضل مصدر.', 'لا توجد رسائل معتمدة متبقية لإضافتها إلى القائمة.', 'تم تجهيز قائمة الانتظار · {source}'],
  th: ['บริษัทจากแหล่งที่ดีที่สุดอยู่ในกลุ่มทดลองครบแล้ว', 'ย้ายบริษัทเข้ากลุ่มทดลองไม่สำเร็จ', 'เพิ่มเข้ากลุ่มทดลองแล้ว: {count} · {source}', 'ยังไม่มีบริษัทจากแหล่งที่ดีที่สุด', 'เตรียมบริษัทจากแหล่งที่ดีที่สุดไม่สำเร็จ', 'ข้ามเนื่องจากข้อมูลไม่ครบ', 'ข้อผิดพลาด', 'ยังไม่มีข้อความจากแหล่งที่ดีที่สุดให้เพิ่มเข้าคิว', 'เตรียมคิวสำหรับแหล่งที่ดีที่สุดไม่สำเร็จ', 'ไม่มีข้อความที่อนุมัติแล้วเหลือให้เพิ่มเข้าคิว', 'เตรียมคิวแล้ว · {source}'],
  ha: ['Duk kamfanonin daga mafi kyawun tushe sun riga sun shiga rukunin gwaji.', 'An kasa matsar da kamfanonin zuwa rukunin gwaji.', 'An ƙara zuwa rukunin gwaji: {count} · {source}', 'Babu kamfanoni daga mafi kyawun tushe tukuna.', 'An kasa shirya kamfanonin daga mafi kyawun tushe.', 'An tsallake saboda rashin bayanai', 'Kurakurai', 'Babu saƙonnin da za a saka a jerin daga mafi kyawun tushe tukuna.', 'An kasa shirya jerin saƙonni na mafi kyawun tushe.', 'Babu sauran saƙonnin da aka amince da su don sakawa a jerin.', 'An shirya jerin saƙonni · {source}'],
  hy: ['Լավագույն աղբյուրի բոլոր ընկերություններն արդեն փորձնական խմբում են։', 'Չհաջողվեց ընկերություններին տեղափոխել փորձնական խումբ։', 'Փորձնական խմբում ավելացվել է՝ {count} · {source}', 'Լավագույն աղբյուրից դեռ ընկերություններ չկան։', 'Չհաջողվեց նախապատրաստել լավագույն աղբյուրից ստացված ընկերությունները։', 'Բաց է թողնվել տվյալների պակասի պատճառով', 'Սխալներ', 'Լավագույն աղբյուրից դեռ հերթում ավելացնելու հաղորդագրություններ չկան։', 'Չհաջողվեց նախապատրաստել լավագույն աղբյուրի ուղարկման հերթը։', 'Հերթում ավելացնելու հաստատված հաղորդագրություններ չեն մնացել։', 'Ուղարկման հերթը պատրաստ է · {source}'],
  kk: ['Үздік дереккөздегі компаниялардың бәрі пилоттық топта.', 'Компанияларды пилоттық топқа ауыстыру мүмкін болмады.', 'Пилоттық топқа қосылды: {count} · {source}', 'Үздік дереккөзден әзірге компания табылмады.', 'Үздік дереккөздегі компанияларды дайындау мүмкін болмады.', 'Дерек жетіспегендіктен өткізіп жіберілді', 'Қателер', 'Үздік дереккөзден кезекке қосатын хат әзірге жоқ.', 'Үздік дереккөз үшін кезек дайындау мүмкін болмады.', 'Кезекке қосатын мақұлданған хат қалмады.', 'Кезек дайындалды · {source}'],
};
