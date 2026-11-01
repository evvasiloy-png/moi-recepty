import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from './app.mjs';
import {createCloudru} from './cloudru.mjs';
import {checkedUrl,publicAddress} from './public-page.mjs';

const recipe={title:'Сырники',category:'Завтраки',time:'20 минут',ingredients:['Творог — 200 г','Яйцо — 1 шт.'],steps:['Смешайте продукты и обжарьте.']};
const origin='https://demo.example';const code='demo-test-code-123456789';
function setup(t,config={},deps={}){
  const dir=mkdtempSync(join(tmpdir(),'recipe-server-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return {dir,config:{enabled:true,legalApproved:true,key:'fake-provider-key',code,origin,quotaFile:join(dir,'quota.json'),...config},deps:{cloud:{text:async()=>({recipe,questions:[]}),photo:async()=>({recipe,questions:[]}),audio:async()=>({recipe,questions:[]})},...deps}};
}
async function launch(t,s){const server=createApp(s.config,s.deps);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));return `http://127.0.0.1:${server.address().port}`;}
async function post(base,payload,extra={}){return fetch(base+'/api/recognize',{method:'POST',headers:{Origin:origin,Authorization:`Bearer ${code}`,'Content-Type':'application/json','X-Recipe-Consent':'yes',...extra},body:JSON.stringify(payload)});}

