import type { Language } from '@/i18n/LanguageContext.logic';

type ArticleActionCopy = {
  mapsTitle: string;
  mapsDescription: string;
  servicesTitle: string;
  servicesDescription: string;
  reviewsTitle: string;
  reviewsDescription: string;
  label: string;
};

export const articleActionCopy: Record<Language, ArticleActionCopy> = {
  ru: {
    mapsTitle: "Проверьте карточку на картах",
    mapsDescription: "LocalOS поможет сравнить карточку с конкурентами и подскажет, что проверить в услугах, ценах и отзывах.",
    servicesTitle: "Найдите повторы в прайсе",
    servicesDescription: "LocalOS предложит, какие услуги объединить. Проверьте варианты и цены перед применением.",
    reviewsTitle: "Подготовьте ответ на отзыв",
    reviewsDescription: "LocalOS предложит черновик ответа. Проверьте детали и решите, что опубликовать.",
    label: "Как это работает",
  },
  en: {
    mapsTitle: "Check your map listing",
    mapsDescription: "Compare your listing with nearby competitors and see what to check in your services, prices and reviews.",
    servicesTitle: "Find duplicate services",
    servicesDescription: "LocalOS suggests which services you could merge. Review the options and prices before applying changes.",
    reviewsTitle: "Draft a reply to a review",
    reviewsDescription: "LocalOS drafts a reply. Check the details and decide what to publish.",
    label: "See how it works",
  },
  es: {
    mapsTitle: "Revisa tu ficha en mapas",
    mapsDescription: "Compara tu ficha con las de los negocios cercanos y descubre qué revisar en tus servicios, precios y reseñas.",
    servicesTitle: "Encuentra servicios duplicados",
    servicesDescription: "LocalOS te propone qué servicios puedes agrupar. Revisa las opciones y los precios antes de guardar los cambios.",
    reviewsTitle: "Prepara una respuesta a una reseña",
    reviewsDescription: "LocalOS redacta un borrador. Revisa los detalles y decide qué publicar.",
    label: "Cómo funciona",
  },
  fr: {
    mapsTitle: "Vérifiez votre fiche sur les cartes",
    mapsDescription: "Comparez votre fiche à celles des établissements voisins et repérez les services, tarifs et avis à vérifier.",
    servicesTitle: "Repérez les prestations en double",
    servicesDescription: "LocalOS suggère des prestations à regrouper. Vérifiez les variantes et les tarifs avant d’appliquer les changements.",
    reviewsTitle: "Préparez une réponse à un avis",
    reviewsDescription: "LocalOS rédige un brouillon. Vérifiez les détails et choisissez ce que vous souhaitez publier.",
    label: "Voir comment ça marche",
  },
  de: {
    mapsTitle: "Prüfen Sie Ihren Karteneintrag",
    mapsDescription: "Vergleichen Sie Ihren Eintrag mit denen in der Umgebung und sehen Sie, welche Leistungen, Preise und Bewertungen Sie prüfen sollten.",
    servicesTitle: "Finden Sie doppelte Leistungen",
    servicesDescription: "LocalOS schlägt Leistungen vor, die Sie zusammenführen könnten. Prüfen Sie Varianten und Preise vor dem Speichern.",
    reviewsTitle: "Entwerfen Sie eine Antwort auf eine Bewertung",
    reviewsDescription: "LocalOS erstellt einen Entwurf. Prüfen Sie die Details und entscheiden Sie, was Sie veröffentlichen.",
    label: "So funktioniert es",
  },
  kk: {
    mapsTitle: "Картадағы карточкаңызды тексеріңіз",
    mapsDescription: "Карточкаңызды маңайдағы бәсекелестермен салыстырып, қызметтерден, бағалардан және пікірлерден нені тексеру керегін біліңіз.",
    servicesTitle: "Қайталанатын қызметтерді табыңыз",
    servicesDescription: "LocalOS қай қызметтерді біріктіруге болатынын ұсынады. Өзгерістерді енгізбес бұрын нұсқалар мен бағаларды тексеріңіз.",
    reviewsTitle: "Пікірге жауап дайындаңыз",
    reviewsDescription: "LocalOS жауаптың жобасын дайындайды. Мәліметтерді тексеріп, не жариялайтыныңызды шешіңіз.",
    label: "Қалай жұмыс істейді",
  },
  tr: {
    mapsTitle: "Harita kaydınızı kontrol edin",
    mapsDescription: "Kaydınızı yakındaki rakiplerle karşılaştırın. Hizmetlerde, fiyatlarda ve yorumlarda neleri kontrol edeceğinizi görün.",
    servicesTitle: "Tekrarlanan hizmetleri bulun",
    servicesDescription: "LocalOS birleştirebileceğiniz hizmetleri önerir. Değişiklikleri uygulamadan önce seçenekleri ve fiyatları kontrol edin.",
    reviewsTitle: "Yoruma yanıt hazırlayın",
    reviewsDescription: "LocalOS bir yanıt taslağı hazırlar. Ayrıntıları kontrol edip neyi yayınlayacağınıza karar verin.",
    label: "Nasıl çalışır?",
  },
  el: {
    mapsTitle: "Ελέγξτε την καταχώρισή σας στους χάρτες",
    mapsDescription: "Συγκρίνετε την καταχώρισή σας με κοντινούς ανταγωνιστές και δείτε τι να ελέγξετε στις υπηρεσίες, τις τιμές και τις κριτικές.",
    servicesTitle: "Βρείτε διπλές υπηρεσίες",
    servicesDescription: "Το LocalOS προτείνει υπηρεσίες που μπορούν να συγχωνευτούν. Ελέγξτε τις επιλογές και τις τιμές πριν εφαρμόσετε αλλαγές.",
    reviewsTitle: "Ετοιμάστε απάντηση σε κριτική",
    reviewsDescription: "Το LocalOS ετοιμάζει προσχέδιο. Ελέγξτε τις λεπτομέρειες και αποφασίστε τι θα δημοσιεύσετε.",
    label: "Δείτε πώς λειτουργεί",
  },
  ar: {
    mapsTitle: "راجع ظهور نشاطك على الخرائط",
    mapsDescription: "قارن ملف نشاطك بملفات المنافسين القريبين واعرف ما يستحق المراجعة في الخدمات والأسعار والتقييمات.",
    servicesTitle: "اعثر على الخدمات المكرّرة",
    servicesDescription: "يقترح LocalOS الخدمات التي يمكنك دمجها. راجع الخيارات والأسعار قبل تطبيق التغييرات.",
    reviewsTitle: "جهّز ردًا على مراجعة",
    reviewsDescription: "يكتب LocalOS مسودة الرد. راجع التفاصيل وقرّر ما تريد نشره.",
    label: "كيف يعمل؟",
  },
  ha: {
    mapsTitle: "Duba shafin kasuwancinka a taswira",
    mapsDescription: "Kwatanta shafinka da na masu kasuwanci a kusa. Duba abin da ya kamata ka bincika a hidimomi, farashi da sharhi.",
    servicesTitle: "Nemo hidimomin da suka maimaitu",
    servicesDescription: "LocalOS yana ba da shawarar hidimomin da za ka iya haɗawa. Duba zaɓuɓɓuka da farashi kafin ka aiwatar da canje-canje.",
    reviewsTitle: "Shirya amsa ga sharhi",
    reviewsDescription: "LocalOS yana shirya daftarin amsa. Duba bayanan ka yanke shawarar abin da za ka wallafa.",
    label: "Duba yadda yake aiki",
  },
  hy: {
    mapsTitle: "Ստուգեք ձեր ընկերության էջը քարտեզներում",
    mapsDescription: "Համեմատեք ձեր էջը մոտակա մրցակիցների էջերի հետ և տեսեք՝ ինչ ստուգել ծառայությունների, գների ու կարծիքների մեջ։",
    servicesTitle: "Գտեք կրկնվող ծառայությունները",
    servicesDescription: "LocalOS-ն առաջարկում է, թե որ ծառայությունները կարելի է միավորել։ Ստուգեք տարբերակներն ու գները՝ փոփոխությունները կիրառելուց առաջ։",
    reviewsTitle: "Պատրաստեք կարծիքի պատասխանը",
    reviewsDescription: "LocalOS-ը կազմում է պատասխանի սևագիրը։ Ստուգեք մանրամասները և որոշեք՝ ինչ հրապարակել։",
    label: "Տեսեք՝ ինչպես է աշխատում",
  },
  th: {
    mapsTitle: "ตรวจโปรไฟล์ธุรกิจบนแผนที่",
    mapsDescription: "เปรียบเทียบโปรไฟล์กับร้านใกล้เคียง แล้วดูว่าควรตรวจอะไรในรายการบริการ ราคา และรีวิว",
    servicesTitle: "ค้นหาบริการที่ซ้ำกัน",
    servicesDescription: "LocalOS แนะนำว่าบริการใดรวมกันได้ ตรวจตัวเลือกและราคาก่อนใช้การแก้ไข",
    reviewsTitle: "ร่างคำตอบให้รีวิว",
    reviewsDescription: "LocalOS ร่างคำตอบให้ ตรวจรายละเอียดแล้วเลือกว่าจะเผยแพร่อะไร",
    label: "ดูวิธีการทำงาน",
  },
};
