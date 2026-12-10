import type { Language } from './LanguageContext.logic';

export const creatorCatalogLabels: Record<Language, readonly [
  preview: string, catalog: string, creator: string, audience: string, description: string,
  topics: string, terms: string, price: string, evidence: string, actions: string,
]> = {
  ru: ['Превью каталога инфлюенсеров', 'Каталог инфлюенсеров', 'Автор', 'Аудитория', 'Описание', 'Темы и площадки', 'Условия', 'Стоимость', 'Подтверждение', 'Действия'],
  en: ['Creator catalog preview', 'Creator catalog', 'Creator', 'Audience', 'Description', 'Topics and platforms', 'Terms', 'Price', 'Evidence', 'Actions'],
  es: ['Vista previa del catálogo de creadores', 'Catálogo de creadores', 'Creador', 'Audiencia', 'Descripción', 'Temas y plataformas', 'Condiciones', 'Precio', 'Fuentes', 'Acciones'],
  fr: ['Aperçu du catalogue de créateurs', 'Catalogue de créateurs', 'Créateur', 'Audience', 'Description', 'Thèmes et plateformes', 'Conditions', 'Tarif', 'Sources', 'Actions'],
  de: ['Vorschau des Creator-Katalogs', 'Creator-Katalog', 'Creator', 'Publikum', 'Beschreibung', 'Themen und Plattformen', 'Konditionen', 'Preis', 'Belege', 'Aktionen'],
  el: ['Προεπισκόπηση καταλόγου δημιουργών', 'Κατάλογος δημιουργών', 'Δημιουργός', 'Κοινό', 'Περιγραφή', 'Θέματα και πλατφόρμες', 'Όροι', 'Κόστος', 'Πηγές', 'Ενέργειες'],
  tr: ['İçerik üreticisi kataloğu önizlemesi', 'İçerik üreticisi kataloğu', 'İçerik üreticisi', 'Kitle', 'Açıklama', 'Konular ve platformlar', 'Koşullar', 'Ücret', 'Kaynaklar', 'İşlemler'],
  ar: ['معاينة دليل صنّاع المحتوى', 'دليل صنّاع المحتوى', 'صانع المحتوى', 'الجمهور', 'الوصف', 'المواضيع والمنصات', 'الشروط', 'السعر', 'المصادر', 'الإجراءات'],
  th: ['ตัวอย่างรายชื่อครีเอเตอร์', 'รายชื่อครีเอเตอร์', 'ครีเอเตอร์', 'กลุ่มผู้ติดตาม', 'รายละเอียด', 'หัวข้อและแพลตฟอร์ม', 'เงื่อนไข', 'ค่าบริการ', 'แหล่งอ้างอิง', 'การดำเนินการ'],
  hy: ['Բովանդակություն ստեղծողների կատալոգի նախադիտում', 'Բովանդակություն ստեղծողների կատալոգ', 'Հեղինակ', 'Լսարան', 'Նկարագրություն', 'Թեմաներ և հարթակներ', 'Պայմաններ', 'Արժեք', 'Աղբյուրներ', 'Գործողություններ'],
  ha: ['Samfurin kundin masu ƙirƙirar abun ciki', 'Kundin masu ƙirƙirar abun ciki', 'Mai ƙirƙirar abun ciki', 'Masu bibiyar sa', 'Bayani', 'Batutuwa da dandamali', 'Sharuɗɗa', 'Farashi', 'Madogara', 'Ayyuka'],
  kk: ['Авторлар каталогының алдын ала көрінісі', 'Авторлар каталогы', 'Автор', 'Аудитория', 'Сипаттама', 'Тақырыптар мен платформалар', 'Шарттар', 'Бағасы', 'Дереккөздер', 'Әрекеттер'],
};

export const creatorRowLabels: Record<Language, readonly [
  locationUnknown: string, noDescription: string, noTopics: string, barter: string,
  paidOnly: string, termsUnknown: string, platform: string, restore: string,
  shortlist: string, exclude: string, loadMore: string,
]> = {
  ru: ['География уточняется', 'Описание не добавлено', 'Не указаны', 'Готов к бартеру', 'Только оплата', 'Не уточнены', 'Площадка', 'Вернуть', 'Подходит', 'Не подходит', 'Показать ещё'],
  en: ['Location to be confirmed', 'No description yet', 'No topics listed', 'Open to barter', 'Paid collaborations only', 'Terms to be confirmed', 'View profile', 'Restore', 'Shortlist', 'Exclude', 'Show more'],
  es: ['Ubicación por confirmar', 'Sin descripción', 'Sin temas indicados', 'Acepta intercambios', 'Solo colaboraciones pagadas', 'Condiciones por confirmar', 'Ver perfil', 'Restaurar', 'Añadir a la selección', 'Excluir', 'Mostrar más'],
  fr: ['Lieu à confirmer', 'Aucune description', 'Aucun thème indiqué', 'Accepte les échanges', 'Collaborations rémunérées uniquement', 'Conditions à confirmer', 'Voir le profil', 'Rétablir', 'Présélectionner', 'Écarter', 'Afficher plus'],
  de: ['Ort noch offen', 'Keine Beschreibung', 'Keine Themen angegeben', 'Offen für Tauschgeschäfte', 'Nur bezahlte Kooperationen', 'Konditionen noch offen', 'Profil ansehen', 'Wieder aufnehmen', 'Vormerken', 'Ausschließen', 'Mehr anzeigen'],
  el: ['Η τοποθεσία εκκρεμεί', 'Δεν υπάρχει περιγραφή', 'Δεν έχουν δηλωθεί θέματα', 'Δέχεται ανταλλαγές', 'Μόνο συνεργασίες επί πληρωμή', 'Οι όροι εκκρεμούν', 'Προβολή προφίλ', 'Επαναφορά', 'Στη λίστα επιλογής', 'Αποκλεισμός', 'Εμφάνιση περισσότερων'],
  tr: ['Konum henüz belli değil', 'Açıklama eklenmemiş', 'Konu belirtilmemiş', 'Takasa açık', 'Yalnızca ücretli iş birliği', 'Koşullar henüz belli değil', 'Profili görüntüle', 'Geri al', 'Kısa listeye ekle', 'Hariç tut', 'Daha fazla göster'],
  ar: ['الموقع قيد التأكيد', 'لا يوجد وصف', 'لم تُذكر مواضيع', 'يقبل التعاون بالمقايضة', 'تعاون مدفوع فقط', 'الشروط قيد التأكيد', 'عرض الملف', 'استعادة', 'إضافة إلى القائمة المختصرة', 'استبعاد', 'عرض المزيد'],
  th: ['ยังไม่ยืนยันพื้นที่', 'ยังไม่มีรายละเอียด', 'ไม่ได้ระบุหัวข้อ', 'รับงานแลกสินค้า', 'รับเฉพาะงานที่มีค่าจ้าง', 'ยังไม่ยืนยันเงื่อนไข', 'ดูโปรไฟล์', 'นำกลับมา', 'เพิ่มในรายการคัดเลือก', 'ตัดออก', 'แสดงเพิ่มเติม'],
  hy: ['Տեղադրությունը դեռ ճշտվում է', 'Նկարագրություն չկա', 'Թեմաները նշված չեն', 'Համաձայն է փոխանակման', 'Միայն վճարովի համագործակցություն', 'Պայմանները դեռ ճշտվում են', 'Դիտել էջը', 'Վերականգնել', 'Ավելացնել ընտրյալների ցանկում', 'Բացառել', 'Ցույց տալ ավելին'],
  ha: ['Ana tantance wurin', 'Babu bayani tukuna', 'Ba a ambaci batutuwa ba', 'Yana karɓar musaya', 'Haɗin gwiwa na biya kawai', 'Ana tantance sharuɗɗa', 'Duba shafi', 'Mayar', 'Saka a jerin zaɓaɓɓu', 'Cire', 'Nuna ƙari'],
  kk: ['Орналасқан жері нақтылануда', 'Сипаттама қосылмаған', 'Тақырыптар көрсетілмеген', 'Бартерге келіседі', 'Тек ақылы серіктестік', 'Шарттары нақтылануда', 'Профильді көру', 'Қайтару', 'Іріктелгендерге қосу', 'Алып тастау', 'Тағы көрсету'],
};

export const creatorConfirmationLabels: Record<Language, readonly [
  creatorConfirmed: string, businessConfirmed: string, expired: string, unconfirmed: string,
]> = {
  ru: ['Автор подтвердил', 'Проверено LocalOS', 'Нужно обновить', 'Нужно уточнить'],
  en: ['Confirmed by the creator', 'Verified by LocalOS', 'Needs updating', 'Needs confirmation'],
  es: ['Confirmado por el creador', 'Verificado por LocalOS', 'Hay que actualizarlo', 'Pendiente de confirmación'],
  fr: ['Confirmé par le créateur', 'Vérifié par LocalOS', 'À mettre à jour', 'À confirmer'],
  de: ['Vom Creator bestätigt', 'Von LocalOS geprüft', 'Aktualisierung nötig', 'Bestätigung ausstehend'],
  el: ['Επιβεβαιώθηκε από τον δημιουργό', 'Ελέγχθηκε από το LocalOS', 'Χρειάζεται ενημέρωση', 'Εκκρεμεί επιβεβαίωση'],
  tr: ['İçerik üreticisi onayladı', 'LocalOS doğruladı', 'Güncellenmesi gerekiyor', 'Onay bekliyor'],
  ar: ['أكّد صانع المحتوى البيانات', 'تحقّق LocalOS من البيانات', 'تحتاج البيانات إلى تحديث', 'بانتظار التأكيد'],
  th: ['ครีเอเตอร์ยืนยันแล้ว', 'LocalOS ตรวจสอบแล้ว', 'ต้องอัปเดตข้อมูล', 'รอการยืนยัน'],
  hy: ['Հեղինակը հաստատել է', 'Ստուգվել է LocalOS-ի կողմից', 'Պետք է թարմացնել', 'Պետք է հաստատել'],
  ha: ['Mai ƙirƙirar abun ciki ya tabbatar', 'LocalOS ya tantance', 'Ana buƙatar sabuntawa', 'Ana jiran tabbatarwa'],
  kk: ['Автор растады', 'LocalOS тексерді', 'Жаңарту қажет', 'Растау қажет'],
};

export const creatorCatalogStates: Record<Language, readonly [
  empty: string, previewEmpty: string, catalogEmpty: string, previewTitle: string, previewDetail: string,
]> = {
  ru: ['Подходящих авторов пока нет', 'В пробной выборке нет совпадений. Измените или сбросьте фильтры.', 'Измените фильтры. Новые авторы появятся в этом же каталоге.', 'Пробный просмотр', 'Доступно до десяти публичных карточек. Фильтры работают внутри этой выборки.'],
  en: ['No matching creators yet', 'No matches in the preview. Change or clear your filters.', 'Try different filters. New creators will appear in this catalog.', 'Catalog preview', 'Browse up to ten public profiles. Filters apply to this selection.'],
  es: ['Aún no hay creadores que coincidan', 'No hay coincidencias en la vista previa. Cambia o borra los filtros.', 'Prueba con otros filtros. Los nuevos creadores aparecerán en este catálogo.', 'Vista previa del catálogo', 'Puedes consultar hasta diez perfiles públicos. Los filtros se aplican a esta selección.'],
  fr: ['Aucun créateur correspondant pour le moment', 'Aucun résultat dans l’aperçu. Modifiez ou réinitialisez les filtres.', 'Essayez d’autres filtres. Les nouveaux créateurs apparaîtront dans ce catalogue.', 'Aperçu du catalogue', 'Consultez jusqu’à dix profils publics. Les filtres s’appliquent à cette sélection.'],
  de: ['Noch keine passenden Creator', 'Keine Treffer in der Vorschau. Ändern Sie die Filter oder setzen Sie sie zurück.', 'Probieren Sie andere Filter aus. Neue Creator erscheinen in diesem Katalog.', 'Katalogvorschau', 'Sie können bis zu zehn öffentliche Profile ansehen. Die Filter gelten für diese Auswahl.'],
  el: ['Δεν βρέθηκαν ακόμη κατάλληλοι δημιουργοί', 'Δεν υπάρχουν αποτελέσματα στην προεπισκόπηση. Αλλάξτε ή καθαρίστε τα φίλτρα.', 'Δοκιμάστε άλλα φίλτρα. Οι νέοι δημιουργοί θα εμφανίζονται σε αυτόν τον κατάλογο.', 'Προεπισκόπηση καταλόγου', 'Μπορείτε να δείτε έως δέκα δημόσια προφίλ. Τα φίλτρα εφαρμόζονται σε αυτή την επιλογή.'],
  tr: ['Henüz uygun içerik üreticisi yok', 'Önizlemede eşleşme bulunamadı. Filtreleri değiştirin veya temizleyin.', 'Farklı filtreler deneyin. Yeni içerik üreticileri bu katalogda görünecek.', 'Katalog önizlemesi', 'Herkese açık en fazla on profili inceleyebilirsiniz. Filtreler bu profillere uygulanır.'],
  ar: ['لا يوجد صنّاع محتوى مطابقون بعد', 'لا توجد نتائج مطابقة في المعاينة. غيّر عوامل التصفية أو امسحها.', 'جرّب عوامل تصفية أخرى. سيظهر صنّاع المحتوى الجدد في هذا الدليل.', 'معاينة الدليل', 'يمكنك تصفّح ما يصل إلى عشرة ملفات عامة. تُطبّق عوامل التصفية على هذه المجموعة.'],
  th: ['ยังไม่พบครีเอเตอร์ที่ตรงเงื่อนไข', 'ไม่พบผลลัพธ์ในรายการตัวอย่าง ลองเปลี่ยนหรือล้างตัวกรอง', 'ลองใช้ตัวกรองอื่น ครีเอเตอร์รายใหม่จะแสดงในรายการนี้', 'ตัวอย่างรายชื่อครีเอเตอร์', 'ดูโปรไฟล์สาธารณะได้สูงสุดสิบรายการ ตัวกรองจะใช้กับรายการตัวอย่างนี้'],
  hy: ['Համապատասխան հեղինակներ դեռ չկան', 'Նախադիտման մեջ համընկնումներ չկան։ Փոխեք կամ մաքրեք զտիչները։', 'Փորձեք այլ զտիչներ։ Նոր հեղինակները կհայտնվեն այս կատալոգում։', 'Կատալոգի նախադիտում', 'Կարող եք դիտել մինչև տասը հանրային էջ։ Զտիչները կիրառվում են այս ընտրանու նկատմամբ։'],
  ha: ['Ba a sami masu ƙirƙirar abun ciki da suka dace ba tukuna', 'Babu sakamakon da ya dace a samfurin. Sauya ko cire matatun bincike.', 'Gwada wasu matatun bincike. Sabbin masu ƙirƙirar abun ciki za su bayyana a wannan kundi.', 'Samfurin kundi', 'Za ka iya duba bayanan martaba na jama’a har guda goma. Matatun bincike suna aiki a kan wannan zaɓin.'],
  kk: ['Әзірге сәйкес авторлар табылмады', 'Сынақ нұсқасында сәйкес авторлар жоқ. Сүзгілерді өзгертіңіз немесе тазалаңыз.', 'Басқа сүзгілерді қолданып көріңіз. Жаңа авторлар осы каталогта пайда болады.', 'Каталогты алдын ала көру', 'Онға дейін ашық профильді көре аласыз. Сүзгілер осы профильдерге қолданылады.'],
};

