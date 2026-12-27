'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>Math.round(n).toLocaleString('ru-RU');
const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const R_NAME=0,R_CTR=1,R_PATH=2,R_CX=3,R_CY=4,R_POP=5,R_INC=6,R_FOOD=7,R_STEEL=8,R_OIL=9,R_TER=10,R_CAP=11,R_NB=12;
const S_NAME=0,S_REG=1,S_X=2,S_Y=3,S_POP=4,S_TYPE=5;
const TYPE_NAME=['Село / посёлок','Город (районный центр)','Крупный город','Столица'];
const TYPE_ICON=['🏡','🏘️','🏙️','⭐'];
const key2=(a,b)=>a<b?a+'_'+b:b+'_'+a;
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=(n>>16)+amt,g=((n>>8)&255)+amt,b=(n&255)+amt;
 r=clamp(r,0,255);g=clamp(g,0,255);b=clamp(b,0,255);return '#'+((r<<16)|(g<<8)|b).toString(16).padStart(6,'0')}
let AC=null;
function beep(f,d,type,v){if(typeof sfxMuted!=='undefined'&&sfxMuted)return;try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),g=AC.createGain();o.type=type||'square';o.frequency.value=f;
 g.gain.setValueAtTime(v||0.05,AC.currentTime);g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+(d||0.12));
 o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+(d||0.12));}catch(e){}}

/* ===== состояние ===== */
let mode='solo';               // solo | hotseat | online
let humans=[];                 // [{name,country}] люди
let curHuman=0;                // чей ход (hotseat/online: индекс в humans для этого устройства в online = свой)
let myHumanIdx=0;              // online: кто я
let difficulty=1,turn=1,gameOver=false,started=false;
let C=[],R=[],S=[],rel={},wars=new Set(),allies=new Set(),trades=new Set();
let prices={food:3,steel:6,oil:13};
let logs=[],selSettle=-1,selRegion=-1,attackFrom=-1;
let readySet=new Set();        // online: кто закончил ход
const player=()=>humans[curHuman]?humans[curHuman].country:-1;
const isHumanCountry=ci=>humans.some(h=>h.country===ci);
function getRel(a,b){if(a===b)return 100;const k=key2(a,b);return rel[k]!==undefined?rel[k]:0}
function addRel(a,b,d){if(a===b)return;const k=key2(a,b);rel[k]=clamp(getRel(a,b)+d,-100,100)}
const atWar=(a,b)=>wars.has(key2(a,b));
const allied=(a,b)=>allies.has(key2(a,b));
const hasTrade=(a,b)=>trades.has(key2(a,b));
function log(t,imp){logs.unshift({turn,t,imp:!!imp});if(logs.length>90)logs.pop();renderLog()}
function renderLog(){$('logBox').innerHTML=logs.slice(0,16).map(l=>
 `<div class="${l.imp?'imp':''}"><span class="small">Ход ${l.turn}.</span> ${l.t}</div>`).join('')}
function hint(t){const h=$('hint');if(!t){h.style.display='none';return}h.textContent=t;h.style.display='block';
 clearTimeout(hint._t);hint._t=setTimeout(()=>h.style.display='none',4200)}
const countrySettlements=ci=>S.filter(s=>s.owner===ci);
const countryArmy=ci=>S.reduce((a,s)=>a+(s.owner===ci?s.gar:0),0);
const settleDist=(a,b)=>Math.hypot(SETTLEMENTS[a][S_X]-SETTLEMENTS[b][S_X],SETTLEMENTS[a][S_Y]-SETTLEMENTS[b][S_Y]);

function initState(){
 C=COUNTRIES.map(c=>({code:c[0],name:c[1],flag:c[2],color:c[3],pop:c[4],tier:c[5],
   money:60+c[5]*45,food:40+c[5]*25,steel:15+c[5]*14,oil:8+c[5]*9,man:30+Math.round(c[4]*1.6),alive:true,tech:{nuke:0,missiles:0},counter:0,stats:{tradeEarned:0,captured:0}}));
 R=REGIONS.map(r=>({owner:r[R_CTR]}));
 const rng=mulberry(20261226);
 S=SETTLEMENTS.map(s=>{
   const reg=REGIONS[s[S_REG]],tier=COUNTRIES[reg[R_CTR]][5];
   let gar=1+Math.round(s[S_TYPE]*1.6+s[S_POP]/160+tier*0.7+rng()*2);
   if(s[S_TYPE]===3)gar+=6;
   return {owner:reg[R_CTR],gar:clamp(gar,1,26),fort:s[S_TYPE]>=2?1:0,build:{market:0,port:0,warehouse:0,factory:0,university:0,fortress:0},constr:null,resist:0,assim:100,popMod:0,homeOwner:reg[R_CTR]};
 });
 rel={};wars=new Set();allies=new Set();trades=new Set();logs=[];turn=1;gameOver=false;
 prices={food:3,steel:6,oil:13};routes=[];embargos=new Set();pendingOffers=[];priceHist={food:[2,3,3,4,3,3],steel:[5,6,5,6,7,6],oil:[11,12,13,12,14,13]};routeFrom=-1;nextRouteId=1;
 const byCode={};COUNTRIES.forEach((c,i)=>byCode[c[0]]=i);
 const EU=['FRA','DEU','ITA','ESP','PRT','BEL','NLD','LUX','AUT','IRL','DNK','SWE','FIN','POL','CZE','SVK','HUN','SVN','HRV','GRC','BGR','ROU','EST','LVA','LTU','MLT','CYP'];
 for(const a of EU)for(const b of EU)if(a<b)rel[key2(byCode[a],byCode[b])]=45+Math.round(rng()*25);
 for(let a=0;a<C.length;a++)for(let b=a+1;b<C.length;b++)
   if(rel[key2(a,b)]===undefined)rel[key2(a,b)]=Math.round(rng()*30-12);
 fleets=[];spyReady={};intelUntil={};nextFleetId=1;
 applyScenario();periodUnitNames();
 S.forEach((st,i)=>{st.homeOwner=st.owner;st.resist=0;st.assim=100});
 initGenerals();generateMissions();
 updateRegionOwners();
}
function updateRegionOwners(){
 for(let i=0;i<R.length;i++){
   const counts={};
   for(let j=0;j<S.length;j++)if(SETTLEMENTS[j][S_REG]===i)counts[S[j].owner]=(counts[S[j].owner]||0)+1;
   let best=REGIONS[i][R_CTR],bn=-1;
   for(const k in counts)if(counts[k]>bn){bn=counts[k];best=+k}
   R[i].owner=best;
 }
}

