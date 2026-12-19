import {freshDemoRecipes,type DemoRecipe} from './buyer-demo';
export type ImportMode='manual'|'text'|'album'|'photo'|'audio'|'voice'|'video'|'link';
export type ImportExample={id:string;mode:ImportMode;label:string;source:string;recipe:DemoRecipe;recipes?:DemoRecipe[]};
const [pasta,salad,apples,oats]=freshDemoRecipes();
export const importExamples:ImportExample[]=[
 {id:'text-soup',mode:'text',label:'Записка с рецептом супа',source:'Овощной суп\nКартофель — 2 шт.; морковь — 1 шт.; вода — 700 мл; соль — по вкусу.\nНарезать овощи. Варить в кипящей воде 20 минут, посолить.',recipe:{id:'sample-soup',image:'demo-photos/soup.jpg',title:'Овощной суп',category:'Супы',time:'30 минут',ingredients:['Картофель — 2 шт.','Морковь — 1 шт.','Вода — 700 мл','Соль — по вкусу'],steps:['Нарежьте картофель и морковь небольшими кусочками.','Опустите овощи в кипящую воду и варите 20 минут.','Посолите по вкусу и подавайте.']}},
 {id:'text-pasta',mode:'text',label:'Паста из заметок',source:'Паста 160 г, томаты 250 г, масло 1 ст. л., базилик, соль. Сварить пасту, тушить томаты 5 минут, смешать и добавить базилик.',recipe:pasta},
 {id:'photo-apples',mode:'photo',label:'Карточка из кулинарной тетради',source:'Яблоки — 2 шт.\nКорица — ½ ч. л.\nМёд — 1 ч. л.\nВода — 2 ст. л.\nЗапекать с корицей и водой 20 минут при 180 °C. Добавить мёд после остывания.',recipe:apples},
 {id:'photo-salad',mode:'photo',label:'Рецепт салата на листочке',source:'Нут — 200 г; огурец — 1 шт.; томаты — 2 шт.\nМасло — 1 ст. л.; лимонный сок — 1 ст. л.; соль.\nПромыть нут, нарезать овощи и смешать с заправкой.',recipe:salad},
 {id:'audio-oats',mode:'audio',label:'Сценарий голосового рецепта каши',source:'«Возьмите 60 граммов овсяных хлопьев и 250 миллилитров молока. Сварите по инструкции на пачке. Добавьте нарезанную грушу, прогрейте две минуты, посыпьте корицей».',recipe:oats},
 {id:'audio-pasta',mode:'audio',label:'Сценарий рассказа о пасте',source:'«На двоих — 160 граммов пасты, 250 граммов томатов, столовая ложка масла, базилик и соль. Сварите пасту, потушите томаты пять минут и всё смешайте».',recipe:pasta},
 {id:'link-dessert',mode:'link',label:'Instagram · рецепт десерта',source:'Учебный пример описания видеопубликации:\nПеченье — 200 г; сметана — 300 г; сахар — 60 г; вишня — 200 г. Смешать сметану с сахаром. Выложить слоями печенье, крем и вишню. Охладить 2 часа.',recipe:{id:'sample-dessert',image:'demo-photos/dessert.jpg',title:'Вишнёвый десерт без выпечки',category:'Десерты',time:'20 минут + 2 часа охлаждения',ingredients:['Печенье — 200 г','Сметана — 300 г','Сахар — 60 г','Вишня — 200 г'],steps:['Смешайте сметану с сахаром.','Выложите слоями печенье, крем и вишню.','Уберите десерт в холодильник на 2 часа.']}},
 {id:'link-salad',mode:'link',label:'YouTube / VK · описание салата',source:'Учебный пример описания видео: нут 200 г, огурец 1 шт., томаты 2 шт., масло и лимонный сок по 1 ст. л., соль. Промыть нут, нарезать овощи, смешать с заправкой.',recipe:salad},
];
export function exampleDraft(example:ImportExample):DemoRecipe{return {...example.recipe,ingredients:[...example.recipe.ingredients],steps:[...example.recipe.steps]};}

// Platforms recognized by version 135. Examples simulate access, never promise downloads.
export const demoPlatforms=['Instagram','YouTube','VK','Rutube','Дзен','Одноклассники','TikTok','Pinterest','Telegram','Сайт с рецептом'];
for(const platform of demoPlatforms.filter(p=>!['Instagram'].includes(p)))importExamples.push({id:'platform-'+platform,mode:'link',label:platform+' · учебный рецепт',source:'Описание открытой публикации: '+importExamples[1].source,recipe:{...pasta,source:'Учебный источник: '+platform}});
importExamples.push(
 {id:'album-dish',mode:'album',label:'Фото блюда и процесса',source:'Три фото: блюдо, подготовка и подача. В полном продукте можно сохранить фото без текста или запросить черновик ИИ.',recipe:{...salad,image:'demo-photos/salad.jpg',sourceImages:['demo-photos/salad.jpg','demo-photos/prep.jpg','demo-photos/salad2.jpg']}},
 {id:'photo-combined',mode:'photo',label:'Один рецепт на двух снимках',source:'Снимок 1: яблоки 2 шт., корица ½ ч. л., мёд 1 ч. л., вода 2 ст. л.\nСнимок 2: запекать при 180 °C 20 минут, остудить и добавить мёд.',recipe:apples},
 {id:'photo-separate',mode:'photo',label:'Два снимка — два отдельных рецепта',source:'Первая учебная карточка: яблоки с корицей. Вторая: салат с нутом. Получатся две отдельные карточки.',recipe:apples,recipes:[apples,salad]},
 {id:'voice-oats',mode:'voice',label:'Надиктовать рецепт · учебная расшифровка',source:importExamples.find(e=>e.id==='audio-oats')!.source,recipe:oats},
 {id:'video-pasta',mode:'video',label:'Видеофайл · извлечение речи',source:'Учебный сценарий: извлечь звуковую дорожку видео, получить расшифровку и составить рецепт. '+importExamples[1].source,recipe:pasta}
);

importExamples.push({id:'link-fallback',mode:'link',label:'Описание недоступно · резервная вставка текста',source:importExamples[0].source,recipe:importExamples[0].recipe});
