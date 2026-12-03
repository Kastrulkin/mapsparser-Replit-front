import type { Language } from './LanguageContext.logic';

export const calendarGenerationCopy: Record<Language, readonly [
  heading: string, count: string, progress: string, stages: string,
  reviews: string, holidays: string, competitors: string, topics: string, writing: string,
]> = {
  ru: ['Подготавливаем контент', '{current} из {total} публикаций', 'Подготовка контент-плана', 'Подготовка публикаций', 'Анализируем отзывы', 'Проверяем праздники', 'Анализируем конкурентов', 'Подбираем темы', 'Пишем публикации'],
  en: ['Preparing content', '{current} of {total} posts', 'Content plan progress', 'Preparing your posts', 'Checking reviews', 'Checking holidays', 'Checking competitors', 'Choosing topics', 'Writing posts'],
  es: ['Preparando el contenido', '{current} de {total} publicaciones', 'Progreso del plan de contenidos', 'Preparación de publicaciones', 'Revisando reseñas', 'Comprobando días festivos', 'Analizando competidores', 'Eligiendo temas', 'Redactando publicaciones'],
  fr: ['Préparation du contenu', '{current} publications sur {total}', 'Progression du calendrier éditorial', 'Préparation des publications', 'Analyse des avis', 'Vérification des jours fériés', 'Analyse des concurrents', 'Choix des sujets', 'Rédaction des publications'],
  de: ['Inhalte werden vorbereitet', '{current} von {total} Beiträgen', 'Fortschritt des Redaktionsplans', 'Beiträge vorbereiten', 'Bewertungen prüfen', 'Feiertage prüfen', 'Wettbewerber prüfen', 'Themen auswählen', 'Beiträge schreiben'],
  el: ['Προετοιμασία περιεχομένου', '{current} από {total} δημοσιεύσεις', 'Πρόοδος πλάνου περιεχομένου', 'Προετοιμασία δημοσιεύσεων', 'Έλεγχος αξιολογήσεων', 'Έλεγχος αργιών', 'Ανάλυση ανταγωνιστών', 'Επιλογή θεμάτων', 'Σύνταξη δημοσιεύσεων'],
  tr: ['İçerik hazırlanıyor', '{total} gönderiden {current} tanesi', 'İçerik planı ilerlemesi', 'Gönderiler hazırlanıyor', 'Yorumlar inceleniyor', 'Tatil günleri kontrol ediliyor', 'Rakipler inceleniyor', 'Konular seçiliyor', 'Gönderiler yazılıyor'],
  ar: ['جارٍ إعداد المحتوى', '{current} من أصل {total} منشورًا', 'تقدّم إعداد خطة المحتوى', 'إعداد المنشورات', 'مراجعة التقييمات', 'التحقّق من العطلات', 'تحليل المنافسين', 'اختيار المواضيع', 'كتابة المنشورات'],
  th: ['กำลังเตรียมเนื้อหา', '{current} จาก {total} โพสต์', 'ความคืบหน้าของแผนเนื้อหา', 'การเตรียมโพสต์', 'ตรวจสอบรีวิว', 'ตรวจสอบวันหยุด', 'วิเคราะห์คู่แข่ง', 'เลือกหัวข้อ', 'เขียนโพสต์'],
  hy: ['Բովանդակությունը պատրաստվում է', '{total} հրապարակումից՝ {current}', 'Բովանդակության պլանի ընթացքը', 'Հրապարակումների պատրաստում', 'Կարծիքների ուսումնասիրություն', 'Տոների ստուգում', 'Մրցակիցների ուսումնասիրություն', 'Թեմաների ընտրություն', 'Հրապարակումների շարադրում'],
  ha: ['Ana shirya abun ciki', 'Wallafa {current} cikin {total}', 'Ci gaban shirin abun ciki', 'Shirya wallafe-wallafe', 'Duba ra’ayoyin kwastomomi', 'Duba ranakun hutu', 'Nazarin masu gasa', 'Zaɓen batutuwa', 'Rubuta wallafe-wallafe'],
  kk: ['Контент дайындалып жатыр', '{total} жазбаның {current}-і', 'Контент жоспарын дайындау барысы', 'Жазбаларды дайындау', 'Пікірлерді талдау', 'Мереке күндерін тексеру', 'Бәсекелестерді талдау', 'Тақырыптарды таңдау', 'Жазбаларды жазу'],
};
