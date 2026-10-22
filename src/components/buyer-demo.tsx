'use client';
import {useState} from 'react';
import Image from '../demo-image';
import {ArrowLeft,Camera,Clock3,FileVideo,ImagePlus,Link2,Mic,NotebookPen,Pencil,RotateCcw,Search,Timer,Trash2} from 'lucide-react';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Textarea} from './ui/textarea';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from './ui/dialog';
import {RecipeCookingMode} from './recipe-cooking-mode';
import {RecipePdfButton} from './recipe-pdf-button';
import {demoText,freshDemoRecipes,type DemoRecipe} from '@/lib/buyer-demo';
import {extractRecipe} from '@/lib/manual-recipe';
import {visibleRecipes,chooseDinnerRecipe} from '@/lib/recipe-collection';
import {dinnerChoices} from '@/lib/recipe-cooking';

type Mode='album'|'photo'|'text'|'audio-choice'|'audio'|'voice'|'video'|'link'|null;
const modes=[{id:'album',label:'Фото блюда и процесса',icon:Camera},{id:'photo',label:'Фото текста рецепта',icon:ImagePlus},{id:'text',label:'Текст',icon:NotebookPen},{id:'audio-choice',label:'Аудиорецепт',icon:Mic},{id:'video',label:'Видео',icon:FileVideo},{id:'link',label:'Ссылка',icon:Link2}] as const;
const headings: Record<Exclude<Mode,null>,string>={album:'Фото блюда и процесса',photo:'Фото текста рецепта',text:'Рецепт из текста','audio-choice':'Аудиорецепт',audio:'Загрузить аудио',voice:'Наговорить самому',video:'Видео',link:'Рецепт по ссылке'};
const multiline=(value:string)=>value.split('\n').map(line=>line.trim()).filter(Boolean);
const actionClass='h-auto min-h-12 whitespace-normal rounded-xl px-3 py-3';

