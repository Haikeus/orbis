'use strict';
/* ===== сохранение ===== */
function snapshot(){
 return {v:4,mode,difficulty,turn,humans,curHuman,scenario,nukesEnabled,fleets,generals,missions,spyReady,intelUntil,nextFleetId,nextGeneralId,
  C:C.map(c=>({money:c.money,food:c.food,steel:c.steel,oil:c.oil,man:c.man,budget:c.budget,tech:c.tech,counter:c.counter,stats:c.stats,name:c.name})),
  sOwner:S.map(s=>s.owner),sGar:S.map(s=>s.gar),sFort:S.map(s=>s.fort),
  sBuild:S.map((s,i)=>cityBuild(i)),sConstr:S.map(s=>s.constr||null),sResist:S.map(s=>s.resist||0),sAssim:S.map(s=>s.assim||0),sPopMod:S.map(s=>s.popMod||0),sHome:S.map(s=>s.homeOwner),sNuked:S.map(s=>s.nuked?1:0),
  rel,wars:[...wars],allies:[...allies],trades:[...trades],prices,priceHist,
  routes,embargos:[...embargos],pendingOffers,nextRouteId,
  logs:logs.slice(0,20)};
}
function restore(snap){
 scenario=snap.scenario||'2026';nukesEnabled=snap.nukesEnabled!==false;
 initState();
 if(typeof ensureNeutral==='function')ensureNeutral();
 mode=snap.mode||'solo';difficulty=snap.difficulty;turn=snap.turn;
 humans=snap.humans;curHuman=snap.curHuman||0;
 snap.C.forEach((c,i)=>Object.assign(C[i],c));
 snap.sOwner.forEach((o,i)=>{S[i].owner=o;S[i].gar=snap.sGar[i];S[i].fort=snap.sFort[i];
   S[i].build=(snap.sBuild&&snap.sBuild[i])||{market:0,port:0,warehouse:0};
   S[i].constr=(snap.sConstr&&snap.sConstr[i])||null;
   S[i].resist=(snap.sResist&&snap.sResist[i])||0;S[i].assim=(snap.sAssim&&snap.sAssim[i])!==undefined?snap.sAssim[i]:100;
   S[i].popMod=(snap.sPopMod&&snap.sPopMod[i])||0;S[i].nuked=!!(snap.sNuked&&snap.sNuked[i]);
   if(snap.sHome&&snap.sHome[i]!==undefined)S[i].homeOwner=snap.sHome[i]});
 rel=snap.rel||{};wars=new Set(snap.wars);allies=new Set(snap.allies);trades=new Set(snap.trades);
 prices=snap.prices;logs=snap.logs||[];
 routes=snap.routes||[];embargos=new Set(snap.embargos||[]);pendingOffers=snap.pendingOffers||[];
 priceHist=snap.priceHist||{food:[prices.food],steel:[prices.steel],oil:[prices.oil]};
 nextRouteId=snap.nextRouteId||(routes.reduce((a,r)=>Math.max(a,r.id||0),0)+1);routeFrom=-1;
 fleets=snap.fleets||[];generals=snap.generals||generals;missions=snap.missions||missions;
 spyReady=snap.spyReady||{};intelUntil=snap.intelUntil||{};
 nextFleetId=snap.nextFleetId||(fleets.reduce((a,f)=>Math.max(a,f.id||0),0)+1);
 nextGeneralId=snap.nextGeneralId||(generals.reduce((a,g)=>Math.max(a,g.id||0),0)+1);
 periodUnitNames();
 updateRegionOwners();started=true;gameOver=false;
 $('startOverlay').style.display='none';
 buildMap();renderLog();renderSelCardReset();
}
function autosave(){
 if(mode==='online')return;
 try{localStorage.setItem('europeFrontSave',JSON.stringify(snapshot()))}catch(e){}
}
$('btnSave').onclick=()=>{autosave();hint(mode==='online'?'В сетевой игре состояние хранит хозяин комнаты.':'💾 Сохранено. Продолжить можно с главного экрана.')};
$('btnEnd').onclick=endTurn;
$('btnMenu').onclick=()=>{if(confirm('Выйти в главное меню? Несохранённый прогресс хода может пропасть (автосейв делается каждый ход).'))location.reload()};

