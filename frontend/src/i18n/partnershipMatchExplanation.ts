import type { Language } from './LanguageContext.logic';
import { localizedNumberFormat } from './localizedNumberFormat';

const copy: Record<Language, readonly [
  compared: string, overlap: string, none: string, complement: string, score: string,
  profile: string, evidence: string, review: string,
]> = {
  ru: ['Сопоставлено услуг: у вас — {own}, у партнёра — {partner}.','Совпадения: {list}.','Названия услуг почти не совпадают.','Дополняющие услуги партнёра: {list}.','Оценка {score} учитывает совпадающие и дополняющие услуги.','Заполните и подтвердите профиль отправителя.','Соберите недостающие открытые данные и повторите проверку.','Проверьте предложение и подготовьте сообщения.'],
  en: ['Services compared: yours {own}, partner’s {partner}.','Direct overlap: {list}.','Few service names match directly.','Partner services that complement yours: {list}.','The {score} score accounts for overlapping and complementary services.','Complete and confirm the sender profile.','Collect the missing public information and run the assessment again.','Review the proposal and prepare the outreach messages.'],
  es: ['Servicios comparados: {own} tuyos y {partner} del socio.','Coincidencias directas: {list}.','Casi no coinciden los nombres de los servicios.','Servicios del socio que complementan los tuyos: {list}.','La puntuación del {score} tiene en cuenta los servicios coincidentes y complementarios.','Completa y confirma el perfil del remitente.','Recopila los datos públicos que faltan y repite la evaluación.','Revisa la propuesta y prepara los mensajes.'],
  fr: ['Prestations comparées : {own} chez vous et {partner} chez le partenaire.','Points communs : {list}.','Peu de noms de prestations correspondent directement.','Prestations du partenaire qui complètent les vôtres : {list}.','Le score de {score} tient compte des prestations communes et complémentaires.','Complétez et confirmez le profil de l’expéditeur.','Collectez les informations publiques manquantes et relancez l’évaluation.','Vérifiez la proposition et préparez les messages de prise de contact.'],
  de: ['Verglichene Leistungen: {own} von Ihnen, {partner} vom Partner.','Direkte Überschneidungen: {list}.','Die Namen der Leistungen stimmen selten überein.','Leistungen des Partners, die Ihre ergänzen: {list}.','Die Bewertung von {score} berücksichtigt übereinstimmende und ergänzende Leistungen.','Vervollständigen und bestätigen Sie das Absenderprofil.','Ergänzen Sie fehlende öffentliche Informationen und wiederholen Sie die Prüfung.','Prüfen Sie das Angebot und bereiten Sie die Nachrichten vor.'],
  el: ['Υπηρεσίες που συγκρίθηκαν: {own} δικές σας, {partner} του συνεργάτη.','Άμεσες συμπτώσεις: {list}.','Λίγες ονομασίες υπηρεσιών συμπίπτουν άμεσα.','Υπηρεσίες του συνεργάτη που συμπληρώνουν τις δικές σας: {list}.','Η βαθμολογία {score} λαμβάνει υπόψη τις κοινές και τις συμπληρωματικές υπηρεσίες.','Συμπληρώστε και επιβεβαιώστε το προφίλ αποστολέα.','Συλλέξτε τις δημόσιες πληροφορίες που λείπουν και επαναλάβετε την αξιολόγηση.','Ελέγξτε την πρόταση και ετοιμάστε τα μηνύματα επικοινωνίας.'],
  tr: ['Karşılaştırılan hizmetler: sizin {own}, iş ortağının {partner}.','Doğrudan örtüşen hizmetler: {list}.','Hizmet adları doğrudan pek örtüşmüyor.','İş ortağının sizinkileri tamamlayan hizmetleri: {list}.','{score} puanı hesaplanırken ortak ve tamamlayıcı hizmetler dikkate alındı.','Gönderen profilini tamamlayıp onaylayın.','Eksik açık bilgileri toplayıp değerlendirmeyi yeniden çalıştırın.','Teklifi gözden geçirin ve iletişim mesajlarını hazırlayın.'],
  ar: ['الخدمات التي تمت مقارنتها: {own} لديك و{partner} لدى الشريك.','الخدمات المشتركة مباشرةً: {list}.','هناك تطابق مباشر محدود بين أسماء الخدمات.','خدمات الشريك التي تكمّل خدماتك: {list}.','تأخذ درجة {score} الخدمات المشتركة والمكمّلة في الحسبان.','أكمل ملف المرسل وأكّد بياناته.','اجمع المعلومات العامة الناقصة وأعد التقييم.','راجع العرض وجهّز رسائل التواصل.'],
  th: ['เปรียบเทียบบริการของคุณ {own} รายการ และของพาร์ตเนอร์ {partner} รายการ','บริการที่ตรงกัน: {list}','ชื่อบริการที่ตรงกันโดยตรงมีน้อย','บริการของพาร์ตเนอร์ที่เสริมกับของคุณ: {list}','คะแนน {score} พิจารณาทั้งบริการที่ตรงกันและบริการที่เสริมกัน','กรอกและยืนยันโปรไฟล์ผู้ส่งให้ครบ','รวบรวมข้อมูลสาธารณะที่ยังขาด แล้วประเมินอีกครั้ง','ตรวจข้อเสนอแล้วเตรียมข้อความติดต่อ'],
  hy: ['Համեմատվել են ձեր {own} և գործընկերոջ {partner} ծառայություններ։','Ուղիղ համընկնումներ՝ {list}։','Ծառայությունների անվանումները գրեթե չեն համընկնում։','Գործընկերոջ ծառայությունները, որոնք լրացնում են ձերը՝ {list}։','{score} գնահատականը հաշվի է առնում համընկնող և փոխլրացնող ծառայությունները։','Լրացրեք և հաստատեք ուղարկողի պրոֆիլը։','Հավաքեք պակասող հանրային տվյալները և կրկնեք գնահատումը։','Վերանայեք առաջարկը և պատրաստեք հաղորդագրությունները։'],
  ha: ['An kwatanta hidimominku {own} da na abokin hulɗa {partner}.','Hidimomin da suka yi daidai: {list}.','Sunayen hidimomi kaɗan ne suka yi daidai kai tsaye.','Hidimomin abokin hulɗa da suka dace da naku: {list}.','Makin {score} ya yi la’akari da hidimomin da suka yi daidai da waɗanda ke taimakon juna.','Ku cika bayanan mai aikawa sannan ku tabbatar da su.','Ku tattara bayanan jama’a da suka rage sannan ku sake tantancewa.','Ku duba tayin ku shirya saƙonnin tuntuɓa.'],
  kk: ['Салыстырылған қызметтер: сізде — {own}, серіктесте — {partner}.','Тікелей сәйкестіктер: {list}.','Қызмет атаулары тікелей сирек сәйкес келеді.','Сіздің қызметтеріңізді толықтыратын серіктес қызметтері: {list}.','{score} бағасы ұқсас және бірін-бірі толықтыратын қызметтерді ескереді.','Жіберуші профилін толтырып, растаңыз.','Жетіспейтін ашық деректерді жинап, бағалауды қайталаңыз.','Ұсынысты қарап, байланыс хабарламаларын дайындаңыз.'],
};

