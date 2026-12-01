import { useLocation } from 'react-router-dom';
import { promotionLinkSearch } from '@/content/promotionContent';
import { requisitesCopy } from '@/i18n/requisitesCopy';
import { publicMenuCopy } from "@/i18n/publicMenuCopy";
import { contentCopy } from "@/content/contentCopy";
import { Language, useLanguage } from '@/i18n/LanguageContext.logic';
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";

const footerIndustryFallbacks: Record<Language, string[]> = {
  ru: [
    "индустрии красоты",
    "медицинских центров",
    "фитнес-студий",
    "кафе и ресторанов",
    "автосервисов",
    "магазинов",
    "школ и курсов",
    "сервисных компаний",
  ],
  en: [
    "the beauty industry",
    "medical centers",
    "fitness studios",
    "cafes and restaurants",
    "auto services",
    "local shops",
    "schools and courses",
    "service businesses",
  ],
  fr: ["salons de beauté", "artisans", "ateliers", "magasins", "écoles", "garages", "cliniques", "cafés", "stations-service"],
  es: ["salones de belleza", "maestros", "talleres", "tiendas", "escuelas", "talleres de autos", "clínicas", "cafeterías", "gasolineras"],
  el: ["κομμωτήρια", "τεχνίτες", "εργαστήρια", "καταστήματα", "σχολεία", "συνεργεία αυτοκινήτων", "κλινικές", "καφετέριες", "πρατήρια καυσίμων"],
  de: ["Friseursalons", "Handwerker", "Werkstätten", "Geschäfte", "Schulen", "Autowerkstätten", "Kliniken", "Cafés", "Tankstellen"],
  th: ["ร้านเสริมสวย", "ช่างฝีมือ", "เวิร์กช็อป", "ร้านค้า", "โรงเรียน", "อู่ซ่อมรถ", "คลินิก", "ร้านกาแฟ", "ปั๊มน้ำมัน"],
  ar: ["صالونات التجميل", "الحرفيين", "الورش", "المتاجر", "المدارس", "خدمات السيارات", "العيادات", "المقاهي", "محطات الوقود"],
  ha: ["salons na kyau", "masu sana'a", "aikin hannu", "shaguna", "makarantu", "tallace-tallace mota", "asibiti", "gidajen abinci", "tashoshin man fetur"],
  tr: [
    "güzellik sektörü",
    "sağlık merkezleri",
    "fitness stüdyoları",
    "kafe ve restoranlar",
    "oto servisleri",
    "yerel mağazalar",
    "okullar ve kurslar",
    "hizmet işletmeleri",
  ],

  hy: [
    "գեղեցկության արդյունաբերություն",
    "բժշկական կենտրոններ",
    "ֆիթնես ստուդիաներ",
    "սրճարաններ և ռեստորաններ",
    "ավտո ծառայություններ",
    "տեղական խանութներ",
    "դպրոցներ և դասընթացներ",
    "սպասարկման ձեռնարկություններ",
  ],
  kk: [
    "сұлулық индустриясы",
    "медициналық орталықтар",
    "фитнес-студиялар",
    "кафелер мен мейрамханалар",
    "автокөлік қызметтері",
    "дүкендер",
    "мектептер мен курстар",
    "қызмет көрсететін компаниялар",
  ],
};

