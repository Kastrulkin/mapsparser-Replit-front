import type { Language } from './LanguageContext.logic';

export const financeTransactionsCopy: Record<Language, readonly [
  title: string, limit: string, services: string, notes: string, cancel: string, save: string,
  deletePrompt: string, cost: string, business: string, current: string, keep: string, confirm: string,
  transaction: string, undated: string, edit: string, remove: string, empty: string, date: string, amount: string,
]> = {
  ru: ['Журнал операций', 'До 100 последних записей', 'Услуги через запятую', 'Комментарий', 'Отмена', 'Сохранить', 'Удалить операцию на {amount}? Это изменит финансовую аналитику.', 'Стоимость в кредитах', 'Бизнес', 'Текущий', 'Оставить', 'Подтвердить удаление', 'Операция', 'Без даты', 'Изменить', 'Удалить', 'Операций пока нет.', 'Дата операции', 'Сумма'],
  en: ['Transaction history', 'Up to 100 recent entries', 'Services, separated by commas', 'Note', 'Cancel', 'Save', 'Delete the transaction for {amount}? This will change your financial reports.', 'Cost in credits', 'Business', 'Current', 'Keep', 'Confirm deletion', 'Transaction', 'No date', 'Edit', 'Delete', 'No transactions yet.', 'Transaction date', 'Amount'],
  es: ['Historial de operaciones', 'Hasta 100 registros recientes', 'Servicios separados por comas', 'Nota', 'Cancelar', 'Guardar', '¿Eliminar la operación de {amount}? Esto cambiará los informes financieros.', 'Coste en créditos', 'Negocio', 'Actual', 'Conservar', 'Confirmar eliminación', 'Operación', 'Sin fecha', 'Editar', 'Eliminar', 'Aún no hay operaciones.', 'Fecha de la operación', 'Importe'],
  fr: ['Historique des opérations', 'Jusqu’à 100 opérations récentes', 'Prestations séparées par des virgules', 'Note', 'Annuler', 'Enregistrer', 'Supprimer l’opération de {amount} ? Cela modifiera vos rapports financiers.', 'Coût en crédits', 'Entreprise', 'Actuelle', 'Conserver', 'Confirmer la suppression', 'Opération', 'Sans date', 'Modifier', 'Supprimer', 'Aucune opération pour le moment.', 'Date de l’opération', 'Montant'],
  de: ['Buchungsverlauf', 'Bis zu 100 aktuelle Buchungen', 'Leistungen durch Kommas trennen', 'Notiz', 'Abbrechen', 'Speichern', 'Die Buchung über {amount} löschen? Das ändert Ihre Finanzauswertungen.', 'Kosten in Credits', 'Unternehmen', 'Aktuelles Unternehmen', 'Behalten', 'Löschen bestätigen', 'Buchung', 'Ohne Datum', 'Bearbeiten', 'Löschen', 'Noch keine Buchungen vorhanden.', 'Buchungsdatum', 'Betrag'],
  el: ['Ιστορικό συναλλαγών', 'Έως 100 πρόσφατες εγγραφές', 'Υπηρεσίες χωρισμένες με κόμμα', 'Σημείωση', 'Ακύρωση', 'Αποθήκευση', 'Να διαγραφεί η συναλλαγή των {amount}; Θα αλλάξουν οι οικονομικές αναφορές σας.', 'Κόστος σε πιστώσεις', 'Επιχείρηση', 'Τρέχουσα', 'Διατήρηση', 'Επιβεβαίωση διαγραφής', 'Συναλλαγή', 'Χωρίς ημερομηνία', 'Επεξεργασία', 'Διαγραφή', 'Δεν υπάρχουν ακόμη συναλλαγές.', 'Ημερομηνία συναλλαγής', 'Ποσό'],
  tr: ['İşlem geçmişi', 'En son 100 kayıt', 'Hizmetleri virgülle ayırın', 'Not', 'İptal', 'Kaydet', '{amount} tutarındaki işlem silinsin mi? Finans raporlarınız değişecek.', 'Kredi maliyeti', 'İşletme', 'Mevcut işletme', 'Koru', 'Silmeyi onayla', 'İşlem', 'Tarih yok', 'Düzenle', 'Sil', 'Henüz işlem yok.', 'İşlem tarihi', 'Tutar'],
  ar: ['سجل المعاملات', 'أحدث المعاملات، حتى ١٠٠ سجل', 'افصل الخدمات بفواصل', 'ملاحظة', 'إلغاء', 'حفظ', 'هل تريد حذف المعاملة بقيمة {amount}؟ سيؤثر ذلك في تقاريرك المالية.', 'التكلفة بالرصيد', 'النشاط التجاري', 'النشاط الحالي', 'الإبقاء', 'تأكيد الحذف', 'معاملة', 'بلا تاريخ', 'تعديل', 'حذف', 'لا توجد معاملات بعد.', 'تاريخ المعاملة', 'المبلغ'],
  th: ['ประวัติธุรกรรม', 'แสดงรายการล่าสุดสูงสุด 100 รายการ', 'คั่นชื่อบริการด้วยจุลภาค', 'หมายเหตุ', 'ยกเลิก', 'บันทึก', 'ลบรายการยอด {amount} หรือไม่? การลบจะเปลี่ยนรายงานการเงิน', 'ค่าใช้จ่ายเป็นเครดิต', 'ธุรกิจ', 'ธุรกิจปัจจุบัน', 'เก็บไว้', 'ยืนยันการลบ', 'ธุรกรรม', 'ไม่มีวันที่', 'แก้ไข', 'ลบ', 'ยังไม่มีธุรกรรม', 'วันที่ทำรายการ', 'จำนวนเงิน'],
  hy: ['Գործարքների պատմություն', 'Մինչև 100 վերջին գրառում', 'Ծառայությունները՝ ստորակետերով բաժանված', 'Նշում', 'Չեղարկել', 'Պահպանել', 'Ջնջե՞լ {amount} գումարով գործարքը։ Դա կփոխի ֆինանսական հաշվետվությունները։', 'Արժեքը կրեդիտներով', 'Բիզնես', 'Ընթացիկ', 'Պահել', 'Հաստատել ջնջումը', 'Գործարք', 'Առանց ամսաթվի', 'Խմբագրել', 'Ջնջել', 'Գործարքներ դեռ չկան։', 'Գործարքի ամսաթիվը', 'Գումար'],
  ha: ['Tarihin ma’amaloli', 'Sabbin bayanai har 100', 'Raba ayyuka da waƙafi', 'Bayani', 'Soke', 'Adana', 'A goge ma’amalar {amount}? Hakan zai canza rahotannin kuɗi.', 'Kuɗi a kiredit', 'Kasuwanci', 'Na yanzu', 'Ajiye', 'Tabbatar da gogewa', 'Ma’amala', 'Babu kwanan wata', 'Gyara', 'Goge', 'Babu ma’amaloli tukuna.', 'Kwanan watan ma’amala', 'Adadin kuɗi'],
  kk: ['Операциялар тарихы', 'Соңғы 100 жазбаға дейін', 'Қызметтерді үтірмен бөліңіз', 'Ескертпе', 'Бас тарту', 'Сақтау', '{amount} сомасындағы операцияны жою керек пе? Бұл қаржы есептерін өзгертеді.', 'Құны, кредитпен', 'Бизнес', 'Ағымдағы', 'Қалдыру', 'Жоюды растау', 'Операция', 'Күні көрсетілмеген', 'Өзгерту', 'Жою', 'Операциялар әзірге жоқ.', 'Операция күні', 'Сома'],
};