test('disabled until provider, invitation, legal configuration and quota storage are ready',async t=>{
  for(const config of [{enabled:false},{legalApproved:false},{key:''},{code:''},{quotaFile:''},{origin:''}]){
    const base=await launch(t,setup(t,config));const response=await post(base,{kind:'text',text:'Сырники'});assert.equal(response.status,503);
    assert.equal((await (await fetch(base+'/api/status')).json()).recognition,false);
  }
});
test('rejects cross-origin requests, missing invitation and missing consent before provider access',async t=>{
  let calls=0;const base=await launch(t,setup(t,{}, {cloud:{text:async()=>{calls++;return {recipe};}}}));
  assert.equal((await post(base,{kind:'text',text:'Сырники'},{Origin:'https://attacker.example'})).status,403);
  assert.equal((await post(base,{kind:'text',text:'Сырники'},{Authorization:'Bearer wrong'})).status,401);
  assert.equal((await post(base,{kind:'text',text:'Сырники'},{'X-Recipe-Consent':'no'})).status,400);assert.equal(calls,0);
});
test('restores daily quota after restart; invalid inputs do not spend quota',async t=>{
  const s=setup(t,{limit:1});let base=await launch(t,s);
  assert.equal((await post(base,{kind:'text',text:''})).status,400);
  assert.equal((await post(base,{kind:'photo',images:['https://attacker.example/p.jpg']})).status,400);
  const response=await post(base,{kind:'text',text:'Сырники'});assert.equal(response.status,200);assert.deepEqual((await response.json()).recipe,recipe);
  base=await launch(t,s);assert.equal((await post(base,{kind:'text',text:'Сырники'})).status,429);
});
test('corrupt quota ledger fails closed and secrets never enter error response',async t=>{
  const s=setup(t);writeFileSync(s.config.quotaFile,'broken');const base=await launch(t,s);
  const response=await post(base,{kind:'text',text:'Сырники'});assert.equal(response.status,502);assert.doesNotMatch(await response.text(),/fake-provider-key|broken|SyntaxError/);
});
test('public links extract actual JSON-LD recipe without invoking a model',async t=>{
  const base=await launch(t,setup(t,{}, {cloud:{text:async()=>{throw new Error('must not call paid model');}},readPage:async()=>({url:'https://food.example/syrniki',html:`<html><h1>Сырники</h1><script type="application/ld+json">${JSON.stringify({'@type':'Recipe',name:recipe.title,recipeIngredient:recipe.ingredients,recipeInstructions:recipe.steps})}</script></html>`})}));
  const response=await post(base,{kind:'link',url:'https://food.example/syrniki'});assert.equal(response.status,200);const data=await response.json();assert.deepEqual(data.recipe.ingredients,recipe.ingredients);assert.deepEqual(data.recipe.steps,recipe.steps);
});
test('blocks local networks, metadata endpoints, mapped IPv6 and credentials',()=>{
  for(const address of ['127.0.0.1','10.0.0.1','192.168.1.1','169.254.169.254','100.64.0.1','::1','::ffff:127.0.0.1','fc00::1','fe80::1','0.0.0.0'])assert.equal(publicAddress(address),false,address);
  assert.equal(publicAddress('8.8.8.8'),true);
  for(const url of ['https://127.1/','http://food.example/','https://localhost/','https://a.local/','https://[::1]/','https://a:b@food.example/','https://food.example:444/'])assert.throws(()=>checkedUrl(url));
});
test('serves only public static files and never server configuration',async t=>{
  const s=setup(t);writeFileSync(join(s.dir,'index.html'),'<h1>demo</h1>');writeFileSync(join(s.dir,'.env'),'PRIVATE');s.config.dist=s.dir;const base=await launch(t,s);
  assert.equal((await fetch(base+'/')).status,200);assert.equal((await fetch(base+'/.env')).status,404);assert.equal((await fetch(base+'/server/index.mjs')).status,404);assert.equal((await fetch(base+'/api/unknown')).status,404);
});
test('only one recognition runs concurrently',async t=>{
  let finish;let started;const ready=new Promise(r=>started=r);const cloud={text:async()=>{started();await new Promise(r=>finish=r);return {recipe};}};
  const base=await launch(t,setup(t,{}, {cloud}));const first=post(base,{kind:'text',text:'Сырники'});await ready;
  assert.equal((await post(base,{kind:'text',text:'Сырники'})).status,429);finish();assert.equal((await first).status,200);
});
test('provider adapter preserves exact quantities and uses the original Cloud.ru endpoint',async()=>{
  const paths=[];const cloud=createCloudru('not-a-real-key',async(url,options)=>{
    paths.push(url);if(url.endsWith('/models'))return Response.json({data:[{id:'Qwen/Qwen3.6-35B-A3B'}]});
    const body=JSON.parse(options.body);assert.equal(body.messages[1].content,'Творог 200 г, яйцо 1 шт.');assert.equal(body.max_tokens,3000);return Response.json({choices:[{message:{content:JSON.stringify(recipe)}}]});
  });
  assert.deepEqual((await cloud.text('Творог 200 г, яйцо 1 шт.')).recipe,recipe);assert.ok(paths.every(url=>url.startsWith('https://foundation-models.api.cloud.ru/v1/')));
});
test('provider payment error never leaks its raw body or key',async()=>{
  const cloud=createCloudru('secret-value',async()=>new Response('private account secret-value',{status:402}));
  await assert.rejects(cloud.text('Сырники'),error=>/требует оплату/.test(error.message)&&!/secret-value|private/.test(error.message));
});
test('audio is transcribed before recipe normalization and photo retains known quantities',async()=>{
  const calls=[];const cloud=createCloudru('fake',async(url,options)=>{
    calls.push(url);if(url.endsWith('/models'))return Response.json({data:[{id:'Qwen/Qwen3.6-35B-A3B'}]});
    if(url.endsWith('/audio/transcriptions')){assert.ok(options.body instanceof FormData);return Response.json({text:'Творог 200 г, яйцо 1 шт.'});}
    const body=JSON.parse(options.body);const photo=Array.isArray(body.messages[1].content);return Response.json({choices:[{message:{content:JSON.stringify(photo?{...recipe,sourceType:'recipe_text'}:recipe)}}]});
  });
  assert.deepEqual((await cloud.audio(new File(['fake audio'],'recipe.webm',{type:'audio/webm'}))).recipe,recipe);
  assert.deepEqual((await cloud.photo(['data:image/jpeg;base64,YWJj'])).recipe.ingredients,recipe.ingredients);assert.ok(calls.some(url=>url.endsWith('/audio/transcriptions')));
});
