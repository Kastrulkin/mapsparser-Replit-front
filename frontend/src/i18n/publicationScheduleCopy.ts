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

export const publicationScheduleHelp: Record<Language, readonly [
  prepare: string, rewrite: string, approve: string, blocked: string, scheduled: string, noneReady: string,
]> = {
  ru: ['Сначала подготовьте тексты для выбранных каналов.', 'Откройте канал и исправьте фразы, которые не прошли проверку.', 'Проверьте текст и нажмите «Утвердить». После этого можно запланировать отправку.', 'Проверьте, какие каналы нужно подключить и где пост нужно разместить вручную.', 'Публикация уже запланирована или ждёт размещения.', 'Пока ни один канал не готов к отправке. Откройте список каналов и проверьте статусы.'],
  en: ['Prepare text for the selected channels first.', 'Open the channel and edit the phrases flagged in review.', 'Review the text and select Approve. You can then schedule the post.', 'Check which channels need connecting and where you need to publish manually.', 'The post is already scheduled or waiting to be published.', 'No channels are ready to send yet. Open the channel list and check their statuses.'],
  es: ['Prepara primero los textos para los canales seleccionados.', 'Abre el canal y corrige las frases marcadas en la revisión.', 'Revisa el texto y selecciona Aprobar. Después podrás programar la publicación.', 'Comprueba qué canales debes conectar y dónde debes publicar manualmente.', 'La publicación ya está programada o pendiente de publicación.', 'Todavía no hay canales listos para el envío. Abre la lista de canales y revisa sus estados.'],
  fr: ['Préparez d’abord les textes des canaux sélectionnés.', 'Ouvrez le canal et corrigez les passages signalés lors de la vérification.', 'Vérifiez le texte et sélectionnez Valider. Vous pourrez ensuite programmer la publication.', 'Vérifiez quels canaux doivent être connectés et où publier manuellement.', 'La publication est déjà programmée ou en attente de mise en ligne.', 'Aucun canal n’est prêt pour l’envoi. Ouvrez la liste des canaux et vérifiez leur statut.'],
  de: ['Bereiten Sie zuerst die Texte für die ausgewählten Kanäle vor.', 'Öffnen Sie den Kanal und bearbeiten Sie die bei der Prüfung markierten Formulierungen.', 'Prüfen Sie den Text und wählen Sie Freigeben. Danach können Sie den Beitrag einplanen.', 'Prüfen Sie, welche Kanäle verbunden werden müssen und wo Sie manuell veröffentlichen müssen.', 'Der Beitrag ist bereits geplant oder wartet auf die Veröffentlichung.', 'Noch kein Kanal ist versandbereit. Öffnen Sie die Kanalliste und prüfen Sie den Status.'],
  el: ['Ετοιμάστε πρώτα τα κείμενα για τα επιλεγμένα κανάλια.', 'Ανοίξτε το κανάλι και διορθώστε τις φράσεις που επισημάνθηκαν στον έλεγχο.', 'Ελέγξτε το κείμενο και επιλέξτε Έγκριση. Έπειτα μπορείτε να προγραμματίσετε τη δημοσίευση.', 'Ελέγξτε ποια κανάλια χρειάζονται σύνδεση και πού πρέπει να δημοσιεύσετε μη αυτόματα.', 'Η δημοσίευση έχει ήδη προγραμματιστεί ή περιμένει να αναρτηθεί.', 'Κανένα κανάλι δεν είναι ακόμη έτοιμο για αποστολή. Ανοίξτε τη λίστα και ελέγξτε την κατάστασή τους.'],
  tr: ['Önce seçilen kanallar için metinleri hazırlayın.', 'Kanalı açın ve incelemede işaretlenen ifadeleri düzeltin.', 'Metni inceleyip Onayla düğmesine basın. Ardından gönderiyi zamanlayabilirsiniz.', 'Hangi kanalların bağlanması gerektiğini ve nerede elle yayımlamanız gerektiğini kontrol edin.', 'Gönderi zaten zamanlandı veya yayımlanmayı bekliyor.', 'Henüz hiçbir kanal gönderime hazır değil. Kanal listesini açıp durumları kontrol edin.'],
  ar: ['أعدّ النصوص للقنوات المحددة أولًا.', 'افتح القناة وعدّل العبارات التي أشارت إليها المراجعة.', 'راجع النص واختر «اعتماد». بعد ذلك يمكنك جدولة النشر.', 'تحقّق من القنوات التي تحتاج إلى ربط ومن القنوات التي تتطلب النشر يدويًا.', 'تمت جدولة المنشور بالفعل أو أنه بانتظار النشر.', 'لا توجد قنوات جاهزة للإرسال بعد. افتح قائمة القنوات وتحقق من حالاتها.'],
  th: ['เตรียมข้อความสำหรับช่องทางที่เลือกก่อน', 'เปิดช่องทางแล้วแก้ข้อความที่ถูกระบุในการตรวจสอบ', 'ตรวจสอบข้อความแล้วเลือกอนุมัติ จากนั้นจึงตั้งเวลาเผยแพร่ได้', 'ตรวจสอบว่าต้องเชื่อมต่อช่องทางใดและต้องเผยแพร่ด้วยตนเองที่ไหน', 'โพสต์นี้ตั้งเวลาแล้วหรือกำลังรอเผยแพร่', 'ยังไม่มีช่องทางพร้อมส่ง เปิดรายการช่องทางเพื่อตรวจสอบสถานะ'],
  hy: ['Նախ պատրաստեք տեքստերը ընտրված ալիքների համար։', 'Բացեք ալիքը և խմբագրեք ստուգման ժամանակ նշված արտահայտությունները։', 'Ստուգեք տեքստը և ընտրեք «Հաստատել»։ Դրանից հետո կարող եք պլանավորել հրապարակումը։', 'Ստուգեք՝ որ ալիքներն է պետք միացնել և որտեղ է պետք հրապարակել ձեռքով։', 'Գրառումն արդեն պլանավորված է կամ սպասում է հրապարակման։', 'Դեռ ոչ մի ալիք պատրաստ չէ ուղարկման։ Բացեք ալիքների ցանկը և ստուգեք կարգավիճակները։'],
  ha: ['Ku fara da shirya rubutun tashoshin da aka zaɓa.', 'Buɗe tashar ku gyara kalmomin da aka nuna yayin dubawa.', 'Duba rubutun sannan ku zaɓi Amince. Daga nan za ku iya tsara lokacin wallafawa.', 'Duba tashoshin da ake buƙatar haɗawa da inda za a wallafa da hannu.', 'An riga an tsara lokacin wallafar ko tana jiran wallafawa.', 'Har yanzu babu tashar da ta shirya aikawa. Buɗe jerin tashoshi ku duba matsayinsu.'],
  kk: ['Алдымен таңдалған арналарға мәтін дайындаңыз.', 'Арнаны ашып, тексеру кезінде белгіленген тіркестерді түзетіңіз.', 'Мәтінді тексеріп, «Бекіту» түймесін басыңыз. Содан кейін жіберуді жоспарлай аласыз.', 'Қай арналарды қосу керек екенін және жазбаны қайда қолмен жариялау қажет екенін тексеріңіз.', 'Жазба жоспарланған немесе жариялауды күтіп тұр.', 'Әзірге жіберуге дайын арна жоқ. Арналар тізімін ашып, күйлерін тексеріңіз.'],
};

