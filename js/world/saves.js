'use strict';
/* --- сохранения: слоты, экспорт/импорт, сеть --- */
const _snapshot=snapshot;
snapshot=function(){
 const s=_snapshot();
 s.v=5;s.mapMode=mapMode;s.magicOn=magicOn;s.W3=W3;s.neutral=NEUTRAL;
 return s;
};
const _restore=restore;
restore=function(snap){
 setDataset(snap.mapMode||'europe');
 magicOn=snap.magicOn!==false;
 _restore(snap);
 if(snap.W3){W3=snap.W3;ensureNeutral()}else{initW3();ensureNeutral()}
 buildMap();paintMap();renderSelCardReset();
};
function saveSlots(){try{return JSON.parse(localStorage.getItem('mf_slots')||'{}')}catch(e){return{}}}
function openSavesPanel(){
 const slots=saveSlots();
 showPanel('💾 Сохранения',`
 <p class="small">Слоты сохраняются в этом браузере/приложении. Код экспорта можно отправить другу или сохранить в заметки — по нему игра восстановится на другом устройстве, включая сетевую партию (хозяин комнаты).</p>
 ${[1,2,3].map(n=>`<div class="row"><span style="flex:1">Слот ${n}: ${slots[n]?slots[n].label:'пусто'}</span>
  <button onclick="saveSlot(${n})">💾 Сохранить</button>
  <button ${slots[n]?'':'disabled'} onclick="loadSlot(${n})">▶ Загрузить</button></div>`).join('')}
 <h3>📤 Код сохранения</h3>
 <div class="row"><button onclick="exportSave()">Получить код текущей игры</button></div>
 <textarea id="saveCode" rows="4" style="width:100%" placeholder="Вставь код сохранения сюда"></textarea>
 <div class="row"><button class="good" onclick="importSave()">📥 Восстановить по коду</button></div>
 ${mode==='online'?`<h3>🌐 Сетевая партия</h3><div class="row"><button onclick="saveNetGame()">💾 Сохранить сетевую игру (комната ${NET.code||''})</button></div>
 <div class="small">Потом на главном экране: «Игра по сети» → создать комнату с тем же кодом нельзя автоматически, поэтому хозяин нажимает ниже:</div>
 <div class="row"><button onclick="resumeNetGame()">🌐 Возобновить сохранённую сетевую игру</button></div>`:''}`);
}
function saveSlot(n){
 const slots=saveSlots();
 slots[n]={label:`${C[player()].name}, ход ${turn}, ${mapMode==='world'?'мир':'Европа'}`,snap:snapshot()};
 try{localStorage.setItem('mf_slots',JSON.stringify(slots));hint('💾 Сохранено в слот '+n)}catch(e){hint('Не хватило места в хранилище')}
 openSavesPanel();
}
function loadSlot(n){const slots=saveSlots();if(slots[n]){restore(slots[n].snap);
 $('panelOverlay').style.display='none';frameCountry(player());hint('▶ Игра загружена из слота '+n)}}
function exportSave(){
 const code=btoa(unescape(encodeURIComponent(JSON.stringify(snapshot()))));
 $('saveCode').value=code;$('saveCode').select();
 try{const pr=navigator.clipboard.writeText(code);if(pr&&pr.catch)pr.catch(()=>{});hint('📋 Код скопирован')}catch(e){hint('Код в поле ниже — скопируй вручную')}
}
function importSave(){
 try{const snap=JSON.parse(decodeURIComponent(escape(atob($('saveCode').value.trim()))));
  restore(snap);$('panelOverlay').style.display='none';frameCountry(player());hint('▶ Игра восстановлена по коду');
 }catch(e){hint('Код не читается — проверь, что вставил целиком')}
}
function saveNetGame(){
 try{localStorage.setItem('mf_net_save',JSON.stringify({code:NET.code,players:NET.players,snap:snapshot()}));
  hint('🌐 Сетевая игра сохранена. Код комнаты: '+NET.code)}catch(e){hint('Не удалось сохранить')}
}
async function resumeNetGame(){
 let data;try{data=JSON.parse(localStorage.getItem('mf_net_save'))}catch(e){}
 if(!data){hint('Нет сохранённой сетевой игры');return}
 restore(data.snap);mode='online';
 NET.code=data.code;NET.isHost=true;NET.players=data.players||humans.map(h=>({name:h.name,country:h.country,ready:false}));
 myHumanIdx=0;curHuman=0;
 try{await NET.connectBroker();NET.client.subscribe(NET.topic('up'));NET.client.subscribe(NET.topic('battle'));
  NET.onStatus(true);NET.broadcastSnapshot();
  hint('🌐 Комната '+NET.code+' возобновлена! Друзья входят по тому же коду и тому же имени.');
 }catch(e){hint('🔴 Брокер недоступен — игра загружена локально, попробуй позже')}
 $('panelOverlay').style.display='none';
}
