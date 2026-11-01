import {useEffect,useRef,useState} from 'react';
import {Button} from './ui/button';
import {Input} from './ui/input';
import type {DemoRecipe} from '@/lib/buyer-demo';

type RecognitionMode='album'|'photo'|'text'|'audio'|'voice'|'link';
type Result={recipe:Omit<DemoRecipe,'id'>;questions?:string[]};
export function validRecognitionResult(value:unknown):value is Result {
  if(!value||typeof value!=='object')return false;
  const recipe=(value as Result).recipe;
  return Boolean(recipe&&typeof recipe.title==='string'&&typeof recipe.category==='string'&&typeof recipe.time==='string'&&Array.isArray(recipe.ingredients)&&recipe.ingredients.every(x=>typeof x==='string')&&Array.isArray(recipe.steps)&&recipe.steps.every(x=>typeof x==='string')&&(recipe.ingredients.length||recipe.steps.length));
}
async function jpeg(file:File):Promise<string>{
  if(!file.type.startsWith('image/')||file.size>15_000_000)throw new Error('Выберите фотографию до 15 МБ.');
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();image.src=url;await image.decode();
    const scale=Math.min(1,1600/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Не удалось подготовить фотографию.');ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/jpeg',0.75);if(data.length>1_500_000)throw new Error('Фотография слишком подробная. Выберите снимок меньшего размера.');return data;
  }finally{URL.revokeObjectURL(url);}
}
export function RecognitionImport({mode,text='',url='',onReady}:{mode:RecognitionMode;text?:string;url?:string;onReady:(result:Result)=>void}){
  const [available,setAvailable]=useState<boolean|null>(null),[code,setCode]=useState(''),[consent,setConsent]=useState(false),[files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[recording,setRecording]=useState(false),[error,setError]=useState('');
  const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timeout=useRef<ReturnType<typeof setTimeout>|null>(null),request=useRef<AbortController|null>(null),alive=useRef(true);
  useEffect(()=>{
    alive.current=true;const status=new AbortController();
    fetch('/api/status',{signal:status.signal}).then(r=>r.ok?r.json():null).then(value=>setAvailable(value?.recognition===true)).catch(()=>{if(!status.signal.aborted)setAvailable(false);});
    return()=>{alive.current=false;status.abort();request.current?.abort();if(timeout.current)clearTimeout(timeout.current);if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(track=>track.stop());};
  },[]);
  async function record(){
    setError('');
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setError('Запись в этом браузере недоступна. Загрузите готовую аудиозапись.');return;}
    try{
      const input=await navigator.mediaDevices.getUserMedia({audio:true});if(!alive.current){input.getTracks().forEach(t=>t.stop());return;}stream.current=input;
      const media=new MediaRecorder(input);recorder.current=media;const chunks:Blob[]=[];let bytes=0;
      media.ondataavailable=event=>{if(event.data.size){bytes+=event.data.size;chunks.push(event.data);if(bytes>24_000_000&&media.state==='recording')media.stop();}};
      media.onerror=()=>{if(alive.current)setError('Не удалось записать звук. Попробуйте загрузить аудиофайл.');input.getTracks().forEach(track=>track.stop());};
      media.onstop=()=>{input.getTracks().forEach(track=>track.stop());if(timeout.current)clearTimeout(timeout.current);if(!alive.current)return;setRecording(false);const type=media.mimeType||chunks[0]?.type||'audio/webm';setFiles([new File(chunks,'recipe-audio',{type})]);};
      media.start(1000);setFiles([]);setRecording(true);timeout.current=setTimeout(()=>{if(media.state==='recording')media.stop();},180_000);
    }catch{setError('Микрофон недоступен. Разрешите запись в настройках браузера или загрузите аудиофайл.');}
  }
  async function recognize(){
    setError('');setBusy(true);const controller=new AbortController();request.current=controller;
    const timer=setTimeout(()=>controller.abort(),180_000);
    try{
      let body:BodyInit;const headers:Record<string,string>={Authorization:`Bearer ${code}`,'X-Recipe-Consent':'yes'};
      if(mode==='audio'||mode==='voice'){
        if(!files[0]||files[0].size>25_000_000)throw new Error('Выберите аудиозапись до 25 МБ.');const form=new FormData();form.append('kind','audio');form.append('file',files[0]);body=form;
      }else{
        headers['Content-Type']='application/json';
        if(mode==='photo'||mode==='album'){
          if(!files.length||files.length>6)throw new Error('Выберите от 1 до 6 фотографий.');const images=[];for(const file of files)images.push(await jpeg(file));body=JSON.stringify({kind:'photo',images});
        }else body=JSON.stringify(mode==='link'?{kind:'link',url}:{kind:'text',text});
      }
      const response=await fetch('/api/recognize',{method:'POST',headers,body,signal:controller.signal});const result=await response.json();
      if(!response.ok)throw new Error(typeof result.error==='string'?result.error:'Не удалось обработать рецепт.');if(!validRecognitionResult(result))throw new Error('Получен неполный ответ. Попробуйте другой материал.');
      if(alive.current)onReady(result);
    }catch(reason){if(alive.current)setError(controller.signal.aborted?'Обработка прервана или заняла слишком много времени.':reason instanceof Error?reason.message:'Не удалось обработать рецепт.');}
    finally{clearTimeout(timer);if(alive.current)setBusy(false);}
  }
  if(available===null)return <p role="status" className="text-sm text-muted-foreground">Проверяю подключение распознавания…</p>;
  if(!available)return <p className="rounded-xl bg-primary/10 p-3 text-sm text-primary">Владелец ещё не подключил сервер распознавания. Сохранение через «Текст», готовка и PDF доступны.</p>;
  return <div className="grid gap-4">
    {(mode==='photo'||mode==='album'||mode==='audio')&&<label className="grid gap-2 font-semibold">{mode==='audio'?'Аудиозапись до 25 МБ':'До 6 фотографий'}<input disabled={busy} type="file" accept={mode==='audio'?'audio/*':'image/*'} multiple={mode!=='audio'} onChange={event=>setFiles(Array.from(event.target.files||[]))}/></label>}
    {mode==='voice'&&<div className="grid gap-2"><Button disabled={busy} onClick={()=>recording?recorder.current?.stop():void record()}>{recording?'Остановить запись':'Начать запись'}</Button><p className="text-sm text-muted-foreground">Запись до 3 минут. После остановки можно отправить её на распознавание.</p></div>}
    {files.length>0&&<p role="status" className="break-all text-sm">Выбрано: {files.map(file=>file.name).join(', ')}</p>}
    <label className="grid gap-2 font-semibold">Код демонстрации<Input type="password" autoComplete="off" value={code} disabled={busy} onChange={e=>setCode(e.target.value)} placeholder="Код от владельца сайта"/></label>
    <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-5 shrink-0" disabled={busy} checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Разрешаю отправить выбранный текст, фотографии или запись в Cloud.ru для распознавания. Не добавляю чужие персональные данные. Результат проверю перед сохранением.</span></label>
    <Button disabled={busy||recording||!consent||!code} className="min-h-12" onClick={()=>void recognize()}>{busy?'Распознаю…':'Распознать рецепт'}</Button>
    {busy&&<Button variant="outline" onClick={()=>request.current?.abort()}>Отменить обработку</Button>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}
