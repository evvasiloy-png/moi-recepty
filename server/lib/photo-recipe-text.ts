// Package labels alone are not a written recipe: require recipe context and
// multiple explicit ingredient quantities before selecting text recognition.
export function hasWrittenRecipe(text: string): boolean {
  const headings = /ингредиент|рецепт|бисквит|мусс|состав|приготовлен|ingredients|recipe|directions/i.test(text);
  const quantities = text.match(/\d+(?:[.,]\d+)?\s*(?:кг|гр?\.?|мл|литр|шт\.?|яйц[ао]?|ст\.?\s*л|ч\.?\s*л|kg|grams?|ml|eggs?)(?=$|[\s.,;:/%])/giu) || [];
  return headings && quantities.length >= 2;
}

export function missingPhotoRecipeFields(recipe: { ingredients: string[]; steps: string[] }): string[] {
  return [!recipe.ingredients.length && "На снимке не найден список ингредиентов. Добавьте его самостоятельно.", !recipe.steps.length && "На снимке не найдены шаги приготовления. Добавьте их текстом, голосом или ещё одним скриншотом."].filter((value): value is string => !!value);
}
