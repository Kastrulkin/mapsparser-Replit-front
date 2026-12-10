import type { Language } from './LanguageContext.logic';

export const financeRoiCopy: Record<Language, readonly [
  title: string, period: string, investment: string, returns: string, from: string, to: string,
  calculating: string, save: string, edit: string, loadError: string, saveError: string,
]> = {
  ru: ['Окупаемость вложений', 'ROI за выбранный период', 'Вложения', 'Полученная сумма', 'Начало периода', 'Конец периода', 'Считаем…', 'Рассчитать и сохранить', 'Изменить расчёт', 'Не удалось загрузить расчёт ROI.', 'Не удалось рассчитать ROI.'],
  en: ['Return on investment', 'ROI for the selected period', 'Investment', 'Amount returned', 'Start date', 'End date', 'Calculating…', 'Calculate and save', 'Edit calculation', 'Couldn’t load the ROI calculation.', 'Couldn’t calculate ROI.'],
  es: ['Rentabilidad de la inversión', 'ROI del período seleccionado', 'Inversión', 'Importe obtenido', 'Fecha de inicio', 'Fecha de fin', 'Calculando…', 'Calcular y guardar', 'Editar cálculo', 'No se pudo cargar el cálculo del ROI.', 'No se pudo calcular el ROI.'],
  fr: ['Retour sur investissement', 'ROI pour la période sélectionnée', 'Investissement', 'Montant obtenu', 'Date de début', 'Date de fin', 'Calcul en cours…', 'Calculer et enregistrer', 'Modifier le calcul', 'Impossible de charger le calcul du ROI.', 'Impossible de calculer le ROI.'],
  de: ['Kapitalrendite', 'ROI für den gewählten Zeitraum', 'Investition', 'Erzielter Betrag', 'Startdatum', 'Enddatum', 'Wird berechnet…', 'Berechnen und speichern', 'Berechnung ändern', 'Die ROI-Berechnung konnte nicht geladen werden.', 'Der ROI konnte nicht berechnet werden.'],
  el: ['Απόδοση επένδυσης', 'ROI για την επιλεγμένη περίοδο', 'Επένδυση', 'Ποσό που αποδόθηκε', 'Ημερομηνία έναρξης', 'Ημερομηνία λήξης', 'Υπολογισμός…', 'Υπολογισμός και αποθήκευση', 'Επεξεργασία υπολογισμού', 'Δεν ήταν δυνατή η φόρτωση του υπολογισμού ROI.', 'Δεν ήταν δυνατός ο υπολογισμός του ROI.'],
  tr: ['Yatırım getirisi', 'Seçilen dönemin ROI değeri', 'Yatırım', 'Elde edilen tutar', 'Başlangıç tarihi', 'Bitiş tarihi', 'Hesaplanıyor…', 'Hesapla ve kaydet', 'Hesabı düzenle', 'ROI hesabı yüklenemedi.', 'ROI hesaplanamadı.'],
  ar: ['العائد على الاستثمار', 'العائد على الاستثمار للفترة المحدّدة', 'الاستثمار', 'المبلغ المحصّل', 'تاريخ البداية', 'تاريخ النهاية', 'جارٍ الحساب…', 'احسب واحفظ', 'تعديل الحساب', 'تعذّر تحميل حساب العائد على الاستثمار.', 'تعذّر حساب العائد على الاستثمار.'],
  th: ['ผลตอบแทนจากการลงทุน', 'ROI ของช่วงเวลาที่เลือก', 'เงินลงทุน', 'ยอดที่ได้รับ', 'วันที่เริ่มต้น', 'วันที่สิ้นสุด', 'กำลังคำนวณ…', 'คำนวณและบันทึก', 'แก้ไขการคำนวณ', 'โหลดผลคำนวณ ROI ไม่สำเร็จ', 'คำนวณ ROI ไม่สำเร็จ'],
  hy: ['Ներդրման եկամտաբերություն', 'Ընտրված ժամանակահատվածի ROI', 'Ներդրում', 'Ստացված գումար', 'Սկզբի ամսաթիվ', 'Ավարտի ամսաթիվ', 'Հաշվարկվում է…', 'Հաշվարկել և պահպանել', 'Խմբագրել հաշվարկը', 'Չհաջողվեց բեռնել ROI-ի հաշվարկը։', 'Չհաջողվեց հաշվարկել ROI-ը։'],
  ha: ['Ribar jarin da aka zuba', 'ROI na lokacin da aka zaɓa', 'Jarin da aka zuba', 'Kuɗin da aka samu', 'Ranar farawa', 'Ranar ƙarewa', 'Ana lissafawa…', 'Lissafa ka adana', 'Gyara lissafi', 'An kasa loda lissafin ROI.', 'An kasa lissafa ROI.'],
  kk: ['Инвестицияның қайтарымы', 'Таңдалған кезеңдегі ROI', 'Инвестиция', 'Алынған сома', 'Басталу күні', 'Аяқталу күні', 'Есептеліп жатыр…', 'Есептеу және сақтау', 'Есепті өзгерту', 'ROI есебі жүктелмеді.', 'ROI есептелмеді.'],
};
