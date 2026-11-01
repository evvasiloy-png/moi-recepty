export type ParsedRecipe = { title: string; category: string; time: string; ingredients: string[]; steps: string[] };

function asList(value: unknown, kind:'ingredients'|'steps'): string[] {
  if (Array.isArray(value)) return value.map(item=>{
    if(typeof item==='string')return item.trim();
    if(!item||typeof item!=='object')throw new Error('ИИ вернул список рецепта в неожиданном формате');
    const row=item as Record<string,unknown>;
    if(kind==='steps'){
      const text=row.text??row.instruction??row.description;
      if(typeof text!=='string')throw new Error('ИИ не передал текст шага приготовления');
      return text.trim();
    }
    const name=row.name??row.ingredient;
    if(typeof name!=='string'||!name.trim())throw new Error('ИИ не передал название ингредиента');
    const amount=row.quantity??row.amount;
    const quantity=typeof amount==='number'&&Number.isFinite(amount)?String(amount):typeof amount==='string'?amount.trim():'';
    const unit=typeof row.unit==='string'?row.unit.trim():'';
    return quantity?`${name.trim()} — ${quantity}${unit?' '+unit:''}`:name.trim();
  }).filter(Boolean);
  if (typeof value !== "string") return [];
  const cleaned=value.trim();
  if(!cleaned)return [];
  const lines=cleaned.split(/\n+|(?=\s*\d+[.)]\s+)/).map(item=>item.replace(/^[\s•*\-–—]+/,"").replace(/^\d+[.)]\s+/,"").trim()).filter(Boolean);
  return lines.length?lines:[cleaned];
}

export function parseWrittenRecipe(text: string, allowPartial = false): ParsedRecipe {
  const candidate = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = candidate.indexOf("{"); const end = candidate.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("ИИ вернул ответ в неожиданном формате");
  const source=candidate.slice(start,end+1);
  let decoded:unknown;
  try{decoded=JSON.parse(source);}catch{
    const repaired=source.replace(/[“”«»]/g,'"').replace(/[‘’]/g,"'").replace(/,\s*([}\]])/g,"$1");
    decoded=JSON.parse(repaired);
  }
  if(!decoded||typeof decoded!=="object")throw new Error("Не удалось выделить рецепт");
  const wrapper=decoded as Record<string,unknown>;
  const value=(wrapper.recipe&&typeof wrapper.recipe==="object"?wrapper.recipe:wrapper) as Record<string,unknown>;
  if(value.error==="no_recipe")throw new Error("В тексте не найден рецепт с ингредиентами и приготовлением. Загрузите снимок текста рецепта или заполните его во вкладке «Текст»");
  const title=String(value.title||value.name||"").trim();
  const ingredients=asList(value.ingredients,'ingredients');const steps=asList(value.steps||value.instructions||value.preparation,'steps');
  if(!title||(allowPartial?!ingredients.length&&!steps.length:!ingredients.length||!steps.length))throw new Error("Не удалось выделить рецепт");
  return {title,category:String(value.category||"Вторые блюда").trim(),time:String(value.time||value.cookingTime||"Время не указано").trim(),ingredients,steps};
}
