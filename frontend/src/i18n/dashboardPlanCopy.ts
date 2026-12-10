import type { Language } from './LanguageContext.logic';

type DashboardPlanCopy = readonly [
  current: string, upgrade: string, preview: string, next: string, choose: string,
  noPlan: string, accessError: string, materialsError: string, retry: string,
];

export const dashboardPlanCopy: Record<Language, DashboardPlanCopy> = {
  ru: ['Текущий тариф', 'Доступно на другом тарифе', 'Пример результата', 'Следующий шаг', 'Выбрать тариф', 'Без тарифа', 'Не удалось обновить доступ. Текущий бизнес сохранён.', 'Не удалось обновить подготовленные материалы.', 'Повторить'],
  en: ['Current plan', 'Available on another plan', 'Example result', 'Next step', 'Choose a plan', 'No plan', 'Could not refresh access. Your business selection was saved.', 'Could not refresh the prepared materials.', 'Try again'],
  es: ['Plan actual', 'Disponible en otro plan', 'Ejemplo de resultado', 'Siguiente paso', 'Elegir un plan', 'Sin plan', 'No se pudo actualizar el acceso. Se guardó el negocio seleccionado.', 'No se pudieron actualizar los materiales preparados.', 'Volver a intentar'],
  fr: ['Offre actuelle', 'Disponible avec une autre offre', 'Exemple de résultat', 'Étape suivante', 'Choisir une offre', 'Sans offre', 'Impossible d’actualiser l’accès. Votre établissement reste sélectionné.', 'Impossible d’actualiser les supports préparés.', 'Réessayer'],
  de: ['Aktueller Tarif', 'In einem anderen Tarif verfügbar', 'Beispielergebnis', 'Nächster Schritt', 'Tarif auswählen', 'Kein Tarif', 'Der Zugriff konnte nicht aktualisiert werden. Die Unternehmensauswahl bleibt gespeichert.', 'Die vorbereiteten Inhalte konnten nicht aktualisiert werden.', 'Erneut versuchen'],
  el: ['Τρέχον πακέτο', 'Διαθέσιμο σε άλλο πακέτο', 'Παράδειγμα αποτελέσματος', 'Επόμενο βήμα', 'Επιλογή πακέτου', 'Χωρίς πακέτο', 'Η πρόσβαση δεν ενημερώθηκε. Η επιλογή επιχείρησης αποθηκεύτηκε.', 'Δεν ήταν δυνατή η ενημέρωση του υλικού.', 'Δοκιμάστε ξανά'],
  tr: ['Mevcut paket', 'Başka bir pakette kullanılabilir', 'Örnek sonuç', 'Sonraki adım', 'Paket seç', 'Paket yok', 'Erişim yenilenemedi. İşletme seçiminiz kaydedildi.', 'Hazırlanan içerikler güncellenemedi.', 'Tekrar dene'],
  ar: ['الخطة الحالية', 'متاح ضمن خطة أخرى', 'مثال على النتيجة', 'الخطوة التالية', 'اختر خطة', 'بدون خطة', 'تعذّر تحديث صلاحيات الوصول. بقي نشاطك التجاري محددًا.', 'تعذّر تحديث المواد المُعدّة.', 'حاول مرة أخرى'],
  th: ['แพ็กเกจปัจจุบัน', 'ใช้ได้ในแพ็กเกจอื่น', 'ตัวอย่างผลลัพธ์', 'ขั้นตอนถัดไป', 'เลือกแพ็กเกจ', 'ยังไม่มีแพ็กเกจ', 'อัปเดตสิทธิ์ไม่ได้ ระบบบันทึกธุรกิจที่เลือกไว้แล้ว', 'อัปเดตเนื้อหาที่เตรียมไว้ไม่ได้', 'ลองอีกครั้ง'],
  hy: ['Ընթացիկ փաթեթ', 'Հասանելի է մեկ այլ փաթեթով', 'Արդյունքի օրինակ', 'Հաջորդ քայլը', 'Ընտրել փաթեթը', 'Առանց փաթեթի', 'Չհաջողվեց թարմացնել հասանելիությունը։ Բիզնեսի ընտրությունը պահպանվել է։', 'Չհաջողվեց թարմացնել պատրաստված նյութերը։', 'Փորձել կրկին'],
  ha: ['Tsarin yanzu', 'Akwai a wani tsari', 'Misalin sakamako', 'Mataki na gaba', 'Zaɓi tsari', 'Babu tsari', 'An kasa sabunta izini. An adana kasuwancin da ka zaɓa.', 'An kasa sabunta kayan da aka shirya.', 'Sake gwadawa'],
  kk: ['Қазіргі тариф', 'Басқа тарифте қолжетімді', 'Нәтиже үлгісі', 'Келесі қадам', 'Тарифті таңдау', 'Тариф жоқ', 'Кіру рұқсаттары жаңартылмады. Таңдалған бизнес сақталды.', 'Дайын материалдар жаңартылмады.', 'Қайталау'],
};
