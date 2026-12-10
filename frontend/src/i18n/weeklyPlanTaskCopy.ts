import type { Language } from './LanguageContext.logic';
import { localizedNumberFormat } from './localizedNumberFormat';

type Template = readonly [title: string, description: string, goal: string];
type TaskText = { title: string; description: string; expected_effect: string; deadline: string };

const taskCopy: Record<Language, readonly [Template, Template, Template, Template]> = {
  ru: [
    ['Оптимизировать описание услуг на картах','Обновите названия и описания услуг в карточке.','Увеличить выручку на {percent}'],
    ['Настроить напоминания постоянным клиентам','Настройте автоматические напоминания в CRM.','Увеличить число повторных визитов на {percent}'],
    ['Проверить цены на услуги','Текущий средний чек — {average}. Сравните цены с конкурентами и проверьте, какие расценки пора пересмотреть.','Увеличить средний чек на {percent}'],
    ['Увеличить выручку на {percent}','Текущая выручка — {revenue}. Цель на месяц — прибавить {increase}.','Увеличить выручку на {increase}'],
  ],
  en: [
    ['Improve service descriptions on maps','Update the service names and descriptions in your listing.','Increase revenue by {percent}'],
    ['Set up reminders for returning customers','Set up automatic reminders in your CRM.','Increase repeat visits by {percent}'],
    ['Review service prices','Your average ticket is {average}. Compare your prices with competitors and decide which to revise.','Increase the average ticket by {percent}'],
    ['Increase revenue by {percent}','Current revenue is {revenue}. Aim to add {increase} this month.','Increase revenue by {increase}'],
  ],
  es: [
    ['Mejora las descripciones de servicios en mapas','Actualiza los nombres y las descripciones de los servicios de tu ficha.','Aumentar los ingresos un {percent}'],
    ['Configura recordatorios para clientes habituales','Configura recordatorios automáticos en tu CRM.','Aumentar las visitas recurrentes un {percent}'],
    ['Revisa los precios de tus servicios','El importe medio por visita es de {average}. Compara tus precios con los de la competencia y decide cuáles revisar.','Aumentar el importe medio por visita un {percent}'],
    ['Aumenta los ingresos un {percent}','Los ingresos actuales son de {revenue}. El objetivo del mes es sumar {increase}.','Aumentar los ingresos en {increase}'],
  ],
  fr: [
    ['Améliorez les descriptions des prestations sur les cartes','Actualisez les noms et les descriptions des prestations sur votre fiche.','Augmenter le chiffre d’affaires de {percent}'],
    ['Configurez les rappels pour les clients réguliers','Programmez des rappels automatiques dans votre CRM.','Augmenter les visites récurrentes de {percent}'],
    ['Réexaminez les tarifs des prestations','Le panier moyen est de {average}. Comparez vos tarifs à ceux des concurrents et repérez ceux qu’il faut revoir.','Augmenter le panier moyen de {percent}'],
    ['Augmentez le chiffre d’affaires de {percent}','Le chiffre d’affaires actuel est de {revenue}. Visez {increase} de plus ce mois-ci.','Augmenter le chiffre d’affaires de {increase}'],
  ],
  de: [
    ['Leistungsbeschreibungen auf Karten verbessern','Aktualisieren Sie die Namen und Beschreibungen der Leistungen in Ihrem Eintrag.','Umsatz um {percent} steigern'],
    ['Erinnerungen für Stammkunden einrichten','Richten Sie automatische Erinnerungen in Ihrem CRM ein.','Wiederkehrende Besuche um {percent} steigern'],
    ['Preise für Leistungen prüfen','Der durchschnittliche Bon beträgt {average}. Vergleichen Sie Ihre Preise mit denen der Konkurrenz und prüfen Sie, welche Sie anpassen sollten.','Durchschnittlichen Bon um {percent} steigern'],
    ['Umsatz um {percent} steigern','Der aktuelle Umsatz beträgt {revenue}. Diesen Monat sollen {increase} hinzukommen.','Umsatz um {increase} steigern'],
  ],
  el: [
    ['Βελτιώστε τις περιγραφές υπηρεσιών στους χάρτες','Ενημερώστε τις ονομασίες και τις περιγραφές των υπηρεσιών στην καταχώρισή σας.','Αύξηση εσόδων κατά {percent}'],
    ['Ρυθμίστε υπενθυμίσεις για τακτικούς πελάτες','Ρυθμίστε αυτόματες υπενθυμίσεις στο CRM σας.','Αύξηση επαναλαμβανόμενων επισκέψεων κατά {percent}'],
    ['Ελέγξτε τις τιμές των υπηρεσιών','Η μέση απόδειξη είναι {average}. Συγκρίνετε τις τιμές σας με εκείνες των ανταγωνιστών και αποφασίστε ποιες χρειάζονται αλλαγή.','Αύξηση της μέσης απόδειξης κατά {percent}'],
    ['Αυξήστε τα έσοδα κατά {percent}','Τα τρέχοντα έσοδα είναι {revenue}. Στόχος του μήνα είναι επιπλέον {increase}.','Αύξηση εσόδων κατά {increase}'],
  ],
  tr: [
    ['Haritalardaki hizmet açıklamalarını iyileştirin','İşletme kaydınızdaki hizmet adlarını ve açıklamalarını güncelleyin.','Geliri {percent} artırmak'],
    ['Düzenli müşteriler için hatırlatmalar oluşturun','CRM sisteminizde otomatik hatırlatmalar ayarlayın.','Tekrar ziyaretleri {percent} artırmak'],
    ['Hizmet fiyatlarını gözden geçirin','Ortalama fiş tutarı {average}. Rakip fiyatlarıyla karşılaştırın ve hangi fiyatların değişmesi gerektiğine karar verin.','Ortalama fiş tutarını {percent} artırmak'],
    ['Geliri {percent} artırın','Mevcut gelir {revenue}. Bu ay {increase} daha fazla gelir hedefleyin.','Geliri {increase} artırmak'],
  ],
  ar: [
    ['حسّن أوصاف الخدمات على الخرائط','حدّث أسماء الخدمات وأوصافها في بطاقة نشاطك.','زيادة الإيرادات بنسبة {percent}'],
    ['اضبط تذكيرات للعملاء المنتظمين','اضبط تذكيرات تلقائية في نظام إدارة علاقات العملاء.','زيادة الزيارات المتكررة بنسبة {percent}'],
    ['راجع أسعار الخدمات','متوسط الفاتورة حاليًا {average}. قارن أسعارك بأسعار المنافسين وحدّد ما يحتاج إلى تعديل.','زيادة متوسط الفاتورة بنسبة {percent}'],
    ['ارفع الإيرادات بنسبة {percent}','الإيرادات الحالية {revenue}. استهدف زيادة قدرها {increase} هذا الشهر.','زيادة الإيرادات بمقدار {increase}'],
  ],
  th: [
    ['ปรับคำอธิบายบริการบนแผนที่','อัปเดตชื่อบริการและคำอธิบายในหน้าธุรกิจ','เพิ่มรายได้ {percent}'],
    ['ตั้งเตือนสำหรับลูกค้าประจำ','ตั้งการแจ้งเตือนอัตโนมัติในระบบ CRM ของคุณ','เพิ่มจำนวนการกลับมาใช้บริการ {percent}'],
    ['ทบทวนราคาบริการ','ยอดใช้จ่ายเฉลี่ยต่อครั้งคือ {average} เทียบราคากับคู่แข่งแล้วดูว่าควรปรับรายการใด','เพิ่มยอดใช้จ่ายเฉลี่ยต่อครั้ง {percent}'],
    ['เพิ่มรายได้ {percent}','รายได้ปัจจุบันคือ {revenue} ตั้งเป้าเพิ่มอีก {increase} ในเดือนนี้','เพิ่มรายได้ {increase}'],
  ],
  hy: [
    ['Բարելավեք ծառայությունների նկարագրությունները քարտեզներում','Թարմացրեք ծառայությունների անվանումներն ու նկարագրությունները ձեր էջում։','Ավելացնել հասույթը {percent}-ով'],
    ['Հիշեցումներ կարգավորեք մշտական հաճախորդների համար','Ձեր CRM համակարգում կարգավորեք ավտոմատ հիշեցումներ։','Ավելացնել կրկնակի այցերը {percent}-ով'],
    ['Վերանայեք ծառայությունների գները','Միջին կտրոնը {average} է։ Համեմատեք ձեր գները մրցակիցների գների հետ և որոշեք՝ որոնք վերանայել։','Բարձրացնել միջին կտրոնը {percent}-ով'],
    ['Ավելացրեք հասույթը {percent}-ով','Ներկայիս հասույթը {revenue} է։ Այս ամսվա նպատակն է ավելացնել այն {increase}-ով։','Ավելացնել հասույթը {increase}-ով'],
  ],
  ha: [
    ['Ku inganta bayanan hidimomi a taswira','Ku sabunta sunayen hidimomi da bayanansu a shafin kasuwancinku.','Ƙara kuɗin shiga da {percent}'],
    ['Ku saita tunatarwa ga abokan ciniki na dindindin','Ku saita tunatarwa ta atomatik a CRM ɗinku.','Ƙara yawan masu dawowa da {percent}'],
    ['Ku sake duba farashin hidimomi','Matsakaicin kuɗin da ake biya a ziyara shi ne {average}. Ku kwatanta farashinku da na masu irin aikinku, ku ga waɗanda ya kamata a canza.','Ƙara matsakaicin kuɗin ziyara da {percent}'],
    ['Ku ƙara kuɗin shiga da {percent}','Kuɗin shiga a yanzu shi ne {revenue}. Ku sa burin ƙara {increase} a watan nan.','Ƙara kuɗin shiga da {increase}'],
  ],
  kk: [
    ['Карталардағы қызмет сипаттамаларын жақсартыңыз','Карточкадағы қызмет атаулары мен сипаттамаларын жаңартыңыз.','Түсімді {percent}-ға арттыру'],
    ['Тұрақты клиенттерге еске салуды баптаңыз','CRM жүйесінде автоматты еске салуды баптаңыз.','Қайта келу санын {percent}-ға арттыру'],
    ['Қызмет бағаларын қайта қараңыз','Қазіргі орташа чек — {average}. Бағаларыңызды бәсекелестердің бағасымен салыстырып, қайсысын өзгерту керегін анықтаңыз.','Орташа чекті {percent}-ға арттыру'],
    ['Түсімді {percent}-ға арттырыңыз','Қазіргі түсім — {revenue}. Осы айдағы мақсат — түсімді {increase}-ға арттыру.','Түсімді {increase}-ға арттыру'],
  ],
};

