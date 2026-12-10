import type { Language } from './LanguageContext.logic';

export const financeExampleCopy: Record<Language, readonly [
  service: string, category: string, staff: string, role: string, workstation: string, unnamedStaff: string,
]> = {
  ru: ['Окрашивание волос', 'Волосы', 'Анна', 'Стилист', 'Кресло 1', 'Мастер'],
  en: ['Hair colouring', 'Hair', 'Anna', 'Stylist', 'Chair 1', 'Staff member'],
  es: ['Coloración', 'Peluquería', 'Ana', 'Estilista', 'Sillón 1', 'Profesional'],
  fr: ['Coloration', 'Coiffure', 'Anna', 'Coiffeuse', 'Fauteuil 1', 'Membre de l’équipe'],
  de: ['Haare färben', 'Friseurleistungen', 'Anna', 'Friseurin', 'Platz 1', 'Teammitglied'],
  el: ['Βαφή μαλλιών', 'Κομμωτική', 'Άννα', 'Κομμώτρια', 'Θέση 1', 'Μέλος προσωπικού'],
  tr: ['Saç boyama', 'Saç bakımı', 'Ayşe', 'Kuaför', 'Koltuk 1', 'Çalışan'],
  ar: ['صبغ الشعر', 'خدمات الشعر', 'آمنة', 'مصفّفة شعر', 'الكرسي 1', 'عضو الفريق'],
  th: ['ทำสีผม', 'บริการทำผม', 'มะลิ', 'ช่างทำผม', 'เก้าอี้ 1', 'พนักงาน'],
  hy: ['Մազերի ներկում', 'Վարսահարդարում', 'Անահիտ', 'Վարսահարդար', 'Բազկաթոռ 1', 'Թիմի անդամ'],
  ha: ['Rina gashi', 'Gyaran gashi', 'Amina', 'Mai gyaran gashi', 'Kujera ta 1', 'Ma’aikaci'],
  kk: ['Шаш бояу', 'Шаштараз қызметтері', 'Айдана', 'Шаштараз', '1-орын', 'Қызметкер'],
};
