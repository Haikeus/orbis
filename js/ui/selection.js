'use strict';
/* ===== выбор и панель ===== */
function selectSettle(i){
 selSettle=i;selRegion=SETTLEMENTS[i][S_REG];applyView(true);paintMap();renderSelCard();
}
function selectRegion(i){
 selRegion=i;selSettle=-1;paintMap();
 const r=REGIONS[i],owner=R[i].owner;
 const towns=SETTLEMENTS.map((s,j)=>[s,j]).filter(([s])=>s[S_REG]===i);
 $('selCard').innerHTML=`<b>${C[owner].flag} ${r[R_NAME]}</b>
  <div class="small">Область / район · владелец: ${C[owner].name}<br>
  Население ≈ ${fmt(r[R_POP])} · доход 💰${r[R_INC]} 🌾${r[R_FOOD]} 🏭${r[R_STEEL]} 🛢${r[R_OIL]} за ход</div>
  <h3>Населённые пункты (${towns.length})</h3>`+
  towns.sort((a,b)=>b[0][S_POP]-a[0][S_POP]).map(([s,j])=>
   `<button class="unitBtn" onclick="selectSettle(${j});centerOn(${s[S_X]},${s[S_Y]},3.2)">${TYPE_ICON[s[S_TYPE]]} ${s[S_NAME]} <span class="small">${C[S[j].owner].flag} 🪖${S[j].gar}</span></button>`).join('');
}
function nearestOwnGarrison(target,ci,maxDist){
 let best=-1,bd=1e9;
 for(let i=0;i<S.length;i++){
  if(S[i].owner!==ci||S[i].gar<2)continue;
  const d=settleDist(i,target);
  if(d<bd&&d<=maxDist){bd=d;best=i}
 }
 return best;
}
function renderSelCard(){
 const i=selSettle;if(i<0)return;
 const s=SETTLEMENTS[i],st=S[i],p=player(),reg=REGIONS[s[S_REG]];
 const mine=st.owner===p,war=atWar(p,st.owner);
 let html=`<b>${TYPE_ICON[s[S_TYPE]]} ${s[S_NAME]}</b>
  <div class="small">${TYPE_NAME[s[S_TYPE]]} · ${reg[R_NAME]}<br>
  Владелец: ${C[st.owner].flag} ${C[st.owner].name}${war?' <span class="badge">ВОЙНА</span>':''}<br>
  Местность: ${{plain:'равнина',mountain:'горы',coast:'побережье',north:'север'}[reg[R_TER]]||'равнина'}${(typeof depositTextForRegion==='function'?depositTextForRegion(s[S_REG]):'')}<br>
  Население ≈ ${fmt(s[S_POP]*1000*(1+(st.popMod||0)/200))} · гарнизон 🪖 <b>${(mine||war||(intelUntil[st.owner]&&turn<intelUntil[st.owner]))?st.gar:'≈'+Math.max(1,Math.round(st.gar/3)*3)}</b> дивизий${st.fort?' · укрепления 🧱'+st.fort:''}${st.nuked?'<br>☢️ Радиоактивные руины после ядерного удара':''}</div>`;
 html+=cityTradeHtml(i);
 if(mine&&!gameOver){
  html+=`<div class="row">
   <button onclick="recruit(${i},1)">➕ Дивизия<br><span class="small">💰12 👥2</span></button>
   <button onclick="recruit(${i},5)">➕ 5 дивизий<br><span class="small">💰55 👥10</span></button>
   <button onclick="buildFort(${i})">🧱 Укрепить<br><span class="small">💰30 🏭6</span></button></div>
   <div class="row"><button class="danger" onclick="armAttack(${i})" ${st.gar<2?'disabled':''}>🌊 Наступление отсюда…</button></div>
   <div class="small">Потом нажми на вражеский город или село рядом (до ~180 км по карте). Фронт пойдёт волной, а там начнётся пошаговый бой.</div>`;
 }else if(!mine&&!gameOver){
  const src=nearestOwnGarrison(i,p,mapMode==='world'?175:120);
  if(war){
   html+=`<div class="row"><button class="danger" onclick="attackSettle(${i})" ${src<0?'disabled':''}>⚔️ Атаковать ${s[S_NAME]}</button></div>
   <div class="small">${src>=0?`Волна пойдёт из: ${SETTLEMENTS[src][S_NAME]} (🪖${S[src].gar})`:'Рядом нет твоего гарнизона из 2+ дивизий — подтяни войска ближе (набери дивизий в ближайшем своём городе).'}</div>`;
  }else{
   html+=`<div class="row"><button class="danger" onclick="declareWarUI(${st.owner})">📣 Объявить войну: ${C[st.owner].name}</button></div>`;
  }
 }
 $('selCard').innerHTML=html;
}
function armAttack(i){
 attackFrom=i;
 hint(`🌊 Наступление из «${SETTLEMENTS[i][S_NAME]}»: теперь нажми на вражеский город или село рядом`);
 const old=mapClick;
 // следующий клик по поселению обрабатывается в selectSettle-обёртке ниже
}
const _selectSettle=selectSettle;
selectSettle=function(i){
 if(routeFrom>=0&&i!==routeFrom){
  const src=routeFrom;routeFrom=-1;
  // товар выбираем автоматически: где у отправителя излишек, а у получателя дефицит
  let good='food',bs=-1e9;
  for(const g in GOODS){const sc=cityGoods(src)[g].surplus-cityGoods(i)[g].surplus;if(sc>bs){bs=sc;good=g}}
  const r=tradeAction({kind:'routeCreate',from:src,to:i,good});
  if(r&&typeof r==='object')hint(`🐫 Маршрут ${SETTLEMENTS[src][S_NAME]} → ${SETTLEMENTS[i][S_NAME]} открыт!`);
  _selectSettle(i);paintMap();return;
 }
 if(attackFrom>=0&&i!==attackFrom&&S[i].owner!==player()){
  const src=attackFrom;attackFrom=-1;
  if(settleDist(src,i)>(mapMode==='world'?175:120)){hint('Слишком далеко для одной волны. Выбери цель ближе.');_selectSettle(i);return}
  if(!atWar(player(),S[i].owner)){hint('Сначала объяви войну этой стране.');_selectSettle(i);return}
  launchOffensive(src,i,Math.max(1,S[src].gar-1),{human:true});
  return;
 }
 attackFrom=-1;_selectSettle(i);
};
function attackSettle(target){
 const src=nearestOwnGarrison(target,player(),mapMode==='world'?175:120);
 if(src<0){hint('Нет рядом гарнизона для атаки');return}
 launchOffensive(src,target,Math.max(1,S[src].gar-1),{human:true});
}
function recruit(i,n){
 const p=player(),c=C[p],cost=n===5?55:12*n,man=2*n;
 if(S[i].owner!==p)return;
 if(c.money<cost||c.man<man){hint('Не хватает денег или резервов людей');beep(160,0.15);return}
 if(mode==='online'&&!NET.isHost){NET.sendAction({kind:'recruit',settle:i,n});hint('Приказ отправлен хозяину комнаты…');return}
 applyRecruit(p,i,n);paintMap();renderSelCard();beep(660,0.08);
 if(mode==='online')NET.broadcastSnapshot();
}
function applyRecruit(ci,i,n){
 const c=C[ci];let cost=n===5?55:12*n;
 const gen=generalAt(i,ci);if(gen&&gen.skill==='charisma')cost=Math.round(cost*0.8);
 if(c.money<cost||c.man<2*n||S[i].owner!==ci)return false;
 c.money-=cost;c.man-=2*n;S[i].gar+=n;return true;
}
function buildFort(i){
 const p=player(),c=C[p];
 if(S[i].owner!==p||S[i].fort>=3)return;
 if(c.money<30||c.steel<6){hint('Нужно 💰30 и 🏭6');return}
 if(mode==='online'&&!NET.isHost){NET.sendAction({kind:'fort',settle:i});return}
 c.money-=30;c.steel-=6;S[i].fort++;
 log(`🧱 ${SETTLEMENTS[i][S_NAME]}: укрепления усилены до уровня ${S[i].fort}.`);
 paintMap();renderSelCard();if(mode==='online')NET.broadcastSnapshot();
}
function declareWarUI(ci){
 if(mode==='online'&&!NET.isHost){NET.sendAction({kind:'war',target:ci});hint('Объявление войны отправлено…');return}
 declareWar(player(),ci);paintMap();renderSelCard();
 if(mode==='online')NET.broadcastSnapshot();
}
function declareWar(a,b){
 if(atWar(a,b))return;
 wars.add(key2(a,b));allies.delete(key2(a,b));trades.delete(key2(a,b));addRel(a,b,-60);
 log(`📣 ${C[a].flag} ${C[a].name} объявляет войну: ${C[b].flag} ${C[b].name}!`,true);
 const suspended=routes.filter(r=>(r.owner===a&&S[r.to].owner===b)||(r.owner===b&&S[r.to].owner===a)).length;
 if(suspended)log(`⛔ Торговых маршрутов остановлено войной: ${suspended}.`,true);
 beep(220,0.25,'sawtooth',0.06);
}
function makePeace(a,b){
 wars.delete(key2(a,b));addRel(a,b,25);
 log(`🕊 Мир: ${C[a].name} — ${C[b].name}.`,true);
}

