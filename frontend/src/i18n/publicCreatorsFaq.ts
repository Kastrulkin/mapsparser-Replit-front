import type { Language } from "./LanguageContext.logic";

type Entry = readonly [question: string, answer: string];
type CreatorsFaq = readonly [Entry, Entry, Entry, Entry];

export const publicCreatorsFaq: Record<Exclude<Language, "ru" | "en">, CreatorsFaq> = {
  es: [
    ["¿Cómo elegís a los creadores?", "Revisamos qué publican, dónde vive su público y si tus servicios pueden interesarle. Si hace falta, pedimos al creador estadísticas de su audiencia."],
    ["¿Qué formatos proponéis?", "Una reseña, una presentación del servicio o una oferta para sus seguidores. Elegimos el formato según tu objetivo y cómo suele comunicarse el creador."],
    ["¿Cómo comprobáis que el público es de la zona?", "Buscamos referencias a lugares en sus publicaciones y, si hace falta, pedimos datos sobre la ubicación de sus seguidores antes de contratar la colaboración. Que el creador viva cerca no basta para saber de dónde es su público."],
    ["¿Cómo puedo saber cuántas consultas llegan?", "Antes de publicar acordamos contigo y con el creador si usaremos un enlace específico, una palabra clave o una pregunta al reservar. La precisión depende del método elegido."],
  ],
  fr: [
    ["Comment choisissez-vous les créateurs ?", "Nous regardons leurs sujets, la proximité de leur public avec votre établissement et l’intérêt que vos services peuvent susciter. Au besoin, nous leur demandons des statistiques d’audience."],
    ["Quels formats proposez-vous ?", "Un avis, une présentation du service ou une offre réservée aux abonnés. Nous choisissons le format selon votre objectif et les habitudes du créateur."],
    ["Comment vérifiez-vous que le public est local ?", "Nous regardons les lieux évoqués dans les publications et demandons, si nécessaire, les statistiques d’audience avant la collaboration. Le lieu de résidence du créateur ne suffit pas à situer ses abonnés."],
    ["Comment savoir combien de demandes viennent de la publication ?", "Avant la publication, nous convenons avec vous et le créateur d’un moyen de suivi, par exemple un lien dédié, un mot-clé ou une question à la réservation. La précision dépend de la méthode retenue."],
  ],
  de: [
    ["Wie wählen Sie passende Creator aus?", "Wir prüfen ihre Themen, den Wohnort ihrer Zielgruppe und ob Ihre Leistungen für diese Menschen interessant sind. Bei Bedarf bitten wir um Daten zur Reichweite und Zielgruppe."],
    ["Welche Werbeformate schlagen Sie vor?", "Zum Beispiel einen Erfahrungsbericht, eine Vorstellung Ihrer Leistung oder ein Angebot für Follower. Das Format soll zu Ihrem Ziel und zum Stil des Creators passen."],
    ["Wie prüfen Sie, ob das Publikum aus der Gegend kommt?", "Wir achten auf Ortsbezüge in den Beiträgen und fragen bei Bedarf vor der Zusammenarbeit nach Daten zur Herkunft der Follower. Der Wohnort des Creators sagt dafür allein wenig aus."],
    ["Wie lassen sich Anfragen erfassen?", "Vor der Veröffentlichung vereinbaren wir mit Ihnen und dem Creator einen eigenen Link, ein Codewort oder eine Frage bei der Buchung. Wie genau sich Anfragen zuordnen lassen, hängt von der Methode ab."],
  ],
  kk: [
    ["Блогерлерді қалай таңдайсыздар?", "Блогердің не туралы жазатынын, оқырмандары бизнесіңізге қаншалық жақын тұратынын және қызметіңіз оларға қызық па екенін қараймыз. Қажет болса, аудитория статистикасын сұраймыз."],
    ["Жарнаманың қандай түрлерін ұсынасыздар?", "Шолу, қызметпен таныстыру немесе жазылушыларға арнайы ұсыныс. Түрін мақсатыңызға және блогердің аудиториясымен қалай сөйлесетініне қарай таңдаймыз."],
    ["Оқырмандарының жергілікті екенін қалай тексересіздер?", "Жазбаларда аталған жерлерді қараймыз. Қажет болса, жарнама шықпай тұрып блогерден жазылушылардың қайда тұратыны туралы дерек сұраймыз. Блогердің өзі жақын жерде тұрғаны жеткіліксіз."],
    ["Жарнамадан келген сұраныстарды қалай санаймыз?", "Жарнама шықпай тұрып сізбен және блогермен есептеу тәсілін келісеміз. Арнайы сілтеме, код сөз немесе жазылу кезінде қойылатын сұрақ жарайды. Есептің дәлдігі тәсілге байланысты."],
  ],
  tr: [
    ["İçerik üreticilerini nasıl seçiyorsunuz?", "Ne hakkında paylaşım yaptıklarına, takipçilerinin işletmenize yakın olup olmadığına ve hizmetinizin ilgilerini çekip çekmeyeceğine bakıyoruz. Gerekirse kitle istatistiklerini istiyoruz."],
    ["Hangi reklam biçimlerini öneriyorsunuz?", "Bir deneyim paylaşımı, hizmet tanıtımı veya takipçilere özel teklif önerebiliriz. Biçimi hedefinize ve içerik üreticisinin üslubuna göre seçiyoruz."],
    ["Takipçilerin bölgeden olduğunu nasıl anlıyorsunuz?", "Paylaşımlardaki konum ipuçlarına bakıyoruz. Gerekirse reklamdan önce takipçilerin konum verilerini istiyoruz. İçerik üreticisinin yakında oturması tek başına yeterli değil."],
    ["Kaç kişinin reklamdan geldiğini nasıl ölçeriz?", "Yayımdan önce sizinle ve içerik üreticisiyle bir yöntem seçiyoruz. Özel bağlantı, kod sözcüğü veya rezervasyonda sorulan bir soru kullanılabilir. Ölçümün doğruluğu seçilen yönteme bağlı."],
  ],
  el: [
    ["Πώς επιλέγετε δημιουργούς περιεχομένου;", "Εξετάζουμε τι δημοσιεύουν, αν το κοινό τους βρίσκεται κοντά στην επιχείρησή σας και αν το ενδιαφέρουν οι υπηρεσίες σας. Όταν χρειάζεται, ζητάμε στοιχεία για το κοινό τους."],
    ["Τι μορφές προβολής προτείνετε;", "Μια κριτική, μια παρουσίαση της υπηρεσίας ή μια προσφορά για τους ακολούθους. Επιλέγουμε με βάση τον στόχο σας και το ύφος του δημιουργού."],
    ["Πώς ελέγχετε αν το κοινό είναι από την περιοχή;", "Κοιτάμε τις τοποθεσίες που εμφανίζονται στις δημοσιεύσεις και, αν χρειαστεί, ζητάμε στοιχεία για το πού μένουν οι ακόλουθοι πριν συμφωνήσουμε τη συνεργασία. Ο τόπος κατοικίας του δημιουργού από μόνος του δεν αρκεί."],
    ["Πώς μετράμε τα αιτήματα που φέρνει η δημοσίευση;", "Πριν τη δημοσίευση συμφωνούμε μαζί σας και με τον δημιουργό πώς θα τα μετρήσουμε. Μπορούμε να χρησιμοποιήσουμε ειδικό σύνδεσμο, λέξη-κωδικό ή ερώτηση κατά την κράτηση. Η ακρίβεια εξαρτάται από τη μέθοδο."],
  ],
  ar: [
    ["كيف تختارون صنّاع المحتوى؟", "نراجع ما ينشرونه، ومدى قرب جمهورهم من موقع نشاطك، وما إذا كانت خدماتك تهمّ متابعيهم. ونطلب إحصاءات الجمهور عند الحاجة."],
    ["ما أشكال الإعلان التي تقترحونها؟", "قد نقترح مراجعة أو تعريفًا بالخدمة أو عرضًا للمتابعين. نختار الشكل بحسب هدفك وطريقة تواصل صانع المحتوى مع جمهوره."],
    ["كيف تتأكدون من أن الجمهور من المنطقة؟", "نراجع الأماكن المذكورة في المنشورات، ونطلب بيانات عن مواقع المتابعين قبل الاتفاق على الإعلان إذا دعت الحاجة. إقامة صانع المحتوى بالقرب منك لا تكفي لمعرفة مكان جمهوره."],
    ["كيف نعرف عدد الاستفسارات التي جاءتنا من الإعلان؟", "نتفق معك ومع صانع المحتوى قبل النشر على طريقة للمتابعة، مثل رابط مخصّص أو كلمة رمزية أو سؤال عند الحجز. تعتمد دقة القياس على الطريقة المختارة."],
  ],
  ha: [
    ["Yaya kuke zaɓar masu ƙirƙirar abun ciki?", "Muna duba abin da suke wallafawa, ko mabiyansu suna kusa da kasuwancinka da ko hidimarka za ta burge su. Idan ya zama dole, muna neman bayanai game da mabiyansu."],
    ["Wane irin talla kuke ba da shawara?", "Za mu iya ba da shawarar sharhi, gabatar da hidima ko tayi ga mabiya. Zaɓin ya danganta da manufarka da yadda mai ƙirƙirar abun ciki ya saba magana da mabiyansa."],
    ["Yaya kuke tabbatar da cewa mabiyan na yankin ne?", "Muna duba wuraren da aka ambata a rubuce-rubucen. Idan ya zama dole, muna neman bayanan wuraren da mabiya suke kafin a wallafa talla. Zaman mai wallafawa a kusa bai tabbatar da inda mabiyansa suke ba."],
    ["Yaya za mu san yawan tambayoyin da talla ta kawo?", "Kafin wallafawa, za mu zaɓi hanya tare da kai da mai wallafawa. Za mu iya amfani da mahaɗi na musamman, kalmar sirri ko tambaya a lokacin yin ajiyar wuri. Daidaiton ƙidayar ya danganta da hanyar da muka zaɓa."],
  ],
  hy: [
    ["Ինչպե՞ս եք ընտրում բլոգերներին։", "Նայում ենք՝ ինչի մասին են գրում, որքան մոտ են նրանց հետևորդները ձեր բիզնեսին և արդյոք ծառայությունը կհետաքրքրի նրանց։ Անհրաժեշտության դեպքում բլոգերից լսարանի վիճակագրություն ենք խնդրում։"],
    ["Գովազդի ի՞նչ ձևաչափեր եք առաջարկում։", "Կարող ենք առաջարկել կարծիք, ծառայության ներկայացում կամ հատուկ առաջարկ հետևորդներին։ Ընտրում ենք ըստ ձեր նպատակի ու բլոգերի սովորական ոճի։"],
    ["Ինչպե՞ս եք ստուգում, որ լսարանը տեղացի է։", "Նայում ենք, թե ինչ վայրեր են հիշատակվում հրապարակումներում։ Անհրաժեշտության դեպքում մինչև գովազդը խնդրում ենք տվյալներ հետևորդների գտնվելու վայրի մասին։ Բլոգերի բնակության վայրն ինքնին դա չի հաստատում։"],
    ["Ինչպե՞ս հաշվենք գովազդից ստացված հարցումները։", "Մինչև հրապարակումը ձեզ և բլոգերի հետ ընտրում ենք հաշվառման ձևը՝ առանձին հղում, ծածկաբառ կամ հարց ամրագրման պահին։ Հաշվարկի ճշգրտությունը կախված է ընտրված ձևից։"],
  ],
  th: [
    ["เลือกครีเอเตอร์อย่างไร?", "เราดูว่าเขาทำเนื้อหาเรื่องอะไร ผู้ติดตามอยู่ใกล้ร้านแค่ไหน และบริการของคุณน่าจะตรงกับความสนใจของคนกลุ่มนั้นหรือไม่ หากจำเป็นจะขอข้อมูลผู้ติดตามจากครีเอเตอร์"],
    ["แนะนำโฆษณาแบบไหนได้บ้าง?", "เช่น รีวิว แนะนำบริการ หรือข้อเสนอเฉพาะผู้ติดตาม เราเลือกรูปแบบให้เข้ากับเป้าหมายของคุณและวิธีที่ครีเอเตอร์คุยกับผู้ติดตาม"],
    ["รู้ได้อย่างไรว่าผู้ติดตามอยู่ในพื้นที่?", "เราดูสถานที่ที่ปรากฏในโพสต์ และขอข้อมูลพื้นที่ของผู้ติดตามก่อนลงโฆษณาหากจำเป็น การที่ครีเอเตอร์อยู่ใกล้ร้านยังบอกไม่ได้ว่าผู้ติดตามอยู่ที่ไหน"],
    ["จะรู้ได้อย่างไรว่ามีคนติดต่อมาจากโพสต์กี่ราย?", "ก่อนลงโพสต์เราตกลงวิธีนับกับคุณและครีเอเตอร์ เช่น ใช้ลิงก์เฉพาะ ให้ลูกค้าบอกรหัส หรือถามตอนจอง ความแม่นยำขึ้นอยู่กับวิธีที่เลือก"],
  ],
};
