'use strict';
/* ===== экономика и ход ===== */
function countryIncome(ci){
 let inc={money:0,food:0,steel:0,oil:0};
 for(let i=0;i<R.length;i++)if(R[i].owner===ci){
  inc.money+=REGIONS[i][R_INC];inc.food+=REGIONS[i][R_FOOD];
  inc.steel+=REGIONS[i][R_STEEL];inc.oil+=REGIONS[i][R_OIL];
 }
 inc.money+=Math.round(countrySettlements(ci).length*0.35);
 // здания городов дают немного налогов/производства
 for(let i=0;i<S.length;i++)if(S[i].owner===ci){const b=cityBuild(i);
  inc.money+=b.market+(b.factory||0)*3+(b.university||0)*2;inc.food+=b.warehouse>0?1:0;inc.steel+=(b.port>0?1:0)+(b.factory||0)*2}
 return inc;
}
function applyEconomy(){
 processTradeEconomy();
 for(let ci=0;ci<C.length;ci++){
  if(!countrySettlements(ci).length){C[ci].alive=false;continue}
  const c=C[ci],inc=countryIncome(ci);
  const army=countryArmy(ci);
  c.budget.tax=inc.money;c.money+=inc.money;c.food+=inc.food-Math.ceil(army*0.32);
  c.steel+=inc.steel;c.oil+=inc.oil;
  c.man+=Math.round(2+C[ci].pop*0.22);
  if(c.food<0){ // голод: дезертирство
   c.food=0;
   const mine=S.filter(s=>s.owner===ci&&s.gar>1);
   if(mine.length)mine[Math.floor(Math.random()*mine.length)].gar--;
   if(isHumanCountry(ci))log(`🌾 ${c.name}: не хватает еды, дивизии тают! Покупай еду на рынке.`,true);
  }
  c.money=Math.max(0,c.money);
 }
 processCities();checkMissions();
 if(seasonOfTurn()==='winter')for(const h of humans)if(Math.random()<0.4&&C[h.country].food>5){C[h.country].food-=4;log('❄️ Зима: армия съела дополнительные запасы еды −4.')}
 tradeEvent();updatePrices();
 for(const c of C)if(c.budget)c.budget.net=c.budget.tax+c.budget.pact+c.budget.routes-c.budget.upkeep-c.budget.raid;
}
function aiCountryTurn(ci,animQueue){
 const c=C[ci];
 if(!countrySettlements(ci).length)return;
 const diffBonus=difficulty===2?1.25:difficulty===0?0.8:1;
 aiTradeTurn(ci);aiMegaTurn(ci);
 // набор войск в приграничных и крупных пунктах
 let budget=Math.floor(c.money*0.55);
 const mine=S.map((s,i)=>[s,i]).filter(([s])=>s.owner===ci)
   .sort((a,b)=>SETTLEMENTS[b[1]][S_TYPE]-SETTLEMENTS[a[1]][S_TYPE]);
 for(const [s,i] of mine){
  if(budget<12||c.man<2)break;
  const border=nearestEnemySettle(i,ci,130)>=0;
  if(border||SETTLEMENTS[i][S_TYPE]>=2){
   if(applyRecruit(ci,i,1))budget-=12;
  }
 }
 // дипломатия: война слабому соседу / мир при проигрыше
 const enemies=[];for(const k of wars){const[a,b]=k.split('_').map(Number);
  if(a===ci)enemies.push(b);if(b===ci)enemies.push(a)}
 if(!enemies.length&&Math.random()<0.16*diffBonus){
  const neigh=neighborCountries(ci).filter(n=>!allied(ci,n)&&countrySettlements(n).length);
  if(neigh.length){
   neigh.sort((a,b)=>countryArmy(a)-countryArmy(b));
   const target=neigh[0];
   if(countryArmy(ci)>countryArmy(target)*0.75||Math.random()<0.3)declareWar(ci,target);
  }
 }
 for(const e of enemies){
  if(countryArmy(ci)<countryArmy(e)*0.35&&Math.random()<0.4&&!isHumanCountry(e))makePeace(ci,e);
 }
 // наступления волнами по врагам
 let attacks=difficulty===2?3:2;
 const sources=S.map((s,i)=>[s,i]).filter(([s])=>s.owner===ci&&s.gar>=5)
   .sort((a,b)=>b[0].gar-a[0].gar);
 for(const [s,src] of sources){
  if(attacks<=0)break;
  if(S[src].owner!==ci||S[src].gar<5)continue;
  let best=-1,bestScore=-1e9;
  if(!ADJ)buildAdj();
  for(const [t,d] of ADJ[src]){
   if(d>115||S[t].owner===ci||!atWar(ci,S[t].owner))continue;
   const score=forcePower(S[src].gar-1,c.tier,0,0)-forcePower(S[t].gar,C[S[t].owner].tier,S[t].fort,SETTLEMENTS[t][S_TYPE])
     +SETTLEMENTS[t][S_TYPE]*3-d*0.03+Math.random()*4;
   if(score>bestScore){bestScore=score;best=t}
  }
  if(best>=0&&bestScore>-2){
   attacks--;
   const force=Math.max(2,S[src].gar-1);
   if(isHumanCountry(S[best].owner)&&mode!=='online'){
    animQueue.push({src,tgt:best,force,humanDef:true});
   }else{
    animQueue.push({src,tgt:best,force});
   }
  }
 }
}
function nearestEnemySettle(i,ci,maxD){
 if(!ADJ)buildAdj();
 let best=-1,bd=1e9;
 for(const [t,d] of ADJ[i]){
  if(S[t].owner===ci||d>maxD)continue;
  if(d<bd){bd=d;best=t}
 }
 return best;
}
let ADJ=null;
function buildAdj(){
 ADJ=SETTLEMENTS.map(()=>[]);
 const cell=130,grid=new Map();
 SETTLEMENTS.forEach((s,i)=>{
  const k=Math.floor(s[S_X]/cell)+','+Math.floor(s[S_Y]/cell);
  if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i);
 });
 SETTLEMENTS.forEach((s,i)=>{
  const gx=Math.floor(s[S_X]/cell),gy=Math.floor(s[S_Y]/cell);
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   for(const j of grid.get((gx+dx)+','+(gy+dy))||[]){
    if(j===i)continue;
    const d=settleDist(i,j);
    if(d<=130)ADJ[i].push([j,Math.round(d)]);
   }
  }
 });
}
function neighborCountries(ci){
 if(!ADJ)buildAdj();
 const set=new Set();
 for(let i=0;i<S.length;i++){
  if(S[i].owner!==ci)continue;
  for(const [j,d] of ADJ[i])if(d<70&&S[j].owner!==ci)set.add(S[j].owner);
 }
 return [...set];
}
let turnBusy=false;
function endTurn(){
 if(!started||gameOver||turnBusy||B)return;
 if(mode==='online'){
  NET.endTurnOnline();return;
 }
 if(mode==='hotseat'&&curHuman<humans.length-1){
  curHuman++;selSettle=-1;selRegion=-1;attackFrom=-1;
  paintMap();renderSelCardReset();
  hint(`👥 Теперь ход: ${humans[curHuman].name} (${C[player()].flag} ${C[player()].name}). Передай устройство!`);
  frameCountry(player());
  autosave();return;
 }
 runWorldTurn(()=>{
  curHuman=0;paintMap();renderSelCardReset();
  if(mode==='hotseat')hint(`👥 Ход ${turn}. Играет ${humans[0].name} (${C[player()].name}).`);
 });
}
function renderSelCardReset(){
 $('selCard').innerHTML='<b>Выбери город, село или область на карте</b><div class="small" style="margin-top:5px">Свой пункт с гарнизоном → «Наступление» → вражеский город рядом. Бой пошаговый, на гексах.</div>';
}
function runWorldTurn(done){
 turnBusy=true;
 applyEconomy();
 const queue=[];
 for(let ci=0;ci<C.length;ci++){
  if(isHumanCountry(ci))continue;
  aiCountryTurn(ci,queue);
 }
 // анимации волн ИИ по очереди, бои против человека — настоящие тактические
 let idx=0,animated=0;
 const step=()=>{
  if(idx>=queue.length){
   turn++;turnBusy=false;paintMap();autosave();checkEnd();
   if(done)done();
   return;
  }
  const a=queue[idx++];
  if(S[a.src].owner===S[a.tgt].owner||S[a.src].gar<2){step();return}
  const atkCountry=S[a.src].owner,defCountry=S[a.tgt].owner;
  if(a.humanDef&&isHumanCountry(defCountry)){
   hint(`⚔️ ${C[atkCountry].name} атакует ${SETTLEMENTS[a.tgt][S_NAME]}! Обороняйся!`);
   launchOffensive(a.src,a.tgt,a.force,{fast:true,
     onDone:()=>setTimeout(step,350)});
  }else if(animated<7){
   animated++;
   launchOffensive(a.src,a.tgt,a.force,{auto:true,fast:true,
     onDone:()=>setTimeout(step,90)});
  }else{
   launchOffensive(a.src,a.tgt,a.force,{auto:true,noWave:true,onDone:()=>step()});
  }
 };
 step();
}
function checkEnd(){
 if(gameOver||!started)return;
 for(const h of humans){
  const mine=countrySettlements(h.country).length;
  const caps=S.filter((s,i)=>s.owner===h.country&&SETTLEMENTS[i][S_TYPE]===3).length;
  if(mine/S.length>=0.35||caps>=15){
   gameOver=true;
   showPanel('🏆 Победа!',`<p><b>${h.name}</b> (${C[h.country].flag} ${C[h.country].name}) покорил Европу за ${turn} ходов: ${mine} населённых пунктов и ${caps} столиц.</p>
   <div class="row"><button class="primary" onclick="location.reload()">Новая игра</button></div>`);
   return;
  }
 }
 const aliveHumans=humans.filter(h=>countrySettlements(h.country).length>0);
 if(!aliveHumans.length){
  gameOver=true;
  showPanel('💀 Поражение','<p>Все твои города и сёла захвачены. Европа пала… но можно попробовать ещё раз, за другую страну.</p><div class="row"><button class="primary" onclick="location.reload()">Новая игра</button></div>');
 }
}

