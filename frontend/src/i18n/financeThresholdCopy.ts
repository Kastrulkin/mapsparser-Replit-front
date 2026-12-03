import type { Language } from './LanguageContext.logic';

export const financeThresholdCopy: Record<Language, readonly [
  title: string, count: string, customized: string, custom: string, standard: string,
  greenMin: string, greenMax: string, yellowMin: string, yellowMax: string, red: string,
  reset: string, saving: string, save: string, saved: string, resetDone: string,
  loadError: string, saveError: string, resetError: string,
]> = {
  ru: ['Целевые показатели', 'Показателей', 'Настроено', 'Своя норма', 'Базовая норма', 'Зелёная зона, от', 'Зелёная зона, до', 'Жёлтая зона, от', 'Жёлтая зона, до', 'Правило красной зоны', 'Сбросить', 'Сохраняем…', 'Сохранить', 'Нормы сохранены, рекомендации пересчитаны.', 'Восстановлены базовые нормы.', 'Не удалось загрузить нормы.', 'Не удалось сохранить нормы.', 'Не удалось сбросить нормы.'],
  en: ['KPI targets', 'Metrics', 'Customized', 'Custom', 'Default', 'Green zone minimum', 'Green zone maximum', 'Yellow zone minimum', 'Yellow zone maximum', 'Red zone rule', 'Reset', 'Saving…', 'Save', 'Targets saved and recommendations recalculated.', 'Default targets restored.', 'Couldn’t load targets.', 'Couldn’t save targets.', 'Couldn’t reset targets.'],
  es: ['Objetivos de indicadores', 'Indicadores', 'Personalizados', 'Personalizado', 'Predeterminado', 'Mínimo de la zona verde', 'Máximo de la zona verde', 'Mínimo de la zona amarilla', 'Máximo de la zona amarilla', 'Regla de la zona roja', 'Restablecer', 'Guardando…', 'Guardar', 'Objetivos guardados y recomendaciones recalculadas.', 'Se restauraron los objetivos predeterminados.', 'No se pudieron cargar los objetivos.', 'No se pudieron guardar los objetivos.', 'No se pudieron restablecer los objetivos.'],
  fr: ['Objectifs des indicateurs', 'Indicateurs', 'Personnalisés', 'Personnalisé', 'Par défaut', 'Minimum de la zone verte', 'Maximum de la zone verte', 'Minimum de la zone jaune', 'Maximum de la zone jaune', 'Règle de la zone rouge', 'Réinitialiser', 'Enregistrement…', 'Enregistrer', 'Objectifs enregistrés et recommandations recalculées.', 'Objectifs par défaut rétablis.', 'Impossible de charger les objectifs.', 'Impossible d’enregistrer les objectifs.', 'Impossible de réinitialiser les objectifs.'],
  de: ['Zielwerte für Kennzahlen', 'Kennzahlen', 'Angepasst', 'Individuell', 'Standard', 'Grüner Bereich: Minimum', 'Grüner Bereich: Maximum', 'Gelber Bereich: Minimum', 'Gelber Bereich: Maximum', 'Regel für den roten Bereich', 'Zurücksetzen', 'Wird gespeichert…', 'Speichern', 'Zielwerte gespeichert und Empfehlungen neu berechnet.', 'Standardwerte wiederhergestellt.', 'Zielwerte konnten nicht geladen werden.', 'Zielwerte konnten nicht gespeichert werden.', 'Zielwerte konnten nicht zurückgesetzt werden.'],
  el: ['Στόχοι δεικτών', 'Δείκτες', 'Προσαρμοσμένοι', 'Προσαρμοσμένος', 'Προεπιλογή', 'Ελάχιστο πράσινης ζώνης', 'Μέγιστο πράσινης ζώνης', 'Ελάχιστο κίτρινης ζώνης', 'Μέγιστο κίτρινης ζώνης', 'Κανόνας κόκκινης ζώνης', 'Επαναφορά', 'Αποθήκευση…', 'Αποθήκευση', 'Οι στόχοι αποθηκεύτηκαν και οι προτάσεις υπολογίστηκαν ξανά.', 'Επαναφέρθηκαν οι προεπιλεγμένοι στόχοι.', 'Δεν ήταν δυνατή η φόρτωση των στόχων.', 'Δεν ήταν δυνατή η αποθήκευση των στόχων.', 'Δεν ήταν δυνατή η επαναφορά των στόχων.'],
  tr: ['Gösterge hedefleri', 'Göstergeler', 'Özelleştirilenler', 'Özel', 'Varsayılan', 'Yeşil bölge alt sınırı', 'Yeşil bölge üst sınırı', 'Sarı bölge alt sınırı', 'Sarı bölge üst sınırı', 'Kırmızı bölge kuralı', 'Sıfırla', 'Kaydediliyor…', 'Kaydet', 'Hedefler kaydedildi ve öneriler yeniden hesaplandı.', 'Varsayılan hedefler geri yüklendi.', 'Hedefler yüklenemedi.', 'Hedefler kaydedilemedi.', 'Hedefler sıfırlanamadı.'],
  ar: ['أهداف المؤشرات', 'المؤشرات', 'المخصّصة', 'مخصّص', 'افتراضي', 'الحد الأدنى للنطاق الأخضر', 'الحد الأعلى للنطاق الأخضر', 'الحد الأدنى للنطاق الأصفر', 'الحد الأعلى للنطاق الأصفر', 'قاعدة النطاق الأحمر', 'إعادة الضبط', 'جارٍ الحفظ…', 'حفظ', 'حُفظت الأهداف وأُعيد احتساب التوصيات.', 'استُعيدت الأهداف الافتراضية.', 'تعذّر تحميل الأهداف.', 'تعذّر حفظ الأهداف.', 'تعذّر إعادة ضبط الأهداف.'],
  th: ['เป้าหมายตัวชี้วัด', 'ตัวชี้วัด', 'ปรับเอง', 'กำหนดเอง', 'ค่าเริ่มต้น', 'ค่าต่ำสุดของช่วงสีเขียว', 'ค่าสูงสุดของช่วงสีเขียว', 'ค่าต่ำสุดของช่วงสีเหลือง', 'ค่าสูงสุดของช่วงสีเหลือง', 'เงื่อนไขช่วงสีแดง', 'รีเซ็ต', 'กำลังบันทึก…', 'บันทึก', 'บันทึกเป้าหมายและคำนวณคำแนะนำใหม่แล้ว', 'คืนค่าเป้าหมายเริ่มต้นแล้ว', 'โหลดเป้าหมายไม่สำเร็จ', 'บันทึกเป้าหมายไม่สำเร็จ', 'รีเซ็ตเป้าหมายไม่สำเร็จ'],
  hy: ['Ցուցանիշների նպատակային արժեքներ', 'Ցուցանիշներ', 'Հարմարեցված', 'Անհատական', 'Սկզբնական', 'Կանաչ գոտու նվազագույնը', 'Կանաչ գոտու առավելագույնը', 'Դեղին գոտու նվազագույնը', 'Դեղին գոտու առավելագույնը', 'Կարմիր գոտու կանոնը', 'Վերականգնել', 'Պահպանվում է…', 'Պահպանել', 'Նպատակները պահպանվել են, առաջարկները՝ վերահաշվարկվել։', 'Սկզբնական նպատակները վերականգնվել են։', 'Չհաջողվեց բեռնել նպատակները։', 'Չհաջողվեց պահպանել նպատակները։', 'Չհաջողվեց վերականգնել նպատակները։'],
  ha: ['Manufofin ma’auni', 'Ma’aunai', 'Waɗanda aka keɓance', 'Na musamman', 'Na asali', 'Mafi ƙarancin yankin kore', 'Mafi girman yankin kore', 'Mafi ƙarancin yankin rawaya', 'Mafi girman yankin rawaya', 'Ƙa’idar yankin ja', 'Mayar da na asali', 'Ana adanawa…', 'Adana', 'An adana manufofi kuma an sake lissafa shawarwari.', 'An dawo da manufofin asali.', 'An kasa loda manufofi.', 'An kasa adana manufofi.', 'An kasa mayar da manufofin asali.'],
  kk: ['Мақсатты көрсеткіштер', 'Көрсеткіштер', 'Бапталғаны', 'Жеке норма', 'Бастапқы норма', 'Жасыл аймақтың төменгі шегі', 'Жасыл аймақтың жоғарғы шегі', 'Сары аймақтың төменгі шегі', 'Сары аймақтың жоғарғы шегі', 'Қызыл аймақ ережесі', 'Қалпына келтіру', 'Сақталып жатыр…', 'Сақтау', 'Нормалар сақталды, ұсыныстар қайта есептелді.', 'Бастапқы нормалар қалпына келтірілді.', 'Нормалар жүктелмеді.', 'Нормалар сақталмады.', 'Нормаларды қалпына келтіру мүмкін болмады.'],
};