export const financeTransactionErrors: Record<Language, readonly [
  load: string, save: string, preview: string, remove: string,
]> = {
  ru: ['Не удалось загрузить операции.', 'Не удалось сохранить операцию.', 'Не удалось проверить операцию перед удалением.', 'Не удалось удалить операцию.'],
  en: ['Couldn’t load transactions.', 'Couldn’t save the transaction.', 'Couldn’t check the transaction before deletion.', 'Couldn’t delete the transaction.'],
  es: ['No se pudieron cargar las operaciones.', 'No se pudo guardar la operación.', 'No se pudo comprobar la operación antes de eliminarla.', 'No se pudo eliminar la operación.'],
  fr: ['Impossible de charger les opérations.', 'Impossible d’enregistrer l’opération.', 'Impossible de vérifier l’opération avant sa suppression.', 'Impossible de supprimer l’opération.'],
  de: ['Die Buchungen konnten nicht geladen werden.', 'Die Buchung konnte nicht gespeichert werden.', 'Die Buchung konnte vor dem Löschen nicht geprüft werden.', 'Die Buchung konnte nicht gelöscht werden.'],
  el: ['Δεν ήταν δυνατή η φόρτωση των συναλλαγών.', 'Δεν ήταν δυνατή η αποθήκευση της συναλλαγής.', 'Δεν ήταν δυνατός ο έλεγχος της συναλλαγής πριν από τη διαγραφή.', 'Δεν ήταν δυνατή η διαγραφή της συναλλαγής.'],
  tr: ['İşlemler yüklenemedi.', 'İşlem kaydedilemedi.', 'İşlem silinmeden önce kontrol edilemedi.', 'İşlem silinemedi.'],
  ar: ['تعذّر تحميل المعاملات.', 'تعذّر حفظ المعاملة.', 'تعذّر التحقّق من المعاملة قبل حذفها.', 'تعذّر حذف المعاملة.'],
  th: ['โหลดธุรกรรมไม่สำเร็จ', 'บันทึกธุรกรรมไม่สำเร็จ', 'ตรวจสอบธุรกรรมก่อนลบไม่สำเร็จ', 'ลบธุรกรรมไม่สำเร็จ'],
  hy: ['Չհաջողվեց բեռնել գործարքները։', 'Չհաջողվեց պահպանել գործարքը։', 'Չհաջողվեց ստուգել գործարքը ջնջելուց առաջ։', 'Չհաջողվեց ջնջել գործարքը։'],
  ha: ['An kasa loda ma’amaloli.', 'An kasa adana ma’amalar.', 'An kasa duba ma’amalar kafin gogewa.', 'An kasa goge ma’amalar.'],
  kk: ['Операциялар жүктелмеді.', 'Операция сақталмады.', 'Операцияны жою алдында тексеру мүмкін болмады.', 'Операцияны жою мүмкін болмады.'],
};