export const creatorFilterLabels: Record<Language, readonly [
  platform: string, area: string, topic: string, format: string, any: string,
  shortlisted: string, barter: string, refresh: string, filters: string,
]> = {
  ru: ['Площадка', 'Город и район', 'Тема', 'Формат', 'Все', 'Избранные', 'Бартер', 'Обновить', 'Фильтры'],
  en: ['Platform', 'City and district', 'Topic', 'Format', 'All', 'Shortlisted', 'Barter', 'Refresh', 'Filters'],
  es: ['Plataforma', 'Ciudad y barrio', 'Tema', 'Formato', 'Todos', 'Seleccionados', 'Intercambio', 'Actualizar', 'Filtros'],
  fr: ['Plateforme', 'Ville et quartier', 'Thème', 'Format', 'Tous', 'Présélectionnés', 'Échange', 'Actualiser', 'Filtres'],
  de: ['Plattform', 'Stadt und Stadtteil', 'Thema', 'Format', 'Alle', 'Vorgemerkt', 'Tauschgeschäft', 'Aktualisieren', 'Filter'],
  el: ['Πλατφόρμα', 'Πόλη και γειτονιά', 'Θέμα', 'Μορφή', 'Όλα', 'Στη λίστα επιλογής', 'Ανταλλαγή', 'Ανανέωση', 'Φίλτρα'],
  tr: ['Platform', 'Şehir ve semt', 'Konu', 'Biçim', 'Tümü', 'Kısa listedekiler', 'Takas', 'Yenile', 'Filtreler'],
  ar: ['المنصة', 'المدينة والحي', 'الموضوع', 'الصيغة', 'الكل', 'في القائمة المختصرة', 'المقايضة', 'تحديث', 'عوامل التصفية'],
  th: ['แพลตฟอร์ม', 'เมืองและย่าน', 'หัวข้อ', 'รูปแบบ', 'ทั้งหมด', 'อยู่ในรายการคัดเลือก', 'แลกสินค้า', 'รีเฟรช', 'ตัวกรอง'],
  hy: ['Հարթակ', 'Քաղաք և թաղամաս', 'Թեմա', 'Ձևաչափ', 'Բոլորը', 'Ընտրյալներ', 'Փոխանակում', 'Թարմացնել', 'Զտիչներ'],
  ha: ['Dandamali', 'Birni da unguwa', 'Maudu’i', 'Tsari', 'Duka', 'Waɗanda aka zaɓa', 'Musaya', 'Sabunta', 'Matatun bincike'],
  kk: ['Платформа', 'Қала мен аудан', 'Тақырып', 'Формат', 'Барлығы', 'Іріктелгендер', 'Бартер', 'Жаңарту', 'Сүзгілер'],
};

export const mobileCreatorEmpty: Record<Language, readonly [title: string, description: string]> = {
  ru: ['Авторы пока не подобраны', 'Откройте веб-версию, чтобы уточнить город и аудиторию и запустить поиск.'],
  en: ['No creators found yet', 'Open the web app to choose a city and audience and start a search.'],
  es: ['Aún no se han encontrado creadores', 'Abre la versión web para elegir una ciudad y un público e iniciar la búsqueda.'],
  fr: ['Aucun créateur trouvé pour le moment', 'Ouvrez la version web pour choisir une ville et un public, puis lancez la recherche.'],
  de: ['Noch keine Creator gefunden', 'Öffnen Sie die Webversion, wählen Sie Stadt und Zielgruppe und starten Sie die Suche.'],
  el: ['Δεν έχουν βρεθεί ακόμη δημιουργοί', 'Ανοίξτε την έκδοση ιστού, επιλέξτε πόλη και κοινό και ξεκινήστε την αναζήτηση.'],
  tr: ['Henüz içerik üreticisi bulunamadı', 'Şehri ve hedef kitleyi seçip arama başlatmak için web sürümünü açın.'],
  ar: ['لم يُعثر على صنّاع محتوى بعد', 'افتح نسخة الويب لاختيار المدينة والجمهور وبدء البحث.'],
  th: ['ยังไม่พบครีเอเตอร์', 'เปิดเวอร์ชันเว็บเพื่อเลือกเมืองและกลุ่มเป้าหมาย แล้วเริ่มค้นหา'],
  hy: ['Դեռ հեղինակներ չեն գտնվել', 'Բացեք վեբ տարբերակը, ընտրեք քաղաքն ու լսարանը և սկսեք որոնումը։'],
  ha: ['Ba a sami masu ƙirƙirar abun ciki ba tukuna', 'Buɗe manhajar yanar gizo, zaɓi birni da rukunin masu sauraro, sannan ka fara bincike.'],
  kk: ['Әзірге авторлар табылмады', 'Веб-нұсқаны ашып, қала мен аудиторияны таңдаңыз да, іздеуді бастаңыз.'],
};

export const mobileCreatorMessages: Record<Language, readonly [
  title: string, description: string, prepare: string, choosePlan: string,
]> = {
  ru: ['Персональные сообщения', 'Подбирать авторов можно бесплатно. Подготовка сообщений, подключение Telegram и почты и отправка доступны на платном тарифе.', 'Подготовить сообщения', 'Выбрать тариф'],
  en: ['Personalized messages', 'You can shortlist creators for free. A paid plan lets you draft individual messages, connect Telegram and email, and send messages.', 'Draft messages', 'Choose a plan'],
  es: ['Mensajes personalizados', 'Puedes seleccionar creadores gratis. Con un plan de pago puedes preparar mensajes individuales, conectar Telegram y el correo electrónico y enviarlos.', 'Preparar mensajes', 'Elegir un plan'],
  fr: ['Messages personnalisés', 'La sélection de créateurs est gratuite. Un abonnement payant permet de rédiger des messages personnalisés, de connecter Telegram et votre messagerie, puis de les envoyer.', 'Préparer les messages', 'Choisir une offre'],
  de: ['Persönliche Nachrichten', 'Die Auswahl von Creatorn ist kostenlos. Mit einem kostenpflichtigen Tarif können Sie individuelle Nachrichten entwerfen, Telegram und E-Mail verbinden und Nachrichten senden.', 'Nachrichten entwerfen', 'Tarif wählen'],
  el: ['Εξατομικευμένα μηνύματα', 'Μπορείτε να επιλέξετε δημιουργούς δωρεάν. Με συνδρομή μπορείτε να ετοιμάζετε μηνύματα για κάθε δημιουργό, να συνδέετε το Telegram και το email σας και να στέλνετε μηνύματα.', 'Ετοιμάστε μηνύματα', 'Επιλέξτε πρόγραμμα'],
  tr: ['Kişiye özel mesajlar', 'İçerik üreticilerini ücretsiz seçebilirsiniz. Ücretli planla kişiye özel mesaj hazırlayabilir, Telegram ve e-postanızı bağlayabilir ve mesaj gönderebilirsiniz.', 'Mesajları hazırla', 'Plan seç'],
  ar: ['رسائل مخصّصة', 'يمكنك اختيار صنّاع المحتوى مجانًا. تتيح الباقة المدفوعة إعداد رسائل مخصّصة وربط تيليغرام والبريد الإلكتروني وإرسال الرسائل.', 'إعداد الرسائل', 'اختيار باقة'],
  th: ['ข้อความเฉพาะบุคคล', 'เลือกครีเอเตอร์ได้ฟรี แพ็กเกจแบบชำระเงินให้คุณร่างข้อความสำหรับแต่ละคน เชื่อมต่อ Telegram และอีเมล แล้วส่งข้อความได้', 'ร่างข้อความ', 'เลือกแพ็กเกจ'],
  hy: ['Անհատականացված հաղորդագրություններ', 'Կարող եք անվճար ընտրել հեղինակների։ Վճարովի սակագնով կարող եք պատրաստել անհատական հաղորդագրություններ, միացնել Telegram-ն ու էլփոստը և ուղարկել հաղորդագրությունները։', 'Պատրաստել հաղորդագրությունները', 'Ընտրել սակագին'],
  ha: ['Saƙonni na musamman', 'Za ka iya zaɓar masu ƙirƙirar abun ciki kyauta. Tsarin biyan kuɗi yana ba ka damar shirya saƙo ga kowane mutum, haɗa Telegram da imel, sannan aika saƙonnin.', 'Shirya saƙonni', 'Zaɓi tsarin biyan kuɗi'],
  kk: ['Жекелендірілген хабарламалар', 'Авторларды тегін іріктей аласыз. Ақылы тариф әр авторға жеке хабарлама дайындауға, Telegram мен электрондық поштаны қосуға және хабарлама жіберуге мүмкіндік береді.', 'Хабарламаларды дайындау', 'Тарифті таңдау'],
};

export const mobileCreatorIntro: Record<Language, readonly [
  business: string, next: string, title: string, matches: string, selected: string, offerHint: string,
]> = {
  ru: ['Выберите бизнес, чтобы работать с местными авторами.', 'Следующий шаг', 'Выберите подходящих авторов', 'подходят', 'выбрано', 'Выберите услугу для бартера. LocalOS поможет уточнить условия до подготовки сообщений.'],
  en: ['Select a business to work with local creators.', 'Next step', 'Choose creators for your business', 'Matches', 'Selected', 'Choose a service to offer in exchange. LocalOS will help you define the terms before drafting messages.'],
  es: ['Selecciona un negocio para trabajar con creadores locales.', 'Siguiente paso', 'Elige creadores para tu negocio', 'Coincidencias', 'Seleccionados', 'Elige un servicio para ofrecer a cambio. LocalOS te ayudará a definir las condiciones antes de redactar mensajes.'],
  fr: ['Sélectionnez un établissement pour travailler avec des créateurs locaux.', 'Étape suivante', 'Choisissez des créateurs pour votre établissement', 'Résultats', 'Sélectionnés', 'Choisissez un service à proposer en échange. LocalOS vous aide à définir les conditions avant de rédiger les messages.'],
  de: ['Wählen Sie einen Betrieb aus, um mit lokalen Creatorn zu arbeiten.', 'Nächster Schritt', 'Wählen Sie passende Creator aus', 'Treffer', 'Ausgewählt', 'Wählen Sie eine Gegenleistung aus. LocalOS hilft Ihnen, die Bedingungen vor dem Verfassen der Nachrichten festzulegen.'],
  el: ['Επιλέξτε επιχείρηση για να συνεργαστείτε με τοπικούς δημιουργούς.', 'Επόμενο βήμα', 'Επιλέξτε κατάλληλους δημιουργούς', 'Αποτελέσματα', 'Επιλεγμένοι', 'Επιλέξτε μια υπηρεσία ως αντάλλαγμα. Το LocalOS σας βοηθά να ορίσετε τους όρους πριν συντάξετε μηνύματα.'],
  tr: ['Yerel içerik üreticileriyle çalışmak için bir işletme seçin.', 'Sonraki adım', 'Uygun içerik üreticilerini seçin', 'Eşleşen', 'Seçilen', 'Takas için sunabileceğiniz bir hizmet seçin. LocalOS, mesajları hazırlamadan önce koşulları belirlemenize yardımcı olur.'],
  ar: ['اختر نشاطًا تجاريًا للعمل مع صنّاع المحتوى المحليين.', 'الخطوة التالية', 'اختر صنّاع محتوى مناسبين لنشاطك', 'النتائج', 'المختارون', 'اختر خدمة لتقديمها مقابل التعاون. يساعدك LocalOS في تحديد الشروط قبل إعداد الرسائل.'],
  th: ['เลือกธุรกิจเพื่อร่วมงานกับครีเอเตอร์ในพื้นที่', 'ขั้นตอนถัดไป', 'เลือกครีเอเตอร์ที่เหมาะกับธุรกิจคุณ', 'ตรงเงื่อนไข', 'เลือกแล้ว', 'เลือกบริการที่เสนอแลกได้ LocalOS จะช่วยกำหนดเงื่อนไขก่อนร่างข้อความ'],
  hy: ['Ընտրեք բիզնեսը՝ տեղացի հեղինակների հետ աշխատելու համար։', 'Հաջորդ քայլը', 'Ընտրեք համապատասխան հեղինակների', 'Համապատասխան', 'Ընտրված', 'Ընտրեք ծառայություն, որը կարող եք առաջարկել փոխանակման դիմաց։ LocalOS-ը կօգնի հստակեցնել պայմանները մինչև հաղորդագրությունները կազմելը։'],
  ha: ['Zaɓi kasuwanci don yin aiki da masu ƙirƙirar abun ciki na yankinku.', 'Mataki na gaba', 'Zaɓi waɗanda suka dace da kasuwancinka', 'Masu dacewa', 'Zaɓaɓɓu', 'Zaɓi sabis da za ka bayar a musaya. LocalOS zai taimaka maka ka tsara sharuɗɗa kafin ka rubuta saƙonni.'],
  kk: ['Жергілікті авторлармен жұмыс істеу үшін компанияны таңдаңыз.', 'Келесі қадам', 'Лайықты авторларды таңдаңыз', 'Сәйкес келгені', 'Таңдалғаны', 'Бартерге ұсына алатын қызметті таңдаңыз. LocalOS хабарламаларды дайындамас бұрын шарттарды нақтылауға көмектеседі.'],
};

