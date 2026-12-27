'use strict';
/* ===== наступление и автобой ===== */
function forcePower(divs,tier,fort,type){
 return divs*(1+tier*0.13)*(1+(fort||0)*0.28)*(1+type*0.14);
}
function autoResolveBattle(atkDivs,atkTier,defDivs,defTier,fort,type,rng){
 rng=rng||Math.random;
 let a=forcePower(atkDivs,atkTier,0,0)*(0.82+rng()*0.4);
 let d=forcePower(defDivs,defTier,fort,type)*(0.82+rng()*0.4);
 const win=a>d;
 const atkLoss=clamp(Math.round(atkDivs*(win?0.16+rng()*0.22:0.4+rng()*0.35)),win?0:1,atkDivs-(win?1:0));
 const defLoss=clamp(Math.round(defDivs*(win?0.55+rng()*0.45:0.14+rng()*0.2)),0,defDivs);
 return {win,atkLoss:Math.max(0,atkLoss),defLoss};
}
function applyBattleResult(src,tgt,atkCountry,force,res){
 // res: {win, atkSurvivors, defSurvivors}
 const defCountry=S[tgt].owner;
 S[src].gar=Math.max(0,S[src].gar-force);
 if(res.win){
  S[tgt].owner=atkCountry;S[tgt].resist=35;S[tgt].assim=10;if(!C[atkCountry].stats)C[atkCountry].stats={tradeEarned:0,captured:0};C[atkCountry].stats.captured++;
  S[tgt].gar=Math.max(1,res.atkSurvivors);
  S[tgt].fort=Math.max(0,S[tgt].fort-1);
  log(`🏆 ${C[atkCountry].flag} ${SETTLEMENTS[tgt][S_NAME]} взят! Гарнизон: 🪖${S[tgt].gar}.`,true);
  captureWave(SETTLEMENTS[tgt][S_X],SETTLEMENTS[tgt][S_Y],C[atkCountry].color);
 }else{
  S[tgt].gar=Math.max(0,res.defSurvivors);
  S[src].gar+=Math.max(0,res.atkSurvivors);
  log(`🛡 ${SETTLEMENTS[tgt][S_NAME]} устоял. Атака ${C[atkCountry].name} отбита.`,true);
 }
 updateRegionOwners();paintMap();
 if(selSettle>=0)renderSelCard();
 checkEnd();
}
function launchOffensive(src,tgt,force,opts){
 opts=opts||{};
 const atkCountry=S[src].owner,defCountry=S[tgt].owner;
 force=clamp(force,1,Math.max(1,S[src].gar- (opts.human?1:0)));
 const season=seasonOfTurn();
 if((season==='winter'||season==='spring')&&force>3&&Math.random()<0.35){
  force--;log(`🌧 ${season==='winter'?'Мороз и снег':'Распутица'}: наступление на ${SETTLEMENTS[tgt][S_NAME]} теряет дивизию в пути.`);
 }
 const a=SETTLEMENTS[src],b=SETTLEMENTS[tgt];
 const doBattle=()=>{
  if(opts.auto||(!isHumanCountry(atkCountry)&&!isHumanCountry(defCountry))){
   const r=autoResolveBattle(force,C[atkCountry].tier,S[tgt].gar,C[defCountry].tier,S[tgt].fort,b[S_TYPE]);
   applyBattleResult(src,tgt,atkCountry,force,
     {win:r.win,atkSurvivors:force-r.atkLoss,defSurvivors:S[tgt].gar-r.defLoss});
   if(opts.onDone)opts.onDone(r.win);
   return;
  }
  if(mode==='online'&&isHumanCountry(atkCountry)&&isHumanCountry(defCountry)){
   NET.startPvPBattle(src,tgt,force,opts);return;
  }
  if(mode==='online'&&!NET.isHost&&isHumanCountry(atkCountry)){
   // бой против ИИ ведёт сам атакующий, результат уйдёт хозяину
   openBattle({src,tgt,force,atkCountry,defCountry,
     controlAtk:true,controlDef:false,
     onFinish:res=>{NET.sendAction({kind:'battleResult',src,tgt,force,res});applyBattleResult(src,tgt,atkCountry,force,res);if(opts.onDone)opts.onDone(res.win)}});
   return;
  }
  openBattle({src,tgt,force,atkCountry,defCountry,
    controlAtk:isHumanCountry(atkCountry),
    controlDef:mode==='hotseat'&&isHumanCountry(defCountry),
    onFinish:res=>{applyBattleResult(src,tgt,atkCountry,force,res);
      if(mode==='online')NET.broadcastSnapshot();
      if(opts.onDone)opts.onDone(res.win)}});
 };
 if(opts.noWave){doBattle();return}
 waveAnim(a[S_X],a[S_Y],b[S_X],b[S_Y],C[atkCountry].color,force,opts.fast?650:1350,doBattle);
 beep(330,0.15,'triangle',0.05);
}