export function BuyerDemo(){
  const [recipes,setRecipes]=useState(freshDemoRecipes);
  const [query,setQuery]=useState(''),[category,setCategory]=useState('Все');
  const [detail,setDetail]=useState<DemoRecipe|null>(null),[cooking,setCooking]=useState<DemoRecipe|null>(null);
  const [open,setOpen]=useState(false),[mode,setMode]=useState<Mode>(null),[note,setNote]=useState(demoText);
  const [filename,setFilename]=useState(''),[url,setUrl]=useState(''),[notice,setNotice]=useState(''),[formError,setFormError]=useState('');
  const [editing,setEditing]=useState<DemoRecipe|null>(null);
  const [dinnerOpen,setDinnerOpen]=useState(false),[ingredient,setIngredient]=useState(''),[quick,setQuick]=useState(false),[noOven,setNoOven]=useState(false);
  const categories=['Все',...new Set(recipes.map(recipe=>recipe.category))];
  const shown=visibleRecipes(recipes,category,query,'alphabetical');
  const dinner=dinnerChoices(recipes,{ingredient,maxMinutes:quick?20:null,noOven});
  function startImport(){setMode(null);setOpen(true);setFilename('');setUrl('');setFormError('');}
  function changeMode(next:Mode){setMode(next);setFilename('');setFormError('');}
  function saveText(){
    const parsed=extractRecipe(note);
    if(!parsed.ingredients.length||!parsed.steps.length){setFormError('Добавьте разделы «Ингредиенты» и «Приготовление».');return;}
    const recipe:DemoRecipe={...parsed,id:`demo-${crypto.randomUUID()}`,category:'Вторые блюда',time:'Время не указано',createdAt:new Date().toISOString()};
    setRecipes(current=>[...current,recipe]);setCategory('Все');setQuery('');setOpen(false);setDetail(recipe);setNotice('Рецепт добавлен в демонстрационную коллекцию.');
  }
  function saveEdit(){
    if(!editing)return;
    const changed={...editing,title:editing.title.trim(),ingredients:multiline(editing.ingredients.join('\n')),steps:multiline(editing.steps.join('\n'))};
    if(!changed.title||!changed.ingredients.length||!changed.steps.length){setFormError('Укажите название, ингредиенты и приготовление.');return;}
    setRecipes(current=>current.map(recipe=>recipe.id===changed.id?changed:recipe));setDetail(changed);setEditing(null);setNotice('Изменения сохранены в демонстрации.');
  }
  function reset(){setRecipes(freshDemoRecipes());setCategory('Все');setQuery('');setNote(demoText);setNotice('Примеры восстановлены.');}
  return <main className="min-h-screen bg-background pb-16 text-foreground">
    <section aria-label="О демонстрации" className="border-b border-border bg-card px-4 py-4">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 sm:px-4">
        <div><h1 className="font-display text-xl text-primary">Мои рецепты · Демонстрация</h1><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Попробуйте примеры без регистрации. Ваши изменения исчезнут после обновления страницы.</p></div>
        <Button variant="outline" className="min-h-11" onClick={reset}><RotateCcw size={17}/>Начать заново</Button>
      </div>
    </section>
    <header className="kitchen-hero relative border-b border-border">
      <div className="mx-auto flex max-w-6xl items-end justify-center px-4 pb-4 pt-40 sm:px-8 sm:pb-7 sm:pt-36"><div className="hero-sign">
        <Button variant="outline" className="hero-action-button" onClick={startImport}><Image src="/soviet-recipe-notebook.png" alt="" width={76} height={76} className="hero-action-icon object-contain"/><span className="hero-action-label font-display">Добавить<br/>рецепт</span></Button>
        <Button variant="outline" className="hero-action-button" onClick={()=>setDinnerOpen(true)}><Image src="/soviet-ladle.png" alt="" width={76} height={76} className="hero-action-icon object-contain"/><span className="hero-action-label font-display">Что<br/>приготовить?</span></Button>
      </div></div>
    </header>
    <div className="recipe-worktop mx-auto max-w-6xl px-4 pt-6 sm:px-8">
      <p className="text-sm text-muted-foreground">Откройте рецепт → «Готовлю» или «Сохранить в PDF». Через «Добавить рецепт» попробуйте текст и посмотрите варианты загрузки.</p>
      {notice&&<p role="status" className="mt-4 rounded-xl border border-primary/25 bg-card p-3 text-sm text-primary">{notice}</p>}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-3xl">Рецепты</h2><label className="relative w-full sm:w-72"><span className="sr-only">Поиск по названию или ингредиенту</span><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Название или ингредиент…" className="min-h-11 pl-10"/></label></div>
      <nav aria-label="Категории" className="mt-5 flex flex-wrap gap-2">{categories.map(value=><button key={value} onClick={()=>setCategory(value)} aria-pressed={category===value} className={`min-h-11 rounded-full px-4 py-2 text-sm font-medium ${category===value?'bg-foreground text-background':'border border-border bg-card'}`}>{value}</button>)}</nav>
      {shown.length?<section className="recipe-grid mt-5 grid grid-cols-2 gap-3 p-3 sm:gap-5 sm:p-5 lg:grid-cols-3" aria-label="Демонстрационные рецепты">{shown.map(recipe=><button key={recipe.id} onClick={()=>setDetail(recipe)} className="recipe-card group text-left"><div className="relative aspect-[4/3] overflow-hidden"><Image src="/soviet-place-setting.png" alt="" fill className="object-cover"/></div><div className="p-3 sm:p-5"><span className="text-[11px] font-semibold uppercase tracking-wider text-primary sm:text-xs">{recipe.category}</span><h3 className="mt-1 font-display text-base leading-tight sm:text-xl">{recipe.title}</h3><p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground sm:text-sm"><Clock3 size={14}/>{recipe.time}</p></div></button>)}</section>:<p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center">Ничего не нашлось. Измените поиск или категорию.</p>}
    </div>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
      {mode&&<Button variant="outline" className="min-h-12 w-full justify-start border-2 border-primary text-base text-primary" onClick={()=>changeMode(mode==='audio'||mode==='voice'?'audio-choice':null)}><ArrowLeft/>Назад</Button>}
      <DialogHeader><DialogTitle className="font-display text-2xl">{mode?headings[mode]:'Новый рецепт'}</DialogTitle><DialogDescription>{mode==='text'?'Вставьте текст или измените пример и сохраните его.':mode?'Посмотрите, как устроен этот способ добавления.':'Выберите способ добавления рецепта.'}</DialogDescription></DialogHeader>
      {mode===null&&<div className="grid grid-cols-2 gap-3">{modes.map(({id,label,icon:Icon})=><Button key={id} variant="outline" className={actionClass} onClick={()=>changeMode(id)}><Icon className="shrink-0"/>{label}</Button>)}</div>}
      {mode==='text'&&<><label className="grid gap-2 font-semibold">Текст рецепта<Textarea value={note} onChange={event=>setNote(event.target.value)} rows={12}/></label><Button className="min-h-12" onClick={saveText}>Сохранить рецепт в демо</Button></>}
      {mode==='audio-choice'&&<div className="grid grid-cols-2 gap-3"><Button variant="outline" className={actionClass} onClick={()=>changeMode('audio')}><Mic/>Загрузить аудио</Button><Button variant="outline" className={actionClass} onClick={()=>changeMode('voice')}><Mic/>Наговорить самому</Button></div>}
      {(mode==='album'||mode==='photo'||mode==='audio'||mode==='video')&&<label className="grid gap-3 rounded-xl border border-border p-4"><span className="font-semibold">{mode==='audio'?'Выбрать аудиозапись':mode==='video'?'Выбрать видео':'Выбрать фотографии'}</span><input className="block w-full min-w-0 text-sm" type="file" multiple={mode==='album'||mode==='photo'} accept={mode==='audio'?'audio/*':mode==='video'?'video/*':'image/*'} onChange={event=>setFilename(Array.from(event.target.files||[]).map(file=>file.name).join(', '))}/>{filename&&<span role="status" className="break-all text-sm">Выбрано: {filename}. Файл остаётся на вашем устройстве.</span>}</label>}
      {mode==='link'&&<label className="grid gap-2 font-semibold">Ссылка на рецепт<Input type="url" value={url} onChange={event=>setUrl(event.target.value)} placeholder="https://…"/></label>}
      {mode==='voice'&&<p className="rounded-xl border border-border p-4 text-sm">В рабочей версии здесь можно надиктовать рецепт и проверить распознанный текст. Демо не запрашивает доступ к микрофону.</p>}
      {mode&&mode!=='text'&&<p className="rounded-xl bg-primary/10 p-3 text-sm text-primary">Распознавание фото, ссылок и аудио в этой демонстрации отключено. Попробуйте сохранение через «Текст».</p>}
      {formError&&<p role="alert" className="text-sm text-destructive">{formError}</p>}
    </DialogContent></Dialog>
    <Dialog open={Boolean(detail)&&!editing&&!cooking} onOpenChange={value=>{if(!value)setDetail(null);}}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
      {detail&&<><DialogHeader><DialogTitle className="font-display text-2xl">{detail.title}</DialogTitle><DialogDescription>{detail.category} · {detail.time}</DialogDescription></DialogHeader>
        <Button className="min-h-12" onClick={()=>setCooking(detail)}><Timer/>Готовлю</Button>
        <section><h3 className="font-display text-xl">Ингредиенты</h3><ul className="mt-3 list-disc space-y-2 pl-5">{detail.ingredients.map((item,index)=><li key={index}>{item}</li>)}</ul></section>
        <section><h3 className="font-display text-xl">Приготовление</h3><ol className="mt-3 list-decimal space-y-3 pl-5">{detail.steps.map((step,index)=><li key={index}>{step}</li>)}</ol></section>
        <RecipePdfButton recipe={detail}/>
        <Button variant="outline" className="min-h-12" onClick={()=>{setEditing({...detail,ingredients:[...detail.ingredients],steps:[...detail.steps]});setFormError('');}}><Pencil/>Редактировать</Button>
        <Button variant="outline" className="min-h-11 text-destructive" onClick={()=>{setRecipes(current=>current.filter(recipe=>recipe.id!==detail.id));setDetail(null);setCategory('Все');setNotice('Пример удалён. «Начать заново» вернёт исходную коллекцию.');}}><Trash2/>Удалить пример</Button>
      </>}
    </DialogContent></Dialog>
    <Dialog open={Boolean(editing)} onOpenChange={value=>{if(!value)setEditing(null);}}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle className="font-display text-2xl">Редактировать рецепт</DialogTitle><DialogDescription>Изменения сохраняются только до обновления страницы.</DialogDescription></DialogHeader>
      {editing&&<><label className="grid gap-2 font-semibold">Название<Input value={editing.title} onChange={event=>setEditing({...editing,title:event.target.value})}/></label><label className="grid gap-2 font-semibold">Время<Input value={editing.time} onChange={event=>setEditing({...editing,time:event.target.value})}/></label><label className="grid gap-2 font-semibold">Ингредиенты<Textarea rows={6} value={editing.ingredients.join('\n')} onChange={event=>setEditing({...editing,ingredients:event.target.value.split('\n')})}/></label><label className="grid gap-2 font-semibold">Приготовление<Textarea rows={7} value={editing.steps.join('\n')} onChange={event=>setEditing({...editing,steps:event.target.value.split('\n')})}/></label><Button className="min-h-12" onClick={saveEdit}>Сохранить изменения</Button><Button variant="outline" className="min-h-11" onClick={()=>setEditing(null)}>Отмена</Button></>}
      {formError&&<p role="alert" className="text-sm text-destructive">{formError}</p>}
    </DialogContent></Dialog>
    <Dialog open={dinnerOpen} onOpenChange={setDinnerOpen}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle className="font-display text-2xl">Что приготовить?</DialogTitle><DialogDescription>Подберите блюдо из демонстрационных рецептов.</DialogDescription></DialogHeader>
      <label className="grid gap-2 font-semibold">Что есть под рукой?<Input value={ingredient} onChange={event=>setIngredient(event.target.value)} placeholder="Например, томаты"/></label>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={quick} onChange={event=>setQuick(event.target.checked)} className="size-5"/>До 20 минут</label>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={noOven} onChange={event=>setNoOven(event.target.checked)} className="size-5"/>Без духовки</label>
      <p role="status" className="text-sm">Подходит рецептов: {dinner.length}</p><Button disabled={!dinner.length} className="min-h-12" onClick={()=>{setDetail(chooseDinnerRecipe(dinner,detail?.id));setDinnerOpen(false);}}>Выбрать блюдо</Button>
    </DialogContent></Dialog>
    {cooking&&<RecipeCookingMode recipe={cooking} onClose={()=>setCooking(null)}/>}
  </main>;
}
