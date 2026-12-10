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

type ResultDetails = readonly [
  recovery: string, ready: string, released: string, unavailable: string, status: string,
  reservedCredits: string, reasons: string, newReview: string, unanswered: string,
  outdatedTerms: string,
];

export const operatorResultDetailsCopy: Record<Language, ResultDetails> = {
  ru: ['Восстановление задачи обновления', 'Восстановление доступно', 'Резерв возвращён', 'Восстановление недоступно', 'Статус', 'Кредиты к возврату', 'Причины', 'Новый отзыв', 'Без ответа', 'Условия этого подтверждения устарели. Стоимость поиска теперь указана в кредитах LocalOS.'],
  en: ['Refresh recovery', 'Recovery available', 'Reserved credits released', 'Recovery unavailable', 'Status', 'Credits available to release', 'Reasons', 'New review', 'No reply', 'These approval terms are out of date. Search costs are now shown in LocalOS credits.'],
  es: ['Recuperación de la actualización', 'Recuperación disponible', 'Créditos reservados liberados', 'Recuperación no disponible', 'Estado', 'Créditos que se pueden liberar', 'Motivos', 'Nueva reseña', 'Sin respuesta', 'Estas condiciones de aprobación han caducado. El coste de la búsqueda ahora se muestra en créditos de LocalOS.'],
  fr: ['Récupération de la mise à jour', 'Récupération disponible', 'Crédits réservés libérés', 'Récupération indisponible', 'État', 'Crédits à libérer', 'Motifs', 'Nouvel avis', 'Sans réponse', 'Ces conditions de validation ont expiré. Le coût de la recherche est désormais indiqué en crédits LocalOS.'],
  de: ['Wiederherstellung der Aktualisierung', 'Wiederherstellung möglich', 'Reservierte Credits freigegeben', 'Wiederherstellung nicht verfügbar', 'Status', 'Verfügbare Credits zur Freigabe', 'Gründe', 'Neue Bewertung', 'Ohne Antwort', 'Diese Freigabebedingungen sind veraltet. Die Suchkosten werden jetzt in LocalOS-Credits angezeigt.'],
  el: ['Ανάκτηση ενημέρωσης', 'Διαθέσιμη ανάκτηση', 'Οι δεσμευμένες μονάδες αποδεσμεύτηκαν', 'Η ανάκτηση δεν είναι διαθέσιμη', 'Κατάσταση', 'Μονάδες προς αποδέσμευση', 'Αιτίες', 'Νέα κριτική', 'Χωρίς απάντηση', 'Οι όροι αυτής της έγκρισης έχουν λήξει. Το κόστος αναζήτησης εμφανίζεται πλέον σε μονάδες LocalOS.'],
  tr: ['Güncelleme kurtarma', 'Kurtarma mümkün', 'Ayrılan krediler serbest bırakıldı', 'Kurtarma mümkün değil', 'Durum', 'Serbest bırakılabilecek krediler', 'Nedenler', 'Yeni yorum', 'Yanıt yok', 'Bu onay koşulları güncel değil. Arama ücreti artık LocalOS kredisi cinsinden gösteriliyor.'],
  ar: ['استرداد مهمة التحديث', 'الاسترداد متاح', 'تم تحرير الرصيد المحجوز', 'الاسترداد غير متاح', 'الحالة', 'الرصيد المتاح للتحرير', 'الأسباب', 'تقييم جديد', 'بلا رد', 'انتهت صلاحية شروط الموافقة هذه. تُعرض تكلفة البحث الآن بوحدات رصيد LocalOS.'],
  th: ['กู้คืนงานอัปเดต', 'กู้คืนได้', 'คืนเครดิตที่กันไว้แล้ว', 'กู้คืนไม่ได้', 'สถานะ', 'เครดิตที่คืนได้', 'สาเหตุ', 'รีวิวใหม่', 'ยังไม่ได้ตอบ', 'เงื่อนไขการอนุมัตินี้ล้าสมัยแล้ว ตอนนี้ค่าใช้จ่ายในการค้นหาแสดงเป็นเครดิต LocalOS'],
  ha: ['Dawo da aikin sabuntawa', 'Ana iya dawo da aikin', 'An saki kiredit da aka ware', 'Ba za a iya dawo da aikin ba', 'Hali', 'Kiredit da za a iya saki', 'Dalilai', 'Sabon sharhi', 'Babu amsa', 'Waɗannan sharuɗɗan amincewa sun tsufa. Yanzu ana nuna kuɗin bincike a kiredit na LocalOS.'],
  hy: ['Թարմացման առաջադրանքի վերականգնում', 'Վերականգնումը հասանելի է', 'Պահված կրեդիտներն ազատվել են', 'Վերականգնումը հասանելի չէ', 'Կարգավիճակ', 'Ազատման ենթակա կրեդիտներ', 'Պատճառներ', 'Նոր կարծիք', 'Առանց պատասխանի', 'Հաստատման այս պայմանները հնացել են։ Որոնման արժեքն այժմ ցուցադրվում է LocalOS կրեդիտներով։'],
  kk: ['Жаңарту тапсырмасын қалпына келтіру', 'Қалпына келтіруге болады', 'Резервтегі кредиттер босатылды', 'Қалпына келтіру мүмкін емес', 'Күйі', 'Босатуға болатын кредиттер', 'Себептері', 'Жаңа пікір', 'Жауап жоқ', 'Осы растау шарттары ескірген. Іздеу құны енді LocalOS кредиттерімен көрсетіледі.'],
};
