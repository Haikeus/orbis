'use strict';
/* ===== стартовый экран ===== */
let pickedCountries=[];
function buildCountryGrid(el,onPick){
 el.innerHTML='';
 COUNTRIES.forEach((c,i)=>{
  const b=document.createElement('button');
  b.innerHTML=`${c[2]} <b>${c[1]}</b><br><span class="small">нас. ${c[4]} млн · сила ${'★'.repeat(c[5])||'·'}</span>`;
  b.onclick=()=>onPick(i,b);
  el.appendChild(b);
 });
}
buildCountryGrid($('countryGrid'),(i,b)=>{
 if(mode==='solo'){
  pickedCountries=[i];
  [...$('countryGrid').children].forEach(x=>x.classList.remove('sel'));
  b.classList.add('sel');
 }else{ // hotseat: по очереди
  const at=pickedCountries.indexOf(i);
  if(at>=0){pickedCountries.splice(at,1);b.classList.remove('sel');b.innerHTML=b.innerHTML.replace(/👤 Игрок \d+<br>/,'')}
  else{
   pickedCountries.push(i);b.classList.add('sel');
   b.innerHTML=`👤 Игрок ${pickedCountries.length}<br>`+b.innerHTML;
  }
 }
});
document.querySelectorAll('#modeTabs button').forEach(b=>{
 b.onclick=()=>{
  document.querySelectorAll('#modeTabs button').forEach(x=>x.classList.remove('sel'));
  b.classList.add('sel');mode=b.dataset.mode;pickedCountries=[];
  [...$('countryGrid').children].forEach(x=>{x.classList.remove('sel')});
  buildCountryGrid($('countryGrid'),$('countryGrid')._pick||(()=>{}));
  location.hash='';
  $('soloBox').style.display=mode==='online'?'none':'';
  $('onlineBox').style.display=mode==='online'?'':'none';
  $('hotseatInfo').style.display=mode==='hotseat'?'':'none';
  if(mode!=='online')initStartGrid();
 };
});
function initStartGrid(){
 buildCountryGrid($('countryGrid'),(i,b)=>{
  if(mode==='solo'){
   pickedCountries=[i];
   [...$('countryGrid').children].forEach(x=>x.classList.remove('sel'));
   b.classList.add('sel');
  }else{
   const at=pickedCountries.indexOf(i);
   if(at>=0){pickedCountries.splice(at,1);initStartGrid();
     pickedCountries.forEach((ci,k)=>{const btn=$('countryGrid').children[ci];
       btn.classList.add('sel');btn.innerHTML=`👤 Игрок ${k+1}<br>`+btn.innerHTML});
   }else{
    pickedCountries.push(i);b.classList.add('sel');
    b.innerHTML=`👤 Игрок ${pickedCountries.length}<br>`+b.innerHTML;
   }
  }
 });
}
initStartGrid();
try{
 const sv=localStorage.getItem('europeFrontSave');
 if(sv)$('btnContinue').style.display='';
 $('btnContinue').onclick=()=>{restore(JSON.parse(sv));
   frameCountry(player());
   hint('▶ Игра продолжена. Ход '+turn+'.')};
}catch(e){}
$('btnStart').onclick=()=>{
 if(mode==='solo'&&pickedCountries.length!==1){hint('Выбери страну');alert('Сначала нажми на страну, за которую играешь.');return}
 if(mode==='hotseat'&&pickedCountries.length<2){alert('Для игры вдвоём выбери минимум 2 страны (по очереди).');return}
 difficulty=+$('diffSel').value;scenario=$('scenarioSel').value;nukesEnabled=$('nukesChk').checked;
 humans=pickedCountries.map((ci,k)=>({name:mode==='hotseat'?('Игрок '+(k+1)):'Ты',country:ci}));
 curHuman=0;initState();started=true;
 $('startOverlay').style.display='none';
 buildMap();renderSelCardReset();
 frameCountry(player());
 log(`⚔️ ${C[player()].flag} ${C[player()].name} вступает в борьбу за Европу. Цель: 35% населённых пунктов или 15 столиц.`,true);
 hint('Выбери свой город с гарнизоном → «Наступление» → вражеский город рядом. Сначала объяви войну соседу!');
 autosave();
};

