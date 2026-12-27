'use strict';
/* --- ИИ: флот, генералы, шпионы, ракеты --- */
function aiMegaTurn(ci){
 const c=C[ci];if(!countrySettlements(ci).length)return;
 // генералы
 if(c.money>220&&generals.filter(g=>g.owner===ci&&g.alive).length<2&&Math.random()<0.2){
  const cap=S.map((s,i)=>i).filter(i=>S[i].owner===ci).sort((a,b)=>SETTLEMENTS[b][S_TYPE]-SETTLEMENTS[a][S_TYPE])[0];
  generals.push(makeGeneral(ci,cap));
 }
 // флот
 const ports=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&isPort(i));
 if(ports.length&&c.tier>=3&&c.money>240&&Math.random()<0.30){
  const kind=Math.random()<0.25?'transport':Math.random()<0.5?'destroyer':Math.random()<0.75?'sub':'cruiser';
  applyBuildShip(ci,ports[0],kind);
 }
 const myFleets=fleets.filter(f=>f.owner===ci&&fleetShipsCount(f)>0);
 for(const f of myFleets){
  if(f.movedTurn===turn)continue;
  const enemies=[...wars].map(k=>k.split('_').map(Number)).filter(([a,b])=>a===ci||b===ci).map(([a,b])=>a===ci?b:a);
  if(enemies.length&&Math.random()<0.5){
   const targets=S.map((s,i)=>i).filter(i=>enemies.includes(S[i].owner)&&isPort(i)&&settleDist(f.at,i)<=(mapMode==='world'?460:340));
   if(targets.length){
    const to=targets[Math.floor(Math.random()*targets.length)];
    applyFleetMove(ci,f.id,to);
    if(f.cargo>=3&&Math.random()<0.6)applyLanding(ci,f.id);
    else if(Math.random()<0.5)applyBlockade(ci,f.id);
    else applyBombard(ci,f.id);
    continue;
   }
  }
  // загрузить десант дома
  if(S[f.at].owner===ci&&(f.ships.transport||0)>0&&f.cargo===0&&enemies.length)applyFleetLoad(ci,f.id,99);
 }
 // шпионы
 if(c.money>160&&Math.random()<0.14){
  const targets=neighborCountries(ci).filter(n=>countrySettlements(n).length);
  if(targets.length){
   const t=targets[Math.floor(Math.random()*targets.length)];
   const cities=S.map((s,i)=>i).filter(i=>S[i].owner===t&&SETTLEMENTS[i][S_TYPE]>=2);
   applySpy(ci,['recon','steal','sabotage','bridge'][Math.floor(Math.random()*4)],t,cities[0]!==undefined?cities[0]:-1);
  }
 }
 // ракеты редко
 if(nukesEnabled&&c.tier>=5&&c.money>650&&Math.random()<0.05)applyResearch(ci,'nuke');
 if(nukesEnabled&&c.tech&&c.tech.nuke>=3&&c.money>500&&Math.random()<0.08)applyResearch(ci,'missile');
 if(nukesEnabled&&c.tech&&c.tech.missiles>0){
  const enemies=[...wars].map(k=>k.split('_').map(Number)).filter(([a,b])=>a===ci||b===ci).map(([a,b])=>a===ci?b:a);
  if(enemies.length&&countryArmy(ci)<countryArmy(enemies[0])*0.5&&Math.random()<0.10){
   const caps=S.map((s,i)=>i).filter(i=>S[i].owner===enemies[0]&&SETTLEMENTS[i][S_TYPE]>=2);
   if(caps.length)applyNuke(ci,caps[0]);
  }
 }
}
/* --- действия игрока v2 --- */
function megaAction(action){
 const p=player();
 if(mode==='online'&&!NET.isHost){NET.sendAction(action);hint('Приказ отправлен хозяину комнаты…');return true}
 const ok=applyMegaAction(p,action);
 if(ok===true||(ok&&typeof ok==='object')){paintMap();if(mode==='online')NET.broadcastSnapshot()}
 else if(typeof ok==='string')hint(ok);
 return ok;
}
function applyMegaAction(ci,action){
 switch(action.kind){
  case 'ship':return applyBuildShip(ci,action.city,action.ship);
  case 'fleetMove':return applyFleetMove(ci,action.fleet,action.to);
  case 'fleetLoad':return applyFleetLoad(ci,action.fleet,action.n||99);
  case 'bombard':return applyBombard(ci,action.fleet);
  case 'blockade':return applyBlockade(ci,action.fleet);
  case 'landing':return applyLanding(ci,action.fleet);
  case 'spy':return applySpy(ci,action.spy,action.target,action.city);
  case 'research':return applyResearch(ci,action.research);
  case 'nuke':return applyNuke(ci,action.city);
  case 'generalRecruit':{
   if(C[ci].money<80)return 'Нужно 💰80';
   C[ci].money-=80;const g=makeGeneral(ci,action.city);generals.push(g);
   log(`🎖 Новый генерал ${g.name} (${SKILLS[g.skill].icon} ${SKILLS[g.skill].name}) в ${SETTLEMENTS[action.city][S_NAME]}.`,true);return true}
  case 'generalAssign':{
   const g=generals.find(x=>x.id===action.general&&x.owner===ci);if(!g)return 'Генерал не найден';
   g.city=action.city;log(`🎖 ${g.name} назначен в ${SETTLEMENTS[action.city][S_NAME]}.`);return true}
  case 'generalPromote':{
   const g=generals.find(x=>x.id===action.general&&x.owner===ci);if(!g)return 'Генерал не найден';
   if(C[ci].money<60)return 'Нужно 💰60';
   C[ci].money-=60;g.level++;log(`🎖 ${g.name} повышен до уровня ${g.level}.`,true);return true}
 }
 return false;
}
/* --- панели v2 --- */
function ownCityOptions(p,sel){
 return S.map((s,i)=>i).filter(i=>S[i].owner===p&&SETTLEMENTS[i][S_TYPE]>=1)
  .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,50)
  .map(i=>`<option value="${i}" ${i===sel?'selected':''}>${isPort(i)?'⚓':''}${SETTLEMENTS[i][S_NAME]}</option>`).join('');
}
function openFleetPanel(){
 const p=player();
 const ports=S.map((s,i)=>i).filter(i=>S[i].owner===p&&isPort(i)).sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]);
 const myFleets=fleets.filter(f=>f.owner===p);
 const fleetRows=myFleets.length?myFleets.map(f=>{
  const dests=S.map((s,i)=>i).filter(i=>isPort(i)&&i!==f.at&&settleDist(f.at,i)<=(mapMode==='world'?460:340))
   .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,60);
  return `<div class="card"><b>⚓ Флот у ${SETTLEMENTS[f.at][S_NAME]}</b> ${f.blockade?'<span class="badge">блокада</span>':''}<br>
   <span class="small">${Object.keys(SHIPS).filter(k=>f.ships[k]).map(k=>SHIPS[k].icon+' '+SHIPS[k].name+'×'+f.ships[k]).join(' · ')||'нет кораблей'}
   · десант 🪖${f.cargo}/${(f.ships.transport||0)*4}</span>
   <div class="row"><select id="fleetDest${f.id}" style="flex:1">${dests.map(i=>`<option value="${i}">⚓ ${SETTLEMENTS[i][S_NAME]} (${C[S[i].owner].flag})</option>`).join('')}</select>
   <button onclick="fleetMoveUI(${f.id})">➡ Переход</button></div>
   <div class="row">
    <button onclick="megaUI({kind:'fleetLoad',fleet:${f.id},n:99},'fleet')">⛴️ Погрузить десант</button>
    <button class="danger" onclick="megaUI({kind:'landing',fleet:${f.id}},'fleet')">🏖️ Десант / выгрузка</button>
    <button onclick="megaUI({kind:'bombard',fleet:${f.id}},'fleet')">💥 Обстрел порта</button>
    <button onclick="megaUI({kind:'blockade',fleet:${f.id}},'fleet')">🚧 Блокада вкл/выкл</button>
   </div>
   <div class="small">Если в порту назначения вражеский флот — начнётся морской бой на гексах.</div></div>`}).join('')
  :'<p class="small">Флота пока нет. Построй корабли в порту ⚓ ниже.</p>';
 showPanel('⚓ Флот — '+C[p].name,`
  ${fleetRows}
  <div class="card"><b>Строительство кораблей</b>
   <div class="row"><select id="shipPort" style="flex:1">${ports.map(i=>`<option value="${i}">⚓ ${SETTLEMENTS[i][S_NAME]}</option>`).join('')}</select></div>
   <div class="row">${Object.keys(SHIPS).map(k=>`<button onclick="buildShipUI('${k}')">${SHIPS[k].icon} ${SHIPS[k].name}<br><span class="small">💰${SHIPS[k].money} 🏭${SHIPS[k].steel} 🛢${SHIPS[k].oil}</span></button>`).join('')}</div>
   <div class="small">Транспорт везёт 4 дивизии. Подлодка торпедами бьёт крейсеры и транспорты, эсминец лучше против подлодок. Блокада чужого порта останавливает его морские маршруты.</div></div>`);
}
function buildShipUI(kind){
 const city=+$('shipPort').value;
 const r=megaAction({kind:'ship',city,ship:kind});
 if(r&&typeof r==='object')openFleetPanel();
}
function fleetMoveUI(id){
 const to=+$('fleetDest'+id).value,p=player();
 const f=fleets.find(x=>x.id===id);
 const enemy=fleetAt(to).find(x=>x.owner!==p&&atWar(p,x.owner));
 const r=megaAction({kind:'fleetMove',fleet:id,to});
 if(r&&typeof r==='object'){
  $('panelOverlay').style.display='none';paintMap();
  if(enemy&&mode!=='online'){
   const mine=fleets.find(x=>x.id===id);
   openNavalBattle(mine,enemy,{onDone:()=>paintMap()});
  }else if(enemy)hint('⚓ В порту вражеский флот! В сети морской бой считается у хозяина при следующем ходе (автобой).');
  else hint('⚓ Флот прибыл в '+SETTLEMENTS[to][S_NAME]);
 }
}
function megaUI(action,panel){
 const r=megaAction(action);
 if(r===true||(r&&typeof r==='object')){
  if(panel==='fleet')openFleetPanel();
  else if(panel==='generals')openGeneralsPanel();
  else if(panel==='spy')openSpyPanel();
  else if(panel==='strategy')openStrategyPanel();
  paintMap();
 }
}
function openGeneralsPanel(){
 const p=player();
 const mine=generals.filter(g=>g.owner===p);
 const rows=mine.length?mine.map(g=>`<div class="card" style="display:flex;gap:10px;align-items:center">
   ${generalPortrait(g,58)}
   <div style="flex:1"><b>🎖 ${g.name}</b> ${g.alive?'':'💀 погиб'}${turn<g.woundedUntil?' 🩹 ранен до хода '+g.woundedUntil:''}<br>
   <span class="small">Уровень ${g.level} · опыт ${g.xp}/100 · ${SKILLS[g.skill].icon} ${SKILLS[g.skill].name}: ${SKILLS[g.skill].desc}<br>
   Назначен: ${g.city>=0?SETTLEMENTS[g.city][S_NAME]:'—'}</span>
   <div class="row"><select id="genCity${g.id}" style="flex:1">${ownCityOptions(p,g.city)}</select>
   <button onclick="megaUI({kind:'generalAssign',general:${g.id},city:+document.getElementById('genCity${g.id}').value},'generals')">Назначить</button>
   <button onclick="megaUI({kind:'generalPromote',general:${g.id}},'generals')">⬆ Повысить 💰60</button></div></div></div>`).join('')
  :'<p class="small">Генералов нет.</p>';
 const cap=S.map((s,i)=>i).filter(i=>S[i].owner===p).sort((a,b)=>SETTLEMENTS[b][S_TYPE]-SETTLEMENTS[a][S_TYPE])[0];
 showPanel('🎖 Генералы — '+C[p].name,rows+
  `<div class="row"><button class="primary" onclick="megaUI({kind:'generalRecruit',city:${cap}},'generals')">🎖 Нанять генерала 💰80</button></div>
   <div class="small">Генерал в городе отправления усиливает наступление, генерал в обороняемом городе — защиту. В бою даёт бонусы по умению, получает опыт, может быть ранен или погибнуть.</div>`);
}
function openSpyPanel(){
 const p=player();
 const targets=C.map((c,ci)=>ci).filter(ci=>ci!==p&&countrySettlements(ci).length);
 showPanel('🕵️ Шпионы — '+C[p].name,`
  <div class="card"><b>Задание</b> <span class="small">(одно задание раз в 3 хода${spyReady[p]&&turn<spyReady[p]?' · агенты готовы на ходу '+spyReady[p]:''}; контрразведка врага снижает шанс)</span>
   <div class="row"><select id="spyTarget" style="flex:1" onchange="spyCityOptions()">${targets.map(ci=>`<option value="${ci}">${C[ci].flag} ${C[ci].name} (отношения ${getRel(p,ci)})</option>`).join('')}</select>
   <select id="spyCity" style="flex:1"></select></div>
   <div class="row">${Object.keys(SPY_ACTIONS).map(k=>`<button onclick="spyUI('${k}')">${SPY_ACTIONS[k].icon} ${SPY_ACTIONS[k].name}<br><span class="small">💰${SPY_ACTIONS[k].cost} · ${SPY_ACTIONS[k].desc}</span></button>`).join('')}</div></div>
  <div class="card"><b>🛡️ Контрразведка:</b> уровень ${C[p].counter||0}/3
   <div class="row"><button onclick="megaUI({kind:'research',research:'counter'},'spy')">Усилить 💰90</button></div>
   <div class="small">Пойманный агент портит отношения. Разведка открывает гарнизоны страны на 3 хода.</div></div>`);
 spyCityOptions();
}
function spyCityOptions(){
 const ci=+$('spyTarget').value;
 $('spyCity').innerHTML=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&SETTLEMENTS[i][S_TYPE]>=1)
  .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,40)
  .map(i=>`<option value="${i}">${SETTLEMENTS[i][S_NAME]}</option>`).join('');
}
function spyUI(kind){
 const r=megaAction({kind:'spy',spy:kind,target:+$('spyTarget').value,city:+$('spyCity').value});
 if(r===true||r==='fail')openSpyPanel();
}
function openMissionsPanel(){
 const p=player();
 let records=[];try{records=JSON.parse(localStorage.getItem('ef_records')||'[]')}catch(e){}
 showPanel('🎯 Миссии и рекорды',`
  ${missions.map(m=>`<div class="card">${m.done?'🏅':m.failed?'❌':'🎯'} <b>${m.text}</b><br>
   <span class="small">Срок: ход ${m.deadline} (сейчас ${turn}) · награда 💰${m.reward}${m.done?' · выполнена':m.failed?' · провалена':''}</span></div>`).join('')||'<p class="small">Миссий нет.</p>'}
  <h3>🏆 Рекорды на этом устройстве</h3>
  ${records.length?records.slice().reverse().map(r=>`<div class="small">${r.date} · ${r.country} · ${r.mission} · ход ${r.turn}</div>`).join(''):'<div class="small">Пока пусто — выполни первую миссию.</div>'}`);
}
function openStrategyPanel(){
 const p=player(),c=C[p];if(!c.tech)c.tech={nuke:0,missiles:0};
 const targets=S.map((s,i)=>i).filter(i=>S[i].owner!==p&&SETTLEMENTS[i][S_TYPE]>=2)
  .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,60);
 showPanel('☢️ Стратегическое оружие',`
  <div class="card"><b>Ядерная программа:</b> этап ${c.tech.nuke}/3 · готовых ракет: 🚀 ${c.tech.missiles}
   <div class="row"><button onclick="megaUI({kind:'research',research:'nuke'},'strategy')" ${!nukesEnabled||c.tech.nuke>=3?'disabled':''}>☢️ Исследовать этап ${c.tech.nuke+1}</button>
   <button onclick="megaUI({kind:'research',research:'missile'},'strategy')" ${!nukesEnabled||c.tech.nuke<3?'disabled':''}>🚀 Построить ракету 💰250</button></div>
   <div class="row"><select id="nukeCity" style="flex:1">${targets.map(i=>`<option value="${i}">${SETTLEMENTS[i][S_NAME]} (${C[S[i].owner].flag} ${C[S[i].owner].name})</option>`).join('')}</select>
   <button class="danger" onclick="if(confirm('Запустить ядерную ракету? Весь мир осудит, возможны эмбарго и война коалиции.'))megaUI({kind:'nuke',city:+document.getElementById('nukeCity').value},'strategy')" ${c.tech.missiles<1?'disabled':''}>☢️ Запуск</button></div>
   <div class="small">Удар уничтожает гарнизон и рушит город. ПРО (крепость/университет) может перехватить. Отношения со всеми рухнут, соседи могут ввести эмбарго и объявить войну.</div></div>
  <div class="card"><b>Настройки</b>
   <div class="row"><button onclick="toggleNukes()">${nukesEnabled?'☢️ Ядерное оружие: включено':'☢️ Ядерное оружие: выключено'}</button>
   <button id="btnMusic2" onclick="toggleMusic();openStrategyPanel()">${musicOn?'🎵 Музыка: вкл':'🎵 Музыка: выкл'}</button></div>
   <div class="small">Сценарий: ${scenario} · ${SEASON_RU[seasonOfTurn()]}. Зима и распутица замедляют фронт, лето усиливает наступление, дождь/туман/снег в бою мешают артиллерии и авиации.</div></div>`);
}
function toggleNukes(){
 nukesEnabled=!nukesEnabled;
 log(nukesEnabled?'☢️ Ядерное оружие включено в настройках.':'☢️ Ядерное оружие отключено в настройках.');
 openStrategyPanel();autosave();
 if(mode==='online'&&NET.isHost)NET.broadcastSnapshot();
}

