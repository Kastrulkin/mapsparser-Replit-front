import type { Language } from '@/i18n/LanguageContext.logic';

type Step = { title: string; body: string };
type Steps = Record<'content-plan-setup' | 'content-plan-preview' | 'content-plan-save' | 'content-plan-review', Step>;

const copy: Record<Language, readonly [string, string, string, string, string, string, string, string]> = {
  ru: ['Подготовьте публикацию', 'Выберите тему для публикации и откройте черновик.', 'Проверьте тему и черновик', 'Перечитайте советы и формулировки перед публикацией.', 'Сохраните черновик', 'В демоверсии черновик сохранится в календаре.', 'Проверьте перед публикацией', 'В демоверсии можно пройти проверку. Материал не будет опубликован.'],
  en: ['Prepare a post', 'Choose a topic and open the draft.', 'Review the topic and draft', 'Check the advice and wording before publishing.', 'Save the draft', 'The draft is saved in the demo calendar.', 'Review before publishing', 'You can try the review step in the demo. The post won’t go live.'],
  es: ['Prepara una publicación', 'Elige un tema y abre el borrador.', 'Revisa el tema y el borrador', 'Comprueba los consejos y el texto antes de publicar.', 'Guarda el borrador', 'El borrador se guardará en el calendario de la demo.', 'Revisa antes de publicar', 'Puedes probar la revisión en la demo. La publicación no se hará pública.'],
  fr: ['Préparez une publication', 'Choisissez un sujet et ouvrez le brouillon.', 'Relisez le sujet et le brouillon', 'Vérifiez les conseils et le texte avant de publier.', 'Enregistrez le brouillon', 'Le brouillon est enregistré dans le calendrier de la démo.', 'Vérifiez avant de publier', 'Vous pouvez essayer cette étape dans la démo. La publication ne sera pas mise en ligne.'],
  de: ['Beitrag vorbereiten', 'Wählen Sie ein Thema und öffnen Sie den Entwurf.', 'Thema und Entwurf prüfen', 'Prüfen Sie die Tipps und Formulierungen vor der Veröffentlichung.', 'Entwurf speichern', 'Der Entwurf wird im Demokalender gespeichert.', 'Vor der Veröffentlichung prüfen', 'In der Demo können Sie die Prüfung ausprobieren. Der Beitrag wird nicht veröffentlicht.'],
  kk: ['Жарияланым дайындаңыз', 'Тақырыпты таңдап, мәтін жобасын ашыңыз.', 'Тақырып пен мәтінді тексеріңіз', 'Жарияламас бұрын кеңестер мен мәтінді оқып шығыңыз.', 'Жобаны сақтаңыз', 'Мәтін жобасы демо күнтізбесіне сақталады.', 'Жариялар алдында қарап шығыңыз', 'Демода тексеру қадамынан өтуге болады. Жарияланым сайтқа шықпайды.'],
  tr: ['Gönderi hazırla', 'Bir konu seç ve taslağı aç.', 'Konuyu ve taslağı incele', 'Yayımlamadan önce önerileri ve metni kontrol et.', 'Taslağı kaydet', 'Taslak demo takvimine kaydedilir.', 'Yayımlamadan önce kontrol et', 'Demoda inceleme adımını deneyebilirsin. Gönderi yayımlanmaz.'],
  el: ['Ετοιμάστε μια ανάρτηση', 'Επιλέξτε θέμα και ανοίξτε το προσχέδιο.', 'Ελέγξτε το θέμα και το προσχέδιο', 'Διαβάστε τις συμβουλές και το κείμενο πριν από τη δημοσίευση.', 'Αποθηκεύστε το προσχέδιο', 'Το προσχέδιο αποθηκεύεται στο ημερολόγιο της δοκιμαστικής έκδοσης.', 'Ελέγξτε πριν από τη δημοσίευση', 'Μπορείτε να δοκιμάσετε τον έλεγχο. Η ανάρτηση δεν θα δημοσιευτεί.'],
  ar: ['جهّز منشورًا', 'اختر موضوعًا وافتح المسودة.', 'راجع الموضوع والمسودة', 'راجع النصائح والصياغة قبل النشر.', 'احفظ المسودة', 'تُحفظ المسودة في تقويم النسخة التجريبية.', 'راجع قبل النشر', 'يمكنك تجربة خطوة المراجعة. لن يُنشر المنشور فعليًا.'],
  ha: ['Shirya saƙon da za a wallafa', 'Zaɓi batu ka buɗe daftarin.', 'Duba batu da daftarin', 'Karanta shawarwarin da rubutun kafin wallafawa.', 'Adana daftarin', 'Za a adana daftarin a kalandar gwaji.', 'Duba kafin wallafawa', 'Za ka iya gwada matakin dubawa. Ba za a wallafa saƙon ba.'],
  hy: ['Պատրաստեք հրապարակում', 'Ընտրեք թեման և բացեք սևագիրը։', 'Ստուգեք թեման և սևագիրը', 'Հրապարակելուց առաջ կարդացեք խորհուրդներն ու տեքստը։', 'Պահպանեք սևագիրը', 'Սևագիրը կպահպանվի փորձնական օրացույցում։', 'Ստուգեք հրապարակելուց առաջ', 'Փորձնական տարբերակում կարող եք անցնել ստուգման քայլը։ Գրառումը չի հրապարակվի։'],
  th: ['เตรียมโพสต์', 'เลือกหัวข้อแล้วเปิดแบบร่าง', 'ตรวจหัวข้อและแบบร่าง', 'อ่านคำแนะนำและตรวจข้อความก่อนเผยแพร่', 'บันทึกแบบร่าง', 'ระบบจะบันทึกแบบร่างไว้ในปฏิทินเดโม', 'ตรวจอีกครั้งก่อนเผยแพร่', 'คุณลองขั้นตอนตรวจสอบในเดโมได้ โพสต์จะไม่ถูกเผยแพร่จริง'],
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
