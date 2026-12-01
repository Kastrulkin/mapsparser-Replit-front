import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const sourcePath = process.argv[2];
const outputDirectory = process.argv[3];

if (!sourcePath || !outputDirectory) {
  throw new Error("Usage: node generate_article_translations.mjs <bundled-articles.mjs> <output-directory>");
}

const { publishedArticles } = await import(pathToFileURL(sourcePath).href);
const requestedLanguages = process.argv.slice(4);
const languages = requestedLanguages.length
  ? requestedLanguages
  : ["en", "fr", "es", "el", "de", "th", "ar", "ha", "tr", "hy", "kk"];
const skippedKeys = new Set(["slug", "publishedAt", "updatedAt", "coverImage", "statsImage", "schemeImage", "href", "src", "youtubeId"]);

const collectTextSlots = (value, key = "", slots = []) => {
  if (typeof value === "string") {
    if (!skippedKeys.has(key)) {
      slots.push({ value });
    }
    return slots;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectTextSlots(item, key, slots));
    return slots;
  }

  if (value && typeof value === "object") {
    Object.entries(value).forEach(([childKey, childValue]) => collectTextSlots(childValue, childKey, slots));
  }

  return slots;
};

const replaceTextSlots = (value, translations, key = "", cursor = { index: 0 }) => {
  if (typeof value === "string") {
    if (skippedKeys.has(key)) {
      return value;
    }
    const translated = translations[cursor.index];
    cursor.index += 1;
    return translated;
  }

  if (Array.isArray(value)) {
    return value.map((item) => replaceTextSlots(item, translations, key, cursor));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, childValue]) => [
        childKey,
        replaceTextSlots(childValue, translations, childKey, cursor),
      ]),
    );
  }

  return value;
};

const makeBatches = (values) => {
  const batches = [];
  let current = [];
  let length = 0;

  values.forEach((value, index) => {
    const marker = `[[[LOCALOS_SPLIT_${String(index).padStart(4, "0")}]]]`;
    const nextLength = value.length + marker.length + 2;
    if (current.length && length + nextLength > 3600) {
      batches.push(current);
      current = [];
      length = 0;
    }
    current.push({ index, value, marker });
    length += nextLength;
  });

  if (current.length) batches.push(current);
  return batches;
};

const translateBatch = async (language, batch, attempt = 1) => {
  const separator = "\n";
  const query = batch.length === 1
    ? batch[0].value
    : batch.map((item) => `${item.marker}${separator}${item.value}`).join(separator);
  const form = new URLSearchParams({ client: "gtx", sl: "ru", tl: language, dt: "t", q: query });
  const response = await fetch("https://translate.googleapis.com/translate_a/single", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: form,
  });

  if (!response.ok) {
    if (attempt < 4) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
      return translateBatch(language, batch, attempt + 1);
    }
    throw new Error(`Translation failed for ${language}: ${response.status}`);
  }

  const payload = await response.json();
  const translatedText = payload[0].map((part) => part[0]).join("");

  if (batch.length === 1) {
    return [{ index: batch[0].index, value: translatedText.trim() }];
  }

  const results = [];
  const markerLost = batch.some((item) => translatedText.indexOf(item.marker) < 0);

  if (markerLost && batch.length > 1) {
    const midpoint = Math.ceil(batch.length / 2);
    const halves = await Promise.all([
      translateBatch(language, batch.slice(0, midpoint)),
      translateBatch(language, batch.slice(midpoint)),
    ]);
    return halves.flat();
  }

  batch.forEach((item, position) => {
    const start = translatedText.indexOf(item.marker);
    const nextMarker = batch[position + 1]?.marker;
    const end = nextMarker ? translatedText.indexOf(nextMarker) : translatedText.length;
    if (start < 0 || end < 0) {
      throw new Error(`Translation marker lost for ${language}: ${item.marker}`);
    }
    results.push({ index: item.index, value: translatedText.slice(start + item.marker.length, end).trim() });
  });

  return results;
};

await mkdir(outputDirectory, { recursive: true });
for (const language of languages) {
  const target = `${outputDirectory}/${language}.json`;
  let existing = [];
  try {
    existing = JSON.parse(await readFile(target, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const bySlug = new Map(existing.map((article) => [article.slug, article]));
  const missing = publishedArticles.filter((article) => {
    const translation = bySlug.get(article.slug);
    return !translation?.seoTitle || !translation.seoDescription || translation.body.length !== article.body.length;
  });
  const values = collectTextSlots(missing).map((slot) => slot.value);
  const batches = makeBatches(values);
  const translatedValues = new Array(values.length);
  for (let index = 0; index < batches.length; index += 3) {
    const group = batches.slice(index, index + 3);
    const translatedGroups = await Promise.all(group.map((batch) => translateBatch(language, batch)));
    translatedGroups.flat().forEach(({ index: position, value }) => {
      if (!value) throw new Error(`Empty translation for ${language} at ${position}`);
      translatedValues[position] = value;
    });
  }
  for (const article of replaceTextSlots(missing, translatedValues)) {
    for (const section of article.body) {
      for (const link of section.bodyLinks ?? []) {
        if (section.body && !section.body.includes(link.text)) section.body += ` ${link.text}`;
      }
    }
    bySlug.set(article.slug, article);
  }
  const translatedArticles = publishedArticles.map(({ slug }) => bySlug.get(slug));
  await writeFile(target, `${JSON.stringify(translatedArticles, null, 2)}\n`);
  process.stdout.write(`${language}: ${missing.length} articles translated\n`);
}
