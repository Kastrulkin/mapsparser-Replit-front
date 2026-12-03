import type { Language } from './LanguageContext.logic';

const featureKeys = [
  'maps.status', 'reviews.read', 'reviews.reply.draft', 'services.read',
  'content_plan.generate', 'finance.read',
];
type Example = readonly [title: string, command: string];

const examples: Record<Exclude<Language, 'ru'>, readonly [
  Example, Example, Example, Example, Example, Example,
]> = {
  en: [['Listing status', 'Show my listing status'], ['Unanswered reviews', 'Show reviews without a reply'], ['Reply drafts', 'Draft replies to unanswered reviews'], ['Service list', 'Show my services'], ['Content plan', 'Prepare a content plan for the month'], ['Financial summary', 'Show revenue and expenses for the last 30 days']],
  de: [['Status des Karteneintrags', 'Zeig mir den Status meines Karteneintrags'], ['Unbeantwortete Bewertungen', 'Zeig mir Bewertungen ohne Antwort'], ['Antwortentwürfe', 'Entwirf Antworten auf unbeantwortete Bewertungen'], ['Leistungsliste', 'Zeig mir meine Leistungen'], ['Redaktionsplan', 'Erstelle einen Redaktionsplan für den Monat'], ['Finanzübersicht', 'Zeig Einnahmen und Ausgaben der letzten 30 Tage']],
  fr: [['État de la fiche', 'Montre-moi l’état de ma fiche'], ['Avis sans réponse', 'Montre-moi les avis sans réponse'], ['Brouillons de réponse', 'Prépare des réponses aux avis sans réponse'], ['Liste des prestations', 'Montre-moi mes prestations'], ['Calendrier éditorial', 'Prépare un calendrier éditorial pour le mois'], ['Bilan financier', 'Montre les recettes et les dépenses des 30 derniers jours']],
  es: [['Estado de la ficha', 'Muéstrame el estado de mi ficha'], ['Reseñas sin respuesta', 'Muéstrame las reseñas sin respuesta'], ['Borradores de respuestas', 'Prepara respuestas para las reseñas sin responder'], ['Lista de servicios', 'Muéstrame mis servicios'], ['Plan de contenidos', 'Prepara un plan de contenidos para el mes'], ['Resumen financiero', 'Muéstrame los ingresos y gastos de los últimos 30 días']],
  el: [['Κατάσταση καταχώρισης', 'Δείξε μου την κατάσταση της καταχώρισής μου'], ['Αναπάντητες κριτικές', 'Δείξε μου τις αναπάντητες κριτικές'], ['Πρόχειρες απαντήσεις', 'Ετοίμασε απαντήσεις στις αναπάντητες κριτικές'], ['Κατάλογος υπηρεσιών', 'Δείξε μου τις υπηρεσίες μου'], ['Πλάνο περιεχομένου', 'Ετοίμασε ένα πλάνο περιεχομένου για τον μήνα'], ['Οικονομική σύνοψη', 'Δείξε μου τα έσοδα και τα έξοδα των τελευταίων 30 ημερών']],
  tr: [['Harita profili durumu', 'Harita profilimin durumunu göster'], ['Yanıtlanmamış yorumlar', 'Yanıtlanmamış yorumları göster'], ['Yanıt taslakları', 'Yanıtlanmamış yorumlar için taslak hazırla'], ['Hizmet listesi', 'Hizmetlerimi göster'], ['İçerik planı', 'Aylık içerik planı hazırla'], ['Finans özeti', 'Son 30 günün gelir ve giderlerini göster']],
  ar: [['حالة الملف على الخرائط', 'اعرض حالة ملف نشاطي على الخرائط'], ['تقييمات بلا رد', 'اعرض التقييمات التي لم يُرد عليها'], ['مسودات الردود', 'أعدّ مسودات ردود على التقييمات التي لم يُرد عليها'], ['قائمة الخدمات', 'اعرض خدماتي'], ['خطة المحتوى', 'أعدّ خطة محتوى لهذا الشهر'], ['الملخص المالي', 'اعرض الإيرادات والمصروفات لآخر 30 يومًا']],
  th: [['สถานะข้อมูลบนแผนที่', 'ขอดูสถานะข้อมูลธุรกิจบนแผนที่'], ['รีวิวที่ยังไม่ได้ตอบ', 'ขอดูรีวิวที่ยังไม่ได้ตอบ'], ['ฉบับร่างคำตอบ', 'ช่วยร่างคำตอบสำหรับรีวิวที่ยังไม่ได้ตอบ'], ['รายการบริการ', 'ขอดูรายการบริการของฉัน'], ['แผนเนื้อหา', 'ช่วยทำแผนเนื้อหาประจำเดือน'], ['สรุปการเงิน', 'ขอดูรายรับและรายจ่ายในช่วง 30 วันที่ผ่านมา']],
  hy: [['Քարտեզային էջի վիճակը', 'Ցույց տուր իմ քարտեզային էջի վիճակը'], ['Անպատասխան կարծիքներ', 'Ցույց տուր անպատասխան կարծիքները'], ['Պատասխանների սևագրեր', 'Պատրաստիր պատասխանների սևագրեր անպատասխան կարծիքների համար'], ['Ծառայությունների ցանկ', 'Ցույց տուր իմ ծառայությունները'], ['Բովանդակության պլան', 'Պատրաստիր մեկ ամսվա բովանդակության պլան'], ['Ֆինանսական ամփոփում', 'Ցույց տուր վերջին 30 օրվա եկամուտներն ու ծախսերը']],
  ha: [['Yanayin bayanan taswira', 'Nuna mini yanayin bayanan kasuwancina a taswira'], ['Ra’ayoyin da ba a amsa ba', 'Nuna ra’ayoyin da ba a amsa ba'], ['Daftarin amsoshi', 'Shirya daftarin amsoshi ga ra’ayoyin da ba a amsa ba'], ['Jerin ayyuka', 'Nuna jerin ayyukana'], ['Tsarin wallafa', 'Shirya tsarin wallafa na wata'], ['Taƙaitaccen bayanin kuɗi', 'Nuna kuɗin shiga da kashewa na kwanaki 30 da suka gabata']],
  kk: [['Картадағы парақшаның күйі', 'Парақшамның күйін көрсет'], ['Жауапсыз пікірлер', 'Жауапсыз пікірлерді көрсет'], ['Жауап нобайлары', 'Жауапсыз пікірлерге жауап нобайын дайында'], ['Қызметтер тізімі', 'Қызметтерімнің тізімін көрсет'], ['Мазмұн жоспары', 'Бір айға мазмұн жоспарын дайында'], ['Қаржы шолуы', 'Соңғы 30 күндегі кіріс пен шығынды көрсет']],
};

export function operatorCapabilityExample(name: string | undefined, language: Language): Example | undefined {
  if (language === 'ru' || !name) return undefined;
  return examples[language][featureKeys.indexOf(name)];
}
