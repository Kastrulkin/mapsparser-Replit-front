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
