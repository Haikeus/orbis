'use strict';
/* --- шпионы --- */
const SPY_ACTIONS={
 recon:{icon:'👁️',name:'Разведка',cost:25,desc:'гарнизоны, флот и генералы страны видны 3 хода'},
 steal:{icon:'💸',name:'Украсть деньги',cost:30,desc:'увести часть казны'},
 sabotage:{icon:'🧨',name:'Диверсия',cost:45,desc:'взорвать здание/стройку в городе'},
 bridge:{icon:'🌉',name:'Взорвать мост/дорогу',cost:40,desc:'маршруты города встанут на 2 хода'},
 incite:{icon:'🔥',name:'Поднять недовольство',cost:50,desc:'сопротивление в оккупированном городе вырастет'},
};
function spySuccess(a,b){
 const counter=C[b].counter||0;
 return clamp(0.72-counter*0.12+(getRel(a,b)<-40?0.05:0),0.25,0.9);
}
function applySpy(a,kind,targetCountry,city){
 const act=SPY_ACTIONS[kind];if(!act)return 'Нет такого задания';
 if(spyReady[a]&&turn<spyReady[a])return `Агенты восстанавливаются до хода ${spyReady[a]}`;
 if(C[a].money<act.cost)return `Нужно 💰${act.cost}`;
 C[a].money-=act.cost;spyReady[a]=turn+3;
 const ok=Math.random()<spySuccess(a,targetCountry);
 if(!ok){
  addRel(a,targetCountry,-12);
  log(`🕵️ Агент ${C[a].name} пойман в стране ${C[targetCountry].name}! Отношения упали.`,isHumanCountry(a)||isHumanCountry(targetCountry));
  return 'fail';
 }
 if(kind==='recon'){intelUntil[targetCountry]=turn+3;
  const fl=fleets.filter(f=>f.owner===targetCountry).length;
  log(`👁️ Разведка ${C[a].name}: у ${C[targetCountry].name} 🪖${countryArmy(targetCountry)}, флотов ${fl}, генералов ${generals.filter(g=>g.owner===targetCountry&&g.alive).length}. Гарнизоны видны 3 хода.`,isHumanCountry(a));}
 else if(kind==='steal'){const amt=Math.min(C[targetCountry].money,20+Math.round(Math.random()*45));
  C[targetCountry].money-=amt;C[a].money+=amt;log(`💸 Шпионы ${C[a].name} увели из казны ${C[targetCountry].name} 💰${amt}.`,isHumanCountry(a)||isHumanCountry(targetCountry));}
 else if(kind==='sabotage'&&city>=0){
  const b=cityBuild(city);const kinds=Object.keys(b).filter(k=>b[k]>0);
  if(S[city].constr){log(`🧨 Диверсия в ${SETTLEMENTS[city][S_NAME]}: строительство ${BUILDINGS[S[city].constr.kind].name} сорвано!`,true);S[city].constr=null}
  else if(kinds.length){const k=kinds[Math.floor(Math.random()*kinds.length)];b[k]--;
   log(`🧨 Диверсия в ${SETTLEMENTS[city][S_NAME]}: ${BUILDINGS[k].name} повреждён до уровня ${b[k]}.`,true)}
  else{S[city].gar=Math.max(0,S[city].gar-1);log(`🧨 Диверсия в ${SETTLEMENTS[city][S_NAME]}: гарнизон −1.`,true)}
 }
 else if(kind==='bridge'&&city>=0){
  let n=0;for(const r of routes)if(r.from===city||r.to===city){r.haltUntil=turn+2;n++}
  log(`🌉 Мост/дорога у ${SETTLEMENTS[city][S_NAME]} взорваны: маршрутов остановлено ${n} на 2 хода.`,true);
 }
 else if(kind==='incite'&&city>=0){
  S[city].resist=clamp((S[city].resist||0)+38,0,100);
  log(`🔥 В ${SETTLEMENTS[city][S_NAME]} растёт недовольство оккупацией (сопротивление ${Math.round(S[city].resist)}%).`,true);
 }
 return true;
}
/* --- развитие городов, сопротивление --- */
function processCities(){
 for(let i=0;i<S.length;i++){
  const s=S[i],b=cityBuild(i);
  // рост населения
  const growth=0.4+b.market*0.5+b.university*0.4+(cityGoods(i).food.surplus>0?0.5:-0.4);
  s.popMod=clamp((s.popMod||0)+growth,-40,160);
  if(growth>0&&Math.random()<0.05)C[s.owner].man+=1;
  // оккупация
  const home=s.homeOwner!==undefined?s.homeOwner:REGIONS[SETTLEMENTS[i][S_REG]][R_CTR];
  if(s.owner!==home){
   s.assim=clamp((s.assim||0)+1.2+b.university*0.8,0,100);
   const pressure=2.2-s.gar*0.35-b.fortress*0.7-s.assim*0.03;
   s.resist=clamp((s.resist||25)+pressure,0,100);
   if(s.resist>72&&Math.random()<0.30){
    const loss=Math.min(s.gar,1+Math.floor(Math.random()*3));
    s.gar-=loss;s.resist=45;
    log(`🔥 Восстание в ${SETTLEMENTS[i][S_NAME]}! Гарнизон −${loss}.`,isHumanCountry(s.owner));
    if(s.gar<=0&&countrySettlements(home).length>=0){
     s.owner=home;s.gar=2;s.resist=10;s.assim=0;
     log(`🏴 ${SETTLEMENTS[i][S_NAME]} освобождён восставшими и вернулся стране ${C[home].name}!`,true);
     updateRegionOwners();
    }
   }
  }else{
   s.resist=clamp((s.resist||0)-4,0,100);s.assim=100;
  }
 }
}
/* --- ракеты и ядерное оружие --- */
function applyResearch(ci,kind){
 const c=C[ci];if(!c.tech)c.tech={nuke:0,missiles:0};
 if(kind==='nuke'){
  if(!nukesEnabled)return 'Ядерное оружие отключено в настройках';
  if(c.tech.nuke>=3)return 'Программа уже завершена';
  const cost=[200,300,450][c.tech.nuke];
  if(c.money<cost||c.steel<30)return `Нужно 💰${cost} и 🏭30`;
  c.money-=cost;c.steel-=30;c.tech.nuke++;
  log(`☢️ ${C[ci].name}: ядерная программа, этап ${c.tech.nuke}/3.`,isHumanCountry(ci));
  return true;
 }
 if(kind==='missile'){
  if(!nukesEnabled)return 'Ядерное оружие отключено в настройках';
  if(c.tech.nuke<3)return 'Сначала заверши ядерную программу (3 этапа)';
  if(c.money<250||c.steel<40||c.oil<25)return 'Нужно 💰250 🏭40 🛢25';
  c.money-=250;c.steel-=40;c.oil-=25;c.tech.missiles++;
  log(`🚀 ${C[ci].name} построил ракету с ядерной боеголовкой (всего ${c.tech.missiles}).`,true);
  return true;
 }
 if(kind==='counter'){
  if((c.counter||0)>=3)return 'Контрразведка уже максимальная';
  if(c.money<90)return 'Нужно 💰90';
  c.money-=90;c.counter=(c.counter||0)+1;
  log(`🛡️ ${C[ci].name} усилил контрразведку до уровня ${c.counter}.`,isHumanCountry(ci));
  return true;
 }
 return false;
}
function applyNuke(ci,city){
 const c=C[ci];
 if(!nukesEnabled)return 'Ядерное оружие отключено в настройках';
 if(!c.tech||c.tech.missiles<1)return 'Нет готовых ракет';
 if(S[city].owner===ci)return 'По своим не бьём';
 c.tech.missiles--;
 const target=S[city].owner,b=cityBuild(city);
 const defense=0.10+(b.fortress||0)*0.10+(b.university||0)*0.06;
 const capIdx=S.findIndex((st,i)=>st.owner===ci&&SETTLEMENTS[i][S_TYPE]===3);
 const from=capIdx>=0?SETTLEMENTS[capIdx]:SETTLEMENTS[city];
 if(Math.random()<defense){
  log(`🛡️🚀 Ракета ${C[ci].name} перехвачена ПРО над ${SETTLEMENTS[city][S_NAME]}!`,true);
  nukeStrikeFx(from[S_X],from[S_Y],SETTLEMENTS[city][S_X],SETTLEMENTS[city][S_Y],true);
 }else{
  S[city].gar=0;S[city].fort=0;S[city].constr=null;S[city].nuked=true;
  for(const k in b)b[k]=Math.max(0,b[k]-1);
  S[city].popMod=(S[city].popMod||0)-60;S[city].resist=90;
  log(`☢️💥 Ядерный удар по ${SETTLEMENTS[city][S_NAME]}! Город разрушен, гарнизон уничтожен.`,true);
  nukeStrikeFx(from[S_X],from[S_Y],SETTLEMENTS[city][S_X],SETTLEMENTS[city][S_Y],false);
  try{beep(55,1.6,'sawtooth',0.12);setTimeout(()=>beep(38,2.2,'triangle',0.14),1500)}catch(e){}
 }
 for(let x=0;x<C.length;x++)if(x!==ci)addRel(ci,x,-45);
 trades.forEach(t=>{if(t.split('_').map(Number).includes(ci))trades.delete(t)});
 // коалиция: соседи могут объявить войну/эмбарго
 for(const n of neighborCountries(ci)){
  if(n!==target&&Math.random()<0.35)applyEmbargo(n,ci,true);
  if(Math.random()<0.16&&!allied(ci,n))declareWar(n,ci);
 }
 if(!atWar(ci,target))declareWar(ci,target);
 paintMap();
 return true;
}
/* --- миссии и рекорды --- */
function generateMissions(){
 missions=[];
 if(!humans.length)return;
 const p=humans[0].country;
 const caps=S.map((s,i)=>i).filter(i=>SETTLEMENTS[i][S_TYPE]===3&&S[i].owner!==p)
  .sort((a,b)=>{const ca=S.findIndex((s,i)=>s.owner===p&&SETTLEMENTS[i][S_TYPE]===3);
   return settleDist(ca<0?0:ca,a)-settleDist(ca<0?0:ca,b)});
 if(caps.length)missions.push({id:'cap',text:`Захвати столицу ${SETTLEMENTS[caps[0]][S_NAME]} за 30 ходов`,type:'capture',target:caps[0],deadline:30,reward:180,done:false});
 const simf=SETTLEMENTS.findIndex(s=>s[S_NAME]==='Симферополь');
 missions.push({id:'crimea',text:'Удерживай/верни Крым: Симферополь должен быть твоим к ходу 20',type:'hold',target:simf,deadline:20,reward:150,done:false});
 missions.push({id:'trade',text:'Заработай торговлей суммарно 💰300',type:'trade',target:300,deadline:60,reward:120,done:false});
 missions.push({id:'pacts',text:'Заключи 3 торговых пакта',type:'pacts',target:3,deadline:40,reward:100,done:false});
 missions.push({id:'fleet',text:'Построй флот из 3 кораблей',type:'fleet',target:3,deadline:50,reward:110,done:false});
}
function checkMissions(){
 if(!missions.length||!humans.length)return;
 const p=humans[0].country;
 for(const m of missions){
  if(m.done||m.failed)continue;
  let ok=false;
  if(m.type==='capture'||m.type==='hold')ok=S[m.target]&&S[m.target].owner===p;
  else if(m.type==='trade')ok=(C[p].stats&&C[p].stats.tradeEarned||0)>=m.target;
  else if(m.type==='pacts')ok=[...trades].filter(t=>t.split('_').map(Number).includes(p)).length>=m.target;
  else if(m.type==='fleet')ok=fleets.filter(f=>f.owner===p).reduce((a,f)=>a+fleetShipsCount(f),0)>=m.target;
  if(ok&&turn<=m.deadline){
   m.done=true;C[p].money+=m.reward;
   log(`🎯 Миссия выполнена: ${m.text}. Награда 💰${m.reward} и медаль 🏅!`,true);
   try{const rec=JSON.parse(localStorage.getItem('ef_records')||'[]');
    rec.push({date:new Date().toISOString().slice(0,10),country:C[p].name,mission:m.text,turn});
    localStorage.setItem('ef_records',JSON.stringify(rec.slice(-30)))}catch(e){}
  }else if(turn>m.deadline&&m.type!=='hold'){m.failed=true;log(`🎯 Миссия провалена: ${m.text}.`)}
 }
}
