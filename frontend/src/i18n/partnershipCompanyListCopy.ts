import type { Language } from './LanguageContext.logic';

export const partnershipCompanyListCopy: Record<Language, readonly [
  group: string, selectedSearch: string, allGroups: string, loaded: string, loadMore: string,
  attention: string, currentStep: string, filter: string, all: string, suitable: string, needsDecision: string, excluded: string,
]> = {
  ru: ['Группа компаний', 'Выбранный поиск партнёров', 'Все группы', 'Загружено {count} из {total} записей', 'Загрузить ещё', 'Требуют внимания', 'Текущий шаг по партнёрствам', 'Фильтр компаний', 'Все', 'Подходящие', 'Нужно решение', 'Исключённые'],
  en: ['Company group', 'Selected partner search', 'All groups', 'Loaded {count} of {total} records', 'Load more', 'Needs attention', 'Current partnership step', 'Filter companies', 'All', 'Suitable', 'Decision needed', 'Excluded'],
  es: ['Grupo de empresas', 'Búsqueda de socios seleccionada', 'Todos los grupos', 'Cargados {count} de {total} registros', 'Cargar más', 'Requieren atención', 'Paso actual de la colaboración', 'Filtrar empresas', 'Todas', 'Adecuadas', 'Pendientes de decisión', 'Excluidas'],
  fr: ['Groupe d’entreprises', 'Recherche de partenaires sélectionnée', 'Tous les groupes', '{count} fiches chargées sur {total}', 'Charger la suite', 'À examiner', 'Étape en cours pour les partenariats', 'Filtrer les entreprises', 'Toutes', 'Pertinentes', 'Décision requise', 'Exclues'],
  de: ['Unternehmensgruppe', 'Ausgewählte Partnersuche', 'Alle Gruppen', '{count} von {total} Einträgen geladen', 'Mehr laden', 'Erfordert Aufmerksamkeit', 'Aktueller Schritt bei Partnerschaften', 'Unternehmen filtern', 'Alle', 'Geeignet', 'Entscheidung ausstehend', 'Ausgeschlossen'],
  el: ['Ομάδα επιχειρήσεων', 'Επιλεγμένη αναζήτηση συνεργατών', 'Όλες οι ομάδες', 'Φορτώθηκαν {count} από {total} εγγραφές', 'Φόρτωση περισσότερων', 'Χρειάζονται προσοχή', 'Τρέχον βήμα συνεργασιών', 'Φίλτρο επιχειρήσεων', 'Όλες', 'Κατάλληλες', 'Χρειάζεται απόφαση', 'Εξαιρέθηκαν'],
  tr: ['Şirket grubu', 'Seçili iş ortağı araması', 'Tüm gruplar', '{total} kayıttan {count} tanesi yüklendi', 'Daha fazla yükle', 'İnceleme gerekiyor', 'İş ortaklığında mevcut adım', 'Şirketleri filtrele', 'Tümü', 'Uygun', 'Karar bekliyor', 'Hariç tutulanlar'],
  ar: ['مجموعة الشركات', 'بحث الشركاء المحدد', 'جميع المجموعات', 'تم تحميل {count} من أصل {total} سجلًا', 'تحميل المزيد', 'تحتاج إلى متابعة', 'خطوة الشراكات الحالية', 'تصفية الشركات', 'الكل', 'مناسبة', 'تحتاج إلى قرار', 'مستبعدة'],
  th: ['กลุ่มบริษัท', 'การค้นหาพาร์ตเนอร์ที่เลือก', 'ทุกกลุ่ม', 'โหลดแล้ว {count} จาก {total} รายการ', 'โหลดเพิ่ม', 'ต้องตรวจสอบ', 'ขั้นตอนปัจจุบันของงานพาร์ตเนอร์', 'กรองบริษัท', 'ทั้งหมด', 'เหมาะสม', 'รอตัดสินใจ', 'คัดออก'],
  hy: ['Ընկերությունների խումբ', 'Գործընկերների ընտրված որոնումը', 'Բոլոր խմբերը', 'Բեռնվել է {count} գրառում՝ {total}-ից', 'Բեռնել ավելին', 'Ուշադրություն են պահանջում', 'Գործընկերության ընթացիկ քայլը', 'Զտել ընկերությունները', 'Բոլորը', 'Համապատասխան', 'Որոշում է պետք', 'Բացառված'],
  ha: ['Rukunin kamfanoni', 'Binciken abokan hulɗa da aka zaɓa', 'Duk rukunoni', 'An loda bayanai {count} cikin {total}', 'Loda ƙari', 'Ana buƙatar dubawa', 'Matakin haɗin gwiwa na yanzu', 'Tace kamfanoni', 'Duka', 'Masu dacewa', 'Ana buƙatar shawara', 'Waɗanda aka cire'],
  kk: ['Компаниялар тобы', 'Таңдалған серіктес іздеуі', 'Барлық топтар', '{total} жазбаның {count}-і жүктелді', 'Тағы жүктеу', 'Назар аудару керек', 'Серіктестік бойынша қазіргі қадам', 'Компанияларды сүзу', 'Барлығы', 'Лайықты', 'Шешім қажет', 'Алып тасталған'],
};