export const mobileCreatorOffer: Record<Language, readonly [defaultReward: string, terms: string]> = {
  ru: ['бесплатная услуга', 'За новых клиентов автор получает «{reward}». Нужно привести: {count}.'],
  en: ['a complimentary service', 'The creator receives “{reward}” for referring {count} new customers.'],
  es: ['un servicio gratuito', 'El creador recibe «{reward}» por recomendar el negocio a {count} clientes nuevos.'],
  fr: ['une prestation offerte', 'Le créateur reçoit « {reward} » s’il apporte {count} nouveaux clients.'],
  de: ['eine kostenlose Leistung', 'Der Creator erhält „{reward}“, wenn er {count} neue Kunden vermittelt.'],
  el: ['μια δωρεάν υπηρεσία', 'Ο δημιουργός λαμβάνει «{reward}» αν φέρει {count} νέους πελάτες.'],
  tr: ['ücretsiz bir hizmet', 'İçerik üreticisi {count} yeni müşteri getirirse “{reward}” kazanır.'],
  ar: ['خدمة مجانية', 'مكافأة صانع المحتوى: «{reward}». عدد العملاء الجدد المطلوب: {count}.'],
  th: ['บริการฟรี', 'ครีเอเตอร์จะได้รับ “{reward}” เมื่อแนะนำลูกค้าใหม่ครบ {count} คน'],
  hy: ['անվճար ծառայություն', 'Հեղինակը կստանա «{reward}», եթե բերի {count} նոր հաճախորդ։'],
  ha: ['sabis kyauta', 'Mai ƙirƙirar abun ciki zai samu “{reward}” idan ya kawo sababbin kwastomomi {count}.'],
  kk: ['тегін қызмет', 'Автор {count} жаңа клиент әкелсе, «{reward}» алады.'],
};

export const creatorNextAction = (language: Language, action?: string) => {
  const index = creatorActions.ru.findIndex((label) => label === action);
  return creatorActions[language][index] ?? mobileCreatorIntro[language][2];
};

const creatorActions: Record<Language, readonly [string, string, string, string]> = {
  ru: ['Выберите 2–5 подходящих авторов', 'Проверьте выбранных авторов', 'Запустите подбор локальных авторов', 'Отметьте приоритетных авторов или создайте предложение'],
  en: ['Choose 2–5 suitable creators', 'Review your selected creators', 'Start a search for local creators', 'Shortlist creators or create an offer'],
  es: ['Elige entre 2 y 5 creadores adecuados', 'Revisa los creadores seleccionados', 'Inicia una búsqueda de creadores locales', 'Selecciona creadores o crea una propuesta'],
  fr: ['Choisissez de 2 à 5 créateurs adaptés', 'Vérifiez les créateurs sélectionnés', 'Lancez une recherche de créateurs locaux', 'Présélectionnez des créateurs ou créez une offre'],
  de: ['Wählen Sie 2–5 passende Creator aus', 'Prüfen Sie die ausgewählten Creator', 'Starten Sie die Suche nach lokalen Creatorn', 'Merken Sie Creator vor oder erstellen Sie ein Angebot'],
  el: ['Επιλέξτε 2–5 κατάλληλους δημιουργούς', 'Ελέγξτε τους δημιουργούς που επιλέξατε', 'Ξεκινήστε αναζήτηση για τοπικούς δημιουργούς', 'Επιλέξτε δημιουργούς ή δημιουργήστε μια πρόταση'],
  tr: ['Uygun 2–5 içerik üreticisi seçin', 'Seçtiğiniz içerik üreticilerini gözden geçirin', 'Yerel içerik üreticileri için arama başlatın', 'İçerik üreticilerini kısa listeye ekleyin veya teklif oluşturun'],
  ar: ['اختر من ٢ إلى ٥ صنّاع محتوى مناسبين', 'راجع صنّاع المحتوى الذين اخترتهم', 'ابدأ البحث عن صنّاع محتوى محليين', 'أضف صنّاع المحتوى إلى القائمة المختصرة أو أنشئ عرضًا'],
  th: ['เลือกครีเอเตอร์ที่เหมาะสม 2–5 คน', 'ตรวจสอบครีเอเตอร์ที่เลือกไว้', 'เริ่มค้นหาครีเอเตอร์ในพื้นที่', 'คัดเลือกครีเอเตอร์หรือสร้างข้อเสนอ'],
  hy: ['Ընտրեք 2–5 համապատասխան հեղինակների', 'Ստուգեք ընտրված հեղինակներին', 'Սկսեք տեղացի հեղինակների որոնումը', 'Ընտրեք հեղինակների կամ ստեղծեք առաջարկ'],
  ha: ['Zaɓi masu ƙirƙirar abun ciki 2–5 da suka dace', 'Duba waɗanda ka zaɓa', 'Fara neman masu ƙirƙirar abun ciki a yankinka', 'Saka masu ƙirƙira a jerin zaɓaɓɓu ko ƙirƙiri tayin haɗin gwiwa'],
  kk: ['Сәйкес келетін 2–5 авторды таңдаңыз', 'Таңдалған авторларды қарап шығыңыз', 'Жергілікті авторларды іздеуді бастаңыз', 'Авторларды іріктеңіз немесе ұсыныс дайындаңыз'],
};

export const mobileCreatorPreview: Record<Language, readonly [
  hint: string, remaining: string, plan: string, open: string,
]> = {
  ru: ['В предпросмотре до десяти карточек. Фильтры доступны в полном каталоге.', 'Другие авторы в подборе: {count}', 'Полный каталог, подборка и персональные сообщения входят в тариф «{plan}».', 'Открыть полный каталог'],
  en: ['The preview shows up to ten profiles. Filters are available in the full catalog.', 'More creators in this selection: {count}', 'The {plan} plan includes the full catalog, shortlists and personalized messages.', 'Open the full catalog'],
  es: ['La vista previa muestra hasta diez perfiles. Los filtros están disponibles en el catálogo completo.', 'Más creadores en esta selección: {count}', 'El plan {plan} incluye el catálogo completo, las listas de selección y los mensajes personalizados.', 'Abrir el catálogo completo'],
  fr: ['L’aperçu affiche jusqu’à dix profils. Les filtres sont disponibles dans le catalogue complet.', 'Autres créateurs dans cette sélection : {count}', 'L’offre {plan} inclut le catalogue complet, les présélections et les messages personnalisés.', 'Ouvrir le catalogue complet'],
  de: ['Die Vorschau zeigt bis zu zehn Profile. Filter sind im vollständigen Katalog verfügbar.', 'Weitere Creator in dieser Auswahl: {count}', 'Der Tarif „{plan}“ umfasst den vollständigen Katalog, Merkliste und persönliche Nachrichten.', 'Vollständigen Katalog öffnen'],
  el: ['Η προεπισκόπηση δείχνει έως δέκα προφίλ. Τα φίλτρα είναι διαθέσιμα στον πλήρη κατάλογο.', 'Επιπλέον δημιουργοί σε αυτή την επιλογή: {count}', 'Το πρόγραμμα «{plan}» περιλαμβάνει τον πλήρη κατάλογο, τις λίστες επιλογής και τα εξατομικευμένα μηνύματα.', 'Άνοιγμα πλήρους καταλόγου'],
  tr: ['Önizlemede en fazla on profil gösterilir. Filtreler tam katalogda kullanılabilir.', 'Bu seçkideki diğer içerik üreticileri: {count}', 'Tam katalog, kısa listeler ve kişiye özel mesajlar {plan} paketine dahildir.', 'Tam kataloğu aç'],
  ar: ['تعرض المعاينة ما يصل إلى عشرة ملفات. تتوفر عوامل التصفية في الدليل الكامل.', 'عدد صنّاع المحتوى الآخرين في هذه المجموعة: {count}', 'تشمل باقة «{plan}» الدليل الكامل والقوائم المختصرة والرسائل المخصّصة.', 'فتح الدليل الكامل'],
  th: ['ดูตัวอย่างได้สูงสุดสิบโปรไฟล์ ใช้ตัวกรองได้ในรายชื่อฉบับเต็ม', 'ครีเอเตอร์เพิ่มเติมในรายการนี้: {count} คน', 'แพ็กเกจ “{plan}” รวมรายชื่อฉบับเต็ม รายการคัดเลือก และข้อความเฉพาะบุคคล', 'เปิดรายชื่อฉบับเต็ม'],
  hy: ['Նախադիտումը ցույց է տալիս մինչև տասը էջ։ Զտիչները հասանելի են ամբողջական կատալոգում։', 'Այս ընտրանու մյուս հեղինակների թիվը՝ {count}', '«{plan}» սակագնում ներառված են ամբողջական կատալոգը, ընտրյալների ցանկերն ու անհատական հաղորդագրությունները։', 'Բացել ամբողջական կատալոգը'],
  ha: ['Samfurin yana nuna bayanan martaba har guda goma. Ana samun matatun bincike a cikakken kundi.', 'Sauran masu ƙirƙirar abun ciki a wannan zaɓin: {count}', 'Tsarin {plan} ya haɗa da cikakken kundi, jerin zaɓaɓɓu da saƙonni na musamman.', 'Buɗe cikakken kundi'],
  kk: ['Алдын ала қарауда онға дейін профиль көрсетіледі. Сүзгілер толық каталогта қолжетімді.', 'Іріктеудегі басқа авторлар саны: {count}', 'Толық каталог, іріктелгендер тізімі және жеке хабарламалар «{plan}» тарифіне кіреді.', 'Толық каталогты ашу'],
};

export const mobileCreatorErrors: Record<Language, Record<'load' | 'update', string>> = {
  ru: { load: 'Не удалось загрузить авторов. Обновите список.', update: 'Не удалось изменить подборку. Попробуйте ещё раз.' },
  en: { load: 'Could not load creators. Refresh the list.', update: 'Could not update your shortlist. Try again.' },
  es: { load: 'No se pudieron cargar los creadores. Actualiza la lista.', update: 'No se pudo actualizar tu selección. Inténtalo de nuevo.' },
  fr: { load: 'Impossible de charger les créateurs. Actualisez la liste.', update: 'Impossible de modifier la présélection. Réessayez.' },
  de: { load: 'Die Creator konnten nicht geladen werden. Aktualisieren Sie die Liste.', update: 'Die Merkliste konnte nicht aktualisiert werden. Versuchen Sie es erneut.' },
  el: { load: 'Δεν ήταν δυνατή η φόρτωση των δημιουργών. Ανανεώστε τη λίστα.', update: 'Δεν ήταν δυνατή η αλλαγή της επιλογής σας. Δοκιμάστε ξανά.' },
  tr: { load: 'İçerik üreticileri yüklenemedi. Listeyi yenileyin.', update: 'Kısa liste güncellenemedi. Tekrar deneyin.' },
  ar: { load: 'تعذّر تحميل صنّاع المحتوى. حدّث القائمة.', update: 'تعذّر تحديث القائمة المختصرة. حاول مرة أخرى.' },
  th: { load: 'โหลดรายชื่อครีเอเตอร์ไม่สำเร็จ โปรดรีเฟรชรายการ', update: 'อัปเดตรายการคัดเลือกไม่สำเร็จ โปรดลองอีกครั้ง' },
  hy: { load: 'Չհաջողվեց բեռնել հեղինակների ցանկը։ Թարմացրեք ցանկը։', update: 'Չհաջողվեց փոխել ընտրյալների ցանկը։ Փորձեք կրկին։' },
  ha: { load: 'An kasa loda jerin masu ƙirƙirar abun ciki. Sabunta jerin.', update: 'An kasa sabunta jerin zaɓaɓɓu. Sake gwadawa.' },
  kk: { load: 'Авторлар тізімін жүктеу мүмкін болмады. Тізімді жаңартыңыз.', update: 'Іріктелгендер тізімін өзгерту мүмкін болмады. Қайталап көріңіз.' },
};

