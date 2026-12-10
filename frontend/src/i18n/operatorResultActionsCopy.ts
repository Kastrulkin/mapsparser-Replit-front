import type { Language } from './LanguageContext.logic';

type ResultActions = readonly [
  copy: string, copied: string, markPublished: string, editConditions: string,
  checkResult: string, prepareReplies: string, checkRecovery: string, releaseCredits: string,
  applySuggestions: string, refreshConditions: string,
];

export const operatorResultActionsCopy: Record<Language, ResultActions> = {
  ru: ['Скопировать', 'Скопировано', 'Отметить вручную', 'Изменить условия', 'Проверить результат', 'Подготовить ответы', 'Проверить возможность восстановления', 'Вернуть резерв', 'Применить предложения', 'Показать актуальные условия'],
  en: ['Copy', 'Copied', 'Mark as published', 'Edit search criteria', 'Check result', 'Draft replies', 'Check recovery options', 'Release reserved credits', 'Apply suggestions', 'Show current terms'],
  es: ['Copiar', 'Copiado', 'Marcar como publicado', 'Editar criterios de búsqueda', 'Comprobar resultado', 'Preparar respuestas', 'Consultar opciones de recuperación', 'Liberar créditos reservados', 'Aplicar sugerencias', 'Ver condiciones vigentes'],
  fr: ['Copier', 'Copié', 'Marquer comme publié', 'Modifier les critères de recherche', 'Vérifier le résultat', 'Préparer des réponses', 'Vérifier les options de récupération', 'Libérer les crédits réservés', 'Appliquer les suggestions', 'Voir les conditions en vigueur'],
  de: ['Kopieren', 'Kopiert', 'Als veröffentlicht markieren', 'Suchkriterien bearbeiten', 'Ergebnis prüfen', 'Antworten entwerfen', 'Wiederherstellungsmöglichkeiten prüfen', 'Reservierte Credits freigeben', 'Vorschläge anwenden', 'Aktuelle Bedingungen anzeigen'],
  el: ['Αντιγραφή', 'Αντιγράφηκε', 'Σήμανση ως δημοσιευμένου', 'Επεξεργασία κριτηρίων αναζήτησης', 'Έλεγχος αποτελέσματος', 'Προετοιμασία απαντήσεων', 'Έλεγχος επιλογών ανάκτησης', 'Αποδέσμευση δεσμευμένων μονάδων', 'Εφαρμογή προτάσεων', 'Προβολή ισχυόντων όρων'],
  tr: ['Kopyala', 'Kopyalandı', 'Yayımlandı olarak işaretle', 'Arama ölçütlerini düzenle', 'Sonucu kontrol et', 'Yanıt taslağı hazırla', 'Kurtarma seçeneklerini kontrol et', 'Ayrılan kredileri serbest bırak', 'Önerileri uygula', 'Güncel koşulları göster'],
  ar: ['نسخ', 'تم النسخ', 'وضع علامة «تم النشر»', 'تعديل معايير البحث', 'تحقق من النتيجة', 'إعداد مسودات الردود', 'التحقق من خيارات الاسترداد', 'تحرير الرصيد المحجوز', 'تطبيق الاقتراحات', 'عرض الشروط الحالية'],
  th: ['คัดลอก', 'คัดลอกแล้ว', 'ทำเครื่องหมายว่าเผยแพร่แล้ว', 'แก้ไขเกณฑ์การค้นหา', 'ตรวจสอบผลลัพธ์', 'ร่างคำตอบ', 'ตรวจสอบทางเลือกในการกู้คืน', 'คืนเครดิตที่กันไว้', 'ใช้คำแนะนำ', 'ดูเงื่อนไขปัจจุบัน'],
  ha: ['Kwafi', 'An kwafa', 'Yi alama cewa an wallafa', 'Gyara ƙa’idojin bincike', 'Duba sakamako', 'Shirya daftarin amsoshi', 'Duba hanyoyin dawo da aiki', 'Saki kiredit da aka ware', 'Yi amfani da shawarwari', 'Nuna sharuɗɗan yanzu'],
  hy: ['Պատճենել', 'Պատճենված է', 'Նշել որպես հրապարակված', 'Փոխել որոնման չափանիշները', 'Ստուգել արդյունքը', 'Պատրաստել պատասխանների սևագրեր', 'Ստուգել վերականգնման տարբերակները', 'Ազատել պահված կրեդիտները', 'Կիրառել առաջարկները', 'Դիտել գործող պայմանները'],
  kk: ['Көшіру', 'Көшірілді', 'Жарияланды деп белгілеу', 'Іздеу шарттарын өзгерту', 'Нәтижені тексеру', 'Жауап нобайларын дайындау', 'Қалпына келтіру жолдарын тексеру', 'Резервтегі кредиттерді босату', 'Ұсыныстарды қолдану', 'Ағымдағы шарттарды көру'],
};
