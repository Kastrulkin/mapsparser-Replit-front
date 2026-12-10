import type { Language } from './LanguageContext.logic';

const source = [
  'Доступ к работе отозван. Проверьте права доступа.',
  'Правила отправки изменены или отозваны. Требуется согласование.',
  'Достигнут согласованный предел поисковых запросов.',
  'Достигнут согласованный предел проверок или подготовки писем.',
  'Достигнут согласованный предел обработки компаний.',
  'Доступные источники или согласованные ограничения исчерпаны.',
  'В согласованных источниках больше нет новых компаний.',
  'Для продолжения нужно изменить условия поиска.',
] as const;

type AccessAndLimitsCopy = readonly [
  access: string, rules: string, queries: string, writing: string,
  businesses: string, sourcesOrLimits: string, sources: string, criteria: string,
];

const copy: Record<Exclude<Language, 'ru'>, AccessAndLimitsCopy> = {
  en: ['Access to this task was revoked. Check your permissions.', 'The sending rules changed or were revoked. Approval is required.', 'The agreed search query limit has been reached.', 'The agreed limit for checks or email drafts has been reached.', 'The agreed limit on businesses to process has been reached.', 'The available sources or agreed limits have been exhausted.', 'There are no new businesses in the agreed sources.', 'Change the search criteria to continue.'],
  es: ['Se revocó el acceso a esta tarea. Revisa tus permisos.', 'Las reglas de envío cambiaron o se revocaron. Se necesita aprobación.', 'Se alcanzó el límite acordado de consultas de búsqueda.', 'Se alcanzó el límite acordado de verificaciones o borradores de correo.', 'Se alcanzó el límite acordado de negocios que se pueden procesar.', 'Se agotaron las fuentes disponibles o se alcanzaron los límites acordados.', 'No quedan negocios nuevos en las fuentes acordadas.', 'Cambia los criterios de búsqueda para continuar.'],
  fr: ['L’accès à cette tâche a été révoqué. Vérifiez vos autorisations.', 'Les règles d’envoi ont été modifiées ou révoquées. Une validation est nécessaire.', 'Le nombre maximal de requêtes convenu a été atteint.', 'La limite convenue de vérifications ou de brouillons a été atteinte.', 'Le nombre maximal d’entreprises à traiter a été atteint.', 'Les sources disponibles sont épuisées ou les limites convenues ont été atteintes.', 'Il n’y a plus de nouvelles entreprises dans les sources convenues.', 'Modifiez les critères de recherche pour continuer.'],
  de: ['Der Zugriff auf diese Aufgabe wurde entzogen. Prüfen Sie Ihre Berechtigungen.', 'Die Versandregeln wurden geändert oder widerrufen. Eine Freigabe ist erforderlich.', 'Das vereinbarte Limit für Suchanfragen ist erreicht.', 'Das vereinbarte Limit für Prüfungen oder E-Mail-Entwürfe ist erreicht.', 'Die vereinbarte Höchstzahl zu bearbeitender Unternehmen ist erreicht.', 'Die verfügbaren Quellen sind ausgeschöpft oder die vereinbarten Grenzen erreicht.', 'In den vereinbarten Quellen gibt es keine neuen Unternehmen mehr.', 'Ändern Sie die Suchkriterien, um fortzufahren.'],
  kk: ['Бұл тапсырмаға кіру құқығы қайтарылды. Рұқсаттарыңызды тексеріңіз.', 'Жіберу ережелері өзгертілді немесе күшін жойды. Қайта келісу қажет.', 'Іздеу сұрауларының келісілген шегіне жеттік.', 'Тексеру немесе хат дайындау бойынша келісілген шекке жеттік.', 'Өңделетін компаниялар санының келісілген шегіне жеттік.', 'Қолжетімді дереккөздер таусылды немесе келісілген шекке жеттік.', 'Келісілген дереккөздерде жаңа компаниялар қалмады.', 'Жалғастыру үшін іздеу шарттарын өзгертіңіз.'],
  tr: ['Bu göreve erişim iptal edildi. Yetkilerinizi kontrol edin.', 'Gönderim kuralları değiştirildi veya iptal edildi. Onay gerekiyor.', 'Belirlenen arama sorgusu sınırına ulaşıldı.', 'Kontrol veya e-posta taslağı için belirlenen sınıra ulaşıldı.', 'İşlenecek işletme sayısı için belirlenen sınıra ulaşıldı.', 'Kullanılabilir kaynaklar tükendi veya belirlenen sınırlara ulaşıldı.', 'Belirlenen kaynaklarda yeni işletme kalmadı.', 'Devam etmek için arama ölçütlerini değiştirin.'],
  el: ['Η πρόσβαση σε αυτή την εργασία ανακλήθηκε. Ελέγξτε τα δικαιώματά σας.', 'Οι κανόνες αποστολής άλλαξαν ή ανακλήθηκαν. Απαιτείται έγκριση.', 'Φτάσατε στο συμφωνημένο όριο ερωτημάτων αναζήτησης.', 'Φτάσατε στο συμφωνημένο όριο ελέγχων ή προσχεδίων email.', 'Φτάσατε στο συμφωνημένο όριο επεξεργασίας επιχειρήσεων.', 'Εξαντλήθηκαν οι διαθέσιμες πηγές ή τα συμφωνημένα όρια.', 'Δεν υπάρχουν άλλες νέες επιχειρήσεις στις συμφωνημένες πηγές.', 'Αλλάξτε τα κριτήρια αναζήτησης για να συνεχίσετε.'],
  ar: ['أُلغي وصولك إلى هذه المهمة. تحقّق من صلاحياتك.', 'تغيّرت قواعد الإرسال أو أُلغيت. تلزم الموافقة.', 'بلغ البحث الحد المتفق عليه لعدد الاستعلامات.', 'بلغت عمليات التحقق أو إعداد المسودات الحد المتفق عليه.', 'بلغت معالجة الأنشطة التجارية الحد المتفق عليه.', 'استُنفدت المصادر المتاحة أو بُلِغت الحدود المتفق عليها.', 'لا توجد أنشطة تجارية جديدة في المصادر المتفق عليها.', 'عدّل معايير البحث للمتابعة.'],
  ha: ['An soke izininka na shiga wannan aiki. Duba izinin da kake da shi.', 'An canja ko an soke ƙa’idojin aikawa. Ana buƙatar amincewa.', 'An kai iyakar tambayoyin bincike da aka yarda da ita.', 'An kai iyakar tantancewa ko shirya imel da aka yarda da ita.', 'An kai iyakar kamfanonin da aka yarda a sarrafa.', 'An gama duba majiyoyin da ake da su ko an kai iyakar da aka yarda da ita.', 'Babu sababbin kamfanoni a majiyoyin da aka yarda a duba.', 'Canja sharuɗɗan binciken don ci gaba.'],
  hy: ['Այս առաջադրանքին հասանելիությունը հետ է կանչվել։ Ստուգեք ձեր թույլտվությունները։', 'Ուղարկման կանոնները փոխվել կամ չեղարկվել են։ Հաստատում է պահանջվում։', 'Որոնման հարցումների համաձայնեցված սահմանաչափը լրացել է։', 'Ստուգումների կամ նամակների պատրաստման համաձայնեցված սահմանաչափը լրացել է։', 'Ընկերությունների մշակման համաձայնեցված սահմանաչափը լրացել է։', 'Հասանելի աղբյուրները սպառվել են կամ համաձայնեցված սահմանաչափերը լրացել են։', 'Համաձայնեցված աղբյուրներում նոր ընկերություններ չեն մնացել։', 'Շարունակելու համար փոխեք որոնման չափանիշները։'],
  th: ['สิทธิ์เข้าถึงงานนี้ถูกเพิกถอน โปรดตรวจสอบสิทธิ์ของคุณ', 'กฎการส่งถูกเปลี่ยนหรือยกเลิก ต้องได้รับการอนุมัติ', 'จำนวนคำค้นถึงขีดจำกัดที่ตกลงไว้แล้ว', 'จำนวนการตรวจสอบหรือการร่างอีเมลถึงขีดจำกัดที่ตกลงไว้แล้ว', 'จำนวนธุรกิจที่ประมวลผลถึงขีดจำกัดที่ตกลงไว้แล้ว', 'ใช้แหล่งข้อมูลที่มีครบแล้วหรือถึงขีดจำกัดที่ตกลงไว้', 'ไม่มีธุรกิจใหม่ในแหล่งข้อมูลที่ตกลงกันไว้แล้ว', 'ปรับเกณฑ์การค้นหาเพื่อดำเนินการต่อ'],
};

export function outreachAccessAndLimitsLabel(reason: string, language: Language) {
  if (language === 'ru') return reason;
  return copy[language][source.findIndex(label => label === reason)] ?? reason;
}