export const creatorCardDetails: Record<Language, readonly [fit: string, posts: string]> = {
  ru: ['Почему подходит', 'Что уже публиковал'],
  en: ['Why this creator matches', 'What they’ve posted'],
  es: ['Por qué encaja', 'Qué ha publicado'],
  fr: ['Pourquoi ce profil convient', 'Publications précédentes'],
  de: ['Warum dieses Profil passt', 'Bisherige Beiträge'],
  el: ['Γιατί ταιριάζει', 'Τι έχει δημοσιεύσει'],
  tr: ['Neden uygun?', 'Daha önce neler paylaştı?'],
  ar: ['لماذا يناسب نشاطك؟', 'ماذا نشر من قبل؟'],
  th: ['เหตุผลที่เหมาะกับธุรกิจคุณ', 'ผลงานที่เคยเผยแพร่'],
  hy: ['Ինչո՞ւ է համապատասխանում', 'Ի՞նչ է արդեն հրապարակել'],
  ha: ['Dalilin da ya sa ya dace', 'Abin da ya wallafa a baya'],
  kk: ['Неге сәйкес келеді?', 'Бұрын не жариялаған?'],
};

export const creatorAdvancedFilters: Record<Language, readonly [
  reset: string, name: string, query: string, district: string, metro: string,
  geography: string, audienceSize: string, barter: string, contactable: string,
]> = {
  ru: ['Сбросить', 'Имя автора', 'Имя или описание', 'Район', 'Метро', 'География аудитории', 'Размер аудитории', 'Подходит для бартера', 'Есть подтверждённый способ связи'],
  en: ['Clear filters', 'Creator name', 'Name or description', 'District', 'Metro station', 'Audience location', 'Audience size', 'Open to barter', 'Has a verified contact method'],
  es: ['Borrar filtros', 'Nombre del creador', 'Nombre o descripción', 'Barrio', 'Estación de metro', 'Ubicación de la audiencia', 'Tamaño de la audiencia', 'Acepta intercambios', 'Tiene un medio de contacto verificado'],
  fr: ['Réinitialiser les filtres', 'Nom du créateur', 'Nom ou description', 'Quartier', 'Station de métro', 'Localisation du public', 'Taille du public', 'Accepte les échanges', 'Dispose d’un contact vérifié'],
  de: ['Filter zurücksetzen', 'Name des Creators', 'Name oder Beschreibung', 'Stadtteil', 'U-Bahn-Station', 'Region der Zielgruppe', 'Größe der Zielgruppe', 'Offen für Tauschgeschäfte', 'Bestätigter Kontaktweg vorhanden'],
  el: ['Καθαρισμός φίλτρων', 'Όνομα δημιουργού', 'Όνομα ή περιγραφή', 'Γειτονιά', 'Σταθμός μετρό', 'Τοποθεσία κοινού', 'Μέγεθος κοινού', 'Δέχεται ανταλλαγές', 'Έχει επαληθευμένο τρόπο επικοινωνίας'],
  tr: ['Filtreleri temizle', 'İçerik üreticisinin adı', 'Ad veya açıklama', 'Semt', 'Metro istasyonu', 'Kitlenin konumu', 'Kitle büyüklüğü', 'Takasa açık', 'Doğrulanmış iletişim kanalı var'],
  ar: ['مسح عوامل التصفية', 'اسم صانع المحتوى', 'الاسم أو الوصف', 'الحي', 'محطة المترو', 'موقع الجمهور', 'حجم الجمهور', 'يقبل المقايضة', 'لديه وسيلة تواصل موثّقة'],
  th: ['ล้างตัวกรอง', 'ชื่อครีเอเตอร์', 'ชื่อหรือรายละเอียด', 'ย่าน', 'สถานีรถไฟฟ้า', 'พื้นที่ของกลุ่มผู้ติดตาม', 'จำนวนผู้ติดตาม', 'รับงานแลกสินค้า', 'มีช่องทางติดต่อที่ยืนยันแล้ว'],
  hy: ['Մաքրել զտիչները', 'Հեղինակի անունը', 'Անուն կամ նկարագրություն', 'Թաղամաս', 'Մետրոյի կայարան', 'Լսարանի աշխարհագրությունը', 'Լսարանի չափը', 'Համաձայն է փոխանակման', 'Կապի հաստատված միջոց ունի'],
  ha: ['Cire matatun bincike', 'Sunan mai ƙirƙira', 'Suna ko bayani', 'Unguwa', 'Tashar metro', 'Wurin masu bibiyar sa', 'Yawan masu bibiyar sa', 'Yana karɓar musaya', 'Yana da hanyar tuntuɓa da aka tabbatar'],
  kk: ['Сүзгілерді тазалау', 'Автордың аты', 'Аты немесе сипаттамасы', 'Аудан', 'Метро бекеті', 'Аудиторияның орналасуы', 'Аудитория саны', 'Бартерге келіседі', 'Расталған байланыс арнасы бар'],
};

export const creatorFilterNotes: Record<Language, readonly [preview: string, full: string, stale: string]> = {
  ru: ['В предпросмотре открытые данные. Проверьте, актуальны ли они и на каких условиях работает автор.', 'В каталоге открытые и подтверждённые данные.', 'Показан последний загруженный список. Новые фильтры могли не примениться.'],
  en: ['The preview uses public information. Check that the details and collaboration terms are current.', 'The catalog shows public, verified information.', 'You’re seeing the last list we loaded. Your new filters may not have been applied.'],
  es: ['La vista previa utiliza información pública. Comprueba que los datos y las condiciones estén al día.', 'El catálogo muestra información pública y verificada.', 'Ves la última lista cargada. Es posible que los filtros nuevos no se hayan aplicado.'],
  fr: ['L’aperçu utilise des informations publiques. Vérifiez que les données et les conditions sont à jour.', 'Le catalogue présente des informations publiques et vérifiées.', 'La dernière liste chargée est affichée. Les nouveaux filtres n’ont peut-être pas été appliqués.'],
  de: ['Die Vorschau nutzt öffentliche Angaben. Prüfen Sie, ob die Angaben und Konditionen noch aktuell sind.', 'Der Katalog zeigt öffentliche, überprüfte Angaben.', 'Sie sehen die zuletzt geladene Liste. Die neuen Filter wurden möglicherweise nicht angewendet.'],
  el: ['Η προεπισκόπηση χρησιμοποιεί δημόσια στοιχεία. Ελέγξτε αν τα στοιχεία και οι όροι ισχύουν ακόμη.', 'Ο κατάλογος εμφανίζει δημόσια, επαληθευμένα στοιχεία.', 'Βλέπετε την τελευταία λίστα που φορτώθηκε. Τα νέα φίλτρα ίσως δεν εφαρμόστηκαν.'],
  tr: ['Önizlemede herkese açık bilgiler kullanılır. Bilgilerin ve iş birliği koşullarının güncel olduğunu kontrol edin.', 'Katalogda herkese açık ve doğrulanmış bilgiler gösterilir.', 'Son yüklenen listeyi görüyorsunuz. Yeni filtreler uygulanmamış olabilir.'],
  ar: ['تعرض المعاينة معلومات عامة. تأكّد من أن البيانات وشروط التعاون ما زالت سارية.', 'يعرض الدليل معلومات عامة وموثّقة.', 'تظهر آخر قائمة تم تحميلها. ربما لم تُطبّق عوامل التصفية الجديدة.'],
  th: ['ตัวอย่างใช้ข้อมูลสาธารณะ โปรดตรวจสอบว่าข้อมูลและเงื่อนไขการร่วมงานยังเป็นปัจจุบัน', 'รายชื่อแสดงข้อมูลสาธารณะที่ผ่านการตรวจสอบแล้ว', 'กำลังแสดงรายการที่โหลดล่าสุด ตัวกรองใหม่อาจยังไม่ถูกนำมาใช้'],
  hy: ['Նախադիտման մեջ հանրային տվյալներ են։ Ստուգեք՝ արդյոք տվյալներն ու համագործակցության պայմանները դեռ արդիական են։', 'Կատալոգում ներկայացված են հանրային և ստուգված տվյալներ։', 'Ցուցադրվում է վերջին բեռնված ցանկը։ Հնարավոր է՝ նոր զտիչները չեն կիրառվել։'],
  ha: ['Samfurin yana amfani da bayanan jama’a. Duba ko bayanan da sharuɗɗan haɗin gwiwa suna nan yadda suke.', 'Kundin yana nuna bayanan jama’a da aka tabbatar.', 'Kana ganin jerin da aka loda na ƙarshe. Wataƙila sabbin matatun ba su yi aiki ba.'],
  kk: ['Алдын ала қарауда ашық деректер көрсетіледі. Ақпарат пен серіктестік шарттарының әлі де өзекті екенін тексеріңіз.', 'Каталогта ашық әрі расталған деректер көрсетіледі.', 'Соңғы жүктелген тізім көрсетіліп тұр. Жаңа сүзгілер қолданылмаған болуы мүмкін.'],
};

export const creatorWorkspaceHeader: Record<Language, readonly [
  eyebrow: string, title: string, preview: string, description: string, collaborations: string,
]> = {
  ru: ['Путь роста', 'Локальные авторы', 'Посмотрите примеры публичных профилей из общего каталога.', 'Изучите каталог, отметьте подходящих авторов и подготовьте предложение о сотрудничестве.', 'Отклики и сотрудничества'],
  en: ['Growth', 'Local creators', 'Browse a sample of public profiles from the catalog.', 'Browse the catalog, shortlist relevant creators and prepare a collaboration offer.', 'Replies and collaborations'],
  es: ['Crecimiento', 'Creadores locales', 'Consulta una muestra de perfiles públicos del catálogo.', 'Explora el catálogo, selecciona a los creadores adecuados y prepara una propuesta de colaboración.', 'Respuestas y colaboraciones'],
  fr: ['Développement', 'Créateurs locaux', 'Consultez un échantillon de profils publics du catalogue.', 'Parcourez le catalogue, présélectionnez les créateurs pertinents et préparez une offre de collaboration.', 'Réponses et collaborations'],
  de: ['Wachstum', 'Lokale Creator', 'Sehen Sie sich eine Auswahl öffentlicher Profile aus dem Katalog an.', 'Durchsuchen Sie den Katalog, merken Sie passende Creator vor und bereiten Sie ein Kooperationsangebot vor.', 'Antworten und Kooperationen'],
  el: ['Ανάπτυξη', 'Τοπικοί δημιουργοί', 'Δείτε ένα δείγμα δημόσιων προφίλ από τον κατάλογο.', 'Περιηγηθείτε στον κατάλογο, επιλέξτε κατάλληλους δημιουργούς και ετοιμάστε μια πρόταση συνεργασίας.', 'Απαντήσεις και συνεργασίες'],
  tr: ['Büyüme', 'Yerel içerik üreticileri', 'Katalogdaki herkese açık profil örneklerine göz atın.', 'Kataloğu inceleyin, uygun içerik üreticilerini seçin ve bir iş birliği teklifi hazırlayın.', 'Yanıtlar ve iş birlikleri'],
  ar: ['النمو', 'صنّاع المحتوى المحليون', 'تصفّح عيّنة من الملفات العامة في الدليل.', 'تصفّح الدليل واختر صنّاع المحتوى المناسبين وأعدّ عرضًا للتعاون.', 'الردود والتعاون'],
  th: ['การเติบโต', 'ครีเอเตอร์ในพื้นที่', 'ดูตัวอย่างโปรไฟล์สาธารณะจากรายชื่อครีเอเตอร์', 'ดูรายชื่อ เลือกครีเอเตอร์ที่เหมาะกับธุรกิจ แล้วเตรียมข้อเสนอร่วมงาน', 'การตอบกลับและการร่วมงาน'],
  hy: ['Աճ', 'Տեղացի հեղինակներ', 'Դիտեք կատալոգի հանրային էջերի օրինակները։', 'Դիտեք կատալոգը, ընտրեք համապատասխան հեղինակներին և պատրաստեք համագործակցության առաջարկ։', 'Արձագանքներ և համագործակցություն'],
  ha: ['Ci gaba', 'Masu ƙirƙirar abun ciki na gida', 'Duba wasu bayanan martaba na jama’a daga kundin.', 'Duba kundin, zaɓi waɗanda suka dace, sannan ka shirya tayin haɗin gwiwa.', 'Amsoshi da haɗin gwiwa'],
  kk: ['Өсу', 'Жергілікті авторлар', 'Жалпы каталогтағы ашық профильдердің үлгілерін қараңыз.', 'Каталогты қарап, лайықты авторларды іріктеңіз және серіктестік ұсынысын дайындаңыз.', 'Жауаптар мен серіктестік'],
};

type CreatorCatalogTab = 'all' | 'shortlisted' | 'excluded' | 'messages' | 'results';

