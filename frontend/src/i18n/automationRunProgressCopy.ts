import type { Language } from './LanguageContext.logic';

type RunProgressCopy = readonly [
  title: string, description: string,
  input: readonly [string, string], extraction: readonly [string, string],
  output: readonly [string, string], approval: readonly [string, string],
];

export const automationRunProgressCopy: Record<Language, RunProgressCopy> = {
  ru: ['Ход работы', 'Посмотрите, какие данные использовала автоматизация, что удалось подготовить и где нужно ваше решение.', ['Данные', 'Что поступило в работу'], ['Обработка', 'Что нашли в источниках'], ['Результат', 'Что подготовили для проверки'], ['Подтверждение', 'Что требует вашего решения']],
  en: ['Run progress', 'See what the automation used, what it prepared and where it needs your decision.', ['Input', 'Data received for this run'], ['Processing', 'What was found in the sources'], ['Result', 'What was prepared for review'], ['Approval', 'What needs your decision']],
  es: ['Progreso de la ejecución', 'Consulta qué datos usó la automatización, qué preparó y dónde hace falta tu decisión.', ['Datos de entrada', 'Datos recibidos para esta ejecución'], ['Procesamiento', 'Qué se encontró en las fuentes'], ['Resultado', 'Qué se preparó para revisar'], ['Aprobación', 'Qué requiere tu decisión']],
  fr: ['Avancement de l’exécution', 'Voyez quelles données ont été utilisées, ce qui a été préparé et à quel moment votre décision est nécessaire.', ['Données d’entrée', 'Données reçues pour cette exécution'], ['Traitement', 'Éléments trouvés dans les sources'], ['Résultat', 'Éléments préparés pour vérification'], ['Validation', 'Points qui nécessitent votre décision']],
  de: ['Fortschritt der Ausführung', 'Sehen Sie, welche Daten die Automatisierung verwendet hat, was sie vorbereitet hat und wo Ihre Entscheidung gefragt ist.', ['Eingabedaten', 'Daten für diese Ausführung'], ['Verarbeitung', 'Erkenntnisse aus den Quellen'], ['Ergebnis', 'Zur Prüfung vorbereitete Inhalte'], ['Freigabe', 'Punkte, die Ihre Entscheidung erfordern']],
  el: ['Πρόοδος εκτέλεσης', 'Δείτε ποια δεδομένα χρησιμοποίησε ο αυτοματισμός, τι ετοίμασε και πού χρειάζεται η απόφασή σας.', ['Δεδομένα εισόδου', 'Δεδομένα που ελήφθησαν για την εκτέλεση'], ['Επεξεργασία', 'Τι βρέθηκε στις πηγές'], ['Αποτέλεσμα', 'Τι ετοιμάστηκε για έλεγχο'], ['Έγκριση', 'Τι χρειάζεται την απόφασή σας']],
  tr: ['Çalışmanın ilerleyişi', 'Otomasyonun hangi verileri kullandığını, ne hazırladığını ve nerede kararınıza ihtiyaç duyduğunu görün.', ['Girdi', 'Bu çalışma için alınan veriler'], ['İşleme', 'Kaynaklarda bulunan bilgiler'], ['Sonuç', 'İnceleme için hazırlananlar'], ['Onay', 'Kararınızı gerektiren işler']],
  ar: ['تقدّم التنفيذ', 'اطّلع على البيانات التي استخدمها التشغيل الآلي، وما أعدّه، وما يحتاج إلى قرارك.', ['المدخلات', 'البيانات المستلمة لهذا التنفيذ'], ['المعالجة', 'ما عُثر عليه في المصادر'], ['النتيجة', 'ما أُعدّ للمراجعة'], ['الموافقة', 'ما يحتاج إلى قرارك']],
  th: ['ความคืบหน้าการทำงาน', 'ดูว่าระบบใช้ข้อมูลอะไร เตรียมอะไรไว้ และต้องให้คุณตัดสินใจตรงไหน', ['ข้อมูลนำเข้า', 'ข้อมูลที่ได้รับสำหรับรอบนี้'], ['ประมวลผล', 'สิ่งที่พบในแหล่งข้อมูล'], ['ผลลัพธ์', 'สิ่งที่เตรียมไว้ให้ตรวจสอบ'], ['อนุมัติ', 'เรื่องที่ต้องให้คุณตัดสินใจ']],
  hy: ['Աշխատանքի ընթացքը', 'Տեսեք, թե ավտոմատացումը ինչ տվյալներ է օգտագործել, ինչ է պատրաստել և որտեղ է պետք ձեր որոշումը։', ['Մուտքային տվյալներ', 'Այս կատարման համար ստացված տվյալները'], ['Մշակում', 'Ինչ է գտնվել աղբյուրներում'], ['Արդյունք', 'Ինչ է պատրաստվել ստուգման համար'], ['Հաստատում', 'Ինչն է պահանջում ձեր որոշումը']],
  ha: ['Yadda aiki ke tafiya', 'Duba bayanan da tsarin ya yi amfani da su, abin da ya shirya da inda ake buƙatar shawararka.', ['Bayanan shigarwa', 'Bayanan da aka karɓa don wannan aikin'], ['Sarrafa bayanai', 'Abin da aka samo daga majiyoyi'], ['Sakamako', 'Abin da aka shirya don dubawa'], ['Amincewa', 'Abin da ke buƙatar shawararka']],
  kk: ['Жұмыс барысы', 'Автоматтандыру қандай дерек қолданғанын, не дайындағанын және қай жерде шешіміңіз қажет екенін көріңіз.', ['Кіріс деректері', 'Осы іске қосуға алынған деректер'], ['Өңдеу', 'Дереккөздерден табылған мәлімет'], ['Нәтиже', 'Тексеруге дайындалған материал'], ['Растау', 'Шешіміңіз қажет қадамдар']],
};
