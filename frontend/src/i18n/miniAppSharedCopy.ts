import type { Language } from './LanguageContext.logic';

export const miniAppSharedCopy: Record<Language, readonly [
  all: string, active: string, archived: string, complete: string, draft: string,
  planned: string, fresh: string, running: string, failed: string, unknown: string,
]> = {
  ru: ['Все', 'Активна', 'Архив', 'Готово', 'Черновик', 'Запланировано', 'Актуально', 'В работе', 'Ошибка', 'Статус не указан'],
  en: ['All', 'Active', 'Archived', 'Done', 'Draft', 'Scheduled', 'Up to date', 'In progress', 'Error', 'Status not specified'],
  de: ['Alle', 'Aktiv', 'Archiviert', 'Erledigt', 'Entwurf', 'Geplant', 'Aktuell', 'In Arbeit', 'Fehler', 'Kein Status angegeben'],
  fr: ['Tous', 'Actif', 'Archivé', 'Terminé', 'Brouillon', 'Planifié', 'À jour', 'En cours', 'Erreur', 'Statut non indiqué'],
  es: ['Todos', 'Activo', 'Archivado', 'Listo', 'Borrador', 'Programado', 'Al día', 'En curso', 'Error', 'Estado sin indicar'],
  el: ['Όλα', 'Ενεργό', 'Στο αρχείο', 'Ολοκληρώθηκε', 'Πρόχειρο', 'Προγραμματισμένο', 'Ενημερωμένο', 'Σε εξέλιξη', 'Σφάλμα', 'Δεν έχει οριστεί κατάσταση'],
  tr: ['Tümü', 'Etkin', 'Arşivlendi', 'Tamamlandı', 'Taslak', 'Planlandı', 'Güncel', 'İşleniyor', 'Hata', 'Durum belirtilmemiş'],
  ar: ['الكل', 'نشط', 'مؤرشف', 'مكتمل', 'مسودة', 'مجدول', 'محدّث', 'قيد التنفيذ', 'خطأ', 'الحالة غير محددة'],
  th: ['ทั้งหมด', 'เปิดใช้งาน', 'เก็บถาวร', 'เสร็จแล้ว', 'ฉบับร่าง', 'ตั้งเวลาแล้ว', 'เป็นข้อมูลล่าสุด', 'กำลังดำเนินการ', 'ข้อผิดพลาด', 'ไม่ระบุสถานะ'],
  hy: ['Բոլորը', 'Ակտիվ', 'Արխիվացված', 'Ավարտված', 'Սևագիր', 'Պլանավորված', 'Թարմացված', 'Ընթացքի մեջ', 'Սխալ', 'Կարգավիճակը նշված չէ'],
  ha: ['Duka', 'Yana aiki', 'A ma’ajiya', 'An gama', 'Daftari', 'An tsara', 'An sabunta', 'Ana aiki', 'Kuskure', 'Ba a bayyana matsayi ba'],
  kk: ['Барлығы', 'Белсенді', 'Мұрағатталған', 'Дайын', 'Нобай', 'Жоспарланған', 'Жаңартылған', 'Орындалып жатыр', 'Қате', 'Күйі көрсетілмеген'],
};
