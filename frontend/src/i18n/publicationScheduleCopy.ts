import type { Language } from './LanguageContext.logic';

export const publicationScheduleCopy: Record<Language, readonly [
  approving: string, saveAndApprove: string, approve: string, approved: string,
  scheduling: string, schedule: string, tooltip: string,
]> = {
  ru: ['Утверждаем...', 'Сохранить и утвердить', 'Утвердить', 'Текст утверждён', 'Ставим...', 'Запланировать отправку', 'LocalOS отправит пост через выбранные каналы. Если понадобится настройка, вы увидите подсказку.'],
  en: ['Approving…', 'Save and approve', 'Approve', 'Text approved', 'Scheduling…', 'Schedule publishing', 'LocalOS will send the post through the selected channels. If a channel needs setup, you’ll see what to do.'],
  es: ['Aprobando…', 'Guardar y aprobar', 'Aprobar', 'Texto aprobado', 'Programando…', 'Programar publicación', 'LocalOS enviará la publicación a los canales seleccionados. Si hace falta configurar alguno, verás qué hacer.'],
  fr: ['Validation…', 'Enregistrer et valider', 'Valider', 'Texte validé', 'Programmation…', 'Programmer la publication', 'LocalOS enverra la publication aux canaux sélectionnés. Si un canal doit être configuré, les étapes à suivre s’afficheront.'],
  de: ['Wird freigegeben…', 'Speichern und freigeben', 'Freigeben', 'Text freigegeben', 'Wird geplant…', 'Veröffentlichung planen', 'LocalOS sendet den Beitrag über die ausgewählten Kanäle. Falls ein Kanal eingerichtet werden muss, sehen Sie die nächsten Schritte.'],
  el: ['Έγκριση…', 'Αποθήκευση και έγκριση', 'Έγκριση', 'Το κείμενο εγκρίθηκε', 'Προγραμματισμός…', 'Προγραμματισμός δημοσίευσης', 'Το LocalOS θα στείλει τη δημοσίευση στα επιλεγμένα κανάλια. Αν κάποιο χρειάζεται ρύθμιση, θα δείτε οδηγίες.'],
  tr: ['Onaylanıyor…', 'Kaydet ve onayla', 'Onayla', 'Metin onaylandı', 'Zamanlanıyor…', 'Yayını zamanla', 'LocalOS gönderiyi seçilen kanallara gönderir. Bir kanalın kurulması gerekiyorsa ne yapacağınızı gösterir.'],
  ar: ['جارٍ الاعتماد…', 'حفظ واعتماد', 'اعتماد', 'تم اعتماد النص', 'جارٍ الجدولة…', 'جدولة النشر', 'سيرسل LocalOS المنشور عبر القنوات المحددة. إذا احتاجت إحداها إلى إعداد، ستظهر لك الخطوات.'],
  th: ['กำลังอนุมัติ…', 'บันทึกและอนุมัติ', 'อนุมัติ', 'อนุมัติข้อความแล้ว', 'กำลังตั้งเวลา…', 'ตั้งเวลาเผยแพร่', 'LocalOS จะส่งโพสต์ผ่านช่องทางที่เลือก หากต้องตั้งค่าช่องทาง ระบบจะแจ้งขั้นตอนให้ทราบ'],
  hy: ['Հաստատվում է…', 'Պահպանել և հաստատել', 'Հաստատել', 'Տեքստը հաստատված է', 'Պլանավորվում է…', 'Պլանավորել հրապարակումը', 'LocalOS-ը գրառումը կուղարկի ընտրված ալիքներով։ Եթե որևէ ալիք կարգավորման կարիք ունի, կտեսնեք անհրաժեշտ քայլերը։'],
  ha: ['Ana amincewa…', 'Adana kuma amince', 'Amince', 'An amince da rubutun', 'Ana tsara lokaci…', 'Tsara lokacin wallafawa', 'LocalOS zai aika wallafar ta tashoshin da aka zaɓa. Idan tasha tana buƙatar saiti, za ku ga matakan da za ku bi.'],
  kk: ['Бекітіліп жатыр…', 'Сақтау және бекіту', 'Бекіту', 'Мәтін бекітілді', 'Жоспарланып жатыр…', 'Жіберуді жоспарлау', 'LocalOS жазбаны таңдалған арналарға жібереді. Арнаны баптау қажет болса, нұсқау көрсетіледі.'],
};
