import type { Language } from './LanguageContext.logic';

export const partnershipCatalogCopy: Record<Language, readonly [
  network: string, title: string, intro: string, adminLeads: string, searchLabel: string,
  searchButton: string, emptyTitle: string, emptyFiltered: string, emptyCatalog: string, reset: string,
]> = {
  ru: ["Партнёрства сети", "Партнёрства", "Каталог и список кандидатов доступны бесплатно. Для подготовки сообщений нужен тариф «Привлечение».", "Лиды и рассылки LocalOS", "Название, категория или город", "Найти партнёров", "Партнёры пока не найдены", "Измените или сбросьте запрос, чтобы посмотреть доступные компании.", "В каталоге пока нет карточек. Попробуйте поиск по названию, категории или городу.", "Сбросить поиск"],
  en: ["Partnerships across locations", "Partnerships", "Browse the catalog and build a shortlist for free. The Acquisition plan includes message drafting.", "LocalOS leads and outreach", "Name, category or city", "Find partners", "No partners found", "Change or clear your search to see available businesses.", "The catalog is empty so far. Try searching by name, category or city.", "Clear search"],
  de: ["Partnerschaften aller Standorte", "Partnerschaften", "Der Katalog und die Auswahlliste sind kostenlos. Nachrichtenentwürfe sind im Kundengewinnung-Tarif enthalten.", "LocalOS-Kontakte und Anfragen", "Name, Kategorie oder Stadt", "Partner finden", "Keine Partner gefunden", "Ändern oder löschen Sie die Suchanfrage, um verfügbare Unternehmen zu sehen.", "Der Katalog ist noch leer. Suchen Sie nach Name, Kategorie oder Stadt.", "Suche zurücksetzen"],
  fr: ["Partenariats de tous les établissements", "Partenariats", "Le catalogue et la présélection sont gratuits. La préparation des messages est incluse dans l’offre Acquisition.", "Prospects et prises de contact LocalOS", "Nom, catégorie ou ville", "Trouver des partenaires", "Aucun partenaire trouvé", "Modifiez ou effacez la recherche pour voir les entreprises disponibles.", "Le catalogue est encore vide. Essayez un nom, une catégorie ou une ville.", "Effacer la recherche"],
  es: ["Colaboraciones de todos los centros", "Colaboraciones", "Consulta el catálogo y crea una lista de candidatos gratis. El plan Captación incluye la preparación de mensajes.", "Contactos y envíos de LocalOS", "Nombre, categoría o ciudad", "Buscar socios", "No se encontraron socios", "Cambia o borra la búsqueda para ver las empresas disponibles.", "El catálogo aún está vacío. Prueba con un nombre, una categoría o una ciudad.", "Borrar búsqueda"],
  el: ["Συνεργασίες όλων των καταστημάτων", "Συνεργασίες", "Ο κατάλογος και η λίστα επιλογής είναι δωρεάν. Η προετοιμασία μηνυμάτων περιλαμβάνεται στο πρόγραμμα Προσέλκυση πελατών.", "Επαφές και μηνύματα LocalOS", "Όνομα, κατηγορία ή πόλη", "Βρείτε συνεργάτες", "Δεν βρέθηκαν συνεργάτες", "Αλλάξτε ή διαγράψτε την αναζήτηση για να δείτε τις διαθέσιμες επιχειρήσεις.", "Ο κατάλογος είναι ακόμη άδειος. Αναζητήστε με βάση το όνομα, την κατηγορία ή την πόλη.", "Εκκαθάριση αναζήτησης"],
  tr: ["Tüm şubelerin iş ortaklıkları", "İş ortaklıkları", "Kataloğu incelemek ve aday listesi oluşturmak ücretsizdir. Mesaj taslağı hazırlama Müşteri Kazanımı planına dahildir.", "LocalOS adayları ve iletişim çalışmaları", "Ad, kategori veya şehir", "İş ortakları bul", "İş ortağı bulunamadı", "Mevcut işletmeleri görmek için aramayı değiştirin veya temizleyin.", "Katalog henüz boş. Ad, kategori veya şehirle aramayı deneyin.", "Aramayı temizle"],
  ar: ["شراكات جميع الفروع", "الشراكات", "تصفّح الدليل وأعدّ قائمة مختصرة مجانًا. تشمل باقة استقطاب العملاء إعداد مسودات الرسائل.", "جهات الاتصال والمراسلات في LocalOS", "الاسم أو الفئة أو المدينة", "ابحث عن شركاء", "لم يُعثر على شركاء", "عدّل البحث أو امسحه لعرض الشركات المتاحة.", "الدليل فارغ حتى الآن. جرّب البحث بالاسم أو الفئة أو المدينة.", "مسح البحث"],
  th: ["พาร์ตเนอร์ของทุกสาขา", "พาร์ตเนอร์", "ดูไดเรกทอรีและคัดรายชื่อได้ฟรี แพ็กเกจ หาลูกค้า รวมการร่างข้อความ", "รายชื่อผู้ติดต่อและงานติดต่อของ LocalOS", "ชื่อ หมวดหมู่ หรือเมือง", "ค้นหาพาร์ตเนอร์", "ไม่พบพาร์ตเนอร์", "แก้ไขหรือล้างการค้นหาเพื่อดูธุรกิจที่มีอยู่", "ไดเรกทอรียังไม่มีรายการ ลองค้นหาด้วยชื่อ หมวดหมู่ หรือเมือง", "ล้างการค้นหา"],
  hy: ["Բոլոր մասնաճյուղերի գործընկերությունները", "Գործընկերություններ", "Կատալոգը դիտելն ու թեկնածուների ցանկ կազմելն անվճար է։ Հաղորդագրությունների սևագրերը ներառված են Հաճախորդների ներգրավում փաթեթում։", "LocalOS-ի կոնտակտներն ու հաղորդագրությունները", "Անուն, կատեգորիա կամ քաղաք", "Գտնել գործընկերներ", "Գործընկերներ չեն գտնվել", "Փոխեք կամ մաքրեք որոնումը՝ հասանելի ընկերությունները տեսնելու համար։", "Կատալոգը դեռ դատարկ է։ Փորձեք որոնել անունով, կատեգորիայով կամ քաղաքով։", "Մաքրել որոնումը"],
  ha: ["Kawancen dukkan rassa", "Kawance", "Duba kundin kamfanoni kuma ka zaɓi waɗanda suka dace kyauta. Tsarin Jawo kwastomomi ya haɗa da shirya daftarin saƙonni.", "Bayanan hulɗa da saƙonnin LocalOS", "Suna, rukuni ko birni", "Nemo abokan hulɗa", "Ba a sami abokan hulɗa ba", "Canza ko share binciken don ganin kamfanonin da ake da su.", "Kundin babu komai tukuna. Gwada bincike da suna, rukuni ko birni.", "Share binciken"],
  kk: ["Барлық филиалдың серіктестіктері", "Серіктестік", "Каталогты қарап, үміткерлер тізімін тегін жинай аласыз. Хабарлама нобайын дайындау Клиент тарту тарифіне кіреді.", "LocalOS байланыстары мен хабарламалары", "Атауы, санаты немесе қаласы", "Серіктестерді табу", "Серіктестер табылмады", "Қолжетімді компанияларды көру үшін сұрауды өзгертіңіз немесе тазалаңыз.", "Каталог әзірге бос. Атауы, санаты немесе қаласы бойынша іздеп көріңіз.", "Іздеуді тазалау"],
};

