'use client';
import {useState} from 'react';
import Image from '../demo-image';
import {Clock3,ImagePlus,Pencil,RotateCcw,Search,Timer,Trash2,X} from 'lucide-react';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Textarea} from './ui/textarea';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from './ui/dialog';
import {RecipeCookingMode} from './recipe-cooking-mode';
import {RecipePdfButton} from './recipe-pdf-button';
import {freshDemoRecipes,type DemoRecipe} from '@/lib/buyer-demo';
import {DemoCabinet} from './demo-cabinet';
import type {RecipeSort} from '@/lib/recipe-collection';
import {DemoImport} from './demo-import';
import {cardImages} from '@/lib/card-images';
import {visibleRecipes,chooseDinnerRecipe} from '@/lib/recipe-collection';
import {dinnerChoices} from '@/lib/recipe-cooking';

const multiline=(value:string)=>value.split('\n').map(line=>line.trim()).filter(Boolean);


export function BuyerDemo(){
  const [recipes,setRecipes]=useState(freshDemoRecipes);
  const [sort,setSort]=useState<RecipeSort>('alphabetical'),[cabinet,setCabinet]=useState(false),[previous,setPrevious]=useState<Record<string,DemoRecipe>>({});
  const [query,setQuery]=useState(''),[category,setCategory]=useState('Все');
  const [detail,setDetail]=useState<DemoRecipe|null>(null),[cooking,setCooking]=useState<DemoRecipe|null>(null);
  const [open,setOpen]=useState(false);
  const [photoPicker,setPhotoPicker]=useState(false);
  const [notice,setNotice]=useState(''),[formError,setFormError]=useState('');
  const [editing,setEditing]=useState<DemoRecipe|null>(null);
  const [dinnerOpen,setDinnerOpen]=useState(false),[ingredient,setIngredient]=useState(''),[quick,setQuick]=useState(false),[noOven,setNoOven]=useState(false);
  const categories=['Все',...new Set(recipes.map(recipe=>recipe.category))];
  const shown=visibleRecipes(recipes,category,query,sort);
  const dinner=dinnerChoices(recipes,{ingredient,maxMinutes:quick?20:null,noOven});
  function startImport(){setOpen(true);setNotice('');setFormError('');}
  function saveImported(recipe:DemoRecipe){setRecipes(current=>[...current,recipe]);setCategory('Все');setQuery('');setOpen(false);setDetail(recipe);setNotice('Учебный рецепт сохранён. Можно редактировать и открыть «Готовлю».');}
  function saveEdit(){
    if(!editing)return;
    const changed={...editing,title:editing.title.trim(),ingredients:multiline(editing.ingredients.join('\n')),steps:multiline(editing.steps.join('\n'))};
    if(!changed.title||!changed.ingredients.length||!changed.steps.length){setFormError('Укажите название, ингредиенты и приготовление.');return;}
    const old=recipes.find(r=>r.id===changed.id);if(old)setPrevious(current=>({...current,[changed.id]:structuredClone(old)}));setRecipes(current=>current.map(recipe=>recipe.id===changed.id?changed:recipe));setDetail(changed);setEditing(null);setNotice('Изменения сохранены в демонстрации.');
  }
  function reset(){setRecipes(freshDemoRecipes());setPrevious({});setCabinet(false);setSort('alphabetical');setCategory('Все');setQuery('');setOpen(false);setDetail(null);setCooking(null);setEditing(null);setDinnerOpen(false);setIngredient('');setQuick(false);setNoOven(false);setFormError('');setNotice('Примеры восстановлены. Демонстрацию можно пройти заново.');}
  return <main className="min-h-screen bg-background pb-16 text-foreground">
    <section aria-label="О демонстрации" className="border-b border-border bg-card px-4 py-4">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 sm:px-4">
        <div><h1 className="font-display text-xl text-primary">Мои рецепты · Демонстрация</h1><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Попробуйте создание рецепта без регистрации. Распознавание имитируется на готовых примерах — ИИ не вызывается. Изменения остаются только в этой вкладке.</p></div>
        <Button variant="outline" className="min-h-11" onClick={()=>setCabinet(true)}>Кабинет и копия коллекции</Button><Button variant="outline" className="min-h-11" onClick={reset}><RotateCcw size={17}/>Начать заново</Button>
      </div>
    </section>
    <section aria-label="С чего начать" className="mx-auto max-w-6xl px-4 pt-6 sm:px-8">
      <div className="rounded-2xl border-2 border-primary/30 bg-card p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-2xl text-primary sm:text-3xl">Все ваши рецепты — в одном месте</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed sm:text-base">Собирайте рецепты из текста, фото, видео и голосовых сообщений, готовьте по шагам с таймером и сохраняйте в PDF.</p>
      </div>
    </section>
    <header className="kitchen-hero relative border-b border-border">
      <picture className="kitchen-scene">
        <source media="(max-width: 640px)" srcSet="soviet-kitchen-mobile.png" width={1086} height={1448}/>
        <img src="soviet-kitchen-hero.png" alt="Кухонная полка с растением, эмалированной кастрюлей, кружкой и клетчатым полотенцем" width={2172} height={724} fetchPriority="high"/>
      </picture>
      <div className="kitchen-hero-actions"><div className="hero-sign">
        <Button variant="outline" className="hero-action-button" onClick={startImport}><Image src="soviet-recipe-notebook.png" alt="" width={76} height={76} className="hero-action-icon object-contain"/><span className="hero-action-label font-display">Добавить<br/>рецепт</span></Button>
        <Button variant="outline" className="hero-action-button" onClick={()=>setDinnerOpen(true)}><Image src="soviet-ladle.png" alt="" width={76} height={76} className="hero-action-icon object-contain"/><span className="hero-action-label font-display">Что<br/>на ужин?</span></Button>
      </div></div>
    </header>
    <div className="recipe-worktop mx-auto max-w-6xl px-4 pt-6 sm:px-8">
      <p className="text-sm text-muted-foreground">Откройте рецепт → «Готовлю» или «Сохранить в PDF». Нажмите «Добавить рецепт», попробуйте ручной ввод, фото блюда, скриншоты, текст, диктовку, аудио, видео или ссылку и пройдите учебный сценарий.</p>
      {notice&&<p role="status" className="mt-4 rounded-xl border border-primary/25 bg-card p-3 text-sm text-primary">{notice}</p>}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-3xl">Рецепты</h2><label className="relative w-full sm:w-72"><span className="sr-only">Поиск по названию или ингредиенту</span><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Название или ингредиент…" className="min-h-11 pl-10"/></label></div>
      <label className="mt-4 grid max-w-xs gap-2 text-sm">Сортировка<select className="min-h-11 rounded-lg border bg-card px-3" value={sort} onChange={e=>setSort(e.target.value as RecipeSort)}><option value="alphabetical">По алфавиту</option><option value="newest">Сначала новые</option><option value="oldest">Сначала старые</option><option value="simple">Сначала простые</option></select></label><nav aria-label="Категории" className="mt-5 flex flex-wrap gap-2">{categories.map(value=><button key={value} onClick={()=>setCategory(value)} aria-pressed={category===value} className={`min-h-11 rounded-full px-4 py-2 text-sm font-medium ${category===value?'bg-foreground text-background':'border border-border bg-card'}`}>{value}</button>)}</nav>
      {shown.length?<section className="recipe-grid mt-5 grid grid-cols-2 gap-3 p-3 sm:gap-5 sm:p-5 lg:grid-cols-3" aria-label="Демонстрационные рецепты">{shown.map(recipe=><button key={recipe.id} onClick={()=>setDetail(recipe)} className="recipe-card group text-left"><div className="relative aspect-[4/3] overflow-hidden"><Image src={recipe.image||"soviet-place-setting.png"} alt="" fill className="object-cover"/></div><div className="p-3 sm:p-5"><span className="text-[11px] font-semibold uppercase tracking-wider text-primary sm:text-xs">{recipe.category}</span><h3 className="mt-1 font-display text-base leading-tight sm:text-xl">{recipe.title}</h3><p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground sm:text-sm"><Clock3 size={14}/>{recipe.time}</p></div></button>)}</section>:<p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center">Ничего не нашлось. Измените поиск или категорию.</p>}
    </div>
    {cabinet&&<DemoCabinet recipes={recipes} onRestore={r=>{setRecipes(r);setCategory('Все');setQuery('');setPrevious({});}} onClose={()=>setCabinet(false)}/>}
    {open&&<DemoImport onClose={()=>setOpen(false)} onSave={saveImported}/>}
    <Dialog open={Boolean(detail)&&!editing&&!cooking} onOpenChange={value=>{if(!value){setDetail(null);setPhotoPicker(false);}}}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
      {detail&&<>{notice&&<p role="status" className="rounded-xl bg-secondary p-3 text-sm">{notice}</p>}<DialogHeader><DialogTitle className="font-display text-2xl">{detail.title}</DialogTitle><DialogDescription>{detail.category} · {detail.time}</DialogDescription></DialogHeader>
        <Button className="min-h-12" onClick={()=>setCooking(detail)}><Timer/>Готовлю</Button>
        <section><h3 className="font-display text-xl">Ингредиенты</h3><ul className="mt-3 list-disc space-y-2 pl-5">{detail.ingredients.map((item,index)=><li key={index}>{item}</li>)}</ul></section>
        <section><h3 className="font-display text-xl">Приготовление</h3><ol className="mt-3 list-decimal space-y-3 pl-5">{detail.steps.map((step,index)=><li key={index}>{step}</li>)}</ol></section>
        <RecipePdfButton recipe={detail}/>
        {detail.source&&<p className="text-sm">Источник: {detail.source}. Подготовленный пример, площадка не опрашивается.</p>}
        {detail.sourceImages&&<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{detail.sourceImages.map((image,i)=><div key={image} className="relative"><Button variant="outline" className="h-auto min-h-24 w-full flex-col p-2" onClick={()=>{const changed={...detail,image,sourceImages:[image,...detail.sourceImages!.filter(v=>v!==image)]};setPrevious(p=>({...p,[detail.id]:structuredClone(detail)}));setDetail(changed);setRecipes(r=>r.map(v=>v.id===detail.id?changed:v));}}><img src={image} alt={'Фото '+(i+1)} className="h-12 w-full object-contain"/><span className="text-xs">{image===detail.image?'Обложка':'Сделать обложкой'}</span></Button><button type="button" aria-label={'Удалить фото '+(i+1)} title="Удалить фото" onClick={()=>{const rest=detail.sourceImages!.filter(v=>v!==image);const changed={...detail,image:detail.image===image?(rest[0]||'soviet-place-setting.png'):detail.image,sourceImages:rest.length?rest:undefined};setPrevious(p=>({...p,[detail.id]:structuredClone(detail)}));setDetail(changed);setRecipes(r=>r.map(v=>v.id===detail.id?changed:v));setNotice('Фото удалено из карточки рецепта. Демонстрация: изменения остаются только в этой вкладке.');}} className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-full border border-border bg-card text-destructive shadow-sm hover:bg-destructive hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><X size={16}/></button></div>)}</div>}
        <div className="grid gap-2">
          <Button variant="outline" className="min-h-11" aria-expanded={photoPicker} onClick={()=>setPhotoPicker(v=>!v)}><ImagePlus size={17}/>Добавить фото</Button>
          {photoPicker&&<fieldset className="grid gap-2 rounded-xl border border-border p-3"><legend className="px-1 text-sm font-semibold">Демонстрационные фото</legend><p className="text-xs text-muted-foreground">Выберите готовое фото — оно станет обложкой карточки. Личные файлы с устройства не открываются.</p><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{cardImages.map(item=><button key={item.src} type="button" aria-label={item.label} aria-pressed={detail.image===item.src} title={item.label} onClick={()=>{const changed={...detail,image:item.src,sourceImages:[item.src,...(detail.sourceImages||[]).filter(v=>v!==item.src)]};setPrevious(p=>({...p,[detail.id]:structuredClone(detail)}));setDetail(changed);setRecipes(r=>r.map(v=>v.id===detail.id?changed:v));setPhotoPicker(false);setNotice('Фото «'+item.label+'» стало обложкой карточки. Демонстрация: используется заранее подготовленное фото, файлы с устройства не открываются.');}} className={`overflow-hidden rounded-xl border-2 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${detail.image===item.src?'border-primary':'border-transparent'}`}><img src={item.src} alt={item.label} className="aspect-[4/3] w-full object-cover"/><span className="sr-only">{item.label}</span></button>)}</div></fieldset>}
        </div>
        <Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText([detail.title,'Ингредиенты:',...detail.ingredients,'Приготовление:',...detail.steps].join('\n'));setNotice('Текст рецепта скопирован.');}catch{setNotice('Браузер не разрешил копирование. Выделите текст карточки вручную.');}}}>Скопировать текст рецепта</Button>
        <Button variant="outline" disabled={!previous[detail.id]} onClick={()=>{const restored=structuredClone(previous[detail.id]);setPrevious(p=>({...p,[detail.id]:structuredClone(detail)}));setDetail(restored);setRecipes(r=>r.map(v=>v.id===restored.id?restored:v));setNotice('Предыдущая версия восстановлена в демо.');}}>Вернуть предыдущую версию</Button>
        <Button variant="outline" onClick={()=>{setEditing({...detail,ingredients:[...detail.ingredients],steps:[...detail.steps,'Подавайте сразу после приготовления.']});setFormError('');setNotice('Учебная ИИ-правка: добавлен заранее подготовленный шаг подачи. Настоящий ИИ не вызывался.');}}>Попробовать ИИ-правку: добавить подачу</Button>
        <Button variant="outline" className="min-h-12" onClick={()=>{setEditing({...detail,ingredients:[...detail.ingredients],steps:[...detail.steps]});setFormError('');}}><Pencil/>Редактировать</Button>
        <Button variant="outline" className="min-h-11 text-destructive" onClick={()=>{setRecipes(current=>current.filter(recipe=>recipe.id!==detail.id));setDetail(null);setCategory('Все');setNotice('Пример удалён. «Начать заново» вернёт исходную коллекцию.');}}><Trash2/>Удалить пример</Button>
      </>}
    </DialogContent></Dialog>
    <Dialog open={Boolean(editing)} onOpenChange={value=>{if(!value)setEditing(null);}}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle className="font-display text-2xl">Редактировать рецепт</DialogTitle><DialogDescription>Изменения сохраняются только до обновления страницы.</DialogDescription></DialogHeader>
      {editing&&<>{notice&&<p role="status" className="rounded-xl bg-secondary p-3 text-sm">{notice}</p>}<label className="grid gap-2 font-semibold">Название<Input value={editing.title} onChange={event=>setEditing({...editing,title:event.target.value})}/></label><label className="grid gap-2 font-semibold">Категория<Input value={editing.category} onChange={event=>setEditing({...editing,category:event.target.value})}/></label><label className="grid gap-2 font-semibold">Время<Input value={editing.time} onChange={event=>setEditing({...editing,time:event.target.value})}/></label><label className="grid gap-2 font-semibold">Ингредиенты<Textarea rows={6} value={editing.ingredients.join('\n')} onChange={event=>setEditing({...editing,ingredients:event.target.value.split('\n')})}/></label><label className="grid gap-2 font-semibold">Приготовление<Textarea rows={7} value={editing.steps.join('\n')} onChange={event=>setEditing({...editing,steps:event.target.value.split('\n')})}/></label><fieldset className="grid gap-2"><legend className="font-semibold">Фото карточки рецепта</legend><div className="grid grid-cols-4 gap-2 sm:grid-cols-5">{cardImages.map(item=><button key={item.src} type="button" aria-label={'Выбрать фото «'+item.label+'»'} aria-pressed={editing.image===item.src} title={item.label} onClick={()=>setEditing({...editing,image:item.src})} className={`overflow-hidden rounded-xl border-2 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${editing.image===item.src?'border-primary':'border-transparent'}`}><img src={item.src} alt={item.label} className="aspect-square w-full object-cover"/><span className="sr-only">{item.label}</span></button>)}</div><p className="text-xs text-muted-foreground">Выберите готовое демо-фото для карточки. Личные файлы с устройства не открываются.</p></fieldset><Button className="min-h-12" onClick={saveEdit}>Сохранить изменения</Button><Button variant="outline" className="min-h-11" onClick={()=>setEditing(null)}>Отмена</Button></>}
      {formError&&<p role="alert" className="text-sm text-destructive">{formError}</p>}
    </DialogContent></Dialog>
    <Dialog open={dinnerOpen} onOpenChange={setDinnerOpen}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle className="font-display text-2xl">Что на ужин?</DialogTitle><DialogDescription>Подберите блюдо из демонстрационных рецептов.</DialogDescription></DialogHeader>
      <label className="grid gap-2 font-semibold">Что есть под рукой?<Input value={ingredient} onChange={event=>setIngredient(event.target.value)} placeholder="Например, томаты"/></label>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={quick} onChange={event=>setQuick(event.target.checked)} className="size-5"/>До 20 минут</label>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={noOven} onChange={event=>setNoOven(event.target.checked)} className="size-5"/>Без духовки</label>
      <p role="status" className="text-sm">Подходит рецептов: {dinner.length}</p><Button disabled={!dinner.length} className="min-h-12" onClick={()=>{setDetail(chooseDinnerRecipe(dinner,detail?.id));setDinnerOpen(false);}}>Выбрать блюдо</Button>
    </DialogContent></Dialog>
    <footer className="mx-auto mt-8 max-w-6xl px-4 text-sm"><a className="inline-flex min-h-11 items-center text-primary underline" href="demo-notice.html">О данных и демонстрации</a><p className="text-muted-foreground">Поля работают локально; загрузка сайта передаёт хостингу технические запросы.</p></footer>
    {cooking&&<RecipeCookingMode recipe={cooking} onClose={()=>setCooking(null)}/>}
  </main>;
}
