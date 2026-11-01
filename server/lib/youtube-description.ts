export function youtubeVideoId(value: string): string | null {
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol)) return null;
    if (url.hostname === "youtu.be") return url.pathname.match(/^\/([\w-]{11})\/?$/)?.[1] || null;
    if (!/^(?:www\.|m\.)?youtube\.com$/i.test(url.hostname)) return null;
    const id=url.pathname==="/watch"?url.searchParams.get("v"):url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})\/?$/)?.[1];
    return id&&/^[\w-]{11}$/.test(id)?id:null;
  } catch { return null; }
}
export function isYouTubeRecipeLink(value:string):boolean{return !!youtubeVideoId(value);}
export function youtubeRecipePages(value:string):URL[]{const id=youtubeVideoId(value);return id?[new URL(`https://www.youtube.com/watch?v=${id}`),new URL(`https://www.youtube.com/shorts/${id}`),new URL(`https://www.youtube.com/embed/${id}`)]:[];}
export function isGenericVideoDescription(text:string):boolean{return /^(?:Enjoy the videos and music (?:that )?you love|Смотрите любимые видео, слушайте любимую музыку|Share your videos with friends, family)/i.test(text.trim());}

// Read embedded data as JSON. Never evaluate page scripts or their commands.
export function assignedData(html: string, name: string): unknown {
  const pattern = new RegExp(`\\b${name}\\s*=\\s*`, "g");
  for (const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    pattern.lastIndex = 0;
    const assignment = pattern.exec(script[1]);
    if (!assignment) continue;
    const start = pattern.lastIndex;
    if (script[1][start] !== "{") continue;
    let depth = 0, quoted = false, escaped = false;
    for (let i = start; i < script[1].length; i++) {
      const char = script[1][i];
      if (quoted) { if (escaped) escaped = false; else if (char === "\\") escaped = true; else if (char === '"') quoted = false; continue; }
      if (char === '"') quoted = true;
      else if (char === "{") depth++;
      else if (char === "}" && --depth === 0) {
        try { return JSON.parse(script[1].slice(start, i + 1)); } catch { break; }
      }
    }
  }
  return null;
}
function row(value: unknown): Record<string, unknown> { return value && typeof value === "object" ? value as Record<string, unknown> : {}; }
function richText(value: unknown): string {
  const text = row(value);
  if (typeof text.simpleText === "string") return text.simpleText;
  if (typeof text.content === "string") return text.content;
  return Array.isArray(text.runs) ? text.runs.map(run => typeof row(run).text === "string" ? row(run).text : "").join("") : "";
}
function descriptionFromData(value: unknown, depth = 0): string {
  if (!value || typeof value !== "object" || depth > 24) return "";
  const data = row(value);
  const secondary = row(data.videoSecondaryInfoRenderer);
  const expanded = row(data.expandableVideoDescriptionBodyRenderer);
  const description = richText(secondary.description) || richText(expanded.attributedDescription) || richText(expanded.descriptionBodyText);
  if (description) return description;
  for (const child of Object.values(data)) { const found = descriptionFromData(child, depth + 1); if (found) return found; }
  return "";
}
export function youtubeRecipeDescription(html: string, url: string): { title: string; text: string } | null {
  if (!isYouTubeRecipeLink(url)) return null;
  const player = row(assignedData(html, "ytInitialPlayerResponse"));
  const details = row(player.videoDetails);
  const microformat = row(row(player.microformat).playerMicroformatRenderer);
  const description = (typeof details.shortDescription === "string" ? details.shortDescription : "") || richText(microformat.description) || descriptionFromData(assignedData(html, "ytInitialData"));
  if (!description.trim()||isGenericVideoDescription(description)) return null;
  return { title: typeof details.title === "string" ? details.title : richText(microformat.title), text: description.trim().slice(0, 28_000) };
}
