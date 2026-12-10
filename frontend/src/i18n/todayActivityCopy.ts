import { ruCountLabel } from '@/lib/ruPlural';
import type { Language } from './LanguageContext.logic';
import { localizedNumberFormat } from './localizedNumberFormat';

export const todayActivityCopy: Record<Language, readonly [
  event: string, unread: string, read: string, postApproved: string, approved: string,
  attention: string, decision: string, next: string, due: string,
]> = {
  ru: ['Новое событие', 'Не просмотрено', 'Просмотрено', 'Пост согласован', 'Согласовано', 'Нужно внимание', 'Ждёт решения', 'Следующий шаг', 'Срок'],
  en: ['New activity', 'Unseen', 'Seen', 'Post approved', 'Approved', 'Needs attention', 'Awaiting your decision', 'Next step', 'Due'],
  es: ['Nueva actividad', 'Sin ver', 'Visto', 'Publicación aprobada', 'Aprobado', 'Requiere atención', 'Pendiente de decisión', 'Siguiente paso', 'Fecha límite'],
  fr: ['Nouvelle activité', 'Non consulté', 'Consulté', 'Publication approuvée', 'Approuvé', 'À vérifier', 'En attente de votre décision', 'Étape suivante', 'Échéance'],
  de: ['Neue Aktivität', 'Noch nicht angesehen', 'Angesehen', 'Beitrag freigegeben', 'Freigegeben', 'Erfordert Aufmerksamkeit', 'Entscheidung ausstehend', 'Nächster Schritt', 'Fällig'],
  el: ['Νέα δραστηριότητα', 'Δεν προβλήθηκε', 'Προβλήθηκε', 'Η ανάρτηση εγκρίθηκε', 'Εγκρίθηκε', 'Χρειάζεται προσοχή', 'Εκκρεμεί απόφαση', 'Επόμενο βήμα', 'Προθεσμία'],
  tr: ['Yeni etkinlik', 'Görülmedi', 'Görüldü', 'Gönderi onaylandı', 'Onaylandı', 'İlgilenmeniz gerekiyor', 'Karar bekliyor', 'Sonraki adım', 'Son tarih'],
  ar: ['نشاط جديد', 'لم يُعرض بعد', 'تم عرضه', 'تمت الموافقة على المنشور', 'تمت الموافقة', 'يحتاج إلى انتباه', 'بانتظار قرارك', 'الخطوة التالية', 'الموعد النهائي'],
  th: ['กิจกรรมใหม่', 'ยังไม่ได้ดู', 'ดูแล้ว', 'อนุมัติโพสต์แล้ว', 'อนุมัติแล้ว', 'ต้องตรวจสอบ', 'รอการตัดสินใจ', 'ขั้นตอนถัดไป', 'ครบกำหนด'],
  hy: ['Նոր իրադարձություն', 'Չի դիտվել', 'Դիտվել է', 'Գրառումը հաստատվել է', 'Հաստատվել է', 'Ուշադրություն է պահանջում', 'Սպասում է որոշման', 'Հաջորդ քայլը', 'Վերջնաժամկետ'],
  ha: ['Sabon abu', 'Ba a duba ba', 'An duba', 'An amince da rubutun', 'An amince', 'Yana buƙatar kulawa', 'Ana jiran shawararka', 'Mataki na gaba', 'Wa’adi'],
  kk: ['Жаңа оқиға', 'Қаралмаған', 'Қаралған', 'Жазба мақұлданды', 'Мақұлданды', 'Назар аудару қажет', 'Шешім күтілуде', 'Келесі қадам', 'Мерзімі'],
};

