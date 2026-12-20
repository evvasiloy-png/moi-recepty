'use client';
import {useState} from 'react';
import {ImagePlus} from 'lucide-react';
import {Button} from './ui/button';
import {cardImages,type CardImage} from '@/lib/card-images';

// Кнопка «Добавить фото» + выпадающий выбор демонстрационного фото.
// Используется в карточке рецепта, на экране проверки нового рецепта и в редактировании.
export function DemoPhotoPicker({value,onPick,onRemove,filled,label='Добавить фото',pickedLabel='Фото «%s» выбрано для карточки рецепта. Демонстрация: используется заранее подготовленное фото, файлы с устройства не открываются.'}:
 {value?:string;onPick:(item:CardImage)=>void;onRemove?:()=>void;filled?:string|string[];label?:string;pickedLabel?:string}){
  const [open,setOpen]=useState(false);
  const filledList=(Array.isArray(filled)?filled:filled?[filled]:[]).filter(Boolean);
  const [notice,setNotice]=useState('');
  return <div className="grid gap-2">
    {filledList.length>0&&onRemove&&<div className="flex flex-wrap gap-2">{filledList.map((src,i)=><div key={src} className="relative w-20">
      <img src={src} alt={'Фото карточки '+(i+1)} className="aspect-square w-full rounded-lg border border-border object-cover"/>
      <button type="button" aria-label={'Удалить фото '+(i+1)} title="Удалить фото" onClick={()=>{setNotice('Фото удалено из карточки рецепта.');onRemove();}} className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border border-border bg-card text-destructive shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">×</button>
    </div>)}</div>}
    <Button type="button" variant="outline" className="min-h-11" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><ImagePlus size={17}/>{label}</Button>
    {open&&<fieldset className="grid gap-2 rounded-xl border border-border p-3"><legend className="px-1 text-sm font-semibold">Демонстрационные фото</legend><p className="text-xs text-muted-foreground">Выберите готовое фото — оно станет обложкой карточки. Личные файлы с устройства не открываются.</p><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{cardImages.map(item=><button key={item.src} type="button" aria-label={item.label} aria-pressed={value===item.src} title={item.label} onClick={()=>{onPick(item);setOpen(false);setNotice(pickedLabel.replace('%s',item.label));}} className={`overflow-hidden rounded-xl border-2 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${value===item.src?'border-primary':'border-transparent'}`}><img src={item.src} alt={item.label} className="aspect-[4/3] w-full object-cover"/><span className="sr-only">{item.label}</span></button>)}</div></fieldset>}
    {notice&&<p role="status" className="text-sm text-primary">{notice}</p>}
  </div>;
}
