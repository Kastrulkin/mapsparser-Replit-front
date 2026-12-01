import type { Language } from "./LanguageContext.logic";

type Hero = readonly [eyebrow: string, title: string, description: string];
type ServiceHeroes = Record<"maps" | "bloggers" | "partners", Hero>;

export const publicServiceHero: Record<Exclude<Language, "ru" | "en">, ServiceHeroes> = {
  es: {
    maps: ["Visibilidad en mapas", "Ayuda a los clientes de tu zona a encontrar tu negocio", "Revisamos tu ficha, tus servicios, fotos y reseñas. Preparamos cambios para que los apruebes antes de publicarlos."],
    bloggers: ["Publicidad con creadores locales", "Da a conocer tu negocio a través de creadores de la zona", "Buscamos creadores cuyo público pueda visitar tu negocio y preparamos una propuesta de colaboración."],
    partners: ["Promociones con negocios vecinos", "Atrae clientes con recomendaciones de otros negocios de la zona", "Buscamos negocios con servicios que complementen los tuyos. Te ayudamos a proponer recomendaciones mutuas o una oferta conjunta."],
  },
  fr: {
    maps: ["Visibilité sur les cartes", "Aidez les clients du quartier à trouver votre établissement", "Nous vérifions votre fiche, vos services, vos photos et vos avis. Vous validez les modifications avant leur publication."],
    bloggers: ["Publicité avec des créateurs locaux", "Faites connaître votre établissement grâce aux créateurs du coin", "Nous cherchons des créateurs dont le public peut se rendre chez vous et préparons une proposition de collaboration."],
    partners: ["Offres avec les commerces voisins", "Attirez des clients grâce aux recommandations des entreprises du quartier", "Nous repérons des établissements aux services complémentaires. Nous vous aidons à leur proposer des recommandations mutuelles ou une offre commune."],
  },
  de: {
    maps: ["Sichtbarkeit in Kartendiensten", "Damit Kunden aus der Nähe Ihren Betrieb finden", "Wir prüfen Ihren Eintrag, Ihre Leistungen, Fotos und Bewertungen. Änderungen legen wir Ihnen vor der Veröffentlichung zur Freigabe vor."],
    bloggers: ["Werbung mit lokalen Creators", "Machen Sie Ihren Betrieb über lokale Creator bekannt", "Wir suchen Creator, deren Publikum Ihren Betrieb gut erreichen kann, und bereiten einen Vorschlag für die Zusammenarbeit vor."],
    partners: ["Aktionen mit Betrieben aus der Umgebung", "Gewinnen Sie Kunden über Empfehlungen aus der Nachbarschaft", "Wir suchen Betriebe mit ergänzenden Leistungen und helfen Ihnen, gegenseitige Empfehlungen oder eine gemeinsame Aktion vorzuschlagen."],
  },
  kk: {
    maps: ["Карталардағы жарнама", "Жақын маңдағы клиенттер бизнесіңізді картадан тапсын", "Картадағы парақшаңызды, қызметтерді, фотолар мен пікірлерді тексереміз. Өзгерістерді жарияламас бұрын сізбен келісеміз."],
    bloggers: ["Жергілікті блогерлер арқылы жарнама", "Бизнесіңізді жергілікті блогерлер арқылы танытыңыз", "Аудиториясына бизнесіңізге келу ыңғайлы блогерлерді тауып, бірлесіп жұмыс істеу туралы ұсыныс дайындаймыз."],
    partners: ["Көрші бизнестермен бірлескен акциялар", "Маңайдағы бизнестердің ұсынысы арқылы клиент тартыңыз", "Қызметі сіздікін толықтыратын бизнестерді іздейміз. Бір-біріңізді ұсынуға немесе бірге акция өткізуге көмектесеміз."],
  },
  tr: {
    maps: ["Haritalarda görünürlük", "Yakındaki müşteriler işletmenizi haritada bulsun", "Harita profilinizi, hizmetlerinizi, fotoğrafları ve yorumları inceliyoruz. Değişiklikleri yayına almadan önce onayınıza sunuyoruz."],
    bloggers: ["Yerel içerik üreticileriyle reklam", "İşletmenizi bölgedeki içerik üreticileriyle tanıtın", "Takipçileri işletmenize kolayca gelebilecek içerik üreticilerini buluyor ve iş birliği teklifi hazırlıyoruz."],
    partners: ["Yakındaki işletmelerle ortak kampanyalar", "Çevredeki işletmelerin tavsiyesiyle müşteri kazanın", "Hizmetleri sizinkini tamamlayan işletmeleri bulur, karşılıklı tavsiye veya ortak kampanya önermenize yardımcı oluruz."],
  },
  el: {
    maps: ["Προβολή στους χάρτες", "Βοηθήστε τους πελάτες της περιοχής να σας βρουν", "Ελέγχουμε την καταχώριση, τις υπηρεσίες, τις φωτογραφίες και τις κριτικές σας. Εγκρίνετε τις αλλαγές πριν δημοσιευτούν."],
    bloggers: ["Διαφήμιση με τοπικούς δημιουργούς", "Κάντε γνωστή την επιχείρησή σας μέσω δημιουργών της περιοχής", "Βρίσκουμε δημιουργούς που απευθύνονται σε άτομα που μπορούν να σας επισκεφθούν και ετοιμάζουμε πρόταση συνεργασίας."],
    partners: ["Προσφορές με επιχειρήσεις της περιοχής", "Προσελκύστε πελάτες μέσω συστάσεων από γειτονικές επιχειρήσεις", "Βρίσκουμε επιχειρήσεις με υπηρεσίες που συμπληρώνουν τις δικές σας και σας βοηθάμε να προτείνετε αμοιβαίες συστάσεις ή μια κοινή προσφορά."],
  },
  ar: {
    maps: ["الظهور على الخرائط", "ساعد العملاء القريبين على العثور على نشاطك", "نراجع صفحة نشاطك وخدماتك وصورك وتقييمات العملاء، ونعرض عليك التعديلات للموافقة عليها قبل النشر."],
    bloggers: ["الإعلان مع صنّاع محتوى محليين", "عرّف الناس بنشاطك عبر صنّاع المحتوى في منطقتك", "نبحث عن صنّاع محتوى يستطيع متابعوهم زيارة نشاطك، ونعدّ لك اقتراحًا للتعاون معهم."],
    partners: ["عروض مع الأنشطة المجاورة", "اجذب عملاء من خلال توصيات الأنشطة القريبة", "نبحث عن أنشطة تقدّم خدمات تكمّل خدماتك، ونساعدك في اقتراح تبادل التوصيات أو إطلاق عرض مشترك."],
  },
  ha: {
    maps: ["Tallata kasuwanci a taswira", "Taimaka wa kwastomomin yankinka su gano kasuwancinka", "Muna duba shafinka a taswira, hidimomi, hotuna da ra’ayoyin kwastomomi. Za ka amince da gyare-gyaren kafin mu wallafa su."],
    bloggers: ["Talla tare da masu ƙirƙirar abun ciki na yankinka", "Ka sanar da jama’a game da kasuwancinka ta hannun masu ƙirƙirar abun ciki na yankinka", "Muna neman masu ƙirƙirar abun ciki waɗanda mabiyansu za su iya ziyartar kasuwancinka. Sai mu shirya musu tayin haɗin gwiwa."],
    partners: ["Talla tare da kasuwancin da ke kusa", "Samu kwastomomi ta hanyar shawarwarin kasuwancin maƙwabta", "Muna neman kasuwancin da hidimominsu suka dace da naka. Za mu taimaka ka ba da shawarar tallata juna ko yin tayi tare."],
  },
  hy: {
    maps: ["Տեսանելիություն քարտեզներում", "Օգնեք մոտակայքում գտնվող հաճախորդներին գտնել ձեր բիզնեսը", "Ստուգում ենք ձեր էջը, ծառայությունները, լուսանկարներն ու կարծիքները։ Փոփոխությունները հրապարակելուց առաջ համաձայնեցնում ենք ձեզ հետ։"],
    bloggers: ["Գովազդ տեղական բլոգերների միջոցով", "Ձեր բիզնեսը ներկայացրեք տեղական բլոգերների միջոցով", "Գտնում ենք բլոգերների, որոնց հետևորդներին հարմար է այցելել ձեր բիզնես, և պատրաստում համագործակցության առաջարկ։"],
    partners: ["Համատեղ առաջարկներ հարևան բիզնեսների հետ", "Ներգրավեք հաճախորդներ մոտակա բիզնեսների խորհուրդներով", "Գտնում ենք ձեր ծառայությունները լրացնող բիզնեսներ և օգնում առաջարկել միմյանց խորհուրդ տալ կամ համատեղ առաջարկ գործարկել։"],
  },
  th: {
    maps: ["เพิ่มการมองเห็นบนแผนที่", "ให้ลูกค้าใกล้ ๆ ค้นเจอธุรกิจของคุณบนแผนที่", "เราตรวจหน้าธุรกิจ บริการ รูปภาพ และรีวิว แล้วส่งรายการแก้ไขให้คุณอนุมัติก่อนเผยแพร่"],
    bloggers: ["โปรโมตกับครีเอเตอร์ในพื้นที่", "ให้คนรู้จักธุรกิจของคุณผ่านครีเอเตอร์ในพื้นที่", "เราหาครีเอเตอร์ที่ผู้ติดตามเดินทางมาร้านคุณได้สะดวก แล้วช่วยเตรียมข้อเสนอร่วมงาน"],
    partners: ["ทำโปรโมชันกับธุรกิจใกล้เคียง", "หาลูกค้าใหม่ผ่านคำแนะนำจากธุรกิจในละแวกเดียวกัน", "เราหาธุรกิจที่มีบริการเสริมกัน แล้วช่วยเสนอให้แนะนำลูกค้าถึงกันหรือทำโปรโมชันร่วมกัน"],
  },
};