export const creatorCatalogTabs: Record<Language, Record<CreatorCatalogTab, string>> = {
  ru: { all: 'База', shortlisted: 'Избранные', excluded: 'Не подходят', messages: 'Предложение', results: 'Результаты' },
  en: { all: 'Catalog', shortlisted: 'Shortlist', excluded: 'Excluded', messages: 'Offer', results: 'Results' },
  es: { all: 'Catálogo', shortlisted: 'Seleccionados', excluded: 'Excluidos', messages: 'Propuesta', results: 'Resultados' },
  fr: { all: 'Catalogue', shortlisted: 'Présélection', excluded: 'Écartés', messages: 'Offre', results: 'Résultats' },
  de: { all: 'Katalog', shortlisted: 'Merkliste', excluded: 'Ausgeschlossen', messages: 'Angebot', results: 'Ergebnisse' },
  el: { all: 'Κατάλογος', shortlisted: 'Λίστα επιλογής', excluded: 'Εξαιρέθηκαν', messages: 'Πρόταση', results: 'Αποτελέσματα' },
  tr: { all: 'Katalog', shortlisted: 'Kısa liste', excluded: 'Hariç tutulanlar', messages: 'Teklif', results: 'Sonuçlar' },
  ar: { all: 'الدليل', shortlisted: 'القائمة المختصرة', excluded: 'المستبعدون', messages: 'العرض', results: 'النتائج' },
  th: { all: 'รายชื่อครีเอเตอร์', shortlisted: 'รายการคัดเลือก', excluded: 'ตัดออกแล้ว', messages: 'ข้อเสนอ', results: 'ผลลัพธ์' },
  hy: { all: 'Կատալոգ', shortlisted: 'Ընտրյալներ', excluded: 'Բացառվածներ', messages: 'Առաջարկ', results: 'Արդյունքներ' },
  ha: { all: 'Kundi', shortlisted: 'Jerin zaɓaɓɓu', excluded: 'Waɗanda aka cire', messages: 'Tayin haɗin gwiwa', results: 'Sakamako' },
  kk: { all: 'Каталог', shortlisted: 'Іріктелгендер', excluded: 'Алып тасталғандар', messages: 'Ұсыныс', results: 'Нәтижелер' },
};

export const creatorWorkspacePreviewNote: Record<Language, readonly [access: string, businessCity: string, searchArea: string]> = {
  ru: ['В предпросмотре можно читать карточки и пользоваться фильтрами. Контакты и действия доступны в полном каталоге.', 'Город бизнеса', 'Текущий подбор'],
  en: ['Browse profiles and use filters in the preview. Contacts and creator actions are available in the full catalog.', 'Business city', 'Current search area'],
  es: ['Consulta perfiles y usa los filtros en la vista previa. Los contactos y las acciones están disponibles en el catálogo completo.', 'Ciudad del negocio', 'Zona de búsqueda actual'],
  fr: ['Consultez les profils et utilisez les filtres dans l’aperçu. Les contacts et les actions sont accessibles dans le catalogue complet.', 'Ville de l’établissement', 'Zone de recherche actuelle'],
  de: ['In der Vorschau können Sie Profile ansehen und filtern. Kontaktdaten und Aktionen gibt es im vollständigen Katalog.', 'Ort des Betriebs', 'Aktuelles Suchgebiet'],
  el: ['Στην προεπισκόπηση μπορείτε να δείτε προφίλ και να χρησιμοποιήσετε φίλτρα. Τα στοιχεία επικοινωνίας και οι ενέργειες είναι διαθέσιμα στον πλήρη κατάλογο.', 'Πόλη επιχείρησης', 'Τρέχουσα περιοχή αναζήτησης'],
  tr: ['Önizlemede profilleri inceleyebilir ve filtreleri kullanabilirsiniz. İletişim bilgileri ve işlemler tam katalogda yer alır.', 'İşletmenin şehri', 'Mevcut arama bölgesi'],
  ar: ['يمكنك تصفّح الملفات واستخدام عوامل التصفية في المعاينة. تتوفر بيانات التواصل والإجراءات في الدليل الكامل.', 'مدينة النشاط التجاري', 'منطقة البحث الحالية'],
  th: ['ดูโปรไฟล์และใช้ตัวกรองได้ในรายการตัวอย่าง ข้อมูลติดต่อและการดำเนินการอยู่ในรายชื่อฉบับเต็ม', 'เมืองของธุรกิจ', 'พื้นที่ค้นหาปัจจุบัน'],
  hy: ['Նախադիտման մեջ կարող եք դիտել էջերն ու օգտվել զտիչներից։ Կոնտակտներն ու գործողությունները հասանելի են ամբողջական կատալոգում։', 'Բիզնեսի քաղաքը', 'Որոնման ընթացիկ տարածքը'],
  ha: ['Za ka iya duba bayanan martaba da amfani da matatun bincike a samfurin. Bayanan tuntuɓa da sauran ayyuka suna cikin cikakken kundi.', 'Birnin kasuwanci', 'Yankin bincike na yanzu'],
  kk: ['Алдын ала қарауда профильдерді қарап, сүзгілерді қолдана аласыз. Байланыс деректері мен авторларға қатысты әрекеттер толық каталогта қолжетімді.', 'Компания орналасқан қала', 'Қазіргі іздеу аймағы'],
};

export const offerServiceSuggestion: Record<Language, string> = {
  ru: 'Предложите автору услугу «{service}» за подтверждённый результат. Условия можно уточнить до подготовки сообщений.',
  en: 'Offer “{service}” in exchange for a verified result. Set the terms before drafting messages.',
  es: 'Ofrece «{service}» a cambio de un resultado verificado. Define las condiciones antes de redactar mensajes.',
  fr: 'Proposez « {service} » en échange d’un résultat vérifié. Fixez les conditions avant de rédiger les messages.',
  de: 'Bieten Sie „{service}“ für ein nachgewiesenes Ergebnis an. Legen Sie die Bedingungen vor dem Verfassen der Nachrichten fest.',
  el: 'Προσφέρετε «{service}» με αντάλλαγμα ένα επαληθευμένο αποτέλεσμα. Ορίστε τους όρους πριν συντάξετε τα μηνύματα.',
  tr: 'Doğrulanmış bir sonuç karşılığında “{service}” hizmetini teklif edin. Mesajları yazmadan önce koşulları belirleyin.',
  ar: 'اعرض خدمة «{service}» مقابل نتيجة مؤكّدة. حدّد الشروط قبل إعداد الرسائل.',
  th: 'เสนอ “{service}” แลกกับผลลัพธ์ที่ตรวจสอบได้ กำหนดเงื่อนไขก่อนร่างข้อความ',
  hy: 'Հաստատված արդյունքի դիմաց առաջարկեք «{service}» ծառայությունը։ Պայմանները հստակեցրեք մինչև հաղորդագրությունները գրելը։',
  ha: 'Bayar da “{service}” a madadin sakamakon da aka tabbatar. Tsara sharuɗɗan kafin rubuta saƙonni.',
  kk: 'Расталған нәтиже үшін авторға «{service}» қызметін ұсыныңыз. Хабарлама дайындамас бұрын шарттарды нақтылаңыз.',
};

export const creatorResultsCopy: Record<Language, readonly [title: string, description: string, open: string]> = {
  ru: ['Результаты сотрудничества', 'Здесь собраны размещения, охват, обращения, записи, промокоды и подтверждённая выручка.', 'Открыть отчёты'],
  en: ['Collaboration results', 'Track placements, reach, inquiries, bookings, promo codes and confirmed revenue.', 'Open reports'],
  es: ['Resultados de las colaboraciones', 'Consulta las publicaciones, el alcance, las consultas, las reservas, los códigos promocionales y los ingresos confirmados.', 'Abrir informes'],
  fr: ['Résultats des collaborations', 'Suivez les publications, la portée, les demandes, les réservations, les codes promo et le chiffre d’affaires confirmé.', 'Ouvrir les rapports'],
  de: ['Ergebnisse der Kooperationen', 'Verfolgen Sie Veröffentlichungen, Reichweite, Anfragen, Buchungen, Aktionscodes und bestätigte Umsätze.', 'Berichte öffnen'],
  el: ['Αποτελέσματα συνεργασιών', 'Δείτε δημοσιεύσεις, απήχηση, αιτήματα, κρατήσεις, κωδικούς προσφοράς και επιβεβαιωμένα έσοδα.', 'Άνοιγμα αναφορών'],
  tr: ['İş birliği sonuçları', 'Yayınları, erişimi, talepleri, rezervasyonları, promosyon kodlarını ve doğrulanmış geliri takip edin.', 'Raporları aç'],
  ar: ['نتائج التعاون', 'تابع المنشورات والوصول والاستفسارات والحجوزات والرموز الترويجية والإيرادات المؤكدة.', 'فتح التقارير'],
  th: ['ผลการร่วมงาน', 'ติดตามโพสต์ การเข้าถึง ข้อสอบถาม การจอง โค้ดส่วนลด และรายได้ที่ยืนยันแล้ว', 'เปิดรายงาน'],
  hy: ['Համագործակցության արդյունքները', 'Հետևեք հրապարակումներին, հասանելիությանը, հարցումներին, ամրագրումներին, զեղչի կոդերին և հաստատված եկամտին։', 'Բացել հաշվետվությունները'],
  ha: ['Sakamakon haɗin gwiwa', 'Duba wallafe-wallafe, yawan waɗanda aka isa gare su, tambayoyi, ajiyar lokaci, lambobin talla da kudin shiga da aka tabbatar.', 'Buɗe rahotanni'],
  kk: ['Серіктестік нәтижелері', 'Жарияланымдарды, қамтуды, өтініштерді, жазылуларды, промокодтарды және расталған түсімді қадағалаңыз.', 'Есептерді ашу'],
};

export const creatorPriceUnknown: Record<Language, string> = {
  ru: 'Цена не указана', en: 'Price not listed', es: 'Precio sin indicar', fr: 'Tarif non indiqué',
  de: 'Kein Preis angegeben', el: 'Δεν αναφέρεται τιμή', tr: 'Ücret belirtilmemiş',
  ar: 'السعر غير مذكور', th: 'ไม่ได้ระบุค่าบริการ', hy: 'Գինը նշված չէ',
  ha: 'Ba a bayyana farashi ba', kk: 'Бағасы көрсетілмеген',
};

export const creatorExclusionReason: Record<Language, string> = {
  ru: 'Не подходит этому бизнесу',
  en: 'Not a good fit for this business',
  es: 'No encaja con este negocio',
  fr: 'Ce profil ne convient pas à cet établissement',
  de: 'Passt nicht zu diesem Betrieb',
  el: 'Δεν ταιριάζει σε αυτή την επιχείρηση',
  tr: 'Bu işletmeye uygun değil',
  ar: 'غير مناسب لهذا النشاط التجاري',
  th: 'ไม่เหมาะกับธุรกิจนี้',
  hy: 'Չի համապատասխանում այս բիզնեսին',
  ha: 'Bai dace da wannan kasuwancin ba',
  kk: 'Бұл компанияға сәйкес келмейді',
};

export const creatorRegistryHeader: Record<Language, readonly [description: string, stages: string]> = {
  ru: ['Следите за работой с авторами от подбора до согласованного размещения. Контакты и переписка собраны в LocalOS.', 'Этапы работы с авторами'],
  en: ['Track creator collaborations from discovery to an agreed placement. Contacts and conversations are organized in LocalOS.', 'Collaboration stages'],
  es: ['Sigue las colaboraciones desde la búsqueda hasta la publicación acordada. Los contactos y las conversaciones se guardan en LocalOS.', 'Etapas de colaboración'],
  fr: ['Suivez les collaborations, de la recherche d’un profil à la publication convenue. Retrouvez les contacts et les échanges dans LocalOS.', 'Étapes de collaboration'],
  de: ['Verfolgen Sie Kooperationen von der Suche bis zur vereinbarten Veröffentlichung. Kontakte und Unterhaltungen finden Sie in LocalOS.', 'Phasen der Zusammenarbeit'],
  el: ['Παρακολουθήστε τις συνεργασίες από την αναζήτηση έως τη συμφωνία για δημοσίευση. Οι επαφές και οι συνομιλίες βρίσκονται στο LocalOS.', 'Στάδια συνεργασίας'],
  tr: ['İş birliklerini profil aramasından paylaşım anlaşmasına kadar takip edin. İletişim bilgileri ve konuşmalar LocalOS’ta bir arada.', 'İş birliği aşamaları'],
  ar: ['تابع التعاون مع صنّاع المحتوى من البحث عنهم حتى الاتفاق على النشر. تجد بيانات التواصل والمحادثات في LocalOS.', 'مراحل التعاون'],
  th: ['ติดตามการร่วมงานตั้งแต่ค้นหาโปรไฟล์จนตกลงเผยแพร่โพสต์ ข้อมูลติดต่อและบทสนทนาอยู่ใน LocalOS', 'ขั้นตอนการร่วมงาน'],
  hy: ['Հետևեք համագործակցությանը՝ հեղինակի որոնումից մինչև հրապարակման համաձայնեցում։ Կոնտակտներն ու զրույցները հավաքված են LocalOS-ում։', 'Համագործակցության փուլերը'],
  ha: ['Bi diddigin haɗin gwiwa tun daga neman masu ƙirƙira har zuwa amincewa da wallafawa. Bayanan tuntuɓa da tattaunawa suna cikin LocalOS.', 'Matakan haɗin gwiwa'],
  kk: ['Авторларды іздеуден бастап жарияланымды келісуге дейінгі жұмысты қадағалаңыз. Байланыс деректері мен хат алмасу LocalOS жүйесінде сақталады.', 'Серіктестік кезеңдері'],
};

