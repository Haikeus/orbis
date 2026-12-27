'use strict';
/* ===== МИРОФРОНТ v3.1: железные дороги, снабжение, блокады =====
   Сеть: готовые коридоры + строительство между городами и странами.
   Снабжение города = путь к столице/порту по ЖД, дорогам, морю; авиация —
   частичное. Захват узла, диверсия, блокада порта режут поставки. */
(function(){
'use strict';
const L31={
 panel:['🚂 Железные дороги и снабжение','🚂 Railways and supply','🚂 Залізниці та постачання','🚂 Chemins de fer et ravitaillement'],
 overlay:['🚦 Слой снабжения на карте','🚦 Supply overlay on the map','🚦 Шар постачання на карті','🚦 Couche de ravitaillement sur la carte'],
 legend:['🟢 снабжается · 🟡 частично (авиация/дальние дороги) · 🔴 отрезано. Захвати город-узел на чужой линии — и города за ним останутся без поставок.','🟢 supplied · 🟡 partial (air/long roads) · 🔴 cut off. Capture a hub city on an enemy line and the cities behind it lose supplies.','🟢 постачається · 🟡 частково (авіація/далекі дороги) · 🔴 відрізано. Захопи місто-вузол на чужій лінії — і міста за ним лишаться без поставок.','🟢 ravitaillé · 🟡 partiel (avion/routes longues) · 🔴 coupé. Prends une ville-nœud sur une ligne ennemie et les villes derrière perdent leurs vivres.'],
 buildFrom:['🚂 Строить ЖД отсюда…','🚂 Build railway from here…','🚂 Будувати залізницю звідси…','🚂 Construire une voie ferrée d’ici…'],
 pickTarget:['🚂 Теперь нажми на город назначения (свой, союзный или партнёра по торговле). Нужны вокзалы в обоих городах.','🚂 Now tap the destination city (yours, an ally’s or a trade partner’s). Both cities need a station.','🚂 Тепер натисни на місто призначення (своє, союзне або торгового партнера). Потрібні вокзали в обох містах.','🚂 Touche maintenant la ville de destination (la tienne, celle d’un allié ou d’un partenaire commercial). Il faut une gare dans les deux villes.'],
 needStation:['Нужен вокзал в обоих городах (кнопка «Вокзал» в карточке города).','Both cities need a station (the Station button in the city card).','Потрібен вокзал в обох містах (кнопка «Вокзал» у картці міста).','Il faut une gare dans les deux villes (bouton Gare dans la fiche de la ville).'],
 tooFar:['Слишком далеко для одной линии — строй через промежуточные города.','Too far for one line — build via intermediate cities.','Занадто далеко для однієї лінії — будуй через проміжні міста.','Trop loin pour une seule ligne — passe par des villes intermédiaires.'],
 exists:['Такая линия уже есть или строится.','That line already exists or is under construction.','Така лінія вже є або будується.','Cette ligne existe déjà ou est en construction.'],
 foreign:['Чужая страна: нужна торговля/союз и мир, чтобы вести туда дорогу.','Foreign country: you need trade/alliance and peace to build a line there.','Чужа країна: потрібна торгівля/союз і мир, щоб вести туди дорогу.','Pays étranger : il faut commerce/alliance et la paix pour y construire une ligne.'],
 needMoney:['Нужно 💰{m} и 🏭{s} на строительство линии.','You need 💰{m} and 🏭{s} to build the line.','Потрібно 💰{m} і 🏭{s} на будівництво лінії.','Il faut 💰{m} et 🏭{s} pour construire la ligne.'],
 building:['🚂 Строится железная дорога {a} — {b} ({n} ход.).','🚂 Railway under construction: {a} — {b} ({n} turns).','🚂 Будується залізниця {a} — {b} ({n} ход.).','🚂 Voie ferrée en construction : {a} — {b} ({n} tours).'],
 built:['🚂✅ Железная дорога {a} — {b} готова! Поезда пошли, доход и снабжение растут.','🚂✅ Railway {a} — {b} is ready! Trains are running, income and supply grow.','🚂✅ Залізниця {a} — {b} готова! Поїзди пішли, дохід і постачання зростають.','🚂✅ La voie ferrée {a} — {b} est prête ! Les trains circulent, revenus et ravitaillement augmentent.'],
 crossBorder:['🌍🚂 Международная линия {a} — {b}: страны договорились, транзит открыт.','🌍🚂 International line {a} — {b}: the countries agreed, transit is open.','🌍🚂 Міжнародна лінія {a} — {b}: країни домовилися, транзит відкрито.','🌍🚂 Ligne internationale {a} — {b} : accord conclu, transit ouvert.'],
 repair:['🔧 Ремонтировать пути','🔧 Repair the tracks','🔧 Ремонтувати колії','🔧 Réparer les voies'],
 repairing:['🔧 Ремонт путей у города {a}: поезда пойдут через ход.','🔧 Track repair near {a}: trains will run next turn.','🔧 Ремонт колій біля міста {a}: поїзди підуть за хід.','🔧 Réparation des voies près de {a} : les trains repartiront au prochain tour.'],
 noDamage:['Рядом нет повреждённых путей.','No damaged tracks nearby.','Поруч немає пошкоджених колій.','Aucune voie endommagée à proximité.'],
 airlift:['✈️ Авиаснабжение 💰40','✈️ Airlift supply 💰40','✈️ Авіапостачання 💰40','✈️ Ravitaillement aérien 💰40'],
 airliftDone:['✈️ Самолёты снабжают {a}: город держится на частичном снабжении 2 хода.','✈️ Planes are supplying {a}: the city holds on partial supply for 2 turns.','✈️ Літаки постачають {a}: місто тримається на частковому постачанні 2 ходи.','✈️ Les avions ravitaillent {a} : la ville tient en ravitaillement partiel pendant 2 tours.'],
 airliftNeed:['Для авиаснабжения нужен аэродром в городе или самолёты страны и 💰40 🛢4.','Airlift needs an airfield in the city or country planes, plus 💰40 🛢4.','Для авіапостачання потрібен аеродром у місті або літаки країни та 💰40 🛢4.','Le ravitaillement aérien exige un aérodrome dans la ville ou des avions du pays, plus 💰40 🛢4.'],
 sabotage:['🧨 Взорвать пути здесь','🧨 Blow up the tracks here','🧨 Підірвати колії тут','🧨 Faire sauter les voies ici'],
 sabotageDone:['🧨💥 Пути у города {a} взорваны! Линия стоит 2 хода, поставки за ней отрезаны.','🧨💥 Tracks near {a} blown up! The line is down for 2 turns, supplies beyond it are cut.','🧨💥 Колії біля міста {a} підірвано! Лінія стоїть 2 ходи, поставки за нею відрізано.','🧨💥 Voies près de {a} détruites ! La ligne est coupée 2 tours, les vivres au-delà sont bloqués.'],
 sabotageNeed:['Нужно 💰35 и война с владельцем города.','You need 💰35 and a war with the city owner.','Потрібно 💰35 і війна з власником міста.','Il faut 💰35 et une guerre contre le propriétaire de la ville.'],
 supFull:['🟢 Снабжение: полное (столица/порт по сети дорог и ЖД)','🟢 Supply: full (capital/port via road and rail network)','🟢 Постачання: повне (столиця/порт мережею доріг і залізниць)','🟢 Ravitaillement : complet (capitale/port par routes et voies ferrées)'],
 supPart:['🟡 Снабжение: частичное — только авиация или дальние дороги. Доход и набор войск урезаны.','🟡 Supply: partial — air or long roads only. Income and recruitment are reduced.','🟡 Постачання: часткове — лише авіація або далекі дороги. Дохід і набір військ урізано.','🟡 Ravitaillement : partiel — avion ou longues routes seulement. Revenus et recrutement réduits.'],
 supCut:['🔴 Снабжение ОТРЕЗАНО! Гарнизон тает, доход не идёт, набор войск невозможен.','🔴 Supply CUT OFF! The garrison wastes away, no income, no recruitment.','🔴 Постачання ВІДРІЗАНО! Гарнізон тане, доходу немає, набір військ неможливий.','🔴 Ravitaillement COUPÉ ! La garnison fond, aucun revenu, aucun recrutement.'],
 whyBlockade:['Причина: порт в морской блокаде и нет сухопутного пути.','Reason: the port is under naval blockade and there is no land route.','Причина: порт у морській блокаді й немає сухопутного шляху.','Raison : le port est sous blocus naval et il n’y a pas de route terrestre.'],
 whyRail:['Причина: узел/участок линии захвачен врагом или разрушен.','Reason: a hub/segment of the line is captured by the enemy or destroyed.','Причина: вузол/ділянку лінії захоплено ворогом або зруйновано.','Raison : un nœud/tronçon de la ligne est pris par l’ennemi ou détruit.'],
 whyIso:['Причина: нет пути к столице или порту через свою/союзную землю.','Reason: no route to the capital or a port through friendly land.','Причина: немає шляху до столиці або порту через свою/союзну землю.','Raison : aucune route vers la capitale ou un port par des terres amies.'],
 cutWarn:['🔴 {a} отрезан от снабжения! Отбей узел линии, отремонтируй пути или снабжай самолётами.','🔴 {a} is cut off from supply! Retake the line hub, repair the tracks or airlift supplies.','🔴 {a} відрізано від постачання! Відбий вузол лінії, відремонтуй колії або постачай літаками.','🔴 {a} est coupé du ravitaillement ! Reprends le nœud, répare les voies ou ravitaille par avion.'],
 attrition:['🥀 {a} в блокаде уже {n} ход.: гарнизон −1, люди голодают, сопротивление растёт.','🥀 {a} has been blockaded for {n} turns: garrison −1, people starve, resistance grows.','🥀 {a} у блокаді вже {n} ход.: гарнізон −1, люди голодують, опір зростає.','🥀 {a} est assiégée depuis {n} tours : garnison −1, famine, la résistance monte.'],
 surrender:['🏳️ {a} сдался после долгой блокады без снабжения! Город переходит к {c}.','🏳️ {a} surrendered after a long blockade without supply! The city goes to {c}.','🏳️ {a} здався після довгої блокади без постачання! Місто переходить до {c}.','🏳️ {a} s’est rendue après un long blocus sans vivres ! La ville passe à {c}.'],
 restored:['🟢 Снабжение города {a} восстановлено — поставки снова идут.','🟢 Supply to {a} is restored — deliveries are flowing again.','🟢 Постачання міста {a} відновлено — поставки знову йдуть.','🟢 Le ravitaillement de {a} est rétabli — les livraisons reprennent.'],
 recruitCut:['🔴 Город отрезан от снабжения — набрать войска нельзя. Сначала пробей коридор.','🔴 The city is cut off — no recruitment. Open a supply corridor first.','🔴 Місто відрізано від постачання — набрати війська не можна. Спочатку пробій коридор.','🔴 La ville est coupée — recrutement impossible. Ouvre d’abord un couloir.'],
 myCut:['🔴 Твои города в блокаде ({n}):','🔴 Your blockaded cities ({n}):','🔴 Твої міста в блокаді ({n}):','🔴 Tes villes assiégées ({n}) :'],
 myPart:['🟡 Частичное снабжение ({n}):','🟡 Partial supply ({n}):','🟡 Часткове постачання ({n}):','🟡 Ravitaillement partiel ({n}) :'],
 noneCut:['🟢 Все твои города снабжаются.','🟢 All your cities are supplied.','🟢 Усі твої міста постачаються.','🟢 Toutes tes villes sont ravitaillées.'],
 lines:['Линий в сети: {n} · строится: {b} · разрушено участков: {d}','Lines in the network: {n} · under construction: {b} · damaged segments: {d}','Ліній у мережі: {n} · будується: {b} · зруйновано ділянок: {d}','Lignes du réseau : {n} · en construction : {b} · tronçons endommagés : {d}'],
 howto:['Как резать снабжение: захвати город-узел на чужой железной дороге, взорви пути диверсией/дроном/обстрелом или заблокируй порт флотом. Город за линией начнёт голодать: гарнизон тает, доход и месторождения не дают прибыли, набор войск закрыт, а после долгой блокады город может сдаться. Защита: строй обходные линии, ремонтируй пути, снабжай самолётами, держи гарнизоны в узлах.','How to cut supply: capture a hub city on an enemy railway, blow up tracks with sabotage/drone/bombardment, or blockade the port with a fleet. The city beyond the line will starve: garrison wastes, income and deposits stop paying, recruitment closes, and after a long blockade the city may surrender. Defence: build bypass lines, repair tracks, airlift supplies, garrison the hubs.','Як різати постачання: захопи місто-вузол на чужій залізниці, підірви колії диверсією/дроном/обстрілом або заблокуй порт флотом. Місто за лінією почне голодувати: гарнізон тане, дохід і родовища не дають прибутку, набір військ закрито, а після довгої блокади місто може здатися. Захист: будуй обхідні лінії, ремонтуй колії, постачай літаками, тримай гарнізони у вузлах.','Comment couper le ravitaillement : prends une ville-nœud sur une voie ennemie, détruis les voies par sabotage/drone/bombardement, ou bloque le port avec une flotte. La ville au-delà mourra de faim : garnison qui fond, revenus et gisements à l’arrêt, recrutement fermé, et après un long blocus elle peut se rendre. Défense : lignes de contournement, réparations, ravitaillement aérien, garnisons aux nœuds.'],
 buildHint:['Строительство: выбери свой город с вокзалом → «Строить ЖД отсюда» → город назначения. Между странами нужна торговля или союз.','Building: select your city with a station → “Build railway from here” → destination city. Between countries you need trade or an alliance.','Будівництво: обери своє місто з вокзалом → «Будувати залізницю звідси» → місто призначення. Між країнами потрібна торгівля або союз.','Construction : choisis ta ville avec gare → « Construire une voie ferrée d’ici » → ville de destination. Entre pays, il faut commerce ou alliance.'],
 turnsCut:['ходов в блокаде: {n}','turns blockaded: {n}','ходів у блокаді: {n}','tours de blocus : {n}'],
};
function L(k,vars){
 const lang=(function(){try{return localStorage.getItem('mf_lang')||'en'}catch(e){return 'en'}})();
 const idx={ru:0,en:1,uk:2,fr:3}[lang]||1;
 let s=(L31[k]||[k])[idx]||(L31[k]||[k])[0];
 if(vars)for(const v in vars)s=s.split('{'+v+'}').join(vars[v]);
 return s;
}
const nameOf=i=>SETTLEMENTS[i][S_NAME];
let railFrom=-1,supplyOverlay=false;
try{supplyOverlay=localStorage.getItem('mf_supply_overlay')==='1'}catch(e){}

/* --- готовые коридоры (стилизация настоящих магистралей) --- */
const CORRIDORS=[
 ['Москва','Казан','Екатеринбург','Тюмень','Красноярск','Иркутск','Улан-Удэ','Чита','Хабаровськ','Владивосток'],
 ['Москва','Нижний Новгород','Казан','Уфа','Челябінськ','Екатеринбург'],
 ['Москва','Санкт-Петербург','Хельсинки'],
 ['Москва','Минск','Варшава','Берлин','Амстердам','Брюссель','Париж','Лондон'],
 ['Киев','Львов','Краков','Прага','Вена','Будапешт','Бухарест','София','Стамбул'],
 ['Киев','Харьков','Донецк','Донын Ростов'],
 ['Киев','Одесса'],['Киев','Днепр','Симферополь','Севастополь'],
 ['Париж','Мадрид','Лиссабон'],['Париж','Милан','Рим','Неаполь'],
 ['Берлин','Прага','Вена','Милан'],['Берлин','Гамбург','Копенгаген','Стокгольм','Осло'],
 ['Варшава','Рига','Таллин'],['Бухарест','Киев'],
 ['Нью-Йорк','Чикаго','Денвер','Лос-Анджелес'],
 ['Чикаго','Хьюстон'],['Нью-Йорк','Атланта','Майами'],['Сиэтл','Чикаго'],
 ['Торонто','Чикаго'],['Мехико','Хьюстон'],
 ['Пекин','Шанхай'],['Пекин','Харбин'],['Шанхай','Гонконг'],
 ['Пекин','Чэнду'],['Урумчи','Алматы','Ташкент','Тегеран','Анкара','Стамбул'],
 ['Нью-Дели','Мумбаи'],['Нью-Дели','Калькутта','Ченнаи','Мумбаи'],
 ['Каир','Александрия'],['Кейптаун','Претория'],['Лагос','Абуджа'],
 ['Сидней','Мельбурн'],['Сидней','Брисбен'],['Токио','Осака'],['Сеул','Тэгу'],
 ['Буэнос-Айрес','Кордова'],['Сан-Паулу','Рио-де-Жанейро'],['Лима','Сантьяго'],
 ['Астана','Алматы'],['Москва','Астана'],['Тегеран','Багдад','Анкара'],
];
function cityByName(n){return SETTLEMENTS.findIndex(s=>s[S_NAME]===n)}
function railKey(a,b){return a<b?a+'_'+b:b+'_'+a}
function normalizeRails(){
 if(!W3)return;
 if(!Array.isArray(W3.rails))W3.rails=[];
 W3.rails=W3.rails.map(r=>Array.isArray(r)?{a:r[0],b:r[1],built:1}:r)
  .filter(r=>r&&r.a!==undefined&&r.b!==undefined&&r.a!==r.b&&S[r.a]&&S[r.b]);
 const seen=new Set(),out=[];
 for(const r of W3.rails){const k=railKey(r.a,r.b);if(seen.has(k))continue;seen.add(k);
  if(r.built===undefined)r.built=1;out.push(r)}
 W3.rails=out;
 if(!W3.airlift)W3.airlift={};
 if(!W3.cutTurns)W3.cutTurns={};
 const tag=mapMode+'_v31';
 if(W3.railTag!==tag){
  W3.railTag=tag;
  for(const chain of CORRIDORS){
   let prev=-1;
   for(const n of chain){
    const i=cityByName(n);if(i<0)continue;
    if(prev>=0&&prev!==i&&!seen.has(railKey(prev,i))){
     seen.add(railKey(prev,i));
     W3.rails.push({a:prev,b:i,built:1,corridor:1});
     if(W3.cities[prev])W3.cities[prev].station=Math.max(1,W3.cities[prev].station||0);
     if(W3.cities[i])W3.cities[i].station=Math.max(1,W3.cities[i].station||0);
    }
    prev=i;
   }
  }
 }
 SUP.dirty=true;
}
const _initW3=initW3;
initW3=function(){_initW3();normalizeRails()};
const _restore31=restore;
restore=function(snap){_restore31(snap);normalizeRails();computeSupply(true)};
const _setDataset31=setDataset;
setDataset=function(m){_setDataset31(m);ROAD=null;SUP.dirty=true};

/* --- дорожная сеть (статичная, по соседям) --- */
let ROAD=null;
function buildRoads(){
 const R=mapMode==='world'?115:70,cell=R,grid=new Map();
 SETTLEMENTS.forEach((s,i)=>{
  const k=Math.floor(s[S_X]/cell)+'_'+Math.floor(s[S_Y]/cell);
  if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i);
 });
 ROAD=SETTLEMENTS.map(()=>[]);
 SETTLEMENTS.forEach((s,i)=>{
  const cand=[];
  for(let gx=-1;gx<=1;gx++)for(let gy=-1;gy<=1;gy++){
   const arr=grid.get((Math.floor(s[S_X]/cell)+gx)+'_'+(Math.floor(s[S_Y]/cell)+gy))||[];
   for(const j of arr)if(j!==i){const d=settleDist(i,j);if(d<=R)cand.push([d,j])}
  }
  cand.sort((a,b)=>a[0]-b[0]);
  ROAD[i]=cand.slice(0,6).map(c=>c[1]);
 });
}

/* --- расчёт снабжения --- */
const SUP={level:null,why:[],share:{},dirty:true,hash:''};
function passable(i,ci,byRail){
 const o=S[i].owner;
 if(o===ci)return true;
 if(o===NEUTRAL||o<0)return false;
 if(atWar(ci,o)||hasEmbargo(ci,o))return false;
 /* дороги снабжают только через свою/союзную землю; по ЖД возможен
    транзит через торгового партнёра, с которым построена линия */
 return allied(ci,o)||(byRail&&hasTrade(ci,o));
}
function computeSupply(force){
 if(!W3||!S.length)return SUP;
 let h=turn+'|'+mapMode+'|';
 for(let i=0;i<S.length;i+=7)h+=S[i].owner+',';
 h+='|'+W3.rails.map(r=>(r.built?1:0)+':'+(r.disabledUntil>turn?1:0)).join(',');
 if(!force&&!SUP.dirty&&SUP.hash===h)return SUP;
 SUP.hash=h;SUP.dirty=false;
 if(!ROAD)buildRoads();
 const N=S.length;
 SUP.level=new Int8Array(N);SUP.why=new Array(N).fill('');SUP.share={};
 const railAdj=Array.from({length:N},()=>[]);
 for(const r of W3.rails){
  if(!r.built||r.disabledUntil>turn)continue;
  railAdj[r.a].push(r.b);railAdj[r.b].push(r.a);
 }
 const owners=[...new Set(S.map(s=>s.owner))].filter(o=>o!==NEUTRAL&&o>=0);
 for(const ci of owners){
  const mine=[];for(let i=0;i<N;i++)if(S[i].owner===ci)mine.push(i);
  if(!mine.length)continue;
  const capitals=mine.filter(i=>SETTLEMENTS[i][S_TYPE]===3)
   .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]);
  const capital=capitals[0]!==undefined?capitals[0]
   :mine.slice().sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP])[0];
  const ports=mine.filter(i=>isPort(i)&&!blockadeAt(i,ci));
  const airfields=mine.filter(i=>W3.cities[i]&&W3.cities[i].airfield>0);
  const seen=new Set(),queue=[];
  const push=(i,byRail)=>{if(!seen.has(i)&&passable(i,ci,byRail)){seen.add(i);queue.push(i)}};
  push(capital);ports.forEach(push);
  let portHubDone=false;
  while(queue.length){
   const i=queue.shift();
   if(isPort(i)&&S[i].owner===ci&&!blockadeAt(i,ci)&&!portHubDone){
    portHubDone=true;ports.forEach(push);
   }
   for(const j of railAdj[i])push(j,true);
   for(const j of ROAD[i])push(j);
  }
  for(const i of mine)if(seen.has(i))SUP.level[i]=2;
  /* окружённый карман со столицей без порта — только частичное снабжение */
  const compOwn=mine.filter(i=>seen.has(i));
  if(compOwn.length<4&&!compOwn.some(i=>isPort(i)&&!blockadeAt(i,ci)))
   for(const i of compOwn)SUP.level[i]=1;
  /* частичное: авиация */
  const seenAir=new Set(seen),q2=[...seen];
  let airHubDone=false;
  const pushAir=(i)=>{if(!seenAir.has(i)&&passable(i,ci,false)){seenAir.add(i);q2.push(i)}};
  airfields.forEach(i=>{if(seen.has(i))pushAir(i)});
  while(q2.length){
   const i=q2.shift();
   if(W3.cities[i]&&W3.cities[i].airfield>0&&S[i].owner===ci&&!airHubDone){
    airHubDone=true;airfields.forEach(pushAir);
   }
   for(const j of ROAD[i])if(Math.abs(SETTLEMENTS[i][S_X]-SETTLEMENTS[j][S_X])<900)pushAir(j);
  }
  for(const i of mine){
   if(SUP.level[i]===2)continue;
   if(seenAir.has(i)||(W3.airlift[i]&&W3.airlift[i]>turn)){
    SUP.level[i]=1;SUP.why[i]='air';
   }else{
    SUP.level[i]=0;
    if(isPort(i)&&blockadeAt(i,ci))SUP.why[i]='blockade';
    else if(W3.rails.some(r=>(r.a===i||r.b===i)&&(r.disabledUntil>turn||S[r.a].owner!==ci&&atWar(ci,S[r.a].owner)||S[r.b].owner!==ci&&atWar(ci,S[r.b].owner))))SUP.why[i]='rail';
    else SUP.why[i]='iso';
   }
  }
  let wsum=0,tot=0;
  for(const i of mine){const w=SETTLEMENTS[i][S_TYPE]+1;tot+=w;wsum+=w*(SUP.level[i]/2)}
  SUP.share[ci]=tot?wsum/tot:1;
 }
 return SUP;
}
function supplyLevel(i){computeSupply();return SUP.level?SUP.level[i]:2}
function cutCities(ci){computeSupply();return S.map((s,i)=>i).filter(i=>S[i].owner===ci&&SUP.level[i]===0)}
function partCities(ci){computeSupply();return S.map((s,i)=>i).filter(i=>S[i].owner===ci&&SUP.level[i]===1)}

