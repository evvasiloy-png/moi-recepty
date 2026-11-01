import { parse, parseFragment, type DefaultTreeAdapterTypes } from "parse5";
import { youtubeRecipeDescription } from "./youtube-description.ts";

type Node = DefaultTreeAdapterTypes.Node;
type Element = DefaultTreeAdapterTypes.Element;
export type ImportedRecipe = { title: string; category: string; time: string; ingredients: string[]; steps: string[] };
const excludedTags = new Set(["script", "style", "svg", "nav", "form", "noscript", "footer", "aside", "iframe", "button", "input", "template"]);
const blocks = new Set(["p", "div", "li", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article", "main", "ul", "ol", "tr"]);
const noiseName = /(?:^|[\s_-])(?:ads?|advert(?:isement|ising)?|banner|promo|related|recommend(?:ed|ations)?|comments?|reviews?|newsletter|subscribe|social|share|breadcrumb|cookie|navigation|sidebar)(?:[\s_-]|$)/i;
const ingredientHeading = /^(?:ингредиенты(?: для[^:]*)?|состав(?: блюда)?|продукты(?: для[^:]*)?|что понадобится|вам понадобится|ingredients)\s*(?::|$)/i;
const stepHeading = /^(?:пошаговое приготовление|пошаговый рецепт(?: с фото)?|приготовление|как приготовить[^:]*|способ приготовления|готовим|инструкция(?: по приготовлению)?|instructions|directions|method)\s*(?::|$)/i;
const endHeading = /^(?:Читайте также|Смотрите также|Другие рецепты|Похожие рецепты|Рекомендуем(?: также)?(?=[:.!?]|$)|Вам (?:также )?понравится|Комментарии|Отзывы|Оставить (?:комментарий|отзыв)|Добавить комментарий|Пищевая ценность|Калорийность|Популярные рецепты|Related recipes|Comments|Reviews|Nutrition)(?=\s|[:.!?]|$)/i;
const noiseLine = /^(?:Реклама(?:\s|$)|На правах рекламы|Подпис(?:ывайтесь|аться)(?=\s|[:.!?]|$)|Купить(?=\s|[:.!?]|$)|Добавить в избранное|Поделиться(?: рецептом)?(?=\s|[:.!?]|$)|Оцените рецепт|Сохранить рецепт|Распечатать(?: рецепт)?|Читайте также(?=\s|[:.!?]|$)|Смотрите также(?=\s|[:.!?]|$))/i;

function element(node: Node): node is Element { return "tagName" in node; }
function attr(node: Element, name: string) { return node.attrs.find(item => item.name === name)?.value || ""; }
function children(node: Node): Node[] { return "childNodes" in node ? node.childNodes : []; }
function excluded(node: Element) {
  return excludedTags.has(node.tagName) || node.attrs.some(a => a.name === "hidden") || attr(node, "aria-hidden") === "true" || noiseName.test(`${attr(node, "id")} ${attr(node, "class")}`) || /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attr(node, "style"));
}
function rawText(node: Node): string { return "value" in node ? node.value : children(node).map(rawText).join(""); }
function textOf(node: Node): string {
  if ("value" in node) return node.value;
  if (element(node) && excluded(node)) return "";
  if (element(node) && node.tagName === "br") return "\n";
  const text = children(node).map(textOf).join("");
  if (element(node) && /^(?:td|th)$/.test(node.tagName)) return ` ${text} `;
  return element(node) && blocks.has(node.tagName) ? `\n${text}\n` : text;
}
function cleanText(text: string) { return text.replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").split(/\n+/).map(line => line.trim()).filter(Boolean).join("\n"); }
function plain(value: unknown) { return typeof value === "string" ? cleanText(textOf(parseFragment(value))) : ""; }
function* walk(node: Node, skipNoise = true): Generator<Element> {
  if (element(node)) { if (skipNoise && excluded(node)) return; yield node; }
  for (const child of children(node)) yield* walk(child, skipNoise);
}
function cleanLine(line: string) { return line.replace(/^[\s•*▫▪◦\-–—]+/, "").replace(/^\d+[.)]\s*/, "").trim(); }
function sectionLines(text: string) {
  const lines: string[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = cleanLine(raw);
    if (endHeading.test(line)) break;
    if (line && !noiseLine.test(line) && !/^(?:шаг\s*)?\d+\s*(?:из\s*\d+)?[.:]?$/i.test(line)) lines.push(line);
  }
  return lines;
}
function list(value: unknown): string[] {
  if (typeof value === "string") return sectionLines(plain(value));
  if (Array.isArray(value)) return value.flatMap(list);
  if (!value || typeof value !== "object") return [];
  const row = value as Record<string, unknown>;
  return typeof row.text === "string" ? list(row.text) : list(row.itemListElement);
}
function category(title: string, text: string) {
  const value = `${title} ${text}`.toLowerCase();
  if (/торт|кекс|печень|десерт|конфет|морожен/.test(value)) return "Десерты";
  if (/пирог|тесто|булоч|хлеб|леп[её]ш|пирож/.test(value)) return "Выпечка";
  if (/суп|борщ|щи|солянк/.test(value)) return "Супы";
  if (/завтрак|каша|омлет|сырник|блин/.test(value)) return "Завтраки";
  if (/варень|маринов|квашен|заготов|на зиму/.test(value)) return "Заготовки";
  return "Вторые блюда";
}
function duration(value: unknown) {
  const raw = String(value || "").trim();
  const match = raw.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i);
  if (!match || !match[0]) return raw;
  return [match[1] && `${match[1]} дн.`, match[2] && `${match[2]} ч`, match[3] && `${match[3]} мин`].filter(Boolean).join(" ") || raw;
}
function recipeRows(value: unknown, depth = 0): Record<string, unknown>[] {
  if (depth > 20 || !value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap(item => recipeRows(item, depth + 1));
  const row = value as Record<string, unknown>;
  const types = Array.isArray(row["@type"]) ? row["@type"] : [row["@type"]];
  if (types.some(type => /(?:^|\/)Recipe$/i.test(String(type)))) return [row];
  return [row.mainEntity, row["@graph"], row.itemListElement, row.item].flatMap(item => recipeRows(item, depth + 1));
}
export function extractTextRecipe(text: string, titleHint: string): ImportedRecipe | null {
  const lines = text.split(/\n+/).map(cleanLine).filter(Boolean);
  const start = lines.findIndex(line => ingredientHeading.test(line));
  const instruction = lines.findIndex((line, i) => i > start && stepHeading.test(line));
  if (start < 0 || instruction <= start) return null;
  const inlineIngredients = lines[start].replace(ingredientHeading, "").trim();
  const ingredients = sectionLines([inlineIngredients, ...lines.slice(start + 1, instruction)].join("\n")).filter(line => line.length > 1 && line.length < 240).slice(0, 80);
  const nextIngredients = lines.findIndex((line, i) => i > instruction && ingredientHeading.test(line));
  const inlineStep = lines[instruction].replace(stepHeading, "").trim();
  let steps = sectionLines([inlineStep, ...lines.slice(instruction + 1, nextIngredients < 0 ? undefined : nextIngredients)].join("\n")).filter(line => line.length > 2 && line.length < 900).slice(0, 60);
  if (steps.length === 1) steps = steps[0].split(/(?<=[.!?])\s+(?=[А-ЯЁ])/).map(cleanLine).filter(line => line.length > 8);
  const title = titleHint.replace(/\s*[|—–-]\s*(рецепт|готовим|еда|кулинар).*/i, "").replace(/^рецепт\s*[:—–-]?\s*/i, "").trim();
  if (!title || /^(telegram|instagram|войти|авториз)/i.test(title) || ingredients.length < 2 || !steps.length) return null;
  const time = text.match(/(?:общее время|время приготовления|готовить)\s*[:—–-]?\s*((?:около\s*)?\d+\s*(?:мин(?:ут[а-я]*)?|ч(?:ас[а-я]*)?))/i)?.[1] || "Время не указано";
  return { title, category: category(title, text), time, ingredients, steps };
}

export function extractRecipePage(html: string, sourceUrl = "") {
  const videoDescription = youtubeRecipeDescription(html, sourceUrl);
  if (videoDescription) {
    const text = [videoDescription.title, ...sectionLines(videoDescription.text)].filter(Boolean).join("\n").slice(0, 28_000);
    return { title: videoDescription.title, text, recipe: extractTextRecipe(text, videoDescription.title) || undefined, image: "", noRecipeText: text.length < 80, allowPartialRecipe: true };
  }
  const document = parse(html);
  const all = [...walk(document, false)];
  const meta = (name: string) => all.find(node => node.tagName === "meta" && (attr(node, "property") || attr(node, "name")).toLowerCase() === name)?.attrs.find(a => a.name === "content")?.value.trim() || "";
  const visible = [...walk(document)];
  const heading = visible.find(node => {
    if (node.tagName !== "h1") return false;
    for (let parent = node.parentNode; parent && element(parent); parent = parent.parentNode) if (/^(?:main|article)$/.test(parent.tagName)) return true;
    return false;
  }) || visible.find(node => node.tagName === "h1");
  const title = cleanText(heading ? textOf(heading) : meta("og:title") || meta("twitter:title") || rawText(all.find(node => node.tagName === "title") || document));
  const rows: Record<string, unknown>[] = [];
  for (const node of all) {
    if (node.tagName !== "script" || attr(node, "type").toLowerCase() !== "application/ld+json") continue;
    try { rows.push(...recipeRows(JSON.parse(rawText(node)))); } catch { /* Try other structured data blocks. */ }
  }
  // Recipe lists can appear before the actual page's recipe. Prefer its title
  // or URL rather than silently importing the first recommendation.
  const normalized = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const score = (row: Record<string, unknown>) => {
    const name = normalized(plain(row.name));
    let result = name && normalized(title).includes(name) ? 10 : 0;
    const words = name.split(" ").filter(word => word.length > 2);
    const headingWords = new Set(normalized(title).split(" "));
    if (words.length && words.filter(word => headingWords.has(word)).length / words.length >= 0.6) result += 5;
    if (sourceUrl && [row.url, row["@id"]].some(value => typeof value === "string" && value.split("#")[0] === sourceUrl.split("#")[0])) result += 20;
    return result;
  };
  for (const row of rows.sort((a, b) => score(b) - score(a))) {
    if (heading && score(row) === 0) continue;
    const ingredients = list(row.recipeIngredient || row.ingredients);
    const steps = list(row.recipeInstructions || row.instructions);
    const name = plain(row.name);
    if (!name || !ingredients.length || !steps.length) continue;
    const imageValue = Array.isArray(row.image) ? row.image[0] : row.image;
    const image = typeof imageValue === "string" ? imageValue : imageValue && typeof imageValue === "object" ? String((imageValue as Record<string, unknown>).url || "") : "";
    const recipe: ImportedRecipe = { title: name, category: category(name, ingredients.join(" ")), time: duration(row.totalTime || row.cookTime || row.prepTime) || "Время не указано", ingredients, steps };
    return { title: name, recipe, image: image || meta("og:image"), text: "", noRecipeText: false };
  }

  const candidates = visible.filter(node => /^(?:article|main|body)$/.test(node.tagName) || /(?:^|[\s_-])(?:recipe(?:-card|-container)?|tasty-recipes)(?:[\s_-]|$)/i.test(`${attr(node, "id")} ${attr(node, "class")}`) || /(?:^|\/)Recipe\b/i.test(attr(node, "itemtype")))
    .map(node => ({ node, text: cleanText(textOf(node)) }))
    .filter(candidate => candidate.text.length > 30);
  const titleMatch = (text: string) => !!title && normalized(text).includes(normalized(title));
  const bounded = candidates.filter(candidate => candidate.text.split("\n").some(line => ingredientHeading.test(line)) && candidate.text.split("\n").some(line => stepHeading.test(line))).sort((a, b) => Number(titleMatch(b.text)) - Number(titleMatch(a.text)) || a.text.length - b.text.length);
  const selected = bounded[0] || candidates.find(candidate => candidate.node.tagName === "article") || candidates.find(candidate => candidate.node.tagName === "main") || candidates.find(candidate => candidate.node.tagName === "body");
  let text = selected?.text || "";
  if (bounded.length) {
    const lines = text.split("\n");
    const start = lines.findIndex(line => ingredientHeading.test(line));
    const end = lines.findIndex((line, i) => i > start && endHeading.test(line));
    text = [title, ...lines.slice(start, end < 0 ? undefined : end).filter(line => !noiseLine.test(line))].join("\n");
  } else {
    // Open social posts often put their caption in metadata instead of the
    // article body. Keep the caption, not the whole page's navigation.
    const caption = visible.find(node => /(?:^|\s)tgme_widget_message_text(?:\s|$)/.test(attr(node, "class")));
    const description = meta("og:description") || meta("description");
    if (caption) text = cleanText(textOf(caption));
    else if (/instagram\.com|(?:^|\/)t\.me\//i.test(sourceUrl) && description) text = description;
    text = [title, sectionLines(text).join("\n")].filter(Boolean).join("\n");
  }
  text = text.slice(0, 28_000);
  const recipe = extractTextRecipe(text, title);
  return { title, recipe: recipe || undefined, image: meta("og:image"), text, noRecipeText: text.length < 80 };
}
