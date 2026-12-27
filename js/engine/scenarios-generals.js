'use strict';
/* ===== v2.0: сценарии, флот, генералы, шпионы, города, погода, ракеты, миссии, музыка ===== */
let scenario='2026',nukesEnabled=true,fleets=[],generals=[],missions=[],spyReady={},intelUntil={},nextFleetId=1,nextGeneralId=1;
const codeIdx=code=>COUNTRIES.findIndex(c=>c[0]===code);
const CRIMEA_NAMES=['Симферополь','Севастополь','Ялта','Керчь','Евпатория','Феодосия','Джанкой','Алушта'];
function seasonOfTurn(t){const m=((t||turn)-1)%12;return m===11||m<=1?'winter':m<=4?'spring':m<=7?'summer':'autumn'}
const SEASON_RU={winter:'❄️ Зима',spring:'🌧 Весна (распутица)',summer:'☀️ Лето',autumn:'🍂 Осень'};
function applyScenario(){
 if(scenario==='2026')return;
 const map1939={AUT:'DEU',CZE:'DEU',ALB:'ITA',EST:'RUS',LVA:'RUS',LTU:'RUS',UKR:'RUS',BLR:'RUS',MDA:'RUS'};
 const map1914={IRL:'GBR',HUN:'AUT',CZE:'AUT',SVK:'AUT',SVN:'AUT',HRV:'AUT',BIH:'AUT',UKR:'RUS',BLR:'RUS',EST:'RUS',LVA:'RUS',LTU:'RUS',FIN:'RUS',MDA:'RUS',MNE:'SRB',MKD:'SRB'};
 const map=scenario==='1939'?map1939:map1914;
 SETTLEMENTS.forEach((s,i)=>{
  const orig=COUNTRIES[REGIONS[s[S_REG]][R_CTR]][0];
  let nc=map[orig]||orig;
  if(orig==='POL'){
   if(scenario==='1939'&&s[S_X]>775)nc='RUS';
   if(scenario==='1914')nc=s[S_X]<655?'DEU':(s[S_Y]>500?'AUT':'RUS');
  }
  if(CRIMEA_NAMES.includes(s[S_NAME]))nc='UKR'; // правило игры: Крым — Украина
  S[i].owner=codeIdx(nc);
  const tier=C[S[i].owner].tier;
  S[i].gar=clamp(Math.round(S[i].gar*(0.8+tier*0.16)+(s[S_TYPE]===3?5:0)),1,30);
 });
 const rename=(code,name)=>{const i=codeIdx(code);if(i>=0)C[i].name=name};
 if(scenario==='1939'){rename('RUS','СССР');rename('DEU','Германия');rename('ITA','Италия');rename('GBR','Великобритания')}
 if(scenario==='1914'){rename('RUS','Российская империя');rename('DEU','Германская империя');rename('AUT','Австро-Венгрия');rename('GBR','Британская империя');rename('TUR','Османская империя');rename('FRA','Франция')}
 // выбранная игроком страна всегда играбельна (стилизация)
 for(const h of humans){
  if(!countrySettlements(h.country).length){
   const code=C[h.country].code;
   SETTLEMENTS.forEach((s,i)=>{if(COUNTRIES[REGIONS[s[S_REG]][R_CTR]][0]===code)S[i].owner=h.country});
  }
 }
 // стартовые войны/отношения эпохи (лёгкая стилизация)
 if(scenario==='1914'){
  const ally=(a,b)=>{const x=codeIdx(a),y=codeIdx(b);if(x>=0&&y>=0){allies.add(key2(x,y));addRel(x,y,55)}};
  ally('DEU','AUT');ally('FRA','RUS');ally('FRA','GBR');ally('RUS','SRB');
 }else{
  const x=codeIdx('DEU'),y=codeIdx('ITA');if(x>=0&&y>=0){allies.add(key2(x,y));addRel(x,y,45)}
 }
 updateRegionOwners();
}
function periodUnitNames(){
 if(scenario==='1914'){UTYPES.inf.name='Пехота';UTYPES.tank.name='Броневики';UTYPES.art.name='Полевая артиллерия';UTYPES.at.name='Пулемёты';UTYPES.rec.name='Кавалерия'}
 else if(scenario==='1939'){UTYPES.inf.name='Пехота';UTYPES.tank.name='Танки';UTYPES.art.name='Артиллерия';UTYPES.at.name='ПТО';UTYPES.rec.name='Мотопехота'}
 else{UTYPES.inf.name='Пехота';UTYPES.tank.name='Танки';UTYPES.art.name='Артиллерия';UTYPES.at.name='ПТО';UTYPES.rec.name='Разведка'}
}
/* --- генералы --- */
const GEN_NAMES={
 UKR:['Богдан Хмельницький','Іван Сірко','Петро Сагайдачний','Олександр Удовиченко','Михайло Омелянович-Павленко'],
 RUS:['Александр Суворов','Михаил Кутузов','Георгий Жуков','Константин Рокоссовский','Иван Конев'],
 FRA:['Наполеон Бонапарт','Фердинанд Фош','Шарль де Голль','Анри Гуро','Филипп Леклерк'],
 DEU:['Эрвин Роммель','Хайнц Гудериан','Эрих фон Манштейн','Фридрих Великий','Гельмут фон Мольтке'],
 GBR:['Бернард Монтгомери','Артур Уэлсли','Дуглас Хейг','Гарольд Александер','Джон Черчилль'],
 USA:['Джордж Паттон','Дуайт Эйзенхауэр','Омар Брэдли','Улисс Грант','Роберт Ли'],
 POL:['Юзеф Пилсудский','Владислав Сикорский','Станислав Мачек','Тадеуш Костюшко','Ян Собеский'],
 ITA:['Джузеппе Гарибальди','Джованни Мессе','Армандо Диас','Луиджи Кадорна','Этторе Бастико'],
 ESP:['Франсиско Франко','Хосе Миаха','Висенте Рохо','Агустин Муньос','Хуан Модесто'],
 TUR:['Мустафа Кемаль','Исмет Инёню','Февзи Чакмак','Энвер-паша','Осман Нури'],
};
const GEN_GENERIC=['Александр Орлов','Виктор Соколов','Николай Волков','Пётр Лебедев','Иван Морозов','Сергей Коваль','Дмитрий Шевченко','Андрей Бондарь','Михаил Гончар','Олег Ткаченко'];
const SKILLS={march:{icon:'🥾',name:'Быстрый марш',desc:'+1 ход отрядам в бою'},artillery:{icon:'💥',name:'Артиллерист',desc:'+25% урона артиллерии'},defense:{icon:'🧱',name:'Оборона городов',desc:'+защита в городе'},logistics:{icon:'🎒',name:'Логистика',desc:'меньше потери и снабжение'},charisma:{icon:'⭐',name:'Харизма',desc:'дешевле набор дивизий рядом'}};
function makeGeneral(owner,city){
 const code=C[owner].code,pool=GEN_NAMES[code]||GEN_GENERIC;
 const used=new Set(generals.filter(g=>g.owner===owner).map(g=>g.name));
 const name=pool.find(n=>!used.has(n))||pool[Math.floor(Math.random()*pool.length)]+' '+(generals.length+1);
 const skills=Object.keys(SKILLS);
 return {id:nextGeneralId++,owner,name,level:1+Math.floor(Math.random()*3),xp:0,
  skill:skills[Math.floor(Math.random()*skills.length)],city,alive:true,woundedUntil:0};
}
function initGenerals(){
 generals=[];nextGeneralId=1;
 for(let ci=0;ci<C.length;ci++){
  if(C[ci].tier>=3&&countrySettlements(ci).length){
   const cap=S.map((s,i)=>i).filter(i=>S[i].owner===ci).sort((a,b)=>SETTLEMENTS[b][S_TYPE]-SETTLEMENTS[a][S_TYPE])[0];
   generals.push(makeGeneral(ci,cap));
  }
 }
}
function generalAt(city,owner){
 return generals.find(g=>g.alive&&g.owner===owner&&g.city===city&&turn>=g.woundedUntil)||null;
}
function bestGeneral(owner){return generals.filter(g=>g.alive&&g.owner===owner&&turn>=g.woundedUntil).sort((a,b)=>b.level-a.level)[0]||null}
function generalPortrait(g,size){
 const h=hashStr(g.name),skin=['#e8b88a','#d99e6a','#f0c8a0','#c98a5a'][h%4],
  hair=['#2b2118','#5a4632','#8a8a8a','#1a1a1a','#7a5a34'][(h>>3)%5],
  uni=C[g.owner]?C[g.owner].color:'#445';
 const s=size||54;
 return `<svg width="${s}" height="${s}" viewBox="0 0 54 54" style="border-radius:9px;background:linear-gradient(#2c3c56,#16202f);border:1px solid #b8860b;flex:none">
  <rect x="10" y="38" width="34" height="16" rx="6" fill="${uni}"/>
  <rect x="24" y="38" width="6" height="16" fill="#f0c040"/>
  <circle cx="27" cy="25" r="14" fill="${skin}"/>
  <path d="M14 22a13 10 0 0 1 26 0l-3-8H17z" fill="${hair}"/>
  <rect x="13" y="14" width="28" height="5" rx="2" fill="${uni}"/><rect x="20" y="8" width="14" height="7" rx="2" fill="${uni}"/>
  <circle cx="22" cy="24" r="1.6" fill="#222"/><circle cx="32" cy="24" r="1.6" fill="#222"/>
  <path d="M22 31q5 3 10 0" stroke="#8a5a3a" fill="none" stroke-width="1.6"/>
  ${'★'.repeat(Math.min(5,g.level)).split('').map((st,i)=>`<text x="${8+i*8}" y="52" font-size="8" fill="#ffd76a">★</text>`).join('')}
 </svg>`;
}
function awardGeneralXp(g,amount,won){
 if(!g||!g.alive)return;
 g.xp+=amount;
 while(g.xp>=100){g.xp-=100;g.level++;log(`🎖 Генерал ${g.name} повышен до уровня ${g.level}!`,isHumanCountry(g.owner))}
 if(!won&&Math.random()<0.22){
  if(Math.random()<0.25){g.alive=false;log(`💀 Генерал ${g.name} (${C[g.owner].name}) погиб в бою.`,true)}
  else{g.woundedUntil=turn+2;log(`🩹 Генерал ${g.name} ранен и выбыл на 2 хода.`,isHumanCountry(g.owner))}
 }
}