/* --- экономика зависит от снабжения --- */
const _countryIncome=countryIncome;
countryIncome=function(ci){
 const inc=_countryIncome(ci);
 if(!W3)return inc;
 computeSupply();
 const share=SUP.share[ci]===undefined?1:SUP.share[ci];
 const f=0.30+0.70*share;
 return {money:Math.round(inc.money*f),food:Math.round(inc.food*f),
  steel:Math.round(inc.steel*f),oil:Math.round(inc.oil*f)};
};
const _routeIncomeCalc=routeIncomeCalc;
routeIncomeCalc=function(r){
 const inc=_routeIncomeCalc(r);
 if(!W3||!inc.gross)return inc;
 computeSupply();
 const f=Math.min(SUP.level[r.from],SUP.level[r.to])/2;
 if(f>=1)return inc;
 return {gross:Math.round(inc.gross*f),upkeep:inc.upkeep,
  net:Math.max(0,Math.round(inc.net*f)),partner:Math.round(inc.partner*f)};
};
const _applyRecruit31=applyRecruit;
applyRecruit=function(ci,i,n){
 if(W3&&S[i]&&S[i].owner===ci&&supplyLevel(i)===0)return false;
 return _applyRecruit31(ci,i,n);
};
const _recruit31=recruit;
recruit=function(i,n){
 if(W3&&S[i]&&S[i].owner===player()&&supplyLevel(i)===0){hint(L('recruitCut'));beep(160,0.15);return}
 _recruit31(i,n);
};

