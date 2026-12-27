'use strict';
/* ===== панели: дипломатия, рынок ===== */
function showPanel(title,html){$('panelTitle').textContent=title;$('panelBody').innerHTML=html;$('panelOverlay').style.display='block'}
$('panelClose').onclick=()=>$('panelOverlay').style.display='none';
$('btnDiplo').onclick=()=>{
 if(!started)return;
 const p=player();
 const rows=C.map((c,ci)=>{
  if(ci===p)return '';
  const mine=countrySettlements(ci).length;
  if(!mine)return `<tr><td>${c.flag} ${c.name}</td><td colspan="3" class="small">государство исчезло</td></tr>`;
  const relv=getRel(p,ci);
  const badges=(atWar(p,ci)?'<span class="badge">война</span> ':'')+(allied(p,ci)?'<span class="badge ally">союз</span> ':'')+(hasTrade(p,ci)?'<span class="badge trade">торговый пакт</span> ':'')+(hasEmbargo(p,ci)?'<span class="badge">эмбарго</span>':'');
  return `<tr><td>${c.flag} <b>${c.name}</b><br><span class="small">пунктов ${mine} · 🪖${countryArmy(ci)} · отношения ${relv>0?'+':''}${relv}</span> ${badges}</td>
   <td>${atWar(p,ci)?`<button onclick="diploAct('peace',${ci})">🕊 Мир</button>`:`<button onclick="diploAct('war',${ci})">⚔️ Война</button>`}</td>
   <td>${allied(p,ci)?'':`<button onclick="diploAct('ally',${ci})">🤝 Союз</button>`}</td>
   <td>${hasTrade(p,ci)?'':`<button onclick="diploAct('trade',${ci})">💱 Торговый пакт</button>`}
       <button onclick="diploAct('embargo',${ci})">${embargos.has(p+'>'+ci)?'Снять эмбарго':'🚫 Эмбарго'}</button></td></tr>`;
 }).join('');
 showPanel('🤝 Дипломатия — '+C[p].name,`<div class="small">Торговый пакт: пошлины ниже, +💰3/ход обеим и можно открывать маршруты караванов и кораблей (панель «💱 Торговля»). ИИ оценивает выгоду и может попросить 💰30. Эмбарго останавливает торговлю и бьёт по обеим странам.</div><table class="diplo">${rows}</table>`);
};
function diploAct(kind,ci){
 const p=player();
 if(mode==='online'&&!NET.isHost){NET.sendAction({kind:'diplo',act:kind,target:ci});$('panelOverlay').style.display='none';hint('Предложение отправлено…');return}
 applyDiplo(p,kind,ci);
 $('panelOverlay').style.display='none';paintMap();
 if(mode==='online')NET.broadcastSnapshot();
}
function applyDiplo(p,kind,ci){
 if(kind==='war')declareWar(p,ci);
 else if(kind==='peace'){
  if(isHumanCountry(ci)||Math.random()<0.65||countryArmy(ci)<countryArmy(p))makePeace(p,ci);
  else log(`🕊 ${C[ci].name} отклонил мир: «Ещё повоюем!»`,true);
 }
 else if(kind==='ally'){
  if(atWar(p,ci)){log('Сначала нужен мир.');return}
  if(getRel(p,ci)>15||isHumanCountry(ci)){allies.add(key2(p,ci));addRel(p,ci,20);log(`🤝 Союз: ${C[p].name} — ${C[ci].name}!`,true)}
  else log(`🤝 ${C[ci].name} пока не готов к союзу (отношения ${getRel(p,ci)}).`);
 }
 else if(kind==='trade'){
  const r=applyTradePact(p,ci,false);
  if(typeof r==='string'&&r!=='offer'&&r!=='counter')log(r);
 }
 else if(kind==='embargo'){
  applyEmbargo(p,ci,!embargos.has(p+'>'+ci));
 }
}
$('btnMarket').onclick=()=>{
 if(!started)return;
 const p=player(),c=C[p];
 const row=(res,icon,name)=>`<tr><td>${icon} ${name}<br><span class="small">у тебя ${fmt(c[res])} · цена ${prices[res]}💰</span></td>
  <td><button onclick="marketAct('${res}',10)">Купить 10</button></td>
  <td><button onclick="marketAct('${res}',-10)">Продать 10</button></td></tr>`;
 showPanel('💱 Рынок',`<div class="small">Цены меняются каждый ход. Еда нужна армии, сталь — укреплениям, нефть — на будущее наступление.</div>
 <table class="diplo">${row('food','🌾','Еда')}${row('steel','🏭','Сталь')}${row('oil','🛢','Нефть')}</table>
 <p>💰 Деньги: <b>${fmt(c.money)}</b></p>`);
};
function marketAct(res,n){
 const p=player(),c=C[p],cost=prices[res]*Math.abs(n);
 if(n>0&&c.money<cost){hint('Не хватает денег');return}
 if(n<0&&c[res]<Math.abs(n)){hint('Нечего продавать');return}
 if(mode==='online'&&!NET.isHost){NET.sendAction({kind:'market',res,n});$('panelOverlay').style.display='none';return}
 applyMarket(p,res,n);$('btnMarket').onclick();paintMap();
 if(mode==='online')NET.broadcastSnapshot();
}
function applyMarket(p,res,n){
 const c=C[p],local=countryPrice(p,res);
 if(n>0){const cost=Math.ceil(local*1.15)*n;if(c.money<cost)return;c.money-=cost;c[res]+=n;
  prices[res]=clamp(prices[res]+(n>=50?1:0),1,30)}
 else{if(c[res]<Math.abs(n))return;c[res]+=n;c.money+=Math.max(1,Math.floor(local*0.8))*Math.abs(n);
  prices[res]=clamp(prices[res]-(Math.abs(n)>=50?1:0),1,30)}
}