export function todayActivityTime(language: Language, value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleString(language, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const messageCountCopy: Record<Exclude<Language, 'ru'>, string> = {
  en: 'Messages: {count}',
  es: 'Mensajes: {count}',
  fr: 'Messages : {count}',
  de: 'Nachrichten: {count}',
  el: 'Μηνύματα: {count}',
  tr: 'Mesaj sayısı: {count}',
  ar: 'عدد الرسائل: {count}',
  th: 'จำนวนข้อความ: {count}',
  hy: 'Հաղորդագրությունների քանակը՝ {count}',
  ha: 'Yawan saƙonni: {count}',
  kk: 'Хабарлама саны: {count}',
};

export function todayMessageCount(language: Language, count?: number) {
  if (!count) return '';
  if (language === 'ru') return ruCountLabel(count, 'сообщение', 'сообщения', 'сообщений');
  return messageCountCopy[language].replace('{count}', localizedNumberFormat(language).format(count));
}

export const todayPulseCopy: Record<Language, readonly [sources: string, feed: string, empty: string]> = {
  ru: ['Источники', 'Вся лента', 'Свежих тем пока нет.'],
  en: ['Sources', 'Open feed', 'No new topics yet.'],
  es: ['Fuentes', 'Abrir el feed', 'Todavía no hay temas nuevos.'],
  fr: ['Sources', 'Voir le fil', 'Aucun nouveau sujet pour le moment.'],
  de: ['Quellen', 'Feed öffnen', 'Noch keine neuen Themen.'],
  el: ['Πηγές', 'Άνοιγμα ροής', 'Δεν υπάρχουν ακόμη νέα θέματα.'],
  tr: ['Kaynaklar', 'Akışı aç', 'Henüz yeni konu yok.'],
  ar: ['المصادر', 'فتح الموجز', 'لا توجد مواضيع جديدة حتى الآن.'],
  th: ['แหล่งข้อมูล', 'เปิดฟีด', 'ยังไม่มีหัวข้อใหม่'],
  hy: ['Աղբյուրներ', 'Բացել լրահոսը', 'Դեռ նոր թեմաներ չկան։'],
  ha: ['Tushe', 'Buɗe jerin labarai', 'Babu sabbin batutuwa tukuna.'],
  kk: ['Дереккөздер', 'Лентаны ашу', 'Әзірге жаңа тақырып жоқ.'],
};

export const todayWorkCopy: Record<Language, readonly [
  partialData: string, recent: string, otherTasks: string, inProgress: string,
]> = {
  ru: ['Часть данных пока недоступна.', 'Недавние результаты', 'Другие задачи', 'Работа идёт'],
  en: ['Some data is temporarily unavailable.', 'Recent results', 'Other tasks', 'Work in progress'],
  es: ['Algunos datos no están disponibles por el momento.', 'Resultados recientes', 'Otras tareas', 'Trabajo en curso'],
  fr: ['Certaines données sont temporairement indisponibles.', 'Résultats récents', 'Autres tâches', 'Travail en cours'],
  de: ['Einige Daten sind vorübergehend nicht verfügbar.', 'Neueste Ergebnisse', 'Weitere Aufgaben', 'Laufende Arbeiten'],
  el: ['Ορισμένα δεδομένα δεν είναι προσωρινά διαθέσιμα.', 'Πρόσφατα αποτελέσματα', 'Άλλες εργασίες', 'Εργασίες σε εξέλιξη'],
  tr: ['Bazı veriler şu anda kullanılamıyor.', 'Son sonuçlar', 'Diğer görevler', 'Devam eden işler'],
  ar: ['بعض البيانات غير متاحة مؤقتًا.', 'أحدث النتائج', 'مهام أخرى', 'أعمال قيد التنفيذ'],
  th: ['ข้อมูลบางส่วนยังไม่พร้อมใช้งาน', 'ผลลัพธ์ล่าสุด', 'งานอื่น ๆ', 'งานที่กำลังดำเนินการ'],
  hy: ['Որոշ տվյալներ ժամանակավորապես անհասանելի են։', 'Վերջին արդյունքները', 'Այլ առաջադրանքներ', 'Ընթացիկ աշխատանքներ'],
  ha: ['Wasu bayanai ba sa samuwa a yanzu.', 'Sakamakon baya-bayan nan', 'Sauran ayyuka', 'Ayyukan da ake yi'],
  kk: ['Кейбір деректер әзірге қолжетімсіз.', 'Соңғы нәтижелер', 'Басқа тапсырмалар', 'Орындалып жатқан жұмыс'],
};

export const todayRecentResultsCopy: Record<Language, readonly [empty: string, preparedPost: string]> = {
  ru: ['За сутки новых результатов нет', 'Пост подготовлен'],
  en: ['No new results in the past 24 hours', 'Post prepared'],
  es: ['No hay resultados nuevos en las últimas 24 horas', 'Publicación preparada'],
  fr: ['Aucun nouveau résultat au cours des dernières 24 heures', 'Publication préparée'],
  de: ['Keine neuen Ergebnisse in den letzten 24 Stunden', 'Beitrag vorbereitet'],
  el: ['Δεν υπάρχουν νέα αποτελέσματα τις τελευταίες 24 ώρες', 'Η ανάρτηση είναι έτοιμη'],
  tr: ['Son 24 saatte yeni sonuç yok', 'Gönderi hazır'],
  ar: ['لا توجد نتائج جديدة في آخر 24 ساعة', 'تم إعداد المنشور'],
  th: ['ไม่มีผลลัพธ์ใหม่ในช่วง 24 ชั่วโมงที่ผ่านมา', 'เตรียมโพสต์แล้ว'],
  hy: ['Վերջին 24 ժամում նոր արդյունքներ չկան', 'Գրառումը պատրաստ է'],
  ha: ['Babu sabon sakamako a cikin awa 24 da suka wuce', 'An shirya wallafa'],
  kk: ['Соңғы 24 сағатта жаңа нәтиже жоқ', 'Жазба дайын'],
};