const friday = new Date(Date.UTC(2024, 0, 5));
const titles = [
  'Оптимизировать описание услуг на картах',
  'Настроить систему напоминаний для постоянных клиентов',
  'Проанализировать и оптимизировать ценообразование',
  'Увеличить выручку на 10%',
];

export function localizeWeeklyTask(task: TaskText, language: Language): TaskText {
  const template = taskCopy[language][titles.indexOf(task.title)];
  if (!template) return task;

  const percentValue = task.expected_effect.match(/^\+(\d+)%/)?.[1];
  const percent = Number(percentValue ?? 10) / 100;
  const percentLabel = localizedNumberFormat(language, { style: 'percent' }).format(percent);
  const currency = localizedNumberFormat(language, { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const formatRubles = (value: string) => {
    const number = Number(value.trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
    return Number.isFinite(number) ? currency.format(number) : `${value} ₽`;
  };

  const [title] = template;
  let [, description, expected_effect] = template;
  if (task.title === titles[1]) {
    const crm = /^Использовать CRM \((.+)\) для автоматических напоминаний$/u.exec(task.description)?.[1];
    if (!crm) description = task.description;
    else if (crm !== 'любую') description += ` (CRM: ${crm})`;
  } else if (task.title === titles[2]) {
    const average = /^Текущий средний чек: (.+)₽\. Проверить конкурентов и оптимизировать$/u.exec(task.description)?.[1];
    description = average === undefined ? task.description : description.replace('{average}', formatRubles(average));
  } else if (task.title === titles[3]) {
    const amounts = /^Текущая выручка: (\d+)₽\. Цель: \+(\d+)₽ за месяц$/u.exec(task.description);
    if (amounts) {
      description = description.replace('{revenue}', formatRubles(amounts[1])).replace('{increase}', formatRubles(amounts[2]));
      expected_effect = expected_effect.replace('{increase}', formatRubles(amounts[2]));
    } else {
      description = task.description;
      expected_effect = task.expected_effect;
    }
  }

  return {
    title: title.replace('{percent}', percentLabel),
    description,
    expected_effect: expected_effect.includes('{percent}') && percentValue === undefined
      ? task.expected_effect
      : expected_effect.replace('{percent}', percentLabel),
    deadline: task.deadline === 'Пт' ? new Intl.DateTimeFormat(language, { weekday: 'long', timeZone: 'UTC' }).format(friday) : task.deadline,
  };
}
