type IdentifiedRecipe = { id: string | number };
type SearchableRecipe = IdentifiedRecipe & { title: string; category: string; ingredients: string[]; createdAt?: string };
export type RecipeSort = 'alphabetical' | 'newest' | 'oldest' | 'simple';

function searchText(value:string){return value.normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();}

export function visibleRecipes<T extends SearchableRecipe>(recipes: T[], category: string, query: string, sort: RecipeSort): T[] {
  return recipes.filter(recipe => (category === 'Все' || recipe.category === category) && searchText(`${recipe.title} ${recipe.ingredients.join(" ")}`).includes(searchText(query)))
    .sort((a, b) => {
      if (sort === 'newest') return (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0);
      if (sort === 'oldest') return (Date.parse(a.createdAt || '') || 0) - (Date.parse(b.createdAt || '') || 0);
      if (sort === 'simple') return a.ingredients.length - b.ingredients.length || a.title.localeCompare(b.title, 'ru', { sensitivity: 'base' });
      return a.title.localeCompare(b.title, 'ru', { sensitivity: 'base' });
    });
}

export function chooseDinnerRecipe<T extends IdentifiedRecipe>(recipes: T[], previousId?: string | number, random = Math.random): T | null {
  const alternatives = recipes.filter(recipe => recipe.id !== previousId);
  const choices = alternatives.length ? alternatives : recipes;
  return choices[Math.floor(random() * choices.length)] || null;
}

