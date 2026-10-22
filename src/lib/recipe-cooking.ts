export function recipeMinutes(value:string):number|null {
  const text=value.toLocaleLowerCase('ru').replace(/,/g,'.');
  let total=0,found=false;
  for(const match of text.matchAll(/(\d+(?:\.\d+)?)\s*(?:[-–—]\s*(\d+(?:\.\d+)?))?\s*(час(?:а|ов)?|ч|мин(?:ут(?:а|ы|у)?)?|м)\.?(?!\p{L})/gu)){
    found=true;const amount=Number(match[2]||match[1]);total+=amount*(match[3].startsWith('ч')?60:1);
  }
  return found&&total>0&&total<=10080?Math.ceil(total):null;
}
export type DinnerFilters={maxMinutes:number|null;ingredient:string;noOven:boolean};
type DinnerRecipe={title:string;time:string;ingredients:string[];steps:string[]};
const clean=(value:string)=>value.normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
export function dinnerChoices<T extends DinnerRecipe>(recipes:T[],filters:DinnerFilters):T[]{
  const ingredient=clean(filters.ingredient);
  return recipes.filter(recipe=>{
    if(ingredient&&!recipe.ingredients.some(item=>clean(item).includes(ingredient)))return false;
    if(filters.maxMinutes!==null){const minutes=recipeMinutes(recipe.time);if(minutes===null||minutes>filters.maxMinutes)return false;}
    if(filters.noOven){
      // Incomplete instructions cannot establish a no-oven recipe.
      if(!recipe.steps.length)return false;
      const text=clean(recipe.steps.join(' '));
      if(/духов|oven|выпека|выпечь|запека|запечь/.test(text))return false;
    }
    return true;
  });
}
export function timerSeconds(deadline:number,now=Date.now()):number{return Math.max(0,Math.ceil((deadline-now)/1000));}
export function timerLabel(seconds:number):string{
  const value=Math.max(0,Math.ceil(seconds));return `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
}
