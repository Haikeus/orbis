'use strict';
/* --- цель победы, сеть, старт, проводка --- */
const _checkEnd=checkEnd;
checkEnd=function(){
 if(mapMode!=='world')return _checkEnd();
 if(gameOver||!started)return;
 for(const h of humans){
  const mine=countrySettlements(h.country).length;
  const caps=S.filter((s,i)=>s.owner===h.country&&SETTLEMENTS[i][S_TYPE]===3).length;
  if(mine/S.length>=0.25||caps>=25){
   gameOver=true;
   showPanel('🏆 Победа!',`<p><b>${h.name}</b> (${C[h.country].flag} ${C[h.country].name}) стал властью планеты за ${turn} ходов: ${mine} населённых пунктов и ${caps} столиц.</p><div class="row"><button class="primary" onclick="location.reload()">Новая игра</button></div>`);
   return;
  }
 }
 if(!humans.some(h=>countrySettlements(h.country).length>0)){
  gameOver=true;
  showPanel('💀 Поражение','<p>Все твои города захвачены. Но планета большая — попробуй за другую страну.</p><div class="row"><button class="primary" onclick="location.reload()">Новая игра</button></div>');
 }
};
const _updateTop=updateTop;
updateTop=function(){
 _updateTop();
 const el=$('goalBox');
 if(el&&mapMode==='world'&&C.length){
  const p=player(),mine=countrySettlements(p).length;
  const caps=S.filter((s,i)=>SETTLEMENTS[i][S_TYPE]===3&&s.owner===p).length;
  el.innerHTML=`Цель: 25% пунктов мира или 25 столиц.<br>У тебя: <b>${mine}</b> из ${S.length} (${(mine/S.length*100).toFixed(1)}%), столиц: <b>${caps}</b>.`;
 }
};
const _netApply=NET.applyAction;
NET.applyAction=function(playerIdx,action){
 if(action&&action.kind==='w3'){
  const ci=NET.players[playerIdx]?NET.players[playerIdx].country:player();
  applyW3(ci,action.action);paintMap();NET.broadcastSnapshot();return;
 }
 _netApply.call(NET,playerIdx,action);
};
function wireW3(){
 const on=(id,fn)=>{const el=$(id);if(el)el.onclick=fn};
 on('btnSociety',openSocietyPanel);on('btnBlocs',openBlocsPanel);
 on('btnTech',openTechPanel);on('btnAirPanel',openAirPanel);
 on('btnSaves',openSavesPanel);on('btnSettings2',openSettingsPanel);
 on('btnSettings',openSettingsPanel);
 const bm=$('btnMusic');
 if(bm)bm.onclick=()=>{
  if(window.MusicEngine){MusicEngine.toggle();musicOn=MusicEngine.isOn?MusicEngine.isOn():MusicEngine.enabled;
   bm.textContent=musicOn?'🎵':'🔇';
   try{localStorage.setItem('ef_music',musicOn?'1':'0')}catch(e){}}
  else toggleMusic();
 };
 // тема музыки: бой/карта/меню
 setInterval(()=>{
  if(!window.MusicEngine)return;
  const theme=($('battleOverlay')&&$('battleOverlay').style.display!=='none'&&$('battleOverlay').style.display!=='')?'battle'
   :(started?'map':'menu');
  if(MusicEngine.theme!==theme&&MusicEngine.setTheme)MusicEngine.setTheme(theme);
 },1500);
 injectBattleButtons();
 applyAds();
 // язык из памяти
 const lang=localStorage.getItem('mf_lang')||'en';
 const sel=$('langSel');if(sel){sel.value=lang;sel.onchange=()=>setLangUI(sel.value)}
 if(typeof setLang==='function')setLang(lang);
 magicOn=localStorage.getItem('mf_magic')!=='0';
 const mg=$('magicChk');if(mg){mg.checked=magicOn;
  mg.onchange=()=>{magicOn=mg.checked;try{localStorage.setItem('mf_magic',magicOn?'1':'0')}catch(e){}}}
 // выбор карты на старте
 const mapSel=$('mapSel');
 if(mapSel){mapSel.value=mapMode;
  mapSel.onchange=()=>{
   setDataset(mapSel.value);
   const sc=$('scenarioSel');
   if(sc){sc.disabled=mapMode==='world';if(mapMode==='world')sc.value='2026'}
   pickedCountries=[pickDefaultCountry()];initStartGrid();
   const btn=$('countryGrid').children[pickedCountries[0]];if(btn)btn.classList.add('sel');
   humans=[{name:'Ты',country:pickedCountries[0]}];curHuman=0;initState();buildMap();
  };
 }
}
function pickDefaultCountry(){
 const ua=COUNTRIES.findIndex(c=>c[0]==='UKR');
 return ua>=0?ua:0;
}
/* старт: мир по умолчанию, Украина выбрана, карта видна за меню */
document.addEventListener('DOMContentLoaded',()=>{
 setDataset('world');
 pickedCountries=[pickDefaultCountry()];
 initStartGrid();
 const btn=$('countryGrid').children[pickedCountries[0]];if(btn)btn.classList.add('sel');
 humans=[{name:'Ты',country:pickedCountries[0]}];curHuman=0;
 initState();buildMap();
 wireW3();
});
window.W3API={setDataset,openSocietyPanel,openBlocsPanel,openTechPanel,openAirPanel,openSavesPanel,
 openSettingsPanel,applyW3,w3Action,castBattleSpell,saveSlot,loadSlot,exportSave,importSave,
 adminTap,adminGate,applyAds,testBannerUI,hashPin,get W3(){return W3},get mapMode(){return mapMode}};

