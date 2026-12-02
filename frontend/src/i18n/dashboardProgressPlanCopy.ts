import type { Language } from './LanguageContext.logic';

type ProgressPlanCopy = readonly [
  title: string, hint: string, task: string, weeklyProgress: string, comparison: string, next: string,
];

export const dashboardProgressPlanCopy: Record<Language, ProgressPlanCopy> = {
  ru: ['Прогресс входит в тариф «Карты»', 'Недельные задачи, повторная проверка и сравнение результата открываются на тарифе «Карты».', 'Одна приоритетная задача', 'Прогресс недели', 'Сравнение до и после', 'После оплаты вы вернётесь к текущей задаче.'],
  en: ['Track progress with the Maps plan', 'The Maps plan includes weekly tasks, follow-up checks and before-and-after comparisons.', 'One priority task', 'This week’s progress', 'Before and after', 'After payment, you’ll return to your current task.'],
  es: ['Sigue el progreso con el plan Mapas', 'El plan Mapas incluye tareas semanales, comprobaciones de seguimiento y comparaciones del antes y el después.', 'Una tarea prioritaria', 'Progreso de la semana', 'Antes y después', 'Después del pago, volverás a la tarea actual.'],
  fr: ['Suivez vos progrès avec l’offre Cartes', 'L’offre Cartes inclut les tâches hebdomadaires, les vérifications de suivi et les comparaisons avant-après.', 'Une tâche prioritaire', 'Progrès de la semaine', 'Avant et après', 'Après le paiement, vous retrouverez votre tâche en cours.'],
  de: ['Fortschritt mit dem Tarif Karten verfolgen', 'Der Tarif Karten umfasst Wochenaufgaben, Folgeprüfungen und Vorher-nachher-Vergleiche.', 'Eine vorrangige Aufgabe', 'Fortschritt dieser Woche', 'Vorher und nachher', 'Nach der Zahlung kehren Sie zur aktuellen Aufgabe zurück.'],
  el: ['Παρακολουθήστε την πρόοδο με το πακέτο Χάρτες', 'Το πακέτο Χάρτες περιλαμβάνει εβδομαδιαίες εργασίες, επανελέγχους και συγκρίσεις πριν και μετά.', 'Μία εργασία προτεραιότητας', 'Πρόοδος της εβδομάδας', 'Πριν και μετά', 'Μετά την πληρωμή θα επιστρέψετε στην τρέχουσα εργασία.'],
  tr: ['Haritalar paketiyle ilerlemeyi takip edin', 'Haritalar paketi haftalık görevleri, takip kontrollerini ve öncesi-sonrası karşılaştırmalarını içerir.', 'Bir öncelikli görev', 'Bu haftaki ilerleme', 'Öncesi ve sonrası', 'Ödeme yaptıktan sonra mevcut görevinize döneceksiniz.'],
  ar: ['تابع تقدّمك مع خطة الخرائط', 'تشمل خطة الخرائط مهام أسبوعية وفحوصات متابعة ومقارنة النتائج قبل التغييرات وبعدها.', 'مهمة واحدة ذات أولوية', 'تقدّم هذا الأسبوع', 'قبل وبعد', 'بعد الدفع ستعود إلى مهمتك الحالية.'],
  th: ['ติดตามความคืบหน้าด้วยแพ็กเกจแผนที่', 'แพ็กเกจแผนที่รวมงานประจำสัปดาห์ การตรวจติดตาม และการเปรียบเทียบผลก่อนและหลัง', 'งานสำคัญหนึ่งรายการ', 'ความคืบหน้าสัปดาห์นี้', 'เปรียบเทียบก่อนและหลัง', 'หลังชำระเงิน คุณจะกลับมาที่งานปัจจุบัน'],
  hy: ['Հետևեք առաջընթացին «Քարտեզներ» փաթեթով', 'Փաթեթը ներառում է շաբաթական առաջադրանքներ, կրկնակի ստուգումներ և արդյունքների համեմատություն փոփոխություններից առաջ ու հետո։', 'Մեկ առաջնահերթ առաջադրանք', 'Այս շաբաթվա առաջընթացը', 'Մինչև և հետո', 'Վճարումից հետո կվերադառնաք ընթացիկ առաջադրանքին։'],
  ha: ['Bibiyi ci gaba da tsarin Taswira', 'Tsarin Taswira ya haɗa da ayyukan mako-mako, sake dubawa da kwatanta sakamako kafin canji da bayansa.', 'Aiki ɗaya na fifiko', 'Ci gaban wannan makon', 'Kafin canji da bayansa', 'Bayan biyan kuɗi za ka koma aikin da kake yi.'],
  kk: ['«Карталар» тарифімен ілгерілеуді бақылаңыз', '«Карталар» тарифіне апталық тапсырмалар, қайта тексеру және өзгеріске дейінгі және кейінгі нәтижелерді салыстыру кіреді.', 'Бір басым тапсырма', 'Осы аптадағы ілгерілеу', 'Дейінгі және кейінгі нәтиже', 'Төлемнен кейін ағымдағы тапсырмаға ораласыз.'],
};
