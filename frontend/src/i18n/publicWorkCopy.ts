import type { Language } from "./LanguageContext.logic";

type Step = { title: string; text: string };
type WorkCopy = { eyebrow: string; heading: string; intro: string; steps: Step[] };

const work = (eyebrow: string, heading: string, intro: string, steps: readonly (readonly [string, string])[]): WorkCopy => ({
  eyebrow, heading, intro, steps: steps.map(([title, text]) => ({ title, text })),
});

export const publicWorkCopy: Record<Exclude<Language, "ru" | "en">, WorkCopy> = {
  es: work("Primeros pasos", "Cómo empezamos", "Cuéntanos sobre tu negocio y facilita los accesos necesarios. Nos encargamos de la promoción y te mostramos los resultados.", [
    ["Envía una solicitud", "Una persona del equipo te preguntará qué quieres promocionar y te propondrá el alcance y el precio."],
    ["Facilita el acceso", "Te ayudamos a conectar las cuentas. Preparamos los materiales y los revisamos contigo."],
    ["Lanzamos tras tu aprobación", "Apruebas los materiales y las condiciones. Después publicamos los cambios, enviamos la propuesta o lanzamos la promoción acordada."],
    ["Consulta los informes", "Te mostramos los cambios y las respuestas recibidas. Hablamos de los próximos pasos."],
  ]),
  fr: work("Premiers pas", "Comment démarrer", "Présentez-nous votre activité et donnez-nous les accès nécessaires. Nous nous chargeons de la promotion et vous présentons les résultats.", [
    ["Envoyez une demande", "Un membre de l’équipe précise vos besoins et vous propose un périmètre et un prix."],
    ["Donnez les accès", "Nous vous aidons à connecter vos comptes, préparons les contenus et les validons avec vous."],
    ["Lancement après validation", "Vous validez les contenus et les conditions. Nous publions ensuite les changements, envoyons la proposition ou lançons l’offre convenue."],
    ["Consultez les rapports", "Nous vous montrons les changements et les retours obtenus, puis discutons de la suite."],
  ]),
  de: work("Erste Schritte", "So starten wir", "Sie stellen uns Ihr Unternehmen vor und geben die nötigen Zugänge frei. Wir kümmern uns um die Vermarktung und zeigen Ihnen die Ergebnisse.", [
    ["Anfrage senden", "Unser Team klärt Ihr Ziel und schlägt Leistungen und einen Preis vor."],
    ["Zugänge freigeben", "Wir helfen beim Verbinden Ihrer Konten und stimmen die vorbereiteten Materialien mit Ihnen ab."],
    ["Start nach Freigabe", "Sie bestätigen die Materialien und Bedingungen. Danach veröffentlichen wir Änderungen, versenden das Angebot oder starten die vereinbarte Aktion."],
    ["Berichte erhalten", "Sie sehen, was geändert wurde und welche Rückmeldungen eingegangen sind. Gemeinsam besprechen wir die nächsten Schritte."],
  ]),
  el: work("Πρώτα βήματα", "Πώς ξεκινάμε", "Μας παρουσιάζετε την επιχείρησή σας και παρέχετε την απαραίτητη πρόσβαση. Αναλαμβάνουμε την προώθηση και σας δείχνουμε τα αποτελέσματα.", [
    ["Στείλτε αίτημα", "Η ομάδα μας διευκρινίζει τον στόχο σας και προτείνει εργασίες και κόστος."],
    ["Δώστε πρόσβαση", "Σας βοηθάμε να συνδέσετε τους λογαριασμούς σας. Ετοιμάζουμε το υλικό και το συζητάμε μαζί σας."],
    ["Έναρξη μετά την έγκριση", "Εγκρίνετε το υλικό και τους όρους. Έπειτα δημοσιεύουμε τις αλλαγές, στέλνουμε την πρόταση ή ξεκινάμε τη συμφωνημένη προσφορά."],
    ["Λάβετε αναφορές", "Βλέπετε τι άλλαξε και ποιες απαντήσεις λάβαμε. Συζητάμε τα επόμενα βήματα."],
  ]),
  th: work("เริ่มต้นใช้งาน", "เราเริ่มงานอย่างไร", "บอกเราเกี่ยวกับธุรกิจและให้สิทธิ์เข้าถึงที่จำเป็น เราจะดูแลการโปรโมตและแจ้งผลให้คุณทราบ", [
    ["ส่งคำขอ", "ทีมงานจะสอบถามสิ่งที่คุณต้องการโปรโมต แล้วเสนอขอบเขตงานและราคา"],
    ["ให้สิทธิ์เข้าถึง", "เราช่วยเชื่อมต่อบัญชี เตรียมเนื้อหา และส่งให้คุณตรวจสอบ"],
    ["เริ่มหลังอนุมัติ", "เมื่อคุณอนุมัติเนื้อหาและเงื่อนไข เราจะเผยแพร่การเปลี่ยนแปลง ส่งข้อเสนอ หรือเปิดโปรโมชันตามที่ตกลงกัน"],
    ["ดูรายงาน", "ดูสิ่งที่เราเปลี่ยนและการตอบรับที่ได้รับ แล้วคุยกันว่าจะทำอะไรต่อไป"],
  ]),
  ar: work("الخطوات الأولى", "كيف نبدأ العمل", "أخبرنا عن نشاطك وامنحنا صلاحيات الوصول اللازمة. نتولى الترويج ونعرض عليك النتائج.", [
    ["أرسل طلبًا", "يسألك فريقنا عمّا تريد الترويج له ويقترح نطاق العمل والتكلفة."],
    ["امنح صلاحية الوصول", "نساعدك على ربط حساباتك، ونعدّ المواد ونراجعها معك."],
    ["نبدأ بعد موافقتك", "توافق على المواد والشروط. بعد ذلك ننشر التغييرات أو نرسل العرض أو نطلق الحملة المتفق عليها."],
    ["اطّلع على التقارير", "نطلعك على التغييرات والردود التي تلقيناها، ونناقش معك الخطوات التالية."],
  ]),
  ha: work("Matakan farko", "Yadda muke farawa", "Faɗa mana game da kasuwancinka kuma ka ba mu damar da ake bukata. Za mu kula da tallatawa mu nuna maka sakamakon.", [
    ["Aika buƙata", "Tawagarmu za ta tambaye ka abin da kake son tallatawa, ta kuma ba da shawarar aikin da farashinsa."],
    ["Ba da damar shiga", "Za mu taimaka wajen haɗa asusunka, mu shirya kayan talla mu duba su tare da kai."],
    ["Mu fara bayan amincewarka", "Ka amince da kayan da sharuɗɗan. Sannan mu wallafa canje-canje, mu aika tayin ko mu ƙaddamar da tallan da aka amince da shi."],
    ["Karɓi rahotanni", "Za mu nuna maka canje-canjen da martanin da aka samu, sannan mu tattauna matakan gaba."],
  ]),
  tr: work("İlk adımlar", "Nasıl başlıyoruz", "İşletmenizi anlatın ve gerekli erişimleri sağlayın. Tanıtım çalışmalarını yürütür, sonuçları size gösteririz.", [
    ["Başvuru gönderin", "Ekibimiz neyi tanıtmak istediğinizi öğrenir, iş kapsamını ve fiyatı önerir."],
    ["Erişim sağlayın", "Hesaplarınızı bağlamanıza yardımcı olur, içerikleri hazırlar ve sizinle gözden geçiririz."],
    ["Onaydan sonra yayına alırız", "İçerikleri ve koşulları onaylarsınız. Ardından değişiklikleri yayımlar, teklifi gönderir veya kararlaştırılan kampanyayı başlatırız."],
    ["Raporları inceleyin", "Nelerin değiştiğini ve alınan yanıtları gösteririz. Sonraki adımları birlikte konuşuruz."],
  ]),
  hy: work("Առաջին քայլերը", "Ինչպես ենք սկսում", "Ներկայացնում եք ձեր բիզնեսը և տրամադրում անհրաժեշտ հասանելիությունը։ Մենք զբաղվում ենք առաջխաղացմամբ և ցույց տալիս արդյունքները։", [
    ["Ուղարկեք հայտ", "Մեր թիմը կճշտի ձեր նպատակը և կառաջարկի աշխատանքների ծավալն ու արժեքը։"],
    ["Տրամադրեք հասանելիություն", "Կօգնենք միացնել հաշիվները, կպատրաստենք նյութերը և կհամաձայնեցնենք ձեզ հետ։"],
    ["Սկսում ենք հաստատումից հետո", "Հաստատում եք նյութերն ու պայմանները։ Այնուհետև հրապարակում ենք փոփոխությունները, ուղարկում առաջարկը կամ մեկնարկում համաձայնեցված ակցիան։"],
    ["Ստացեք հաշվետվություններ", "Ցույց ենք տալիս փոփոխություններն ու ստացված արձագանքները և քննարկում հաջորդ քայլերը։"],
  ]),
  kk: work("Алғашқы қадамдар", "Жұмысты қалай бастаймыз", "Бизнесіңіз туралы айтып, қажетті қолжетімділікті бересіз. Біз ілгерілетумен айналысып, нәтижесін көрсетеміз.", [
    ["Өтінім жіберіңіз", "Менеджер мақсатыңызды нақтылап, жұмыс көлемі мен бағасын ұсынады."],
    ["Қолжетімділік беріңіз", "Аккаунттарды қосуға көмектесеміз. Материалдарды дайындап, сізбен келісеміз."],
    ["Мақұлдағаннан кейін іске қосамыз", "Материалдар мен шарттарды бекітесіз. Содан кейін өзгерістерді жариялаймыз, ұсынысты жібереміз немесе келісілген акцияны бастаймыз."],
    ["Есептерді қарап отырыңыз", "Не өзгергенін және қандай жауаптар келгенін көрсетеміз. Келесі қадамдарды бірге талқылаймыз."],
  ]),
};