/* --- действия: строительство, ремонт, авиаснабжение, диверсия --- */
function railCost(a,b){
 const d=settleDist(a,b);
 return {money:Math.round(40+d*0.09),steel:Math.round(8+d*0.02),
  turns:clamp(Math.round(d/420),1,4),dist:d};
}
function applyRailBuild(ci,from,to){
 if(from===to||!S[from]||!S[to])return L('tooFar');
 if(S[from].owner!==ci)return L('foreign');
 const dest=S[to].owner;
 if(dest!==ci&&!(allied(ci,dest)||hasTrade(ci,dest))||atWar(ci,dest)||hasEmbargo(ci,dest))
  return L('foreign');
 if(!W3.cities[from].station||!W3.cities[to].station)return L('needStation');
 const cost=railCost(from,to);
 if(cost.dist>(mapMode==='world'?1500:560))return L('tooFar');
 if(W3.rails.some(r=>railKey(r.a,r.b)===railKey(from,to)))return L('exists');
 if(!spend(ci,{money:cost.money,steel:cost.steel}))
  return L('needMoney',{m:cost.money,s:cost.steel});
 W3.rails.push({a:from,b:to,built:0,turns:cost.turns,builder:ci});
 if(dest!==ci){addRel(ci,dest,8);
  log(L('crossBorder',{a:nameOf(from),b:nameOf(to)}),true)}
 log(L('building',{a:nameOf(from),b:nameOf(to),n:cost.turns}),isHumanCountry(ci));
 SUP.dirty=true;
 return true;
}
function disableRailsAt(city,turns,quiet){
 let n=0;
 for(const r of W3.rails){
  if(r.built&&(r.a===city||r.b===city)&&!(r.disabledUntil>turn)){
   r.disabledUntil=turn+turns;n++;
  }
 }
 if(n)SUP.dirty=true;
 return n;
}
function applyRailRepair(ci,city){
 const seg=W3.rails.filter(r=>r.built&&r.disabledUntil>turn&&(r.a===city||r.b===city)
  &&(S[r.a].owner===ci||S[r.b].owner===ci));
 if(!seg.length)return L('noDamage');
 if(!spend(ci,{money:30,steel:6}))return L('needMoney',{m:30,s:6});
 for(const r of seg)r.disabledUntil=turn+1;
 log(L('repairing',{a:nameOf(city)}),isHumanCountry(ci));
 SUP.dirty=true;
 return true;
}
function applyAirlift(ci,city){
 if(S[city].owner!==ci)return L('foreign');
 const w=w3c(ci);
 if(!(W3.cities[city].airfield>0||w.planes>0))return L('airliftNeed');
 if(!spend(ci,{money:40,oil:4}))return L('airliftNeed');
 W3.airlift[city]=turn+2;
 log(L('airliftDone',{a:nameOf(city)}),isHumanCountry(ci));
 SUP.dirty=true;
 return true;
}
function applyRailSabotage(ci,city){
 const owner=S[city].owner;
 if(owner===ci||!atWar(ci,owner))return L('sabotageNeed');
 if(!spend(ci,{money:35}))return L('sabotageNeed');
 const n=disableRailsAt(city,2);
 if(!n){C[ci].money+=35;return L('noDamage')}
 log(L('sabotageDone',{a:nameOf(city)}),true);
 declareWar(ci,owner);
 return true;
}
const _applyW3_31=applyW3;
applyW3=function(ci,a){
 if(a.kind==='railBuild')return applyRailBuild(ci,a.from,a.to);
 if(a.kind==='railRepair')return applyRailRepair(ci,a.city);
 if(a.kind==='airlift')return applyAirlift(ci,a.city);
 if(a.kind==='railSabotage')return applyRailSabotage(ci,a.city);
 const r=_applyW3_31(ci,a);
 if(a.kind==='station')SUP.dirty=true;
 return r;
};
/* диверсии/дроны/обстрел рвут пути */
const _applySpy31=applySpy;
applySpy=function(a,kind,targetCountry,city){
 const r=_applySpy31(a,kind,targetCountry,city);
 if(r===true&&(kind==='bridge'||kind==='sabotage')&&city>=0&&W3){
  const n=disableRailsAt(city,2);
  if(n)log(L('sabotageDone',{a:nameOf(city)}),true);
 }
 return r;
};
const _droneStrike31=droneStrike;
droneStrike=function(ci,city){
 const r=_droneStrike31(ci,city);
 if(r===true&&W3&&Math.random()<0.5){
  const n=disableRailsAt(city,2);
  if(n)log(L('sabotageDone',{a:nameOf(city)}),true);
 }
 return r;
};
const _applyBombard31=applyBombard;
applyBombard=function(ci,fleetId){
 const f=fleets.find(x=>x.id===fleetId);
 const r=_applyBombard31(ci,fleetId);
 if(f&&W3&&Math.random()<0.6){
  const n=disableRailsAt(f.at,2);
  if(n)log(L('sabotageDone',{a:nameOf(f.at)}),true);
 }
 return r;
};

