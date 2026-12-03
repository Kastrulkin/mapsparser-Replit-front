import docsAr from "./docs-ar.json";
import docsDe from "./docs-de.json";
import docsEl from "./docs-el.json";
import docsEs from "./docs-es.json";
import docsFr from "./docs-fr.json";
import docsHa from "./docs-ha.json";
import docsTh from "./docs-th.json";
import docsTr from "./docs-tr.json";

export const localizedDocs = { es: docsEs, fr: docsFr, de: docsDe, tr: docsTr, ar: docsAr, el: docsEl, th: docsTh, ha: docsHa };

export const hasLocalizedDocs = (language: string): language is keyof typeof localizedDocs =>
  Object.prototype.hasOwnProperty.call(localizedDocs, language);
