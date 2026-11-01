import {createServer} from 'node:http';
import {timingSafeEqual} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {resolve,sep,extname,dirname} from 'node:path';
import {createCloudru} from './cloudru.mjs';
import {readPublicPage,checkedUrl} from './public-page.mjs';
import {extractRecipePage} from './lib/recipe-page.ts';

const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ttf':'font/ttf','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg'};
function fail(status,message){return Object.assign(new Error(message),{status});}
function equal(a,b){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
export function createApp(config={},deps={}) {
  const root=resolve(config.dist||'dist');
  const enabled=config.enabled===true&&config.legalApproved===true&&Boolean(config.key)&&String(config.code||'').length>=16&&Boolean(config.origin)&&Boolean(config.quotaFile);
  const limit=Math.min(100,Math.max(1,Number(config.limit)||20));
  let busy=false;let requests=0,windowStart=Date.now();
  const cloud=deps.cloud||createCloudru(config.key||'');
  const readPage=deps.readPage||readPublicPage;
  if(enabled)mkdirSync(dirname(config.quotaFile),{recursive:true,mode:0o700});
  function reserve() {
    const today=new Date().toISOString().slice(0,10);let state={date:today,used:0};
    if(existsSync(config.quotaFile)){
      // Corrupt/unreadable ledger blocks paid requests rather than resetting.
      const saved=JSON.parse(readFileSync(config.quotaFile,'utf8'));
      if(typeof saved.date!=='string'||!Number.isInteger(saved.used)||saved.used<0)throw fail(503,'Не удалось проверить лимит распознавания.');
      if(saved.date===today)state=saved;
    }
    if(state.used>=limit)throw fail(429,'Лимит демонстрационного распознавания на сегодня исчерпан.');
    writeFileSync(config.quotaFile+'.tmp',JSON.stringify({...state,used:state.used+1}),{mode:0o600});renameSync(config.quotaFile+'.tmp',config.quotaFile);
  }
  async function body(req,max) {
    if(Number(req.headers['content-length']||0)>max)throw fail(413,'Файл или текст слишком большой.');
    const chunks=[];let length=0;
    for await(const chunk of req){length+=chunk.length;if(length>max)throw fail(413,'Файл или текст слишком большой.');chunks.push(chunk);}
    return Buffer.concat(chunks);
  }
  return createServer(async(req,res)=>{
    try {
      const path=new URL(req.url||'/','http://local').pathname;
      if(path==='/api/status'&&req.method==='GET')return json(res,200,{recognition:enabled,provider:'Cloud.ru',dailyLimit:enabled?limit:0});
      if(path.startsWith('/api/')) {
        if(req.method!=='POST'||path!=='/api/recognize')throw fail(404,'Такой операции нет.');
        if(!enabled)throw fail(503,'Распознавание ещё не подключено владельцем демонстрации.');
        if(req.headers.origin!==config.origin)throw fail(403,'Запрос разрешён только со страницы демонстрации.');
        if(Date.now()-windowStart>60_000){windowStart=Date.now();requests=0;}
        if(++requests>60)throw fail(429,'Слишком много запросов. Попробуйте через минуту.');
        if(!equal(req.headers.authorization||'',`Bearer ${config.code}`))throw fail(401,'Введите код демонстрации.');
        if(req.headers['x-recipe-consent']!=='yes')throw fail(400,'Подтвердите передачу выбранного материала в Cloud.ru.');
        if(busy)throw fail(429,'Сейчас обрабатывается другой рецепт. Попробуйте немного позже.');
        busy=true;
        try {
          let kind,payload,file;
          if(/^multipart\/form-data;/i.test(req.headers['content-type']||'')){
            const bytes=await body(req,25_100_000);
            const data=await new Request('http://local',{method:'POST',headers:{'Content-Type':req.headers['content-type']},body:bytes}).formData();kind=String(data.get('kind'));file=data.get('file');
            if(kind!=='audio'||!file||typeof file==='string'||file.size>25_000_000||!file.type.startsWith('audio/'))throw fail(400,'Выберите аудиозапись до 25 МБ.');
          }else{
            if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw fail(415,'Неподдерживаемый формат запроса.');
            try{payload=JSON.parse((await body(req,9_500_000)).toString('utf8'));}catch(error){if(error.status)throw error;throw fail(400,'Не удалось прочитать данные.');}
            kind=payload?.kind;
            if(!['text','photo','link'].includes(kind))throw fail(400,'Выберите способ добавления рецепта.');
            if(kind==='text'&&(typeof payload.text!=='string'||!payload.text.trim()||payload.text.length>30_000))throw fail(400,'Добавьте текст до 30 000 символов.');
            if(kind==='link'){try{checkedUrl(payload.url);}catch(error){throw fail(400,error.message);}}
            if(kind==='photo'&&(!Array.isArray(payload.images)||!payload.images.length||payload.images.length>6||payload.images.some(x=>typeof x!=='string'||x.length>1_500_000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(x))))throw fail(400,'Выберите до 6 фотографий JPEG.');
          }
          reserve();let result;
          if(kind==='link') {
            const page=await readPage(payload.url);const extracted=extractRecipePage(page.html,page.url);
            if(extracted.recipe)result={recipe:extracted.recipe,questions:[]};
            else if(extracted.noRecipeText)throw fail(422,'На странице нет доступного текста рецепта. Загрузите скриншот или аудиозапись.');
            else result=await cloud.text(extracted.text);
          } else result=kind==='photo'?await cloud.photo(payload.images):kind==='audio'?await cloud.audio(file):await cloud.text(payload.text);
          return json(res,200,result);
        }finally{busy=false;}
      }
      if(!['GET','HEAD'].includes(req.method))throw fail(405,'Метод не разрешён.');
      let decoded;try{decoded=decodeURIComponent(path);}catch{throw fail(400,'Неверный адрес.');}
      if(decoded.split('/').some(part=>part.startsWith('.')||part.includes('\\')))throw fail(404,'Страница не найдена.');
      let target=resolve(root,'.'+decoded);
      if(target!==root&&!target.startsWith(root+sep))throw fail(404,'Страница не найдена.');
      if(decoded==='/')target=resolve(root,'index.html');
      if(!mime[extname(target)]||!existsSync(target)||!statSync(target).isFile())throw fail(404,'Страница не найдена.');
      res.writeHead(200,{'Content-Type':mime[extname(target)],'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'});
      res.end(req.method==='HEAD'?undefined:readFileSync(target));
    }catch(error){json(res,error.status||502,{error:error.status?error.message:'Не удалось обработать материал. Проверьте доступ Cloud.ru и попробуйте позже.'});}
  });
}