/* --- ход: стройка, блокадные эффекты, сдача --- */
const _applyEconomy31=applyEconomy;
applyEconomy=function(){
 if(W3){
  normalizeRails();
  for(const r of W3.rails){
   if(!r.built&&r.turns!==undefined){
    r.turns--;
    if(r.turns<=0){r.built=1;delete r.turns;
     log(L('built',{a:nameOf(r.a),b:nameOf(r.b)}),true);SUP.dirty=true}
   }
  }
 }
 _applyEconomy31();
 if(!W3)return;
 computeSupply(true);
 /* месторождения отрезанных регионов не платят */
 if(mapMode==='world'&&typeof W_RESOURCES!=='undefined'){
  for(let ri=0;ri<R.length;ri++){
   const res=W_RESOURCES[ri];if(!res)continue;
   const owner=R[ri].owner;if(owner===NEUTRAL||owner<0)continue;
   const cities=S.map((s,i)=>i).filter(i=>SETTLEMENTS[i][S_REG]===ri&&S[i].owner===owner);
   if(!cities.length)continue;
   const avg=cities.reduce((a,i)=>a+SUP.level[i]/2,0)/cities.length;
   if(avg>=1)continue;
   const f=1-avg,c=C[owner],w=w3c(owner);
   if(res.gold&&w)w.gold=Math.max(0,w.gold-res.gold*0.2*f);
   if(res.uranium&&w)w.uranium=Math.max(0,w.uranium-res.uranium*0.15*f);
   if(res.rare&&w)w.rare=Math.max(0,w.rare-res.rare*0.2*f);
   if(res.diamond)c.money=Math.max(0,c.money-res.diamond*3*f);
   if(res.coal)c.steel=Math.max(0,c.steel-res.coal*f);
   if(res.gas)c.money=Math.max(0,c.money-res.gas*2*f);
  }
 }
 /* доход от работающих линий и блокадные потери */
 const prevCut=W3.prevCut||{};
 const nowCut={};
 for(let i=0;i<S.length;i++){
  const owner=S[i].owner;
  if(owner===NEUTRAL||owner<0)continue;
  if(SUP.level[i]===2){
   if(W3.cities[i]&&W3.cities[i].station>0&&SETTLEMENTS[i][S_TYPE]>=2)
    C[owner].money+=1;
   if(prevCut[i]&&isHumanCountry(owner))
    log(L('restored',{a:nameOf(i)}),true);
   W3.cutTurns[i]=0;
  }else if(SUP.level[i]===0){
   nowCut[i]=1;
   W3.cutTurns[i]=(W3.cutTurns[i]||0)+1;
   const n=W3.cutTurns[i];
   if(!prevCut[i]&&isHumanCountry(owner))
    log(L('cutWarn',{a:nameOf(i)}),true);
   if(S[i].gar>1)S[i].gar--;
   S[i].resist=clamp((S[i].resist||0)+8,0,100);
   S[i].popMod=clamp((S[i].popMod||0)-5,-40,160);
   C[owner].food=Math.max(0,C[owner].food-2);
   if(isHumanCountry(owner)&&n>1)
    log(L('attrition',{a:nameOf(i),n}),true);
   /* сдача после долгой блокады */
   if(n>=4&&S[i].gar<=2){
    const besieger=S.map((s,j)=>j)
     .filter(j=>S[j].owner!==owner&&S[j].owner!==NEUTRAL&&atWar(owner,S[j].owner)
      &&settleDist(i,j)<(mapMode==='world'?420:190))
     .sort((a,b)=>settleDist(i,a)-settleDist(i,b))[0];
    if(besieger!==undefined&&Math.random()<0.45){
     const nc=S[besieger].owner;
     log(L('surrender',{a:nameOf(i),c:C[nc].name}),true);
     S[i].owner=nc;S[i].gar=2;S[i].resist=35;W3.cutTurns[i]=0;
     updateRegionOwners();SUP.dirty=true;
    }
   }
  }else{
   S[i].resist=clamp((S[i].resist||0)+2,0,100);
   W3.cutTurns[i]=0;
  }
 }
 W3.prevCut=nowCut;
 computeSupply(true);
};

