import type { Language } from './LanguageContext.logic';

type PreviewListsCopy = readonly [
  steps: string, results: string, noSteps: string, noResults: string, retained: string,
  decision: string, externalAction: string, awaiting: string, manualApproval: string,
];

export const automationPreviewListsCopy: Record<Language, PreviewListsCopy> = {
  ru: ['Шаги', 'Результаты', 'Шаги появятся после пробного запуска.', 'Результат появится, когда будет готов.', 'Сохранено для проверки', 'Решение', 'Внешнее действие', 'Ждёт подтверждения', 'Внешние действия требуют ручного подтверждения.'],
  en: ['Steps', 'Results', 'Steps will appear after the test run.', 'The result will appear when it’s ready.', 'Saved for review', 'Decision', 'External action', 'Awaiting approval', 'External actions require manual approval.'],
  es: ['Pasos', 'Resultados', 'Los pasos aparecerán después de la prueba.', 'El resultado aparecerá cuando esté listo.', 'Guardado para revisión', 'Decisión', 'Acción externa', 'A la espera de aprobación', 'Las acciones externas requieren aprobación manual.'],
  fr: ['Étapes', 'Résultats', 'Les étapes s’afficheront après le test.', 'Le résultat s’affichera lorsqu’il sera prêt.', 'Enregistré pour vérification', 'Décision', 'Action externe', 'En attente de validation', 'Les actions externes nécessitent une validation manuelle.'],
  de: ['Schritte', 'Ergebnisse', 'Die Schritte erscheinen nach dem Testlauf.', 'Das Ergebnis erscheint, sobald es fertig ist.', 'Zur Prüfung gespeichert', 'Entscheidung', 'Externe Aktion', 'Wartet auf Freigabe', 'Externe Aktionen erfordern eine manuelle Freigabe.'],
  el: ['Βήματα', 'Αποτελέσματα', 'Τα βήματα θα εμφανιστούν μετά τη δοκιμή.', 'Το αποτέλεσμα θα εμφανιστεί όταν είναι έτοιμο.', 'Αποθηκεύτηκε για έλεγχο', 'Απόφαση', 'Εξωτερική ενέργεια', 'Αναμονή έγκρισης', 'Οι εξωτερικές ενέργειες απαιτούν χειροκίνητη έγκριση.'],
  tr: ['Adımlar', 'Sonuçlar', 'Adımlar testten sonra görünür.', 'Sonuç hazır olduğunda görünür.', 'İnceleme için kaydedildi', 'Karar', 'Dış işlem', 'Onay bekliyor', 'Dış işlemler manuel onay gerektirir.'],
  ar: ['الخطوات', 'النتائج', 'ستظهر الخطوات بعد التشغيل التجريبي.', 'ستظهر النتيجة عندما تصبح جاهزة.', 'تم الحفظ للمراجعة', 'القرار', 'إجراء خارجي', 'بانتظار الموافقة', 'تتطلب الإجراءات الخارجية موافقة يدوية.'],
  th: ['ขั้นตอน', 'ผลลัพธ์', 'ขั้นตอนจะแสดงหลังการทดสอบ', 'ผลลัพธ์จะแสดงเมื่อพร้อม', 'บันทึกไว้ให้ตรวจสอบ', 'การตัดสินใจ', 'การดำเนินการภายนอก', 'รออนุมัติ', 'การดำเนินการภายนอกต้องได้รับอนุมัติด้วยตนเอง'],
  hy: ['Քայլեր', 'Արդյունքներ', 'Քայլերը կհայտնվեն փորձարկումից հետո։', 'Արդյունքը կհայտնվի, երբ պատրաստ լինի։', 'Պահպանվել է ստուգման համար', 'Որոշում', 'Արտաքին գործողություն', 'Սպասում է հաստատման', 'Արտաքին գործողությունները պահանջում են ձեռքով հաստատում։'],
  ha: ['Matakai', 'Sakamako', 'Matakai za su bayyana bayan gwajin.', 'Sakamakon zai bayyana idan ya shirya.', 'An adana don dubawa', 'Shawara', 'Aikin waje', 'Ana jiran amincewa', 'Ayyukan waje suna buƙatar amincewa da hannu.'],
  kk: ['Қадамдар', 'Нәтижелер', 'Қадамдар сынақтан кейін көрсетіледі.', 'Нәтиже дайын болғанда көрсетіледі.', 'Тексеру үшін сақталды', 'Шешім', 'Сыртқы әрекет', 'Растауды күтіп тұр', 'Сыртқы әрекеттерді қолмен растау қажет.'],
};