/* ===== тактический бой на гексах ===== */
const BW=12,BH=9;
const UTYPES={
 inf:{name:'Пехота',icon:'🪖',move:3,range:1,atk:6,hp:11,def:1},
 tank:{name:'Танки',icon:'🛡️',move:4,range:1,atk:9,hp:17,def:2,armor:true},
 art:{name:'Артиллерия',icon:'💥',move:2,range:3,atk:8,hp:7,def:0},
 at:{name:'ПТО',icon:'🎯',move:3,range:2,atk:6,hp:9,def:1,antiArmor:true},
 rec:{name:'Разведка',icon:'🏍️',move:5,range:1,atk:4,hp:7,def:0},
};
const TER={
 plain:{name:'Равнина',color:'#4a7c43',def:0,cost:1,icon:''},
 forest:{name:'Лес',color:'#2e5c33',def:2,cost:2,icon:'🌲'},
 hill:{name:'Холм',color:'#8a7a4a',def:2,cost:2,icon:'⛰️'},
 river:{name:'Река',color:'#2e6da4',def:-1,cost:3,icon:'🌊'},
 road:{name:'Дорога',color:'#9c8a6a',def:0,cost:1,icon:'🛣️'},
 town:{name:'Населённый пункт',color:'#a08b62',def:3,cost:1,icon:'🏘️'},
};
let B=null; // текущий бой
function hexDist(a,b){
 const ax=a.x-(a.y-(a.y&1))/2,az=a.y,ay=-ax-az;
 const bx=b.x-(b.y-(b.y&1))/2,bz=b.y,by=-bx-bz;
 return (Math.abs(ax-bx)+Math.abs(ay-by)+Math.abs(az-bz))/2;
}
function hexNeighbors(x,y){
 const even=y%2===0;
 const dirs=even?[[1,0],[-1,0],[0,-1],[-1,-1],[0,1],[-1,1]]:[[1,0],[-1,0],[1,-1],[0,-1],[1,1],[0,1]];
 return dirs.map(([dx,dy])=>[x+dx,y+dy]).filter(([nx,ny])=>nx>=0&&ny>=0&&nx<BW&&ny<BH);
}
function makeBattleSetup(src,tgt,force,atkCountry,defCountry,seed){
 const seedVal=seed||hashStr(SETTLEMENTS[tgt][S_NAME]+turn+src+'_'+tgt);
 const rng=mulberry(seedVal);
 const terrain=[];
 const riverX=4+Math.floor(rng()*4);
 for(let y=0;y<BH;y++){terrain.push([]);
  for(let x=0;x<BW;x++){
   let t='plain';const r=rng();
   if(x===riverX&&rng()<0.82)t='river';
   else if(r<0.16)t='forest';else if(r<0.26)t='hill';
   terrain[y].push(t);
  }}
 // дорога через середину
 const roadY=2+Math.floor(rng()*5);
 for(let x=0;x<BW;x++)if(terrain[roadY][x]!=='river')terrain[roadY][x]='road';
 const town={x:9,y:clamp(roadY,1,BH-2)};
 terrain[town.y][town.x]='town';
 for(const [nx,ny] of hexNeighbors(town.x,town.y))if(rng()<0.5)terrain[ny][nx]='town';
 function composition(divs,tier,isDef){
  // распределение дивизий по типам отрядов
  const shares=isDef?[['inf',0.42],['tank',0.16],['art',0.16],['at',0.16],['rec',0.10]]
                    :[['inf',0.38],['tank',0.24],['art',0.16],['at',0.10],['rec',0.12]];
  const units=[];let left=divs;
  shares.forEach(([type,sh],idx)=>{
   let n=idx===shares.length-1?left:Math.max(divs>=5?1:0,Math.round(divs*sh));
   n=Math.min(n,left);left-=n;
   if(n>0)units.push({type,count:n});
  });
  if(units.length===0)units.push({type:'inf',count:Math.max(1,divs)});
  return units;
 }
 const defDivs=S[tgt].gar;
 const atkUnits=composition(force,C[atkCountry].tier,false);
 const defUnits=composition(defDivs,C[defCountry].tier,true);
 const atkPos=[[1,1],[1,3],[0,4],[1,5],[0,6],[1,7],[0,2],[2,4]];
 const defPos=[[town.x,town.y],[town.x-1,town.y-1],[town.x,town.y+1],[town.x+1,town.y-1],[town.x-1,town.y+1],[town.x+1,town.y],[town.x,town.y-2],[town.x-2,town.y]];
 const units=[];let id=0;
 atkUnits.forEach((u,i)=>units.push(mkUnit(id++,u,'atk',atkPos[i%atkPos.length],C[atkCountry].tier)));
 defUnits.forEach((u,i)=>units.push(mkUnit(id++,u,'def',defPos[i%defPos.length],C[defCountry].tier)));
 function mkUnit(id,u,side,pos,tier){
  const base=UTYPES[u.type];
  const hpEach=Math.round(base.hp*(1+tier*0.06));
  return {id,type:u.type,side,count:u.count,x:pos[0],y:pos[1],
    hp:u.count*hpEach,hpEach,acted:false,moved:false};
 }
 // не допускаем двух отрядов на одном гексе
 const used=new Set();
 for(const u of units){
  let guard=0;
  while(used.has(u.x+','+u.y)&&guard++<60){
   u.x=clamp(u.x+(u.side==='atk'?0:1),0,BW-1);u.y=(u.y+1)%BH;
  }
  used.add(u.x+','+u.y);
 }
 return {src,tgt,force,atkCountry,defCountry,terrain,town,units,seed:seed||0,seedVal,roadY,
   fort:S[tgt].fort,settleType:SETTLEMENTS[tgt][S_TYPE]};
}
function openBattle(opts){
 const setup=opts.setup||makeBattleSetup(opts.src,opts.tgt,opts.force,opts.atkCountry,opts.defCountry,opts.seed);
 const battleWeather=['clear','clear','rain','fog','snow'][Math.floor(Math.random()*5)];
 B={...setup,round:1,sideTurn:'atk',sel:-1,reachable:new Map(),floaters:[],anim:null,
    weather:battleWeather,genAtk:generalAt(opts.src,opts.atkCountry),genDef:generalAt(opts.tgt,opts.defCountry),
    controlAtk:opts.controlAtk,controlDef:opts.controlDef,onFinish:opts.onFinish,
    airAtk:C[opts.atkCountry].tier>=3,airDef:C[opts.defCountry].tier>=3,airMode:false,
    pvp:!!opts.pvp,mySide:opts.mySide||null,over:false};
 $('battleOverlay').style.display='flex';
 $('battleTitle').textContent=`⚔️ Бой за ${SETTLEMENTS[B.tgt][S_NAME]} · ${C[B.atkCountry].flag} ${C[B.atkCountry].name} → ${C[B.defCountry].flag} ${C[B.defCountry].name}`+(B.weather!=='clear'?` · ${{rain:'🌧 дождь',fog:'🌫 туман',snow:'❄️ снег'}[B.weather]}`:'')+(B.genAtk?` · 🎖 ${B.genAtk.name}`:'')+(B.genDef?` · 🎖 ${B.genDef.name}`:'');
 resizeBattle();initBattleFx();renderBattlePanel();drawBattle();
 log(`⚔️ Начался бой за ${SETTLEMENTS[B.tgt][S_NAME]}: атакующих дивизий ${B.force}, защитников ${S[B.tgt].gar}.`);
 if(!B.pvp&&!sideControlled('atk'))setTimeout(()=>aiBattleTurn('atk'),700);
}
function sideControlled(side){
 if(B.pvp)return B.mySide===side;
 return side==='atk'?B.controlAtk:B.controlDef;
}
function unitAt(x,y){return B.units.find(u=>u.count>0&&u.x===x&&u.y===y)}
function aliveUnits(side){return B.units.filter(u=>u.count>0&&(!side||u.side===side))}
function computeReachable(u){
 const reach=new Map();const key=(x,y)=>x+','+y;
 const dist=new Map([[key(u.x,u.y),0]]);const queue=[[u.x,u.y,0]];
 let movePts=UTYPES[u.type].move;
 const gen=u.side==='atk'?B.genAtk:B.genDef;
 if(gen&&gen.skill==='march')movePts+=1;
 if(B.weather==='snow'||seasonOfTurn()==='spring')movePts=Math.max(1,movePts-1);
 while(queue.length){
  const [x,y,d]=queue.shift();
  for(const [nx,ny] of hexNeighbors(x,y)){
   const occ=unitAt(nx,ny);
   if(occ&&occ.side!==u.side)continue; // сквозь врага нельзя
   const cost=TER[B.terrain[ny][nx]].cost;
   const nd=d+cost;
   if(nd>movePts)continue;
   if(dist.has(key(nx,ny))&&dist.get(key(nx,ny))<=nd)continue;
   dist.set(key(nx,ny),nd);queue.push([nx,ny,nd]);
   if(!occ)reach.set(key(nx,ny),nd);
  }
 }
 reach.delete(key(u.x,u.y));
 return reach;
}
function damageCalc(att,def,rng){
 rng=rng||Math.random;
 const at=UTYPES[att.type],dt=UTYPES[def.type];
 let power=att.count*at.atk*(0.75+0.25*(att.hp/(att.count*att.hpEach)));
 if(at.antiArmor&&dt.armor)power*=1.9;
 if(att.type==='tank'&&def.type==='at')power*=0.55;
 let defBonus=TER[B.terrain[def.y][def.x]].def+dt.def;
 if(B.terrain[def.y][def.x]==='town')defBonus+=B.fort*1.2+B.settleType*0.7;
 const genA=att.side==='atk'?B.genAtk:B.genDef,genD=def.side==='atk'?B.genAtk:B.genDef;
 if(genA){power*=1+genA.level*0.03;if(genA.skill==='artillery'&&att.type==='art')power*=1.25;if(genA.skill==='logistics')power*=1.08}
 if(genD){defBonus+=genD.level*0.25;if(genD.skill==='defense'&&B.terrain[def.y][def.x]==='town')defBonus+=1.6}
 if(att.type==='art'&&B.weather&&B.weather!=='clear')power*=0.72;
 if(seasonOfTurn()==='summer'&&att.side==='atk')power*=1.08;
 const dmg=Math.max(1,Math.round(power*(0.8+rng()*0.45)/(1+defBonus*0.16)));
 return dmg;
}
function applyDamage(def,dmg){
 def.hp-=dmg;
 const newCount=Math.max(0,Math.ceil(def.hp/def.hpEach));
 const lost=def.count-newCount;def.count=newCount;
 if(def.count<=0){def.hp=0}
 return lost;
}
function battleAttack(att,def,precomputed){
 const dmg=precomputed?precomputed.dmg:damageCalc(att,def);
 const lost=applyDamage(def,dmg);
 B.floaters.push({x:def.x,y:def.y,text:'-'+dmg+(lost?' ☠'+lost:''),t0:performance.now()+(att.type==='art'?560:180),color:'#ff6b5e'});
 spawnAttackFx(att,def,dmg,false);
 blogPush(`${UTYPES[att.type].icon} ${UTYPES[att.type].name} бьют по «${UTYPES[def.type].name}»: −${dmg}${lost?' ☠'+lost:''}`);
 let counter=0,counterLost=0;
 const dist=hexDist(att,def);
 if(def.count>0&&dist<=UTYPES[def.type].range&&!(att.type==='art'&&dist>1)){
  counter=precomputed?precomputed.counter:Math.round(damageCalc(def,att)*0.55);
  counterLost=applyDamage(att,counter);
  if(counter>0){B.floaters.push({x:att.x,y:att.y,text:'-'+counter,t0:performance.now()+620,color:'#ffd76a'});
   setTimeout(()=>{if(B)spawnAttackFx(def,att,counter,true)},380);
   blogPush(`↩️ Ответный удар «${UTYPES[def.type].name}»: −${counter}`);}
 }
 att.acted=true;att.moved=true;
 return {dmg,counter};
}
function checkBattleEnd(){
 if(!B||B.over)return true;
 const atkAlive=aliveUnits('atk'),defAlive=aliveUnits('def');
 const townUnit=unitAt(B.town.x,B.town.y);
 let win=null,why='';
 if(defAlive.length===0){win=true;why='все защитники разбиты'}
 else if(townUnit&&townUnit.side==='atk'){win=true;why='населённый пункт захвачен'}
 else if(atkAlive.length===0){win=false;why='атакующие разбиты'}
 else if(B.round>12){win=false;why='атака выдохлась за 12 раундов'}
 if(win===null)return false;
 B.over=true;
 showBattleResult(win,why);
 blogPush(win?'🏆 Победа: '+why:'🛡️ Атака отбита: '+why);
 const atkSurvivors=atkAlive.reduce((a,u)=>a+u.count,0);
 const defSurvivors=defAlive.reduce((a,u)=>a+u.count,0);
 const res={win,atkSurvivors:win?Math.max(1,atkSurvivors):atkSurvivors,defSurvivors};
 awardGeneralXp(B.genAtk,win?45:18,win);awardGeneralXp(B.genDef,win?15:40,!win);
 setTimeout(()=>{
  $('battleOverlay').style.display='none';
  hint(win?`🏆 ${SETTLEMENTS[B.tgt][S_NAME]} взят (${why})!`:`🛡 ${SETTLEMENTS[B.tgt][S_NAME]} устоял (${why}).`);
  beep(win?880:200,0.3,'triangle',0.06);
  const cb=B.onFinish;const bb=B;B=null;
  if(cb)cb(res,bb);
 },2000);
 drawBattle();
 return true;
}
function endBattleSideTurn(fromNet){
 if(!B||B.over)return;
 if(checkBattleEnd())return;
 const next=B.sideTurn==='atk'?'def':'atk';
 if(next==='atk')B.round++;
 B.sideTurn=next;B.sel=-1;B.reachable=new Map();B.airMode=false;
 for(const u of B.units)if(u.side===next){u.acted=false;u.moved=false}
 blogPush('— Раунд '+B.round+', ход: '+(next==='atk'?C[B.atkCountry].name:C[B.defCountry].name)+' —');
 if(sideControlled(next))showBattleBanner('⚔️ Ваш ход','Раунд '+B.round+' из 12','#8ee69a');
 else if(!B.pvp&&mode!=='hotseat')showBattleBanner('🛡️ Ход соперника','Раунд '+B.round+' из 12','#9fd4ff');
 renderBattlePanel();drawBattle();
 if(checkBattleEnd())return;
 if(B.pvp){
  if(!fromNet)NET.sendBattleAction({kind:'endTurn'});
  return;
 }
 if(!sideControlled(next))setTimeout(()=>aiBattleTurn(next),650);
 else if(mode==='hotseat')hint(`Ход стороны: ${next==='atk'?C[B.atkCountry].name:C[B.defCountry].name}. Передай устройство!`);
}
function aiBattleTurn(side){
 if(!B||B.over||B.sideTurn!==side)return;
 const units=aliveUnits(side).slice();
 let idx=0,animated=0;
 const step=()=>{
  if(!B||B.over)return;
  if(idx>=units.length){endBattleSideTurn();return}
  const u=units[idx++];
  if(u.count<=0||u.acted){step();return}
  aiUnitAct(u,side);
  drawBattle();renderBattlePanel();
  if(checkBattleEnd())return;
  setTimeout(step,520);
 };
 step();
}
function aiUnitAct(u,side){
 const enemies=aliveUnits(side==='atk'?'def':'atk');
 if(!enemies.length)return;
 const range=UTYPES[u.type].range;
 const inRange=enemies.filter(e=>hexDist(u,e)<=range);
 const pickTarget=list=>list.slice().sort((a,b)=>(a.hp/a.hpEach)-(b.hp/b.hpEach))[0];
 if(inRange.length&&(u.type==='art'||side==='def'||Math.random()<0.85)){
  battleAttack(u,pickTarget(inRange));return;
 }
 // движение: атакующий — к городу/врагу, защитник — держится у города
 const reach=computeReachable(u);
 let bestHex=null,bestScore=1e9;
 const goal=side==='atk'?B.town:{x:B.town.x,y:B.town.y};
 for(const k of reach.keys()){
  const [x,y]=k.split(',').map(Number);
  const nearEnemy=Math.min(...enemies.map(e=>hexDist({x,y},e)));
  let score;
  if(side==='atk')score=hexDist({x,y},goal)*2+nearEnemy*0.7-TER[B.terrain[y][x]].def*0.4;
  else score=hexDist({x,y},goal)*2.4+nearEnemy*0.4-TER[B.terrain[y][x]].def*0.7;
  if(u.type==='art')score=Math.abs(nearEnemy-3)*2+hexDist({x,y},goal)*0.3;
  if(score<bestScore){bestScore=score;bestHex=[x,y]}
 }
 if(bestHex){u.face=bestHex[0]>=u.x?1:-1;u.x=bestHex[0];u.y=bestHex[1];u.moved=true}
 const nowIn=enemies.filter(e=>e.count>0&&hexDist(u,e)<=range);
 if(nowIn.length)battleAttack(u,pickTarget(nowIn));
 else u.acted=true;
}
