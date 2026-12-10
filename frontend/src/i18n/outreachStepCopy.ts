import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import type { Language } from './LanguageContext.logic';

type StepCopy = readonly [
  running: string, completed: string, queued: string, paused: string, pending: string,
  candidates: string, collected: string, contacts: string, qualified: string,
];

export const outreachStepCopy: Record<Language, StepCopy> = {
  ru: ['Выполняется', 'Завершено', 'Ожидает запуска', 'На паузе', 'Ещё не начато', 'Найденные кандидаты', 'Сведения собраны', 'Контакт выбран', 'Подходят с подтверждённым контактом'],
  en: ['In progress', 'Completed', 'Waiting to start', 'Paused', 'Not started', 'Candidates found', 'Profiles researched', 'Contacts selected', 'Match criteria and have verified contacts'],
  es: ['En curso', 'Completado', 'Pendiente de inicio', 'En pausa', 'Sin iniciar', 'Candidatos encontrados', 'Perfiles investigados', 'Contactos seleccionados', 'Cumplen los criterios y tienen un contacto verificado'],
  fr: ['En cours', 'Terminé', 'En attente de lancement', 'En pause', 'Pas encore commencé', 'Candidats trouvés', 'Profils renseignés', 'Contacts sélectionnés', 'Correspondent aux critères avec un contact vérifié'],
  de: ['In Bearbeitung', 'Abgeschlossen', 'Wartet auf Start', 'Pausiert', 'Noch nicht begonnen', 'Kandidaten gefunden', 'Profile recherchiert', 'Kontakte ausgewählt', 'Erfüllen die Kriterien und haben einen bestätigten Kontakt'],
  kk: ['Орындалып жатыр', 'Аяқталды', 'Басталуын күтіп тұр', 'Уақытша тоқтатылды', 'Әлі басталған жоқ', 'Табылған үміткерлер', 'Деректері жиналды', 'Байланыс дерегі таңдалды', 'Талапқа сай және байланыс дерегі расталған'],
  tr: ['Devam ediyor', 'Tamamlandı', 'Başlamayı bekliyor', 'Duraklatıldı', 'Henüz başlamadı', 'Bulunan adaylar', 'Bilgileri toplananlar', 'İletişim bilgisi seçilenler', 'Ölçütlere uyan ve iletişim bilgisi doğrulananlar'],
  el: ['Σε εξέλιξη', 'Ολοκληρώθηκε', 'Αναμονή έναρξης', 'Σε παύση', 'Δεν έχει ξεκινήσει', 'Υποψήφιοι που βρέθηκαν', 'Προφίλ που ερευνήθηκαν', 'Επαφές που επιλέχθηκαν', 'Πληρούν τα κριτήρια και έχουν επαληθευμένη επαφή'],
  ar: ['قيد التنفيذ', 'مكتمل', 'بانتظار البدء', 'متوقف مؤقتًا', 'لم يبدأ بعد', 'المرشحون الذين عُثر عليهم', 'الملفات التي جُمعت بياناتها', 'جهات الاتصال المختارة', 'مطابقون للمعايير ولديهم بيانات اتصال مؤكدة'],
  ha: ['Ana kan aiki', 'An kammala', 'Ana jiran farawa', 'An ɗan dakata', 'Ba a fara ba tukuna', 'An samo ’yan takara', 'An tattara bayanan kamfanoni', 'An zaɓi hanyoyin tuntuɓa', 'Sun cika sharuɗɗa kuma an tabbatar da hanyar tuntuɓarsu'],
  hy: ['Ընթացքի մեջ է', 'Ավարտված է', 'Սպասում է մեկնարկի', 'Ժամանակավորապես դադարեցված է', 'Դեռ չի սկսվել', 'Գտնված թեկնածուներ', 'Տվյալները հավաքվել են', 'Կոնտակտներն ընտրվել են', 'Համապատասխանում են չափանիշներին և ունեն հաստատված կոնտակտ'],
  th: ['กำลังดำเนินการ', 'เสร็จแล้ว', 'รอเริ่มงาน', 'พักไว้', 'ยังไม่เริ่ม', 'ธุรกิจที่พบ', 'รวบรวมข้อมูลแล้ว', 'เลือกช่องทางติดต่อแล้ว', 'ตรงตามเกณฑ์และยืนยันช่องทางติดต่อแล้ว'],
};

export function outreachStepDetail(detail: string | undefined, language: Language) {
  if (!detail || language === 'ru') return detail;
  const [, , , , , candidates, collected, contacts, qualified] = outreachStepCopy[language];
  if (detail === 'Найденные кандидаты') return candidates;
  const enrichment = /^Сведения собраны: (\d+); контакт выбран: (\d+)$/.exec(detail);
  const numberFormat = localizedNumberFormat(language);
  if (enrichment) return `${collected}: ${numberFormat.format(Number(enrichment[1]))} · ${contacts}: ${numberFormat.format(Number(enrichment[2]))}`;
  const qualification = /^Подходят с подтверждённым контактом: (\d+)$/.exec(detail);
  return qualification ? `${qualified}: ${numberFormat.format(Number(qualification[1]))}` : detail;
}
