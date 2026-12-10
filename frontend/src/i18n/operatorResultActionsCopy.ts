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

type RecoveryMessages = readonly [
  released: string, canRelease: string, unavailable: string, failed: string,
  running: string, noAction: string, confirmationRequired: string, otherReason: string,
];

export const operatorRecoveryMessages: Record<Language, RecoveryMessages> = {
  ru: ['Зарезервированные кредиты возвращены.', 'Можно вернуть зарезервированные кредиты: {count}.', 'Для этой задачи нет доступного действия по восстановлению.', 'Не удалось проверить восстановление задачи или вернуть кредиты.', 'Задача обновления ещё не завершилась.', 'Для этой задачи нет доступного действия.', 'Подтвердите возврат зарезервированных кредитов.', 'Сервис не смог выполнить восстановление.'],
  en: ['The reserved credits were returned.', 'Reserved credits available to return: {count}.', 'There are no recovery actions available for this task.', 'Could not check recovery options or return credits.', 'The refresh task is still running.', 'There is no action available for this task.', 'Confirm that you want to release the reserved credits.', 'The service could not complete recovery.'],
  es: ['Se han devuelto los créditos reservados.', 'Créditos reservados que puedes recuperar: {count}.', 'No hay acciones de recuperación disponibles para esta tarea.', 'No se pudo comprobar la recuperación ni devolver los créditos.', 'La actualización aún no ha terminado.', 'No hay ninguna acción disponible para esta tarea.', 'Confirma la devolución de los créditos reservados.', 'El servicio no pudo completar la recuperación.'],
  fr: ['Les crédits réservés ont été restitués.', 'Crédits réservés pouvant être restitués : {count}.', 'Aucune action de récupération n’est disponible pour cette tâche.', 'Impossible de vérifier la récupération ou de restituer les crédits.', 'La mise à jour est toujours en cours.', 'Aucune action n’est disponible pour cette tâche.', 'Confirmez la restitution des crédits réservés.', 'Le service n’a pas pu terminer la récupération.'],
  de: ['Die reservierten Credits wurden zurückgegeben.', 'Reservierte Credits, die zurückgegeben werden können: {count}.', 'Für diese Aufgabe ist keine Wiederherstellungsaktion verfügbar.', 'Die Wiederherstellung konnte nicht geprüft oder die Credits konnten nicht zurückgegeben werden.', 'Die Aktualisierung läuft noch.', 'Für diese Aufgabe ist keine Aktion verfügbar.', 'Bestätigen Sie die Rückgabe der reservierten Credits.', 'Der Dienst konnte die Wiederherstellung nicht abschließen.'],
  el: ['Οι δεσμευμένες μονάδες επιστράφηκαν.', 'Δεσμευμένες μονάδες που μπορούν να επιστραφούν: {count}.', 'Δεν υπάρχει διαθέσιμη ενέργεια ανάκτησης για αυτή την εργασία.', 'Δεν ήταν δυνατός ο έλεγχος ανάκτησης ή η επιστροφή των μονάδων.', 'Η ενημέρωση βρίσκεται ακόμη σε εξέλιξη.', 'Δεν υπάρχει διαθέσιμη ενέργεια για αυτή την εργασία.', 'Επιβεβαιώστε την επιστροφή των δεσμευμένων μονάδων.', 'Η υπηρεσία δεν μπόρεσε να ολοκληρώσει την ανάκτηση.'],
  tr: ['Ayrılan krediler iade edildi.', 'İade edilebilecek ayrılmış kredi: {count}.', 'Bu görev için kurtarma işlemi kullanılamıyor.', 'Kurtarma seçenekleri kontrol edilemedi veya krediler iade edilemedi.', 'Güncelleme görevi henüz tamamlanmadı.', 'Bu görev için kullanılabilir işlem yok.', 'Ayrılan kredilerin iadesini onaylayın.', 'Hizmet kurtarma işlemini tamamlayamadı.'],
  ar: ['أُعيد الرصيد المحجوز.', 'وحدات الرصيد المحجوزة المتاحة للإعادة: {count}.', 'لا تتوفر إجراءات استرداد لهذه المهمة.', 'تعذّر التحقق من خيارات الاسترداد أو إعادة الرصيد.', 'مهمة التحديث ما زالت قيد التنفيذ.', 'لا يتوفر أي إجراء لهذه المهمة.', 'أكّد إعادة الرصيد المحجوز.', 'تعذّر على الخدمة إكمال الاسترداد.'],
  th: ['คืนเครดิตที่กันไว้แล้ว', 'เครดิตที่กันไว้และคืนได้: {count}', 'ไม่มีตัวเลือกกู้คืนสำหรับงานนี้', 'ตรวจสอบตัวเลือกกู้คืนหรือคืนเครดิตไม่สำเร็จ', 'งานอัปเดตยังทำไม่เสร็จ', 'ไม่มีการดำเนินการที่ใช้ได้สำหรับงานนี้', 'ยืนยันการคืนเครดิตที่กันไว้', 'บริการกู้คืนไม่สำเร็จ'],
  ha: ['An mayar da kiredit da aka ware.', 'Kiredit da aka ware da za a iya mayarwa: {count}.', 'Babu hanyar dawo da wannan aikin.', 'An kasa duba hanyoyin dawo da aikin ko mayar da kiredit.', 'Har yanzu ana aikin sabuntawa.', 'Babu matakin da za a iya ɗauka kan wannan aikin.', 'Tabbatar da mayar da kiredit da aka ware.', 'Sabis ɗin bai iya kammala aikin dawo da bayanai ba.'],
  hy: ['Պահված կրեդիտները վերադարձվել են։', 'Վերադարձվող պահված կրեդիտներ՝ {count}։', 'Այս առաջադրանքի համար վերականգնման գործողություն հասանելի չէ։', 'Չհաջողվեց ստուգել վերականգնման հնարավորությունը կամ վերադարձնել կրեդիտները։', 'Թարմացման առաջադրանքը դեռ չի ավարտվել։', 'Այս առաջադրանքի համար հասանելի գործողություն չկա։', 'Հաստատեք պահված կրեդիտների վերադարձը։', 'Ծառայությունը չկարողացավ ավարտել վերականգնումը։'],
  kk: ['Резервтегі кредиттер қайтарылды.', 'Қайтаруға болатын резервтегі кредиттер: {count}.', 'Бұл тапсырманы қалпына келтіру жолы жоқ.', 'Қалпына келтіру мүмкіндігін тексеру немесе кредиттерді қайтару сәтсіз аяқталды.', 'Жаңарту тапсырмасы әлі аяқталған жоқ.', 'Бұл тапсырма үшін қолжетімді әрекет жоқ.', 'Резервтегі кредиттерді қайтаруды растаңыз.', 'Қызмет қалпына келтіруді аяқтай алмады.'],
};

export function operatorRecoveryReason(reason: string, language: Language): string {
  const messages = operatorRecoveryMessages[language];
  switch (reason) {
    case 'refresh_job_not_terminal': return messages[4];
    case 'no_recovery_action_available':
    case 'release_not_allowed': return messages[5];
    case 'explicit_release_confirmation_required': return messages[6];
    default: return messages[7];
  }
}
