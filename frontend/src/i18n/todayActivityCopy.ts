import type { Language } from './LanguageContext.logic';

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