export const partnershipCatalogCardCopy: Record<Language, readonly [
  catalog: string, unnamedPartner: string, missingCategory: string, rating: string, reviewCount: string,
  shortlisted: string, addToShortlist: string, upgradeTitle: string, upgradeHint: string, upgradeAction: string,
]> = {
  ru: ["Каталог партнёров", "Местный партнёр", "Категория не указана", "Рейтинг", "Отзывы", "В списке кандидатов", "Добавить в список кандидатов", "Готовы написать выбранным партнёрам?", "LocalOS подготовит персональные сообщения. Перед отправкой вы сможете их проверить и подтвердить.", "Открыть тариф «Привлечение»"],
  en: ["Partner catalog", "Local partner", "Category unavailable", "Rating", "Reviews", "Shortlisted", "Add to shortlist", "Ready to contact your shortlisted partners?", "LocalOS drafts personalised messages for you to review and approve before sending.", "View the Acquisition plan"],
  de: ["Partnerkatalog", "Lokaler Partner", "Keine Kategorie angegeben", "Bewertung", "Rezensionen", "In der Auswahlliste", "Zur Auswahlliste hinzufügen", "Möchten Sie die ausgewählten Partner kontaktieren?", "LocalOS erstellt persönliche Nachrichten, die Sie vor dem Versand prüfen und freigeben können.", "Tarif Kundengewinnung ansehen"],
  fr: ["Catalogue des partenaires", "Partenaire local", "Catégorie non renseignée", "Note", "Avis", "Dans la présélection", "Ajouter à la présélection", "Vous souhaitez écrire aux partenaires sélectionnés ?", "LocalOS prépare des messages personnalisés que vous pouvez vérifier et approuver avant l’envoi.", "Voir l’offre Acquisition"],
  es: ["Catálogo de socios", "Socio local", "Categoría sin indicar", "Valoración", "Reseñas", "En la lista de candidatos", "Añadir a la lista de candidatos", "¿Quieres contactar con los socios seleccionados?", "LocalOS prepara mensajes personalizados para que los revises y apruebes antes de enviarlos.", "Ver el plan Captación"],
  el: ["Κατάλογος συνεργατών", "Τοπικός συνεργάτης", "Δεν έχει οριστεί κατηγορία", "Βαθμολογία", "Κριτικές", "Στη λίστα επιλογής", "Προσθήκη στη λίστα επιλογής", "Θέλετε να επικοινωνήσετε με τους συνεργάτες που επιλέξατε;", "Το LocalOS ετοιμάζει εξατομικευμένα μηνύματα που μπορείτε να ελέγξετε και να εγκρίνετε πριν από την αποστολή.", "Δείτε το πρόγραμμα «Προσέλκυση πελατών»"],
  tr: ["İş ortağı kataloğu", "Yerel iş ortağı", "Kategori belirtilmemiş", "Puan", "Yorumlar", "Aday listesinde", "Aday listesine ekle", "Seçtiğiniz iş ortaklarına yazmaya hazır mısınız?", "LocalOS kişiye özel mesaj taslakları hazırlar. Göndermeden önce inceleyip onaylayabilirsiniz.", "Müşteri Kazanımı planını incele"],
  ar: ["دليل الشركاء", "شريك محلي", "الفئة غير محددة", "التقييم", "المراجعات", "في القائمة المختصرة", "أضف إلى القائمة المختصرة", "هل تريد التواصل مع الشركاء الذين اخترتهم؟", "يعدّ LocalOS مسودات رسائل مخصّصة لتراجعها وتوافق عليها قبل إرسالها.", "اطّلع على باقة «استقطاب العملاء»"],
  th: ["ไดเรกทอรีพาร์ตเนอร์", "พาร์ตเนอร์ในพื้นที่", "ไม่ได้ระบุหมวดหมู่", "คะแนน", "รีวิว", "อยู่ในรายชื่อที่คัดไว้", "เพิ่มในรายชื่อที่คัดไว้", "พร้อมติดต่อพาร์ตเนอร์ที่คัดไว้หรือยัง", "LocalOS ร่างข้อความให้แต่ละราย คุณตรวจและอนุมัติได้ก่อนส่ง", "ดูแพ็กเกจหาลูกค้า"],
  hy: ["Գործընկերների կատալոգ", "Տեղական գործընկեր", "Կատեգորիան նշված չէ", "Գնահատական", "Կարծիքներ", "Ընտրվածների ցանկում", "Ավելացնել ընտրվածների ցանկին", "Պատրա՞ստ եք գրել ընտրված գործընկերներին", "LocalOS-ը կպատրաստի անհատական հաղորդագրություններ, որոնք կարող եք ստուգել և հաստատել ուղարկելուց առաջ։", "Դիտել «Հաճախորդների ներգրավում» փաթեթը"],
  ha: ["Kundin abokan hulɗa", "Abokin hulɗa na kusa", "Ba a bayyana rukuni ba", "Ƙimar taurari", "Ra’ayoyi", "Yana cikin jerin zaɓaɓɓu", "Ƙara a jerin zaɓaɓɓu", "Kana son tuntuɓar abokan hulɗar da ka zaɓa?", "LocalOS zai shirya saƙo na musamman ga kowane abokin hulɗa, ka duba kuma ka amince kafin aikawa.", "Duba tsarin Jawo kwastomomi"],
  kk: ["Серіктестер каталогы", "Жергілікті серіктес", "Санаты көрсетілмеген", "Рейтинг", "Пікірлер", "Үміткерлер тізімінде", "Үміткерлер тізіміне қосу", "Таңдалған серіктестерге жазғыңыз келе ме?", "LocalOS әр серіктеске жеке хабарлама дайындайды. Жібермес бұрын хабарламаны қарап, растай аласыз.", "«Клиент тарту» тарифін қарау"],
};

