import type { Language } from './LanguageContext.logic';

type DraftSnapshotCopy = readonly [
  result: string, pending: string, reviewText: string, missingName: string,
  missingChannel: string, missingAddress: string, stale: string,
];

export const automationDraftSnapshotCopy: Record<Language, DraftSnapshotCopy> = {
  ru: ['Результат', 'Ожидают решения', 'Текст, который будет утверждён', 'Получатель не указан', 'канал не указан', 'адрес не указан', 'Проверка черновиков устарела или неполна. Пересоздайте проверку перед утверждением.'],
  en: ['Result', 'Awaiting a decision', 'Text for approval', 'Recipient not specified', 'channel not specified', 'address not specified', 'The draft preview is out of date or incomplete. Generate a new preview before approving.'],
  es: ['Resultado', 'Pendientes de decisión', 'Texto pendiente de aprobación', 'Destinatario sin especificar', 'canal sin especificar', 'dirección sin especificar', 'La vista previa de los borradores está desactualizada o incompleta. Genera una nueva antes de aprobarlos.'],
  fr: ['Résultat', 'En attente de décision', 'Texte à valider', 'Destinataire non renseigné', 'canal non renseigné', 'adresse non renseignée', 'L’aperçu des brouillons est périmé ou incomplet. Générez un nouvel aperçu avant de valider.'],
  de: ['Ergebnis', 'Entscheidung ausstehend', 'Text zur Freigabe', 'Empfänger nicht angegeben', 'Kanal nicht angegeben', 'Adresse nicht angegeben', 'Die Entwurfsvorschau ist veraltet oder unvollständig. Erstellen Sie vor der Freigabe eine neue Vorschau.'],
  el: ['Αποτέλεσμα', 'Σε αναμονή απόφασης', 'Κείμενο προς έγκριση', 'Δεν έχει οριστεί παραλήπτης', 'δεν έχει οριστεί κανάλι', 'δεν έχει οριστεί διεύθυνση', 'Η προεπισκόπηση των προσχεδίων έχει παλιώσει ή είναι ελλιπής. Δημιουργήστε νέα προεπισκόπηση πριν από την έγκριση.'],
  tr: ['Sonuç', 'Karar bekleyenler', 'Onaya sunulan metin', 'Alıcı belirtilmemiş', 'kanal belirtilmemiş', 'adres belirtilmemiş', 'Taslak önizlemesi güncel değil veya eksik. Onaylamadan önce yeni bir önizleme oluşturun.'],
  ar: ['النتيجة', 'بانتظار القرار', 'النص المطلوب اعتماده', 'لم يُحدَّد المستلِم', 'لم تُحدَّد القناة', 'لم يُحدَّد العنوان', 'معاينة المسودات قديمة أو غير مكتملة. أنشئ معاينة جديدة قبل الموافقة.'],
  th: ['ผลลัพธ์', 'รอการตัดสินใจ', 'ข้อความที่รออนุมัติ', 'ไม่ได้ระบุผู้รับ', 'ไม่ได้ระบุช่องทาง', 'ไม่ได้ระบุที่อยู่', 'ตัวอย่างฉบับร่างไม่เป็นปัจจุบันหรือไม่ครบถ้วน โปรดสร้างตัวอย่างใหม่ก่อนอนุมัติ'],
  hy: ['Արդյունք', 'Սպասում են որոշման', 'Հաստատման ենթակա տեքստ', 'Ստացողը նշված չէ', 'ալիքը նշված չէ', 'հասցեն նշված չէ', 'Սևագրերի նախադիտումը հնացած է կամ թերի։ Հաստատելուց առաջ ստեղծեք նոր նախադիտում։'],
  ha: ['Sakamako', 'Ana jiran yanke shawara', 'Rubutun da ake son amincewa da shi', 'Ba a bayyana mai karɓa ba', 'ba a bayyana hanyar aikawa ba', 'ba a bayyana adireshi ba', 'Samfurin daftarin ya tsufa ko bai cika ba. Ƙirƙiri sabon samfur kafin ka amince.'],
  kk: ['Нәтиже', 'Шешім күтіп тұрғандар', 'Бекітілетін мәтін', 'Алушы көрсетілмеген', 'арна көрсетілмеген', 'мекенжай көрсетілмеген', 'Нобайлардың алдын ала көрінісі ескірген немесе толық емес. Бекітпес бұрын оны қайта жасаңыз.'],
};
