import type { Language } from "./LanguageContext.logic";

type Entry = readonly [question: string, answer: string];
type PartnersFaq = readonly [Entry, Entry, Entry, Entry, Entry];

export const publicPartnersFaq: Record<Exclude<Language, "ru" | "en">, PartnersFaq> = {
  es: [
    ["¿Qué aporta y qué recibe cada negocio?", "Cada negocio presenta la oferta del otro a sus clientes. Por ejemplo, una cafetería anuncia una clase con descuento y el estudio invita a sus alumnos a tomar algo después de entrenar."],
    ["¿Cómo funciona una promoción conjunta?", "Acordamos qué reciben los clientes, cómo se enteran y cómo canjean la oferta. Por ejemplo, quien visite la cafetería puede decir una palabra clave al reservar una clase. La promoción empieza cuando ambos negocios dan su aprobación."],
    ["¿Cómo medimos la respuesta?", "Elige con tu socio cómo vais a medirla antes de empezar. Podéis usar un enlace, una palabra clave o una pregunta al reservar. Contad por separado las consultas y reservas que vengan de la promoción."],
    ["¿El socio tiene que estar al lado?", "Buscamos negocios cuyos servicios se complementen y a los que tus clientes puedan llegar con facilidad. Acordamos contigo qué tipos de negocios buscar y a qué distancia."],
    ["¿Qué pasa si un negocio rechaza la propuesta?", "Podemos buscar otro socio o revisar las condiciones. La colaboración empieza cuando ambos negocios llegan a un acuerdo."],
  ],
  fr: [
    ["Qu’apporte et que reçoit chaque partenaire ?", "Chaque entreprise présente l’offre de l’autre à ses clients. Un café peut annoncer une réduction sur un cours. En retour, le studio peut inviter ses élèves à prendre un café après leur séance."],
    ["Comment fonctionne une offre commune ?", "Nous convenons de ce que les clients recevront, de la façon dont ils découvriront l’offre et des modalités pour en profiter. Par exemple, un client du café peut donner un mot-clé en réservant un cours. L’offre démarre après l’accord des deux partenaires."],
    ["Comment mesurer les retombées ?", "Choisissez avec votre partenaire une méthode avant de lancer l’offre. Vous pouvez utiliser un lien dédié, un mot-clé ou une question à la réservation. Comptez à part les demandes et les réservations liées à l’offre."],
    ["Le partenaire doit-il être juste à côté ?", "Nous cherchons des établissements dont les services se complètent et qui restent faciles d’accès pour vos clients. Nous choisissons avec vous les activités à cibler et le périmètre de recherche."],
    ["Que se passe-t-il si une entreprise décline ?", "Nous pouvons chercher un autre partenaire ou revoir les conditions. La collaboration commence une fois les deux entreprises d’accord."],
  ],
  de: [
    ["Was bringt jeder Partner ein und was bekommt er dafür?", "Jeder Betrieb macht seine Kundschaft auf das Angebot des anderen aufmerksam. Ein Café kann etwa auf einen vergünstigten Kurs hinweisen. Das Studio lädt im Gegenzug dazu ein, nach dem Training auf einen Kaffee vorbeizukommen."],
    ["Wie läuft eine gemeinsame Aktion ab?", "Wir vereinbaren, was Kunden bekommen, wie sie davon erfahren und wie sie das Angebot einlösen. Ein Gast des Cafés könnte etwa bei der Kursbuchung ein Codewort nennen. Die Aktion startet nach Freigabe durch beide Betriebe."],
    ["Wie messen wir die Resonanz?", "Legen Sie vor dem Start mit Ihrem Partner fest, wie Sie Rückmeldungen erfassen. Dafür eignen sich ein eigener Link, ein Codewort oder eine Frage bei der Buchung. Erfassen Sie Anfragen und Buchungen aus der Aktion getrennt."],
    ["Muss der Partner direkt nebenan sein?", "Wir suchen Betriebe mit ergänzenden Leistungen, die Ihre Kunden gut erreichen können. Welche Branchen und welcher Umkreis infrage kommen, stimmen wir mit Ihnen ab."],
    ["Was passiert, wenn ein Betrieb ablehnt?", "Wir können einen anderen Partner vorschlagen oder die Bedingungen anpassen. Die Zusammenarbeit beginnt, wenn beide Betriebe zugestimmt haben."],
  ],
  kk: [
    ["Әр серіктес не ұсынады және не алады?", "Әр бизнес өз клиенттеріне серіктесінің ұсынысын таныстырады. Мысалы, кофехана қонақтарына студиядағы сабаққа жеңілдік туралы айтады, ал студия жаттығудан кейін сол кофеханаға баруды ұсынады."],
    ["Бірлескен акция қалай өтеді?", "Клиенттің не алатынын, ұсыныс туралы қайдан білетінін және оны қалай пайдаланатынын келісеміз. Мысалы, кофехана қонағы студияға жазылғанда код сөзді айта алады. Акцияны екі тарап мақұлдағаннан кейін бастаймыз."],
    ["Акцияның нәтижесін қалай есептейміз?", "Бастамай тұрып серіктесіңізбен есептеу тәсілін таңдаңыз. Арнайы сілтемені, код сөзді немесе жазылу кезінде қойылатын сұрақты қолдануға болады. Акциядан түскен өтінімдер мен жазылуларды бөлек санаңыз."],
    ["Серіктес міндетті түрде көрші болуы керек пе?", "Қызметтеріңіз бірін-бірі толықтырса және клиенттерге екі жерге де бару ыңғайлы болса, бірге жұмыс істеуге болады. Қандай бизнес іздейтінімізді және қанша қашықтықты қарайтынымызды келісеміз."],
    ["Бизнес ұсыныстан бас тартса не болады?", "Басқа серіктес ұсынамыз немесе шарттарды қайта қараймыз. Бірлескен жұмыс екі тарап келіскен соң басталады."],
  ],
  tr: [
    ["Her işletme ne sunar, karşılığında ne alır?", "Her işletme diğerinin teklifini kendi müşterilerine duyurur. Örneğin kafe, bir stüdyonun indirimli dersini tanıtır. Stüdyo da müşterilerine antrenmandan sonra o kafeye uğramalarını önerir."],
    ["Ortak kampanya nasıl işler?", "Müşterilerin ne kazanacağını, teklifi nereden duyacağını ve nasıl kullanacağını birlikte belirleriz. Örneğin kafe müşterisi, ders rezervasyonu yaparken bir kod sözcüğü söyleyebilir. Kampanya iki tarafın onayıyla başlar."],
    ["Kampanyadan gelen talepleri nasıl ölçeriz?", "Başlamadan önce iş ortağınızla bir takip yöntemi seçin. Özel bağlantı, kod sözcüğü veya rezervasyonda sorulan bir soru kullanabilirsiniz. Kampanyadan gelen talepleri ve rezervasyonları ayrı ayrı sayın."],
    ["İş ortağının hemen yanınızda olması gerekiyor mu?", "Hizmetleri sizinkini tamamlayan ve müşterilerinizin kolayca ulaşabileceği işletmeleri arıyoruz. Hangi sektörlere ve ne kadar uzağa bakacağımızı birlikte belirliyoruz."],
    ["Bir işletme teklifi reddederse ne olur?", "Başka bir iş ortağı önerebilir veya koşulları gözden geçirebiliriz. İş birliği iki taraf anlaştığında başlar."],
  ],
  el: [
    ["Τι προσφέρει και τι κερδίζει κάθε συνεργάτης;", "Κάθε επιχείρηση συστήνει στους πελάτες της την προσφορά της άλλης. Ένα καφέ μπορεί να ενημερώνει για έκπτωση σε ένα μάθημα και το στούντιο να προτείνει στους πελάτες του να περάσουν από το καφέ μετά την προπόνηση."],
    ["Πώς λειτουργεί μια κοινή προσφορά;", "Συμφωνούμε τι θα πάρουν οι πελάτες, πώς θα μάθουν για την προσφορά και πώς θα τη χρησιμοποιήσουν. Για παράδειγμα, ένας πελάτης του καφέ μπορεί να αναφέρει μια λέξη-κωδικό όταν κλείνει μάθημα. Η προσφορά ξεκινά μόλις συμφωνήσουν και οι δύο πλευρές."],
    ["Πώς μετράμε την ανταπόκριση;", "Πριν ξεκινήσετε, συμφωνήστε με τον συνεργάτη σας πώς θα την καταγράφετε. Μπορείτε να χρησιμοποιήσετε ειδικό σύνδεσμο, λέξη-κωδικό ή ερώτηση κατά την κράτηση. Μετρήστε χωριστά τα αιτήματα και τις κρατήσεις που έφερε η προσφορά."],
    ["Πρέπει ο συνεργάτης να είναι ακριβώς δίπλα;", "Ψάχνουμε επιχειρήσεις με συμπληρωματικές υπηρεσίες που είναι εύκολα προσβάσιμες στους πελάτες σας. Συμφωνούμε μαζί σας ποιους κλάδους και ποιες περιοχές θα εξετάσουμε."],
    ["Τι γίνεται αν μια επιχείρηση αρνηθεί;", "Μπορούμε να προτείνουμε άλλον συνεργάτη ή να αλλάξουμε τους όρους. Η συνεργασία ξεκινά όταν συμφωνήσουν και οι δύο πλευρές."],
  ],
  ar: [
    ["ماذا يقدّم كل شريك وماذا يحصل عليه؟", "يعرّف كل نشاط عملاءه بعرض النشاط الآخر. مثلًا، يخبر المقهى زوّاره بخصم على حصة تدريبية، ويقترح الاستوديو على عملائه زيارة المقهى بعد التمرين."],
    ["كيف يعمل العرض المشترك؟", "نتفق على ما سيحصل عليه العملاء وكيف سيعرفون بالعرض ويستفيدون منه. مثلًا، يمكن لضيف المقهى ذكر كلمة رمزية عند حجز حصة في الاستوديو. يبدأ العرض بعد موافقة الطرفين."],
    ["كيف نقيس الاستجابة للعرض؟", "اتفق مع شريكك على طريقة المتابعة قبل الإطلاق. يمكن استخدام رابط مخصص أو كلمة رمزية أو سؤال عند الحجز. سجّل الاستفسارات والحجوزات الناتجة عن العرض كلًّا على حدة."],
    ["هل يجب أن يكون الشريك بجوار نشاطي؟", "نبحث عن أنشطة خدماتها تكمّل خدماتك ويسهل على عملائك الوصول إليها. نتفق معك على أنواع الأنشطة التي نبحث عنها والمسافة المناسبة."],
    ["ماذا لو رفض أحد الأنشطة العرض؟", "يمكننا اقتراح شريك آخر أو مراجعة الشروط. يبدأ التعاون بعد اتفاق الطرفين."],
  ],
  ha: [
    ["Me kowane abokin haɗin gwiwa zai bayar kuma me zai samu?", "Kowane kasuwanci yana sanar da kwastomominsa tayin ɗayan. Misali, gidan kofi zai iya gaya wa baƙi game da rangwamen horo, cibiyar horon kuma ta ba kwastomominta shawarar su je gidan kofin bayan motsa jiki."],
    ["Yaya tayin haɗin gwiwa yake aiki?", "Za mu amince da abin da kwastomomi za su samu, yadda za su ji labarin tayin da yadda za su amfana. Misali, baƙon gidan kofi zai iya faɗin kalmar da aka ware lokacin yin ajiyar horo. Sai bangarorin biyu sun amince kafin a fara."],
    ["Yaya za mu auna martanin kwastomomi?", "Ku zaɓi hanyar ƙidaya tare kafin ku fara. Za ku iya amfani da mahaɗi na musamman, kalmar da aka ware ko tambaya a lokacin yin ajiya. Ku ƙirga tambayoyi da ajiyar da aka yi ta tayin dabam-dabam."],
    ["Dole abokin haɗin gwiwa ya kasance maƙwabci?", "Muna neman kasuwancin da hidimominsu suke dacewa da naka kuma kwastomominka za su iya isa gare su cikin sauƙi. Za mu tattauna nau'in kasuwancin da za mu nema da nisan da ya dace."],
    ["Me zai faru idan kasuwanci ya ƙi tayin?", "Za mu iya ba da shawarar wani abokin haɗin gwiwa ko mu sake duba sharuɗɗan. Haɗin gwiwa zai fara idan bangarorin biyu sun yarda."],
  ],
  hy: [
    ["Ի՞նչ է տալիս և ստանում յուրաքանչյուր գործընկեր։", "Յուրաքանչյուր բիզնես իր հաճախորդներին պատմում է մյուսի առաջարկի մասին։ Օրինակ՝ սրճարանն այցելուներին տեղեկացնում է մարզման զեղչի մասին, իսկ ստուդիան հաճախորդներին առաջարկում է մարզումից հետո սուրճ խմել այդ սրճարանում։"],
    ["Ինչպե՞ս է աշխատում համատեղ առաջարկը։", "Պայմանավորվում ենք՝ ինչ կստանան հաճախորդները, որտեղ կիմանան առաջարկի մասին և ինչպես կօգտվեն դրանից։ Օրինակ՝ սրճարանի այցելուն կարող է մարզման գրանցվելիս ծածկաբառ ասել։ Առաջարկը գործարկում ենք երկու կողմի համաձայնությունից հետո։"],
    ["Ինչպե՞ս հաշվենք համատեղ առաջարկի արձագանքները։", "Մինչև գործարկումը գործընկերոջ հետ ընտրեք հաշվառման ձևը՝ առանձին հղում, ծածկաբառ կամ հարց ամրագրման պահին։ Առանձին հաշվեք առաջարկից ստացված հարցումներն ու ամրագրումները։"],
    ["Գործընկերը պարտադի՞ր պետք է կողքի բիզնեսը լինի։", "Փնտրում ենք բիզնեսներ, որոնց ծառայությունները լրացնում են ձերը և հասանելի են ձեր հաճախորդներին։ Միասին որոշում ենք՝ որ ոլորտներում և ինչ հեռավորության վրա փնտրել։"],
    ["Ի՞նչ կլինի, եթե բիզնեսը մերժի առաջարկը։", "Կարող ենք առաջարկել այլ գործընկեր կամ վերանայել պայմանները։ Համագործակցությունը սկսվում է, երբ երկու կողմն էլ համաձայնում են։"],
  ],
  th: [
    ["แต่ละธุรกิจให้และได้อะไรจากความร่วมมือ?", "แต่ละร้านช่วยแนะนำข้อเสนอของอีกร้านให้ลูกค้าของตัวเอง เช่น คาเฟ่บอกลูกค้าว่ามีส่วนลดค่าเรียนที่สตูดิโอ ส่วนสตูดิโอแนะนำให้ลูกค้าแวะดื่มกาแฟหลังออกกำลังกาย"],
    ["โปรโมชันร่วมกันทำงานอย่างไร?", "เราตกลงกันว่าลูกค้าจะได้อะไร จะรู้ข่าวจากไหน และใช้สิทธิ์อย่างไร เช่น ลูกค้าคาเฟ่อาจบอกรหัสตอนจองคลาส โปรโมชันเริ่มเมื่อทั้งสองฝ่ายตกลงกันแล้ว"],
    ["จะวัดผลตอบรับจากโปรโมชันร่วมกันอย่างไร?", "ตกลงวิธีติดตามกับพาร์ตเนอร์ก่อนเริ่ม เช่น ใช้ลิงก์เฉพาะ ให้ลูกค้าบอกรหัส หรือถามตอนจอง แยกนับจำนวนคนที่สอบถามและจำนวนคนที่จองจากโปรโมชันนี้"],
    ["พาร์ตเนอร์ต้องอยู่ติดกันไหม?", "เรามองหาธุรกิจที่มีบริการเสริมกันและลูกค้าเดินทางไปได้สะดวก แล้วคุยกันว่าจะมองหาธุรกิจประเภทไหนและในรัศมีเท่าไร"],
    ["ถ้าอีกธุรกิจปฏิเสธข้อเสนอล่ะ?", "เราเสนอพาร์ตเนอร์รายอื่นหรือปรับเงื่อนไขได้ ความร่วมมือเริ่มเมื่อทั้งสองฝ่ายตกลงกันแล้ว"],
  ],
};
