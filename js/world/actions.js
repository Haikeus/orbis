'use strict';
/* --- действия v3 (host authoritative) --- */
function w3Action(action){
 const p=player();
 if(mode==='online'&&!NET.isHost){NET.sendAction({kind:'w3',action});hint('Приказ отправлен хозяину комнаты…');return true}
 const ok=applyW3(p,action);
 if(ok===true||(ok&&typeof ok==='object')){paintMap();updateTop();if(mode==='online')NET.broadcastSnapshot()}
 else if(typeof ok==='string')hint(ok);
 return ok;
}
function spend(ci,cost){const c=C[ci];for(const k in cost)if((c[k]||0)<cost[k])return false;
 for(const k in cost)c[k]-=cost[k];return true}
function applyW3(ci,a){
 const c=C[ci],w=w3c(ci);if(!w)return 'Нет данных страны';
 switch(a.kind){
  case 'social':w.social=clamp(a.value,0,100);log(`🏛 ${c.name}: соцвыплаты и пособия — уровень ${w.social}.`,isHumanCountry(ci));return true;
  case 'tax':w.tax=clamp(a.value,0,45);return true;
  case 'edu':if(!spend(ci,{money:60}))return 'Нужно 💰60';w.edu=clamp(w.edu+4,0,100);w.sci+=2;log(`🎓 ${c.name}: вложились в обучение людей. Образование ${w.edu}.`,isHumanCountry(ci));return true;
  case 'housing':{const i=a.city;if(S[i].owner!==ci)return 'Не твой город';if(!spend(ci,{money:45,steel:4}))return 'Нужно 💰45 🏭4';
   W3.cities[i].housing++;S[i].popMod=(S[i].popMod||0)+8;c.man+=3;log(`🏠 ${SETTLEMENTS[i][S_NAME]}: построены дома, население растёт.`,isHumanCountry(ci));return true}
  case 'company':{const t=COMPANIES.find(x=>x.id===a.company);const i=a.city;
   if(!t||S[i].owner!==ci)return 'Выбери свой город';
   if(w.companies.some(x=>x.id===t.id))return 'Такая фирма уже есть в стране';
   if(!spend(ci,{money:t.cost}))return 'Нужно 💰'+t.cost;
   w.companies.push({id:t.id,city:i,branches:0});W3.cities[i].company=t.id;
   log(`🏢 ${t.name}: штаб-квартира открыта в ${SETTLEMENTS[i][S_NAME]}!`,true);return true}
  case 'branch':{const comp=w.companies.find(x=>x.id===a.company);if(!comp)return 'Нет фирмы';
   if(!spend(ci,{money:80}))return 'Нужно 💰80';comp.branches++;log(`🏢 Филиал открыт, всего филиалов: ${comp.branches}.`,isHumanCountry(ci));return true}
  case 'airfield':{const i=a.city;if(S[i].owner!==ci)return 'Не твой город';if(!spend(ci,{money:70,steel:8}))return 'Нужно 💰70 🏭8';
   W3.cities[i].airfield++;log(`🛫 Аэродром в ${SETTLEMENTS[i][S_NAME]} (уровень ${W3.cities[i].airfield}).`,isHumanCountry(ci));return true}
  case 'station':{const i=a.city;if(S[i].owner!==ci)return 'Не твой город';if(!spend(ci,{money:50,steel:10}))return 'Нужно 💰50 🏭10';
   W3.cities[i].station++;W3.rails.push({a:i,b:nearestOwnCity(i,ci),built:1});log(`🚉 Вокзал и железная дорога: ${SETTLEMENTS[i][S_NAME]}.`,isHumanCountry(ci));return true}
  case 'droneBuy':if(!spend(ci,{money:35,oil:3}))return 'Нужно 💰35 🛢3';w.drones+=3;log(`🛸 ${c.name}: +3 ударных дрона (всего ${w.drones}).`,isHumanCountry(ci));return true;
  case 'aaBuy':if(!spend(ci,{money:45,steel:6}))return 'Нужно 💰45 🏭6';w.aa++;log(`🎯 ПВО страны усилена до ${w.aa}.`,isHumanCountry(ci));return true;
  case 'planeBuy':if(!spend(ci,{money:90,oil:8}))return 'Нужно 💰90 🛢8';w.planes+=2;log(`✈️ ${c.name}: +2 самолёта (всего ${w.planes}).`,isHumanCountry(ci));return true;
  case 'droneStrike':return droneStrike(ci,a.city);
  case 'para':return paratroop(ci,a.from,a.city,a.force);
  case 'moveArmy':return moveArmy(ci,a.from,a.to,a.n);
  case 'satellite':return launchSatellite(ci,a.sat);
  case 'spaceStage':{const cost=[150,250,400][w.space];if(w.space>=3)return 'Космическая программа завершена';
   if(!spend(ci,{money:cost,steel:20}))return `Нужно 💰${cost} 🏭20`;w.space++;
   log(`🚀 ${c.name}: космическая программа, этап ${w.space}/3.`,true);return true}
  case 'bioStage':{const cost=[180,280,420][w.bio];if(w.bio>=3)return 'Программа завершена';
   if(!spend(ci,{money:cost}))return 'Нужно 💰'+cost;w.bio++;log(`🧪 ${c.name} развивает секретную биопрограмму (${w.bio}/3).`,isHumanCountry(ci));return true}
  case 'bioRelease':return bioRelease(ci,a.city);
  case 'vaccine':if(!spend(ci,{money:120}))return 'Нужно 💰120';w.vaccine++;log(`💉 ${c.name}: вакцина и медицина усилены (${w.vaccine}).`,true);return true;
  case 'blocJoin':{if(w.blocs.includes(a.bloc))return 'Уже в блоке';
   const bloc=[...BLOCS,...W3.customBlocs].find(b=>b.id===a.bloc);if(!bloc)return 'Нет блока';
   w.blocs.push(a.bloc);for(const m of blocMembers(bloc))if(m!==ci)addRel(ci,m,18);
   log(`🤝 ${c.flag} ${c.name} вступает в ${bloc.icon} ${bloc.name}!`,true);return true}
  case 'blocLeave':w.blocs=w.blocs.filter(b=>b!==a.bloc);log(`🚪 ${c.name} выходит из блока.`,true);return true;
  case 'blocCreate':{if(!spend(ci,{money:100}))return 'Нужно 💰100';
   const id='custom'+Date.now().toString(36);
   W3.customBlocs.push({id,name:a.name||'Мой блок',icon:'🌐',color:'#8a6d3b',members:[c.code]});
   w.blocs.push(id);log(`🌐 Создан новый блок «${a.name}»!`,true);return true}
  case 'wonder':{const t=WONDERS.find(x=>x.id===a.wonder);const i=a.city;
   if(!t||S[i].owner!==ci)return 'Выбери свой город';if(w.wonders.includes(t.id))return 'Уже построено';
   if(!spend(ci,{money:t.cost,steel:25}))return `Нужно 💰${t.cost} 🏭25`;
   w.wonders.push(t.id);W3.cities[i].wonder=t.id;log(`🏛 ${t.name} построено в ${SETTLEMENTS[i][S_NAME]}!`,true);return true}
  case 'occupy':return occupyRuins(ci,a.city,a.from);
  case 'decon':{const i=a.city;if(!spend(ci,{money:60}))return 'Нужно 💰60';
   W3.cities[i].decon=Math.max(0,(W3.cities[i].decon||0)-1);
   if(W3.cities[i].decon===0){S[i].nuked=false;log(`🧹 ${SETTLEMENTS[i][S_NAME]}: радиация очищена, город можно отстраивать!`,true)}
   return true}
  case 'spell':return castStrategicSpell(ci,a.spell,a.city);
  case 'cyber':{const t=a.target;if(!spend(ci,{money:70}))return 'Нужно 💰70';
   const steal=Math.min(C[t].money,40+Math.round(Math.random()*70));C[t].money-=steal;c.money+=steal;addRel(ci,t,-25);
   log(`💻 Кибератака: ${c.name} украл 💰${steal} у ${C[t].name}.`,true);return true}
 }
 return 'Неизвестное действие';
}
function nearestOwnCity(i,ci){let best=i,bd=1e18;S.forEach((s,j)=>{if(j!==i&&s.owner===ci){const d=settleDist(i,j);if(d<bd){bd=d;best=j}}});return best}
function blocMembers(bloc){return bloc.members.map(code=>countryByCode(code)).filter(x=>x>=0)}
function moveArmy(ci,from,to,n){
 if(S[from].owner!==ci||S[to].owner!==ci)return 'Перемещать войска можно между своими городами';
 n=clamp(n||Math.max(1,S[from].gar-1),1,S[from].gar-1);if(n<1)return 'В городе должна остаться хотя бы 1 дивизия';
 const rail=W3.rails.some(r=>r.built&&!(r.disabledUntil>turn)&&((r.a===from&&r.b===to)||(r.a===to&&r.b===from)))||(W3.cities[from].station&&W3.cities[to].station);
 const dist=settleDist(from,to),turns=Math.max(1,Math.round(dist/(rail?520:260)));
 S[from].gar-=n;
 W3.armies.push({id:W3.nextArmyId++,owner:ci,from,to,n,t:0,turns,rail});
 log(`${rail?'🚂 Поезд':'🪖 Колонна'}: ${n} дивизий ${SETTLEMENTS[from][S_NAME]} → ${SETTLEMENTS[to][S_NAME]} (${turns} ход.).`,isHumanCountry(ci));
 return true;
}
function droneStrike(ci,city){
 const w=w3c(ci);if(w.drones<1)return 'Нет дронов — купи в панели «Дроны и авиация»';
 if(S[city].owner===ci)return 'По своим не бьём';
 w.drones--;
 const def=S[city].owner,aa=w3c(def)?w3c(def).aa:0;
 if(Math.random()<aa*0.14){log(`🎯 ПВО ${C[def].name} сбила дрон над ${SETTLEMENTS[city][S_NAME]}!`,true);return true}
 const loss=Math.min(S[city].gar,1+Math.floor(Math.random()*3));S[city].gar-=loss;
 log(`🛸💥 Удар дрона по ${SETTLEMENTS[city][S_NAME]}: гарнизон −${loss}.`,true);
 beep(900,0.12,'square',0.04);
 if(!atWar(ci,def))declareWar(ci,def);
 return true;
}
function paratroop(ci,from,city,force){
 const w=w3c(ci);
 if(!W3.cities[from].airfield)return 'Нужен аэродром в городе отправления';
 if(w.planes<1)return 'Нет самолётов — купи в панели «Дроны и авиация»';
 if(S[from].owner!==ci)return 'Не твой город';
 force=clamp(force||Math.max(1,S[from].gar-1),1,S[from].gar-1);if(force<1)return 'Мало войск';
 if(settleDist(from,city)>900)return 'Слишком далеко для десанта';
 S[from].gar-=force;w.planes=Math.max(0,w.planes-1);
 W3.planesFly.push({from,to:city,t:0,owner:ci,kind:'para'});
 const def=S[city].owner;
 log(`🪂 Авиадесант: ${force} дивизий из ${SETTLEMENTS[from][S_NAME]} высаживаются в ${SETTLEMENTS[city][S_NAME]}!`,true);
 if(def===NEUTRAL){S[city].owner=ci;S[city].gar=force;S[city].homeOwner=ci;updateRegionOwners();paintMap();return true}
 if(!atWar(ci,def))declareWar(ci,def);
 if(isHumanCountry(ci)&&!isHumanCountry(def)){
  launchOffensive(from,city,force,{human:true,para:true});
 }else{
  const res=autoResolveBattle(force,C[ci].tier,S[city].gar,C[def].tier,S[city].fort,SETTLEMENTS[city][S_TYPE]);
  applyBattleResult(from,city,ci,force,{win:res.win,atkSurvivors:force-res.atkLoss,defSurvivors:S[city].gar-res.defLoss});
 }
 return true;
}
function launchSatellite(ci,kind){
 const w=w3c(ci);
 if(w.space<1)return 'Сначала космическая программа (этап 1) в панели «Наука и космос»';
 const cost=w.wonders.includes('spaceport')?90:140;
 if(!spend(ci,{money:cost,steel:10}))return `Нужно 💰${cost} 🏭10`;
 w.sats.push({kind:kind||'recon',t:Math.random()});
 if(kind==='recon'){for(let x=0;x<C.length;x++)intelUntil[x]=turn+10;log(`🛰️ ${C[ci].name} запустил спутник разведки — гарнизоны мира видны 10 ходов.`,true)}
 else if(kind==='comms')log(`🛰️ ${C[ci].name} запустил спутник связи — торговля и доход растут.`,true);
 else log(`🛰️ ${C[ci].name} запустил военный спутник.`,true);
 return true;
}
function bioRelease(ci,city){
 const w=w3c(ci);if(w.bio<2)return 'Нужна биопрограмма этапа 2+';
 if(S[city].owner===ci)return 'По своим не применяем';
 W3.cities[city].epidemic=3;W3.epidemics.push({city,turns:4,from:ci});
 log(`🦠 В ${SETTLEMENTS[city][S_NAME]} вспыхнула эпидемия! Карантин, потери населения и гарнизона.`,true);
 for(let x=0;x<C.length;x++)if(x!==ci)addRel(ci,x,-30);
 return true;
}
function occupyRuins(ci,city,from){
 if(S[city].owner!==NEUTRAL)return 'Город не нейтральный';
 from=from!==undefined&&from>=0?from:nearestOwnGarrison(city,ci,100000);
 if(from<0||S[from].gar<2)return 'Нужен свой гарнизон рядом';
 const n=Math.max(1,Math.floor(S[from].gar/2));S[from].gar-=n;
 S[city].owner=ci;S[city].gar=n;S[city].homeOwner=ci;S[city].resist=20;
 updateRegionOwners();paintMap();
 log(`🏚️➡️🏙 ${C[ci].name} занял серые руины ${SETTLEMENTS[city][S_NAME]}. Теперь нужна дезактивация и отстройка.`,true);
 return true;
}
function castStrategicSpell(ci,spell,city){
 if(!magicOn)return 'Магия выключена в настройках';
 const w=w3c(ci);
 const costs={storm:30,harvest:20,shield:25,quake:45};
 if(w.mana<(costs[spell]||20))return 'Не хватает маны ✨';
 w.mana-=costs[spell]||20;
 if(spell==='storm'){S[city].gar=Math.max(0,S[city].gar-2);log(`🌩✨ Магическая буря над ${SETTLEMENTS[city][S_NAME]}: гарнизон −2.`,true)}
 else if(spell==='harvest'){C[ci].food+=40;log(`🌾✨ Благословение урожая: +40 еды.`,true)}
 else if(spell==='shield'){S[city].fort=Math.min(3,S[city].fort+1);log(`🛡️✨ Магический щит над ${SETTLEMENTS[city][S_NAME]}.`,true)}
 else if(spell==='quake'){S[city].gar=Math.max(0,S[city].gar-3);S[city].fort=Math.max(0,S[city].fort-1);log(`🌋✨ Землетрясение в ${SETTLEMENTS[city][S_NAME]}!`,true)}
 return true;
}