export const creatorRegistryPhases: Record<Language, readonly [
  base: string, baseHint: string, communication: string, communicationHint: string,
  collaboration: string, collaborationHint: string,
]> = {
  ru: ['База', 'Найти и проверить', 'Общение', 'Ответы и условия', 'Сотрудничество', 'Предложения и результаты'],
  en: ['Catalog', 'Find and verify creators', 'Conversations', 'Replies and terms', 'Collaborations', 'Offers and results'],
  es: ['Catálogo', 'Buscar y verificar creadores', 'Conversaciones', 'Respuestas y condiciones', 'Colaboraciones', 'Propuestas y resultados'],
  fr: ['Catalogue', 'Trouver et vérifier les profils', 'Échanges', 'Réponses et conditions', 'Collaborations', 'Offres et résultats'],
  de: ['Katalog', 'Creator finden und prüfen', 'Unterhaltungen', 'Antworten und Konditionen', 'Kooperationen', 'Angebote und Ergebnisse'],
  el: ['Κατάλογος', 'Εύρεση και έλεγχος δημιουργών', 'Συνομιλίες', 'Απαντήσεις και όροι', 'Συνεργασίες', 'Προτάσεις και αποτελέσματα'],
  tr: ['Katalog', 'İçerik üreticilerini bul ve doğrula', 'Görüşmeler', 'Yanıtlar ve koşullar', 'İş birlikleri', 'Teklifler ve sonuçlar'],
  ar: ['الدليل', 'البحث عن صنّاع المحتوى والتحقّق منهم', 'المحادثات', 'الردود والشروط', 'التعاون', 'العروض والنتائج'],
  th: ['รายชื่อครีเอเตอร์', 'ค้นหาและตรวจสอบครีเอเตอร์', 'บทสนทนา', 'การตอบกลับและเงื่อนไข', 'การร่วมงาน', 'ข้อเสนอและผลลัพธ์'],
  hy: ['Կատալոգ', 'Գտնել ու ստուգել հեղինակներին', 'Զրույցներ', 'Պատասխաններ և պայմաններ', 'Համագործակցություն', 'Առաջարկներ և արդյունքներ'],
  ha: ['Kundi', 'Nemo masu ƙirƙira ka tantance su', 'Tattaunawa', 'Amsoshi da sharuɗɗa', 'Haɗin gwiwa', 'Tayi da sakamako'],
  kk: ['Каталог', 'Авторларды табу және тексеру', 'Хат алмасу', 'Жауаптар мен шарттар', 'Серіктестік', 'Ұсыныстар мен нәтижелер'],
};

export const creatorRegistryStatuses: Record<Language, readonly [
  discovered: string, contactReady: string, contacted: string, replied: string, interested: string,
  needsDetails: string, declined: string, paidOnly: string, invalidContact: string, paused: string,
  filter: string, all: string,
]> = {
  ru: ['Найден', 'Можно связаться', 'Написали', 'Ответил', 'Заинтересован', 'Нужны подробности', 'Отказ', 'Только платно', 'Контакт недействителен', 'Пауза', 'Статус', 'Все на этом этапе'],
  en: ['Found', 'Ready to contact', 'Contacted', 'Replied', 'Interested', 'Needs details', 'Declined', 'Paid only', 'Invalid contact', 'Paused', 'Status', 'All in this stage'],
  es: ['Encontrado', 'Listo para contactar', 'Contactado', 'Respondió', 'Interesado', 'Necesita detalles', 'Rechazó', 'Solo colaboraciones pagadas', 'Contacto no válido', 'En pausa', 'Estado', 'Todos en esta etapa'],
  fr: ['Trouvé', 'Prêt à contacter', 'Contacté', 'A répondu', 'Intéressé', 'Souhaite des précisions', 'A décliné', 'Collaborations rémunérées uniquement', 'Contact non valide', 'En pause', 'Statut', 'Tous à cette étape'],
  de: ['Gefunden', 'Kontakt möglich', 'Kontaktiert', 'Hat geantwortet', 'Interessiert', 'Benötigt Details', 'Abgelehnt', 'Nur bezahlt', 'Kontakt ungültig', 'Pausiert', 'Status', 'Alle in dieser Phase'],
  el: ['Βρέθηκε', 'Έτοιμος για επικοινωνία', 'Έγινε επικοινωνία', 'Απάντησε', 'Ενδιαφέρεται', 'Χρειάζεται λεπτομέρειες', 'Αρνήθηκε', 'Μόνο επί πληρωμή', 'Μη έγκυρη επαφή', 'Σε παύση', 'Κατάσταση', 'Όλοι στο στάδιο'],
  tr: ['Bulundu', 'İletişime hazır', 'İletişime geçildi', 'Yanıtladı', 'İlgileniyor', 'Ayrıntı istiyor', 'Reddetti', 'Yalnızca ücretli', 'Geçersiz iletişim bilgisi', 'Duraklatıldı', 'Durum', 'Bu aşamadakilerin tümü'],
  ar: ['تم العثور عليه', 'جاهز للتواصل', 'تم التواصل معه', 'ردّ', 'مهتم', 'يحتاج إلى تفاصيل', 'رفض', 'تعاون مدفوع فقط', 'بيانات التواصل غير صالحة', 'متوقف مؤقتًا', 'الحالة', 'الكل في هذه المرحلة'],
  th: ['พบแล้ว', 'พร้อมติดต่อ', 'ติดต่อแล้ว', 'ตอบแล้ว', 'สนใจ', 'ต้องการรายละเอียด', 'ปฏิเสธ', 'รับเฉพาะงานที่มีค่าจ้าง', 'ข้อมูลติดต่อใช้ไม่ได้', 'พักไว้', 'สถานะ', 'ทั้งหมดในขั้นตอนนี้'],
  hy: ['Գտնվել է', 'Կարելի է կապվել', 'Կապ հաստատվել է', 'Պատասխանել է', 'Հետաքրքրված է', 'Մանրամասներ են պետք', 'Մերժել է', 'Միայն վճարովի', 'Կոնտակտը վավեր չէ', 'Դադարեցված է', 'Կարգավիճակ', 'Բոլորը այս փուլում'],
  ha: ['An samu', 'A shirye a tuntuɓe shi', 'An tuntuɓe shi', 'Ya amsa', 'Yana da sha’awa', 'Yana buƙatar ƙarin bayani', 'Ya ƙi', 'Na biya kawai', 'Bayanan tuntuɓa ba su aiki', 'An dakatar', 'Matsayi', 'Duka a wannan mataki'],
  kk: ['Табылды', 'Хабарласуға болады', 'Хабарлама жіберілді', 'Жауап берді', 'Қызығушылық танытты', 'Толығырақ ақпарат қажет', 'Бас тартты', 'Тек ақылы', 'Байланыс дерегі жарамсыз', 'Кідіртілді', 'Күйі', 'Осы кезеңдегілердің барлығы'],
};

export const creatorRegistryFilters: Record<Language, readonly [search: string, city: string, cities: string, representation: string, profileType: string]> = {
  ru: ['Поиск', 'Город', 'Все города', 'Представительство', 'Тип профиля'],
  en: ['Search', 'City', 'All cities', 'Representation', 'Profile type'],
  es: ['Buscar', 'Ciudad', 'Todas las ciudades', 'Representación', 'Tipo de perfil'],
  fr: ['Rechercher', 'Ville', 'Toutes les villes', 'Représentation', 'Type de profil'],
  de: ['Suche', 'Stadt', 'Alle Städte', 'Vertretung', 'Profiltyp'],
  el: ['Αναζήτηση', 'Πόλη', 'Όλες οι πόλεις', 'Εκπροσώπηση', 'Τύπος προφίλ'],
  tr: ['Ara', 'Şehir', 'Tüm şehirler', 'Temsil', 'Profil türü'],
  ar: ['البحث', 'المدينة', 'كل المدن', 'التمثيل', 'نوع الملف'],
  th: ['ค้นหา', 'เมือง', 'ทุกเมือง', 'ผู้ดูแลการติดต่อ', 'ประเภทโปรไฟล์'],
  hy: ['Որոնում', 'Քաղաք', 'Բոլոր քաղաքները', 'Ներկայացուցչություն', 'Էջի տեսակը'],
  ha: ['Bincike', 'Birni', 'Duk birane', 'Wakilci', 'Nau’in shafi'],
  kk: ['Іздеу', 'Қала', 'Барлық қалалар', 'Өкілдік', 'Профиль түрі'],
};

export const creatorRegistryOptionCopy: Record<Language, readonly [
  independent: string, agency: string, manager: string, unknown: string, atMost: string, atLeast: string,
]> = {
  ru: ['Самостоятельно', 'Через агентство', 'Через менеджера', 'Не указано', 'До {n}', 'От {n}'],
  en: ['Independent', 'Through an agency', 'Through a manager', 'Not specified', 'Up to {n}', '{n} or more'],
  es: ['Independiente', 'A través de una agencia', 'A través de un representante', 'Sin especificar', 'Hasta {n}', '{n} o más'],
  fr: ['Indépendant', 'Par une agence', 'Par un agent', 'Non renseigné', 'Jusqu’à {n}', '{n} ou plus'],
  de: ['Eigenständig', 'Über eine Agentur', 'Über ein Management', 'Nicht angegeben', 'Bis {n}', 'Ab {n}'],
  el: ['Ανεξάρτητος', 'Μέσω πρακτορείου', 'Μέσω εκπροσώπου', 'Δεν προσδιορίζεται', 'Έως {n}', '{n} και άνω'],
  tr: ['Bağımsız', 'Ajans aracılığıyla', 'Menajer aracılığıyla', 'Belirtilmemiş', '{n} ve altı', '{n} ve üzeri'],
  ar: ['مستقل', 'عبر وكالة', 'عبر مدير أعمال', 'غير محدّد', 'حتى {n}', '{n} فأكثر'],
  th: ['ติดต่อเอง', 'ผ่านเอเจนซี', 'ผ่านผู้จัดการ', 'ไม่ระบุ', 'ไม่เกิน {n}', 'ตั้งแต่ {n} ขึ้นไป'],
  hy: ['Անկախ', 'Գործակալության միջոցով', 'Մենեջերի միջոցով', 'Նշված չէ', 'Մինչև {n}', '{n} և ավելի'],
  ha: ['Mai zaman kansa', 'Ta hannun hukuma', 'Ta hannun manaja', 'Ba a bayyana ba', 'Har {n}', '{n} ko fiye'],
  kk: ['Өз бетінше', 'Агенттік арқылы', 'Менеджер арқылы', 'Көрсетілмеген', '{n} дейін', '{n} бастап'],
};

export const creatorRegistryCount: Record<Language, string> = {
  ru: 'Показано {shown} из {total}. Город можно искать и по сокращённому названию.',
  en: 'Showing {shown} of {total}. You can also search by a city’s short name.',
  es: 'Se muestran {shown} de {total}. También puedes buscar por un nombre abreviado de la ciudad.',
  fr: '{shown} sur {total}. Vous pouvez aussi rechercher une ville par son nom abrégé.',
  de: '{shown} von {total} angezeigt. Sie können auch nach einem abgekürzten Stadtnamen suchen.',
  el: 'Εμφανίζονται {shown} από {total}. Μπορείτε να αναζητήσετε μια πόλη και με τη σύντομη ονομασία της.',
  tr: '{total} kayıttan {shown} tanesi gösteriliyor. Şehri kısa adıyla da arayabilirsiniz.',
  ar: 'عرض {shown} من أصل {total}. يمكنك البحث عن المدينة باسمها المختصر أيضًا.',
  th: 'แสดง {shown} จาก {total} รายการ ค้นหาด้วยชื่อย่อของเมืองได้ด้วย',
  hy: 'Ցուցադրվում է {shown} գրառում՝ {total}-ից։ Քաղաքը կարող եք որոնել նաև կրճատ անվանումով։',
  ha: 'Ana nuna {shown} daga {total}. Za ka iya nemo birni da gajeren sunansa.',
  kk: '{total} жазбаның {shown}-і көрсетілді. Қаланы қысқартылған атауымен де іздеуге болады.',
};

export const creatorRegistryActivity: Record<Language, readonly [
  latest: string, reply: string, contact: string, noContact: string,
]> = {
  ru: ['Последняя активность', 'Ответ', 'Контакт', 'Ещё не связывались'],
  en: ['Latest activity', 'Reply', 'Contacted', 'No contact yet'],
  es: ['Última actividad', 'Respuesta', 'Contacto', 'Sin contacto todavía'],
  fr: ['Dernière activité', 'Réponse', 'Contact', 'Pas encore contacté'],
  de: ['Letzte Aktivität', 'Antwort', 'Kontaktiert', 'Noch kein Kontakt'],
  el: ['Τελευταία ενέργεια', 'Απάντηση', 'Επικοινωνία', 'Δεν έχει γίνει επικοινωνία'],
  tr: ['Son etkinlik', 'Yanıt', 'İletişim', 'Henüz iletişime geçilmedi'],
  ar: ['آخر نشاط', 'رد', 'تواصل', 'لم يتم التواصل بعد'],
  th: ['กิจกรรมล่าสุด', 'ตอบกลับ', 'ติดต่อแล้ว', 'ยังไม่ได้ติดต่อ'],
  hy: ['Վերջին ակտիվությունը', 'Պատասխան', 'Կապ', 'Դեռ կապ չեն հաստատել'],
  ha: ['Aiki na ƙarshe', 'Amsa', 'An tuntuɓa', 'Ba a tuntuɓa ba tukuna'],
  kk: ['Соңғы әрекет', 'Жауап', 'Байланыс', 'Әлі хабарласпаған'],
};

