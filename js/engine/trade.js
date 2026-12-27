'use strict';
/* ===== ТОРГОВЛЯ: цены, маршруты, здания, эмбарго ===== */
const GOODS={food:{icon:'🌾',name:'Еда',base:3},steel:{icon:'🏭',name:'Сталь',base:6},oil:{icon:'🛢',name:'Нефть',base:13}};
const PORT_NAMES=new Set(['Марсель','Генуя','Одесса','Севастополь','Керчь','Евпатория','Феодосия','Ялта','Гамбург','Роттердам','Гавр','Бордо','Нант','Ла-Рошель','Тулон','Ницца','Барселона','Валенсия','Аликанте','Малага','Кадис','Лиссабон','Порту','Неаполь','Бари','Таранто','Палермо','Катания','Кальяри','Афины','Пирей','Салоники','Волос','Патры','Ираклион','Варна','Бургас','Гданьск','Гдыня','Щецин','Копенгаген','Орхус','Стокгольм','Гётеборг','Мальмё','Осло','Берген','Ставангер','Тронхейм','Хельсинки','Турку','Таллин','Рига','Клайпеда','Дублин','Корк','Лондон','Ливерпуль','Глазго','Эдинбург','Абердин','Плимут','Саутгемптон','Бристоль','Кардифф','Белфаст','Валлетта','Никосия','Сплит','Риека','Задар','Копер','Антверпен','Antwerpen','Дюнкерк','Dunkerque','Кале','Calais','Венеция','Venezia','Триест','Trieste','Констанца','Constanța','Дуррес','Durrës','Бар','Балтимор','Рейкявик','Reykjavík','Акюрэйры','Лимасол','Limassol','Ларнака','Фамагуста','Херсон','Николаев','Мариуполь','Бердянск','Измаил','Санкт-Петербург','Калининград','Мурманск','Архангельск','Новороссийск','Сочи','Батуми','Поти','Трабзон','Самсун','Измир','Анталья','Мерсин','Александруполис','Кавала','Корфу','Родос','Ханья','Мессина','Анкона','Ливорно','Специя','Савона','Бильбао','Сантандер','Хихон','Ла-Корунья','Виго','Уэльва','Альхесирас','Картахена','Пальма','Ибица','Фуншал','Понта-Делгада','Шербур','Брест','Сен-Мало','Дьеп','Булонь-сюр-Мер','Остенде','Зебрюгге','Амстердам','Харлинген','Делфзейл','Бремерхафен','Вильгельмсхафен','Любек','Росток','Висмар','Штральзунд','Свиноуйсьце','Колобжег','Клайпеда','Лиепая','Вентспилс','Пярну','Нарва','Котка','Оулу','Вааса','Лулео','Умео','Сундсвалль','Норрчёпинг','Карлскруна','Треллеборг','Хельсингборг','Кристиансанд','Тромсё','Буде','Олесунн','Хаугесунн']);
let routes=[],embargos=new Set(),pendingOffers=[],priceHist={food:[3],steel:[6],oil:[13]},routeFrom=-1,nextRouteId=1;
function isPort(i){return PORT_NAMES.has(SETTLEMENTS[i][S_NAME])}
function hasEmbargo(a,b){return embargos.has(a+'>'+b)||embargos.has(b+'>'+a)}
function cityBuild(i){const s=S[i];if(!s.build)s.build={};for(const k of['market','port','warehouse','factory','university','fortress'])if(s.build[k]===undefined)s.build[k]=0;return s.build}
function cityGoods(i){
 const s=SETTLEMENTS[i],reg=REGIONS[s[S_REG]],owner=S[i].owner,code=C[owner]?C[owner].code:'';
 const size=0.35+s[S_TYPE]*0.45+Math.min(1.6,s[S_POP]/450);
 let prod={food:reg[R_FOOD]*size,steel:reg[R_STEEL]*size,oil:reg[R_OIL]*size};
 if(code==='UKR')prod.food*=1.55;
 if(/Донецк|Луганск|Силез|Саар/.test(reg[R_NAME]))prod.steel*=1.8;
 if(code==='NOR'||code==='ROU')prod.oil*=1.7;
 if(isPort(i)){prod.food+=0.7;prod.steel+=0.4}
 const cons={food:0.7+s[S_TYPE]*0.55+s[S_POP]/650,steel:0.25+s[S_TYPE]*0.4+s[S_POP]/900,oil:0.15+s[S_TYPE]*0.3+s[S_POP]/1200};
 const out={};for(const g in GOODS)out[g]={prod:+prod[g].toFixed(1),cons:+cons[g].toFixed(1),surplus:+(prod[g]-cons[g]).toFixed(1)};
 return out;
}
function countrySupply(ci,res){
 let prod=0,cons=0;
 for(let i=0;i<R.length;i++)if(R[i].owner===ci){prod+=REGIONS[i][res==='food'?R_FOOD:res==='steel'?R_STEEL:R_OIL]}
 cons=countrySettlements(ci).length*(res==='food'?0.55:0.3)+countryArmy(ci)*(res==='food'?0.32:0.05);
 return {prod,cons,balance:prod-cons};
}
function countryPrice(ci,res){
 const sup=countrySupply(ci,res),c=C[ci];
 let f=1-clamp(sup.balance/45,-0.35,0.4);
 const warCount=[...wars].filter(k=>k.split('_').map(Number).includes(ci)).length;
 f+=warCount*0.06;
 if(c[res]<15)f+=0.18;else if(c[res]>160)f-=0.12;
 return Math.max(1,Math.round(prices[res]*clamp(f,0.55,1.8)));
}
function sparkline(res){
 const h=priceHist[res].slice(-18);if(h.length<2)return '';
 const mx=Math.max(...h),mn=Math.min(...h),rg=Math.max(1,mx-mn);
 const pts=h.map((v,i)=>`${(i/(h.length-1)*86).toFixed(1)},${(24-(v-mn)/rg*20).toFixed(1)}`).join(' ');
 return `<svg width="88" height="26" style="vertical-align:middle;background:#0d1420;border-radius:5px"><polyline points="${pts}" fill="none" stroke="#f0c040" stroke-width="2"/></svg>`;
}
function routeCapacity(r){
 const cap=i=>{const b=cityBuild(i);return 2+SETTLEMENTS[i][S_TYPE]*2+b.market*2+b.warehouse*2+(r.kind==='sea'?2+b.port*3:0)};
 return Math.min(cap(r.from),cap(r.to));
}
function routeStatus(r){
 const a=S[r.from].owner,b=S[r.to].owner;
 if(r.haltUntil&&turn<r.haltUntil)return {ok:false,text:'🌉 дорога/мост разрушены'};
 if(r.kind==='sea'&&(blockadeAt(r.from,a)||blockadeAt(r.to,b)))return {ok:false,text:'🚧 блокада порта'};
 if(a!==r.owner)return {ok:false,text:'⛔ город потерян'};
 if(atWar(a,b))return {ok:false,text:'⛔ война'};
 if(hasEmbargo(a,b))return {ok:false,text:'🚫 эмбарго'};
 if(a!==b&&!hasTrade(a,b))return {ok:false,text:'⛔ нет торгового пакта'};
 return {ok:true,text:'✅ активен'};
}
function routeIncomeCalc(r){
 const st=routeStatus(r);if(!st.ok)return {gross:0,upkeep:0,net:0,partner:0};
 const dist=settleDist(r.from,r.to),cap=routeCapacity(r);
 const ga=cityGoods(r.from)[r.good].surplus,gb=cityGoods(r.to)[r.good].surplus;
 const price=countryPrice(S[r.to].owner,r.good);
 let gross=cap*(0.32+price*0.045)+Math.max(0,ga)*0.22+Math.max(0,-gb)*0.22;
 if(S[r.from].owner!==S[r.to].owner)gross*=1.35; // международный маршрут выгоднее
 if(r.kind==='sea')gross*=1.18;
 gross*=clamp(1.15-dist/650,0.55,1.15);
 const upkeep=Math.round(1+dist/90+(r.kind==='sea'?2:1));
 const partner=S[r.from].owner!==S[r.to].owner?Math.round(gross*0.35):0;
 return {gross:Math.round(gross),upkeep,net:Math.max(0,Math.round(gross)-upkeep),partner};
}
function routeCost(from,to,kind){return Math.round(18+settleDist(from,to)*(kind==='sea'?0.16:0.11))}
function validateRoute(owner,from,to,good){
 if(from<0||to<0||from===to)return 'Выбери два разных города';
 if(S[from].owner!==owner)return 'Город отправления должен быть твоим';
 const dest=S[to].owner;
 if(atWar(owner,dest))return 'С врагом маршруты не открывают';
 if(hasEmbargo(owner,dest))return 'Действует эмбарго';
 if(dest!==owner&&!hasTrade(owner,dest))return 'Сначала нужен торговый пакт с этой страной (Дипломатия → Торговый пакт)';
 const dist=settleDist(from,to),sea=isPort(from)&&isPort(to);
 const kind=sea&&(dest!==owner||dist>150)?'sea':'land';
 if(kind==='land'&&dist>300)return 'Слишком далеко по суше — выбери город ближе или морской маршрут между портами';
 if(kind==='sea'&&dist>620)return 'Слишком далеко даже по морю';
 if(routes.some(r=>r.owner===owner&&r.from===from&&r.to===to&&r.good===good))return 'Такой маршрут уже есть';
 const fromRoutes=routes.filter(r=>r.from===from&&routeStatus(r).ok).length;
 const maxFrom=1+cityBuild(from).market+cityBuild(from).port;
 if(fromRoutes>=maxFrom)return `Из «${SETTLEMENTS[from][S_NAME]}» больше маршрутов нельзя — построй рынок${isPort(from)?' или улучши порт':''}`;
 const cost=routeCost(from,to,kind);
 if(C[owner].money<cost)return `Нужно 💰${cost} на открытие маршрута`;
 return {kind,cost,dist};
}
function applyCreateRoute(owner,from,to,good){
 const v=validateRoute(owner,from,to,good);
 if(typeof v==='string')return v;
 C[owner].money-=v.cost;
 const r={id:nextRouteId++,owner,from,to,good:good||'food',kind:v.kind,created:turn,lastNet:0};
 routes.push(r);
 log(`${v.kind==='sea'?'⛵':'🐫'} Маршрут ${SETTLEMENTS[from][S_NAME]} → ${SETTLEMENTS[to][S_NAME]} (${GOODS[r.good].icon} ${GOODS[r.good].name}) открыт за 💰${v.cost}.`);
 return r;
}
function applyDeleteRoute(owner,id){
 const i=routes.findIndex(r=>r.id===id&&r.owner===owner);
 if(i<0)return false;
 log(`🗑 Маршрут ${SETTLEMENTS[routes[i].from][S_NAME]} → ${SETTLEMENTS[routes[i].to][S_NAME]} закрыт.`);
 routes.splice(i,1);return true;
}
const BUILDINGS={
 market:{icon:'🏪',name:'Рынок',money:40,steel:4,turns:2,desc:'+доход и +1 маршрут из города'},
 warehouse:{icon:'🏬',name:'Склад',money:35,steel:6,turns:2,desc:'+вместимость, меньше потери от рейдов'},
 port:{icon:'⚓',name:'Порт',money:60,steel:10,turns:3,desc:'морские маршруты вместительнее и доходнее'},
 factory:{icon:'🏭',name:'Завод',money:70,steel:14,turns:3,desc:'+сталь и деньги каждый ход'},
 university:{icon:'🎓',name:'Университет',money:65,steel:6,turns:3,desc:'рост населения, ассимиляция, ПРО'},
 fortress:{icon:'🏰',name:'Крепость',money:80,steel:18,turns:3,desc:'+укрепления и защита от ракет/восстаний'},
};
function applyBuild(ci,i,kind){
 const b=BUILDINGS[kind],s=S[i];if(!b||s.owner!==ci)return 'Город не твой';
 if(kind==='port'&&!isPort(i))return 'Порт можно строить только в портовом городе ⚓';
 if(cityBuild(i)[kind]>=3)return 'Уже максимальный уровень 3';
 if(s.constr)return 'Здесь уже идёт строительство: '+BUILDINGS[s.constr.kind].name;
 if(C[ci].money<b.money||C[ci].steel<b.steel)return `Нужно 💰${b.money} и 🏭${b.steel}`;
 C[ci].money-=b.money;C[ci].steel-=b.steel;
 s.constr={kind,turns:b.turns};
 log(`🏗 ${SETTLEMENTS[i][S_NAME]}: строится ${b.icon} ${b.name} (${b.turns} хода).`);
 return true;
}
function applyEmbargo(a,b,on){
 if(on){embargos.add(a+'>'+b);trades.delete(key2(a,b));addRel(a,b,-18);
  log(`🚫 ${C[a].flag} ${C[a].name} вводит эмбарго против ${C[b].name}: торговля и маршруты остановлены, обе страны теряют доход.`,true);}
 else{embargos.delete(a+'>'+b);addRel(a,b,8);log(`🚫➡💱 ${C[a].name} снимает эмбарго с ${C[b].name}.`)}
}
function tradePactValue(a,b){
 // оценка выгоды пакта для страны b
 let v=getRel(a,b)*0.7+(allied(a,b)?35:0);
 for(const g in GOODS)v+=Math.abs(countrySupply(a,g).balance-countrySupply(b,g).balance)*0.12;
 if(hasEmbargo(a,b))v-=60;
 return v;
}
function applyTradePact(p,ci,paid){
 if(atWar(p,ci))return 'С врагом не торгуют';
 if(hasEmbargo(p,ci))return 'Сначала сними эмбарго';
 if(hasTrade(p,ci))return 'Пакт уже есть';
 if(isHumanCountry(ci)&&p!==ci&&!paid){
  if(!pendingOffers.some(o=>o.from===p&&o.to===ci&&o.kind==='pact'))
   pendingOffers.push({id:Date.now()+Math.random(),kind:'pact',from:p,to:ci,cost:0});
  log(`💱 ${C[p].name} предлагает торговый пакт стране ${C[ci].name}. Ответ — в панели «Торговля».`,true);
  return 'offer';
 }
 const value=tradePactValue(p,ci);
 if(!paid&&value<0){
  const cost=30;
  if(!pendingOffers.some(o=>o.from===ci&&o.to===p&&o.kind==='pact-paid'))
   pendingOffers.push({id:Date.now()+Math.random(),kind:'pact-paid',from:ci,to:p,cost});
  log(`💱 ${C[ci].name} готов к пакту, но просит 💰${cost} за снижение пошлин. Принять — в панели «Торговля».`,true);
  return 'counter';
 }
 trades.add(key2(p,ci));addRel(p,ci,10);
 log(`💱 Торговый пакт: ${C[p].flag} ${C[p].name} — ${C[ci].flag} ${C[ci].name}. Пошлины снижены, можно открывать маршруты, +💰3/ход обеим.`,true);
 return true;
}
function applyAcceptOffer(ci,offerId){
 const idx=pendingOffers.findIndex(o=>o.id===offerId&&o.to===ci);
 if(idx<0)return false;
 const o=pendingOffers[idx];
 if(o.kind==='pact-paid'){
  if(C[ci].money<o.cost){hint('Не хватает денег на встречное предложение');return false}
  C[ci].money-=o.cost;C[o.from].money+=o.cost;
  pendingOffers.splice(idx,1);
  trades.add(key2(ci,o.from));addRel(ci,o.from,10);
  log(`💱 Пакт оплачен и подписан: ${C[ci].name} — ${C[o.from].name}.`,true);
 }else{
  pendingOffers.splice(idx,1);
  trades.add(key2(ci,o.from));addRel(ci,o.from,10);
  log(`💱 ${C[ci].name} принимает торговый пакт с ${C[o.from].name}.`,true);
 }
 return true;
}
function budgetOf(ci){return C[ci].budget||{tax:0,pact:0,routes:0,upkeep:0,raid:0,net:0}}
function processTradeEconomy(){
 for(const c of C)c.budget={tax:0,pact:0,routes:0,upkeep:0,raid:0,net:0};
 // пассивный доход пактов
 for(const t of trades){const[a,b]=t.split('_').map(Number);
  if(atWar(a,b)||hasEmbargo(a,b))continue;
  C[a].money+=3;C[b].money+=3;C[a].budget.pact+=3;C[b].budget.pact+=3;}
 // маршруты
 for(const r of routes){
  const inc=routeIncomeCalc(r),st=routeStatus(r);
  r.lastNet=inc.net;
  if(!st.ok)continue;
  let net=inc.net,raid=0;
  const ownerAtWar=[...wars].some(k=>k.split('_').map(Number).includes(r.owner));
  const dest=S[r.to].owner,destAtWar=[...wars].some(k=>k.split('_').map(Number).includes(dest));
  if((ownerAtWar||destAtWar)&&Math.random()<0.16){
   const protect=cityBuild(r.from).warehouse+cityBuild(r.to).warehouse;
   raid=Math.max(1,Math.round(net*(0.45-protect*0.1)));
   net=Math.max(0,net-raid);
   if(isHumanCountry(r.owner))log(`🏴‍☠️ Рейд на ${r.kind==='sea'?'конвой':'караван'} ${SETTLEMENTS[r.from][S_NAME]} → ${SETTLEMENTS[r.to][S_NAME]}: потери 💰${raid}. Склады уменьшают потери.`,true);
  }
  C[r.owner].money+=net;if(!C[r.owner].stats)C[r.owner].stats={tradeEarned:0,captured:0};C[r.owner].stats.tradeEarned+=net;
  C[r.owner].budget.routes+=inc.gross;C[r.owner].budget.upkeep+=inc.upkeep;C[r.owner].budget.raid+=raid;
  if(inc.partner&&dest!==r.owner){C[dest].money+=inc.partner;C[dest].budget.routes+=inc.partner}
  // товар понемногу перетекает туда, где дефицит
  if(cityGoods(r.from)[r.good].surplus>0&&C[r.owner][r.good]>2){C[r.owner][r.good]-=1;if(dest!==r.owner)C[dest][r.good]+=1}
 }
 // строительство
 for(let i=0;i<S.length;i++){const s=S[i];
  if(s.constr){s.constr.turns--;
   if(s.constr.turns<=0){const kind=s.constr.kind;cityBuild(i)[kind]++;if(kind==='fortress')s.fort=Math.min(5,s.fort+1);s.constr=null;
    if(isHumanCountry(s.owner))log(`✅ ${SETTLEMENTS[i][S_NAME]}: ${BUILDINGS[kind].icon} ${BUILDINGS[kind].name} готов (уровень ${cityBuild(i)[kind]}).`,true);}}}
}
function tradeEvent(){
 const roll=Math.random();
 if(roll<0.16){prices.food=clamp(prices.food-1,1,9);
  for(const h of humans)C[h.country].food+=12;
  log('🌾 Хороший урожай: еда дешевеет, твои запасы +12.',true);}
 else if(roll<0.30){prices.oil=clamp(prices.oil+3,4,30);
  log('🛢 Нефтяной шок: цены на нефть резко выросли!',true);}
 else if(roll<0.42){prices.steel=clamp(prices.steel+2,2,16);
  log('🏭 Военные заказы: сталь дорожает.',true);}
 else if(roll<0.54){
  for(const h of humans){const n=routes.filter(r=>r.owner===h.country&&routeStatus(r).ok).length;
   if(n){const bonus=n*6;C[h.country].money+=bonus;log(`🎪 Торговая ярмарка: твои маршруты принесли ещё 💰${bonus}.`,true)}}}
 else if(roll<0.64&&wars.size){prices.food=clamp(prices.food+1,1,9);
  log('🚧 Блокады и война нарушают поставки: еда дорожает.',true);}
}
function updatePrices(){
 const month=(turn-1)%12;
 for(const g in GOODS){
  let supply=0,demand=0;
  for(let ci=0;ci<C.length;ci++){const s=countrySupply(ci,g);supply+=Math.max(0,s.balance);demand+=Math.max(0,-s.balance)}
  let drift=(demand-supply)/Math.max(60,supply+demand)*1.6+(Math.random()*1.2-0.6);
  if(g==='food'&&(month===7||month===8))drift-=0.8; // урожай в августе-сентябре
  if(g==='oil'&&(month===11||month===0))drift+=0.7; // зима
  if(wars.size>4)drift+=0.5;
  prices[g]=clamp(Math.round(prices[g]+drift),g==='food'?1:g==='steel'?2:4,g==='food'?9:g==='steel'?16:30);
  priceHist[g].push(prices[g]);if(priceHist[g].length>24)priceHist[g].shift();
 }
}
function aiTradeTurn(ci){
 const c=C[ci];if(!countrySettlements(ci).length)return;
 // эмбарго врагам
 for(const k of wars){const[a,b]=k.split('_').map(Number);
  const e=a===ci?b:b===ci?a:-1;
  if(e>=0&&!embargos.has(ci+'>'+e)&&Math.random()<0.5)applyEmbargo(ci,e,true);}
 // пакт с соседом
 if(Math.random()<0.30){
  const cand=neighborCountries(ci).filter(n=>!atWar(ci,n)&&!hasTrade(ci,n)&&!hasEmbargo(ci,n)&&countrySettlements(n).length)
   .sort((a,b)=>tradePactValue(ci,b)-tradePactValue(ci,a));
  if(cand.length&&tradePactValue(ci,cand[0])>-15)applyTradePact(ci,cand[0],true);
 }
 // маршрут
 const myRoutes=routes.filter(r=>r.owner===ci);
 if(c.money>160&&myRoutes.length<3&&Math.random()<0.16){
  const mine=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&SETTLEMENTS[i][S_TYPE]>=1)
   .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,8);
  let best=null,bestScore=-1e9;
  for(const from of mine){
   for(let to=0;to<S.length;to++){
    const dest=S[to].owner;
    if(dest!==ci&&!hasTrade(ci,dest))continue;
    if(SETTLEMENTS[to][S_TYPE]<1)continue;
    const d=settleDist(from,to);if(d<25||d>330)continue;
    for(const g in GOODS){
     const score=cityGoods(from)[g].surplus-cityGoods(to)[g].surplus+SETTLEMENTS[to][S_TYPE]*2-d*0.02;
     if(score>bestScore){bestScore=score;best={from,to,g}}
    }
   }
  }
  if(best)applyCreateRoute(ci,best.from,best.to,best.g);
 }
 // здания
 if(c.money>150&&Math.random()<0.25){
  const cities=S.map((s,i)=>i).filter(i=>S[i].owner===ci&&SETTLEMENTS[i][S_TYPE]>=2&&!S[i].constr)
   .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]);
  if(cities.length){const i=cities[0];
   const kind=isPort(i)&&cityBuild(i).port<2?'port':cityBuild(i).market<2?'market':'warehouse';
   applyBuild(ci,i,kind);}
 }
}
/* действия игрока (сеть: гость шлёт хозяину) */
function tradeAction(action){
 const p=player();
 if(mode==='online'&&!NET.isHost){NET.sendAction(action);hint('Приказ отправлен хозяину комнаты…');return true}
 const ok=applyTradeAction(p,action);
 if(ok===true){paintMap();if(mode==='online')NET.broadcastSnapshot()}
 else if(typeof ok==='string')hint(ok);
 return ok;
}
function applyTradeAction(ci,action){
 if(action.kind==='routeCreate')return applyCreateRoute(ci,action.from,action.to,action.good);
 if(action.kind==='routeDelete')return applyDeleteRoute(ci,action.id);
 if(action.kind==='build')return applyBuild(ci,action.settle,action.build);
 if(action.kind==='embargo'){applyEmbargo(ci,action.target,action.on);return true}
 if(action.kind==='tradeAccept')return applyAcceptOffer(ci,action.offerId);
 if(action.kind==='tradeDecline'){pendingOffers=pendingOffers.filter(o=>!(o.id===action.offerId&&o.to===ci));return true}
 return false;
}
function startRouteFrom(i){
 routeFrom=i;$('panelOverlay').style.display='none';
 hint(`🐫 Маршрут из «${SETTLEMENTS[i][S_NAME]}»: теперь нажми на город назначения (свой или страны с торговым пактом).`);
}
function buildHere(i,kind){
 const r=tradeAction({kind:'build',settle:i,build:kind});
 if(r===true)renderSelCard();
}
function cityTradeHtml(i){
 const g=cityGoods(i),b=cityBuild(i),s=S[i];
 const line=res=>{const v=g[res];return `${GOODS[res].icon}${v.surplus>0.3?'<span style="color:#8fd98a">+'+v.surplus+'</span>':v.surplus<-0.3?'<span style="color:#f09a8a">'+v.surplus+'</span>':'0'}`};
 let h=`<div class="small" style="margin-top:4px">${isPort(i)?'⚓ Портовый город · ':''}Товары (излишек/дефицит): ${line('food')} ${line('steel')} ${line('oil')}`+
  "<br>Здания: 🏪"+b.market+" 🏬"+b.warehouse+(isPort(i)?' ⚓'+b.port:'')+" 🏭"+(b.factory||0)+" 🎓"+(b.university||0)+" 🏰"+(b.fortress||0)+(s.constr?' · 🏗 '+BUILDINGS[s.constr.kind].name+' ('+s.constr.turns+' хода)':'')+((s.resist||0)>8?'<br>🔥 Сопротивление оккупации: '+Math.round(s.resist)+'% · ассимиляция '+Math.round(s.assim||0)+'%':'')+"</div>";
 if(s.owner===player()&&!gameOver){
  h+=`<div class="row"><button onclick="startRouteFrom(${i})">🐫 Маршрут отсюда…</button>
   <button onclick="openTradePanel(${i})">💱 Торговля</button></div>
   <div class="row">${Object.keys(BUILDINGS).filter(k=>k!=='port'||isPort(i)).map(k=>
    `<button onclick="buildHere(${i},'${k}')" ${b[k]>=3||s.constr?'disabled':''}>${BUILDINGS[k].icon} ${BUILDINGS[k].name} ${b[k]}/3<br><span class="small">💰${BUILDINGS[k].money} 🏭${BUILDINGS[k].steel} · ${BUILDINGS[k].turns} хода</span></button>`).join('')}</div>`;
 }
 return h;
}
function routeOptionsHtml(p,fromSel){
 const mine=S.map((s,i)=>i).filter(i=>S[i].owner===p&&SETTLEMENTS[i][S_TYPE]>=1)
  .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,40);
 const dests=S.map((s,i)=>i).filter(i=>SETTLEMENTS[i][S_TYPE]>=1&&(S[i].owner===p||hasTrade(p,S[i].owner)))
  .sort((a,b)=>SETTLEMENTS[b][S_POP]-SETTLEMENTS[a][S_POP]).slice(0,80);
 const opt=(i,sel)=>`<option value="${i}" ${i===sel?'selected':''}>${isPort(i)?'⚓':''}${SETTLEMENTS[i][S_NAME]} (${C[S[i].owner].flag} ${C[S[i].owner].name})</option>`;
 return {mine,dests,opt};
}
function openTradePanel(fromSel){
 if(!started)return;
 const p=player(),c=C[p],bud=budgetOf(p);
 const priceRows=Object.keys(GOODS).map(res=>{
  const local=countryPrice(p,res),buy=Math.ceil(local*1.15),sell=Math.max(1,Math.floor(local*0.8));
  return `<tr><td>${GOODS[res].icon} <b>${GOODS[res].name}</b><br><span class="small">у тебя ${fmt(c[res])} · мировая ${prices[res]}💰 · твоя цена ${local}💰</span></td>
   <td>${sparkline(res)}</td>
   <td><button onclick="marketAct('${res}',10)">Купить 10<br><span class="small">💰${buy*10}</span></button>
       <button onclick="marketAct('${res}',50)">50</button></td>
   <td><button onclick="marketAct('${res}',-10)">Продать 10<br><span class="small">💰${sell*10}</span></button>
       <button onclick="marketAct('${res}',-50)">50</button></td></tr>`}).join('');
 const myRoutes=routes.filter(r=>r.owner===p||S[r.to].owner===p);
 const routeRows=myRoutes.length?myRoutes.map(r=>{
  const inc=routeIncomeCalc(r),st=routeStatus(r);
  return `<tr><td>${r.kind==='sea'?'⛵':'🐫'} <b>${SETTLEMENTS[r.from][S_NAME]} → ${SETTLEMENTS[r.to][S_NAME]}</b><br>
   <span class="small">${GOODS[r.good].icon} ${GOODS[r.good].name} · вместимость ${routeCapacity(r)} · ${st.text}</span></td>
   <td class="small">доход 💰${inc.gross}<br>расход 💰${inc.upkeep}<br><b>итог +💰${inc.net}/ход</b>${inc.partner?'<br>партнёру +💰'+inc.partner:''}</td>
   <td>${r.owner===p?`<button onclick="deleteRouteUI(${r.id})">Закрыть</button>`:''}</td></tr>`}).join('')
  :'<tr><td class="small">Маршрутов пока нет. Заключи торговый пакт с соседом и открой маршрут из крупного города — караваны и корабли пойдут по карте сами.</td></tr>';
 const {mine,dests,opt}=routeOptionsHtml(p,fromSel);
 const offers=pendingOffers.filter(o=>o.to===p);
 const offerHtml=offers.map(o=>`<div class="card">💱 ${o.kind==='pact-paid'
   ?`${C[o.from].flag} <b>${C[o.from].name}</b> готов к торговому пакту за 💰${o.cost}.`
   :`${C[o.from].flag} <b>${C[o.from].name}</b> предлагает торговый пакт.`}
   <div class="row"><button class="good" onclick="acceptOfferUI(${o.id})">✅ Принять</button>
   <button onclick="declineOfferUI(${o.id})">Отклонить</button></div></div>`).join('');
 const pacts=C.map((cc,ci)=>ci).filter(ci=>ci!==p&&countrySettlements(ci).length&&(hasTrade(p,ci)||hasEmbargo(p,ci)))
  .map(ci=>`<tr><td>${C[ci].flag} <b>${C[ci].name}</b> ${hasTrade(p,ci)?'<span class="badge trade">пакт</span>':''} ${hasEmbargo(p,ci)?'<span class="badge">эмбарго</span>':''}</td>
   <td><button onclick="embargoUI(${ci},${embargos.has(p+'>'+ci)?'false':'true'})">${embargos.has(p+'>'+ci)?'Снять эмбарго':'🚫 Эмбарго'}</button></td></tr>`).join('');
 showPanel('💱 Торговля — '+C[p].name,`
  ${offerHtml}
  <div class="card"><b>📊 Бюджет за прошлый ход:</b> налоги 💰${bud.tax} · пакты 💰${bud.pact} · маршруты 💰${bud.routes} · содержание −💰${bud.upkeep}${bud.raid?' · рейды −💰'+bud.raid:''}<br>
  <span class="small">Деньги сейчас: <b>💰${fmt(c.money)}</b>. Цены зависят от производства, дефицита, войны и сезона; покупка дороже продажи (спред рынка).</span></div>
  <h3>Рынок</h3><table class="diplo">${priceRows}</table>
  <h3>🐫⛵ Мои маршруты</h3><table class="diplo">${routeRows}</table>
  <div class="card"><b>Новый маршрут</b>
   <div class="small">По суше — до соседних городов, по морю — между портами ⚓. За границу нужен торговый пакт. Из города: 1 маршрут +1 за рынок и порт.</div>
   <div class="row"><select id="routeFromSel" style="flex:1;min-width:130px">${mine.map(i=>opt(i,fromSel)).join('')}</select>
   <span>→</span><select id="routeToSel" style="flex:1;min-width:130px">${dests.map(i=>opt(i,-1)).join('')}</select>
   <select id="routeGoodSel">${Object.keys(GOODS).map(g=>`<option value="${g}">${GOODS[g].icon} ${GOODS[g].name}</option>`).join('')}</select></div>
   <div class="row"><button class="primary" onclick="createRouteUI()">Открыть маршрут</button>
   <button onclick="document.getElementById('panelOverlay').style.display='none';hint('Выбери свой город на карте и нажми «🐫 Маршрут отсюда…», потом город назначения.')">Выбрать на карте…</button></div></div>
  ${pacts?`<h3>Пакты и эмбарго</h3><table class="diplo">${pacts}</table>`:''}
  <div class="small">Торговый пакт заключают в «Дипломатии». Эмбарго останавливает маршруты и бьёт по доходу обеих стран и отношениям. В войну маршруты с врагом сами останавливаются, а караваны могут попасть под рейд — склады защищают.</div>`);
}
function createRouteUI(){
 const from=+$('routeFromSel').value,to=+$('routeToSel').value,good=$('routeGoodSel').value;
 const r=tradeAction({kind:'routeCreate',from,to,good});
 if(r&&typeof r==='object'||r===true){openTradePanel(from);paintMap()}
}
function deleteRouteUI(id){if(tradeAction({kind:'routeDelete',id})===true){openTradePanel();paintMap()}}
function embargoUI(ci,on){if(tradeAction({kind:'embargo',target:ci,on})===true){openTradePanel();paintMap()}}
function acceptOfferUI(id){if(tradeAction({kind:'tradeAccept',offerId:id})===true){openTradePanel();paintMap()}}
function declineOfferUI(id){if(tradeAction({kind:'tradeDecline',offerId:id})===true)openTradePanel()}
$('btnMarket').onclick=()=>openTradePanel(selSettle>=0&&S[selSettle]&&S[selSettle].owner===player()?selSettle:-1);
/* караваны и корабли на карте */
function drawTradeRoutes(ctx,toScreen,rect,now){
 if(!started||!routes.length)return;
 const p=player();
 for(const r of routes){
  if(r.owner!==p&&S[r.to].owner!==p)continue;
  const a=SETTLEMENTS[r.from],b=SETTLEMENTS[r.to];
  const [ax,ay]=toScreen(a[S_X],a[S_Y]),[bx,by]=toScreen(b[S_X],b[S_Y]);
  if(Math.max(ax,bx)<-40||Math.min(ax,bx)>rect.width+40||Math.max(ay,by)<-40||Math.min(ay,by)>rect.height+40)continue;
  const mx=(ax+bx)/2,my=(ay+by)/2-Math.hypot(bx-ax,by-ay)*0.14;
  const st=routeStatus(r);
  ctx.save();
  ctx.strokeStyle=st.ok?(r.kind==='sea'?'rgba(110,200,255,.75)':'rgba(240,192,64,.7)'):'rgba(160,160,160,.4)';
  ctx.lineWidth=2.3;ctx.setLineDash([6,5]);ctx.lineDashOffset=-now/90;
  ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(mx,my,bx,by);ctx.stroke();
  ctx.setLineDash([]);
  if(st.ok){
   const t=((now/5200)+(r.id*0.37))%1;
   const x=(1-t)*(1-t)*ax+2*(1-t)*t*mx+t*t*bx;
   const y=(1-t)*(1-t)*ay+2*(1-t)*t*my+t*t*by;
   ctx.font='14px system-ui';ctx.textAlign='center';
   ctx.fillStyle='rgba(10,16,26,.75)';
   ctx.beginPath();ctx.arc(x,y,10,0,7);ctx.fill();
   ctx.fillText(r.kind==='sea'?'⛵':'🐫',x,y+5);
  }
  ctx.restore();
 }
}