/* --- ИИ: строит, ремонтирует, снабжает, режет чужие линии --- */
const _aiCountryTurn31=aiCountryTurn;
aiCountryTurn=function(ci,queue){
 _aiCountryTurn31(ci,queue);
 if(ci===NEUTRAL||!W3||!countrySettlements(ci).length)return;
 const c=C[ci];
 computeSupply();
 const cut=cutCities(ci),part=partCities(ci);
 /* ремонт и авиаснабжение */
 const damaged=W3.rails.find(r=>r.built&&r.disabledUntil>turn
  &&(S[r.a].owner===ci||S[r.b].owner===ci));
 if(damaged&&c.money>60&&Math.random()<0.7)
  applyW3(ci,{kind:'railRepair',city:S[damaged.a].owner===ci?damaged.a:damaged.b});
 if(cut.length&&c.money>90&&Math.random()<0.6){
  const target=cut.sort((a,b)=>SETTLEMENTS[b][S_TYPE]-SETTLEMENTS[a][S_TYPE])[0];
  applyW3(ci,{kind:'airlift',city:target});
 }
 /* обходная линия к отрезанному/частичному городу */
 const need=[...cut,...part].filter(i=>W3.cities[i].station>0);
 if(need.length&&c.money>220&&Math.random()<0.5){
  const to=need[0];
  const from=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&i!==to
    &&W3.cities[i].station>0&&SUP.level[i]===2)
   .sort((a,b)=>settleDist(a,to)-settleDist(b,to))[0];
  if(from!==undefined)applyW3(ci,{kind:'railBuild',from,to});
 }
 /* гарнизоны в узлах */
 if(c.money>120&&c.man>4&&Math.random()<0.4){
  const hubs=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&W3.cities[i].station>0
   &&W3.rails.filter(r=>r.a===i||r.b===i).length>=2);
  if(hubs.length)_applyRecruit31(ci,hubs[Math.floor(Math.random()*hubs.length)],1);
 }
 /* резать линии врага */
 const enemies=[...wars].map(k=>k.split('_').map(Number))
  .filter(([a,b])=>a===ci||b===ci).map(([a,b])=>a===ci?b:a);
 if(enemies.length&&c.money>140&&Math.random()<0.22){
  const hubs=S.map((s,i)=>i).filter(i=>enemies.includes(S[i].owner)
   &&W3.rails.some(r=>r.built&&(r.a===i||r.b===i)));
  if(hubs.length)applyW3(ci,{kind:'railSabotage',
   city:hubs[Math.floor(Math.random()*hubs.length)]});
 }
};

