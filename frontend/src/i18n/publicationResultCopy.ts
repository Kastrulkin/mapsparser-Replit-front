import type { Language } from './LanguageContext.logic';

export const publicationResultCopy: Record<Language, readonly [
  views: string, reactions: string, inquiries: string, leads: string, addInquiry: string, addLead: string,
  open: string, inquirySaved: string, leadSaved: string, saveFailed: string,
]> = {
  ru: ['Просмотры', 'Реакции', 'Обращения', 'Заявки', 'Обращение', 'Заявка', 'Открыть пост', 'Обращение сохранено и будет учтено в следующем плане.', 'Заявка сохранена и будет учтена в следующем плане.', 'Не удалось сохранить результат.'],
  en: ['Views', 'Engagements', 'Inquiries', 'Leads', 'Inquiry', 'Lead', 'Open post', 'Inquiry saved. It will inform your next plan.', 'Lead saved. It will inform your next plan.', 'Couldn’t save the result.'],
  es: ['Visualizaciones', 'Interacciones', 'Consultas', 'Clientes potenciales', 'Consulta', 'Cliente potencial', 'Abrir publicación', 'Consulta guardada. Se tendrá en cuenta en el próximo plan.', 'Cliente potencial guardado. Se tendrá en cuenta en el próximo plan.', 'No se pudo guardar el resultado.'],
  fr: ['Vues', 'Interactions', 'Demandes', 'Prospects', 'Demande', 'Prospect', 'Ouvrir la publication', 'Demande enregistrée. Elle sera prise en compte dans le prochain plan.', 'Prospect enregistré. Il sera pris en compte dans le prochain plan.', 'Impossible d’enregistrer le résultat.'],
  de: ['Aufrufe', 'Interaktionen', 'Anfragen', 'Leads', 'Anfrage', 'Lead', 'Beitrag öffnen', 'Anfrage gespeichert. Sie wird im nächsten Plan berücksichtigt.', 'Lead gespeichert. Er wird im nächsten Plan berücksichtigt.', 'Das Ergebnis konnte nicht gespeichert werden.'],
  el: ['Προβολές', 'Αλληλεπιδράσεις', 'Ερωτήματα', 'Υποψήφιοι πελάτες', 'Ερώτημα', 'Υποψήφιος πελάτης', 'Άνοιγμα δημοσίευσης', 'Το ερώτημα καταχωρίστηκε και θα ληφθεί υπόψη στο επόμενο πλάνο.', 'Ο υποψήφιος πελάτης καταχωρίστηκε και θα ληφθεί υπόψη στο επόμενο πλάνο.', 'Δεν ήταν δυνατή η αποθήκευση του αποτελέσματος.'],
  tr: ['Görüntülemeler', 'Etkileşimler', 'Sorular', 'Potansiyel müşteriler', 'Soru', 'Potansiyel müşteri', 'Gönderiyi aç', 'Soru kaydedildi. Sonraki planda dikkate alınacak.', 'Potansiyel müşteri kaydedildi. Sonraki planda dikkate alınacak.', 'Sonuç kaydedilemedi.'],
  ar: ['المشاهدات', 'التفاعلات', 'الاستفسارات', 'العملاء المحتملون', 'استفسار', 'عميل محتمل', 'فتح المنشور', 'تم حفظ الاستفسار وسيُؤخذ في الاعتبار في الخطة المقبلة.', 'تم حفظ العميل المحتمل وسيُؤخذ في الاعتبار في الخطة المقبلة.', 'تعذّر حفظ النتيجة.'],
  th: ['ยอดดู', 'การมีส่วนร่วม', 'ข้อความสอบถาม', 'ผู้สนใจ', 'ข้อความสอบถาม', 'ผู้สนใจ', 'เปิดโพสต์', 'บันทึกข้อความสอบถามแล้ว ระบบจะนำไปใช้ในแผนถัดไป', 'บันทึกผู้สนใจแล้ว ระบบจะนำไปใช้ในแผนถัดไป', 'บันทึกผลไม่ได้'],
  hy: ['Դիտումներ', 'Փոխազդեցություններ', 'Հարցումներ', 'Պոտենցիալ հաճախորդներ', 'Հարցում', 'Պոտենցիալ հաճախորդ', 'Բացել հրապարակումը', 'Հարցումը պահպանվել է և հաշվի կառնվի հաջորդ պլանում։', 'Պոտենցիալ հաճախորդը գրանցվել է և հաշվի կառնվի հաջորդ պլանում։', 'Չհաջողվեց պահպանել արդյունքը։'],
  ha: ['Kallo', 'Mu’amala', 'Tambayoyi', 'Masu sha’awar saya', 'Tambaya', 'Mai sha’awar saya', 'Buɗe wallafar', 'An adana tambayar. Za a yi amfani da ita a shiri na gaba.', 'An adana mai sha’awar saya. Za a yi amfani da bayanin a shiri na gaba.', 'An kasa adana sakamakon.'],
  kk: ['Қаралымдар', 'Әрекеттер', 'Сұраулар', 'Өтінімдер', 'Сұрау', 'Өтінім', 'Жазбаны ашу', 'Сұрау сақталды. Ол келесі жоспарда ескеріледі.', 'Өтінім сақталды. Ол келесі жоспарда ескеріледі.', 'Нәтижені сақтау мүмкін болмады.'],
};