export const publicationApprovalFeedback: Record<Language, readonly [
  savedAndApproved: string, approved: string, failed: string,
]> = {
  ru: ['Изменения сохранены, публикации утверждены.', 'Публикации утверждены.', 'Не удалось утвердить публикации'],
  en: ['Changes saved and posts approved.', 'Posts approved.', 'Couldn’t approve all posts.'],
  es: ['Cambios guardados y publicaciones aprobadas.', 'Publicaciones aprobadas.', 'No se pudieron aprobar todas las publicaciones.'],
  fr: ['Modifications enregistrées et publications validées.', 'Publications validées.', 'Impossible de valider toutes les publications.'],
  de: ['Änderungen gespeichert und Beiträge freigegeben.', 'Beiträge freigegeben.', 'Nicht alle Beiträge konnten freigegeben werden.'],
  el: ['Οι αλλαγές αποθηκεύτηκαν και οι δημοσιεύσεις εγκρίθηκαν.', 'Οι δημοσιεύσεις εγκρίθηκαν.', 'Δεν ήταν δυνατή η έγκριση όλων των δημοσιεύσεων.'],
  tr: ['Değişiklikler kaydedildi ve gönderiler onaylandı.', 'Gönderiler onaylandı.', 'Tüm gönderiler onaylanamadı.'],
  ar: ['تم حفظ التغييرات واعتماد المنشورات.', 'تم اعتماد المنشورات.', 'تعذّر اعتماد جميع المنشورات.'],
  th: ['บันทึกการเปลี่ยนแปลงและอนุมัติโพสต์แล้ว', 'อนุมัติโพสต์แล้ว', 'อนุมัติบางโพสต์ไม่ได้'],
  hy: ['Փոփոխությունները պահպանվել են, իսկ հրապարակումները՝ հաստատվել։', 'Հրապարակումները հաստատվել են։', 'Չհաջողվեց հաստատել բոլոր հրապարակումները։'],
  ha: ['An adana canje-canje kuma an amince da wallafe-wallafen.', 'An amince da wallafe-wallafen.', 'An kasa amincewa da duk wallafe-wallafen.'],
  kk: ['Өзгерістер сақталды, жазбалар бекітілді.', 'Жазбалар бекітілді.', 'Барлық жазбаны бекіту мүмкін болмады.'],
};