export const creatorRegistryTable: Record<Language, readonly [
  channel: string, community: string, media: string, aggregator: string,
  activeAccount: string, inviting: string, invite: string, noOffer: string,
  page: string, empty: string, emptyHint: string,
]> = {
  ru: ['Канал', 'Сообщество', 'Медиа', 'Агрегатор', 'Кабинет активен', 'Создаём…', 'Пригласить', 'Нет предложения', 'Страница', 'По этим условиям авторов нет', 'Измените фильтры или выберите другой этап.'],
  en: ['Channel', 'Community', 'Media outlet', 'Aggregator', 'Account active', 'Creating invite…', 'Invite', 'No offer', 'Page', 'No creators match these filters', 'Change the filters or choose a different stage.'],
  es: ['Canal', 'Comunidad', 'Medio', 'Agregador', 'Cuenta activa', 'Creando invitación…', 'Invitar', 'Sin propuesta', 'Página', 'Ningún creador coincide con estos filtros', 'Cambia los filtros o elige otra etapa.'],
  fr: ['Chaîne', 'Communauté', 'Média', 'Agrégateur', 'Compte actif', 'Création de l’invitation…', 'Inviter', 'Aucune proposition', 'Page', 'Aucun créateur ne correspond à ces filtres', 'Modifiez les filtres ou choisissez une autre étape.'],
  de: ['Kanal', 'Community', 'Medium', 'Aggregator', 'Konto aktiv', 'Einladung wird erstellt…', 'Einladen', 'Kein Angebot', 'Seite', 'Keine Creator entsprechen diesen Filtern', 'Ändern Sie die Filter oder wählen Sie eine andere Phase.'],
  el: ['Κανάλι', 'Κοινότητα', 'Μέσο ενημέρωσης', 'Συγκεντρωτής', 'Ενεργός λογαριασμός', 'Δημιουργία πρόσκλησης…', 'Πρόσκληση', 'Χωρίς πρόταση', 'Σελίδα', 'Κανένας δημιουργός δεν ταιριάζει στα φίλτρα', 'Αλλάξτε τα φίλτρα ή επιλέξτε άλλο στάδιο.'],
  tr: ['Kanal', 'Topluluk', 'Medya kuruluşu', 'İçerik derleyici', 'Hesap etkin', 'Davet oluşturuluyor…', 'Davet et', 'Teklif yok', 'Sayfa', 'Bu filtrelere uyan içerik üreticisi yok', 'Filtreleri değiştirin veya başka bir aşama seçin.'],
  ar: ['قناة', 'مجتمع', 'وسيلة إعلامية', 'مجمّع محتوى', 'الحساب نشط', 'جارٍ إنشاء الدعوة…', 'دعوة', 'لا يوجد عرض', 'الصفحة', 'لا يوجد صنّاع محتوى يطابقون هذه الفلاتر', 'غيّر الفلاتر أو اختر مرحلة أخرى.'],
  th: ['ช่อง', 'ชุมชน', 'สื่อ', 'ผู้รวบรวมเนื้อหา', 'บัญชีเปิดใช้งานแล้ว', 'กำลังสร้างคำเชิญ…', 'เชิญ', 'ไม่มีข้อเสนอ', 'หน้า', 'ไม่พบครีเอเตอร์ที่ตรงกับตัวกรอง', 'เปลี่ยนตัวกรองหรือเลือกขั้นตอนอื่น'],
  hy: ['Ալիք', 'Համայնք', 'Լրատվամիջոց', 'Բովանդակության ագրեգատոր', 'Հաշիվն ակտիվ է', 'Հրավերը ստեղծվում է…', 'Հրավիրել', 'Առաջարկ չկա', 'Էջ', 'Այս զտիչներին համապատասխանող հեղինակներ չկան', 'Փոխեք զտիչները կամ ընտրեք այլ փուլ։'],
  ha: ['Tasha', 'Al’umma', 'Kafar watsa labarai', 'Mai tattara abun ciki', 'Asusu yana aiki', 'Ana ƙirƙirar gayyata…', 'Gayyata', 'Babu tayin aiki', 'Shafi', 'Babu masu ƙirƙirar abun ciki da suka dace da waɗannan matatun', 'Canja matatun ko zaɓi wani mataki.'],
  kk: ['Арна', 'Қауымдастық', 'Медиа', 'Агрегатор', 'Аккаунт белсенді', 'Шақыру жасалып жатыр…', 'Шақыру', 'Ұсыныс жоқ', 'Бет', 'Бұл сүзгілерге сай авторлар жоқ', 'Сүзгілерді өзгертіңіз немесе басқа кезеңді таңдаңыз.'],
};

export const creatorRegistryRequests: Record<Language, readonly [
  inviteFor: string, copy: string, shareInvite: string, loadError: string,
  inviteError: string, previewError: string, approveError: string,
  recipientsError: string, selectError: string, replyError: string,
]> = {
  ru: ['Приглашение для {name}', 'Скопировать ссылку', 'Передайте ссылку автору вручную.', 'Не удалось загрузить реестр.', 'Не удалось создать приглашение.', 'Не удалось проверить получателей.', 'Не удалось распределить предложение.', 'Не удалось загрузить отклики.', 'Не удалось выбрать автора.', 'Не удалось отправить ответ.'],
  en: ['Invitation for {name}', 'Copy link', 'Share this link with the creator directly.', 'Could not load the registry.', 'Could not create the invitation.', 'Could not check the recipients.', 'Could not distribute the offer.', 'Could not load the responses.', 'Could not select the creator.', 'Could not send the reply.'],
  es: ['Invitación para {name}', 'Copiar enlace', 'Comparte el enlace directamente con el creador.', 'No se pudo cargar el registro.', 'No se pudo crear la invitación.', 'No se pudieron comprobar los destinatarios.', 'No se pudo distribuir la propuesta.', 'No se pudieron cargar las respuestas.', 'No se pudo seleccionar al creador.', 'No se pudo enviar la respuesta.'],
  fr: ['Invitation pour {name}', 'Copier le lien', 'Envoyez directement le lien au créateur.', 'Impossible de charger le registre.', 'Impossible de créer l’invitation.', 'Impossible de vérifier les destinataires.', 'Impossible de diffuser la proposition.', 'Impossible de charger les réponses.', 'Impossible de sélectionner le créateur.', 'Impossible d’envoyer la réponse.'],
  de: ['Einladung für {name}', 'Link kopieren', 'Teilen Sie den Link direkt mit dem Creator.', 'Das Verzeichnis konnte nicht geladen werden.', 'Die Einladung konnte nicht erstellt werden.', 'Die Empfänger konnten nicht geprüft werden.', 'Das Angebot konnte nicht verteilt werden.', 'Die Antworten konnten nicht geladen werden.', 'Der Creator konnte nicht ausgewählt werden.', 'Die Antwort konnte nicht gesendet werden.'],
  el: ['Πρόσκληση για {name}', 'Αντιγραφή συνδέσμου', 'Στείλτε τον σύνδεσμο απευθείας στον δημιουργό.', 'Δεν ήταν δυνατή η φόρτωση του μητρώου.', 'Δεν δημιουργήθηκε η πρόσκληση.', 'Δεν ήταν δυνατός ο έλεγχος των παραληπτών.', 'Δεν ήταν δυνατή η διανομή της πρότασης.', 'Δεν φορτώθηκαν οι απαντήσεις.', 'Δεν ήταν δυνατή η επιλογή του δημιουργού.', 'Δεν στάλθηκε η απάντηση.'],
  tr: ['{name} için davet', 'Bağlantıyı kopyala', 'Bağlantıyı içerik üreticisiyle doğrudan paylaşın.', 'Kayıt listesi yüklenemedi.', 'Davet oluşturulamadı.', 'Alıcılar kontrol edilemedi.', 'Teklif dağıtılamadı.', 'Yanıtlar yüklenemedi.', 'İçerik üreticisi seçilemedi.', 'Yanıt gönderilemedi.'],
  ar: ['دعوة إلى {name}', 'نسخ الرابط', 'شارك الرابط مباشرة مع صانع المحتوى.', 'تعذّر تحميل السجل.', 'تعذّر إنشاء الدعوة.', 'تعذّر التحقق من المستلمين.', 'تعذّر توزيع العرض.', 'تعذّر تحميل الردود.', 'تعذّر اختيار صانع المحتوى.', 'تعذّر إرسال الرد.'],
  th: ['คำเชิญสำหรับ {name}', 'คัดลอกลิงก์', 'ส่งลิงก์นี้ให้ครีเอเตอร์โดยตรง', 'โหลดรายชื่อไม่สำเร็จ', 'สร้างคำเชิญไม่สำเร็จ', 'ตรวจสอบผู้รับไม่สำเร็จ', 'กระจายข้อเสนอไม่สำเร็จ', 'โหลดคำตอบไม่สำเร็จ', 'เลือกครีเอเตอร์ไม่สำเร็จ', 'ส่งคำตอบไม่สำเร็จ'],
  hy: ['Հրավեր՝ {name}', 'Պատճենել հղումը', 'Հղումն անմիջապես ուղարկեք հեղինակին։', 'Չհաջողվեց բեռնել գրանցամատյանը։', 'Չհաջողվեց ստեղծել հրավերը։', 'Չհաջողվեց ստուգել ստացողներին։', 'Չհաջողվեց տարածել առաջարկը։', 'Չհաջողվեց բեռնել արձագանքները։', 'Չհաջողվեց ընտրել հեղինակին։', 'Չհաջողվեց ուղարկել պատասխանը։'],
  ha: ['Gayyata ga {name}', 'Kwafi mahaɗin', 'Aika wa mai ƙirƙirar abun ciki mahaɗin kai tsaye.', 'An kasa loda rajistar.', 'An kasa ƙirƙirar gayyatar.', 'An kasa duba masu karɓa.', 'An kasa rarraba tayin.', 'An kasa loda amsoshin.', 'An kasa zaɓar mai ƙirƙirar abun ciki.', 'An kasa aika amsar.'],
  kk: ['{name} үшін шақыру', 'Сілтемені көшіру', 'Сілтемені авторға тікелей жіберіңіз.', 'Тізілімді жүктеу мүмкін болмады.', 'Шақыру жасау мүмкін болмады.', 'Алушыларды тексеру мүмкін болмады.', 'Ұсынысты тарату мүмкін болмады.', 'Жауаптарды жүктеу мүмкін болмады.', 'Авторды таңдау мүмкін болмады.', 'Жауапты жіберу мүмкін болмады.'],
};

export const creatorRegistryOffers: Record<Language, readonly [
  section: string, title: string, intro: string, review: string, distributing: string,
  active: string, completed: string, preview: string, responses: string, empty: string,
]> = {
  ru: ['Предложения и отклики', 'Предложения клиента', 'Бизнес задаёт условия, а команда LocalOS проверяет получателей и выбирает авторов из тех, кто откликнулся.', 'На проверке у LocalOS', 'Распределяется', 'Доступно авторам', 'Завершено', 'Проверить получателей', 'Показать отклики', 'Предложений пока нет.'],
  en: ['Offers and responses', 'Client offers', 'The business sets the terms. LocalOS reviews the recipients and selects creators from those who respond.', 'Awaiting LocalOS review', 'Being distributed', 'Available to creators', 'Completed', 'Review recipients', 'View responses', 'No offers yet.'],
  es: ['Propuestas y respuestas', 'Propuestas del cliente', 'El negocio fija las condiciones. LocalOS revisa los destinatarios y elige entre los creadores que responden.', 'Pendiente de revisión por LocalOS', 'En distribución', 'Disponible para creadores', 'Completada', 'Revisar destinatarios', 'Ver respuestas', 'Todavía no hay propuestas.'],
  fr: ['Propositions et réponses', 'Propositions du client', 'L’entreprise fixe les conditions. LocalOS vérifie les destinataires et choisit parmi les créateurs qui répondent.', 'En attente de validation par LocalOS', 'Diffusion en cours', 'Accessible aux créateurs', 'Terminée', 'Vérifier les destinataires', 'Voir les réponses', 'Aucune proposition pour le moment.'],
  de: ['Angebote und Antworten', 'Angebote des Kunden', 'Das Unternehmen legt die Konditionen fest. LocalOS prüft die Empfänger und wählt unter den Creatorn aus, die antworten.', 'Wartet auf Prüfung durch LocalOS', 'Wird verteilt', 'Für Creator verfügbar', 'Abgeschlossen', 'Empfänger prüfen', 'Antworten ansehen', 'Noch keine Angebote.'],
  el: ['Προτάσεις και απαντήσεις', 'Προτάσεις του πελάτη', 'Η επιχείρηση ορίζει τους όρους. Το LocalOS ελέγχει τους παραλήπτες και επιλέγει από τους δημιουργούς που απαντούν.', 'Αναμονή ελέγχου από το LocalOS', 'Σε διανομή', 'Διαθέσιμη στους δημιουργούς', 'Ολοκληρώθηκε', 'Έλεγχος παραληπτών', 'Προβολή απαντήσεων', 'Δεν υπάρχουν ακόμη προτάσεις.'],
  tr: ['Teklifler ve yanıtlar', 'Müşterinin teklifleri', 'Koşulları işletme belirler. LocalOS alıcıları kontrol eder ve yanıt veren içerik üreticileri arasından seçim yapar.', 'LocalOS incelemesi bekleniyor', 'Dağıtılıyor', 'İçerik üreticilerine açık', 'Tamamlandı', 'Alıcıları kontrol et', 'Yanıtları göster', 'Henüz teklif yok.'],
  ar: ['العروض والردود', 'عروض العميل', 'يحدد النشاط التجاري الشروط. يراجع LocalOS المستلمين ويختار من بين صنّاع المحتوى الذين ردّوا.', 'بانتظار مراجعة LocalOS', 'جارٍ التوزيع', 'متاح لصنّاع المحتوى', 'مكتمل', 'مراجعة المستلمين', 'عرض الردود', 'لا توجد عروض بعد.'],
  th: ['ข้อเสนอและการตอบกลับ', 'ข้อเสนอของลูกค้า', 'ธุรกิจกำหนดเงื่อนไข ส่วน LocalOS ตรวจสอบรายชื่อผู้รับและเลือกจากครีเอเตอร์ที่ตอบกลับ', 'รอ LocalOS ตรวจสอบ', 'กำลังส่งข้อเสนอ', 'ครีเอเตอร์ดูข้อเสนอได้แล้ว', 'เสร็จแล้ว', 'ตรวจสอบรายชื่อผู้รับ', 'ดูการตอบกลับ', 'ยังไม่มีข้อเสนอ'],
  hy: ['Առաջարկներ և արձագանքներ', 'Հաճախորդի առաջարկները', 'Բիզնեսը սահմանում է պայմանները։ LocalOS-ը ստուգում է ստացողներին և ընտրում արձագանքած հեղինակներից։', 'Սպասում է LocalOS-ի ստուգմանը', 'Տարածվում է', 'Հասանելի է հեղինակներին', 'Ավարտված է', 'Ստուգել ստացողներին', 'Դիտել արձագանքները', 'Դեռ առաջարկներ չկան։'],
  ha: ['Tayin haɗin gwiwa da amsoshi', 'Tayin abokin ciniki', 'Kasuwancin ne ke saita sharuɗɗa. LocalOS na duba masu karɓa kuma ya zaɓi daga masu ƙirƙirar abun ciki da suka amsa.', 'Ana jiran LocalOS ya duba', 'Ana rarrabawa', 'Masu ƙirƙirar abun ciki na iya gani', 'An kammala', 'Duba masu karɓa', 'Duba amsoshin', 'Babu tayi tukuna.'],
  kk: ['Ұсыныстар мен жауаптар', 'Клиенттің ұсыныстары', 'Бизнес шарттарды белгілейді. LocalOS алушыларды тексеріп, жауап берген авторлардың арасынан таңдайды.', 'LocalOS тексеруін күтуде', 'Таратылып жатыр', 'Авторларға қолжетімді', 'Аяқталды', 'Алушыларды тексеру', 'Жауаптарды көру', 'Әзірге ұсыныстар жоқ.'],
};

