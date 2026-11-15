import {useEffect,useState} from 'react';
import {ArrowLeft,ImagePlus,Link2,Mic,NotebookPen,LoaderCircle} from 'lucide-react';
import {Button} from './ui/button';import {Input} from './ui/input';import {Textarea} from './ui/textarea';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from './ui/dialog';
import {importExamples,exampleDraft,type ImportMode,type ImportExample} from '@/lib/import-examples';
import type {DemoRecipe} from '@/lib/buyer-demo';
const modes=[{id:'text',name:'Текст',icon:NotebookPen},{id:'photo',name:'Фото',icon:ImagePlus},{id:'audio',name:'Аудио',icon:Mic},{id:'link',name:'Ссылка на видео',icon:Link2}] as const;
const stages=['Читаем подготовленный пример','Разбираем ингредиенты и количества','Собираем шаги на русском'];
const lines=(s:string)=>s.split('\n').map(v=>v.trim()).filter(Boolean);
export function DemoImport({onClose,onSave}:{onClose:()=>void;onSave:(recipe:DemoRecipe)=>void}){
 const [mode,setMode]=useState<ImportMode|null>(null),[example,setExample]=useState<ImportExample|null>(null);
 const [phase,setPhase]=useState<'choose'|'processing'|'review'>('choose'),[step,setStep]=useState(0);
 const [draft,setDraft]=useState<DemoRecipe|null>(null),[error,setError]=useState('');
 useEffect(()=>{if(phase!=='processing'||!example)return;let current=0;const timer=setInterval(()=>{current++;if(current<stages.length)setStep(current);else{clearInterval(timer);setDraft(exampleDraft(example));setPhase('review');}},650);return()=>clearInterval(timer)},[phase,example]);
 function back(){setPhase('choose');setDraft(null);setError('');if(example)setExample(null);else setMode(null)}
 function save(){if(!draft)return;const recipe={...draft,title:draft.title.trim(),ingredients:lines(draft.ingredients.join('\n')),steps:lines(draft.steps.join('\n'))};if(!recipe.title||!recipe.ingredients.length||!recipe.steps.length){setError('Заполните название, ингредиенты и приготовление.');return}onSave({...recipe,id:`demo-${crypto.randomUUID()}`,createdAt:new Date().toISOString()})}
 return <Dialog open onOpenChange={value=>{if(!value)onClose()}}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
 <DialogHeader><DialogTitle className="font-display text-2xl">{phase==='review'?'Проверьте рецепт':phase==='processing'?'Готовим демонстрационный результат':mode?modes.find(m=>m.id===mode)?.name:'Новый рецепт'}</DialogTitle><DialogDescription>Демонстрация: распознавание имитируется, настоящий ИИ не вызывается. Используем только подготовленные примеры.</DialogDescription></DialogHeader>
 {phase==='choose'&&<>
 {mode&&<Button variant="outline" className="min-h-11 justify-start" onClick={back}><ArrowLeft/>Назад</Button>}
 {!mode?<div className="grid grid-cols-2 gap-3">{modes.map(({id,name,icon:Icon})=><Button key={id} variant="outline" className="h-auto min-h-16 whitespace-normal px-3 py-4" onClick={()=>setMode(id)}><Icon className="shrink-0"/>{name}</Button>)}</div>:<>
 <p className="text-sm text-muted-foreground">Выберите учебный пример. Реальные файлы, микрофон и загрузка видео для демонстрации не нужны.</p>
 <div className="grid gap-2">{importExamples.filter(e=>e.mode===mode).map(e=><Button key={e.id} variant={example?.id===e.id?'default':'outline'} aria-pressed={example?.id===e.id} className="h-auto min-h-12 whitespace-normal justify-start text-left" onClick={()=>setExample(e)}>{e.label}</Button>)}</div>
 {example&&<>
 {mode==='photo'?<figure className="rotate-[-1deg] rounded-xl border border-border bg-[#fff7d8] p-5 shadow-sm"><figcaption className="mb-3 font-display text-lg text-primary">Учебная карточка · {example.recipe.title}</figcaption><p className="whitespace-pre-line font-serif text-base leading-7">{example.source}</p><p className="mt-3 text-xs text-muted-foreground">Стилизованный образец фото, а не загруженный файл</p></figure>:<div className="rounded-xl border border-border bg-primary/5 p-4"><p className="mb-2 text-xs font-semibold uppercase text-primary">{mode==='audio'?'Текст подготовленной аудиозаписи':mode==='link'?'Описание учебного видео':'Исходный текст'}</p><p className="whitespace-pre-line text-sm leading-relaxed">{example.source}</p></div>}
 <Button className="h-auto min-h-12 whitespace-normal" onClick={()=>{setStep(0);setPhase('processing')}}>Показать обработку примера</Button>
 </>}
 </>}
 </>}
 {phase==='processing'&&<div className="space-y-4 py-4"><p role="status" aria-live="polite" className="flex gap-3 items-center text-primary"><LoaderCircle className="animate-spin shrink-0"/>{stages[step]}…</p><div role="progressbar" aria-label="Имитация обработки" aria-valuemin={0} aria-valuemax={3} aria-valuenow={step+1} className="flex gap-2">{stages.map((s,i)=><span key={s} className={`h-2 flex-1 rounded ${i<=step?'bg-primary':'bg-border'}`}/>)}</div><p className="text-sm">Это анимация готового сценария. Данные никуда не отправляются.</p><Button variant="outline" onClick={()=>{setPhase('choose');setStep(0)}}>Отменить обработку</Button></div>}
 {phase==='review'&&draft&&<>
 <p role="status" className="rounded-xl bg-secondary p-3 text-sm">Готовый учебный рецепт на русском. Измените любые поля перед сохранением.</p>
 <label className="grid gap-2 font-semibold">Название<Input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
 <label className="grid gap-2 font-semibold">Время<Input value={draft.time} onChange={e=>setDraft({...draft,time:e.target.value})}/></label>
 <label className="grid gap-2 font-semibold">Ингредиенты с количествами<Textarea rows={5} value={draft.ingredients.join('\n')} onChange={e=>setDraft({...draft,ingredients:e.target.value.split('\n')})}/></label>
 <label className="grid gap-2 font-semibold">Последовательность приготовления<Textarea rows={6} value={draft.steps.join('\n')} onChange={e=>setDraft({...draft,steps:e.target.value.split('\n')})}/></label>
 {error&&<p role="alert" className="text-destructive">{error}</p>}
 <Button className="min-h-12" onClick={save}>Сохранить в демонстрационную коллекцию</Button><Button variant="outline" onClick={back}>Другой пример</Button>
 </>}
 <p className="text-xs text-muted-foreground">Всё хранится в памяти этой вкладки. «Начать заново» восстановит исходную коллекцию.</p>
 </DialogContent></Dialog>
}
