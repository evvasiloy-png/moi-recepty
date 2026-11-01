import https from 'node:https';
import {lookup} from 'node:dns';
import ipaddr from 'ipaddr.js';

export function publicAddress(address) {
  try { return ipaddr.process(address).range() === 'unicast'; } catch { return false; }
}
export function checkedUrl(value, base) {
  let url;
  try { url = new URL(value, base); } catch { throw new Error('Укажите полную HTTPS-ссылку.'); }
  const host=url.hostname.replace(/^\[|\]$/g,'');
  if(url.protocol!=='https:' || url.username || url.password || (url.port && url.port!=='443') || host==='localhost' || /\.(local|localhost|internal)$/i.test(host) || (ipaddr.isValid(host)&&!publicAddress(host))) throw new Error('Эту ссылку нельзя открыть.');
  return url;
}
// Pin the checked DNS answer to the actual socket, including every redirect.
// Proxy environment variables are deliberately not used for visitor URLs.
function safeLookup(host, options, callback) {
  lookup(host,{all:true,verbatim:true},(error,addresses)=>{
    if(error) return callback(error);
    if(!addresses.length || addresses.some(row=>!publicAddress(row.address))) return callback(new Error('Адрес страницы недоступен.'));
    if(options.all) callback(null,addresses); else callback(null,addresses[0].address,addresses[0].family);
  });
}
export async function readPublicPage(value) {
  let url=checkedUrl(value);
  const signal=AbortSignal.timeout(20_000);
  for(let hop=0;hop<4;hop++) {
    const response=await new Promise((resolve,reject)=>{
      const request=https.get(url,{lookup:safeLookup,agent:false,signal,headers:{'User-Agent':'RecipeDemo/1.0',Accept:'text/html,application/xhtml+xml,text/plain'}},res=>{
        if([301,302,303,307,308].includes(res.statusCode)) {res.resume();resolve({location:res.headers.location});return;}
        if(res.statusCode!==200 || !/^(text\/(html|plain)|application\/xhtml\+xml)/i.test(res.headers['content-type']||'')) {res.resume();reject(new Error('По ссылке не удалось получить текст рецепта.'));return;}
        if(Number(res.headers['content-length']||0)>2_000_000) {res.resume();reject(new Error('Страница слишком большая.'));return;}
        const chunks=[];let size=0;
        res.on('data',chunk=>{size+=chunk.length;if(size>2_000_000)res.destroy(new Error('Страница слишком большая.'));else chunks.push(chunk);});
        res.on('error',reject);res.on('end',()=>resolve({html:Buffer.concat(chunks).toString('utf8')}));
      });
      request.on('error',()=>reject(new Error('Не удалось открыть страницу. Она может требовать входа или запрещать чтение.')));
    });
    if(response.location){url=checkedUrl(response.location,url);continue;}
    if(!response.html)throw new Error('Страница не содержит текста.');
    return {html:response.html,url:url.href};
  }
  throw new Error('Слишком много перенаправлений.');
}
