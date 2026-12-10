import type { Language } from '@/i18n/LanguageContext.logic';

type Step = { title: string; body: string };
type Steps = Record<'content-plan-setup' | 'content-plan-preview' | 'content-plan-save' | 'content-plan-review', Step>;

const copy: Record<Language, readonly [string, string, string, string, string, string, string, string]> = {
  ru: ['Подготовьте публикацию', "Укажите цель, период, частоту и каналы публикации.", 'Проверьте тему и черновик', 'Перечитайте советы и формулировки перед публикацией.', 'Сохраните черновик', 'В демоверсии черновик сохранится в календаре.', 'Проверьте перед публикацией', 'В демоверсии можно пройти проверку. Материал не будет опубликован.'],
  en: ['Prepare a post', "Set the goal, date range, publishing frequency, and channels.", 'Review the topic and draft', 'Check the advice and wording before publishing.', 'Save the draft', 'The draft is saved in the demo calendar.', 'Review before publishing', 'You can try the review step in the demo. The post won’t go live.'],
  es: ['Prepara una publicación', "Indica el objetivo, el período, la frecuencia y los canales de publicación.", 'Revisa el tema y el borrador', 'Comprueba los consejos y el texto antes de publicar.', 'Guarda el borrador', 'El borrador se guardará en el calendario de la demo.', 'Revisa antes de publicar', 'Puedes probar la revisión en la demo. La publicación no se hará pública.'],
  fr: ['Préparez une publication', "Choisissez l’objectif, la période, la fréquence et les canaux de publication.", 'Relisez le sujet et le brouillon', 'Vérifiez les conseils et le texte avant de publier.', 'Enregistrez le brouillon', 'Le brouillon est enregistré dans le calendrier de la démo.', 'Vérifiez avant de publier', 'Vous pouvez essayer cette étape dans la démo. La publication ne sera pas mise en ligne.'],
  de: ['Beitrag vorbereiten', "Legen Sie Ziel, Zeitraum, Häufigkeit und Veröffentlichungskanäle fest.", 'Thema und Entwurf prüfen', 'Prüfen Sie die Tipps und Formulierungen vor der Veröffentlichung.', 'Entwurf speichern', 'Der Entwurf wird im Demokalender gespeichert.', 'Vor der Veröffentlichung prüfen', 'In der Demo können Sie die Prüfung ausprobieren. Der Beitrag wird nicht veröffentlicht.'],
  kk: ['Жарияланым дайындаңыз', "Мақсатты, кезеңді, жариялау жиілігін және арналарды таңдаңыз.", 'Тақырып пен мәтінді тексеріңіз', 'Жарияламас бұрын кеңестер мен мәтінді оқып шығыңыз.', 'Жобаны сақтаңыз', 'Мәтін жобасы демо күнтізбесіне сақталады.', 'Жариялар алдында қарап шығыңыз', 'Демода тексеру қадамынан өтуге болады. Жарияланым сайтқа шықпайды.'],
  tr: ['Gönderi hazırla', "Hedefi, dönemi, yayın sıklığını ve kanalları belirle.", 'Konuyu ve taslağı incele', 'Yayımlamadan önce önerileri ve metni kontrol et.', 'Taslağı kaydet', 'Taslak demo takvimine kaydedilir.', 'Yayımlamadan önce kontrol et', 'Demoda inceleme adımını deneyebilirsin. Gönderi yayımlanmaz.'],
  el: ['Ετοιμάστε μια ανάρτηση', "Ορίστε τον στόχο, την περίοδο, τη συχνότητα και τα κανάλια δημοσίευσης.", 'Ελέγξτε το θέμα και το προσχέδιο', 'Διαβάστε τις συμβουλές και το κείμενο πριν από τη δημοσίευση.', 'Αποθηκεύστε το προσχέδιο', 'Το προσχέδιο αποθηκεύεται στο ημερολόγιο της δοκιμαστικής έκδοσης.', 'Ελέγξτε πριν από τη δημοσίευση', 'Μπορείτε να δοκιμάσετε τον έλεγχο. Η ανάρτηση δεν θα δημοσιευτεί.'],
  ar: ['جهّز منشورًا', "حدّد الهدف والفترة ووتيرة النشر والقنوات.", 'راجع الموضوع والمسودة', 'راجع النصائح والصياغة قبل النشر.', 'احفظ المسودة', 'تُحفظ المسودة في تقويم النسخة التجريبية.', 'راجع قبل النشر', 'يمكنك تجربة خطوة المراجعة. لن يُنشر المنشور فعليًا.'],
  ha: ['Shirya saƙon da za a wallafa', "Zaɓi manufa, lokacin shirin, yawan wallafawa da tashoshin da za ka yi amfani da su.", 'Duba batu da daftarin', 'Karanta shawarwarin da rubutun kafin wallafawa.', 'Adana daftarin', 'Za a adana daftarin a kalandar gwaji.', 'Duba kafin wallafawa', 'Za ka iya gwada matakin dubawa. Ba za a wallafa saƙon ba.'],
  hy: ['Պատրաստեք հրապարակում', "Ընտրեք նպատակը, ժամանակահատվածը, հրապարակումների հաճախականությունն ու ալիքները։", 'Ստուգեք թեման և սևագիրը', 'Հրապարակելուց առաջ կարդացեք խորհուրդներն ու տեքստը։', 'Պահպանեք սևագիրը', 'Սևագիրը կպահպանվի փորձնական օրացույցում։', 'Ստուգեք հրապարակելուց առաջ', 'Փորձնական տարբերակում կարող եք անցնել ստուգման քայլը։ Գրառումը չի հրապարակվի։'],
  th: ['เตรียมโพสต์', "เลือกเป้าหมาย ช่วงเวลา ความถี่ และช่องทางที่จะเผยแพร่", 'ตรวจหัวข้อและแบบร่าง', 'อ่านคำแนะนำและตรวจข้อความก่อนเผยแพร่', 'บันทึกแบบร่าง', 'ระบบจะบันทึกแบบร่างไว้ในปฏิทินเดโม', 'ตรวจอีกครั้งก่อนเผยแพร่', 'คุณลองขั้นตอนตรวจสอบในเดโมได้ โพสต์จะไม่ถูกเผยแพร่จริง'],
};

export function contentPlanTourSteps(language: Language): Steps {
  const [setupTitle, setupBody, previewTitle, previewBody, saveTitle, saveBody, reviewTitle, reviewBody] = copy[language];
  return {
    'content-plan-setup': { title: setupTitle, body: setupBody },
    'content-plan-preview': { title: previewTitle, body: previewBody },
    'content-plan-save': { title: saveTitle, body: saveBody },
    'content-plan-review': { title: reviewTitle, body: reviewBody },
  };
}
