'use strict';
/* --- ход мира v3: общество, экономика, блоки, эпидемии, погода, события --- */
const _applyEconomy=applyEconomy;
applyEconomy=function(){
 _applyEconomy();
 if(!W3)return;
 // армии в пути
 W3.armies=W3.armies.filter(a=>{
  a.t++;if(a.t<a.turns)return true;
  if(S[a.to].owner===a.owner)S[a.to].gar+=a.n;else S[a.from].gar+=a.n;
  log(`${a.rail?'🚂':'🪖'} Войска прибыли в ${SETTLEMENTS[a.to][S_NAME]} (+${a.n}).`,isHumanCountry(a.owner));
  return false;
 });
 // эпидемии
 W3.epidemics=W3.epidemics.filter(e=>{
  const s=S[e.city],owner=s.owner,w=w3c(owner);
  const prot=w?w.vaccine*0.25:0;
  if(Math.random()>prot){s.gar=Math.max(0,s.gar-1);s.popMod=(s.popMod||0)-7}
  W3.cities[e.city].epidemic=Math.max(0,(W3.cities[e.city].epidemic||1)-1);
  if(Math.random()<0.35){ // распространение по торговым путям
   const r=routes.find(r=>r.from===e.city||r.to===e.city);
   if(r){const other=r.from===e.city?r.to:r.from;
    if(!W3.cities[other].epidemic){W3.cities[other].epidemic=2;W3.epidemics.push({city:other,turns:3,from:e.from});
     log(`🦠 Эпидемия перекинулась по торговому пути в ${SETTLEMENTS[other][S_NAME]}!`,true)}}
  }
  e.turns--;return e.turns>0;
 });
 for(let ci=0;ci<C.length;ci++){
  if(ci===NEUTRAL)continue;
  const c=C[ci],w=w3c(ci);if(!w)continue;
  const cities=countrySettlements(ci).length;if(!cities){c.alive=false;continue}
  // население и рождаемость
  const growth=(w.birth-1.1)*0.06+(w.social-40)*0.0012+(w.happy-55)*0.001;
  c.pop=Math.max(0.01,c.pop*(1+growth/12));
  c.man+=Math.max(0,Math.round(w.birth*1.6+c.pop*0.05));
  // соцвыплаты, налоги, счастье, стабильность
  const socialCost=Math.round(w.social*cities*0.16+c.pop*w.social*0.012);
  const taxInc=Math.round(cities*w.tax*0.22+c.pop*w.tax*0.05);
  c.money+=taxInc-socialCost;
  w.happy=clamp(w.happy+(w.social-42)*0.06+(w.edu-55)*0.02-(w.tax-22)*0.05+(w.leader.trait==='популист'?0.7:0)-0.4,0,100);
  w.stab=clamp(w.stab+(w.happy-52)*0.05+(w.leader.approval-50)*0.02,0,100);
  if(w.happy<28&&Math.random()<0.25){log(`😠 ${c.name}: народ недоволен (счастье ${Math.round(w.happy)}), протесты бьют по доходу.`,isHumanCountry(ci));c.money=Math.max(0,c.money-25)}
  if(w.stab<22&&Math.random()<0.15){const mine=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&SETTLEMENTS[i][S_TYPE]===0);
   if(mine.length){const i=mine[Math.floor(Math.random()*mine.length)];S[i].owner=NEUTRAL;S[i].gar=1;
    log(`🏴 ${SETTLEMENTS[i][S_NAME]} отделился от ${c.name} из-за нестабильности и стал нейтральным!`,true);updateRegionOwners()}}
  // образование, учёные, исследования
  w.research+=w.sci*0.35+w.edu*0.06+w.companies.reduce((a,x)=>a+(COMPANIES.find(t=>t.id===x.id)||{}).res||0,0);
  const techCost=60+w.techs.length*45;
  if(w.research>=techCost){w.research-=techCost;
   const techs=['🚂 Скоростные поезда','🛸 Дроны 2.0','💻 Интернет везде','🧬 Генетика','☀️ Солнечная энергия','🤖 Роботы','🛰️ Орбитальная станция','✨ Высшая магия'];
   const t=techs[w.techs.length%techs.length];w.techs.push(t);
   log(`🔬 ${c.name}: учёные завершили «${t}».`,isHumanCountry(ci));
   if(t.includes('Дроны'))w.drones+=2;if(t.includes('Интернет'))c.money+=60;if(t.includes('магия'))w.mana+=40;
  }
  // фирмы, золото, ресурсы, туризм, чудеса, спутники
  for(const comp of w.companies){const t=COMPANIES.find(x=>x.id===comp.id);if(!t)continue;
   const mult=1+comp.branches*0.45;c.money+=Math.round(t.inc*mult);
   if(t.oil)c.oil+=t.oil;if(t.food)c.food+=t.food;if(t.steel)c.steel+=t.steel;if(t.gold)w.gold+=t.gold;
  }
  c.money+=Math.round(w.gold*0.22)+w.sats.filter(s=>s.kind==='comms').length*9+w.tourism;
  if(w.wonders.includes('eiffel'))c.money+=18;if(w.wonders.includes('burj'))c.money+=22;
  if(w.wonders.includes('dam'))c.steel+=6;if(w.wonders.includes('temple')&&magicOn)w.mana+=8;
  if(magicOn)w.mana=Math.min(200,w.mana+2+w.edu*0.03);
  // нефть/золото/уран из регионов
  if(typeof W_RESOURCES!=='undefined'&&mapMode==='world'){
   for(let i=0;i<R.length;i++)if(R[i].owner===ci&&W_RESOURCES[i]){
    const r=W_RESOURCES[i];if(r.gold)w.gold+=r.gold*0.2;if(r.uranium)w.uranium+=r.uranium*0.15;if(r.rare)w.rare+=r.rare*0.2;if(r.diamond)c.money+=r.diamond*3;if(r.coal)c.steel+=r.coal;if(r.gas)c.money+=r.gas*2;
   }
  }
  // выборы/лидер
  w.leader.approval=clamp(w.leader.approval+(w.happy-55)*0.08+(Math.random()*4-2),0,100);
  if(turn>=w.leader.until){
   const rng=mulberry(hashStr(c.code+turn));
   w.leader={name:(typeof pickLeaderName==='function'?pickLeaderName(c.code):LEADER_NAMES[Math.floor(rng()*LEADER_NAMES.length)]),trait:LEADER_TRAITS[Math.floor(rng()*LEADER_TRAITS.length)][0],approval:50+Math.round(rng()*25),until:turn+24+Math.floor(rng()*24)};
   log(`🗳️ ${c.name}: новый лидер — ${w.leader.name} (${w.leader.trait}).`,isHumanCountry(ci));
  }
  c.money=Math.max(0,Math.round(c.money));
 }
 // погода по регионам мира (снег на севере зимой и т.д.)
 W3.weather={};
 const season=seasonOfTurn();
 for(let i=0;i<REGIONS.length;i++){
  const cy=REGIONS[i][R_CY],lat=mapMode==='world'?90-cy/20:50;
  let wx='clear';const r=Math.random();
  if((season==='winter'&&lat>42)||lat>66)wx=r<0.55?'snow':'clear';
  else if(season==='winter'&&lat<-35)wx=r<0.3?'rain':'clear';
  else if(r<0.10)wx='rain';else if(r<0.14)wx='storm';
  if(wx!=='clear')W3.weather[i]=wx;
 }
 worldEvents();
 paintMap();
};
function worldEvents(){
 const roll=Math.random();
 if(roll<0.07){const ci=Math.floor(Math.random()*C.length);if(ci!==NEUTRAL&&countrySettlements(ci).length){
  log(`🏆 Олимпиада/чемпионат мира в ${C[ci].name}: туризм и счастье растут!`,true);
  const w=w3c(ci);w.tourism+=4;w.happy=clamp(w.happy+8,0,100);C[ci].money+=70;}}
 else if(roll<0.13){const cities=S.map((s,i)=>i).filter(i=>S[i].owner!==NEUTRAL);
  const i=cities[Math.floor(Math.random()*cities.length)];
  const kind=['🌊 Наводнение','🌋 Извержение вулкана','🌍 Землетрясение','🔥 Лесные пожары'][Math.floor(Math.random()*4)];
  S[i].gar=Math.max(0,S[i].gar-1);S[i].popMod=(S[i].popMod||0)-10;
  log(`${kind} в ${SETTLEMENTS[i][S_NAME]}! Пострадали люди и гарнизон.`,true);}
 else if(roll<0.18){log('🤝 Саммит блоков: лидеры договорились о торговле, отношения улучшаются.',true);
  for(const b of BLOCS){const ms=blocMembers(b);for(const a of ms)for(const d of ms)if(a<d)addRel(a,d,4)}}
 else if(roll<0.22){const warsArr=[...wars];
  if(warsArr.length){const [a,b]=warsArr[Math.floor(Math.random()*warsArr.length)].split('_').map(Number);
   const w=w3c(b);if(w){w.refugees+=5;w.happy=clamp(w.happy-3,0,100)}
   log(`🧳 Беженцы из зоны войны ${C[a].name} — ${C[b].name}: нагрузка на соцслужбы.`,true)}}
}
const _aiCountryTurn=aiCountryTurn;
aiCountryTurn=function(ci,queue){
 _aiCountryTurn(ci,queue);
 if(ci===NEUTRAL||!W3)return;
 const c=C[ci],w=w3c(ci);if(!w||!countrySettlements(ci).length)return;
 if(Math.random()<0.10)w.social=clamp(w.social+(w.happy<45?6:-3),0,100);
 if(c.money>320&&Math.random()<0.16){
  const cap=S.map((s,i)=>i).filter(i=>S[i].owner===ci).sort((a,b)=>SETTLEMENTS[b][S_TYPE]-SETTLEMENTS[a][S_TYPE])[0];
  const free=COMPANIES.filter(t=>!w.companies.some(x=>x.id===t.id));
  if(free.length)applyW3(ci,{kind:'company',company:free[Math.floor(Math.random()*free.length)].id,city:cap});
 }
 if(c.money>180&&Math.random()<0.14)applyW3(ci,{kind:'droneBuy'});
 if(w.space<1&&c.tier>=4&&c.money>420&&Math.random()<0.08)applyW3(ci,{kind:'spaceStage'});
 if(w.space>=1&&w.sats.length<2&&c.money>300&&Math.random()<0.08)applyW3(ci,{kind:'satellite',sat:'recon'});
 // дроны по врагам
 const enemies=[...wars].map(k=>k.split('_').map(Number)).filter(([a,b])=>a===ci||b===ci).map(([a,b])=>a===ci?b:a);
 if(w.drones>0&&enemies.length&&Math.random()<0.35){
  const targets=S.map((s,i)=>i).filter(i=>enemies.includes(S[i].owner)&&SETTLEMENTS[i][S_TYPE]>=2);
  if(targets.length)applyW3(ci,{kind:'droneStrike',city:targets[Math.floor(Math.random()*targets.length)]});
 }
 // коллективная оборона блоков
 for(const bid of w.blocs){
  const bloc=[...BLOCS,...W3.customBlocs].find(b=>b.id===bid);if(!bloc)continue;
  for(const m of blocMembers(bloc)){
   if(m===ci)continue;
   const attackers=[...wars].map(k=>k.split('_').map(Number)).filter(([a,b])=>b===m).map(([a])=>a);
   for(const atk of attackers)if(atk!==ci&&!atWar(ci,atk)&&Math.random()<0.5){
    declareWar(ci,atk);log(`🛡️ ${bloc.icon} ${bloc.name}: ${c.name} вступает в войну за союзника ${C[m].name}!`,true);
   }
  }
 }
};
/* ядерка -> серый нейтральный город */
const _applyNuke=applyNuke;
applyNuke=function(ci,city){
 const before=S[city].nuked;
 const ok=_applyNuke(ci,city);
 if(ok===true&&S[city].nuked&&!before){
  const old=S[city].owner;
  S[city].owner=NEUTRAL;S[city].gar=0;W3.cities[city].decon=3;
  log(`🏚️ ${SETTLEMENTS[city][S_NAME]} стал серым нейтральным городом-руиной. Кто введёт войска — того и город (после дезактивации).`,true);
  updateRegionOwners();paintMap();
 }
 return ok;
};
