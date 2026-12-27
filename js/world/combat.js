'use strict';
/* --- бой: дроны, маги, заклинания --- */
UTYPES.drone={name:'Дроны',icon:'🛸',move:6,range:2,atk:7,hp:5,def:0};
UTYPES.mage={name:'Маги',icon:'🧙',move:3,range:3,atk:8,hp:6,def:1};
UTYPES.para={name:'Десант',icon:'🪂',move:4,range:1,atk:7,hp:10,def:1};
const _makeBattleSetup=makeBattleSetup;
makeBattleSetup=function(src,tgt,force,atkCountry,defCountry,seed){
 const setup=_makeBattleSetup(src,tgt,force,atkCountry,defCountry,seed);
 // разведку частично заменяем дронами, добавляем мага при включённой магии
 for(const u of setup.units){
  const owner=u.side==='atk'?atkCountry:defCountry;
  if(u.type==='rec'&&w3c(owner)&&w3c(owner).drones>0)u.type='drone';
 }
 if(magicOn){
  for(const side of ['atk','def']){
   const owner=side==='atk'?atkCountry:defCountry;
   if(w3c(owner)&&w3c(owner).mana>=15){
    const base=side==='atk'?{x:0,y:4}:{x:setup.town.x,y:setup.town.y};
    setup.units.push({id:100+setup.units.length,type:'mage',side,count:1,x:base.x,y:base.y,
     hp:UTYPES.mage.hp,hpEach:UTYPES.mage.hp,acted:false,moved:false});
   }
  }
  const used=new Set();
  for(const u of setup.units){let g=0;
   while(used.has(u.x+','+u.y)&&g++<80){u.y=(u.y+1)%BH;if(u.y===0)u.x=clamp(u.x+(u.side==='atk'?1:-1),0,BW-1)}
   used.add(u.x+','+u.y)}
 }
 return setup;
};
function castBattleSpell(spell){
 if(!B||B.over||!magicOn)return;
 const side=B.sideTurn,owner=side==='atk'?B.atkCountry:B.defCountry,w=w3c(owner);
 const costs={fireball:20,heal:15,shield:15,teleport:25};
 if(!w||w.mana<costs[spell]){hint('Не хватает маны ✨');return}
 const sel=B.units.find(u=>u.id===B.sel);
 if(spell==='fireball'){
  const foes=aliveUnits(side==='atk'?'def':'atk');if(!foes.length)return;
  const target=foes.sort((a,b)=>a.hp-b.hp)[0];
  w.mana-=costs[spell];const lost=applyDamage(target,16);
  B.floaters.push({x:target.x,y:target.y,text:'🔥-16',t0:performance.now(),color:'#ffb347'});
  blogPush('🔥✨ Огненный шар по «'+UTYPES[target.type].name+'»: −16'+(lost?' ☠'+lost:''));
 }else if(spell==='heal'){
  if(!sel||sel.side!==side){hint('Выбери свой отряд для лечения');return}
  w.mana-=costs[spell];sel.hp=Math.min(sel.count*sel.hpEach,sel.hp+14);
  B.floaters.push({x:sel.x,y:sel.y,text:'💚+14',t0:performance.now(),color:'#8ee69a'});
  blogPush('💚✨ Лечение отряда «'+UTYPES[sel.type].name+'»');
 }else if(spell==='shield'){
  if(!sel||sel.side!==side){hint('Выбери свой отряд для щита');return}
  w.mana-=costs[spell];sel.hp+=10;sel.hpEach+=2;
  blogPush('🛡️✨ Магический щит на «'+UTYPES[sel.type].name+'»');
 }else if(spell==='teleport'){
  if(!sel||sel.side!==side){hint('Выбери свой отряд для телепорта');return}
  w.mana-=costs[spell];
  const empty=[];for(let y=0;y<BH;y++)for(let x=0;x<BW;x++)if(!unitAt(x,y))empty.push([x,y]);
  empty.sort((a,b)=>hexDist({x:a[0],y:a[1]},B.town)-hexDist({x:b[0],y:b[1]},B.town));
  if(empty.length){sel.x=empty[0][0];sel.y=empty[0][1];sel.moved=false}
  blogPush('🌀✨ Телепорт отряда «'+UTYPES[sel.type].name+'» к городу!');
 }
 if(B.pvp)NET.sendBattleAction({kind:'spell',spell,sel:B.sel});
 afterBattleAction();
}
const _applyRemoteBattleAction=applyRemoteBattleAction;
applyRemoteBattleAction=function(a){
 if(a.kind==='spell'){B.sel=a.sel;const keep=B.sideTurn;castBattleSpellRemote(a.spell);return}
 _applyRemoteBattleAction(a);
};
function castBattleSpellRemote(spell){
 // соперник уже потратил ману у себя; здесь повторяем эффект без проверки маны
 const w=w3c(B.sideTurn==='atk'?B.atkCountry:B.defCountry);if(w)w.mana+=({fireball:20,heal:15,shield:15,teleport:25}[spell]||0);
 castBattleSpell(spell);
}
function injectBattleButtons(){
 const head=$('battleHead');if(!head||$('btnSpell'))return;
 const b=document.createElement('button');b.id='btnSpell';b.textContent='✨ Заклинания';
 b.onclick=()=>{
  if(!magicOn){hint('Магия выключена в настройках');return}
  showPanel('✨ Заклинания',`<div class="row"><button onclick="castBattleSpell('fireball');document.getElementById('panelOverlay').style.display='none'">🔥 Огненный шар ✨20</button></div>
  <div class="row"><button onclick="castBattleSpell('heal');document.getElementById('panelOverlay').style.display='none'">💚 Лечение ✨15</button>
  <button onclick="castBattleSpell('shield');document.getElementById('panelOverlay').style.display='none'">🛡️ Щит ✨15</button></div>
  <div class="row"><button onclick="castBattleSpell('teleport');document.getElementById('panelOverlay').style.display='none'">🌀 Телепорт к городу ✨25</button></div>
  <div class="small">Для лечения/щита/телепорта сначала выбери свой отряд.</div>`);
 };
 head.insertBefore(b,$('btnAutoBattle'));
}
