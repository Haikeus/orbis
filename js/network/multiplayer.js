'use strict';
/* ===== сетевая игра ===== */
const BROKERS=[
 'wss://broker.emqx.io:8084/mqtt',
 'wss://broker.hivemq.com:8884/mqtt',
 'wss://test.mosquitto.org:8081/mqtt',
];
const NET={
 client:null,code:null,isHost:false,connected:false,seq:0,lastSeq:-1,
 players:[], // [{name,country,ready}]
 myName:'Игрок',battleId:null,
 topic(suffix){return `europefront/v2/${this.code}/${suffix}`},
 async connectBroker(){
  const override=new URLSearchParams(location.search).get('broker');
  const list=override?[override]:BROKERS;
  let lastErr=null;
  for(const url of list){
   try{
    const client=new MiniMQTT(url,(t,m)=>this.onMessage(t,m),ok=>this.onStatus(ok));
    await client.connect();
    this.client=client;this.connected=true;
    return url;
   }catch(e){lastErr=e}
  }
  throw lastErr||new Error('no broker');
 },
 onStatus(ok){
  this.connected=ok;
  const el=$('netStatus');
  el.style.display='';
  el.textContent=ok?`🌐 Комната ${this.code}`:'🔴 Сеть оборвалась';
  if(!ok&&started)hint('🔴 Связь с брокером оборвалась. Нажми «Игра по сети» и войди по тому же коду — игра восстановится.');
  updateTop();
 },
 async createRoom(){
  this.myName=$('netName').value.trim()||'Игрок';
  this.code=Array.from({length:5},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*31)]).join('');
  this.isHost=true;
  $('netLobby').innerHTML='⏳ Подключаюсь к брокеру…';
  try{
   const url=await this.connectBroker();
   this.client.subscribe(this.topic('up'));this.client.subscribe(this.topic('battle'));
   this.players=[{name:this.myName,country:-1,ready:false}];
   myHumanIdx=0;
   $('netLobby').innerHTML=`✅ Комната создана! Код: <b style="font-size:22px;letter-spacing:3px">${this.code}</b><br><span class="small">Скажи этот код друзьям — они выберут «Войти по коду». Брокер: ${url}</span>`;
   $('btnStartNet').style.display='';
   this.renderLobby();this.buildNetGrid();
  }catch(e){
   $('netLobby').innerHTML='🔴 <b>Брокер недоступен</b> (нет интернета или брокер лежит). Проверь интернет и попробуй ещё раз — или играйте вдвоём на одном устройстве, это работает без сети.';
  }
 },
 async joinRoom(){
  this.myName=$('netName').value.trim()||'Игрок';
  this.code=($('roomCodeIn').value.trim().toUpperCase());
  if(this.code.length<4){alert('Введи код комнаты (5 букв/цифр).');return}
  this.isHost=false;
  $('netLobby').innerHTML='⏳ Подключаюсь к брокеру и ищу комнату…';
  try{
   await this.connectBroker();
   this.client.subscribe(this.topic('down'));
   this.client.subscribe(this.topic('battle'));
   this.sendUp({kind:'hello',name:this.myName});
   $('netLobby').innerHTML=`✅ Ты в комнате <b>${this.code}</b>. Выбери страну ниже и жди, пока хозяин начнёт игру.`;
   this.buildNetGrid();
  }catch(e){
   $('netLobby').innerHTML='🔴 <b>Брокер недоступен</b> (нет интернета или брокер лежит). Проверь интернет и код комнаты — или играйте вдвоём на одном устройстве.';
  }
 },
 sendUp(obj){if(this.client)this.client.publish(this.topic('up'),JSON.stringify(obj))},
 sendDown(obj){if(this.client)this.client.publish(this.topic('down'),JSON.stringify(obj))},
 sendAction(action){
  if(this.isHost){this.applyAction(myHumanIdx,action)}
  else this.sendUp({kind:'action',from:this.myName,action});
 },
 buildNetGrid(){
  buildCountryGrid($('netCountryGrid'),(i)=>{
   if(this.isHost){
    this.players[0].country=i;this.renderLobby();this.broadcastLobby();
   }else{
    this.sendUp({kind:'pick',name:this.myName,country:i});
    hint('Страна выбрана: '+COUNTRIES[i][1]);
   }
   [...$('netCountryGrid').children].forEach((x,k)=>x.classList.toggle('sel',k===i));
  });
 },
 renderLobby(){
  const taken=this.players.map(p=>p.country);
  $('netLobby').querySelectorAll('.plist').forEach(e=>e.remove());
  const div=document.createElement('div');div.className='plist';
  div.innerHTML='<h3>Игроки в комнате:</h3>'+this.players.map((p,k)=>
   `<div>${k===0?'👑':'👤'} <b>${p.name}</b> — ${p.country>=0?COUNTRIES[p.country][2]+' '+COUNTRIES[p.country][1]:'<span class="small">выбирает страну…</span>'}${p.ready?' · ✅ ход закончен':''}</div>`).join('');
  $('netLobby').appendChild(div);
  [...$('netCountryGrid').children].forEach((x,k)=>{
   x.classList.toggle('taken',taken.includes(k)&&this.players[myHumanIdx]&&this.players[myHumanIdx].country!==k);
  });
 },
 broadcastLobby(){
  this.sendDown({kind:'lobby',players:this.players});
 },
 startNetGame(){
  if(!this.isHost)return;
  if(this.players.some(p=>p.country<0)){alert('Не все игроки выбрали страну.');return}
  const countries=this.players.map(p=>p.country);
  if(new Set(countries).size!==countries.length){alert('Двое выбрали одну страну — пусть кто-то перевыберет.');return}
  mode='online';difficulty=1;scenario=($('scenarioSel')||{}).value||'2026';nukesEnabled=($('nukesChk')||{}).checked!==false;
  humans=this.players.map(p=>({name:p.name,country:p.country}));
  curHuman=0;myHumanIdx=0;
  initState();started=true;
  $('startOverlay').style.display='none';
  buildMap();renderSelCardReset();
  frameCountry(player());
  log(`🌐 Сетевая игра началась! Игроки: ${humans.map(h=>h.name+' ('+C[h.country].name+')').join(', ')}.`,true);
  this.sendDown({kind:'start',players:this.players,snap:snapshot()});
  this.onStatus(true);
 },
 broadcastSnapshot(){
  if(!this.isHost)return;
  this.seq++;
  this.sendDown({kind:'snap',seq:this.seq,snap:snapshot(),players:this.players});
 },
 applySnapshot(snap,players){
  const keepMode='online';
  restore(snap);mode=keepMode;
  if(players)this.players=players;
  const me=this.players.findIndex(p=>p.name===this.myName);
  if(me>=0){myHumanIdx=me;curHuman=me}
  paintMap();renderSelCardReset();this.onStatus(true);
 },
 onMessage(topic,msg){
  let o;try{o=JSON.parse(msg)}catch(e){return}
  if(topic.endsWith('/battle')){this.onBattleMsg(o);return}
  if(this.isHost&&topic.endsWith('/up')){
   if(o.kind==='hello'){
    let p=this.players.find(x=>x.name===o.name);
    if(!p){p={name:o.name,country:-1,ready:false};this.players.push(p)}
    this.renderLobby();this.broadcastLobby();
    if(started)this.broadcastSnapshot();
   }else if(o.kind==='pick'){
    const p=this.players.find(x=>x.name===o.name);
    if(p&&!this.players.some(x=>x!==p&&x.country===o.country)){p.country=o.country}
    this.renderLobby();this.broadcastLobby();
   }else if(o.kind==='action'){
    const idx=this.players.findIndex(x=>x.name===o.from);
    if(idx>=0)this.applyAction(idx,o.action);
   }else if(o.kind==='ready'){
    const p=this.players.find(x=>x.name===o.from);
    if(p)p.ready=true;
    this.checkAllReady();
   }else if(o.kind==='pvpAttack'){
    this.hostStartPvP(o);
   }
  }else if(!this.isHost&&topic.endsWith('/down')){
   if(o.kind==='lobby'){
    this.players=o.players;
    const me=this.players.findIndex(p=>p.name===this.myName);
    if(me>=0)myHumanIdx=me;
    this.renderLobby();
   }else if(o.kind==='start'){
    mode='online';
    this.applySnapshot(o.snap,o.players);
    frameCountry(player());
    log('🌐 Сетевая игра началась! Твоя страна: '+C[player()].name+'.',true);
    hint('Игра началась! Твой ход — действуй, потом «Конец хода».');
   }else if(o.kind==='snap'){
    if(o.seq<=this.lastSeq)return;
    this.lastSeq=o.seq;
    const wasTurn=turn;
    this.applySnapshot(o.snap,o.players);
    if(turn!==wasTurn)hint('▶ Ход '+turn+'. Твой ход!');
   }else if(o.kind==='pvpStart'){
    this.joinPvPBattle(o);
   }else if(o.kind==='notice'){
    log(o.text,true);hint(o.text);
   }
  }
 },
 applyAction(playerIdx,action){
  // только хозяин применяет действия и рассылает снимок
  const ci=this.players[playerIdx].country;
  if(action.kind==='recruit')applyRecruit(ci,action.settle,action.n);
  else if(action.kind==='fort'){
   const c=C[ci];
   if(S[action.settle].owner===ci&&c.money>=30&&c.steel>=6&&S[action.settle].fort<3){
    c.money-=30;c.steel-=6;S[action.settle].fort++}
  }
  else if(action.kind==='war')declareWar(ci,action.target);
  else if(action.kind==='diplo')applyDiplo(ci,action.act,action.target);
  else if(action.kind==='market')applyMarket(ci,action.res,action.n);
  else if(['routeCreate','routeDelete','build','embargo','tradeAccept','tradeDecline'].includes(action.kind))applyTradeAction(ci,action);
  else if(['ship','fleetMove','fleetLoad','bombard','blockade','landing','spy','research','nuke','generalRecruit','generalAssign','generalPromote'].includes(action.kind))applyMegaAction(ci,action);
  else if(action.kind==='battleResult'){
   applyBattleResult(action.src,action.tgt,ci,action.force,action.res);
  }
  paintMap();
  this.broadcastSnapshot();
 },
 endTurnOnline(){
  if(this.isHost){
   this.players[0].ready=true;
   hint('✅ Твой ход закончен. Ждём остальных игроков…');
   this.broadcastSnapshot();this.checkAllReady();
  }else{
   this.sendUp({kind:'ready',from:this.myName});
   hint('✅ Ход закончен. Ждём остальных игроков и хозяина…');
  }
  $('btnEnd').disabled=true;
  setTimeout(()=>$('btnEnd').disabled=false,1500);
 },
 checkAllReady(){
  if(!this.isHost)return;
  this.renderLobby();
  if(!this.players.every(p=>p.ready)){
   this.broadcastSnapshot();return;
  }
  this.players.forEach(p=>p.ready=false);
  runWorldTurn(()=>{
   curHuman=0;paintMap();renderSelCardReset();
   this.broadcastSnapshot();
   hint('▶ Ход '+turn+'. Твой ход!');
  });
 },
 /* PvP бой */
 startPvPBattle(src,tgt,force,opts){
  const atkCountry=S[src].owner,defCountry=S[tgt].owner;
  if(this.isHost){
   this.hostStartPvP({src,tgt,force,from:this.myName});
  }else{
   this.sendUp({kind:'pvpAttack',src,tgt,force,from:this.myName});
   hint('⚔️ Вызов на бой отправлен сопернику…');
  }
 },
 hostStartPvP(o){
  const atkCountry=S[o.src].owner,defCountry=S[o.tgt].owner;
  const seed=hashStr(this.code+turn+o.src+'_'+o.tgt+Date.now()%100000);
  const setup=makeBattleSetup(o.src,o.tgt,o.force,atkCountry,defCountry,seed);
  const battleId='b'+Date.now().toString(36);
  const payload={kind:'pvpStart',battleId,src:o.src,tgt:o.tgt,force:o.force,
    atkCountry,defCountry,setup};
  this.sendDown(payload);
  this.sendDown({kind:'notice',text:`⚔️ Бой за ${SETTLEMENTS[o.tgt][S_NAME]}: ${C[atkCountry].name} против ${C[defCountry].name}!`});
  this.joinPvPBattle(payload);
 },
 joinPvPBattle(o){
  const myCountry=this.players[myHumanIdx]?this.players[myHumanIdx].country:-1;
  if(myCountry!==o.atkCountry&&myCountry!==o.defCountry){
   log(`⚔️ Идёт бой за ${SETTLEMENTS[o.tgt][S_NAME]} между ${C[o.atkCountry].name} и ${C[o.defCountry].name}.`,true);
   return;
  }
  this.battleId=o.battleId;
  const mySide=myCountry===o.atkCountry?'atk':'def';
  const a=SETTLEMENTS[o.src],b=SETTLEMENTS[o.tgt];
  waveAnim(a[S_X],a[S_Y],b[S_X],b[S_Y],C[o.atkCountry].color,o.force,1100,()=>{
   
   openBattle({src:o.src,tgt:o.tgt,force:o.force,atkCountry:o.atkCountry,defCountry:o.defCountry,
    setup:o.setup,controlAtk:mySide==='atk',controlDef:mySide==='def',
    pvp:true,mySide,
    onFinish:res=>{
     if(this.isHost){
      applyBattleResult(o.src,o.tgt,o.atkCountry,o.force,res);
      this.broadcastSnapshot();
     }else if(mySide==='atk'){
      this.sendAction({kind:'battleResult',src:o.src,tgt:o.tgt,force:o.force,res});
     }
     this.battleId=null;
    }});
  });
 },
 sendBattleAction(action){
  if(this.client)this.client.publish(this.topic('battle'),
    JSON.stringify({battleId:this.battleId,from:this.myName,action}));
 },
 onBattleMsg(o){
  if(!B||!B.pvp||o.battleId!==this.battleId||o.from===this.myName)return;
  applyRemoteBattleAction(o.action);
 },
};
$('btnCreateRoom').onclick=()=>NET.createRoom();
$('btnJoinRoom').onclick=()=>NET.joinRoom();
$('btnStartNet').onclick=()=>NET.startNetGame();
$('btnFleet').onclick=()=>{if(started)openFleetPanel()};
$('btnGenerals').onclick=()=>{if(started)openGeneralsPanel()};
$('btnSpy').onclick=()=>{if(started)openSpyPanel()};
$('btnMissions').onclick=()=>{if(started)openMissionsPanel()};
$('btnStrategy').onclick=()=>{if(started)openStrategyPanel()};
$('btnMusic').onclick=()=>toggleMusic();
$('btnMusic').textContent=musicOn?'🎵':'🔇';
$('navalCanvas').addEventListener('pointerdown',navalClick);
$('btnEndNavalTurn').onclick=()=>endNavalTurn();
$('btnAutoNaval').onclick=()=>autoNaval();
window.GAME={get B(){return B},get S(){return S},get C(){return C},get turn(){return turn},
 NET,launchOffensive,declareWar,selectSettle,endTurn,battleSelectUnit,battleHexClick,
 get routes(){return routes},get embargos(){return embargos},get prices(){return prices},get priceHist(){return priceHist},
 openTradePanel,applyCreateRoute,applyTradePact,applyEmbargo,applyBuild,applyMarket,countryPrice,routeIncomeCalc,routeStatus,isPort,cityGoods,snapshot,restore,
 get fleets(){return fleets},get generals(){return generals},get missions(){return missions},get scenario(){return scenario},
 get NB(){return NB},applyBuildShip,applyFleetMove,applyFleetLoad,applyLanding,applyBlockade,applyBombard,openNavalBattle,openFleetPanel,openGeneralsPanel,openSpyPanel,openMissionsPanel,openStrategyPanel,applySpy,applyResearch,applyNuke,nukeStrikeFx,get nukeFx(){return nukeFx},toggleMusic,checkMissions,seasonOfTurn,
 setScenario(v){scenario=v},
 startSolo(ci){mode='solo';humans=[{name:'Ты',country:ci}];curHuman=0;difficulty=1;
   initState();started=true;$('startOverlay').style.display='none';buildMap();renderSelCardReset()},
 findSettle(name){return SETTLEMENTS.findIndex(s=>s[S_NAME]===name)}};

