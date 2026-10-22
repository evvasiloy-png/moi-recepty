'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,ChevronLeft,ChevronRight,Pause,Play,RotateCcw,Timer} from 'lucide-react';
import {Button} from './ui/button';
import {Checkbox} from './ui/checkbox';
import {Input} from './ui/input';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from './ui/dialog';
import {recipeMinutes,timerLabel,timerSeconds} from '@/lib/recipe-cooking';
import {CookingAlarm} from '@/lib/cooking-alarm';
import {ScheduledCookingAlarm} from '@/lib/scheduled-cooking-alarm';

type Recipe={title:string;ingredients:string[];steps:string[]};
export function RecipeCookingMode({recipe,onClose}:{recipe:Recipe;onClose:()=>void}){
  const [step,setStep]=useState(0),[used,setUsed]=useState<number[]>([]);
  const [minutes,setMinutes]=useState('5'),[remaining,setRemaining]=useState(0),[deadline,setDeadline]=useState<number|null>(null),[finished,setFinished]=useState(false);
  const [wakeEnabled,setWakeEnabled]=useState(false),[wakeStatus,setWakeStatus]=useState('');
  const alarmRef=useRef<CookingAlarm|null>(null),scheduledRef=useRef<ScheduledCookingAlarm|null>(null),notified=useRef(false);
  const previousSession=useRef<string|null>(null);
  const [soundError,setSoundError]=useState(''),[silenced,setSilenced]=useState(false);
  const alarm=()=>{
    if(!alarmRef.current){const player=new Audio('/sounds/cooking-timer.wav');player.preload='auto';alarmRef.current=new CookingAlarm(player,()=>setSoundError('Звук не запустился. Нажмите «Проверить звук» и проверьте громкость телефона.'));}
    return alarmRef.current;
  };
  const scheduled=()=>{
    if(!scheduledRef.current)scheduledRef.current=new ScheduledCookingAlarm(()=>{
      const session=(navigator as Navigator&{audioSession?:{type:string}}).audioSession;
      if(session){previousSession.current??=session.type;try{session.type='playback';}catch{}}
      const Constructor=window.AudioContext||(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if(!Constructor)throw new Error('AudioContext unavailable');
      return new Constructor();
    },()=>{setSoundError('Браузер не разрешил подготовить сигнал. Нажмите «Проверить звук»; проверьте громкость и беззвучный режим телефона.');if(notified.current)alarm().play();});
    return scheduledRef.current;
  };
  useEffect(()=>()=>{
    alarmRef.current?.stop();scheduledRef.current?.close();
    const session=(navigator as Navigator&{audioSession?:{type:string}}).audioSession;
    if(session&&previousSession.current!==null&&session.type==='playback')try{session.type=previousSession.current;}catch{}
  },[]);
  const ring=()=>{setSilenced(false);if(!scheduledRef.current?.ready()){scheduled().arm(Date.now());}};
  const testSound=()=>{setSoundError('');if(finished&&!silenced){scheduledRef.current?.stop();setSilenced(true);}alarm().play(2000);};
  useEffect(()=>{
    if(deadline===null)return;
    const tick=()=>{const value=timerSeconds(deadline);setRemaining(value);if(!value){setDeadline(null);setFinished(true);if(!notified.current){notified.current=true;ring();}}};
    tick();const interval=setInterval(tick,500);document.addEventListener('visibilitychange',tick);
    return()=>{clearInterval(interval);document.removeEventListener('visibilitychange',tick);};
  },[deadline]);
  useEffect(()=>{
    if(!wakeEnabled){setWakeStatus('');return;}
    let requesting=false;let disposed=false,sentinel:WakeLockSentinel|null=null;
    const acquire=async()=>{
      if(disposed||requesting||document.visibilityState!=='visible'||sentinel&&!sentinel.released)return;
      if(!navigator.wakeLock){setWakeStatus('Браузер не поддерживает удержание экрана.');return;}
      requesting=true;
      try{const lock=await navigator.wakeLock.request('screen');if(disposed){await lock.release();return;}sentinel=lock;setWakeStatus('Экран остаётся включённым, пока режим открыт и виден.');lock.addEventListener('release',()=>{if(!disposed)setWakeStatus('Удержание экрана приостановлено браузером.');});}
      catch{if(!disposed)setWakeStatus('Браузер не разрешил удержание экрана. Можно выключить и включить эту опцию снова.');}finally{requesting=false;}
    };
    void acquire();document.addEventListener('visibilitychange',acquire);
    return()=>{disposed=true;document.removeEventListener('visibilitychange',acquire);void sentinel?.release();};
  },[wakeEnabled]);
  const start=(seconds?:number)=>{
    const value=seconds??Number(minutes)*60;
    if(!Number.isFinite(value)||value<=0||value>86400)return;
    setWakeEnabled(true);setSoundError('');setSilenced(false);alarm().play(180);scheduled().arm(Date.now()+Math.ceil(value)*1000);
    notified.current=false;setFinished(false);setRemaining(Math.ceil(value));setDeadline(Date.now()+Math.ceil(value)*1000);
  };
  const pause=()=>{scheduledRef.current?.stop();alarmRef.current?.stop();if(deadline!==null)setRemaining(timerSeconds(deadline));setDeadline(null);};
  const reset=()=>{scheduledRef.current?.stop();alarmRef.current?.stop();setSilenced(false);setSoundError('');setDeadline(null);setRemaining(0);setFinished(false);notified.current=false;};
  const suggested=recipe.steps[step]?recipeMinutes(recipe.steps[step]):null;
  return <Dialog open onOpenChange={value=>{if(!value)onClose();}}><DialogContent className="max-h-[94dvh] overflow-y-auto rounded-3xl sm:max-w-2xl"><DialogHeader><DialogTitle className="font-display text-2xl">Готовлю: {recipe.title}</DialogTitle><DialogDescription>Отмечайте продукты и следуйте шагам. Отметки и таймер сбросятся после закрытия режима.</DialogDescription></DialogHeader>
    <label className="flex items-center gap-3 text-sm"><Checkbox checked={wakeEnabled} onCheckedChange={value=>setWakeEnabled(value===true)}/>Не гасить экран</label>{wakeStatus&&<p role="status" className="text-sm text-muted-foreground">{wakeStatus}</p>}
    <details className="rounded-xl border border-border p-3" open><summary className="cursor-pointer font-semibold">Ингредиенты · {used.length} из {recipe.ingredients.length}</summary><ul className="mt-3 space-y-3">{recipe.ingredients.map((ingredient,index)=><li key={index}><label className="flex items-start gap-3 text-lg"><Checkbox className="mt-1" checked={used.includes(index)} onCheckedChange={value=>setUsed(current=>value===true?[...new Set([...current,index])]:current.filter(item=>item!==index))}/><span className={used.includes(index)?'text-muted-foreground line-through':''}>{ingredient}</span></label></li>)}</ul>{!recipe.ingredients.length&&<p className="mt-2 text-muted-foreground">Ингредиенты пока не заполнены.</p>}</details>
    {recipe.steps.length>0?<section className="space-y-4 rounded-2xl bg-primary/5 p-4"><p className="font-semibold text-primary">Шаг {step+1} из {recipe.steps.length}</p><p className="whitespace-pre-line text-2xl leading-relaxed">{recipe.steps[step]}</p><div className="grid grid-cols-2 gap-2"><Button variant="outline" disabled={step===0} onClick={()=>setStep(current=>current-1)}><ChevronLeft/>Назад</Button><Button disabled={step===recipe.steps.length-1} onClick={()=>setStep(current=>current+1)}>Далее<ChevronRight/></Button></div>{step===recipe.steps.length-1&&<p className="flex items-center gap-2 font-medium text-primary"><Check/>Последний шаг</p>}{suggested!==null&&suggested<=1440&&<Button variant="outline" disabled={deadline!==null} className="h-auto min-h-11 w-full whitespace-normal" onClick={()=>{setMinutes(String(suggested));start(suggested*60);}}><Timer/>Таймер по шагу: {suggested} мин</Button>}</section>:<p className="rounded-xl bg-muted p-3">Шаги пока не заполнены. Добавьте их в режиме редактирования.</p>}
    <section className="space-y-3 rounded-xl border border-border p-3" aria-label="Кухонный таймер"><h3 className="flex items-center gap-2 font-semibold"><Timer/>Таймер</h3>{remaining>0||finished?<p role={finished?'alert':undefined} className={`text-center text-4xl font-bold tabular-nums ${finished?'text-primary':''}`}>{finished?'Время вышло':timerLabel(remaining)}</p>:null}<label className="field-label">Минуты<Input type="number" min="0.1" max="1440" step="0.1" inputMode="decimal" value={minutes} disabled={deadline!==null} onChange={event=>{setMinutes(event.target.value);setRemaining(0);setFinished(false);}}/></label><div className="flex flex-wrap gap-2">{deadline!==null?<Button onClick={pause}><Pause/>Пауза</Button>:<Button disabled={!Number.isFinite(Number(minutes))||Number(minutes)<=0||Number(minutes)>1440} onClick={()=>start(remaining>0&&!finished?remaining:undefined)}><Play/>{remaining>0&&!finished?'Продолжить':'Запустить'}</Button>}<Button variant="outline" onClick={reset}><RotateCcw/>Сбросить</Button></div>{finished&&<Button className="w-full" variant="outline" onClick={()=>{if(silenced){setSoundError('');ring();}else{scheduledRef.current?.stop();alarmRef.current?.stop();setSilenced(true);}}}>{silenced?'Повторить сигнал':'Выключить сигнал'}</Button>}<Button variant="outline" disabled={finished&&!silenced&&!soundError} onClick={testSound}>Проверить звук</Button>{soundError&&<p role="alert" className="text-sm text-destructive">{soundError}</p>}<p className="text-xs text-muted-foreground">Оставьте режим открытым и экран включённым до сигнала.</p></section>
    <Button variant="outline" onClick={onClose}>Вернуться к рецепту</Button>
  </DialogContent></Dialog>;
}