/* --- отрисовка: линии, поезда, слой снабжения --- */
const _drawTradeRoutes31=drawTradeRoutes;
drawTradeRoutes=function(ctx,toScreen,rect,now){
 _drawTradeRoutes31(ctx,toScreen,rect,now);
 if(!started||!W3)return;
 const scale=mapScale();
 if(scale<=0.16&&!supplyOverlay)return;
 computeSupply();
 ctx.save();
 /* линии всех стран: тонкие; разрушенные — красные, строящиеся — жёлтый пунктир */
 if(scale>0.16){
  for(const r of W3.rails){
   const A=SETTLEMENTS[r.a],B=SETTLEMENTS[r.b];
   const [ax,ay]=toScreen(A[S_X],A[S_Y]),[bx,by]=toScreen(B[S_X],B[S_Y]);
   if(Math.max(ax,bx)<-40||Math.min(ax,bx)>rect.width+40
    ||Math.max(ay,by)<-40||Math.min(ay,by)>rect.height+40)continue;
   const disabled=r.disabledUntil>turn;
   const enemyNode=atWar(player(),S[r.a].owner)||atWar(player(),S[r.b].owner);
   ctx.strokeStyle=!r.built?'rgba(240,192,64,.75)'
    :disabled?'rgba(230,70,60,.9)'
    :enemyNode?'rgba(230,150,90,.55)':'rgba(225,230,240,.42)';
   ctx.lineWidth=disabled?2:1.3;
   ctx.setLineDash(r.built&&!disabled?[5,4]:[3,5]);
   ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
   if(disabled){
    const mx=(ax+bx)/2,my=(ay+by)/2;
    ctx.setLineDash([]);ctx.strokeStyle='#ff5040';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(mx-5,my-5);ctx.lineTo(mx+5,my+5);
    ctx.moveTo(mx+5,my-5);ctx.lineTo(mx-5,my+5);ctx.stroke();
   }
  }
  ctx.setLineDash([]);
  /* поезда едут по работающим линиям */
  ctx.textAlign='center';ctx.font='12px system-ui';
  let drawn=0;
  for(let k=0;k<W3.rails.length&&drawn<26;k++){
   const r=W3.rails[k];
   if(!r.built||r.disabledUntil>turn)continue;
   if(S[r.a].owner!==player()&&S[r.b].owner!==player()&&!supplyOverlay)continue;
   const A=SETTLEMENTS[r.a],B=SETTLEMENTS[r.b];
   const f=((now/9000)+(k*0.37))%1;
   const [x,y]=toScreen(A[S_X]+(B[S_X]-A[S_X])*f,A[S_Y]+(B[S_Y]-A[S_Y])*f);
   if(x<-20||y<-20||x>rect.width+20||y>rect.height+20)continue;
   ctx.fillStyle='rgba(10,16,26,.72)';
   ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();
   ctx.fillText('🚂',x,y+4);drawn++;
  }
 }
 /* слой снабжения */
 if(supplyOverlay&&scale>0.14){
  const p=player();
  for(let i=0;i<S.length;i++){
   if(S[i].owner!==p&&!(atWar(p,S[i].owner)&&SUP.level[i]===0&&SETTLEMENTS[i][S_TYPE]>=2))continue;
   const st=SETTLEMENTS[i];
   const [x,y]=toScreen(st[S_X],st[S_Y]);
   if(x<-20||y<-20||x>rect.width+20||y>rect.height+20)continue;
   const lv=SUP.level[i];
   ctx.strokeStyle=lv===2?'rgba(70,220,110,.9)':lv===1?'rgba(240,200,60,.95)':'rgba(255,70,55,.95)';
   ctx.fillStyle=lv===2?'rgba(70,220,110,.16)':lv===1?'rgba(240,200,60,.20)':'rgba(255,70,55,.24)';
   ctx.lineWidth=lv===0?2.4:1.6;
   const rad=lv===0?10+Math.sin(now/280)*2:7;
   ctx.beginPath();ctx.arc(x,y,rad,0,7);ctx.fill();ctx.stroke();
   if(lv===0){ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText('🔴',x,y-rad-2)}
  }
 }
 ctx.restore();
};

