export function extractRecipe(note: string) {
  const lines = note.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const ingredientHeader = lines.findIndex((line) => /^ингредиент/i.test(line));
  const stepHeader = lines.findIndex((line, index) => index > ingredientHeader && /^(как приготовить|приготовление|способ приготовления|рецепт)/i.test(line));
  const clean = (line:string) => line.replace(/^[•*▫️\-–—\s]+/, "").replace(/^\d+[.)]\s+/, "").trim();
  const titleSource = ingredientHeader > 0 ? lines.slice(0, ingredientHeader).find((line) => line.length > 3) : lines[0];
  const ingredientLines = ingredientHeader >= 0 ? lines.slice(ingredientHeader + 1, stepHeader >= 0 ? stepHeader : lines.length).map(clean).filter(Boolean) : lines.slice(1).filter((line) => /\d+\s*(г|гр|кг|мл|л|шт|ч\.?\s*л|ст\.?\s*л)|по вкусу|щепотк/i.test(line)).map(clean);
  const rawSteps = stepHeader >= 0 ? lines.slice(stepHeader + 1) : lines.slice(1).filter((line) => !ingredientLines.includes(clean(line)));
  const steps = rawSteps.map(clean).filter((line) => line.length > 2 && !/^ингредиент/i.test(line));
  return { title: titleSource?.replace(/^рецепт[:\s-]*/i, "") || "Новый рецепт", ingredients: ingredientLines, steps };
}

export function recipeDraftLists(draft: {ingredients:string;steps:string}, fallback: {ingredients:string[];steps:string[]}, touched:boolean) {
  const lines=(value:string)=>value.split(/\n+/).map(line=>line.trim()).filter(Boolean);
  const ingredients=lines(draft.ingredients),steps=lines(draft.steps);
  return {ingredients:touched?ingredients:ingredients.length?ingredients:fallback.ingredients,steps:touched?steps:steps.length?steps:fallback.steps};
}