export const creatorRegistryResponses: Record<Language, readonly [
  eligible: string, activeAccounts: string, pendingAccounts: string, excluded: string,
  approve: string, reviewedByLocalOS: string, collaboration: string, negotiating: string,
  deliverables: string, submitted: string, verified: string, select: string, reply: string, send: string,
]> = {
  ru: ['Подходят', 'С активным кабинетом', 'Ждут активации', 'Исключены', 'Одобрить и выдать всем подходящим', 'Команда LocalOS одобряет и распределяет предложения.', 'Сотрудничество', 'Согласование', 'Материалы', 'На проверке', 'Проверено', 'Выбрать для сотрудничества', 'Ответить от LocalOS', 'Отправить'],
  en: ['Eligible', 'Active accounts', 'Awaiting activation', 'Excluded', 'Approve and share with all eligible creators', 'LocalOS approves and distributes offers.', 'Collaboration', 'Agreeing on terms', 'Deliverables', 'Under review', 'Verified', 'Select for collaboration', 'Reply as LocalOS', 'Send'],
  es: ['Cumplen los criterios', 'Cuentas activas', 'Pendientes de activación', 'Excluidos', 'Aprobar y compartir con todos los que cumplen los criterios', 'LocalOS aprueba y distribuye las propuestas.', 'Colaboración', 'Negociando las condiciones', 'Entregables', 'En revisión', 'Verificados', 'Elegir para colaborar', 'Responder como LocalOS', 'Enviar'],
  fr: ['Éligibles', 'Comptes actifs', 'En attente d’activation', 'Exclus', 'Approuver et partager avec tous les créateurs éligibles', 'LocalOS valide et diffuse les propositions.', 'Collaboration', 'Conditions en discussion', 'Livrables', 'En cours de vérification', 'Vérifiés', 'Choisir pour la collaboration', 'Répondre au nom de LocalOS', 'Envoyer'],
  de: ['Geeignet', 'Aktive Konten', 'Aktivierung ausstehend', 'Ausgeschlossen', 'Freigeben und mit allen geeigneten Creatorn teilen', 'LocalOS gibt Angebote frei und verteilt sie.', 'Zusammenarbeit', 'Konditionen in Abstimmung', 'Beiträge', 'In Prüfung', 'Geprüft', 'Für die Zusammenarbeit auswählen', 'Als LocalOS antworten', 'Senden'],
  el: ['Κατάλληλοι', 'Ενεργοί λογαριασμοί', 'Σε αναμονή ενεργοποίησης', 'Εξαιρέθηκαν', 'Έγκριση και κοινοποίηση σε όλους τους κατάλληλους δημιουργούς', 'Το LocalOS εγκρίνει και διανέμει τις προτάσεις.', 'Συνεργασία', 'Συμφωνία όρων', 'Παραδοτέα', 'Υπό έλεγχο', 'Ελεγμένα', 'Επιλογή για συνεργασία', 'Απάντηση εκ μέρους του LocalOS', 'Αποστολή'],
  tr: ['Uygun olanlar', 'Etkin hesaplar', 'Etkinleştirme bekleyenler', 'Hariç tutulanlar', 'Onayla ve uygun tüm içerik üreticileriyle paylaş', 'Teklifleri LocalOS onaylar ve dağıtır.', 'İş birliği', 'Koşullar görüşülüyor', 'Teslim edilecek içerikler', 'İnceleniyor', 'Doğrulandı', 'İş birliği için seç', 'LocalOS adına yanıtla', 'Gönder'],
  ar: ['المؤهلون', 'حسابات نشطة', 'بانتظار التفعيل', 'المستبعدون', 'اعتماد العرض ومشاركته مع جميع صنّاع المحتوى المؤهلين', 'يعتمد LocalOS العروض ويوزّعها.', 'التعاون', 'الاتفاق على الشروط', 'المواد المطلوبة', 'قيد المراجعة', 'تم التحقق منها', 'اختيار للتعاون', 'الرد باسم LocalOS', 'إرسال'],
  th: ['ตรงตามเกณฑ์', 'บัญชีที่ใช้งานอยู่', 'รอเปิดใช้งาน', 'ไม่รวมในรายชื่อ', 'อนุมัติและแชร์กับครีเอเตอร์ทุกคนที่ตรงตามเกณฑ์', 'LocalOS อนุมัติและส่งข้อเสนอ', 'การร่วมงาน', 'กำลังตกลงเงื่อนไข', 'ผลงานที่ต้องส่ง', 'กำลังตรวจสอบ', 'ตรวจสอบแล้ว', 'เลือกให้ร่วมงาน', 'ตอบในนาม LocalOS', 'ส่ง'],
  hy: ['Համապատասխանողներ', 'Ակտիվ հաշիվներ', 'Սպասում են ակտիվացման', 'Բացառվածներ', 'Հաստատել և կիսվել բոլոր համապատասխան հեղինակների հետ', 'LocalOS-ը հաստատում և տարածում է առաջարկները։', 'Համագործակցություն', 'Պայմանների համաձայնեցում', 'Նյութեր', 'Ստուգման փուլում', 'Ստուգված', 'Ընտրել համագործակցության համար', 'Պատասխանել LocalOS-ի անունից', 'Ուղարկել'],
  ha: ['Waɗanda suka dace', 'Asusu masu aiki', 'Ana jiran kunna asusu', 'Waɗanda aka cire', 'Amince kuma raba wa duk masu ƙirƙirar abun ciki da suka dace', 'LocalOS na amincewa da tayin kuma ya rarraba shi.', 'Haɗin gwiwa', 'Ana tattauna sharuɗɗa', 'Abubuwan da za a miƙa', 'Ana dubawa', 'An tabbatar', 'Zaɓa don haɗin gwiwa', 'Amsa a madadin LocalOS', 'Aika'],
  kk: ['Сәйкес келеді', 'Аккаунты белсенді', 'Белсендіруді күтуде', 'Алып тасталды', 'Мақұлдап, сәйкес келетін барлық авторға жіберу', 'LocalOS ұсыныстарды мақұлдап, таратады.', 'Серіктестік', 'Шарттар келісіліп жатыр', 'Материалдар', 'Тексеріліп жатыр', 'Тексерілді', 'Серіктестікке таңдау', 'LocalOS атынан жауап беру', 'Жіберу'],
};

export const creatorRegistryWorkflowStatuses: Record<Language, readonly [
  available: string, selected: string, notSelected: string, expired: string,
  draft: string, invited: string, agreed: string, visitScheduled: string,
  awaitingContent: string, published: string, measuring: string, noReply: string,
  rescheduled: string, overdue: string, disputed: string, stopped: string, cancelled: string,
]> = {
  ru: ["Доступно", "Выбран", "Не выбран", "Срок истёк", "Черновик", "Приглашён", "Условия согласованы", "Визит запланирован", "Ждём публикацию", "Опубликовано", "Оцениваем результаты", "Нет ответа", "Визит перенесён", "Срок просрочен", "Есть спор", "Остановлено", "Отменено"],
  en: ["Available", "Selected", "Not selected", "Expired", "Draft", "Invited", "Terms agreed", "Visit scheduled", "Awaiting content", "Published", "Measuring results", "No response", "Rescheduled", "Overdue", "Disputed", "Stopped", "Cancelled"],
  es: ["Disponible", "Seleccionado", "No seleccionado", "Caducado", "Borrador", "Invitado", "Condiciones acordadas", "Visita programada", "Contenido pendiente", "Publicado", "Midiendo resultados", "Sin respuesta", "Reprogramado", "Fuera de plazo", "En disputa", "Detenido", "Cancelada"],
  fr: ["Disponible", "Sélectionné", "Non retenu", "Expiré", "Brouillon", "Invité", "Conditions convenues", "Visite planifiée", "En attente de contenu", "Publié", "Mesure des résultats", "Sans réponse", "Reporté", "En retard", "En litige", "Arrêté", "Annulée"],
  de: ["Verfügbar", "Ausgewählt", "Nicht ausgewählt", "Abgelaufen", "Entwurf", "Eingeladen", "Konditionen vereinbart", "Besuch geplant", "Inhalte stehen aus", "Veröffentlicht", "Ergebnisse werden gemessen", "Keine Antwort", "Termin verschoben", "Überfällig", "Strittig", "Gestoppt", "Abgebrochen"],
  el: ["Διαθέσιμο", "Επιλέχθηκε", "Δεν επιλέχθηκε", "Έληξε", "Πρόχειρο", "Προσκλήθηκε", "Οι όροι συμφωνήθηκαν", "Προγραμματισμένη επίσκεψη", "Αναμονή περιεχομένου", "Δημοσιεύτηκε", "Μέτρηση αποτελεσμάτων", "Χωρίς απάντηση", "Άλλαξε η ημερομηνία", "Εκπρόθεσμο", "Σε διαφωνία", "Διακόπηκε", "Ακυρώθηκε"],
  tr: ["Açık", "Seçildi", "Seçilmedi", "Süresi doldu", "Taslak", "Davet edildi", "Koşullarda anlaşıldı", "Ziyaret planlandı", "İçerik bekleniyor", "Yayımlandı", "Sonuçlar ölçülüyor", "Yanıt yok", "Yeniden planlandı", "Gecikti", "Anlaşmazlık var", "Durduruldu", "İptal edildi"],
  ar: ["متاح", "تم الاختيار", "لم يُختر", "انتهت الصلاحية", "مسودة", "تمت الدعوة", "تم الاتفاق على الشروط", "تم تحديد موعد الزيارة", "بانتظار المحتوى", "تم النشر", "جارٍ قياس النتائج", "لا يوجد رد", "أُعيدت الجدولة", "متأخر", "محل خلاف", "متوقف", "ملغى"],
  th: ["เปิดรับ", "ได้รับเลือก", "ไม่ได้รับเลือก", "หมดอายุ", "ฉบับร่าง", "ส่งคำเชิญแล้ว", "ตกลงเงื่อนไขแล้ว", "นัดหมายแล้ว", "รอคอนเทนต์", "เผยแพร่แล้ว", "กำลังวัดผล", "ยังไม่มีคำตอบ", "เลื่อนนัดแล้ว", "เลยกำหนด", "มีข้อโต้แย้ง", "หยุดแล้ว", "ยกเลิกแล้ว"],
  hy: ["Հասանելի է", "Ընտրվել է", "Չի ընտրվել", "Ժամկետը լրացել է", "Սևագիր", "Հրավիրվել է", "Պայմանները համաձայնեցված են", "Այցը պլանավորված է", "Սպասում է բովանդակությանը", "Հրապարակված է", "Չափվում են արդյունքները", "Պատասխան չկա", "Ժամկետը փոխվել է", "Ժամկետանց է", "Վիճարկվում է", "Դադարեցված է", "Չեղարկված է"],
  ha: ["Akwai", "An zaɓa", "Ba a zaɓa ba", "Wa’adi ya cika", "Daftari", "An gayyata", "An amince da sharuɗɗa", "An tsara ziyarar", "Ana jiran abun ciki", "An wallafa", "Ana auna sakamako", "Babu amsa", "An canja ranar ziyara", "An wuce wa’adi", "Akwai saɓani", "An dakatar", "An soke"],
  kk: ["Қолжетімді", "Таңдалды", "Таңдалмады", "Мерзімі аяқталды", "Нобай", "Шақырылды", "Шарттар келісілді", "Баруы жоспарланды", "Контент күтілуде", "Жарияланды", "Нәтижелер бағаланып жатыр", "Жауап жоқ", "Кездесу кейінге ауыстырылды", "Мерзімі өтіп кетті", "Дау туындады", "Тоқтатылды", "Күші жойылды"],
};