const metricKeys = [
  'operating_margin', 'gross_margin', 'workplace_occupancy', 'rebooking_rate', 'no_show_rate',
  'low_margin_services_share', 'payroll_share', 'material_share', 'gross_profit_per_workplace_hour', 'revenue_per_workplace_hour',
];

const serverLabels = [
  'Операционная маржа', 'Валовая маржа', 'Загрузка рабочих мест', 'Повторная запись', 'No-show',
  'Доля низкомаржинальных услуг', 'Доля ФОТ', 'Доля материалов', 'Прибыль на кресло-час', 'Выручка на кресло-час',
];

const metricLabels: Record<Language, readonly string[]> = {
  ru: ['Операционная маржа', 'Валовая маржа', 'Загрузка рабочих мест', 'Доля повторных записей', 'Доля неявок', 'Доля низкомаржинальных услуг', 'Доля расходов на оплату труда', 'Доля расходов на материалы', 'Валовая прибыль на час рабочего места', 'Выручка на час рабочего места'],
  en: ['Operating margin', 'Gross margin', 'Workstation utilization', 'Rebooking rate', 'No-show rate', 'Share of low-margin services', 'Payroll share', 'Materials cost share', 'Gross profit per workstation hour', 'Revenue per workstation hour'],
  es: ['Margen operativo', 'Margen bruto', 'Ocupación de los puestos', 'Tasa de nuevas reservas', 'Tasa de inasistencia', 'Proporción de servicios con margen bajo', 'Proporción de gastos de personal', 'Proporción del coste de materiales', 'Beneficio bruto por hora de puesto', 'Ingresos por hora de puesto'],
  fr: ['Marge opérationnelle', 'Marge brute', 'Taux d’occupation des postes', 'Taux de reprise de rendez-vous', 'Taux d’absences', 'Part des prestations à faible marge', 'Part de la masse salariale', 'Part du coût des fournitures', 'Bénéfice brut par heure de poste', 'Chiffre d’affaires par heure de poste'],
  de: ['Operative Marge', 'Bruttomarge', 'Arbeitsplatzauslastung', 'Wiederbuchungsquote', 'Nichterscheinensquote', 'Anteil margenschwacher Leistungen', 'Personalkostenanteil', 'Materialkostenanteil', 'Bruttogewinn je Arbeitsplatzstunde', 'Umsatz je Arbeitsplatzstunde'],
  el: ['Λειτουργικό περιθώριο', 'Μικτό περιθώριο', 'Χρήση θέσεων εργασίας', 'Ποσοστό νέου ραντεβού', 'Ποσοστό μη εμφάνισης', 'Μερίδιο υπηρεσιών χαμηλού περιθωρίου', 'Μερίδιο μισθολογικού κόστους', 'Μερίδιο κόστους υλικών', 'Μικτό κέρδος ανά ώρα θέσης εργασίας', 'Έσοδα ανά ώρα θέσης εργασίας'],
  tr: ['Faaliyet kâr marjı', 'Brüt kâr marjı', 'Çalışma alanı doluluk oranı', 'Yeniden randevu oranı', 'Randevuya gelmeme oranı', 'Düşük marjlı hizmetlerin payı', 'Personel giderlerinin payı', 'Malzeme giderlerinin payı', 'Çalışma alanı başına saatlik brüt kâr', 'Çalışma alanı başına saatlik gelir'],
  ar: ['هامش الربح التشغيلي', 'هامش الربح الإجمالي', 'معدل إشغال محطات العمل', 'معدل إعادة الحجز', 'معدل عدم الحضور', 'نسبة الخدمات منخفضة الهامش', 'نسبة تكاليف الأجور', 'نسبة تكاليف المواد', 'إجمالي الربح لكل ساعة عمل للمحطة', 'الإيرادات لكل ساعة عمل للمحطة'],
  th: ['อัตรากำไรจากการดำเนินงาน', 'อัตรากำไรขั้นต้น', 'อัตราการใช้งานจุดให้บริการ', 'อัตราการนัดหมายครั้งถัดไป', 'อัตราการไม่มาตามนัด', 'สัดส่วนบริการที่มีกำไรต่ำ', 'สัดส่วนค่าแรง', 'สัดส่วนค่าวัสดุ', 'กำไรขั้นต้นต่อชั่วโมงของจุดให้บริการ', 'รายได้ต่อชั่วโมงของจุดให้บริการ'],
  hy: ['Գործառնական մարժա', 'Համախառն մարժա', 'Աշխատատեղերի զբաղվածություն', 'Կրկնակի ամրագրումների բաժին', 'Չներկայանալու բաժին', 'Ցածր մարժայով ծառայությունների բաժին', 'Աշխատավարձի ծախսերի բաժին', 'Նյութերի ծախսերի բաժին', 'Համախառն շահույթն աշխատատեղի մեկ ժամում', 'Հասույթն աշխատատեղի մեկ ժամում'],
  ha: ['Rabon ribar aiki', 'Rabon babbar riba', 'Yawan amfani da wuraren aiki', 'Yawan sake yin alƙawari', 'Yawan rashin halartar alƙawari', 'Kason ayyukan da ke da ƙarancin riba', 'Kason kuɗin albashi', 'Kason kuɗin kayan aiki', 'Babbar riba a awa ɗaya ta wurin aiki', 'Kuɗin shiga a awa ɗaya ta wurin aiki'],
  kk: ['Операциялық маржа', 'Жалпы маржа', 'Жұмыс орындарының жүктемесі', 'Қайта жазылу үлесі', 'Келмей қалу үлесі', 'Маржасы төмен қызметтер үлесі', 'Еңбекақы шығындарының үлесі', 'Материал шығындарының үлесі', 'Жұмыс орнының бір сағатына шаққандағы жалпы пайда', 'Жұмыс орнының бір сағатына шаққандағы түсім'],
};

export function financeThresholdMetricLabel(language: Language, key: string, label?: string) {
  const index = metricKeys.indexOf(key);
  if (label && label !== serverLabels[index]) return label;
  return metricLabels[language][index] ?? key.replaceAll('_', ' ');
}
