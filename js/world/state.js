'use strict';
/* ===== МИРОФРОНТ v3.0.2: мир, общество, блоки, дроны, космос, магия ===== */
let W3=null,NEUTRAL=-1,magicOn=true,moveFrom=-1,paraFrom=-1,droneFrom=-1;
try{magicOn=localStorage.getItem('mf_magic')!=='0'}catch(e){}
const BLOCS=[
 {id:'nato',name:'НАТО',icon:'🛡️',color:'#3b6ea5',members:['USA','CAN','GBR','FRA','DEU','ITA','ESP','PRT','NLD','BEL','LUX','DNK','NOR','ISL','POL','CZE','SVK','HUN','ROU','BGR','GRC','TUR','EST','LVA','LTU','SVN','HRV','MNE','MKD','ALB','FIN','SWE']},
 {id:'eu',name:'Евросоюз',icon:'🇪🇺',color:'#2a4d9b',members:['FRA','DEU','ITA','ESP','PRT','NLD','BEL','LUX','DNK','IRL','POL','CZE','SVK','HUN','ROU','BGR','GRC','EST','LVA','LTU','SVN','HRV','AUT','FIN','SWE','MLT','CYP']},
 {id:'brics',name:'БРИКС',icon:'🧱',color:'#b8860b',members:['BRA','RUS','IND','CHN','ZAF','EGY','ETH','IRN','ARE','IDN']},
 {id:'csto',name:'ОДКБ',icon:'⭐',color:'#7a3b4a',members:['RUS','BLR','KAZ','KGZ','TJK']},
 {id:'sco',name:'ШОС',icon:'🐉',color:'#3d7d5c',members:['CHN','RUS','IND','PAK','KAZ','KGZ','TJK','UZB','IRN','BLR']},
 {id:'asean',name:'АСЕАН',icon:'🌺',color:'#c46a2b',members:['IDN','MYS','SGP','THA','VNM','PHL','MMR','KHM','LAO','BRN']},
 {id:'au',name:'Афросоюз',icon:'🦁',color:'#4a7c43',members:['NGA','ZAF','EGY','ETH','KEN','GHA','MAR','DZA','AGO','TZA']},
];
const COMPANIES=[
 {id:'yabloko',name:'🍏 ЯблокоТех',sector:'tech',cost:300,inc:26,res:6},
 {id:'micro',name:'🪟 МикроСофт',sector:'tech',cost:280,inc:24,res:6},
 {id:'gugl',name:'🔍 ГуглСтрой',sector:'tech',cost:260,inc:22,res:5},
 {id:'neft',name:'🛢 НефтеГигант',sector:'oil',cost:240,inc:20,res:1,oil:6},
 {id:'zoloto',name:'🥇 ЗолотоПром',sector:'gold',cost:220,inc:18,res:1,gold:5},
 {id:'bank',name:'🏦 МироБанк',sector:'bank',cost:250,inc:23,res:2},
 {id:'auto',name:'🚗 АвтоВолга',sector:'auto',cost:200,inc:16,res:2,steel:3},
 {id:'raketa',name:'🚀 КосмоЛёт',sector:'space',cost:340,inc:18,res:9},
 {id:'farma',name:'💊 ФармаЖизнь',sector:'pharma',cost:210,inc:17,res:4},
 {id:'agro',name:'🌾 АгроМир',sector:'food',cost:150,inc:12,res:1,food:6},
];
const LEADER_NAMES=['Александр','Виктория','Николай','Елена','Дмитрий','Анна','Сергей','Мария','Иван','Ольга','Пётр','София'];
const LEADER_TRAITS=[['реформатор','+образование'],['генерал','+армия'],['экономист','+доход'],['популист','+счастье, −деньги'],['учёный','+наука'],['дипломат','+отношения']];
const WONDERS=[{id:'eiffel',name:'🗼 Башня Мира',cost:400,bonus:'туризм +💰18/ход'},{id:'burj',name:'🏙 Небоскрёб-гигант',cost:500,bonus:'+💰22/ход'},{id:'spaceport',name:'🚀 Космодром',cost:450,bonus:'спутники дешевле'},{id:'dam',name:'🌊 ГЭС-гигант',cost:380,bonus:'+🏭 сталь и энергия'},{id:'temple',name:'✨ Храм Магии',cost:300,bonus:'+мана каждый ход'}];
function setDataset(m){
 mapMode=m;
 if(m==='world'){COUNTRIES=W_COUNTRIES;REGIONS=W_REGIONS;SETTLEMENTS=W_SETTLEMENTS;MAPW=W_META.width;MAPH=W_META.height}
 else{COUNTRIES=EU_COUNTRIES;REGIONS=EU_REGIONS;SETTLEMENTS=EU_SETTLEMENTS;MAPW=1125;MAPH=900}
 view={x:0,y:0,w:MAPW,h:MAPH};syncAspect();ADJ=null;selSettle=-1;selRegion=-1;attackFrom=-1;routeFrom=-1;moveFrom=-1;
 const svg=$('map');if(svg)svg.setAttribute('viewBox',`0 0 ${MAPW} ${MAPH}`);
}
function countryByCode(code){return COUNTRIES.findIndex(c=>c[0]===code)}
function defaultBlocs(ci){
 if(!COUNTRIES[ci])return [];
 const code=COUNTRIES[ci][0];return BLOCS.filter(b=>b.members.includes(code)).map(b=>b.id);
}
function initW3(){
 W3={countries:C.slice(0,COUNTRIES.length).map((c,ci)=>{
  const rng=mulberry(hashStr(c.code+'w3'));
  return {birth:+(0.4+rng()*2.2).toFixed(1),social:20+Math.round(rng()*40),edu:25+c.tier*11+Math.round(rng()*15),
   sci:Math.round(c.tier*4+rng()*8),happy:48+Math.round(rng()*25),stab:55+Math.round(rng()*30),tax:20,
   leader:{name:(typeof pickLeaderName==='function'?pickLeaderName(c.code):LEADER_NAMES[Math.floor(rng()*LEADER_NAMES.length)]),trait:LEADER_TRAITS[Math.floor(rng()*LEADER_TRAITS.length)][0],approval:45+Math.round(rng()*35),until:turn+24+Math.floor(rng()*24)},
   research:0,techs:[],mana:magicOn?20+c.tier*8:0,space:0,sats:[],bio:0,vaccine:0,
   companies:[],blocs:defaultBlocs(ci),gold:10+c.tier*6,uranium:c.tier>=4?4:0,rare:c.tier*2,
   drones:0,planes:0,aa:0,wonders:[],tourism:0,refugees:0};
 }),
 cities:S.map((s,i)=>({housing:SETTLEMENTS[i][S_TYPE]*2,airfield:SETTLEMENTS[i][S_TYPE]===3?1:0,
   station:SETTLEMENTS[i][S_TYPE]>=2?1:0,epidemic:0,decon:s.nuked?3:0,company:null,wonder:null})),
 armies:[],shipsHex:[],trains:[],planesFly:[],weather:{},epidemics:[],customBlocs:[],nextArmyId:1,events:[]};
 // железные дороги между крупными городами одной страны (визуально + скорость)
 W3.rails=[];
 for(let ci=0;ci<C.length;ci++){
  const big=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&SETTLEMENTS[i][S_TYPE]>=2)
   .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,14);
  for(let k=1;k<big.length;k++){
   let best=-1,bd=1e18;for(let j=0;j<k;j++){const d=settleDist(big[k],big[j]);if(d<bd){bd=d;best=big[j]}}
   if(best>=0&&bd<900)W3.rails.push({a:best,b:big[k],built:1});
  }
 }
}
function w3c(ci){return W3?W3.countries[ci]:null}
function ensureNeutral(){
 NEUTRAL=C.findIndex(c=>c.code==='NEU');
 if(NEUTRAL<0){C.push({code:'NEU',name:'Нейтральные руины',flag:'🏚️',color:'#8a8a8a',pop:0,tier:1,money:0,food:0,steel:0,oil:0,man:0,alive:true,tech:{nuke:0,missiles:0},counter:0,stats:{tradeEarned:0,captured:0},budget:{tax:0,pact:0,routes:0,upkeep:0,raid:0,net:0}});
  NEUTRAL=C.length-1;
  if(W3&&W3.countries.length<C.length)W3.countries.push({birth:0,social:0,edu:0,sci:0,happy:0,stab:0,tax:0,leader:{name:'—',trait:'—',approval:0,until:9999},research:0,techs:[],mana:0,space:0,sats:[],bio:0,vaccine:0,companies:[],blocs:[],gold:0,uranium:0,rare:0,drones:0,planes:0,aa:0,wonders:[],tourism:0,refugees:0});
 }
 return NEUTRAL;
}
const _initState=initState;
initState=function(){
 if(mapMode==='world')scenario='2026';
 _initState();initW3();ensureNeutral();
};
function isPortW(i){
 if(mapMode==='world'&&typeof W_PORTS!=='undefined')return W_PORTS.includes(i)||(S[i]&&cityBuild(i).port>0);
 return PORT_NAMES.has(SETTLEMENTS[i][S_NAME]);
}
const _isPort=isPort;isPort=isPortW;