export const publicationQueueFeedback: Record<Language, readonly [handled: string, failed: string]> = {
  ru: ['Каналов в расписании или ожидающих размещения: {count}.', 'Не удалось поставить в расписание'],
  en: ['Channels scheduled or awaiting placement: {count}.', 'Couldn’t schedule the post.'],
  es: ['Canales programados o pendientes de publicación: {count}.', 'No se pudo programar la publicación.'],
  fr: ['Canaux programmés ou en attente de publication : {count}.', 'Impossible de programmer la publication.'],
  de: ['Kanäle mit geplantem oder ausstehendem Beitrag: {count}.', 'Der Beitrag konnte nicht eingeplant werden.'],
  el: ['Κανάλια με προγραμματισμένη ή εκκρεμή δημοσίευση: {count}.', 'Δεν ήταν δυνατός ο προγραμματισμός της δημοσίευσης.'],
  tr: ['Zamanlanan veya yayımlanmayı bekleyen kanal sayısı: {count}.', 'Gönderi zamanlanamadı.'],
  ar: ['عدد القنوات التي جُدول النشر فيها أو تنتظر النشر: {count}.', 'تعذّرت جدولة المنشور.'],
  th: ['ช่องทางที่ตั้งเวลาแล้วหรือรอเผยแพร่: {count} ช่องทาง', 'ตั้งเวลาเผยแพร่ไม่ได้'],
  hy: ['Ալիքներ, որոնց գրառումը պլանավորված է կամ սպասում է հրապարակման՝ {count}։', 'Չհաջողվեց պլանավորել հրապարակումը։'],
  ha: ['Tashoshin da aka tsara lokacinsu ko suke jiran wallafawa: {count}.', 'An kasa tsara lokacin wallafar.'],
  kk: ['Жоспарланған немесе жариялауды күтіп тұрған арналар: {count}.', 'Жариялауды жоспарлау мүмкін болмады.'],
};
