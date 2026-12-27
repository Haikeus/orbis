'use strict';
/* ===== v3.0.2: полный перевод, имена EN, исторические генералы/лидеры =====
   Первый запуск — английский, селектор языка сверху стартового экрана.
   Перевод: словари фрагментов (dict-game.js + dict-world.js) + имена стран/
   городов/областей/каналов/месторождений/генералов. Применяется ко всем
   текстовым узлам DOM (MutationObserver, оригинал хранится — возврат на RU
   точный), атрибутам title/placeholder, canvas-тексту, prompt/alert. */
(function(){
'use strict';
const LANG_IDX={en:1,ru:2,uk:3,fr:4}; /* колонки в словарях [ru,en,uk,fr] -> индекс ниже */
const COL={en:1,uk:2,fr:3};
function curLang(){try{return localStorage.getItem('mf_lang')||'en'}catch(e){return 'en'}}

/* --- словари фрагментов --- */
let FRAGS=[];
try{if(typeof MF_DICT_GAME!=='undefined')FRAGS=FRAGS.concat(MF_DICT_GAME)}catch(e){}
try{if(typeof MF_DICT_WORLD!=='undefined')FRAGS=FRAGS.concat(MF_DICT_WORLD)}catch(e){}
const seenFrag=new Set();FRAGS=FRAGS.filter(r=>r&&r[0]&&!seenFrag.has(r[0])&&seenFrag.add(r[0]));
FRAGS.sort((a,b)=>b[0].length-a[0].length);

/* --- имена: RU -> EN (страны/города/области/каналы/месторождения) --- */
const NAME_EN=new Map(),NAME_UK=new Map(),NAME_FR=new Map();
function addName(ru,en,uk,fr){if(!ru)return;
 if(en&&en!==ru&&!NAME_EN.has(ru))NAME_EN.set(ru,en);
 if(uk&&uk!==ru&&!NAME_UK.has(ru))NAME_UK.set(ru,uk);
 if(fr&&fr!==ru&&!NAME_FR.has(ru))NAME_FR.set(ru,fr);}
try{
 if(typeof W_COUNTRIES!=='undefined'&&typeof W_COUNTRIES_EN!=='undefined')
  W_COUNTRIES.forEach((c,i)=>addName(c[1],W_COUNTRIES_EN[i]));
 if(typeof W_SETTLEMENTS!=='undefined'&&typeof W_SETTLEMENTS_EN!=='undefined')
  W_SETTLEMENTS.forEach((s,i)=>addName(s[0],W_SETTLEMENTS_EN[i]));
 if(typeof W_REGIONS!=='undefined'&&typeof W_REGIONS_EN!=='undefined')
  W_REGIONS.forEach((r,i)=>addName(r[0],W_REGIONS_EN[i]));
 if(typeof W_DEPOSITS!=='undefined')W_DEPOSITS.forEach(d=>addName(d.ru,d.en));
}catch(e){}
const CANAL_EN={'Суэцкий канал':'Suez Canal','Панамский канал':'Panama Canal','Босфор':'Bosphorus',
 'Дарданеллы':'Dardanelles','Малаккский пролив':'Malacca Strait','Гибралтарский пролив':'Strait of Gibraltar',
 'Датские проливы':'Danish Straits','Кильский канал':'Kiel Canal','Коринфский канал':'Corinth Canal',
 'Ормузский пролив':'Strait of Hormuz','Баб-эль-Мандеб':'Bab el-Mandeb','Берингов пролив':'Bering Strait',
 'Ла-Манш':'English Channel','Тайваньский пролив':'Taiwan Strait','Корейский пролив':'Korea Strait',
 'Мозамбикский пролив':'Mozambique Channel','Магелланов пролив':'Strait of Magellan','Пролив Дрейка':'Drake Passage',
 'Торресов пролив':'Torres Strait','Зондский пролив':'Sunda Strait','Ломбокский пролив':'Lombok Strait',
 'Канал Святого Георгия':'St George\u2019s Channel','Флоридский пролив':'Straits of Florida',
 'Юкатанский пролив':'Yucatán Channel','Наветренный пролив':'Windward Passage','Мона (пролив)':'Mona Passage',
 'Басса (пролив)':'Bass Strait','Куков пролив':'Cook Strait','Лаперуза':'La Pérouse Strait','Цугарский пролив':'Tsugaru Strait'};
for(const k in CANAL_EN)addName(k,CANAL_EN[k]);
/* генералы/лидеры: все варианты имён */
function addPoolNames(pool){if(!pool)return;
 for(const code in pool)for(const e of pool[code])if(Array.isArray(e))addName(e[1],e[0],e[2],e[3]);}
try{
 if(typeof GEN_POOLS!=='undefined')addPoolNames(GEN_POOLS);
 if(typeof GEN_REGIONAL!=='undefined')addPoolNames(GEN_REGIONAL);
 if(typeof LEADER_POOLS!=='undefined')addPoolNames(LEADER_POOLS);
 if(typeof LEADER_REGIONAL!=='undefined')addPoolNames(LEADER_REGIONAL);
}catch(e){}
/* длинные имена первыми для замены внутри предложений */
const NAME_LIST=[...NAME_EN.keys()].sort((a,b)=>b.length-a.length);
const NAME_LIST_UK=[...NAME_UK.keys()].sort((a,b)=>b.length-a.length);
const NAME_LIST_FR=[...NAME_FR.keys()].sort((a,b)=>b.length-a.length);

const trCache=new Map();
const CYR_LETTER='А-Яа-яЁёІіЇїЄєҐґ';
function escRe(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
const fragReCache=new Map();
function replaceFrag(out,ru,repl){
 if(!out.includes(ru))return out;
 let re=fragReCache.get(ru);
 if(!re){
  const pre=new RegExp('^['+CYR_LETTER+']').test(ru)?'(?<!['+CYR_LETTER+'])':'';
  const post=new RegExp('['+CYR_LETTER+']$').test(ru)?'(?!['+CYR_LETTER+'])':'';
  re=new RegExp(pre+escRe(ru)+post,'g');
  if(fragReCache.size>3000)fragReCache.clear();
  fragReCache.set(ru,re);
 }
 return out.replace(re,()=>repl);
}
const TRANSLIT={'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y',
 'к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'kh',
 'ц':'ts','ч':'ch','ш':'sh','щ':'shch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya',
 'і':'i','ї':'yi','є':'ye','ґ':'g','ў':'u','џ':'dz','ђ':'dj','ћ':'c','љ':'lj','њ':'nj','ѕ':'dz','ѓ':'gj','ќ':'kj'};
function translit(s){
 return s.replace(/[\u0400-\u04FF]+/g,w=>{
  let out='';
  for(const ch of w){const low=ch.toLowerCase();const t=TRANSLIT[low];
   if(t===undefined)out+=ch;
   else out+=ch===low?t:t.charAt(0).toUpperCase()+t.slice(1);}
  return out;});
}
function trText(s){
 if(typeof s!=='string'||!s)return s;
 const lang=curLang();if(lang==='ru')return s;
 if(!/[А-Яа-яЁёІіЇїЄє]/.test(s))return s;
 const key=lang+'\u0001'+s;
 if(trCache.has(key))return trCache.get(key);
 let out=s;
 /* 1) фразовые фрагменты с границами слова (границы защищают имена:
       «мир» внутри Житомира и «да» внутри Дании не заменяются) */
 const col=COL[lang];
 for(const row of FRAGS)out=replaceFrag(out,row[0],row[col]||row[1]||row[0]);
 /* 2) имена целиком: страны/города/области/каналы/месторождения/генералы */
 const names=lang==='en'?NAME_LIST:lang==='uk'?NAME_LIST_UK:NAME_LIST_FR;
 const map=lang==='en'?NAME_EN:lang==='uk'?NAME_UK:NAME_FR;
 for(const ru of names)out=replaceFrag(out,ru,map.get(ru));
 if(lang!=='en')for(const ru of NAME_LIST)out=replaceFrag(out,ru,NAME_EN.get(ru));
 /* 3) EN/FR: оставшиеся кириллические имена — транслитерация, русского не остаётся */
 if(lang==='en'||lang==='fr')out=translit(out);
 if(trCache.size>4000)trCache.clear();
 trCache.set(key,out);
 return out;
}
window.trText=trText;

/* --- DOM: перевод всех текстовых узлов с сохранением оригинала --- */
const origText=new WeakMap(),appliedText=new WeakMap();
const origAttr=new WeakMap();
let translating=false;
function translateNode(node){
 if(node.nodeType===3){
  const cur=node.nodeValue;
  if(!cur||!/[\u0400-\u04FF]/.test(cur)&&appliedText.get(node)===cur)return;
  let orig=origText.get(node);
  if(orig!==undefined&&cur!==orig&&cur!==appliedText.get(node)){
   /* текст выставил applyI18n уже на целевом языке — оригинал не затираем */
   try{
    if(typeof I18N!=='undefined'&&curLang()!=='ru'&&
       Object.values(I18N[curLang()]||{}).includes(cur.trim())){
     appliedText.set(node,cur);return;
    }
   }catch(e){}
   if(!/[\u0400-\u04FF]/.test(cur)){appliedText.set(node,cur);return}
   orig=cur;origText.set(node,orig);
  }
  if(orig===undefined){orig=cur;origText.set(node,orig)}
  const out=curLang()==='ru'?orig:trText(orig);
  if(out!==cur)node.nodeValue=out;
  appliedText.set(node,node.nodeValue);
  return;
 }
 if(node.nodeType!==1)return;
 const tag=node.tagName;
 if(tag==='SCRIPT'||tag==='STYLE'||tag==='TEXTAREA')return;
 for(const attr of['title','placeholder']){
  if(node.hasAttribute&&node.hasAttribute(attr)){
   let store=origAttr.get(node);if(!store){store={};origAttr.set(node,store)}
   const cur=node.getAttribute(attr);
   if(store[attr]===undefined||(store[attr+'_applied']!==undefined&&cur!==store[attr+'_applied']&&cur!==store[attr]))
    store[attr]=cur;
   const out=curLang()==='ru'?store[attr]:trText(store[attr]);
   if(out!==cur)node.setAttribute(attr,out);
   store[attr+'_applied']=node.getAttribute(attr);
  }
 }
 for(const ch of[...node.childNodes])translateNode(ch);
}
function translateAll(){
 if(translating||typeof document==='undefined')return;
 translating=true;
 try{translateNode(document.body);
  document.title=curLang()==='ru'?'МИРОФРОНТ: ЭПОХА ДЕРЖАВ — вся планета, пошаговые бои'
   :trText('МИРОФРОНТ: ЭПОХА ДЕРЖАВ — вся планета, пошаговые бои');
 }catch(e){}
 translating=false;
}
let moTimer=0;
try{
 const mo=new MutationObserver(muts=>{
  if(translating)return;
  clearTimeout(moTimer);moTimer=setTimeout(translateAll,30);
 });
 document.addEventListener('DOMContentLoaded',()=>{
  mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','placeholder']});
  translateAll();markLangTop();
 });
}catch(e){}

/* --- canvas-текст (бой, каналы, подписи) --- */
try{
 const proto=CanvasRenderingContext2D.prototype;
 for(const m of['fillText','strokeText']){
  const orig=proto[m];
  proto[m]=function(txt,...rest){return orig.call(this,typeof txt==='string'?trText(txt):txt,...rest)};
 }
 const origMeasure=proto.measureText;
 proto.measureText=function(txt){return origMeasure.call(this,typeof txt==='string'?trText(txt):txt)};
}catch(e){}
/* --- prompt/alert --- */
try{
 const op=window.prompt,oa=window.alert;
 window.prompt=function(msg,def){return op.call(window,typeof msg==='string'?trText(msg):msg,def)};
 window.alert=function(msg){return oa.call(window,typeof msg==='string'?trText(msg):msg)};
}catch(e){}

/* --- селектор языка сверху + применение --- */
function markLangTop(){
 const lang=curLang();
 document.querySelectorAll('#langTop button').forEach(b=>{
  const on=b.dataset.lang===lang;
  b.style.outline=on?'2px solid #f0c040':'';
  b.style.background=on?'#b8860b':'';
  b.style.fontWeight=on?'700':'';
 });
 const sel=document.getElementById('langSel');if(sel)sel.value=lang;
 const set=document.getElementById('setLang');if(set)set.value=lang;
}
const _setLangUI=(typeof setLangUI==='function')?setLangUI:null;
window.setLangUI=function(lang){
 try{localStorage.setItem('mf_lang','ru')}catch(e){}
 trCache.clear();translateAll(); /* вернуть русские оригиналы */
 try{localStorage.setItem('mf_lang',lang)}catch(e){}
 if(typeof setLang==='function')setLang(lang);
 trCache.clear();
 /* подписи городов на карте — из оригинала */
 try{
  if(typeof labelEls!=='undefined'&&typeof SETTLEMENTS!=='undefined')
   labelEls.forEach((t,i)=>{const s=SETTLEMENTS[i];
    t.textContent=(s[5]===3?'★ ':'')+(lang==='ru'?s[0]:trText(s[0]));
    origText.set(t.firstChild||t,t.textContent);});
 }catch(e){}
 try{if(typeof renderLog==='function')renderLog()}catch(e){}
 try{if(typeof updateTop==='function'&&started)updateTop()}catch(e){}
 try{if(selSettle>=0&&typeof renderSelCard==='function')renderSelCard()}catch(e){}
 markLangTop();translateAll();
 if(typeof hint==='function')hint('🌐 '+({en:'Language: English',ru:'Язык: русский',uk:'Мова: українська',fr:'Langue : français'}[lang]||lang));
};
try{window.setLangUI=window.setLangUI}catch(e){}

/* --- исторические генералы --- */
function poolFor(pools,regional,code){
 if(pools&&pools[code]&&pools[code].length)return pools[code];
 let region='europe';
 try{if(typeof COUNTRY_REGION!=='undefined'&&COUNTRY_REGION[code])region=COUNTRY_REGION[code]}catch(e){}
 if(regional&&regional[region]&&regional[region].length)return regional[region];
 return null;
}
const _makeGeneral=(typeof makeGeneral==='function')?makeGeneral:null;
if(_makeGeneral){
 window.makeGeneral=function(owner,city){
  const g=_makeGeneral(owner,city);
  try{
   const code=C[owner].code;
   const pool=poolFor(typeof GEN_POOLS!=='undefined'?GEN_POOLS:null,
                      typeof GEN_REGIONAL!=='undefined'?GEN_REGIONAL:null,code);
   if(pool){
    const used=new Set(generals.filter(x=>x.owner===owner).map(x=>x.name));
    const free=pool.filter(e=>!used.has(e[1]));
    const pick=free.length?free[Math.floor(Math.random()*free.length)]
                          :pool[Math.floor(Math.random()*pool.length)];
    g.name=pick[1];g.names=pick;
   }
  }catch(e){}
  return g;
 };
 try{makeGeneral=window.makeGeneral}catch(e){}
}
/* --- исторические лидеры --- */
window.pickLeaderName=function(code){
 try{
  const pool=poolFor(typeof LEADER_POOLS!=='undefined'?LEADER_POOLS:null,
                     typeof LEADER_REGIONAL!=='undefined'?LEADER_REGIONAL:null,code);
  if(pool)return pool[Math.floor(Math.random()*pool.length)][1];
 }catch(e){}
 return 'Александр';
};
try{pickLeaderName=window.pickLeaderName}catch(e){}

/* --- месторождения в карточке области --- */
window.depositTextForRegion=function(regIdx){
 try{
  if(typeof W_DEPOSITS==='undefined')return '';
  const list=W_DEPOSITS.filter(d=>mapMode==='world'?d.reg===regIdx:
    d.lon>=-25&&d.lon<=50&&d.lat>=34&&d.lat<=72&&
    Math.hypot((d.lon+25)*15-REGIONS[regIdx][3],(72-d.lat)*23.5-REGIONS[regIdx][4])<46);
  if(!list.length)return '';
  const ICON={oil:'🛢️ нефть',gas:'🔥 газ',gold:'🥇 золото',diamond:'💎 алмазы',
              uranium:'☢️ уран',rare:'🧲 редкоземы',coal:'⬛ уголь'};
  return '<br>Месторождения: '+list.map(d=>`${ICON[d.t]||d.t} (${d.ru})`).join(', ');
 }catch(e){return ''}
};
try{depositTextForRegion=window.depositTextForRegion}catch(e){}

/* первый запуск: английский + селектор сверху подсвечен */
document.addEventListener('DOMContentLoaded',()=>{
 const lang=curLang();
 if(typeof setLang==='function')setLang(lang);
 markLangTop();
 setTimeout(()=>{translateAll();markLangTop()},60);
});
window.MF_LANGFIX={trText,translateAll,markLangTop,
 counts:{frags:FRAGS.length,namesEn:NAME_EN.size}};
})();

