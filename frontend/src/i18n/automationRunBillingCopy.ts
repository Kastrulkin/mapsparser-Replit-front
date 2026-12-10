import type { Language } from './LanguageContext.logic';

type RunBillingCopy = readonly [charges: string, action: string, events: string, noId: string, entry: string, reserve: string, settle: string, release: string];

export const automationRunBillingCopy: Record<Language, RunBillingCopy> = {
  ru: ['Списания', 'Действие', 'События', 'Без идентификатора', 'Запись о списании', 'Резервирование', 'Списание', 'Снятие резерва'],
  en: ['Charges', 'Action', 'Events', 'No action ID', 'Billing entry', 'Reservation', 'Charge', 'Reservation released'],
  es: ['Cargos', 'Acción', 'Eventos', 'Sin ID de acción', 'Registro de facturación', 'Reserva', 'Cargo', 'Reserva liberada'],
  fr: ['Débits', 'Action', 'Événements', 'Aucun identifiant d’action', 'Écriture de facturation', 'Réservation', 'Débit', 'Réservation libérée'],
  de: ['Abbuchungen', 'Aktion', 'Ereignisse', 'Keine Aktions-ID', 'Abrechnungseintrag', 'Reservierung', 'Abbuchung', 'Reservierung aufgehoben'],
  el: ['Χρεώσεις', 'Ενέργεια', 'Συμβάντα', 'Χωρίς αναγνωριστικό ενέργειας', 'Εγγραφή χρέωσης', 'Δέσμευση', 'Χρέωση', 'Αποδέσμευση'],
  tr: ['Kesintiler', 'İşlem', 'Olaylar', 'İşlem kimliği yok', 'Faturalandırma kaydı', 'Rezervasyon', 'Kesinti', 'Rezervasyon kaldırıldı'],
  ar: ['الخصومات', 'إجراء', 'الأحداث', 'لا يوجد معرّف للإجراء', 'قيد الفوترة', 'حجز', 'خصم', 'إلغاء الحجز'],
  th: ['ยอดหักเครดิต', 'การดำเนินการ', 'เหตุการณ์', 'ไม่มีรหัสการดำเนินการ', 'รายการเรียกเก็บ', 'กันเครดิต', 'หักเครดิต', 'คืนเครดิตที่กันไว้'],
  hy: ['Գանձումներ', 'Գործողություն', 'Իրադարձություններ', 'Գործողության ID չկա', 'Գանձման գրառում', 'Պահուստավորում', 'Գանձում', 'Պահուստի ազատում'],
  ha: ['Kuɗin da aka cire', 'Aiki', 'Abubuwan da suka faru', 'Babu ID na aikin', 'Bayanan caji', 'Keɓewa', 'Cire kuɗi', 'An saki ajiyar kuɗi'],
  kk: ['Шегерімдер', 'Әрекет', 'Оқиғалар', 'Әрекет идентификаторы жоқ', 'Төлем жазбасы', 'Резервтеу', 'Шегеру', 'Резервті босату'],
};
