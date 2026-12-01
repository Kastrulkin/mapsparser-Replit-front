import type { Language } from "./LanguageContext.logic";

type Entry = readonly [question: string, answer: string];
type MapsFaq = readonly [Entry, Entry, Entry, Entry];

export const publicMapsFaq: Record<Exclude<Language, "ru" | "en">, MapsFaq> = {
  es: [
    ["¿Qué tengo que hacer como propietario?", "Para empezar, necesitamos los datos de tu negocio y acceso a la ficha. Después te pediremos que revises y apruebes los materiales y cambios que prepare el equipo. El tiempo que tendrás que dedicar depende del trabajo acordado."],
    ["¿Qué incluye el trabajo con mi ficha?", "Revisamos la presentación de la ficha, los datos de contacto, las fotos y los servicios. Preparamos descripciones para buscadores, publicaciones y respuestas a reseñas. Antes de empezar, acordamos contigo qué incluye el trabajo."],
    ["¿Y si ya tengo una ficha?", "Revisamos la que tienes y te proponemos mejoras. Si aún no tienes ficha, hablamos de cómo crearla y verificarla."],
    ["¿Qué significa hacer SEO en mapas?", "Significa elegir categorías claras, describir bien los servicios y mantener la información al día. En los resultados influyen otros factores, así que no podemos garantizar una posición concreta ni un número de clientes."],
  ],
  fr: [
    ["Que dois-je faire en tant que propriétaire ?", "Pour commencer, il nous faut les coordonnées de votre entreprise et l’accès à votre fiche. Vous validez ensuite les contenus et modifications préparés par notre équipe. Le temps à prévoir dépend des tâches convenues."],
    ["En quoi consiste le travail sur ma fiche ?", "Nous vérifions la présentation, les coordonnées, les photos et les services. Nous préparons des descriptions pensées pour la recherche, des publications et des réponses aux avis. Nous convenons avec vous des tâches à effectuer avant de commencer."],
    ["Et si j’ai déjà une fiche ?", "Nous examinons votre fiche et vous proposons des améliorations. Si vous n’en avez pas encore, nous voyons ensemble comment la créer et la faire vérifier."],
    ["Qu’est-ce que le référencement sur les cartes ?", "Il s’agit de choisir les bonnes catégories, de décrire clairement vos services et de tenir vos informations à jour. D’autres facteurs influencent le classement. Nous ne garantissons donc ni une place précise ni un nombre de clients."],
  ],
  de: [
    ["Was muss ich als Inhaber tun?", "Zu Beginn brauchen wir Angaben zu Ihrem Betrieb und Zugriff auf den Eintrag. Danach prüfen und bestätigen Sie die Inhalte und Änderungen, die unser Team vorbereitet. Wie viel Zeit Sie einplanen sollten, hängt vom Umfang ab."],
    ["Was gehört zur Pflege meines Eintrags?", "Wir prüfen die Darstellung, Kontaktdaten, Fotos und Leistungen. Wir verfassen suchgerechte Leistungsbeschreibungen, Beiträge und Antworten auf Bewertungen. Vor dem Start stimmen wir mit Ihnen ab, was konkret ansteht."],
    ["Was ist, wenn ich schon einen Eintrag habe?", "Wir sehen uns Ihren bestehenden Eintrag an und schlagen Verbesserungen vor. Falls es noch keinen gibt, besprechen wir die Erstellung und Verifizierung."],
    ["Was bedeutet SEO für Kartendienste?", "Dazu gehören passende Kategorien, verständliche Leistungsbeschreibungen und aktuelle Informationen. Die Platzierung hängt auch von anderen Faktoren ab. Daher können wir weder einen bestimmten Rang noch eine Kundenzahl garantieren."],
  ],
  kk: [
    ["Бизнес иесі ретінде не істеуім керек?", "Алдымен бизнес туралы мәлімет пен картадағы парақшаға кіру рұқсаты қажет. Содан кейін команда дайындаған материалдар мен өзгерістерді қарап, мақұлдайсыз. Бұған кететін уақыт жұмыс көлеміне байланысты."],
    ["Картадағы парақшамен жұмысқа не кіреді?", "Парақшаның безендірілуін, байланыс деректерін, фотолары мен қызметтерін тексереміз. Іздеуге ыңғайлы қызмет сипаттамаларын, жарияланымдар мен пікірлерге жауап дайындаймыз. Жұмыс көлемін бастамай тұрып сізбен келісеміз."],
    ["Картада парақшам бар болса ше?", "Бар парақшаңызды тексеріп, нені жақсартуға болатынын айтамыз. Парақша жоқ болса, оны ашу және растау жолын талқылаймыз."],
    ["Карталардағы SEO деген не?", "Бұл — дұрыс санат таңдау, қызметтерді түсінікті сипаттау және мәліметтерді жаңартып отыру. Іздеу нәтижесіне басқа факторлар да әсер етеді. Сондықтан нақты орынға немесе клиент санына кепілдік бере алмаймыз."],
  ],
  tr: [
    ["İşletme sahibi olarak ne yapmam gerekiyor?", "Başlamak için işletme bilgilerinize ve haritadaki profilinize erişime ihtiyacımız var. Sonrasında ekibin hazırladığı içerikleri ve değişiklikleri inceleyip onaylarsınız. Ayırmanız gereken süre işin kapsamına bağlıdır."],
    ["Profilimle ilgili hangi işleri yapıyorsunuz?", "Profilin görünümünü, iletişim bilgilerini, fotoğrafları ve hizmetleri inceliyoruz. Aramaya uygun hizmet açıklamaları, paylaşımlar ve yorum yanıtları hazırlıyoruz. Başlamadan önce yapılacak işleri sizinle netleştiriyoruz."],
    ["Haritada zaten bir profilim varsa?", "Mevcut profilinizi inceleyip iyileştirme önerileri sunuyoruz. Profiliniz yoksa oluşturma ve doğrulama adımlarını konuşuyoruz."],
    ["Haritalar için SEO ne demek?", "Uygun kategoriler seçmek, hizmetleri anlaşılır biçimde anlatmak ve profil bilgilerini güncel tutmak demek. Sıralamayı başka etkenler de belirlediği için belli bir sıra veya müşteri sayısı garanti edemiyoruz."],
  ],
  el: [
    ["Τι χρειάζεται να κάνω ως ιδιοκτήτης;", "Για να ξεκινήσουμε, χρειαζόμαστε τα στοιχεία της επιχείρησης και πρόσβαση στην καταχώριση. Στη συνέχεια ελέγχετε και εγκρίνετε το υλικό και τις αλλαγές που ετοιμάζουμε. Ο χρόνος που θα χρειαστεί εξαρτάται από την έκταση της δουλειάς."],
    ["Τι περιλαμβάνει η δουλειά στην καταχώρισή μου;", "Ελέγχουμε την εμφάνιση, τα στοιχεία επικοινωνίας, τις φωτογραφίες και τις υπηρεσίες. Ετοιμάζουμε περιγραφές για την αναζήτηση, δημοσιεύσεις και απαντήσεις σε κριτικές. Συμφωνούμε μαζί σας τι χρειάζεται πριν ξεκινήσουμε."],
    ["Κι αν έχω ήδη καταχώριση;", "Ελέγχουμε την υπάρχουσα καταχώριση και προτείνουμε βελτιώσεις. Αν δεν υπάρχει, συζητάμε πώς θα τη δημιουργήσετε και θα την επαληθεύσετε."],
    ["Τι σημαίνει SEO στους χάρτες;", "Σημαίνει σωστές κατηγορίες, σαφείς περιγραφές υπηρεσιών και ενημερωμένα στοιχεία. Η κατάταξη εξαρτάται και από άλλους παράγοντες, οπότε δεν μπορούμε να εγγυηθούμε συγκεκριμένη θέση ή αριθμό πελατών."],
  ],
  ar: [
    ["ماذا يُطلب مني بصفتي صاحب النشاط؟", "نحتاج في البداية إلى بيانات نشاطك وإذن الوصول إلى صفحته على الخرائط. بعد ذلك تراجع المواد والتعديلات التي يجهزها الفريق وتوافق عليها. يعتمد الوقت المطلوب منك على حجم العمل."],
    ["ماذا يشمل العمل على صفحة نشاطي؟", "نراجع مظهر الصفحة وبيانات الاتصال والصور والخدمات. ونجهّز أوصافًا للخدمات يسهل العثور عليها في البحث، إلى جانب المنشورات والردود على التقييمات. نتفق معك على نطاق العمل قبل البدء."],
    ["ماذا لو كانت لديّ صفحة بالفعل؟", "نراجع صفحتك الحالية ونقترح تحسينات. وإذا لم تكن لك صفحة بعد، نناقش معك كيفية إنشائها وتأكيد ملكيتها."],
    ["ماذا يعني تحسين الظهور في نتائج البحث على الخرائط؟", "يعني اختيار التصنيفات المناسبة، وشرح الخدمات بوضوح، وتحديث المعلومات. هناك عوامل أخرى تؤثر في الترتيب، لذلك لا نضمن مركزًا محددًا في النتائج أو عددًا معينًا من العملاء."],
  ],
  ha: [
    ["Me ake bukata daga gare ni a matsayina na mai kasuwanci?", "Da farko muna buƙatar bayanan kasuwancinka da izinin shiga shafinsa a taswira. Sai ka duba ka amince da rubuce-rubuce da gyare-gyaren da muka shirya. Lokacin da za ka kashe ya danganta da yawan aikin."],
    ["Wane aiki kuke yi a shafin kasuwancina?", "Muna duba yadda shafin yake, bayanan tuntuɓa, hotuna da hidimomi. Muna shirya bayanan hidima masu sauƙin samu a bincike, rubuce-rubucen wallafawa da amsoshin ra’ayoyin kwastomomi. Za mu tattauna abin da za mu yi kafin mu fara."],
    ["Idan ina da shafi a taswira fa?", "Za mu duba shafin da kake da shi mu ba da shawarar gyara. Idan babu, za mu tattauna yadda za a ƙirƙire shi a kuma tabbatar da mallakarsa."],
    ["Me ake nufi da SEO a taswira?", "Yana nufin zaɓar rukunin da ya dace, bayyana hidimomi a fili da sabunta bayanan shafi. Akwai wasu abubuwan da ke tasiri ga jerin sakamakon bincike, don haka ba za mu iya tabbatar da matsayi ko adadin kwastomomi ba."],
  ],
  hy: [
    ["Ի՞նչ պետք է անեմ որպես բիզնեսի սեփականատեր։", "Սկզբում մեզ պետք են բիզնեսի տվյալներն ու քարտեզում ձեր էջի մուտքի իրավունքը։ Այնուհետև դիտում և հաստատում եք մեր թիմի պատրաստած նյութերն ու փոփոխությունները։ Անհրաժեշտ ժամանակը կախված է աշխատանքների ծավալից։"],
    ["Ի՞նչ եք անում քարտեզում իմ էջի հետ։", "Ստուգում ենք էջի տեսքը, կոնտակտային տվյալները, լուսանկարներն ու ծառայությունները։ Պատրաստում ենք որոնման համար հարմար ծառայությունների նկարագրություններ, հրապարակումներ և կարծիքների պատասխաններ։ Մինչև սկսելը ձեզ հետ համաձայնեցնում ենք աշխատանքի ծավալը։"],
    ["Իսկ եթե արդեն էջ ունե՞մ քարտեզում։", "Կստուգենք ձեր էջը և կառաջարկենք բարելավումներ։ Եթե էջ դեռ չկա, կքննարկենք՝ ինչպես այն ստեղծել և հաստատել։"],
    ["Ի՞նչ է նշանակում քարտեզների SEO։", "Դա համապատասխան կատեգորիաներ ընտրելն է, ծառայությունները հասկանալի նկարագրելն ու տվյալները թարմ պահելը։ Դիրքի վրա ազդում են նաև այլ գործոններ, այնպես որ կոնկրետ դիրք կամ հաճախորդների թիվ չենք երաշխավորում։"],
  ],
  th: [
    ["เจ้าของธุรกิจต้องทำอะไรบ้าง?", "ช่วงเริ่มต้นเราขอข้อมูลธุรกิจและสิทธิ์เข้าถึงหน้าธุรกิจบนแผนที่ จากนั้นคุณตรวจและอนุมัติเนื้อหากับรายการแก้ไขที่ทีมเตรียมไว้ เวลาที่ต้องใช้ขึ้นอยู่กับขอบเขตงาน"],
    ["ทีมช่วยดูแลหน้าธุรกิจเรื่องอะไรบ้าง?", "เราตรวจรูปแบบหน้า ข้อมูลติดต่อ รูปภาพ และบริการ รวมถึงเตรียมคำอธิบายบริการที่ค้นหาได้ง่าย โพสต์ และคำตอบรีวิว เราจะตกลงขอบเขตงานกับคุณก่อนเริ่ม"],
    ["ถ้ามีหน้าธุรกิจบนแผนที่อยู่แล้วล่ะ?", "เราจะตรวจหน้าปัจจุบันและแนะนำจุดที่ควรปรับ ถ้ายังไม่มี เราจะคุยกันเรื่องการสร้างหน้าและยืนยันความเป็นเจ้าของ"],
    ["SEO บนแผนที่คืออะไร?", "คือการเลือกหมวดหมู่ให้ตรง อธิบายบริการให้เข้าใจง่าย และอัปเดตข้อมูลให้เป็นปัจจุบัน ยังมีปัจจัยอื่นที่ส่งผลต่ออันดับ เราจึงรับประกันอันดับหรือจำนวนลูกค้าไม่ได้"],
  ],
};