const Footer = () => {
  const { search } = useLocation();
  const { t, language } = useLanguage();
  const isRu = language === "ru";
  const translatedIndustries = t.footer.madeWithLoveIndustries;
  const industries = Array.isArray(translatedIndustries) && translatedIndustries.length > 1
    ? translatedIndustries
    : footerIndustryFallbacks[language];
  const prefix = t.footer.madeWithLovePrefix ?? (isRu ? "Сделано с любовью для " : "Made with love for ");
  const industryFirst = language === "kk";
  const industrySuffix = language === "hy" ? " համար" : "";
  const [index, setIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const descriptions: Record<Language, string> = {
    ru: "LocalOS берёт на себя регулярную работу по привлечению клиентов, репутации, услугам и контролю бизнеса.",
    en: "LocalOS handles recurring work across customer acquisition, reputation, services, and business control.",
    fr: "LocalOS prend en charge le travail récurrent lié à l'acquisition de clients, à la réputation, aux services et au suivi de l'activité.",
    es: "LocalOS se encarga del trabajo recurrente de captación de clientes, reputación, servicios y control del negocio.",
    el: "Το LocalOS αναλαμβάνει τις επαναλαμβανόμενες εργασίες για πελάτες, φήμη, υπηρεσίες και έλεγχο της επιχείρησης.",
    de: "LocalOS übernimmt wiederkehrende Aufgaben rund um Kundengewinnung, Reputation, Leistungen und Unternehmenssteuerung.",
    th: "LocalOS รับช่วงงานประจำด้านการหาลูกค้า ชื่อเสียง บริการ และการควบคุมธุรกิจ",
    ar: "يتولى LocalOS العمل المتكرر في استقطاب العملاء والسمعة والخدمات ومتابعة العمل.",
    ha: "LocalOS yana gudanar da ayyukan da ake maimaitawa na samo kwastomomi, suna, ayyuka da kula da kasuwanci.",
    tr: "LocalOS müşteri kazanımı, itibar, hizmetler ve işletme kontrolündeki tekrarlanan işleri üstlenir.",
    hy: "LocalOS-ն իրականացնում է հաճախորդի ձեռքբերման, հեղինակության, ծառայությունների և բիզնեսի վերահսկման հետ կապված պարբերական աշխատանքը:",
    kk: "LocalOS клиент тартуға, пікірлер мен қызметтерді басқаруға және бизнес көрсеткіштерін бақылауға көмектеседі.",
  };
  const aboutLabels: Record<Language, string> = {
    ru: "О LocalOS",
    en: "About LocalOS",
    fr: "À propos de LocalOS",
    es: "Sobre LocalOS",
    el: "Σχετικά με το LocalOS",
    de: "Über LocalOS",
    th: "เกี่ยวกับ LocalOS",
    ar: "عن LocalOS",
    ha: "Game da LocalOS",
    tr: "LocalOS hakkında",
    hy: "LocalOS-ի մասին",
    kk: "LocalOS туралы",
  };

  useEffect(() => {
    setIndex(0);
    setIsExiting(false);
  }, [language, industries.length]);

  useEffect(() => {
    if (industries.length < 2) {
      setIsExiting(false);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setIsExiting(true);
      timeoutId = setTimeout(() => {
        setIndex((i) => (i + 1) % industries.length);
        setIsExiting(false);
      }, 400);
    }, 2600);
    return () => {
      clearInterval(interval);
      clearTimeout(timeoutId);
    };
  }, [industries.length]);

  const footerLinks = {
    company: [
      { name: publicMenuCopy[language][4], href: '/faq' },
      { name: aboutLabels[language], href: '/about' },
      { name: t.footer.contacts, href: '/contact' },
      { name: requisitesCopy[language][0], href: '/requisites' },
    ],
    materials: [
      { name: contentCopy[language].navigation.articles.name, href: "/articles" },
      { name: contentCopy[language].navigation.documents.name, href: "/documents" },
      { name: contentCopy[language].navigation.cases.name, href: "/cases" },
    ],
  };

  return (
    <footer className="border-t border-white/[0.08] bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-col md:flex-row justify-between items-start gap-8">
          <div className="max-w-md">
            <h3 className="mb-4 text-2xl font-bold text-white">{t.footer.title}</h3>
            <p className="mb-6 max-w-md text-pretty leading-7 text-slate-400">
              {descriptions[language]}
            </p>
            <div className="flex items-center text-sm text-slate-500">
              <Heart aria-hidden="true" className="me-1.5 h-4 w-4 flex-shrink-0 text-orange-400" />
              <span className="min-w-0 min-h-[1.5em] break-words">
                {!industryFirst && prefix}
                <span
                  className="inline-block font-semibold text-orange-400 transition-[opacity,transform,filter] duration-300 ease-out"
                  style={{
                    opacity: isExiting ? 0 : 1,
                    transform: isExiting ? "translateY(-8px)" : "translateY(0)",
                    filter: isExiting ? "blur(4px)" : "blur(0)",
                  }}
                >
                  {industries[index % industries.length]}
                </span>
                {industryFirst ? prefix : industrySuffix}
              </span>
            </div>
          </div>

          <div className="ms-auto grid gap-8 sm:grid-cols-2">
            <div>
              <h4 className="mb-4 font-semibold text-white md:text-end">{t.footer.company}</h4>
              <ul className="space-y-2 md:text-end">
                {footerLinks.company.map((link) => (
                  <li key={link.name}>
                    <a href={link.href + promotionLinkSearch(search, language)} className="inline-flex min-h-10 items-center text-slate-400 transition-colors hover:text-white">
                      {link.name}
                    </a>
                  </li>
                ))}
                <li>
                  <a href="mailto:info@localos.pro" className="inline-flex min-h-10 items-center text-slate-400 transition-colors hover:text-white">
                    info@localos.pro
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 font-semibold text-white md:text-end">{contentCopy[language].materials}</h4>
              <ul className="space-y-2 md:text-end">
                {footerLinks.materials.map((link) => (
                  <li key={link.name}>
                    <a href={link.href + promotionLinkSearch(search, language)} className="inline-flex min-h-10 items-center text-slate-400 transition-colors hover:text-white">
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/[0.08] pt-8">
          <div className="mt-2 text-center text-sm text-slate-500">
            {t.footer.copyright}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
