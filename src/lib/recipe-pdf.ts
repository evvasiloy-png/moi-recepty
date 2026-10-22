import {isRecipeAudio} from "./recipe-audio";
import type { jsPDF } from 'jspdf';
export type PdfRecipe={title:string;category:string;time:string;image?:string;sourceImages?:string[];sourceImage?:string;video?:string;source?:string;ingredients:string[];steps:string[]};
export type PdfImage={data:string;width:number;height:number};
export function createRecipePdf(doc:jsPDF,recipe:PdfRecipe,photos:PdfImage[],fonts:{regular:string;bold:string},sharedUrl?:string){
  doc.addFileToVFS('recipe-regular.ttf',fonts.regular);doc.addFont('recipe-regular.ttf','Recipe','normal');
  doc.addFileToVFS('recipe-bold.ttf',fonts.bold);doc.addFont('recipe-bold.ttf','Recipe','bold');
  doc.setProperties({title:recipe.title,subject:'Рецепт',creator:'Мои рецепты'});
  const left=18,width=174,bottom=276;let y=23;
  const newPage=()=>{doc.addPage();y=23;};
  const ensure=(height:number)=>{if(y+height>bottom)newPage();};
  const text=(value:string,size=11,bold=false,color:[number,number,number]=[38,52,58],indent=0)=>{
    doc.setFont('Recipe',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);
    const lines=doc.splitTextToSize(value||' ',width-indent) as string[];const lineHeight=size*.44;
    if(lines.length*lineHeight+2<=bottom-23)ensure(lines.length*lineHeight+2);
    for(const line of lines){ensure(lineHeight);doc.text(line,left+indent,y);y+=lineHeight;}y+=2;
  };
  const heading=(value:string)=>{ensure(20);y+=4;text(value,15,true,[23,70,107]);};
  const photo=(image:PdfImage)=>{const height=Math.min(85,width*image.height/image.width);const displayWidth=height*image.width/image.height;ensure(height+6);doc.addImage(image.data,'JPEG',left+(width-displayWidth)/2,y,displayWidth,height,undefined,'FAST');y+=height+7;};
  text(recipe.title,21,true,[23,70,107]);text(`${recipe.category} · ${recipe.time}`,10,false,[100,109,109]);y+=3;
  if(photos[0])photo(photos[0]);
  heading('Ингредиенты');if(!recipe.ingredients.length)text('Пока не заполнены.');
  for(const ingredient of recipe.ingredients)text(`• ${ingredient}`,11,false,[38,52,58],2);
  heading('Как приготовить');if(!recipe.steps.length)text('Пока не заполнено.');
  recipe.steps.forEach((step,index)=>text(`${index+1}. ${step}`,11));
  if(photos.length>1){heading('Фотографии приготовления');for(const image of photos.slice(1))photo(image);}
  const safeLink=(value?:string)=>{try{const url=new URL(value||'');return ['http:','https:'].includes(url.protocol)?url.href:undefined;}catch{return undefined;}};
  const source=safeLink(recipe.source);
  if(source){heading('Источник');text(source,10);}
  if(recipe.video||/instagram\./i.test(recipe.source||'')){heading(recipe.video&&isRecipeAudio(recipe.video)?'Аудиозапись рецепта':'Видео приготовления');const link=safeLink(sharedUrl)||source;
    if(link){ensure(15);doc.setFont('Recipe','normal');doc.setFontSize(11);doc.setTextColor(23,70,107);doc.textWithLink(recipe.video&&isRecipeAudio(recipe.video)?'Открыть рецепт с аудиозаписью':'Открыть рецепт с видео',left,y,{url:link});y+=7;text(link,9);}
    else text(recipe.video&&isRecipeAudio(recipe.video)?'Аудиозапись не входит в PDF. Чтобы отправить её, поделитесь рецептом ссылкой.':'Видео не входит в PDF. Чтобы отправить его, поделитесь рецептом ссылкой.');
  }
  const pageCount=doc.getNumberOfPages();for(let page=1;page<=pageCount;page++){doc.setPage(page);doc.setFont('Recipe','normal');doc.setFontSize(9);doc.setTextColor(110,117,111);doc.text(`Мои рецепты · ${page} / ${pageCount}`,105,287,{align:'center'});}
  return doc;
}
function base64(bytes:Uint8Array){let value='';for(let start=0;start<bytes.length;start+=32768)value+=String.fromCharCode(...bytes.subarray(start,start+32768));return btoa(value);}
let fontTask:Promise<{regular:string;bold:string}>|undefined;
async function fonts(){if(!fontTask)fontTask=Promise.all(['/fonts/recipe-regular.ttf','/fonts/recipe-bold.ttf'].map(async url=>{const response=await fetch(url);if(!response.ok)throw new Error('Не удалось загрузить шрифт для PDF. Попробуйте ещё раз.');return base64(new Uint8Array(await response.arrayBuffer()));})).then(([regular,bold])=>({regular,bold})).catch(error=>{fontTask=undefined;throw error;});return fontTask;}
async function loadPhoto(url:string):Promise<PdfImage>{
  const image=new Image();image.crossOrigin='anonymous';
  await new Promise<void>((resolve,reject)=>{const timeout=setTimeout(()=>{image.src='';reject(new Error('Фото недоступно'));},6000);image.onload=()=>{clearTimeout(timeout);resolve();};image.onerror=()=>{clearTimeout(timeout);reject(new Error('Фото недоступно'));};image.src=url;});
  if(!image.naturalWidth||!image.naturalHeight)throw new Error('Фото недоступно');
  const width=Math.min(1280,image.naturalWidth),height=Math.round(image.naturalHeight*width/image.naturalWidth);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(!context)throw new Error('Не удалось подготовить фото для PDF');
  context.fillStyle='#ffffff';context.fillRect(0,0,width,height);context.drawImage(image,0,0,width,height);return {data:canvas.toDataURL('image/jpeg',.8),width,height};
}
export async function prepareRecipePdf(recipe:PdfRecipe,sharedUrl?:string){
  const {jsPDF}=await import('jspdf');const loadedFonts=await fonts();
  const urls=[...new Set([recipe.image,...(recipe.sourceImages||[]),recipe.sourceImage].filter((url):url is string=>Boolean(url)))];
  // An expired external thumbnail or a blocked image must not prevent sharing
  // the recipe text. Load concurrently so several missing photos cost one wait.
  const loadedPhotos=await Promise.allSettled(urls.map(loadPhoto));
  const photos=loadedPhotos.flatMap(result=>result.status==='fulfilled'?[result.value]:[]);
  const omittedPhotos=loadedPhotos.filter(result=>result.status==='rejected').length;
  const doc=createRecipePdf(new jsPDF({unit:'mm',format:'a4',compress:true}),recipe,photos,loadedFonts,sharedUrl);
  const filename=(recipe.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').trim().slice(0,90)||'Рецепт')+'.pdf';
  return {doc,filename,file:new File([doc.output('blob')],filename,{type:'application/pdf'}),omittedPhotos};
}
export async function downloadRecipePdf(recipe:PdfRecipe,sharedUrl?:string){const {doc,filename}=await prepareRecipePdf(recipe,sharedUrl);doc.save(filename);}
