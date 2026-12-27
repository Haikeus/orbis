'use strict';
/* --- панели v3 --- */
function ownCities(p){return S.map((s,i)=>i).filter(i=>S[i].owner===p).sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP])}
function cityOptions(p,sel){return ownCities(p).slice(0,60).map(i=>`<option value="${i}" ${i===sel?'selected':''}>${SETTLEMENTS[i][S_NAME]}</option>`).join('')}
function openSocietyPanel(){
 const p=player(),c=C[p],w=w3c(p);
 showPanel('🏛 Общество и экономика',`
 <p><b>${c.flag} ${c.name}</b> · население ${c.pop.toFixed(1)} млн · рождаемость ${w.birth} · лидер ${w.leader.name} (${w.leader.trait}, рейтинг ${Math.round(w.leader.approval)}%)</p>
 <p>😊 Счастье <b>${Math.round(w.happy)}</b> · 🏛 стабильность <b>${Math.round(w.stab)}</b> · 🎓 образование <b>${Math.round(w.edu)}</b> · 🔬 учёные <b>${w.sci}</b> (исследований ${Math.round(w.research)})<br>
 🥇 Золото <b>${Math.round(w.gold)}</b> · ☢️ уран <b>${Math.round(w.uranium)}</b> · 💎 редкоземы <b>${Math.round(w.rare)}</b> · ✨ мана <b>${Math.round(w.mana)}</b></p>
 <label>💸 Соцвыплаты и пособия: <b id="socVal">${w.social}</b></label>
 <input type="range" min="0" max="100" value="${w.social}" style="width:100%" oninput="document.getElementById('socVal').textContent=this.value" onchange="w3Action({kind:'social',value:+this.value});openSocietyPanel()">
 <div class="small">Больше пособий — счастливее народ и выше рождаемость, но дороже бюджету.</div>
 <label>🧾 Налоги: <b id="taxVal">${w.tax}%</b></label>
 <input type="range" min="0" max="45" value="${w.tax}" style="width:100%" oninput="document.getElementById('taxVal').textContent=this.value+'%'" onchange="w3Action({kind:'tax',value:+this.value});openSocietyPanel()">
 <div class="row"><button onclick="w3Action({kind:'edu'});openSocietyPanel()">🎓 Обучение людей 💰60</button>
 <button onclick="w3Action({kind:'vaccine'});openSocietyPanel()">💉 Вакцина/медицина 💰120</button></div>
 <h3>🏢 Фирмы-гиганты</h3>
 <div class="row"><span>Город:</span><select id="compCity" style="flex:1">${cityOptions(p,selSettle)}</select></div>
 ${COMPANIES.map(t=>{const owned=w.companies.find(x=>x.id===t.id);
  return `<div class="row"><button ${owned?'disabled':''} onclick="w3Action({kind:'company',company:'${t.id}',city:+document.getElementById('compCity').value});openSocietyPanel()">${t.name} — 💰${t.cost}, доход +💰${t.inc}/ход${owned?' · штаб: '+SETTLEMENTS[owned.city][S_NAME]+', филиалов '+owned.branches:''}</button>
  ${owned?`<button style="flex:none" onclick="w3Action({kind:'branch',company:'${t.id}'});openSocietyPanel()">+ филиал 💰80</button>`:''}</div>`}).join('')}
 <h3>🏠 Дома и чудеса</h3>
 <div class="row"><button onclick="w3Action({kind:'housing',city:+document.getElementById('compCity').value});openSocietyPanel()">🏠 Строить дома 💰45</button></div>
 ${WONDERS.map(t=>`<div class="row"><button ${w.wonders.includes(t.id)?'disabled':''} onclick="w3Action({kind:'wonder',wonder:'${t.id}',city:+document.getElementById('compCity').value});openSocietyPanel()">${t.name} — 💰${t.cost} (${t.bonus})${w.wonders.includes(t.id)?' · построено':''}</button></div>`).join('')}
 <div class="small">Технологии учёных: ${w.techs.join(', ')||'пока нет — развивай образование и фирмы'}.</div>`);
}
function openBlocsPanel(){
 const p=player(),w=w3c(p);
 const all=[...BLOCS,...W3.customBlocs];
 showPanel('🤝 Блоки и союзы',`
 <p class="small">Блоки дают коллективную оборону: напали на союзника — остальные могут вступить в войну. Саммиты улучшают отношения.</p>
 ${all.map(b=>{const ms=blocMembers(b),mine=w.blocs.includes(b.id);
  return `<div class="card"><b>${b.icon} ${b.name}</b> · стран: ${ms.length}<br>
  <span class="small">${ms.slice(0,18).map(m=>C[m].flag+' '+C[m].name).join(', ')}${ms.length>18?'…':''}</span>
  <div class="row">${mine?`<button class="danger" onclick="w3Action({kind:'blocLeave',bloc:'${b.id}'});openBlocsPanel()">🚪 Выйти из блока</button>`
   :`<button class="good" onclick="w3Action({kind:'blocJoin',bloc:'${b.id}'});openBlocsPanel()">🤝 Вступить</button>`}</div></div>`}).join('')}
 <h3>🌐 Создать свой блок 💰100</h3>
 <div class="row"><input id="blocName" placeholder="Название блока" style="flex:1" maxlength="30">
 <button onclick="w3Action({kind:'blocCreate',name:document.getElementById('blocName').value||'Мой блок'});openBlocsPanel()">Создать</button></div>`);
}
function openTechPanel(){
 const p=player(),w=w3c(p);
 showPanel('🔬 Наука, космос и секретные программы',`
 <p>🔬 Учёные: <b>${w.sci}</b> · исследований: <b>${Math.round(w.research)}</b> · технологии: ${w.techs.join(', ')||'—'}</p>
 <h3>🚀 Космос: этап ${w.space}/3 · спутников: ${w.sats.length}</h3>
 <div class="row"><button onclick="w3Action({kind:'spaceStage'});openTechPanel()">🚀 Космическая программа (след. этап)</button></div>
 <div class="row"><button onclick="w3Action({kind:'satellite',sat:'recon'});openTechPanel()">🛰️ Спутник разведки</button>
 <button onclick="w3Action({kind:'satellite',sat:'comms'});openTechPanel()">📡 Спутник связи</button>
 <button onclick="w3Action({kind:'satellite',sat:'military'});openTechPanel()">🎯 Военный спутник</button></div>
 <h3>🧪 Биопрограмма: этап ${w.bio}/3 · вакцина: ${w.vaccine}</h3>
 <div class="row"><button onclick="w3Action({kind:'bioStage'});openTechPanel()">🧪 Развивать биопрограмму</button>
 <button onclick="w3Action({kind:'vaccine'});openTechPanel()">💉 Вакцина 💰120</button></div>
 <div class="small">Применение биооружия: выбери вражеский город на карте → кнопка «🦠 Эпидемия» в карточке города (нужен этап 2+). Эпидемия распространяется по торговым путям, мир осудит.</div>
 ${magicOn?`<h3>✨ Магия: мана ${Math.round(w.mana)}</h3>
 <div class="row"><button onclick="w3Action({kind:'spell',spell:'harvest'});openTechPanel()">🌾 Благословение урожая ✨20</button></div>
 <div class="small">Заклинания по городам — в карточке выбранного города. В бою маги и заклинания — кнопка ✨ в шапке боя.</div>`:'<p class="small">✨ Магия выключена в настройках.</p>'}`);
}
function openAirPanel(){
 const p=player(),w=w3c(p);
 showPanel('🛸 Дроны, авиация и десант',`
 <p>🛸 Дронов: <b>${w.drones}</b> · ✈️ самолётов: <b>${w.planes}</b> · 🎯 ПВО: <b>${w.aa}</b></p>
 <div class="row"><button onclick="w3Action({kind:'droneBuy'});openAirPanel()">🛸 +3 дрона 💰35</button>
 <button onclick="w3Action({kind:'planeBuy'});openAirPanel()">✈️ +2 самолёта 💰90</button>
 <button onclick="w3Action({kind:'aaBuy'});openAirPanel()">🎯 ПВО 💰45</button></div>
 <div class="row"><span>Город:</span><select id="airCity" style="flex:1">${cityOptions(p,selSettle)}</select></div>
 <div class="row"><button onclick="w3Action({kind:'airfield',city:+document.getElementById('airCity').value});openAirPanel()">🛫 Аэродром 💰70</button>
 <button onclick="w3Action({kind:'station',city:+document.getElementById('airCity').value});openAirPanel()">🚉 Вокзал/ЖД 💰50</button></div>
 <div class="small">Удар дроном и авиадесант: выбери вражеский город на карте — в его карточке появятся кнопки. Для десанта нужен аэродром и самолёт в своём городе рядом. Перемещение войск между своими городами: выбери свой город → «🚂 Перебросить войска» → свой город назначения; по железной дороге быстрее, колонна видна на карте.</div>`);
}
/* карточка города: дополнительные кнопки v3 */
const _renderSelCard=renderSelCard;
renderSelCard=function(){
 _renderSelCard();
 const i=selSettle;if(i<0||!W3)return;
 const p=player(),st=S[i],w=w3c(p),city=W3.cities[i];
 let extra='<div class="card"><h3 style="margin-top:0">🌍 МИРОФРОНТ</h3>';
 extra+=`<div class="small">${isPort(i)?'⚓ Порт · ':''}${city.airfield?'🛫 аэродром '+city.airfield+' · ':''}${city.station?'🚉 вокзал '+city.station+' · ':''}🏠 домов ${city.housing}${city.epidemic?' · 🦠 эпидемия!':''}${city.company?' · 🏢 '+(COMPANIES.find(t=>t.id===city.company)||{}).name:''}${city.wonder?' · '+(WONDERS.find(t=>t.id===city.wonder)||{}).name:''}</div>`;
 if(st.owner===NEUTRAL){
  extra+=`<div class="row"><button class="good" onclick="w3Action({kind:'occupy',city:${i}});renderSelCard()">🏚️ Занять серый город войсками</button></div>`;
 }
 if(st.owner===p){
  extra+=`<div class="row"><button onclick="moveFrom=${i};hint('🚂 Теперь нажми на свой город назначения')">🚂 Перебросить войска…</button>
  <button onclick="w3Action({kind:'housing',city:${i}});renderSelCard()">🏠 Дома 💰45</button></div>
  <div class="row"><button onclick="w3Action({kind:'airfield',city:${i}});renderSelCard()">🛫 Аэродром</button>
  <button onclick="w3Action({kind:'station',city:${i}});renderSelCard()">🚉 Вокзал</button></div>`;
  if(st.nuked)extra+=`<div class="row"><button onclick="w3Action({kind:'decon',city:${i}});renderSelCard()">🧹 Дезактивация 💰60 (осталось ${city.decon})</button></div>`;
  if(magicOn)extra+=`<div class="row"><button onclick="w3Action({kind:'spell',spell:'shield',city:${i}});renderSelCard()">✨ Магический щит ✨25</button></div>`;
 }else if(st.owner!==NEUTRAL){
  extra+=`<div class="row"><button class="danger" onclick="w3Action({kind:'droneStrike',city:${i}});renderSelCard()" ${w.drones<1?'disabled':''}>🛸 Удар дроном (${w.drones})</button>
  <button class="danger" onclick="paraUI(${i})">🪂 Авиадесант сюда</button></div>`;
  if(w.bio>=2)extra+=`<div class="row"><button class="danger" onclick="if(confirm('Выпустить эпидемию в ${SETTLEMENTS[i][S_NAME]}? Мир осудит.')){w3Action({kind:'bioRelease',city:${i}});renderSelCard()}">🦠 Эпидемия (биооружие)</button></div>`;
  if(magicOn)extra+=`<div class="row"><button onclick="w3Action({kind:'spell',spell:'storm',city:${i}});renderSelCard()">🌩✨ Буря ✨30</button>
  <button onclick="w3Action({kind:'spell',spell:'quake',city:${i}});renderSelCard()">🌋✨ Землетрясение ✨45</button></div>`;
  extra+=`<div class="row"><button onclick="w3Action({kind:'cyber',target:${st.owner}});renderSelCard()">💻 Кибератака на ${C[st.owner].name} 💰70</button></div>`;
 }
 extra+='</div>';
 $('selCard').innerHTML+=extra;
};
function paraUI(city){
 const p=player();
 const from=ownCities(p).filter(i=>W3.cities[i].airfield&&S[i].gar>=2)
  .sort((a,b)=>settleDist(a,city)-settleDist(b,city))[0];
 if(from===undefined){hint('Нужен свой город с аэродромом и гарнизоном 2+');return}
 w3Action({kind:'para',from,city});renderSelCard();
}
const _selectSettleW3=selectSettle;
selectSettle=function(i){
 if(moveFrom>=0&&i!==moveFrom&&S[i].owner===player()){
  const from=moveFrom;moveFrom=-1;
  w3Action({kind:'moveArmy',from,to:i});_selectSettleW3(i);return;
 }
 moveFrom=-1;_selectSettleW3(i);
};