export const partnershipCatalogStatusCopy: Record<Language, readonly [
  loadError: string, shortlistError: string, adminHint: string,
]> = {
  ru: ["Не удалось загрузить список партнёров. Попробуйте ещё раз.", "Не удалось обновить список кандидатов. Попробуйте ещё раз.", "Для рассылок от LocalOS используйте общий реестр. Здесь показаны партнёры выбранного бизнеса и его тариф."],
  en: ["Couldn’t load the partner list. Try again.", "Couldn’t update your shortlist. Try again.", "Use the shared registry for outreach on behalf of LocalOS. This page shows the selected business’s partners and plan."],
  de: ["Die Partnerliste konnte nicht geladen werden. Versuchen Sie es erneut.", "Die Auswahlliste konnte nicht aktualisiert werden. Versuchen Sie es erneut.", "Nutzen Sie das gemeinsame Verzeichnis für Anfragen im Namen von LocalOS. Hier sehen Sie die Partner und den Tarif des ausgewählten Betriebs."],
  fr: ["Impossible de charger la liste des partenaires. Réessayez.", "Impossible de mettre à jour la présélection. Réessayez.", "Utilisez le registre partagé pour les prises de contact au nom de LocalOS. Cette page affiche les partenaires et l’offre de l’établissement sélectionné."],
  es: ["No se pudo cargar la lista de socios. Inténtalo de nuevo.", "No se pudo actualizar la lista de candidatos. Inténtalo de nuevo.", "Usa el registro compartido para contactar en nombre de LocalOS. Aquí se muestran los socios y el plan del negocio seleccionado."],
  el: ["Η λίστα συνεργατών δεν φορτώθηκε. Δοκιμάστε ξανά.", "Η λίστα επιλογής δεν ενημερώθηκε. Δοκιμάστε ξανά.", "Χρησιμοποιήστε το κοινό μητρώο για επικοινωνία εκ μέρους του LocalOS. Εδώ εμφανίζονται οι συνεργάτες και το πρόγραμμα της επιλεγμένης επιχείρησης."],
  tr: ["İş ortağı listesi yüklenemedi. Tekrar deneyin.", "Aday listesi güncellenemedi. Tekrar deneyin.", "LocalOS adına iletişim kurmak için ortak kayıt listesini kullanın. Bu sayfada seçili işletmenin iş ortakları ve planı gösterilir."],
  ar: ["تعذّر تحميل قائمة الشركاء. حاول مجددًا.", "تعذّر تحديث القائمة المختصرة. حاول مجددًا.", "استخدم السجل المشترك للتواصل باسم LocalOS. تعرض هذه الصفحة شركاء النشاط التجاري المحدد وباقته."],
  th: ["โหลดรายชื่อพาร์ตเนอร์ไม่ได้ ลองอีกครั้ง", "อัปเดตรายชื่อที่คัดไว้ไม่ได้ ลองอีกครั้ง", "ใช้ทะเบียนกลางเมื่อติดต่อในนาม LocalOS หน้านี้แสดงพาร์ตเนอร์และแพ็กเกจของธุรกิจที่เลือก"],
  hy: ["Չհաջողվեց բեռնել գործընկերների ցանկը։ Կրկին փորձեք։", "Չհաջողվեց թարմացնել ընտրվածների ցանկը։ Կրկին փորձեք։", "LocalOS-ի անունից կապ հաստատելու համար օգտվեք ընդհանուր գրանցամատյանից։ Այստեղ ցուցադրվում են ընտրված բիզնեսի գործընկերներն ու փաթեթը։"],
  ha: ["An kasa loda jerin abokan hulɗa. Sake gwadawa.", "An kasa sabunta jerin zaɓaɓɓu. Sake gwadawa.", "Yi amfani da kundin gama-gari idan za ka tuntuɓi kamfanoni da sunan LocalOS. Wannan shafin yana nuna abokan hulɗa da tsarin biyan kuɗi na kasuwancin da aka zaɓa."],
  kk: ["Серіктестер тізімін жүктеу мүмкін болмады. Қайталап көріңіз.", "Үміткерлер тізімін жаңарту мүмкін болмады. Қайталап көріңіз.", "LocalOS атынан хабарласу үшін ортақ тізілімді пайдаланыңыз. Бұл бетте таңдалған бизнестің серіктестері мен тарифі көрсетілген."],
};

