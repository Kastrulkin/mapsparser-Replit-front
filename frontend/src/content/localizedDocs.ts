import docsAr from "./docs-ar.json";
import docsDe from "./docs-de.json";
import docsEs from "./docs-es.json";
import docsFr from "./docs-fr.json";
import docsTr from "./docs-tr.json";

export const localizedDocs = { es: docsEs, fr: docsFr, de: docsDe, tr: docsTr, ar: docsAr };

export const hasLocalizedDocs = (language: string): language is keyof typeof localizedDocs =>
  Object.prototype.hasOwnProperty.call(localizedDocs, language);
