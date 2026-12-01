import type { Language } from "./LanguageContext.logic";

type Links = readonly [example: string, reading: string, priceList: string, booking: string];

export const publicServiceLinks: Record<Language, Links> = {
  ru: ["Посмотреть пример", "Практика работы с картами", "Как вести прайс-лист салона красоты на Яндекс Картах", "Как проверить онлайн-запись с Яндекс Карт"],
  en: ["See an example", "Practical guides for map listings", "How to manage a salon price list on Yandex Maps", "How to test online booking from Yandex Maps"],
  es: ["Ver un ejemplo", "Guías prácticas para tu ficha", "Cómo gestionar los precios de un salón en Yandex Maps", "Cómo comprobar las reservas desde Yandex Maps"],
  fr: ["Voir un exemple", "Guides pratiques pour votre fiche", "Gérer les tarifs d’un salon sur Yandex Maps", "Vérifier la réservation en ligne depuis Yandex Maps"],
  de: ["Beispiel ansehen", "Praxisleitfäden für Karteneinträge", "Die Preisliste eines Salons auf Yandex Maps pflegen", "Onlinebuchungen über Yandex Maps testen"],
  kk: ["Мысалды көру", "Карталармен жұмыс істеу нұсқаулықтары", "Яндекс Карталарында сұлулық салонының бағаларын қалай жүргізуге болады?", "Яндекс Карталарынан онлайн жазылуды қалай тексеруге болады?"],
  tr: ["Örneği gör", "Harita profilleri için uygulamalı rehberler", "Yandex Haritalar’da salon fiyat listesi nasıl yönetilir?", "Yandex Haritalar üzerinden online randevu nasıl test edilir?"],
  el: ["Δείτε ένα παράδειγμα", "Πρακτικοί οδηγοί για καταχωρίσεις", "Πώς να διαχειριστείτε τον τιμοκατάλογο ενός κομμωτηρίου στο Yandex Maps", "Πώς να ελέγξετε τις online κρατήσεις από το Yandex Maps"],
  ar: ["شاهد مثالًا", "أدلة عملية لإدارة صفحتك على الخرائط", "كيف تدير قائمة أسعار صالون على خرائط ياندكس؟", "كيف تختبر الحجز عبر الإنترنت من خرائط ياندكس؟"],
  ha: ["Duba misali", "Jagororin amfani da shafin kasuwanci a taswira", "Yadda ake sarrafa jerin farashin salon a Yandex Maps", "Yadda ake gwada yin ajiya ta Yandex Maps"],
  hy: ["Դիտել օրինակ", "Քարտեզների հետ աշխատանքի ուղեցույցներ", "Ինչպես վարել գեղեցկության սրահի գնացուցակը Yandex Maps-ում", "Ինչպես ստուգել առցանց ամրագրումը Yandex Maps-ից"],
  th: ["ดูตัวอย่าง", "คู่มือจัดการหน้าธุรกิจบนแผนที่", "วิธีจัดการรายการราคาของร้านเสริมสวยบน Yandex Maps", "วิธีทดสอบการจองออนไลน์จาก Yandex Maps"],
};
