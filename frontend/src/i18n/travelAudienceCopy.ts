import type { Language } from './LanguageContext.logic';

const topics = [
  'Турагент рискует отношениями с клиентом',
  'Турагент уточняет условия трансфера',
  'Непонятно, кто отвечает за проблему в поездке',
  'Изменение рейса ломает организацию трансфера',
  'Трансфер не подтверждён вовремя',
  'Риск опоздания или неявки водителя',
  'Нужен понятный порядок работы с групповыми поездками',
];

type Presentation = readonly [title: string, recommendation: string];
type TravelCopy = readonly [
  trust: Presentation, terms: Presentation, responsibility: Presentation, flight: Presentation,
  confirmation: Presentation, driver: Presentation, groups: Presentation,
];

const copy: Record<Exclude<Language, 'ru'>, TravelCopy> = {
  en: [
    ['Keeping a client’s trust when a trip goes wrong', 'Show how Riderra helps travel agents keep clients informed when a trip doesn’t go to plan.'],
    ['What agents need to book a transfer', 'Explain what information is needed for a quote and booking, and when the agent receives confirmation.'],
    ['Who handles problems during the trip?', 'Explain who stays in touch with the travel agent and traveler when something goes wrong.'],
    ['What happens to the transfer when a flight changes', 'Walk through what happens to the transfer if the flight is rescheduled or canceled.'],
    ['A transfer that hasn’t been confirmed in time', 'Explain how Riderra confirms the vehicle and what agents can do if departure is close.'],
    ['What if the driver is late or doesn’t show up?', 'Explain how Riderra monitors vehicle arrivals and helps if the driver is delayed.'],
    ['Planning group transfers', 'Walk through a group or MICE transfer, including vehicles, meeting arrangements, the coordinator and changes.'],
  ],
  es: [
    ['Cómo mantener la confianza del cliente si el viaje se complica', 'Muestra cómo Riderra ayuda a la agencia a mantener la confianza del cliente cuando el viaje no sale según lo previsto.'],
    ['Qué necesita una agencia para reservar un traslado', 'Explica qué datos hacen falta para calcular el precio y reservar, y cuándo llega la confirmación.'],
    ['Quién resuelve los problemas durante el viaje', 'Explica quién sigue en contacto con el agente y el viajero cuando surge un problema.'],
    ['Qué pasa con el traslado si cambia el vuelo', 'Explica paso a paso qué ocurre con el traslado si se cambia o se cancela el vuelo.'],
    ['El traslado sigue sin confirmar', 'Explica cómo confirma Riderra el vehículo y qué puede hacer el agente si queda poco para el viaje.'],
    ['Qué hacer si el conductor llega tarde o no aparece', 'Muestra cómo Riderra supervisa la llegada del vehículo y qué ayuda ofrece si el conductor se retrasa.'],
    ['Cómo organizar traslados de grupo', 'Describe un traslado de grupo o MICE. Incluye los vehículos, el punto de encuentro, el coordinador y la gestión de cambios.'],
  ],
  fr: [
    ['Préserver la confiance du client quand le voyage se complique', 'Montrez comment Riderra aide l’agent à préserver la confiance du client en cas d’imprévu.'],
    ['Les informations nécessaires pour réserver un transfert', 'Expliquez quelles informations fournir pour un devis et une réservation, et quand arrive la confirmation.'],
    ['Qui intervient en cas de problème pendant le voyage ?', 'Expliquez qui garde le contact avec l’agent de voyages et le voyageur si un problème survient.'],
    ['Que devient le transfert si le vol change ?', 'Expliquez étape par étape ce qui arrive au transfert en cas de report ou d’annulation du vol.'],
    ['Le transfert n’est toujours pas confirmé', 'Expliquez comment Riderra confirme le véhicule et ce que l’agent peut faire si le départ approche.'],
    ['Que faire si le chauffeur est en retard ou absent ?', 'Montrez comment Riderra suit l’arrivée du véhicule et intervient en cas de retard du chauffeur.'],
    ['Organiser les transferts de groupe', 'Décrivez un transfert de groupe ou MICE, des véhicules et de l’accueil au rôle du coordinateur et à la gestion des changements.'],
  ],
  de: [
    ['Das Vertrauen der Kundschaft bei Reiseproblemen bewahren', 'Zeigen Sie, wie Riderra Reisebüros hilft, das Vertrauen ihrer Kundschaft bei Reiseproblemen zu bewahren.'],
    ['Was Reisebüros für eine Transferbuchung brauchen', 'Erklären Sie, welche Angaben für Angebot und Buchung nötig sind und wann die Bestätigung eintrifft.'],
    ['Wer hilft bei Problemen während der Reise?', 'Erklären Sie, wer bei Problemen für Reisebüro und Reisende erreichbar bleibt.'],
    ['Was bei einer Flugänderung mit dem Transfer passiert', 'Gehen Sie Schritt für Schritt durch, was bei einer Flugverschiebung oder Annullierung mit dem Transfer passiert.'],
    ['Der Transfer ist noch nicht bestätigt', 'Erklären Sie, wie Riderra das Fahrzeug bestätigt und was das Reisebüro kurz vor der Abreise tun kann.'],
    ['Was tun, wenn der Fahrer zu spät kommt oder ausbleibt?', 'Zeigen Sie, wie Riderra die Fahrzeugankunft verfolgt und bei einer Verspätung hilft.'],
    ['Gruppentransfers organisieren', 'Beschreiben Sie einen Gruppen- oder MICE-Transfer mit Fahrzeugen, Empfang, Koordination und dem Umgang mit Änderungen.'],
  ],
  el: [
    ['Πώς να διατηρήσετε την εμπιστοσύνη του πελάτη όταν κάτι πάει στραβά', 'Δείξτε πώς η Riderra βοηθά τον ταξιδιωτικό πράκτορα να διατηρήσει την εμπιστοσύνη του πελάτη όταν το ταξίδι αλλάζει.'],
    ['Τι χρειάζεται για την κράτηση μεταφοράς', 'Εξηγήστε ποια στοιχεία χρειάζονται για προσφορά και κράτηση και πότε θα λάβει επιβεβαίωση ο πράκτορας.'],
    ['Ποιος αναλαμβάνει όταν προκύπτει πρόβλημα στο ταξίδι;', 'Εξηγήστε ποιος μένει σε επαφή με τον πράκτορα και τον ταξιδιώτη όταν προκύπτει πρόβλημα.'],
    ['Τι γίνεται με τη μεταφορά όταν αλλάζει η πτήση;', 'Εξηγήστε βήμα προς βήμα τι γίνεται με τη μεταφορά όταν η πτήση μετατίθεται ή ακυρώνεται.'],
    ['Η μεταφορά δεν έχει επιβεβαιωθεί εγκαίρως', 'Εξηγήστε πώς επιβεβαιώνει το όχημα η Riderra και τι μπορεί να κάνει ο πράκτορας αν πλησιάζει η αναχώρηση.'],
    ['Τι γίνεται αν ο οδηγός αργήσει ή δεν έρθει;', 'Δείξτε πώς η Riderra παρακολουθεί την άφιξη του οχήματος και βοηθά αν ο οδηγός καθυστερήσει.'],
    ['Οργάνωση μεταφορών για ομάδες', 'Περιγράψτε μια ομαδική μεταφορά ή μεταφορά MICE, με οχήματα, υποδοχή, συντονιστή και διαχείριση αλλαγών.'],
  ],
  tr: [
    ['Seyahatte aksilik çıkınca müşterinin güvenini korumak', 'Seyahat planlandığı gibi gitmediğinde Riderra’nın acenteye müşteri güvenini korumada nasıl yardımcı olduğunu gösterin.'],
    ['Transfer rezervasyonu için gereken bilgiler', 'Fiyat teklifi ve rezervasyon için hangi bilgilerin gerektiğini ve acentenin onayı ne zaman alacağını açıklayın.'],
    ['Yolculukta sorun çıkarsa kim ilgilenir?', 'Bir sorun çıktığında acente ve yolcuyla kimin iletişimde kalacağını açıklayın.'],
    ['Uçuş değişirse transfer ne olur?', 'Uçuş ertelendiğinde veya iptal edildiğinde transferin nasıl düzenlendiğini adım adım anlatın.'],
    ['Transfer zamanında onaylanmadı', 'Riderra’nın aracı nasıl onayladığını ve yolculuk yaklaştığında acentenin ne yapabileceğini açıklayın.'],
    ['Sürücü gecikirse veya gelmezse ne yapılır?', 'Riderra’nın aracın varışını nasıl takip ettiğini ve sürücü geciktiğinde nasıl yardımcı olduğunu gösterin.'],
    ['Grup transferlerini düzenlemek', 'Grup veya MICE transferini araçlar, karşılama, koordinatör ve değişikliklerin yönetimi üzerinden anlatın.'],
  ],
  ar: [
    ['الحفاظ على ثقة العميل عند تعثّر الرحلة', 'بيّن كيف تساعد Riderra وكيل السفر على الحفاظ على ثقة العميل عندما تتغير خطة الرحلة.'],
    ['ما المعلومات اللازمة لحجز خدمة النقل؟', 'اشرح البيانات اللازمة لتسعير النقل وحجزه، ومتى يتلقّى وكيل السفر تأكيد الحجز.'],
    ['من يتابع المشكلة أثناء الرحلة؟', 'وضّح من يبقى على تواصل مع وكيل السفر والمسافر عند حدوث مشكلة.'],
    ['ماذا يحدث لخدمة النقل عند تغيير الرحلة الجوية؟', 'اشرح خطوة بخطوة ما يحدث لخدمة النقل عند تغيير موعد الرحلة الجوية أو إلغائها.'],
    ['لم يُؤكّد حجز النقل في الوقت المناسب', 'اشرح كيف تؤكّد Riderra توفير المركبة، وما الذي يمكن للوكيل فعله عند اقتراب موعد الرحلة.'],
    ['ماذا لو تأخّر السائق أو لم يحضر؟', 'بيّن كيف تتابع Riderra وصول المركبة وتساعد عند تأخّر السائق.'],
    ['تنظيم خدمات النقل للمجموعات', 'اشرح ترتيب النقل للمجموعات أو فعاليات MICE، بما يشمل المركبات والاستقبال والمنسّق والتغييرات.'],
  ],
  th: [
    ['รักษาความไว้ใจของลูกค้าเมื่อทริปมีปัญหา', 'แสดงให้เห็นว่า Riderra ช่วยให้ตัวแทนท่องเที่ยวรักษาความไว้ใจของลูกค้าอย่างไรเมื่อทริปไม่เป็นไปตามแผน'],
    ['ข้อมูลที่ต้องใช้ในการจองรถรับส่ง', 'อธิบายว่าต้องใช้ข้อมูลอะไรเพื่อคำนวณราคาและจองรถ และตัวแทนจะได้รับการยืนยันเมื่อไร'],
    ['ใครดูแลเมื่อเกิดปัญหาระหว่างเดินทาง', 'บอกว่าใครจะคอยติดต่อกับตัวแทนและผู้เดินทางเมื่อเกิดปัญหา'],
    ['ถ้าเที่ยวบินเปลี่ยน รถรับส่งจะเป็นอย่างไร', 'อธิบายทีละขั้นว่าจะจัดการรถรับส่งอย่างไรเมื่อเที่ยวบินถูกเลื่อนหรือยกเลิก'],
    ['ยังไม่ได้รับการยืนยันรถรับส่ง', 'อธิบายว่า Riderra ยืนยันรถอย่างไร และตัวแทนควรทำอย่างไรหากใกล้ถึงเวลาเดินทาง'],
    ['ทำอย่างไรเมื่อคนขับมาสายหรือไม่มา', 'แสดงให้เห็นว่า Riderra ติดตามรถที่มารับและช่วยเหลือเมื่อคนขับล่าช้าอย่างไร'],
    ['จัดรถรับส่งสำหรับกลุ่ม', 'อธิบายขั้นตอนจัดรถรับส่งสำหรับกลุ่มหรืองาน MICE ตั้งแต่รถ จุดนัดพบ ผู้ประสานงาน ไปจนถึงการรับมือเมื่อแผนเปลี่ยน'],
  ],
  hy: [
    ['Ինչպես պահպանել հաճախորդի վստահությունը, երբ ուղևորությունը փոխվում է', 'Ցույց տվեք, թե ինչպես է Riderra-ն օգնում գործակալին պահպանել հաճախորդի վստահությունը, երբ ուղևորությունը չի ընթանում ըստ պլանի։'],
    ['Ինչ տվյալներ են պետք տրանսֆեր ամրագրելու համար', 'Բացատրեք, թե ինչ տվյալներ են պետք գինը հաշվարկելու ու ամրագրելու համար, և երբ է գործակալը ստանում հաստատումը։'],
    ['Ո՞վ է օգնում ուղևորության ընթացքում խնդիր առաջանալիս', 'Բացատրեք, թե ով է կապի մեջ մնում գործակալի և ուղևորի հետ, եթե խնդիր է առաջանում։'],
    ['Ի՞նչ է լինում տրանսֆերի հետ, երբ չվերթը փոխվում է', 'Քայլ առ քայլ բացատրեք, թե ինչ է լինում տրանսֆերի հետ չվերթի հետաձգման կամ չեղարկման դեպքում։'],
    ['Տրանսֆերը ժամանակին չի հաստատվել', 'Բացատրեք՝ ինչպես է Riderra-ն հաստատում մեքենան, և ինչ կարող է անել գործակալը, եթե մեկնումը մոտ է։'],
    ['Ի՞նչ անել, եթե վարորդը ուշանում է կամ չի գալիս', 'Ցույց տվեք, թե ինչպես է Riderra-ն հետևում մեքենայի ժամանմանը և օգնում վարորդի ուշացման դեպքում։'],
    ['Ինչպես կազմակերպել խմբային տրանսֆեր', 'Նկարագրեք խմբային կամ MICE տրանսֆերի կարգը՝ մեքենաները, դիմավորումը, համակարգողի դերը և փոփոխությունների կառավարումը։'],
  ],
  ha: [
    ['Yadda wakilin tafiye-tafiye zai riƙe amincewar kwastoma idan tafiya ta samu matsala', 'Nuna yadda Riderra ke taimaka wa wakili ya riƙe amincewar kwastoma idan tafiya ba ta tafi yadda aka tsara ba.'],
    ['Bayanan da ake buƙata don yin ajiyar motar ɗaukar fasinja', 'Bayyana bayanan da ake buƙata don ƙididdige farashi da yin ajiya, da lokacin da wakili zai samu tabbaci.'],
    ['Wa ke kula da matsala a lokacin tafiya?', 'Bayyana wanda zai ci gaba da hulɗa da wakili da matafiyi idan matsala ta taso.'],
    ['Me zai faru da motar ɗaukar fasinja idan jirgi ya canza?', 'Bayyana mataki-mataki abin da zai faru da motar ɗaukar fasinja idan an sauya lokaci ko an soke jirgi.'],
    ['Ba a tabbatar da motar ba a kan lokaci', 'Bayyana yadda Riderra ke tabbatar da mota da abin da wakili zai iya yi idan lokacin tafiya ya kusa.'],
    ['Me za a yi idan direba ya makara ko bai zo ba?', 'Nuna yadda Riderra ke bin diddigin zuwan mota da yadda yake taimakawa idan direba ya makara.'],
    ['Tsara motocin ɗaukar fasinja na rukuni', 'Bayyana yadda ake tsara jigilar rukuni ko taron MICE, daga motoci da wurin haɗuwa zuwa mai gudanarwa da sauye-sauye.'],
  ],
  kk: [
    ['Сапар ойдағыдай өтпесе, клиент сенімін қалай сақтауға болады?', 'Сапар жоспары өзгергенде Riderra турагентке клиент сенімін сақтауға қалай көмектесетінін көрсетіңіз.'],
    ['Трансферді брондау үшін қандай мәлімет керек?', 'Бағаны есептеу мен трансферді брондауға қандай деректер қажет екенін және агент растауды қашан алатынын түсіндіріңіз.'],
    ['Сапарда мәселе туындаса, кім көмектеседі?', 'Мәселе туындағанда турагентпен және жолаушымен кім байланыста болатынын түсіндіріңіз.'],
    ['Рейс өзгерсе, трансферге не болады?', 'Рейс кейінге қалса немесе тоқтатылса, трансфермен не болатынын ретімен түсіндіріңіз.'],
    ['Трансфер уақытында расталмады', 'Riderra көлікті қалай растайтынын және сапар жақындағанда турагент не істей алатынын түсіндіріңіз.'],
    ['Жүргізуші кешіксе немесе келмесе, не істеу керек?', 'Riderra көліктің келуін қалай бақылайтынын және жүргізуші кешіккенде қалай көмектесетінін көрсетіңіз.'],
    ['Топтық трансферді ұйымдастыру', 'Топтық немесе MICE трансферін ұйымдастыруды түсіндіріңіз. Көлік, қарсы алу, үйлестіруші және жоспардағы өзгерістер туралы айтыңыз.'],
  ],
};

export function getTravelAudiencePresentation(language: Language, industry?: string, topic?: string) {
  if (language === 'ru' || !topic || !['travel', 'transport', 'tourism', 'transfers'].includes(industry?.trim().toLowerCase() || '')) return undefined;
  return copy[language][topics.indexOf(topic.trim())];
}
