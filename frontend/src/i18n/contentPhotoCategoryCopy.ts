import type { Language } from './LanguageContext.logic';

const keys = [
  'entrance', 'interior', 'team', 'process', 'result', 'details', 'atmosphere', 'child', 'children',
  'classroom', 'event', 'events', 'facade', 'people', 'product', 'service', 'signboard', 'workspace',
  'before_after', 'play_zone', 'first_haircut', 'parents', 'unknown',
];

const labels: Record<Language, readonly string[]> = {
  ru: ['Вход и вывеска', 'Интерьер', 'Команда', 'Процесс', 'Результат', 'Детали', 'Атмосфера', 'Ребёнок', 'Дети', 'Учебное пространство', 'Событие', 'События', 'Фасад', 'Люди', 'Продукт', 'Услуга', 'Вывеска', 'Рабочее пространство', 'До и после', 'Игровая зона', 'Первая стрижка', 'Родители рядом', 'Фото бизнеса'],
  en: ['Entrance and signage', 'Interior', 'Team', 'Work in progress', 'Results', 'Details', 'Atmosphere', 'Child', 'Children', 'Learning space', 'Event', 'Events', 'Facade', 'People', 'Product', 'Service', 'Signage', 'Workspace', 'Before and after', 'Play area', 'First haircut', 'Parents nearby', 'Business photo'],
  es: ['Entrada y rótulo', 'Interior', 'Equipo', 'Proceso', 'Resultados', 'Detalles', 'Ambiente', 'Niño', 'Niños', 'Espacio de aprendizaje', 'Evento', 'Eventos', 'Fachada', 'Personas', 'Producto', 'Servicio', 'Rótulo', 'Espacio de trabajo', 'Antes y después', 'Zona de juegos', 'Primer corte de pelo', 'Padres cerca', 'Foto del negocio'],
  fr: ['Entrée et enseigne', 'Intérieur', 'Équipe', 'Travail en cours', 'Résultats', 'Détails', 'Ambiance', 'Enfant', 'Enfants', 'Espace d’apprentissage', 'Événement', 'Événements', 'Façade', 'Personnes', 'Produit', 'Prestation', 'Enseigne', 'Espace de travail', 'Avant et après', 'Espace de jeu', 'Première coupe', 'Parents à proximité', 'Photo de l’établissement'],
  de: ['Eingang und Schild', 'Innenraum', 'Team', 'Arbeitsablauf', 'Ergebnisse', 'Details', 'Atmosphäre', 'Kind', 'Kinder', 'Lernbereich', 'Veranstaltung', 'Veranstaltungen', 'Fassade', 'Menschen', 'Produkt', 'Leistung', 'Schild', 'Arbeitsbereich', 'Vorher und nachher', 'Spielbereich', 'Erster Haarschnitt', 'Eltern in der Nähe', 'Foto des Betriebs'],
  el: ['Είσοδος και πινακίδα', 'Εσωτερικός χώρος', 'Ομάδα', 'Δουλειά σε εξέλιξη', 'Αποτελέσματα', 'Λεπτομέρειες', 'Ατμόσφαιρα', 'Παιδί', 'Παιδιά', 'Χώρος μάθησης', 'Εκδήλωση', 'Εκδηλώσεις', 'Πρόσοψη', 'Άνθρωποι', 'Προϊόν', 'Υπηρεσία', 'Πινακίδα', 'Χώρος εργασίας', 'Πριν και μετά', 'Χώρος παιχνιδιού', 'Πρώτο κούρεμα', 'Γονείς κοντά', 'Φωτογραφία επιχείρησης'],
  tr: ['Giriş ve tabela', 'İç mekân', 'Ekip', 'Çalışma süreci', 'Sonuçlar', 'Ayrıntılar', 'Ortam', 'Çocuk', 'Çocuklar', 'Eğitim alanı', 'Etkinlik', 'Etkinlikler', 'Dış cephe', 'İnsanlar', 'Ürün', 'Hizmet', 'Tabela', 'Çalışma alanı', 'Öncesi ve sonrası', 'Oyun alanı', 'İlk saç kesimi', 'Yakındaki ebeveynler', 'İşletme fotoğrafı'],
  ar: ['المدخل واللافتة', 'الديكور الداخلي', 'الفريق', 'العمل أثناء تنفيذه', 'النتائج', 'التفاصيل', 'الأجواء', 'طفل', 'أطفال', 'مساحة التعلّم', 'فعالية', 'فعاليات', 'الواجهة', 'الأشخاص', 'المنتج', 'الخدمة', 'اللافتة', 'مساحة العمل', 'قبل وبعد', 'منطقة اللعب', 'أول قصة شعر', 'الأهل بالقرب من الطفل', 'صورة النشاط التجاري'],
  th: ['ทางเข้าและป้ายร้าน', 'ภายในร้าน', 'ทีมงาน', 'ขั้นตอนทำงาน', 'ผลงาน', 'รายละเอียด', 'บรรยากาศ', 'เด็ก', 'กลุ่มเด็ก', 'พื้นที่เรียนรู้', 'กิจกรรม', 'กิจกรรมต่าง ๆ', 'หน้าร้าน', 'ผู้คน', 'สินค้า', 'บริการ', 'ป้ายร้าน', 'พื้นที่ทำงาน', 'ก่อนและหลัง', 'พื้นที่เล่น', 'ตัดผมครั้งแรก', 'ผู้ปกครองอยู่ใกล้ ๆ', 'รูปธุรกิจ'],
  hy: ['Մուտք և ցուցանակ', 'Ինտերիեր', 'Թիմ', 'Աշխատանքի ընթացք', 'Արդյունքներ', 'Մանրամասներ', 'Մթնոլորտ', 'Երեխա', 'Երեխաներ', 'Ուսումնական տարածք', 'Միջոցառում', 'Միջոցառումներ', 'Ճակատային մաս', 'Մարդիկ', 'Ապրանք', 'Ծառայություն', 'Ցուցանակ', 'Աշխատանքային տարածք', 'Առաջ և հետո', 'Խաղային տարածք', 'Առաջին սանրվածք', 'Ծնողները մոտակայքում', 'Բիզնեսի լուսանկար'],
  ha: ['Ƙofar shiga da allo', 'Cikin wuri', 'Ma’aikata', 'Yadda ake aiki', 'Sakamako', 'Ƙananan bayanai', 'Yanayin wuri', 'Yaro', 'Yara', 'Wurin koyo', 'Taro', 'Tarurruka', 'Gaban gini', 'Mutane', 'Kaya', 'Hidima', 'Allon suna', 'Wurin aiki', 'Kafin da bayan', 'Wurin wasa', 'Aski na farko', 'Iyaye a kusa', 'Hoton kasuwanci'],
  kk: ['Кіреберіс пен маңдайша', 'Интерьер', 'Команда', 'Жұмыс барысы', 'Нәтиже', 'Детальдар', 'Атмосфера', 'Бала', 'Балалар', 'Оқу кеңістігі', 'Іс-шара', 'Іс-шаралар', 'Қасбет', 'Адамдар', 'Өнім', 'Қызмет', 'Маңдайша', 'Жұмыс кеңістігі', 'Дейін және кейін', 'Ойын аймағы', 'Алғашқы шаш қию', 'Ата-анасы қасында', 'Бизнес фотосы'],
};

export function contentPhotoCategoryLabel(language: Language, value?: string) {
  const key = value?.trim().toLowerCase() || 'unknown';
  const fallback = labels[language][keys.indexOf('unknown')];
  const exact = labels[language][keys.indexOf(key)];
  if (exact) return exact;
  const parts = key.split('_').map(part => labels[language][keys.indexOf(part)]).filter(Boolean);
  return parts.length ? new Intl.ListFormat(language).format(parts) : fallback;
}
