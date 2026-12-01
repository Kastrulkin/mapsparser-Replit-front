import type { Language } from "./LanguageContext.logic";

type Step = { title: string; text: string };
type ServiceStart = Record<"maps" | "bloggers" | "partners", Step>;

export const publicServiceStart: Record<Exclude<Language, "ru" | "en">, ServiceStart> = {
  es: {
    maps: { title: "Conectamos tu ficha", text: "Te ayudamos a dar acceso, revisamos la ficha y preparamos las primeras mejoras." },
    bloggers: { title: "Buscamos a los primeros creadores", text: "Concretamos la zona y el público, seleccionamos a los primeros creadores y proponemos un formato." },
    partners: { title: "Buscamos negocios de la zona", text: "Identificamos negocios que encajen y preparamos una propuesta de colaboración." },
  },
  fr: {
    maps: { title: "Nous connectons votre fiche", text: "Nous vous aidons à donner les accès, vérifions votre fiche et préparons les premières améliorations." },
    bloggers: { title: "Nous cherchons les premiers créateurs", text: "Nous précisons la zone et le public, puis sélectionnons des créateurs et proposons un format." },
    partners: { title: "Nous cherchons des partenaires à proximité", text: "Nous repérons les établissements qui conviennent et rédigeons une proposition de collaboration." },
  },
  de: {
    maps: { title: "Wir verbinden Ihren Karteneintrag", text: "Wir helfen Ihnen bei der Freigabe, prüfen Ihren Eintrag und bereiten erste Verbesserungen vor." },
    bloggers: { title: "Wir suchen passende Creator", text: "Wir klären Region und Zielgruppe, wählen erste Creator aus und schlagen ein Format vor." },
    partners: { title: "Wir suchen passende Betriebe in der Nähe", text: "Wir wählen geeignete Betriebe aus und bereiten einen Vorschlag für die Zusammenarbeit vor." },
  },
  kk: {
    maps: { title: "Картадағы парақшаңызды қосамыз", text: "Рұқсат беруге көмектесеміз, парақшаны тексеріп, алғашқы өзгерістерді дайындаймыз." },
    bloggers: { title: "Блогерлерді іздейміз", text: "Аудан мен аудиторияны нақтылап, алғашқы блогерлерді іріктейміз және жарнама түрін ұсынамыз." },
    partners: { title: "Маңайдан серіктес іздейміз", text: "Қандай бизнес лайық екенін анықтап, бірлесіп жұмыс істеу туралы ұсыныс дайындаймыз." },
  },
  tr: {
    maps: { title: "Harita profilinizi bağlıyoruz", text: "Erişim vermenize yardımcı oluyor, profilinizi inceliyor ve ilk iyileştirmeleri hazırlıyoruz." },
    bloggers: { title: "İçerik üreticisi aramaya başlıyoruz", text: "Bölgeyi ve hedef kitleyi netleştiriyor, uygun üreticileri seçiyor ve bir reklam biçimi öneriyoruz." },
    partners: { title: "Yakındaki uygun işletmeleri arıyoruz", text: "Hangi işletmelerin uygun olduğunu belirliyor ve iş birliği teklifi hazırlıyoruz." },
  },
  el: {
    maps: { title: "Συνδέουμε την καταχώρισή σας", text: "Σας βοηθάμε να μας δώσετε πρόσβαση, ελέγχουμε την καταχώριση και ετοιμάζουμε τις πρώτες βελτιώσεις." },
    bloggers: { title: "Ξεκινάμε την αναζήτηση δημιουργών", text: "Ορίζουμε την περιοχή και το κοινό, επιλέγουμε τους πρώτους δημιουργούς και προτείνουμε μορφή προβολής." },
    partners: { title: "Ψάχνουμε κατάλληλες επιχειρήσεις στην περιοχή", text: "Εντοπίζουμε επιχειρήσεις που ταιριάζουν και ετοιμάζουμε πρόταση συνεργασίας." },
  },
  ar: {
    maps: { title: "نربط صفحة نشاطك على الخرائط", text: "نساعدك في منحنا الإذن، ثم نراجع الصفحة ونعدّ أول مجموعة من التحسينات." },
    bloggers: { title: "نبدأ البحث عن صنّاع المحتوى", text: "نحدّد المنطقة والجمهور، ثم نختار مجموعة أولية من صنّاع المحتوى ونقترح شكل الإعلان." },
    partners: { title: "نبحث عن أنشطة مناسبة في منطقتك", text: "نحدّد الأنشطة التي تناسبك ونعدّ اقتراحًا للتعاون معها." },
  },
  ha: {
    maps: { title: "Muna haɗa shafin kasuwancinka a taswira", text: "Za mu taimaka maka ka ba mu izini, mu duba shafinka, mu shirya gyare-gyaren farko." },
    bloggers: { title: "Muna fara neman masu ƙirƙirar abun ciki", text: "Za mu tantance yankin da mutanen da kake son tallata wa, mu zaɓi mutanen farko, mu ba da shawarar irin tallar." },
    partners: { title: "Muna neman kasuwancin da suka dace a kusa", text: "Za mu zaɓi kasuwancin da suka dace mu shirya tayin haɗin gwiwa." },
  },
  hy: {
    maps: { title: "Միացնում ենք քարտեզում ձեր էջը", text: "Օգնում ենք տրամադրել մուտքի իրավունքը, ստուգում ենք էջը և պատրաստում առաջին փոփոխությունները։" },
    bloggers: { title: "Սկսում ենք բլոգերների որոնումը", text: "Ճշտում ենք տարածքն ու լսարանը, ընտրում առաջին բլոգերներին և առաջարկում գովազդի ձևաչափը։" },
    partners: { title: "Մոտակայքում հարմար գործընկերներ ենք փնտրում", text: "Որոշում ենք՝ որ ընկերություններն են համապատասխանում, և պատրաստում համագործակցության առաջարկ։" },
  },
  th: {
    maps: { title: "เชื่อมหน้าธุรกิจบนแผนที่", text: "เราช่วยตั้งค่าสิทธิ์เข้าถึง ตรวจหน้าธุรกิจ และเตรียมรายการปรับปรุงชุดแรก" },
    bloggers: { title: "เริ่มหาครีเอเตอร์", text: "เราคุยกันเรื่องพื้นที่และกลุ่มเป้าหมาย คัดครีเอเตอร์ชุดแรก และเสนอรูปแบบโฆษณา" },
    partners: { title: "หาธุรกิจใกล้เคียงที่เหมาะกับคุณ", text: "เราคัดธุรกิจที่เข้ากันและเตรียมข้อเสนอร่วมงาน" },
  },
};