export const partnershipNavigationCopy: Record<Language, readonly [
  companies: string, additionalViews: string, stages: string,
]> = {
  ru: ['Компании', 'Дополнительные представления', 'Этапы работы с партнёрами'],
  en: ['Companies', 'Additional views', 'Partnership stages'],
  de: ['Unternehmen', 'Weitere Ansichten', 'Schritte der Zusammenarbeit'],
  fr: ['Entreprises', 'Autres vues', 'Étapes du partenariat'],
  es: ['Empresas', 'Vistas adicionales', 'Etapas de colaboración'],
  el: ['Επιχειρήσεις', 'Πρόσθετες προβολές', 'Στάδια συνεργασίας'],
  tr: ['Şirketler', 'Diğer görünümler', 'İş ortaklığı aşamaları'],
  ar: ['الشركات', 'طرق عرض إضافية', 'مراحل الشراكة'],
  th: ['ธุรกิจ', 'มุมมองเพิ่มเติม', 'ขั้นตอนการทำงานกับพาร์ตเนอร์'],
  hy: ['Ընկերություններ', 'Լրացուցիչ տեսքեր', 'Գործընկերության փուլեր'],
  ha: ['Kamfanoni', 'Ƙarin hanyoyin dubawa', 'Matakan kawance'],
  kk: ['Компаниялар', 'Қосымша көріністер', 'Серіктестік кезеңдері'],
};
