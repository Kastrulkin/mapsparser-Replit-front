import type { Language } from "./LanguageContext.logic";

type Entry = readonly [question: string, answer: string];
type LandingFaq = readonly [Entry, Entry, Entry, Entry, Entry];

export const publicLandingFaq: Record<Exclude<Language, "ru" | "en">, LandingFaq> = {
  es: [
    ["¿Tengo que aprender a usar LocalOS?", "Nuestro equipo configura LocalOS y se encarga del trabajo. Tú nos das acceso a las cuentas necesarias, confirmas los datos de tu negocio y apruebas los materiales. Puedes probar la demo cuando quieras."],
    ["¿Qué pasa después de enviar la solicitud?", "Alguien del equipo se pone en contacto contigo para entender qué necesitas y proponerte un plan de trabajo. Cuando acordemos el precio, te ayudamos a dar los accesos y empezamos. Enviar la solicitud es gratis."],
    ["¿A qué cuentas necesitaréis acceso?", "Depende del servicio que elijas. Te explicaremos qué cuentas conectar y cómo dar acceso al equipo. Para enviar la solicitud no hace falta dar ningún acceso."],
    ["¿También publicáis y enviáis mensajes por mi negocio?", "Nos encargamos de preparar y publicar el contenido. Antes de publicarlo, enviar propuestas o actualizar tus fichas, te pedimos que apruebes los cambios."],
    ["¿Cuánto cuesta?", "Puedes consultar los planes de suscripción en la página de precios. El coste del trabajo del equipo se acuerda antes de empezar. Las colaboraciones con creadores y las promociones conjuntas se presupuestan por separado."],
  ],
  fr: [
    ["Dois-je apprendre à utiliser LocalOS ?", "Notre équipe configure LocalOS et s’occupe du travail. Vous lui donnez les accès nécessaires, confirmez les informations sur votre entreprise et validez les contenus. Vous pouvez essayer la démo à tout moment."],
    ["Que se passe-t-il après l’envoi de ma demande ?", "Nous vous contactons pour préciser vos besoins et vous proposer un plan de travail. Une fois le prix convenu, nous vous aidons à donner les accès et nous commençons. L’envoi de la demande est gratuit."],
    ["De quels accès aurez-vous besoin ?", "Cela dépend du service choisi. Nous vous indiquons quels comptes connecter et comment donner accès à notre équipe. Aucun accès n’est nécessaire pour envoyer la demande."],
    ["Publiez-vous et envoyez-vous des messages pour mon entreprise ?", "Nous préparons et publions les contenus. Avant de publier, d’envoyer des propositions ou de modifier vos fiches, nous vous demandons de valider les changements."],
    ["Combien ça coûte ?", "Les abonnements figurent sur la page des tarifs. Nous convenons du coût de notre intervention avant de commencer. Les collaborations avec des créateurs et les opérations communes font l’objet d’un devis séparé."],
  ],
  de: [
    ["Muss ich mich in LocalOS einarbeiten?", "Unser Team richtet LocalOS ein und übernimmt die Arbeit. Sie geben die nötigen Zugänge frei, bestätigen die Unternehmensdaten und geben die Inhalte frei. Die Demo können Sie jederzeit ausprobieren."],
    ["Wie geht es nach meiner Anfrage weiter?", "Wir melden uns bei Ihnen, klären Ihren Bedarf und schlagen konkrete Leistungen vor. Sobald der Preis feststeht, helfen wir Ihnen bei der Freigabe der Zugänge und legen los. Die Anfrage ist kostenlos."],
    ["Welche Zugänge brauchen Sie?", "Das hängt von der gewählten Leistung ab. Wir zeigen Ihnen, welche Konten Sie verbinden und wie Sie unserem Team Zugriff geben. Für die Anfrage brauchen wir noch keine Zugänge."],
    ["Veröffentlichen Sie Inhalte und verschicken Sie Nachrichten für mein Unternehmen?", "Wir bereiten die Inhalte vor und kümmern uns um die Veröffentlichung. Beiträge, Angebote und Änderungen an Ihren Einträgen stimmen wir vorher mit Ihnen ab."],
    ["Was kostet das?", "Die Abos finden Sie auf der Preisseite. Was die Arbeit unseres Teams kostet, vereinbaren wir vorab. Kooperationen mit Kreativen und gemeinsame Aktionen kalkulieren wir gesondert."],
  ],
  kk: [
    ["LocalOS жүйесін өзім үйренуім керек пе?", "LocalOS жүйесін командамыз баптап, жұмысты өзі жүргізеді. Сіз қажетті рұқсаттарды бересіз, бизнес туралы деректерді растайсыз және материалдарды мақұлдайсыз. Жүйені демонұсқадан көре аласыз."],
    ["Өтінім жібергеннен кейін не болады?", "Менеджер сізбен байланысып, міндетті нақтылайды және қандай жұмыс атқаратынымызды ұсынады. Бағасын келіскен соң, рұқсаттарды беруге көмектесіп, жұмысқа кірісеміз. Өтінім жіберу тегін."],
    ["Қандай аккаунттарға қол жеткізу керек?", "Бұл таңдаған қызметіңізге байланысты. Менеджер қандай аккаунттарды қосу және командаға рұқсат беру жолын түсіндіреді. Өтінім жіберу үшін рұқсат берудің қажеті жоқ."],
    ["Материал жариялап, ұсыныстарды менің атымнан жібересіздер ме?", "Материалды дайындап, жариялауды өзіміз атқарамыз. Жарияланымдарды, ұсыныстарды және картадағы бизнес парақшасына енгізілетін өзгерістерді алдымен сізбен келісеміз."],
    ["Қанша тұрады?", "Жазылым бағасын тарифтер бетінен көре аласыз. Команданың жұмыс ақысын алдын ала келісеміз. Блогерлермен жұмыс пен бірлескен акциялардың шығынын бөлек талқылаймыз."],
  ],
  tr: [
    ["LocalOS’u kullanmayı öğrenmem gerekiyor mu?", "LocalOS’u ekibimiz kurar ve işi yürütür. Siz gerekli erişimleri verir, işletme bilgilerini doğrular ve içerikleri onaylarsınız. Demoyu dilediğiniz zaman inceleyebilirsiniz."],
    ["Başvuru gönderdikten sonra ne olur?", "Ekibimiz sizi arar, ihtiyacınızı öğrenir ve yapılacak işleri önerir. Ücrette anlaştıktan sonra erişimleri ayarlamanıza yardımcı olur ve işe başlarız. Başvuru ücretsizdir."],
    ["Hangi hesaplara erişmeniz gerekiyor?", "Bu, seçtiğiniz hizmete bağlı. Hangi hesapları bağlayacağınızı ve ekibimize nasıl erişim vereceğinizi anlatırız. Başvuru sırasında erişim vermeniz gerekmez."],
    ["Benim adıma içerik yayımlayıp mesaj gönderiyor musunuz?", "İçeriği hazırlayıp yayımlıyoruz. Paylaşımları, gönderilecek teklifleri ve işletme profilinizdeki değişiklikleri önce size onaylatıyoruz."],
    ["Ücreti ne kadar?", "Abonelik paketlerini fiyatlar sayfasında görebilirsiniz. Ekibimizin çalışma ücretini işe başlamadan önce belirleriz. İçerik üreticileriyle iş birlikleri ve ortak kampanyaların masrafları ayrıca görüşülür."],
  ],
  el: [
    ["Πρέπει να μάθω να χρησιμοποιώ το LocalOS;", "Η ομάδα μας ρυθμίζει το LocalOS και αναλαμβάνει τη δουλειά. Εσείς δίνετε τις απαραίτητες προσβάσεις, επιβεβαιώνετε τα στοιχεία της επιχείρησης και εγκρίνετε το υλικό. Μπορείτε να δοκιμάσετε την επίδειξη όποτε θέλετε."],
    ["Τι γίνεται αφού στείλω το αίτημα;", "Θα επικοινωνήσουμε μαζί σας για να συζητήσουμε τι χρειάζεστε και να προτείνουμε συγκεκριμένες εργασίες. Μόλις συμφωνήσουμε στο κόστος, σας βοηθάμε να δώσετε πρόσβαση και ξεκινάμε. Η υποβολή αιτήματος είναι δωρεάν."],
    ["Σε ποιους λογαριασμούς χρειάζεστε πρόσβαση;", "Εξαρτάται από την υπηρεσία που θα επιλέξετε. Θα σας δείξουμε ποιους λογαριασμούς να συνδέσετε και πώς να δώσετε πρόσβαση στην ομάδα μας. Για την υποβολή του αιτήματος δεν χρειάζεται πρόσβαση."],
    ["Δημοσιεύετε περιεχόμενο και στέλνετε μηνύματα εκ μέρους μου;", "Αναλαμβάνουμε την προετοιμασία και τη δημοσίευση. Ζητάμε πρώτα την έγκρισή σας για τις δημοσιεύσεις, τις προτάσεις συνεργασίας και τις αλλαγές στις καταχωρίσεις σας."],
    ["Πόσο κοστίζει;", "Τα πακέτα συνδρομής αναφέρονται στη σελίδα τιμών. Συμφωνούμε την αμοιβή της ομάδας πριν ξεκινήσουμε. Τα έξοδα για συνεργασίες με δημιουργούς και κοινές προωθητικές ενέργειες συζητιούνται χωριστά."],
  ],
  ar: [
    ["هل أحتاج إلى تعلّم استخدام LocalOS؟", "يتولى فريقنا إعداد LocalOS وتنفيذ العمل. تمنحنا الأذونات اللازمة، وتؤكد بيانات نشاطك، وتراجع المحتوى للموافقة عليه. يمكنك تجربة النسخة التجريبية متى شئت."],
    ["ماذا يحدث بعد إرسال الطلب؟", "نتواصل معك لفهم ما تحتاج إليه واقتراح العمل المناسب. بعد الاتفاق على التكلفة، نساعدك في منح الأذونات ونبدأ العمل. إرسال الطلب مجاني."],
    ["إلى أي حسابات ستحتاجون إلى الوصول؟", "يعتمد ذلك على الخدمة التي تختارها. نوضح لك الحسابات التي ينبغي ربطها وكيفية منح فريقنا الأذونات. يمكنك إرسال الطلب من دون منح أي إذن."],
    ["هل تنشرون المحتوى وترسلون الرسائل بالنيابة عني؟", "نتولى إعداد المحتوى ونشره. نطلب موافقتك أولًا على المنشورات وعروض التعاون والتعديلات على ملفات نشاطك."],
    ["كم تبلغ التكلفة؟", "تجد خطط الاشتراك في صفحة الأسعار. نتفق على تكلفة عمل الفريق قبل البدء، ونناقش تكاليف التعاون مع صنّاع المحتوى والحملات المشتركة بشكل منفصل."],
  ],
  ha: [
    ["Sai na koyi amfani da LocalOS ne?", "Ƙungiyarmu ce za ta saita LocalOS ta kuma yi aikin. Kai za ka ba mu izinin shiga asusun da ake buƙata, ka tabbatar da bayanan kasuwancinka, sannan ka amince da abin da muka shirya. Za ka iya gwada samfurin a kowane lokaci."],
    ["Me zai faru bayan na aika buƙata?", "Za mu tuntube ka mu fahimci abin da kake buƙata, sannan mu ba da shawarar aikin da za mu yi. Bayan mun amince da kuɗin aikin, za mu taimaka maka ka ba mu izini mu fara. Aika buƙata kyauta ne."],
    ["Waɗanne asusu za ku buƙaci izinin shiga?", "Ya danganta da hidimar da ka zaɓa. Za mu nuna maka asusun da za ka haɗa da yadda za ka ba ƙungiyarmu izini. Ba a buƙatar izini kafin ka aika buƙata."],
    ["Kuna wallafawa da aika saƙonni a madadina?", "Mu ne muke shirya abubuwan da za a wallafa kuma mu buga su. Sai mun nemi amincewarka kafin mu wallafa, mu aika tayin haɗin gwiwa ko mu gyara bayanan kasuwancinka."],
    ["Nawa ne kuɗin?", "Za ka ga kuɗin rajista a shafin farashi. Za mu amince da kuɗin aikin ƙungiyarmu kafin mu fara. Kuɗin haɗin gwiwa da masu ƙirƙirar abun ciki da na tallan haɗin gwiwa ana tattauna su dabam."],
  ],
  hy: [
    ["Պե՞տք է սովորեմ օգտվել LocalOS-ից։", "Մեր թիմը կարգավորում է LocalOS-ը և կատարում աշխատանքը։ Դուք տալիս եք անհրաժեշտ մուտքի իրավունքները, հաստատում բիզնեսի տվյալներն ու հաստատում պատրաստված նյութերը։ Ցանկության դեպքում կարող եք փորձել ցուցադրական տարբերակը։"],
    ["Ի՞նչ կլինի հայտը ուղարկելուց հետո։", "Կկապվենք ձեզ հետ, կճշտենք՝ ինչ է պետք անել, և կառաջարկենք աշխատանքների ցանկ։ Գինը համաձայնեցնելուց հետո կօգնենք տրամադրել մուտքի իրավունքները և կսկսենք աշխատանքը։ Հայտ ուղարկելն անվճար է։"],
    ["Ո՞ր հաշիվներին է պետք մուտք ունենալ։", "Դա կախված է ընտրված ծառայությունից։ Կասենք՝ որ հաշիվները միացնել և ինչպես մուտքի իրավունք տալ մեր թիմին։ Հայտ ուղարկելիս մուտքի իրավունք տալ պետք չէ։"],
    ["Իմ անունի՞ց եք հրապարակում և հաղորդագրություններ ուղարկում։", "Մենք ենք պատրաստում և հրապարակում նյութերը։ Հրապարակումները, համագործակցության առաջարկներն ու բիզնեսի քարտերում փոփոխությունները նախ համաձայնեցնում ենք ձեզ հետ։"],
    ["Որքա՞ն արժե։", "Բաժանորդագրության փաթեթները նշված են գների էջում։ Թիմի աշխատանքի արժեքը համաձայնեցնում ենք նախապես։ Բովանդակություն ստեղծողների հետ համագործակցության և համատեղ ակցիաների ծախսերը քննարկում ենք առանձին։"],
  ],
  th: [
    ["ต้องเรียนรู้วิธีใช้ LocalOS เองไหม?", "ทีมของเราตั้งค่า LocalOS และดูแลงานให้ คุณเพียงให้สิทธิ์เข้าถึงบัญชีที่จำเป็น ยืนยันข้อมูลธุรกิจ และอนุมัติเนื้อหา ลองใช้เวอร์ชันสาธิตได้ทุกเมื่อ"],
    ["หลังส่งคำขอแล้วจะเกิดอะไรขึ้น?", "ทีมงานจะติดต่อไปเพื่อคุยว่าคุณต้องการอะไรและเสนอขอบเขตงาน เมื่อตกลงค่าใช้จ่ายแล้ว เราจะช่วยตั้งค่าสิทธิ์เข้าถึงและเริ่มงาน การส่งคำขอไม่มีค่าใช้จ่าย"],
    ["ต้องให้สิทธิ์เข้าถึงบัญชีไหนบ้าง?", "ขึ้นอยู่กับบริการที่เลือก เราจะบอกว่าต้องเชื่อมบัญชีใดและให้สิทธิ์แก่ทีมงานอย่างไร ตอนส่งคำขอยังไม่ต้องให้สิทธิ์"],
    ["ทีมงานจะโพสต์และส่งข้อความแทนฉันไหม?", "เราช่วยเตรียมและเผยแพร่เนื้อหา โดยจะให้คุณอนุมัติโพสต์ ข้อเสนอความร่วมมือ และการแก้ไขข้อมูลธุรกิจก่อนดำเนินการ"],
    ["ราคาเท่าไร?", "ดูแพ็กเกจสมาชิกได้ที่หน้าราคา เราจะตกลงค่าทำงานของทีมกับคุณก่อนเริ่ม ส่วนค่าร่วมงานกับครีเอเตอร์และค่าโปรโมชันร่วมกันจะคุยแยกต่างหาก"],
  ],
};