/* --- панель и карточка города --- */
function openRailPanel(){
 const p=player();
 computeSupply();
 const cut=cutCities(p),part=partCities(p);
 const built=W3.rails.filter(r=>r.built).length;
 const building=W3.rails.filter(r=>!r.built).length;
 const damaged=W3.rails.filter(r=>r.built&&r.disabledUntil>turn).length;
 const cityBtn=i=>`<div class="row"><button onclick="document.getElementById('panelOverlay').style.display='none';centerOn(${SETTLEMENTS[i][S_X]},${SETTLEMENTS[i][S_Y]},2.2);selectSettle(${i})">${SUP.level[i]===0?'🔴':'🟡'} ${nameOf(i)}${W3.cutTurns[i]?' · '+L('turnsCut',{n:W3.cutTurns[i]}):''}</button></div>`;
 showPanel(L('panel'),`
 <p class="small">${L('legend')}</p>
 <p class="small">${L('lines',{n:built,b:building,d:damaged})}</p>
 <div class="row"><button class="${supplyOverlay?'good':''}" onclick="toggleSupplyOverlay();openRailPanel()">${L('overlay')}: ${supplyOverlay?'ON':'OFF'}</button></div>
 ${cut.length?`<h3>${L('myCut',{n:cut.length})}</h3>`+cut.slice(0,14).map(cityBtn).join('')
  :`<p>${L('noneCut')}</p>`}
 ${part.length?`<h3>${L('myPart',{n:part.length})}</h3>`+part.slice(0,10).map(cityBtn).join(''):''}
 <p class="small">${L('buildHint')}</p>
 <p class="small">${L('howto')}</p>`);
}
function toggleSupplyOverlay(){
 supplyOverlay=!supplyOverlay;
 try{localStorage.setItem('mf_supply_overlay',supplyOverlay?'1':'0')}catch(e){}
 paintMap();
}
const _renderSelCard31=renderSelCard;
renderSelCard=function(){
 _renderSelCard31();
 const i=selSettle;if(i<0||!W3||!S[i])return;
 computeSupply();
 const p=player(),owner=S[i].owner,lv=SUP.level[i];
 let html='<div class="card"><h3 style="margin-top:0">🚂 '+
  (lv===2?L('supFull'):lv===1?L('supPart'):L('supCut'))+'</h3>';
 if(lv===0)html+=`<div class="small">${L(SUP.why[i]==='blockade'?'whyBlockade':SUP.why[i]==='rail'?'whyRail':'whyIso')}${W3.cutTurns[i]?' · '+L('turnsCut',{n:W3.cutTurns[i]}):''}</div>`;
 const segs=W3.rails.filter(r=>r.a===i||r.b===i);
 if(segs.length)html+=`<div class="small">🚂 ${segs.map(r=>{
   const other=r.a===i?r.b:r.a;
   return nameOf(other)+(!r.built?' ⏳':r.disabledUntil>turn?' ❌':' ✅');
  }).join(' · ')}</div>`;
 if(owner===p){
  html+=`<div class="row"><button onclick="railFrom=${i};hint(L31hint())">${L('buildFrom')}</button></div>`;
  if(segs.some(r=>r.built&&r.disabledUntil>turn))
   html+=`<div class="row"><button class="good" onclick="w3Action({kind:'railRepair',city:${i}});renderSelCard()">${L('repair')} 💰30</button></div>`;
  if(lv<2)
   html+=`<div class="row"><button onclick="w3Action({kind:'airlift',city:${i}});renderSelCard()">${L('airlift')}</button></div>`;
 }else if(owner!==NEUTRAL&&atWar(p,owner)&&segs.some(r=>r.built)){
  html+=`<div class="row"><button class="danger" onclick="w3Action({kind:'railSabotage',city:${i}});renderSelCard()">${L('sabotage')} 💰35</button></div>`;
 }
 html+='</div>';
 $('selCard').innerHTML+=html;
};
window.L31hint=()=>L('pickTarget');
const _selectSettle31=selectSettle;
selectSettle=function(i){
 if(railFrom>=0&&i!==railFrom){
  const from=railFrom;railFrom=-1;
  w3Action({kind:'railBuild',from,to:i});
  _selectSettle31(i);return;
 }
 railFrom=-1;_selectSettle31(i);
};
/* проводка кнопок */
function wire31(){
 const b=$('btnRail');if(b)b.onclick=openRailPanel;
 const mb=$('mapBtns');
 if(mb&&!$('btnSupplyOverlay')){
  const btn=document.createElement('button');
  btn.id='btnSupplyOverlay';btn.textContent='🚦';
  btn.title='Supply';
  btn.onclick=()=>{toggleSupplyOverlay();hint(L('overlay')+': '+(supplyOverlay?'ON':'OFF'))};
  mb.appendChild(btn);
 }
}
document.addEventListener('DOMContentLoaded',()=>setTimeout(wire31,0));
window.RAIL31={openRailPanel,toggleSupplyOverlay,computeSupply,supplyLevel,
 cutCities,partCities,applyRailBuild,applyRailRepair,applyAirlift,
 applyRailSabotage,disableRailsAt,normalizeRails,L,
 get overlay(){return supplyOverlay},set overlay(v){supplyOverlay=!!v}};
})();

