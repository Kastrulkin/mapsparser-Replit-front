import type { Language } from './LanguageContext.logic';

export const partnershipDetailSectionsCopy: Record<Language, readonly [
  assessment: readonly [requirements: string, fit: string, progress: string, score: string, unconfirmed: string, overlap: string,
    noOverlap: string, complement: string, unknown: string, ideas: string, noIdeas: string, noReasons: string],
  sources: readonly [heading: string, platform: string, source: string, externalId: string, placeId: string, coordinates: string, combined: string,
    extra: string, provider: string, fields: string, confidence: string, audit: string, services: string],
]> = {
  ru: [
    ['Что нужно для проверки совместимости','Совместимость компаний','Заполнено {done} из {total} обязательных пунктов.','Оценка совместимости','Пока не подтверждена','Общие направления','Не найдены','Чем партнёр дополняет компанию','Нужно уточнить','Варианты предложения','Нужно подготовить','Дополнительных оснований пока нет.'],
    ['Источник и контакты','Площадка','Источник','Внешний ID','ID места на карте','Координаты','Объединённые источники','Дополнительные данные','Источник данных','Найденные поля','Уверенность','Аудит карточки','Услуги в предпросмотре'],
  ],
  en: [
    ['What you need to check business fit','Business fit','{done} of {total} required fields complete.','Fit score','Not confirmed yet','Shared services','None found','How the partner complements your business','Needs clarification','Proposal ideas','Still to prepare','No further reasons yet.'],
    ['Source and contacts','Platform','Source','External ID','Map place ID','Coordinates','Combined sources','Additional data','Data source','Fields found','Confidence','Listing audit','Services in preview'],
  ],
  es: [
    ['Qué falta para comprobar la compatibilidad','Compatibilidad entre negocios','{done} de {total} campos obligatorios completados.','Puntuación de compatibilidad','Aún sin confirmar','Servicios en común','No se encontraron','Cómo complementa el socio tu negocio','Falta confirmar','Ideas de propuesta','Pendientes de preparar','Aún no hay otros motivos.'],
    ['Fuente y contactos','Plataforma','Fuente','ID externo','ID del lugar en mapas','Coordenadas','Fuentes combinadas','Datos adicionales','Fuente de datos','Campos encontrados','Confianza','Revisión de la ficha','Servicios en la vista previa'],
  ],
  fr: [
    ['Informations nécessaires pour évaluer la compatibilité','Compatibilité entre établissements','{done} champs obligatoires sur {total} sont renseignés.','Score de compatibilité','Non confirmé pour le moment','Prestations en commun','Aucune trouvée','Ce que le partenaire apporte à votre établissement','À préciser','Idées de proposition','À préparer','Aucun autre élément pour le moment.'],
    ['Source et contacts','Plateforme','Source','Identifiant externe','Identifiant du lieu sur les cartes','Coordonnées','Sources regroupées','Données supplémentaires','Source des données','Champs trouvés','Niveau de confiance','Audit de la fiche','Prestations dans l’aperçu'],
  ],
  de: [
    ['Was für die Eignungsprüfung noch fehlt','Eignung für eine Partnerschaft','{done} von {total} Pflichtfeldern sind ausgefüllt.','Eignungsbewertung','Noch nicht bestätigt','Gemeinsame Leistungen','Keine gefunden','Wie der Partner Ihren Betrieb ergänzt','Noch zu klären','Angebotsideen','Noch vorzubereiten','Bisher keine weiteren Gründe.'],
    ['Quelle und Kontakte','Plattform','Quelle','Externe ID','Orts-ID auf der Karte','Koordinaten','Zusammengeführte Quellen','Weitere Daten','Datenquelle','Gefundene Felder','Vertrauensgrad','Eintragsprüfung','Leistungen in der Vorschau'],
  ],
  el: [
    ['Τι χρειάζεται για τον έλεγχο συμβατότητας','Συμβατότητα επιχειρήσεων','Συμπληρώθηκαν {done} από {total} υποχρεωτικά πεδία.','Βαθμολογία συμβατότητας','Δεν έχει επιβεβαιωθεί ακόμη','Κοινές υπηρεσίες','Δεν βρέθηκαν','Πώς συμπληρώνει ο συνεργάτης την επιχείρησή σας','Χρειάζεται διευκρίνιση','Ιδέες για την πρόταση','Μένει να ετοιμαστούν','Δεν υπάρχουν άλλα στοιχεία ακόμη.'],
    ['Πηγή και επαφές','Πλατφόρμα','Πηγή','Εξωτερικό αναγνωριστικό','Αναγνωριστικό σημείου στον χάρτη','Συντεταγμένες','Συνδυασμένες πηγές','Πρόσθετα δεδομένα','Πηγή δεδομένων','Πεδία που βρέθηκαν','Βαθμός βεβαιότητας','Έλεγχος καταχώρισης','Υπηρεσίες στην προεπισκόπηση'],
  ],
  tr: [
    ['Uyumu değerlendirmek için gerekenler','İşletme uyumu','{total} zorunlu alanın {done} tanesi tamamlandı.','Uyum puanı','Henüz doğrulanmadı','Ortak hizmetler','Bulunamadı','İş ortağının işletmenizi tamamladığı alanlar','Netleştirmek gerekiyor','Teklif fikirleri','Henüz hazırlanmadı','Henüz başka gerekçe yok.'],
    ['Kaynak ve iletişim bilgileri','Platform','Kaynak','Harici kimlik','Haritadaki yer kimliği','Koordinatlar','Birleştirilen kaynaklar','Ek veriler','Veri kaynağı','Bulunan alanlar','Güven düzeyi','İşletme kaydı incelemesi','Önizlemedeki hizmetler'],
  ],
  ar: [
    ['المعلومات اللازمة للتحقق من التوافق','التوافق بين النشاطين','اكتمل {done} من أصل {total} حقول مطلوبة.','درجة التوافق','لم تتأكد بعد','الخدمات المشتركة','لم يُعثر عليها','كيف تكمّل خدمات الشريك نشاطك','يحتاج إلى توضيح','أفكار للعرض','تحتاج إلى إعداد','لا توجد أسباب إضافية حتى الآن.'],
    ['المصدر وبيانات الاتصال','المنصة','المصدر','المعرّف الخارجي','معرّف المكان على الخريطة','الإحداثيات','المصادر المجمّعة','بيانات إضافية','مصدر البيانات','الحقول التي عُثر عليها','درجة الثقة','مراجعة البطاقة','الخدمات في المعاينة'],
  ],
  th: [
    ['ข้อมูลที่ต้องใช้ประเมินความเหมาะสม','ความเหมาะสมในการร่วมงาน','กรอกข้อมูลที่จำเป็นแล้ว {done} จาก {total} ช่อง','คะแนนความเหมาะสม','ยังไม่ได้ยืนยัน','บริการที่มีร่วมกัน','ไม่พบ','บริการของพาร์ตเนอร์ที่เสริมกับธุรกิจคุณ','ต้องตรวจสอบเพิ่มเติม','แนวทางทำข้อเสนอ','ยังไม่ได้เตรียม','ยังไม่มีข้อมูลสนับสนุนเพิ่มเติม'],
    ['แหล่งข้อมูลและช่องทางติดต่อ','แพลตฟอร์ม','แหล่งที่มา','รหัสอ้างอิงภายนอก','รหัสสถานที่บนแผนที่','พิกัด','แหล่งข้อมูลที่นำมารวมกัน','ข้อมูลเพิ่มเติม','แหล่งข้อมูล','ช่องข้อมูลที่พบ','ระดับความเชื่อมั่น','ผลตรวจหน้าธุรกิจ','บริการในตัวอย่าง'],
  ],
  hy: [
    ['Ինչ է պետք համատեղելիությունը ստուգելու համար','Բիզնեսների համատեղելիություն','Լրացված է {total} պարտադիր դաշտից {done}-ը։','Համատեղելիության գնահատական','Դեռ չի հաստատվել','Ընդհանուր ծառայություններ','Չեն գտնվել','Ինչով է գործընկերը լրացնում ձեր բիզնեսը','Պետք է ճշտել','Առաջարկի գաղափարներ','Դեռ պետք է պատրաստել','Լրացուցիչ հիմքեր դեռ չկան։'],
    ['Աղբյուր և կոնտակտներ','Հարթակ','Աղբյուր','Արտաքին նույնացուցիչ','Քարտեզի վայրի նույնացուցիչ','Կոորդինատներ','Միավորված աղբյուրներ','Լրացուցիչ տվյալներ','Տվյալների աղբյուր','Գտնված դաշտեր','Վստահության աստիճան','Էջի ստուգում','Ծառայությունները նախադիտման մեջ'],
  ],
  ha: [
    ['Abin da ake buƙata don a duba dacewar haɗin gwiwa','Dacewar haɗin gwiwar kasuwanci','An cika filaye {done} daga cikin {total} da ake buƙata.','Makin dacewa','Ba a tabbatar ba tukuna','Hidimomin da suka yi daidai','Ba a samu ba','Yadda abokin hulɗa yake ƙara wa kasuwancinku','Ana buƙatar ƙarin bayani','Ra’ayoyin tayi','Ana buƙatar shiryawa','Babu wasu ƙarin dalilai tukuna.'],
    ['Tushe da bayanan tuntuɓa','Dandali','Tushe','Lambar shaida ta waje','Lambar wurin a taswira','Ma’aunin wuri','Tushen da aka haɗa','Ƙarin bayanai','Tushen bayanai','Filayen da aka samu','Matakin amincewa','Duba shafin kasuwanci','Hidimomin da aka nuna a samfuri'],
  ],
  kk: [
    ['Үйлесімділікті тексеруге не қажет','Компаниялардың үйлесімділігі','Міндетті {total} өрістің {done}-і толтырылды.','Үйлесімділік бағасы','Әзірге расталмаған','Ортақ қызметтер','Табылмады','Серіктес бизнесіңізді қалай толықтырады','Нақтылау қажет','Ұсыныс идеялары','Дайындау қажет','Әзірге қосымша негіз жоқ.'],
    ['Дереккөз және байланыс','Платформа','Дереккөз','Сыртқы ID','Картадағы орын ID-і','Координаттар','Біріктірілген дереккөздер','Қосымша деректер','Деректер көзі','Табылған өрістер','Сенімділік деңгейі','Карточканы тексеру','Алдын ала көріністегі қызметтер'],
  ],
};
