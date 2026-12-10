import type { Language } from './LanguageContext.logic';

type ResultCopy = readonly [
  missing: string, sources: string, reply: string, recipient: string, post: string,
  draft: string, email: string, message: string, result: string, subject: string,
];

export const automationResultCopy: Record<Language, ResultCopy> = {
  ru: ['Нужно уточнить', 'Источники', 'Готовый ответ', 'Для', 'Готовый текст поста', 'Готовый черновик', 'Готовое письмо', 'Готовое сообщение', 'Готовый результат', 'Тема'],
  en: ['Needs clarification', 'Sources', 'Prepared reply', 'For', 'Prepared post', 'Draft', 'Prepared email', 'Prepared message', 'Prepared result', 'Subject'],
  es: ['Por aclarar', 'Fuentes', 'Respuesta preparada', 'Para', 'Publicación preparada', 'Borrador', 'Correo preparado', 'Mensaje preparado', 'Resultado preparado', 'Asunto'],
  fr: ['À préciser', 'Sources', 'Réponse préparée', 'Pour', 'Publication préparée', 'Brouillon', 'E-mail préparé', 'Message préparé', 'Résultat préparé', 'Objet'],
  de: ['Zu klären', 'Quellen', 'Vorbereitete Antwort', 'Für', 'Vorbereiteter Beitrag', 'Entwurf', 'Vorbereitete E-Mail', 'Vorbereitete Nachricht', 'Vorbereitetes Ergebnis', 'Betreff'],
  el: ['Χρειάζεται διευκρίνιση', 'Πηγές', 'Έτοιμη απάντηση', 'Για', 'Έτοιμη ανάρτηση', 'Προσχέδιο', 'Έτοιμο email', 'Έτοιμο μήνυμα', 'Έτοιμο αποτέλεσμα', 'Θέμα'],
  tr: ['Netleştirilmesi gerekenler', 'Kaynaklar', 'Hazırlanan yanıt', 'Kime', 'Hazırlanan gönderi', 'Taslak', 'Hazırlanan e-posta', 'Hazırlanan mesaj', 'Hazırlanan sonuç', 'Konu'],
  ar: ['يحتاج إلى توضيح', 'المصادر', 'ردّ مُعدّ', 'إلى', 'منشور مُعدّ', 'مسودة', 'بريد إلكتروني مُعدّ', 'رسالة مُعدّة', 'نتيجة مُعدّة', 'الموضوع'],
  th: ['ต้องขอข้อมูลเพิ่มเติม', 'แหล่งข้อมูล', 'คำตอบที่เตรียมไว้', 'สำหรับ', 'โพสต์ที่เตรียมไว้', 'ฉบับร่าง', 'อีเมลที่เตรียมไว้', 'ข้อความที่เตรียมไว้', 'ผลลัพธ์ที่เตรียมไว้', 'หัวเรื่อง'],
  hy: ['Պետք է հստակեցնել', 'Աղբյուրներ', 'Պատրաստված պատասխան', 'Ում համար', 'Պատրաստված գրառում', 'Սևագիր', 'Պատրաստված նամակ', 'Պատրաստված հաղորդագրություն', 'Պատրաստված արդյունք', 'Թեմա'],
  ha: ['Ana buƙatar ƙarin bayani', 'Majiyoyi', 'Amsar da aka shirya', 'Ga', 'Rubutun da aka shirya', 'Daftari', 'Imel ɗin da aka shirya', 'Saƙon da aka shirya', 'Sakamakon da aka shirya', 'Jigo'],
  kk: ['Нақтылау қажет', 'Дереккөздер', 'Дайын жауап', 'Кімге', 'Дайын жазба', 'Нобай', 'Дайын электрондық хат', 'Дайын хабарлама', 'Дайын нәтиже', 'Тақырып'],
};
