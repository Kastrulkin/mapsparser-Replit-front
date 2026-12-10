import docsAr from "./docs-ar.json";
import docsDe from "./docs-de.json";
import docsEl from "./docs-el.json";
import docsEn from "./docs-en.json";
import docsEs from "./docs-es.json";
import docsFr from "./docs-fr.json";
import docsHa from "./docs-ha.json";
import docsHy from "./docs-hy.json";
import docsKk from "./docs-kk.json";
import docsTh from "./docs-th.json";
import docsTr from "./docs-tr.json";

export const localizedDocs = { es: docsEs, fr: docsFr, de: docsDe, tr: docsTr, ar: docsAr, el: docsEl, th: docsTh, ha: docsHa, en: docsEn, hy: docsHy, kk: docsKk };

export const hasLocalizedDocs = (language: string): language is keyof typeof localizedDocs =>
  Object.prototype.hasOwnProperty.call(localizedDocs, language);