const generatedExplanation = /^Сопоставлено услуг: ваши (\d+), партнёра (\d+)\. (?:(?:Прямые пересечения: (.+?)\.|(Прямых пересечений по названиям услуг почти нет\.)) )?(?:Комплементарные направления у партнёра: (.+?)\. )?Итоговый score (\d+(?:\.\d+)?)% рассчитан по (?:балансу пересечений и комплементарности|пересечениям и комплементарности)\.$/u;

export function localizePartnershipMatchExplanation(value: string | undefined, language: Language): string | undefined {
  if (!value) return value;
  const match = generatedExplanation.exec(value);
  if (!match) return value;
  const [, own, partner, overlap, noOverlap, complement, score] = match;
  const [comparedText, overlapText, noneText, complementText, scoreText] = copy[language];
  const format = localizedNumberFormat(language);
  const percent = localizedNumberFormat(language, { style: 'percent', maximumFractionDigits: 2 });
  return [
    comparedText.replace('{own}', format.format(Number(own))).replace('{partner}', format.format(Number(partner))),
    overlap ? overlapText.replace('{list}', () => overlap) : noOverlap ? noneText : '',
    complement ? complementText.replace('{list}', () => complement) : '',
    scoreText.replace('{score}', percent.format(Number(score) / 100)),
  ].filter(Boolean).join(' ');
}

export function localizePartnershipMatchNextAction(value: string | undefined, language: Language): string | undefined {
  const [, , , , , profile, evidence, review] = copy[language];
  switch (value?.trim()) {
    case 'Заполните и подтвердите профиль отправителя': return profile;
    case 'Соберите недостающие публичные факты и повторите проверку': return evidence;
    case 'Проверьте предложение и подготовьте цепочку касаний': return review;
    default: return value;
  }
}
