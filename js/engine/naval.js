'use strict';
/* --- флот --- */
const SHIPS={
 destroyer:{icon:'🚢',name:'Эсминец',money:70,steel:12,oil:6,move:4,range:2,atk:7,hp:16},
 cruiser:{icon:'🛳️',name:'Крейсер',money:130,steel:24,oil:12,move:3,range:3,atk:11,hp:28},
 sub:{icon:'🐋',name:'Подлодка',money:95,steel:16,oil:8,move:4,range:2,atk:10,hp:12,torpedo:true},
 transport:{icon:'⛴️',name:'Транспорт',money:55,steel:8,oil:5,move:3,range:1,atk:2,hp:14,capacity:4},
};
function fleetPower(f){return Object.keys(SHIPS).reduce((a,k)=>a+(f.ships[k]||0)*SHIPS[k].atk,0)}
function fleetShipsCount(f){return Object.values(f.ships).reduce((a,b)=>a+b,0)}
function applyBuildShip(ci,city,kind){
 const sh=SHIPS[kind];
 if(!isPort(city)||S[city].owner!==ci)return 'Корабли строят только в своих портах ⚓';
 if(C[ci].money<sh.money||C[ci].steel<sh.steel||C[ci].oil<sh.oil)return `Нужно 💰${sh.money} 🏭${sh.steel} 🛢${sh.oil}`;
 C[ci].money-=sh.money;C[ci].steel-=sh.steel;C[ci].oil-=sh.oil;
 let f=fleets.find(x=>x.owner===ci&&x.at===city&&!x.blockade);
 if(!f){f={id:nextFleetId++,owner:ci,at:city,ships:{destroyer:0,cruiser:0,sub:0,transport:0},cargo:0,blockade:false,movedTurn:0};fleets.push(f)}
 f.ships[kind]++;
 log(`${sh.icon} ${SETTLEMENTS[city][S_NAME]}: построен ${sh.name} (${C[ci].name}).`);
 return f;
}
function fleetAt(city,owner){return fleets.filter(f=>f.at===city&&(owner===undefined||f.owner===owner)&&fleetShipsCount(f)>0)}
function blockadeAt(city,forOwner){
 return fleets.some(f=>f.at===city&&f.blockade&&f.owner!==forOwner&&fleetShipsCount(f)>0&&(atWar(f.owner,forOwner)||hasEmbargo(f.owner,forOwner)));
}
function applyFleetMove(ci,fleetId,to){
 const f=fleets.find(x=>x.id===fleetId&&x.owner===ci);
 if(!f)return 'Флот не найден';
 if(!isPort(to))return 'Флот ходит между портами ⚓';
 if(settleDist(f.at,to)>(mapMode==='world'?460:340))return 'Слишком далеко за один переход (макс. ~340 по карте)';
 if(f.movedTurn===turn)return 'Этот флот уже ходил в этом ходу';
 f.at=to;f.movedTurn=turn;f.blockade=false;
 log(`⚓ Флот ${C[ci].name} прибыл в ${SETTLEMENTS[to][S_NAME]}.`);
 return f;
}
function applyFleetLoad(ci,fleetId,n){
 const f=fleets.find(x=>x.id===fleetId&&x.owner===ci);if(!f)return 'Флот не найден';
 const cap=(f.ships.transport||0)*SHIPS.transport.capacity;
 if(S[f.at].owner!==ci)return 'Грузиться можно только в своём порту';
 n=Math.min(n,cap-f.cargo,Math.max(0,S[f.at].gar-1));
 if(n<=0)return 'Нет места на транспортах или дивизий в порту (нужен транспорт ⛴️)';
 S[f.at].gar-=n;f.cargo+=n;
 log(`⛴️ Погружено дивизий: ${n} (на борту ${f.cargo}/${cap}).`);
 return f;
}
function applyBombard(ci,fleetId){
 const f=fleets.find(x=>x.id===fleetId&&x.owner===ci);if(!f)return 'Флот не найден';
 const tgt=f.at;
 if(S[tgt].owner===ci)return 'Это твой город';
 if(!atWar(ci,S[tgt].owner))return 'Сначала объяви войну';
 if(f.bombardTurn===turn)return 'Флот уже обстреливал в этом ходу';
 f.bombardTurn=turn;
 const power=fleetPower(f);
 const loss=clamp(Math.round(power/14+Math.random()*2),0,S[tgt].gar);
 S[tgt].gar-=loss;
 if(Math.random()<0.4&&S[tgt].fort>0)S[tgt].fort--;
 log(`💥 Морской обстрел ${SETTLEMENTS[tgt][S_NAME]}: гарнизон −${loss}.`,true);
 return f;
}
function applyBlockade(ci,fleetId){
 const f=fleets.find(x=>x.id===fleetId&&x.owner===ci);if(!f)return 'Флот не найден';
 if(S[f.at].owner===ci)return 'Блокаду ставят у чужого порта';
 f.blockade=!f.blockade;
 log(f.blockade?`🚧 Блокада порта ${SETTLEMENTS[f.at][S_NAME]}: морские маршруты сюда остановлены.`:`🚧 Блокада ${SETTLEMENTS[f.at][S_NAME]} снята.`,true);
 return f;
}
/* --- морской бой на гексах --- */
let NB=null;const NBW=9,NBH=8;
function openNavalBattle(fleetA,fleetB,opts){
 opts=opts||{};
 const mk=(f,side)=>Object.keys(SHIPS).filter(k=>f.ships[k]>0).map((k,i)=>({
  id:side+'_'+k,type:k,side,count:f.ships[k],hp:f.ships[k]*SHIPS[k].hp,hpEach:SHIPS[k].hp,
  x:side==='atk'?1:NBW-3,y:clamp(1+i*2,0,NBH-1),acted:false,moved:false}));
 NB={a:fleetA,b:fleetB,units:[...mk(fleetA,'atk'),...mk(fleetB,'def')],
  sideTurn:'atk',round:1,sel:null,over:false,
  controlAtk:isHumanCountry(fleetA.owner),controlDef:mode==='hotseat'&&isHumanCountry(fleetB.owner),
  onDone:opts.onDone};
 $('navalOverlay').style.display='flex';
 $('navalTitle').textContent=`⚓ Морской бой у ${SETTLEMENTS[fleetA.at][S_NAME]} · ${C[fleetA.owner].flag} ${C[fleetA.owner].name} против ${C[fleetB.owner].flag} ${C[fleetB.owner].name}`;
 drawNaval();renderNavalPanel();
 if(!NB.controlAtk)setTimeout(()=>aiNavalTurn('atk'),700);
}
function navalUnitAt(x,y){return NB.units.find(u=>u.count>0&&u.x===x&&u.y===y)}
function navalHexCenter(x,y,w,h){
 const size=Math.min(w/(NBW*1.78),h/(NBH*1.52));
 const ox=(w-size*Math.sqrt(3)*(NBW+0.5))/2+size*0.9,oy=Math.max(size,(h-size*(1.5*(NBH-1)+2))/2+size);
 return [ox+size*Math.sqrt(3)*(x+0.5*(y&1)),oy+size*1.5*y,size];
}
function drawNaval(){
 if(!NB)return;
 const cv=$('navalCanvas'),wrap=$('navalWrap');
 const w=wrap.clientWidth||800,h=wrap.clientHeight||450,dpr=Math.min(2,devicePixelRatio||1);
 cv.width=w*dpr;cv.height=h*dpr;cv.style.width=w+'px';cv.style.height=h+'px';
 const ctx=cv.getContext('2d');ctx.scale(dpr,dpr);
 const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#1d4e6e');grad.addColorStop(1,'#0e2c44');
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 const now=performance.now();
 for(let y=0;y<NBH;y++)for(let x=0;x<NBW;x++){
  const [cx,cy,size]=navalHexCenter(x,y,w,h);
  ctx.beginPath();
  for(let k=0;k<6;k++){const a=Math.PI/180*(60*k-30);const px=cx+size*0.96*Math.cos(a),py=cy+size*0.96*Math.sin(a);k?ctx.lineTo(px,py):ctx.moveTo(px,py)}
  ctx.closePath();
  const coast=x===NBW-1;
  ctx.fillStyle=coast?'#8a7a4a':`rgba(70,150,200,${0.10+0.06*Math.sin(now/700+x+y)})`;
  ctx.fill();ctx.strokeStyle='rgba(180,220,255,.35)';ctx.stroke();
  if(coast){ctx.font=`${size*0.7}px system-ui`;ctx.textAlign='center';ctx.fillText('🏖️',cx,cy+size*0.25)}
  if(NB.sel&&!NB.sel.acted&&hexDist(NB.sel,{x,y})<=SHIPS[NB.sel.type].move&&!navalUnitAt(x,y)){
   ctx.fillStyle='rgba(120,255,150,.28)';ctx.fill();
  }
 }
 for(const u of NB.units){
  if(u.count<=0)continue;
  const [cx,cy,size]=navalHexCenter(u.x,u.y,w,h);
  const bob=Math.sin(now/500+u.x)*2;
  ctx.save();ctx.translate(cx,cy+bob);
  if(u.side==='def')ctx.scale(-1,1);
  // корпус корабля
  ctx.fillStyle=u.side==='atk'?'#3a4a63':'#633a3a';
  ctx.beginPath();ctx.moveTo(-size*0.62,size*0.22);ctx.lineTo(size*0.55,size*0.22);ctx.lineTo(size*0.38,size*0.42);ctx.lineTo(-size*0.42,size*0.42);ctx.closePath();ctx.fill();
  ctx.fillStyle='#d7e0ee';ctx.fillRect(-size*0.18,-size*0.08,size*0.34,size*0.3);
  ctx.strokeStyle='#222';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(size*0.05,-size*0.05);ctx.lineTo(size*0.55,-size*0.22);ctx.stroke();
  if(u.type==='sub'){ctx.fillStyle='#2c3c56';ctx.beginPath();ctx.ellipse(0,size*0.3,size*0.55,size*0.18,0,0,7);ctx.fill();
   ctx.fillRect(-size*0.08,-size*0.12,size*0.16,size*0.3)}
  if(u.type==='transport'){ctx.fillStyle='#b8860b';ctx.fillRect(-size*0.45,-size*0.12,size*0.5,size*0.34)}
  ctx.restore();
  ctx.font=`bold ${Math.max(11,size*0.42)}px system-ui`;ctx.textAlign='center';
  ctx.fillStyle='#fff';ctx.strokeStyle='rgba(0,0,0,.7)';ctx.lineWidth=3;
  const label=SHIPS[u.type].icon+'×'+u.count;
  ctx.strokeText(label,cx,cy-size*0.55);ctx.fillText(label,cx,cy-size*0.55);
  // hp bar
  const frac=clamp(u.hp/(u.count*u.hpEach),0,1);
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(cx-size*0.5,cy+size*0.52,size,5);
  ctx.fillStyle=frac>0.5?'#7dd87d':frac>0.25?'#f0c040':'#e05a4a';ctx.fillRect(cx-size*0.5,cy+size*0.52,size*frac,5);
  if(NB.sel===u){ctx.beginPath();ctx.arc(cx,cy,size*0.85,0,7);ctx.strokeStyle='#ffd76a';ctx.lineWidth=2.5;ctx.stroke()}
 }
}
function renderNavalPanel(){
 if(!NB)return;
 $('navalInfo').innerHTML=`Раунд ${NB.round} · ход: <b>${NB.sideTurn==='atk'?C[NB.a.owner].name:C[NB.b.owner].name}</b><br>
  <span class="small">Выбери корабль, затем гекс моря или врага в радиусе. Подлодка торпедой сильно бьёт крейсеры и транспорты. Берег справа — обстрел города делается с карты кнопкой флота.</span>`;
 $('navalUnits').innerHTML=NB.units.filter(u=>u.count>0).map(u=>
  `<button class="unitBtn ${NB.sel===u?'sel':''} ${u.acted?'done':''}" onclick="navalSelect('${u.id}')" ${u.side!==NB.sideTurn?'disabled':''}>
   ${u.side==='atk'?'🔵':'🔴'} ${SHIPS[u.type].icon} ${SHIPS[u.type].name} ×${u.count}
   <span class="small">❤${Math.max(0,Math.round(u.hp))} · ход ${SHIPS[u.type].move} · дальн. ${SHIPS[u.type].range}</span></button>`).join('');
}
function navalSelect(id){
 if(!NB)return;
 const u=NB.units.find(x=>x.id===id);
 if(u&&u.side===NB.sideTurn&&((NB.sideTurn==='atk'&&NB.controlAtk)||(NB.sideTurn==='def'&&NB.controlDef))){NB.sel=u;drawNaval();renderNavalPanel()}
}
function navalAttack(att,def){
 const sh=SHIPS[att.type];
 let power=att.count*sh.atk*(0.8+Math.random()*0.45);
 if(sh.torpedo&&(def.type==='cruiser'||def.type==='transport'))power*=1.9;
 if(def.type==='sub'&&att.type!=='destroyer')power*=0.55;
 const dmg=Math.max(1,Math.round(power));
 def.hp-=dmg;def.count=Math.max(0,Math.ceil(def.hp/def.hpEach));
 att.acted=true;att.moved=true;
 beep(180,0.18,'sawtooth',0.05);
 log(`⚓ ${SHIPS[att.type].name} бьёт по «${SHIPS[def.type].name}»: −${dmg}.`);
}
function navalClick(e){
 if(!NB||NB.over)return;
 const controlled=(NB.sideTurn==='atk'&&NB.controlAtk)||(NB.sideTurn==='def'&&NB.controlDef);
 if(!controlled)return;
 const rect=$('navalCanvas').getBoundingClientRect();
 const mx=e.clientX-rect.left,my=e.clientY-rect.top;
 let best=null,bd=1e9;
 for(let y=0;y<NBH;y++)for(let x=0;x<NBW;x++){
  const [cx,cy]=navalHexCenter(x,y,rect.width,rect.height);
  const d=Math.hypot(cx-mx,cy-my);if(d<bd){bd=d;best=[x,y]}
 }
 if(!best)return;
 const [x,y]=best,clicked=navalUnitAt(x,y);
 if(clicked&&clicked.side===NB.sideTurn){NB.sel=clicked;drawNaval();renderNavalPanel();return}
 const u=NB.sel;if(!u||u.acted)return;
 if(clicked&&clicked.side!==NB.sideTurn){
  if(hexDist(u,clicked)<=SHIPS[u.type].range){navalAttack(u,clicked);NB.sel=null;drawNaval();renderNavalPanel();checkNavalEnd()}
  else hint('Враг вне радиуса огня — подойди ближе.');
  return;
 }
 if(!clicked&&hexDist(u,{x,y})<=SHIPS[u.type].move&&x<NBW-1){u.x=x;u.y=y;u.moved=true;drawNaval();renderNavalPanel()}
}
function checkNavalEnd(){
 if(!NB||NB.over)return false;
 const aAlive=NB.units.filter(u=>u.side==='atk'&&u.count>0),bAlive=NB.units.filter(u=>u.side==='def'&&u.count>0);
 if(aAlive.length&&bAlive.length&&NB.round<=10)return false;
 NB.over=true;
 const win=bAlive.length===0||(aAlive.length&&NB.round>10&&fleetPower(NB.a)>=fleetPower(NB.b));
 const apply=(fleet,side)=>{
  for(const k in SHIPS){const u=NB.units.find(x=>x.side===side&&x.type===k);fleet.ships[k]=u?u.count:0}
  if(fleetShipsCount(fleet)===0){fleet.cargo=0;fleets=fleets.filter(f=>f!==fleet)}
 };
 apply(NB.a,'atk');apply(NB.b,'def');
 log(win?`🏆 Морская победа: ${C[NB.a.owner].name}!`:`⚓ Флот ${C[NB.a.owner].name} отступил.`,true);
 setTimeout(()=>{
  $('navalOverlay').style.display='none';
  const cb=NB.onDone;NB=null;paintMap();
  if(cb)cb(win);
 },900);
 drawNaval();renderNavalPanel();
 return true;
}
function endNavalTurn(){
 if(!NB||NB.over)return;
 if(checkNavalEnd())return;
 NB.sideTurn=NB.sideTurn==='atk'?'def':'atk';
 if(NB.sideTurn==='atk')NB.round++;
 NB.sel=null;
 for(const u of NB.units)if(u.side===NB.sideTurn){u.acted=false;u.moved=false}
 drawNaval();renderNavalPanel();
 if(checkNavalEnd())return;
 const controlled=(NB.sideTurn==='atk'&&NB.controlAtk)||(NB.sideTurn==='def'&&NB.controlDef);
 if(!controlled)setTimeout(()=>aiNavalTurn(NB.sideTurn),650);
}
function aiNavalTurn(side){
 if(!NB||NB.over||NB.sideTurn!==side)return;
 const units=NB.units.filter(u=>u.side===side&&u.count>0);
 let idx=0;
 const step=()=>{
  if(!NB||NB.over)return;
  if(idx>=units.length){endNavalTurn();return}
  const u=units[idx++];
  if(u.count>0&&!u.acted){
   const foes=NB.units.filter(e=>e.side!==side&&e.count>0);
   const inRange=foes.filter(e=>hexDist(u,e)<=SHIPS[u.type].range);
   if(inRange.length)navalAttack(u,inRange.sort((a,b)=>a.hp-b.hp)[0]);
   else{
    const target=foes.sort((a,b)=>hexDist(u,a)-hexDist(u,b))[0];
    if(target){
     let best=[u.x,u.y],bs=1e9;
     for(let y=0;y<NBH;y++)for(let x=0;x<NBW-1;x++){
      if(hexDist(u,{x,y})>SHIPS[u.type].move||navalUnitAt(x,y))continue;
      const sc=hexDist({x,y},target);if(sc<bs){bs=sc;best=[x,y]}
     }
     u.x=best[0];u.y=best[1];u.moved=true;
     const now=foes.filter(e=>e.count>0&&hexDist(u,e)<=SHIPS[u.type].range);
     if(now.length)navalAttack(u,now[0]);else u.acted=true;
    }
   }
  }
  drawNaval();renderNavalPanel();
  if(checkNavalEnd())return;
  setTimeout(step,480);
 };
 step();
}
function autoNaval(){
 if(!NB)return;
 while(NB&&!NB.over&&NB.round<=10){
  for(const u of NB.units.filter(x=>x.count>0)){
   const foes=NB.units.filter(e=>e.side!==u.side&&e.count>0);
   if(foes.length)navalAttack(u,foes[Math.floor(Math.random()*foes.length)]);
  }
  NB.round++;
  if(checkNavalEnd())break;
 }
}
function applyLanding(ci,fleetId){
 const f=fleets.find(x=>x.id===fleetId&&x.owner===ci);if(!f)return 'Флот не найден';
 const tgt=f.at;
 if(S[tgt].owner===ci){ // выгрузка дома
  S[tgt].gar+=f.cargo;const n=f.cargo;f.cargo=0;paintMap();return `Выгружено дивизий: ${n}`;
 }
 if(!atWar(ci,S[tgt].owner))return 'Сначала объяви войну';
 if(f.cargo<1)return 'На транспортах нет дивизий — погрузи в своём порту';
 const force=f.cargo,defCountry=S[tgt].owner;
 const finish=res=>{
  f.cargo=0;
  if(res.win){
   S[tgt].owner=ci;S[tgt].gar=Math.max(1,res.atkSurvivors);S[tgt].fort=Math.max(0,S[tgt].fort-1);
   log(`🏖️ Морской десант взял ${SETTLEMENTS[tgt][S_NAME]}!`,true);
   captureWave(SETTLEMENTS[tgt][S_X],SETTLEMENTS[tgt][S_Y],C[ci].color);
  }else{
   S[tgt].gar=Math.max(0,res.defSurvivors);f.cargo=res.atkSurvivors;
   log(`🏖️ Десант у ${SETTLEMENTS[tgt][S_NAME]} отбит.`,true);
  }
  updateRegionOwners();paintMap();if(selSettle>=0)renderSelCard();
  if(mode==='online')NET.broadcastSnapshot();
 };
 if(isHumanCountry(ci)&&mode!=='online'){
  openBattle({src:tgt,tgt,force,atkCountry:ci,defCountry,controlAtk:true,controlDef:mode==='hotseat'&&isHumanCountry(defCountry),onFinish:finish});
 }else{
  const r=autoResolveBattle(force,C[ci].tier,S[tgt].gar,C[defCountry].tier,S[tgt].fort,SETTLEMENTS[tgt][S_TYPE]);
  finish({win:r.win,atkSurvivors:force-r.atkLoss,defSurvivors:S[tgt].gar-r.defLoss});
 }
 return true;
}
