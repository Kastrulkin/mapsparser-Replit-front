import type { Language } from './LanguageContext.logic';

const source = [
  'Поисковый источник не успел вернуть компании. Измените условия поиска; результаты и фактические расходы сохранены.',
  'Поисковый источник завершился с ошибкой. Проверьте условия поиска; повторный запуск не выполнен.',
  'Сверяем стоимость завершённого поиска. Резерв сохраняется до подтверждения расходов.',
  'Не хватает кредитов для следующего действия. Прогресс сохранён.',
] as const;

type FailureCopy = readonly [timeout: string, searchFailed: string, verifyingCost: string, insufficientCredits: string];

const copy: Record<Exclude<Language, 'ru'>, FailureCopy> = {
  en: ['The search provider didn’t return businesses in time. Adjust the search criteria. The results and actual costs are saved.', 'The search provider returned an error. Check the search criteria. The search was not restarted.', 'We’re verifying the cost of the completed search. The reserved credits stay on hold until the cost is confirmed.', 'There aren’t enough credits for the next action. Your progress is saved.'],
  es: ['El proveedor no devolvió negocios a tiempo. Ajusta los criterios de búsqueda. Se guardaron los resultados y el coste real.', 'El proveedor devolvió un error. Revisa los criterios de búsqueda. La búsqueda no se volvió a iniciar.', 'Estamos comprobando el coste de la búsqueda. Los créditos siguen reservados hasta que se confirme el importe.', 'No hay créditos suficientes para el siguiente paso. Se guardó el progreso.'],
  fr: ['Le service de recherche n’a pas renvoyé d’entreprises à temps. Modifiez les critères. Les résultats et les frais réels sont enregistrés.', 'Le service de recherche a rencontré une erreur. Vérifiez les critères. La recherche n’a pas été relancée.', 'Nous vérifions le coût de la recherche terminée. Les crédits restent réservés jusqu’à confirmation du montant.', 'Il manque des crédits pour l’étape suivante. Votre progression est enregistrée.'],
  de: ['Der Suchdienst hat nicht rechtzeitig Unternehmen geliefert. Passen Sie die Suchkriterien an. Ergebnisse und tatsächliche Kosten wurden gespeichert.', 'Beim Suchdienst ist ein Fehler aufgetreten. Prüfen Sie die Suchkriterien. Die Suche wurde nicht erneut gestartet.', 'Die Kosten der abgeschlossenen Suche werden geprüft. Die reservierten Credits bleiben bis zur Bestätigung gebunden.', 'Für den nächsten Schritt fehlen Credits. Der Fortschritt wurde gespeichert.'],
  kk: ['Іздеу дереккөзі компаниялар тізімін уақытында қайтара алмады. Іздеу шарттарын өзгертіңіз. Нәтижелер мен нақты шығындар сақталды.', 'Іздеу дереккөзінде қате шықты. Іздеу шарттарын тексеріңіз. Іздеу қайта басталған жоқ.', 'Аяқталған іздеудің құнын тексеріп жатырмыз. Шығын расталғанша кредиттер резервте қалады.', 'Келесі әрекетке кредит жетпейді. Жұмыс барысы сақталды.'],
  tr: ['Arama sağlayıcısı işletmeleri zamanında döndürmedi. Arama ölçütlerini değiştirin. Sonuçlar ve gerçekleşen maliyet kaydedildi.', 'Arama sağlayıcısında hata oluştu. Arama ölçütlerini kontrol edin. Arama yeniden başlatılmadı.', 'Tamamlanan aramanın maliyetini doğruluyoruz. Ayrılan krediler, tutar doğrulanana kadar bekletilir.', 'Sonraki işlem için yeterli kredi yok. İlerlemeniz kaydedildi.'],
  el: ['Ο πάροχος αναζήτησης δεν επέστρεψε εγκαίρως επιχειρήσεις. Αλλάξτε τα κριτήρια. Τα αποτελέσματα και το πραγματικό κόστος αποθηκεύτηκαν.', 'Παρουσιάστηκε σφάλμα στον πάροχο. Ελέγξτε τα κριτήρια. Η αναζήτηση δεν επαναλήφθηκε.', 'Ελέγχουμε το κόστος της αναζήτησης. Οι μονάδες παραμένουν δεσμευμένες μέχρι να επιβεβαιωθεί το ποσό.', 'Δεν υπάρχουν αρκετές μονάδες για την επόμενη ενέργεια. Η πρόοδός σας αποθηκεύτηκε.'],
  ar: ['لم يُرجع مزوّد البحث نتائج الأنشطة التجارية في الوقت المحدد. عدّل معايير البحث. حُفظت النتائج والتكاليف الفعلية.', 'واجه مزوّد البحث خطأً. راجع معايير البحث. لم يُشغّل البحث مرة أخرى.', 'نتحقق من تكلفة البحث المكتمل. يظل الرصيد محجوزًا حتى تأكيد التكلفة.', 'الرصيد غير كافٍ للإجراء التالي. حُفظ تقدّمك.'],
  ha: ['Mai ba da sabis bai dawo da jerin kamfanoni cikin lokaci ba. Canja sharuɗɗan binciken. An adana sakamako da ainihin kuɗin da aka kashe.', 'An samu matsala wajen mai ba da sabis. Duba sharuɗɗan binciken. Ba a sake fara binciken ba.', 'Muna tabbatar da kuɗin binciken da aka gama. Kiredit ɗin da aka ware zai kasance a riƙe har sai an tabbatar da kuɗin.', 'Babu isasshen kiredit don mataki na gaba. An adana ci gaban aikinka.'],
  hy: ['Որոնման մատակարարը ժամանակին չվերադարձրեց ընկերությունների ցանկը։ Փոխեք որոնման չափանիշները։ Արդյունքներն ու փաստացի ծախսերը պահպանվել են։', 'Որոնման մատակարարի մոտ սխալ է առաջացել։ Ստուգեք որոնման չափանիշները։ Որոնումը չի վերագործարկվել։', 'Ստուգում ենք ավարտված որոնման արժեքը։ Կրեդիտները կմնան պահուստավորված մինչև ծախսի հաստատումը։', 'Հաջորդ գործողության համար կրեդիտները բավարար չեն։ Աշխատանքի ընթացքը պահպանվել է։'],
  th: ['ผู้ให้บริการค้นหาส่งรายชื่อธุรกิจกลับมาไม่ทัน โปรดปรับเกณฑ์การค้นหา ระบบบันทึกผลและค่าใช้จ่ายจริงไว้แล้ว', 'ผู้ให้บริการค้นหาแจ้งข้อผิดพลาด โปรดตรวจเกณฑ์การค้นหา ระบบไม่ได้เริ่มค้นหาใหม่', 'ระบบกำลังตรวจสอบค่าใช้จ่ายของการค้นหาที่เสร็จแล้ว เครดิตจะยังถูกกันไว้จนกว่าจะยืนยันยอด', 'เครดิตไม่พอสำหรับขั้นตอนถัดไป ระบบบันทึกความคืบหน้าไว้แล้ว'],
};

export function outreachSearchFailureLabel(reason: string, language: Language) {
  if (language === 'ru') return reason;
  return copy[language][source.findIndex(label => label === reason)] ?? reason;
}
