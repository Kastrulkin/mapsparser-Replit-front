import type { Language } from './LanguageContext.logic';
import { workNavigationCopy } from '@/lib/workNavigation';

const taskCopy: Record<Language, readonly [plan: string, openPlan: string, openPost: string, openTask: string, continueWork: string, chosen: string]> = {
  ru: ['Контент-план', 'Открыть контент-план', 'Открыть пост', 'Разобрать задачу', 'Продолжить работу', 'Ваше выбранное направление работы.'],
  en: ['Content plan', 'Open content plan', 'Open post', 'Open task', 'Continue working', 'The area you chose to focus on.'],
  es: ['Plan de contenidos', 'Abrir plan de contenidos', 'Abrir publicación', 'Abrir tarea', 'Continuar', 'El área que elegiste como prioridad.'],
  fr: ['Plan de contenu', 'Ouvrir le plan de contenu', 'Ouvrir la publication', 'Ouvrir la tâche', 'Reprendre le travail', 'Le domaine sur lequel vous avez choisi de travailler.'],
  de: ['Redaktionsplan', 'Redaktionsplan öffnen', 'Beitrag öffnen', 'Aufgabe öffnen', 'Weiterarbeiten', 'Der Bereich, auf den Sie sich konzentrieren möchten.'],
  el: ['Πλάνο περιεχομένου', 'Άνοιγμα πλάνου περιεχομένου', 'Άνοιγμα ανάρτησης', 'Άνοιγμα εργασίας', 'Συνέχεια εργασίας', 'Ο τομέας στον οποίο επιλέξατε να εστιάσετε.'],
  tr: ['İçerik planı', 'İçerik planını aç', 'Gönderiyi aç', 'Görevi aç', 'Çalışmaya devam et', 'Öncelik verdiğiniz çalışma alanı.'],
  ar: ['خطة المحتوى', 'فتح خطة المحتوى', 'فتح المنشور', 'فتح المهمة', 'متابعة العمل', 'المجال الذي اخترت التركيز عليه.'],
  th: ['แผนคอนเทนต์', 'เปิดแผนคอนเทนต์', 'เปิดโพสต์', 'เปิดงาน', 'ทำงานต่อ', 'ด้านงานที่คุณเลือกให้ความสำคัญ'],
  hy: ['Բովանդակության պլան', 'Բացել բովանդակության պլանը', 'Բացել գրառումը', 'Բացել առաջադրանքը', 'Շարունակել աշխատանքը', 'Ուղղությունը, որի վրա ընտրել եք կենտրոնանալ։'],
  ha: ['Tsarin abun ciki', 'Buɗe tsarin abun ciki', 'Buɗe wallafar', 'Buɗe aiki', 'Ci gaba da aiki', 'Fannin da ka zaɓa ka fi mayar da hankali a kai.'],
  kk: ['Контент жоспары', 'Контент жоспарын ашу', 'Жазбаны ашу', 'Тапсырманы ашу', 'Жұмысты жалғастыру', 'Сіз басымдық берген жұмыс бағыты.'],
};

export function todayTaskCopy(language: Language) {
  const [plan, openPlan, openPost, openTask, continueWork, chosen] = taskCopy[language];
  const navigation = workNavigationCopy(language);
  return {
    openPlan, openPost, openTask, continueWork, chosen,
    flowTitle: (flow: string) => flow === 'content' ? plan : navigation.label(flow),
  };
}
