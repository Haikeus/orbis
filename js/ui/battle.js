'use strict';
/* ===== отрисовка боя: поле в духе «Героев» и «Веснота» (процедурная графика) ===== */
let battleGeom={size:30,ox:0,oy:0};
let battleLoopOn=false,terrainCache=null,terrainCacheKey='';
let sfxMuted=false;try{sfxMuted=localStorage.getItem('ef_mute')==='1'}catch(e){}
const REDUCED_MOTION=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function resizeBattle(){
 const wrap=$('battleWrap'),cv=$('battleCanvas');
 const w=wrap.clientWidth||800,h=wrap.clientHeight||500;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
 cv.style.width=w+'px';cv.style.height=h+'px';
 cv.dataset.dpr=dpr;cv.dataset.w=w;cv.dataset.h=h;
 const size=Math.min(w/(BW*1.78),h/(BH*1.52));
 battleGeom={size,ox:(w-size*Math.sqrt(3)*(BW+0.5))/2+size*0.9,oy:Math.max(size*1.05,(h-size*(1.5*(BH-1)+2))/2+size)};
 terrainCacheKey='';
}
window.addEventListener('resize',()=>{if(B){resizeBattle();drawBattle()}});
function hexCenter(x,y){
 const s=battleGeom.size;
 return [battleGeom.ox+s*Math.sqrt(3)*(x+0.5*(y&1)),battleGeom.oy+s*1.5*y];
}
function hexCenterF(fx,fy){ // fx = x+0.5*(y&1), fy = y (для плавного движения)
 const s=battleGeom.size;
 return [battleGeom.ox+s*Math.sqrt(3)*fx,battleGeom.oy+s*1.5*fy];
}
function hexPath(ctx,cx,cy,s){
 ctx.beginPath();
 for(let i=0;i<6;i++){
  const a=Math.PI/180*(60*i-30);
  const px=cx+s*Math.cos(a),py=cy+s*Math.sin(a);
  i?ctx.lineTo(px,py):ctx.moveTo(px,py);
 }
 ctx.closePath();
}
function hexSeed(x,y){return hashStr((B?B.seedVal||B.seed||0:0)+':'+x+','+y)}
function seededPts(x,y,n,spread){
 const rng=mulberry(hexSeed(x,y));const pts=[];
 for(let i=0;i<n;i++)pts.push([(rng()*2-1)*spread,(rng()*2-1)*spread*0.82,rng()]);
 return pts;
}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
 ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
/* --- звук: процедурные эффекты --- */
function sfxNoise(dur,freq,gain){
 if(sfxMuted)return;
 try{
  if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();
  if(AC.state==='suspended')AC.resume();
  const len=Math.max(1,AC.sampleRate*dur),buf=AC.createBuffer(1,len,AC.sampleRate);
  const d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  const src=AC.createBufferSource();src.buffer=buf;
  const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=freq||900;
  const g=AC.createGain();g.gain.setValueAtTime(gain||0.12,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
  src.connect(f);f.connect(g);g.connect(AC.destination);src.start();
 }catch(e){}
}
function sfxShot(kind){
 if(kind==='art'){sfxNoise(0.5,300,0.22);beep(70,0.35,'sine',0.10)}
 else if(kind==='tank'){sfxNoise(0.32,500,0.18);beep(95,0.22,'sine',0.08)}
 else if(kind==='air'){sfxNoise(0.8,220,0.26);beep(55,0.6,'sine',0.12)}
 else sfxNoise(0.14,1600,0.10);
}
/* --- инициализация эффектов боя --- */
function initBattleFx(){
 B.fx={parts:[],projs:[],plane:null,shake:0,hover:null,blog:[]};
 for(const u of B.units){
  u.vx=u.x+0.5*(u.y&1);u.vy=u.y;u.face=u.side==='atk'?1:-1;
  u.hpShown=u.hp;u.deadT=0;
 }
 ensureBattleDom();
 hideBattleBanner();hideBattleResult();
 blogPush('⚔️ Бой за '+SETTLEMENTS[B.tgt][S_NAME]+' начался.');
 showBattleBanner('⚔️ Бой за '+SETTLEMENTS[B.tgt][S_NAME],
  C[B.atkCountry].flag+' '+C[B.atkCountry].name+' → '+C[B.defCountry].flag+' '+C[B.defCountry].name,'#ffd76a');
 ensureBattleLoop();
}
function blogPush(t){if(B&&B.fx){B.fx.blog.unshift(t);if(B.fx.blog.length>14)B.fx.blog.pop()}}
function ensureBattleDom(){
 const wrap=$('battleWrap');
 if(!$('battleBanner')){
  const b=document.createElement('div');b.id='battleBanner';wrap.appendChild(b);
  const r=document.createElement('div');r.id='battleResult';wrap.appendChild(r);
  const tip=document.createElement('div');tip.id='battleTip';wrap.appendChild(tip);
 }
 const btn=$('btnSfx');
 if(btn&&!btn.dataset.wired){btn.dataset.wired=1;
  const upd=()=>btn.textContent=sfxMuted?'🔇 Звук':'🔊 Звук';upd();
  btn.onclick=()=>{sfxMuted=!sfxMuted;try{localStorage.setItem('ef_mute',sfxMuted?'1':'0')}catch(e){}upd();
   if(!sfxMuted)sfxShot('inf')};
 }
 const cv=$('battleCanvas');
 if(!cv.dataset.hoverWired){cv.dataset.hoverWired=1;
  cv.addEventListener('pointermove',e=>{
   if(!B||!B.fx)return;
   const rect=cv.getBoundingClientRect();
   const mx=e.clientX-rect.left,my=e.clientY-rect.top;
   let best=null,bd=1e9;
   for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){
    const [cx,cy]=hexCenter(x,y),d=Math.hypot(cx-mx,cy-my);
    if(d<bd){bd=d;best=[x,y]}
   }
   B.fx.hover=(best&&bd<battleGeom.size*1.05)?best:null;
   const tip=$('battleTip');
   if(B.fx.hover){
    const [hx,hy]=B.fx.hover,t=TER[B.terrain[hy][hx]],u=unitAt(hx,hy);
    let html='<b>'+t.name+'</b>'+(t.def>0?' · защита +'+t.def:t.def<0?' · защита '+t.def:'')+
     ' · ход '+t.cost;
    if(hx===B.town.x&&hy===B.town.y)html+='<br>🏰 '+SETTLEMENTS[B.tgt][S_NAME]+
     ' · укрепления '+B.fort;
    if(u)html+='<br>'+UTYPES[u.type].icon+' '+UTYPES[u.type].name+' ×'+u.count+
     ' · ❤'+Math.max(0,u.hp)+' · '+(u.side==='atk'?C[B.atkCountry].name:C[B.defCountry].name);
    tip.innerHTML=html;tip.style.display='block';
    const wr=wrap.getBoundingClientRect();
    tip.style.left=clamp(mx+14,4,wr.width-190)+'px';
    tip.style.top=clamp(my+14,4,wr.height-80)+'px';
   }else tip.style.display='none';
  });
  cv.addEventListener('pointerleave',()=>{const tip=$('battleTip');if(tip)tip.style.display='none';
   if(B&&B.fx)B.fx.hover=null});
 }
}
let bannerTimer=null;
function showBattleBanner(title,sub,color){
 ensureBattleDom();
 const b=$('battleBanner');if(!b)return;
 b.innerHTML='<div class="bbTitle" style="color:'+(color||'#ffd76a')+'">'+title+'</div>'+
  (sub?'<div class="bbSub">'+sub+'</div>':'');
 b.classList.remove('show');void b.offsetWidth;b.classList.add('show');
 clearTimeout(bannerTimer);
 bannerTimer=setTimeout(()=>b.classList.remove('show'),1900);
}
function hideBattleBanner(){const b=$('battleBanner');if(b)b.classList.remove('show')}
function showBattleResult(win,why){
 ensureBattleDom();
 const r=$('battleResult');if(!r)return;
 r.innerHTML='<div class="brIcon">'+(win?'🏆':'🛡️')+'</div>'+
  '<div class="brTitle" style="color:'+(win?'#ffd76a':'#9fd4ff')+'">'+
  SETTLEMENTS[B.tgt][S_NAME]+(win?' взят!':' устоял')+'</div>'+
  '<div class="brSub">'+why+'</div>';
 r.classList.add('show');
}
function hideBattleResult(){const r=$('battleResult');if(r)r.classList.remove('show')}
/* --- частицы и снаряды --- */
function spawnParts(cx,cy,n,colors,speed,life,size,grav){
 if(!B||!B.fx)return;
 for(let i=0;i<n;i++){
  const a=Math.random()*Math.PI*2,v=speed*(0.3+Math.random()*0.9);
  B.fx.parts.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-speed*0.35,
   t0:performance.now(),life:life*(0.6+Math.random()*0.8),
   color:colors[Math.floor(Math.random()*colors.length)],
   size:size*(0.6+Math.random()),grav:grav||0});
 }
 if(B.fx.parts.length>420)B.fx.parts.splice(0,B.fx.parts.length-420);
}
function spawnExplosion(cx,cy,s,big){
 spawnParts(cx,cy,big?46:26,['#fff3b0','#ffb347','#ff7a3c','#e64533'],s*(big?2.6:1.9),620,s*0.13,s*2.2);
 spawnParts(cx,cy-s*0.1,big?20:12,['rgba(70,70,75,.75)','rgba(110,110,115,.65)','rgba(50,50,55,.8)'],
  s*0.8,1300,s*0.22,-s*0.7);
 spawnParts(cx,cy,10,['#8a6b45','#6e5638','#a8895c'],s*2.4,780,s*0.07,s*3.4);
 if(B&&B.fx&&!REDUCED_MOTION)B.fx.shake=Math.max(B.fx.shake,big?7:3.5);
}
function spawnAttackFx(att,def,dmg,isCounter){
 if(!B||!B.fx)return;
 att.face=def.x>=att.x?1:-1;
 const s=battleGeom.size;
 const [ax,ay]=hexCenterF(att.vx!==undefined?att.vx:att.x,att.vy!==undefined?att.vy:att.y);
 const [dx,dy]=hexCenter(def.x,def.y);
 const mx=ax+att.face*s*0.52,my=ay-s*0.30;
 // вспышка выстрела
 spawnParts(mx,my,7,['#fff7c0','#ffd76a','#ff9a3c'],s*1.5,170,s*0.11,0);
 const dist=hexDist(att,def);
 const kind=att.type==='art'?'shell':(dist>1?'tracer':'burst');
 B.fx.projs.push({x1:mx,y1:my,x2:dx,y2:dy-s*0.1,t0:performance.now(),
  dur:kind==='shell'?640:kind==='tracer'?300:200,kind,impacted:false,
  big:att.type==='art'||att.type==='tank'||dmg>=16});
 if(!isCounter)sfxShot(att.type==='art'?'art':att.type==='tank'?'tank':'inf');
}
function spawnAirstrikeFx(target){
 if(!B||!B.fx)return;
 const [tx,ty]=hexCenter(target.x,target.y);
 B.fx.plane={t0:performance.now(),dur:REDUCED_MOTION?500:1250,tx,ty,bombed:false};
 setTimeout(()=>{if(B){const s=battleGeom.size;spawnExplosion(tx,ty,s,true);sfxShot('air')}},REDUCED_MOTION?250:680);
}
/* --- местность --- */
function drawTree(ctx,x,y,h,rng,pine){
 ctx.fillStyle='rgba(20,40,18,.35)';
 ctx.beginPath();ctx.ellipse(x+h*0.12,y+h*0.05,h*0.30,h*0.10,0,0,7);ctx.fill();
 ctx.fillStyle='#5d4230';ctx.fillRect(x-h*0.035,y-h*0.22,h*0.07,h*0.24);
 if(pine){
  const greens=['#1f4d2a','#276133','#2f7040'];
  for(let i=0;i<3;i++){
   const w=h*(0.46-i*0.11),top=y-h*(0.55+i*0.26),bot=y-h*(0.12+i*0.24);
   ctx.fillStyle=greens[i];
   ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-w/2,bot);
   ctx.quadraticCurveTo(x,bot-h*0.07,x+w/2,bot);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(255,255,220,.10)';
   ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-w/2,bot);ctx.lineTo(x,bot);ctx.closePath();ctx.fill();
  }
 }else{
  const greens=['#2c6b34','#37803f','#46934a'];
  for(let i=0;i<5;i++){
   const a=rng()*Math.PI*2,r=h*(0.10+rng()*0.16);
   ctx.fillStyle=greens[i%3];
   ctx.beginPath();ctx.arc(x+Math.cos(a)*r,y-h*0.55+Math.sin(a)*r*0.7,h*(0.20+rng()*0.10),0,7);ctx.fill();
  }
  ctx.fillStyle='rgba(255,255,220,.14)';
  ctx.beginPath();ctx.arc(x-h*0.10,y-h*0.66,h*0.16,0,7);ctx.fill();
 }
}
function drawHouse(ctx,x,y,w,h,roof,wall,rng){
 ctx.fillStyle='rgba(30,25,15,.32)';
 ctx.beginPath();ctx.ellipse(x+w*0.08,y+h*0.06,w*0.58,h*0.16,0,0,7);ctx.fill();
 ctx.fillStyle=wall;ctx.fillRect(x-w/2,y-h,w,h);
 ctx.fillStyle='rgba(0,0,0,.13)';ctx.fillRect(x,y-h,w/2,h);
 ctx.fillStyle=roof;
 ctx.beginPath();ctx.moveTo(x-w*0.62,y-h);ctx.lineTo(x,y-h*1.55);ctx.lineTo(x+w*0.62,y-h);
 ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.16)';
 ctx.beginPath();ctx.moveTo(x-w*0.62,y-h);ctx.lineTo(x,y-h*1.55);ctx.lineTo(x,y-h);ctx.closePath();ctx.fill();
 ctx.fillStyle='#ffe9a8';
 const cols=Math.max(1,Math.floor(w/9));
 for(let i=0;i<cols;i++)for(let j=0;j<Math.max(1,Math.floor(h/11));j++)
  if(rng()<0.8)ctx.fillRect(x-w/2+3+i*(w-6)/cols,y-h+3+j*10,3.4,4.6);
 ctx.fillStyle='#4a3524';ctx.fillRect(x-2.2,y-h*0.42,4.4,h*0.42);
}
function drawTownHex(ctx,cx,cy,s,x,y,isMain,time){
 const rng=mulberry(hexSeed(x,y)^0x9e37);
 // мощёная земля
 ctx.fillStyle='rgba(196,172,128,.55)';
 ctx.beginPath();ctx.ellipse(cx,cy+s*0.08,s*0.82,s*0.60,0,0,7);ctx.fill();
 ctx.fillStyle='rgba(120,100,70,.35)';
 for(const [px,py] of seededPts(x,y,16,s*0.7)){
  ctx.beginPath();ctx.ellipse(cx+px,cy+py*0.7,s*0.055,s*0.032,0,0,7);ctx.fill();
 }
 const roofs=['#a34a3a','#8c4a34','#b35a41','#7a5a8c','#5a6e8c'];
 const walls=['#e8dcc2','#dcc9a4','#efe4cc','#d8c4ae'];
 if(!isMain){
  const spots=[[-0.34,0.18,0.42],[0.30,0.26,0.48],[0.02,-0.05,0.38]];
  for(const [ox,oy,sc] of spots)
   drawHouse(ctx,cx+ox*s,cy+oy*s,s*sc,s*sc*0.72,roofs[Math.floor(rng()*roofs.length)],
    walls[Math.floor(rng()*walls.length)],rng);
  drawTree(ctx,cx-s*0.55,cy+s*0.30,s*0.5,rng,rng()<0.5);
  return;
 }
 // главный населённый пункт: городок с ратушей/церковью и стенами по типу и укреплениям
 const type=B.settleType||0,fort=B.fort||0;
 if(type>=2||fort>0){
  ctx.strokeStyle='rgba(105,98,88,.95)';ctx.lineWidth=Math.max(3,s*0.085);
  ctx.beginPath();ctx.ellipse(cx,cy+s*0.10,s*0.84,s*0.62,0,Math.PI*0.08,Math.PI*0.92);ctx.stroke();
  ctx.strokeStyle='rgba(150,142,128,.9)';ctx.lineWidth=Math.max(1.6,s*0.04);
  ctx.beginPath();ctx.ellipse(cx,cy+s*0.08,s*0.84,s*0.62,0,Math.PI*0.08,Math.PI*0.92);ctx.stroke();
  for(const a of [0.25,0.5,0.75]){
   const tx=cx+Math.cos(Math.PI*a)*s*0.84,ty=cy+s*0.10+Math.sin(Math.PI*a)*s*0.62;
   ctx.fillStyle='#8d8474';ctx.fillRect(tx-s*0.075,ty-s*0.24,s*0.15,s*0.26);
   ctx.fillStyle='#6e6656';ctx.fillRect(tx-s*0.095,ty-s*0.30,s*0.19,s*0.07);
  }
 }
 const spots=[[-0.48,0.30,0.40],[-0.16,0.38,0.46],[0.22,0.36,0.44],[0.52,0.24,0.38],
              [-0.36,-0.02,0.42],[0.40,-0.04,0.46]];
 for(const [ox,oy,sc] of spots)
  drawHouse(ctx,cx+ox*s,cy+oy*s,s*sc,s*sc*(0.75+rng()*0.5),
   roofs[Math.floor(rng()*roofs.length)],walls[Math.floor(rng()*walls.length)],rng);
 // церковь с колокольней
 const chx=cx-s*0.05,chy=cy+s*0.02;
 drawHouse(ctx,chx,chy,s*0.44,s*0.40,'#7a4a5e','#f0e6d2',rng);
 ctx.fillStyle='#e6dbc4';ctx.fillRect(chx+s*0.13,chy-s*0.86,s*0.17,s*0.86);
 ctx.fillStyle='#4a5a72';
 ctx.beginPath();ctx.moveTo(chx+s*0.10,chy-s*0.86);ctx.lineTo(chx+s*0.215,chy-s*1.22);
 ctx.lineTo(chx+s*0.33,chy-s*0.86);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#3a3a3a';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.moveTo(chx+s*0.215,chy-s*1.30);ctx.lineTo(chx+s*0.215,chy-s*1.16);
 ctx.moveTo(chx+s*0.175,chy-s*1.25);ctx.lineTo(chx+s*0.255,chy-s*1.25);ctx.stroke();
 ctx.fillStyle='#ffe9a8';ctx.fillRect(chx+s*0.185,chy-s*0.72,s*0.06,s*0.12);
 // ратуша с флагом защитника
 const hx=cx+s*0.30,hy=cy+s*0.10;
 drawHouse(ctx,hx,hy,s*0.40,s*0.52,'#8c3a34','#e9d9b8',rng);
 ctx.strokeStyle='#4a3524';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(hx,hy-s*0.80);ctx.lineTo(hx,hy-s*1.28);ctx.stroke();
 const wave=REDUCED_MOTION?0:Math.sin((time||0)/280)*s*0.03;
 ctx.fillStyle=(C[B.defCountry]||{color:'#8a8a8a'}).color;
 ctx.beginPath();ctx.moveTo(hx,hy-s*1.28);
 ctx.quadraticCurveTo(hx+s*0.16,hy-s*1.24+wave,hx+s*0.30,hy-s*1.18+wave);
 ctx.lineTo(hx,hy-s*1.08);ctx.closePath();ctx.fill();
 drawTree(ctx,cx-s*0.62,cy+s*0.42,s*0.46,rng,false);
 drawTree(ctx,cx+s*0.64,cy+s*0.44,s*0.42,rng,true);
}
function drawTerrainHex(ctx,cx,cy,s,x,y,time){
 const t=B.terrain[y][x],seed=hexSeed(x,y),rng=mulberry(seed);
 const v=(seed%17)/17; // вариация тона
 ctx.save();hexPath(ctx,cx,cy,s-0.6);ctx.clip();
 // базовая трава с градиентом и пятнами
 const g=ctx.createLinearGradient(cx,cy-s,cx,cy+s);
 if(t==='river'){g.addColorStop(0,'#7d9b57');g.addColorStop(1,'#5d7f45')}
 else if(t==='forest'){g.addColorStop(0,shade('#3d7040',v*14));g.addColorStop(1,'#2a552e')}
 else if(t==='hill'){g.addColorStop(0,shade('#8f9a55',v*12));g.addColorStop(1,'#6d7a42')}
 else if(t==='town'){g.addColorStop(0,shade('#6b8c4e',v*10));g.addColorStop(1,'#4f703c')}
 else{g.addColorStop(0,shade('#5c9046',v*14));g.addColorStop(1,shade('#3f6d32',v*10))}
 ctx.fillStyle=g;ctx.fillRect(cx-s,cy-s,s*2,s*2);
 for(const [px,py,r] of seededPts(x,y,7,s*0.8)){
  ctx.fillStyle=r<0.5?'rgba(255,255,200,.07)':'rgba(20,60,20,.10)';
  ctx.beginPath();ctx.ellipse(cx+px,cy+py,s*(0.14+r*0.2),s*(0.08+r*0.1),r*3,0,7);ctx.fill();
 }
 if(t==='plain'&&seed%5===0){ // поле полосами
  ctx.save();ctx.translate(cx,cy);ctx.rotate((seed%7-3)*0.22);
  for(let i=-4;i<5;i++){ctx.fillStyle=i%2?'rgba(214,178,92,.34)':'rgba(150,170,80,.30)';
   ctx.fillRect(-s,i*s*0.17,s*2,s*0.085)}
  ctx.restore();
 }
 // травинки и цветочки
 ctx.strokeStyle='rgba(34,84,34,.55)';ctx.lineWidth=Math.max(1,s*0.022);
 for(const [px,py,r] of seededPts(x^0x51,y^0x2a,13,s*0.82)){
  const bx=cx+px,by=cy+py;
  ctx.beginPath();ctx.moveTo(bx,by);
  ctx.quadraticCurveTo(bx+s*0.02,by-s*0.09,bx+(r-0.5)*s*0.09,by-s*0.13);ctx.stroke();
  if(r>0.86){ctx.fillStyle=r>0.93?'#fff2a8':'#f6c8e0';
   ctx.beginPath();ctx.arc(bx,by-s*0.14,s*0.028,0,7);ctx.fill()}
 }
 if(t==='forest'){
  const trees=seededPts(x,y,8,s*0.66).sort((a,b)=>a[1]-b[1]);
  for(const [px,py,r] of trees)drawTree(ctx,cx+px,cy+py+s*0.16,s*(0.62+r*0.42),rng,r<0.62);
 }
 if(t==='hill'){
  const hg=ctx.createRadialGradient(cx-s*0.15,cy-s*0.30,s*0.1,cx,cy+s*0.1,s*0.95);
  hg.addColorStop(0,'#b3a06a');hg.addColorStop(0.55,'#8f8552');hg.addColorStop(1,'rgba(110,120,66,0)');
  ctx.fillStyle=hg;
  ctx.beginPath();ctx.ellipse(cx,cy+s*0.14,s*0.88,s*0.62,0,0,7);ctx.fill();
  ctx.strokeStyle='rgba(90,78,45,.28)';ctx.lineWidth=Math.max(1.2,s*0.026);
  for(let i=1;i<=3;i++){ctx.beginPath();
   ctx.ellipse(cx,cy+s*0.14,s*0.88*i/3.4,s*0.62*i/3.4,0,Math.PI*1.05,Math.PI*1.95);ctx.stroke()}
  for(const [px,py,r] of seededPts(x^0x77,y,4,s*0.55)){ // камни
   ctx.fillStyle='#8d8d90';
   ctx.beginPath();ctx.moveTo(cx+px-s*0.09,cy+py+s*0.05);ctx.lineTo(cx+px-s*0.02,cy+py-s*0.08-r*s*0.04);
   ctx.lineTo(cx+px+s*0.09,cy+py+s*0.04);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.25)';
   ctx.beginPath();ctx.moveTo(cx+px-s*0.02,cy+py-s*0.08-r*s*0.04);
   ctx.lineTo(cx+px+s*0.09,cy+py+s*0.04);ctx.lineTo(cx+px,cy+py+s*0.04);ctx.closePath();ctx.fill();
  }
  drawTree(ctx,cx-s*0.42,cy+s*0.34,s*0.5,rng,true);
  drawTree(ctx,cx+s*0.48,cy+s*0.30,s*0.44,rng,false);
 }
 if(t==='river'){
  // песчаные берега и вода
  ctx.fillStyle='#c9b280';
  ctx.beginPath();ctx.ellipse(cx,cy,s*0.52,s*1.02,0.12,0,7);ctx.fill();
  const wg=ctx.createLinearGradient(cx-s*0.4,cy,cx+s*0.4,cy);
  wg.addColorStop(0,'#2a6ea8');wg.addColorStop(0.5,'#3f96cf');wg.addColorStop(1,'#256292');
  ctx.fillStyle=wg;
  ctx.beginPath();ctx.ellipse(cx,cy,s*0.42,s*1.02,0.12,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.20)';
  ctx.beginPath();ctx.ellipse(cx-s*0.13,cy,s*0.10,s*0.95,0.12,0,7);ctx.fill();
  if(y===B.roadY){ // мост, где дорога пересекает реку
   ctx.fillStyle='rgba(40,30,18,.35)';ctx.fillRect(cx-s*0.95,cy-s*0.10,s*1.9,s*0.34);
   ctx.fillStyle='#9a7648';ctx.fillRect(cx-s*0.95,cy-s*0.20,s*1.9,s*0.34);
   ctx.strokeStyle='rgba(80,58,32,.8)';ctx.lineWidth=Math.max(1.4,s*0.03);
   for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(cx+i*s*0.21,cy-s*0.20);
    ctx.lineTo(cx+i*s*0.21,cy+s*0.14);ctx.stroke()}
   ctx.strokeStyle='#6e5230';ctx.lineWidth=Math.max(2,s*0.05);
   ctx.beginPath();ctx.moveTo(cx-s*0.95,cy-s*0.20);ctx.lineTo(cx+s*0.95,cy-s*0.20);
   ctx.moveTo(cx-s*0.95,cy+s*0.14);ctx.lineTo(cx+s*0.95,cy+s*0.14);ctx.stroke();
  }
 }
 if(t==='road'){
  const bend=(rng()-0.5)*s*0.3;
  ctx.strokeStyle='#8a6f4a';ctx.lineWidth=s*0.52;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(cx-s*1.05,cy+bend*0.4);
  ctx.quadraticCurveTo(cx,cy+bend,cx+s*1.05,cy-bend*0.4);ctx.stroke();
  ctx.strokeStyle='#b39a6e';ctx.lineWidth=s*0.42;
  ctx.beginPath();ctx.moveTo(cx-s*1.05,cy+bend*0.4);
  ctx.quadraticCurveTo(cx,cy+bend,cx+s*1.05,cy-bend*0.4);ctx.stroke();
  ctx.strokeStyle='rgba(110,88,58,.75)';ctx.lineWidth=s*0.07;ctx.setLineDash([s*0.16,s*0.13]);
  for(const off of [-0.11,0.11]){
   ctx.beginPath();ctx.moveTo(cx-s*1.05,cy+bend*0.4+off*s);
   ctx.quadraticCurveTo(cx,cy+bend+off*s,cx+s*1.05,cy-bend*0.4+off*s);ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle='rgba(90,72,48,.5)';
  for(const [px,py] of seededPts(x^0x33,y,6,s*0.7)){
   ctx.beginPath();ctx.arc(cx+px,cy+py*0.3+bend*0.5,s*0.028,0,7);ctx.fill()}
 }
 if(t==='town')drawTownHex(ctx,cx,cy,s,x,y,x===B.town.x&&y===B.town.y,time);
 ctx.restore();
 // мягкая граница гекса и блик сверху
 hexPath(ctx,cx,cy,s-0.6);
 ctx.strokeStyle='rgba(24,44,24,.38)';ctx.lineWidth=1.3;ctx.stroke();
 ctx.strokeStyle='rgba(255,255,230,.13)';ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(cx-s*0.86,cy-s*0.5);ctx.lineTo(cx,cy-s);ctx.lineTo(cx+s*0.86,cy-s*0.5);ctx.stroke();
}
function drawRiverFlow(ctx,time){
 const s=battleGeom.size;
 ctx.save();
 ctx.strokeStyle='rgba(235,250,255,.65)';ctx.lineWidth=Math.max(1.4,s*0.035);ctx.lineCap='round';
 for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){
  if(B.terrain[y][x]!=='river'||y===B.roadY)continue;
  const [cx,cy]=hexCenter(x,y);
  for(let i=0;i<3;i++){
   const ph=((time/(REDUCED_MOTION?4000:900))+i/3+((x*7+y*13)%10)/10)%1;
   const fy=cy-s*0.85+ph*s*1.7,fx=cx+Math.sin(ph*9+x)*s*0.10+(i-1)*s*0.17;
   ctx.globalAlpha=Math.sin(ph*Math.PI)*0.75;
   ctx.beginPath();ctx.moveTo(fx-s*0.10,fy);
   ctx.quadraticCurveTo(fx,fy+s*0.05,fx+s*0.10,fy);ctx.stroke();
  }
 }
 ctx.restore();ctx.globalAlpha=1;
}
function buildTerrainCache(w,h,dpr){
 const off=document.createElement('canvas');
 off.width=Math.round(w*dpr);off.height=Math.round(h*dpr);
 const ctx=off.getContext('2d');ctx.scale(dpr,dpr);
 const bg=ctx.createLinearGradient(0,0,0,h);
 bg.addColorStop(0,'#39543a');bg.addColorStop(0.5,'#2c4630');bg.addColorStop(1,'#213826');
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 // далёкие холмы по краям
 ctx.fillStyle='rgba(24,48,30,.55)';
 for(let i=0;i<7;i++){
  const hx=(i/6)*w,hy=h*0.06+((i*37)%23);
  ctx.beginPath();ctx.ellipse(hx,hy,w*0.16,h*0.10,0,Math.PI,0);ctx.fill();
 }
 const s=battleGeom.size;
 for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){
  const [cx,cy]=hexCenter(x,y);
  drawTerrainHex(ctx,cx,cy,s,x,y,0);
 }
 // непрерывная лента реки поверх гексов
 {
  const pts=[];
  for(let y=0;y<BH;y++)for(let x=0;x<BW;x++)
   if(B.terrain[y][x]==='river')pts.push([x,y]);
  pts.sort((a,b)=>a[1]-b[1]);
  if(pts.length>1){
   const path=off=>{ctx.beginPath();
    pts.forEach(([x,y],i)=>{const [cx,cy]=hexCenter(x,y);
     const px=cx+off+Math.sin(y*1.7)*s*0.05,py=cy;
     i?ctx.lineTo(px,py):ctx.moveTo(px,py)});
    ctx.stroke()};
   ctx.lineCap='round';ctx.lineJoin='round';
   ctx.strokeStyle='#c9b280';ctx.lineWidth=s*0.86;path(0);
   ctx.strokeStyle='#2f7cb5';ctx.lineWidth=s*0.68;path(0);
   ctx.strokeStyle='#45a0d4';ctx.lineWidth=s*0.44;path(-s*0.05);
   ctx.strokeStyle='rgba(220,245,255,.35)';ctx.lineWidth=s*0.14;path(-s*0.16);
   // мост поверх ленты
   for(const [x,y] of pts)if(y===B.roadY){
    const [cx,cy]=hexCenter(x,y);
    ctx.fillStyle='rgba(40,30,18,.35)';ctx.fillRect(cx-s*0.95,cy-s*0.08,s*1.9,s*0.34);
    ctx.fillStyle='#9a7648';ctx.fillRect(cx-s*0.95,cy-s*0.20,s*1.9,s*0.34);
    ctx.strokeStyle='rgba(80,58,32,.85)';ctx.lineWidth=Math.max(1.4,s*0.03);
    for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(cx+i*s*0.21,cy-s*0.20);
     ctx.lineTo(cx+i*s*0.21,cy+s*0.14);ctx.stroke()}
    ctx.strokeStyle='#6e5230';ctx.lineWidth=Math.max(2,s*0.05);
    ctx.beginPath();ctx.moveTo(cx-s*0.95,cy-s*0.20);ctx.lineTo(cx+s*0.95,cy-s*0.20);
    ctx.moveTo(cx-s*0.95,cy+s*0.14);ctx.lineTo(cx+s*0.95,cy+s*0.14);ctx.stroke();
   }
  }
 }
 // виньетка и тёплый свет
 const vg=ctx.createRadialGradient(w/2,h*0.42,Math.min(w,h)*0.35,w/2,h/2,Math.max(w,h)*0.78);
 vg.addColorStop(0,'rgba(255,240,190,.10)');vg.addColorStop(0.65,'rgba(0,0,0,0)');
 vg.addColorStop(1,'rgba(8,18,10,.42)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
 terrainCache=off;
 terrainCacheKey=w+'x'+h+'@'+dpr+':'+(B.seedVal||B.seed||0)+':'+B.tgt;
}
/* --- спрайты отрядов --- */
function drawSoldier(ctx,x,y,sc,team,face,pose){
 // sc — рост солдата в px
 ctx.save();ctx.translate(x,y);ctx.scale(face,1);
 ctx.fillStyle='rgba(20,30,16,.35)';
 ctx.beginPath();ctx.ellipse(0,sc*0.03,sc*0.30,sc*0.09,0,0,7);ctx.fill();
 const uni='#5a6248',uniD='#454e38';
 ctx.strokeStyle=uniD;ctx.lineWidth=sc*0.13;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(0,-sc*0.42);ctx.lineTo(-sc*0.14,0);
 ctx.moveTo(0,-sc*0.42);ctx.lineTo(sc*0.17,-sc*0.02);ctx.stroke();
 ctx.fillStyle='#33302a';
 ctx.fillRect(-sc*0.22,-sc*0.05,sc*0.17,sc*0.07);
 ctx.fillRect(sc*0.10,-sc*0.07,sc*0.17,sc*0.07);
 ctx.fillStyle=uni;
 rr(ctx,-sc*0.17,-sc*0.82,sc*0.34,sc*0.46,sc*0.09);ctx.fill();
 ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(-sc*0.17,-sc*0.52,sc*0.34,sc*0.07);
 ctx.fillStyle=team;ctx.fillRect(sc*0.05,-sc*0.78,sc*0.13,sc*0.10); // повязка цвета страны
 ctx.fillStyle='#6e5a3e';rr(ctx,-sc*0.30,-sc*0.80,sc*0.15,sc*0.34,sc*0.05);ctx.fill(); // рюкзак
 ctx.fillStyle='#e0b48c';ctx.beginPath();ctx.arc(sc*0.02,-sc*0.93,sc*0.145,0,7);ctx.fill();
 ctx.fillStyle=shade(team==='#000000'?'#445544':team,-28);
 ctx.beginPath();ctx.arc(sc*0.02,-sc*0.97,sc*0.185,Math.PI*0.95,Math.PI*2.05);ctx.fill();
 ctx.fillRect(-sc*0.20,-sc*0.99,sc*0.44,sc*0.055); // каска
 // винтовка
 ctx.strokeStyle='#3a2f22';ctx.lineWidth=sc*0.055;
 const ay=pose==='aim'?-sc*0.74:-sc*0.60;
 ctx.beginPath();ctx.moveTo(-sc*0.05,ay+sc*0.10);ctx.lineTo(sc*0.52,ay-sc*0.10);ctx.stroke();
 ctx.strokeStyle=uni;ctx.lineWidth=sc*0.11;
 ctx.beginPath();ctx.moveTo(sc*0.05,-sc*0.72);ctx.lineTo(sc*0.30,ay);ctx.stroke();
 ctx.restore();
}
function drawUnitSprite(ctx,u,cx,cy,s,team,time){
 const face=u.face||1;
 const bob=REDUCED_MOTION?0:Math.sin(time/420+u.id*1.7)*s*0.018;
 const y=cy+s*0.30+bob;
 ctx.save();
 // тень и командное кольцо-основание
 ctx.fillStyle='rgba(18,30,14,.40)';
 ctx.beginPath();ctx.ellipse(cx,cy+s*0.34,s*0.52,s*0.17,0,0,7);ctx.fill();
 ctx.fillStyle=team;ctx.globalAlpha=0.30;
 ctx.beginPath();ctx.ellipse(cx,cy+s*0.33,s*0.50,s*0.16,0,0,7);ctx.fill();
 ctx.globalAlpha=1;
 ctx.strokeStyle=team;ctx.lineWidth=Math.max(2,s*0.045);
 ctx.beginPath();ctx.ellipse(cx,cy+s*0.33,s*0.50,s*0.16,0,0,7);ctx.stroke();
 if(u.type==='inf'){
  drawSoldier(ctx,cx-s*0.30,y+s*0.02,s*0.72,team,face,'aim');
  drawSoldier(ctx,cx+s*0.02,y-s*0.06,s*0.82,team,face,'aim');
  drawSoldier(ctx,cx+s*0.33,y+s*0.03,s*0.70,team,face,'stand');
 }else if(u.type==='tank'){
  ctx.save();ctx.translate(cx,y);ctx.scale(face,1);
  const w=s*1.06,h=s*0.62;
  ctx.fillStyle='#2e2e2e';rr(ctx,-w/2,-h*0.34,w,h*0.36,h*0.16);ctx.fill(); // гусеницы
  ctx.fillStyle='#4c4c4c';
  for(let i=0;i<5;i++){ctx.beginPath();
   ctx.arc(-w*0.38+i*w*0.19,-h*0.16,h*0.115,0,7);ctx.fill();
   ctx.fillStyle='#777';ctx.beginPath();ctx.arc(-w*0.38+i*w*0.19,-h*0.16,h*0.045,0,7);ctx.fill();
   ctx.fillStyle='#4c4c4c'}
  const hull=ctx.createLinearGradient(0,-h,0,0);
  hull.addColorStop(0,'#6d7a52');hull.addColorStop(1,'#49543a');
  ctx.fillStyle=hull;
  ctx.beginPath();ctx.moveTo(-w*0.48,-h*0.30);ctx.lineTo(-w*0.34,-h*0.62);
  ctx.lineTo(w*0.30,-h*0.62);ctx.lineTo(w*0.52,-h*0.30);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(70,84,50,.8)'; // камуфляж
  for(const [px,py,r] of [[-0.28,-0.48,0.13],[0.05,-0.42,0.16],[0.34,-0.50,0.10]]){
   ctx.beginPath();ctx.ellipse(px*w,py*h,r*w,r*h*0.6,0.4,0,7);ctx.fill()}
  ctx.fillStyle=team;ctx.fillRect(-w*0.48,-h*0.38,w*0.96,h*0.07); // полоса страны
  // башня и ствол
  ctx.fillStyle='#5d6a47';rr(ctx,-w*0.20,-h*1.02,w*0.46,h*0.44,h*0.14);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.14)';rr(ctx,-w*0.20,-h*1.02,w*0.46,h*0.13,h*0.07);ctx.fill();
  ctx.fillStyle='#3c4630';ctx.fillRect(w*0.24,-h*0.90,w*0.52,h*0.11);
  ctx.fillRect(w*0.66,-h*0.94,w*0.09,h*0.19); // дульный тормоз
  ctx.fillStyle='#2c3424';ctx.beginPath();ctx.arc(-w*0.02,-h*1.04,w*0.075,0,7);ctx.fill();
  ctx.strokeStyle='rgba(30,30,30,.8)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(-w*0.16,-h*1.0);ctx.lineTo(-w*0.30,-h*1.55);ctx.stroke(); // антенна
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(w*0.02,-h*0.80,h*0.09,0,7);ctx.fill();
  ctx.fillStyle=team;ctx.beginPath();ctx.arc(w*0.02,-h*0.80,h*0.055,0,7);ctx.fill();
  ctx.restore();
 }else if(u.type==='art'||u.type==='at'){
  const big=u.type==='art';
  ctx.save();ctx.translate(cx,y);ctx.scale(face,1);
  const w=s*(big?0.95:0.82),h=s*0.6;
  ctx.strokeStyle='#4a4234';ctx.lineWidth=s*0.055;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-w*0.05,-h*0.42);ctx.lineTo(-w*0.52,0); // лафет
  ctx.moveTo(-w*0.05,-h*0.42);ctx.lineTo(-w*0.30,0);ctx.stroke();
  ctx.fillStyle='#3a3a3a';
  ctx.beginPath();ctx.arc(-w*0.08,-h*0.20,h*0.24,0,7);ctx.fill();
  ctx.fillStyle='#6a6a6a';ctx.beginPath();ctx.arc(-w*0.08,-h*0.20,h*0.10,0,7);ctx.fill();
  ctx.fillStyle=big?'#5d6a47':'#66704e'; // щит
  ctx.beginPath();ctx.moveTo(-w*0.02,-h*1.02);ctx.lineTo(w*0.20,-h*0.96);
  ctx.lineTo(w*0.16,-h*0.18);ctx.lineTo(-w*0.06,-h*0.22);ctx.closePath();ctx.fill();
  ctx.fillStyle=team;ctx.fillRect(w*0.015,-h*0.98,w*0.05,h*0.72);
  const ang=big?-0.42:-0.10; // ствол: гаубица задрана, ПТО — прямо
  ctx.save();ctx.translate(w*0.05,-h*0.78);ctx.rotate(ang);
  ctx.fillStyle='#39422e';ctx.fillRect(0,-h*0.055,w*(big?0.62:0.78),h*0.11);
  ctx.fillRect(w*(big?0.52:0.68),-h*0.09,w*0.09,h*0.18);
  ctx.restore();
  ctx.restore();
  drawSoldier(ctx,cx-face*s*0.38,y+s*0.03,s*0.62,team,face,'stand');
  if(big)drawSoldier(ctx,cx+face*s*0.34,y+s*0.05,s*0.58,team,-face,'stand');
 }else{ // разведка: бронеавтомобиль
  ctx.save();ctx.translate(cx,y);ctx.scale(face,1);
  const w=s*0.98,h=s*0.58;
  ctx.fillStyle='#2c2c2c';
  for(const wx of [-0.32,0.32]){ctx.beginPath();ctx.arc(wx*w,-h*0.16,h*0.21,0,7);ctx.fill();
   ctx.fillStyle='#8a8a8a';ctx.beginPath();ctx.arc(wx*w,-h*0.16,h*0.09,0,7);ctx.fill();
   ctx.fillStyle='#2c2c2c'}
  const body=ctx.createLinearGradient(0,-h,0,0);
  body.addColorStop(0,'#77835c');body.addColorStop(1,'#525f40');
  ctx.fillStyle=body;
  ctx.beginPath();ctx.moveTo(-w*0.50,-h*0.28);ctx.lineTo(-w*0.44,-h*0.66);
  ctx.lineTo(-w*0.10,-h*0.66);ctx.lineTo(w*0.02,-h*1.0);ctx.lineTo(w*0.30,-h*1.0);
  ctx.lineTo(w*0.52,-h*0.58);ctx.lineTo(w*0.52,-h*0.28);ctx.closePath();ctx.fill();
  ctx.fillStyle='#bfe0ea'; // стёкла
  ctx.beginPath();ctx.moveTo(w*0.06,-h*0.94);ctx.lineTo(w*0.28,-h*0.94);
  ctx.lineTo(w*0.42,-h*0.62);ctx.lineTo(w*0.06,-h*0.62);ctx.closePath();ctx.fill();
  ctx.fillStyle=team;ctx.fillRect(-w*0.50,-h*0.44,w*1.02,h*0.09);
  ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(w*0.50,-h*0.52,h*0.07,0,7);ctx.fill();
  ctx.strokeStyle='rgba(30,30,30,.85)';ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(-w*0.36,-h*0.66);ctx.lineTo(-w*0.48,-h*1.35);ctx.stroke();
  ctx.restore();
 }
 // флажок страны
 const fx=cx-s*0.46,fy=cy-s*0.52+bob;
 ctx.strokeStyle='rgba(40,32,20,.9)';ctx.lineWidth=Math.max(1.6,s*0.03);
 ctx.beginPath();ctx.moveTo(fx,fy+s*0.42);ctx.lineTo(fx,fy);ctx.stroke();
 const wave=REDUCED_MOTION?0:Math.sin(time/240+u.id)*s*0.025;
 ctx.fillStyle=team;
 ctx.beginPath();ctx.moveTo(fx,fy);
 ctx.quadraticCurveTo(fx+s*0.15,fy+s*0.03+wave,fx+s*0.28,fy+s*0.09+wave);
 ctx.lineTo(fx,fy+s*0.18);ctx.closePath();ctx.fill();
 ctx.restore();
}
function drawPlane(ctx,p,time){
 const cv=$('battleCanvas'),w=parseFloat(cv.dataset.w||cv.width);
 const t=clamp((time-p.t0)/p.dur,0,1);
 const x=-90+(w+180)*t,y=p.ty-battleGeom.size*1.5+Math.sin(t*Math.PI)*-26;
 const s=battleGeom.size;
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='rgba(20,30,16,.25)';
 ctx.beginPath();ctx.ellipse(6,s*1.55,s*0.55,s*0.14,0,0,7);ctx.fill();
 ctx.fillStyle='#46536b';
 ctx.beginPath();ctx.ellipse(0,0,s*0.62,s*0.15,0,0,7);ctx.fill(); // фюзеляж
 ctx.beginPath();ctx.moveTo(-s*0.05,0);ctx.lineTo(-s*0.34,s*0.52);ctx.lineTo(-s*0.02,s*0.52);
 ctx.lineTo(s*0.16,0);ctx.closePath();ctx.fill(); // крыло
 ctx.beginPath();ctx.moveTo(-s*0.55,0);ctx.lineTo(-s*0.78,-s*0.30);ctx.lineTo(-s*0.62,0);
 ctx.lineTo(-s*0.78,s*0.26);ctx.closePath();ctx.fill(); // хвост
 ctx.fillStyle='#bfe0ea';ctx.beginPath();ctx.ellipse(s*0.28,-s*0.06,s*0.15,s*0.08,0,0,7);ctx.fill();
 ctx.strokeStyle='rgba(240,240,240,.75)';ctx.lineWidth=2.4;
 const pr=Math.sin(time/18)*s*0.30;
 ctx.beginPath();ctx.moveTo(s*0.62,-pr);ctx.lineTo(s*0.62,pr);ctx.stroke(); // винт
 ctx.restore();
 if(t>0.42&&t<0.62){ // падающая бомба
  const bt=(t-0.42)/0.20,bx=p.tx-(1-bt)*s*0.8,by=y+s*0.2+bt*bt*(p.ty-y-s*0.2);
  ctx.fillStyle='#333';ctx.beginPath();ctx.ellipse(bx,by,s*0.07,s*0.13,0.5,0,7);ctx.fill();
 }
}
/* --- главный цикл отрисовки --- */
function ensureBattleLoop(){
 if(battleLoopOn)return;battleLoopOn=true;
 const step=now=>{
  if(!B||$('battleOverlay').style.display==='none'){battleLoopOn=false;return}
  drawBattleFrame(now);
  requestAnimationFrame(step);
 };
 requestAnimationFrame(step);
}
function drawBattle(){if(B){ensureBattleLoop();drawBattleFrame(performance.now())}}
function drawBattleFrame(now){
 if(!B||!B.fx)return;
 const cv=$('battleCanvas'),ctx=cv.getContext('2d');
 const dpr=parseFloat(cv.dataset.dpr||1),w=parseFloat(cv.dataset.w||cv.width),
       h=parseFloat(cv.dataset.h||cv.height);
 const s=battleGeom.size;
 const key=w+'x'+h+'@'+dpr+':'+(B.seedVal||B.seed||0)+':'+B.tgt;
 if(!terrainCache||terrainCacheKey!==key)buildTerrainCache(w,h,dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.clearRect(0,0,w,h);
 ctx.save();
 if(B.fx.shake>0.2&&!REDUCED_MOTION){
  ctx.translate((Math.random()-0.5)*B.fx.shake,(Math.random()-0.5)*B.fx.shake);
  B.fx.shake*=0.86;
 }else B.fx.shake=0;
 ctx.drawImage(terrainCache,0,0,w,h);
 drawRiverFlow(ctx,now);
 // достижимые гексы — светятся
 const pulse=0.5+0.5*Math.sin(now/260);
 for(const k of B.reachable.keys()){
  const [x,y]=k.split(',').map(Number),[cx,cy]=hexCenter(x,y);
  hexPath(ctx,cx,cy,s-2.5);
  ctx.fillStyle='rgba(140,255,165,'+(0.27+0.13*pulse)+')';ctx.fill();
  ctx.strokeStyle='rgba(190,255,200,.85)';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='rgba(240,255,240,.9)';
  ctx.beginPath();ctx.arc(cx,cy,s*0.07,0,7);ctx.fill();
 }
 if(B.fx.hover){
  const [cx,cy]=hexCenter(B.fx.hover[0],B.fx.hover[1]);
  hexPath(ctx,cx,cy,s-1.5);ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2.2;ctx.stroke();
 }
 // цели атаки: красное кольцо и скрещённые мечи
 const sel=B.units.find(u=>u.id===B.sel);
 if(sel&&!sel.acted&&sideControlled(B.sideTurn)){
  for(const e of aliveUnits(sel.side==='atk'?'def':'atk')){
   if(hexDist(sel,e)<=UTYPES[sel.type].range){
    const [cx,cy]=hexCenter(e.x,e.y);
    ctx.strokeStyle='rgba(255,64,48,'+(0.65+0.35*pulse)+')';ctx.lineWidth=3.4;
    ctx.beginPath();ctx.ellipse(cx,cy+s*0.30,s*(0.56+0.04*pulse),s*0.20,0,0,7);ctx.stroke();
    const sy=cy-s*0.78+Math.sin(now/300)*s*0.04;
    ctx.strokeStyle='#ffd76a';ctx.lineWidth=Math.max(2.4,s*0.055);ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(cx-s*0.20,sy-s*0.20);ctx.lineTo(cx+s*0.16,sy+s*0.16);
    ctx.moveTo(cx+s*0.20,sy-s*0.20);ctx.lineTo(cx-s*0.16,sy+s*0.16);ctx.stroke();
    ctx.strokeStyle='#8a5a2a';ctx.lineWidth=Math.max(2,s*0.045);
    ctx.beginPath();
    ctx.moveTo(cx+s*0.10,sy+s*0.22);ctx.lineTo(cx+s*0.22,sy+s*0.10);
    ctx.moveTo(cx-s*0.10,sy+s*0.22);ctx.lineTo(cx-s*0.22,sy+s*0.10);ctx.stroke();
   }
  }
 }
 // отряды: плавное движение к целевому гексу, сортировка по глубине
 const drawUnits=B.units.slice().sort((a,b)=>(a.vy||a.y)-(b.vy||b.y));
 for(const u of drawUnits){
  if(u.vx===undefined){u.vx=u.x+0.5*(u.y&1);u.vy=u.y;u.face=u.side==='atk'?1:-1;u.hpShown=u.hp}
  const tx=u.x+0.5*(u.y&1),ty=u.y;
  const dx=tx-u.vx,dy=ty-u.vy,dist=Math.hypot(dx,dy);
  if(dist>0.015){
   const stepv=Math.min(dist,REDUCED_MOTION?dist:0.045+dist*0.10);
   u.vx+=dx/dist*stepv;u.vy+=dy/dist*stepv;
   if(Math.abs(dx)>0.05)u.face=dx>0?1:-1;
   if(Math.random()<0.5){const [px,py]=hexCenterF(u.vx,u.vy);
    spawnParts(px+(Math.random()-0.5)*s*0.5,py+s*0.34,1,
     ['rgba(190,170,130,.55)','rgba(160,145,110,.5)'],s*0.35,650,s*0.09,-s*0.25)}
  }else{u.vx=tx;u.vy=ty}
  if(u.count<=0){
   if(!u.deadT)u.deadT=now;
   if(now-u.deadT<900){ // разбитый отряд растворяется дымом
    const [cx,cy]=hexCenterF(u.vx,u.vy);
    ctx.globalAlpha=1-(now-u.deadT)/900;
    drawUnitSprite(ctx,u,cx,cy,s,u.side==='atk'?(C[B.atkCountry]||{color:'#c33'}).color:(C[B.defCountry]||{color:'#36c'}).color,now);
    ctx.globalAlpha=1;
    if(Math.random()<0.35)spawnParts(cx,cy,2,['rgba(80,80,85,.7)'],s*0.4,900,s*0.14,-s*0.8);
   }
   continue;
  }
  const [cx,cy]=hexCenterF(u.vx,u.vy);
  const team=u.side==='atk'?(C[B.atkCountry]||{color:'#c33'}).color:(C[B.defCountry]||{color:'#36c'}).color;
  if(u.id===B.sel){ // пульсирующее кольцо выбора
   ctx.strokeStyle='rgba(255,215,106,'+(0.7+0.3*pulse)+')';ctx.lineWidth=3.6;
   ctx.setLineDash([s*0.22,s*0.13]);ctx.lineDashOffset=-now/28;
   ctx.beginPath();ctx.ellipse(cx,cy+s*0.32,s*(0.60+0.03*pulse),s*0.215,0,0,7);ctx.stroke();
   ctx.setLineDash([]);
  }
  ctx.globalAlpha=u.acted&&u.side===B.sideTurn?0.78:1;
  drawUnitSprite(ctx,u,cx,cy,s,team,now);
  ctx.globalAlpha=1;
  // бейдж численности
  const bw2=Math.max(22,s*0.44),bh2=Math.max(16,s*0.32);
  const bx=cx+s*0.30,by=cy+s*0.28;
  ctx.fillStyle='rgba(18,22,16,.88)';rr(ctx,bx,by,bw2,bh2,bh2/2);ctx.fill();
  ctx.strokeStyle=team;ctx.lineWidth=2;rr(ctx,bx,by,bw2,bh2,bh2/2);ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold '+Math.round(bh2*0.78)+'px system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(u.count,bx+bw2/2,by+bh2/2+1);
  // полоска здоровья с плавным убыванием
  u.hpShown+=(u.hp-u.hpShown)*0.12;
  if(Math.abs(u.hp-u.hpShown)<0.6)u.hpShown=u.hp;
  const maxHp=u.count*u.hpEach;
  const frac=clamp(u.hpShown/Math.max(1,maxHp),0,1);
  const hw=s*0.92,hx=cx-hw/2,hy=cy+s*0.56;
  ctx.fillStyle='rgba(10,14,10,.72)';rr(ctx,hx-1.5,hy-1.5,hw+3,8,4);ctx.fill();
  const hg=ctx.createLinearGradient(hx,0,hx+hw,0);
  if(frac>0.55){hg.addColorStop(0,'#3fae4e');hg.addColorStop(1,'#7ee787')}
  else if(frac>0.28){hg.addColorStop(0,'#d99413');hg.addColorStop(1,'#ffc040')}
  else{hg.addColorStop(0,'#c22e22');hg.addColorStop(1,'#ff6b5e')}
  ctx.fillStyle=hg;
  if(frac>0.01){rr(ctx,hx,hy,Math.max(5,hw*frac),5,2.5);ctx.fill()}
  if(u.acted&&u.side===B.sideTurn){
   ctx.font=Math.round(s*0.34)+'px system-ui';ctx.textAlign='center';
   ctx.fillText('💤',cx+s*0.44,cy-s*0.52);
  }
 }
 // снаряды
 B.fx.projs=B.fx.projs.filter(p=>now-p.t0<p.dur+60);
 for(const p of B.fx.projs){
  const t=clamp((now-p.t0)/p.dur,0,1);
  const px=p.x1+(p.x2-p.x1)*t;
  const arc=p.kind==='shell'?Math.sin(t*Math.PI)*s*1.15:0;
  const py=p.y1+(p.y2-p.y1)*t-arc;
  if(p.kind==='shell'){
   ctx.fillStyle='#2c2c2c';ctx.beginPath();ctx.arc(px,py,Math.max(3,s*0.075),0,7);ctx.fill();
   ctx.fillStyle='rgba(255,190,90,.9)';ctx.beginPath();ctx.arc(px,py,Math.max(1.6,s*0.04),0,7);ctx.fill();
   if(Math.random()<0.8)spawnParts(px,py,1,['rgba(200,200,205,.55)'],s*0.12,520,s*0.06,-s*0.2);
   // тень снаряда на земле
   ctx.fillStyle='rgba(20,30,16,.35)';
   ctx.beginPath();ctx.ellipse(px,p.y1+(p.y2-p.y1)*t+s*0.3,s*0.09,s*0.035,0,0,7);ctx.fill();
  }else{
   ctx.strokeStyle='rgba(255,230,150,.95)';ctx.lineWidth=Math.max(2,s*0.045);ctx.lineCap='round';
   const bx=p.x1+(p.x2-p.x1)*Math.max(0,t-0.16),by=p.y1+(p.y2-p.y1)*Math.max(0,t-0.16);
   ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(px,py);ctx.stroke();
   ctx.fillStyle='#fff7c0';ctx.beginPath();ctx.arc(px,py,Math.max(2,s*0.05),0,7);ctx.fill();
  }
  if(t>=1&&!p.impacted){p.impacted=true;spawnExplosion(p.x2,p.y2,s,p.big)}
 }
 // самолёт авиаудара
 if(B.fx.plane){
  if(now-B.fx.plane.t0<B.fx.plane.dur+150)drawPlane(ctx,B.fx.plane,now);
  else B.fx.plane=null;
 }
 // частицы
 B.fx.parts=B.fx.parts.filter(p=>now-p.t0<p.life);
 for(const p of B.fx.parts){
  const age=(now-p.t0)/1000,lt=(now-p.t0)/p.life;
  const px=p.x+p.vx*age,py=p.y+p.vy*age+0.5*(p.grav||0)*age*age;
  ctx.globalAlpha=(1-lt)*0.92;ctx.fillStyle=p.color;
  ctx.beginPath();ctx.arc(px,py,Math.max(0.8,p.size*(1-lt*0.45)),0,7);ctx.fill();
 }
 ctx.globalAlpha=1;
 // название населённого пункта на табличке
 {
  const [cx,cy]=hexCenter(B.town.x,B.town.y);
  const nm=SETTLEMENTS[B.tgt][S_NAME];
  ctx.font='bold '+Math.max(12,Math.round(s*0.40))+'px system-ui';
  const tw=ctx.measureText(nm).width+18;
  ctx.fillStyle='rgba(24,20,12,.82)';rr(ctx,cx-tw/2,cy+s*0.66,tw,Math.max(19,s*0.52),7);ctx.fill();
  ctx.strokeStyle='rgba(255,215,106,.75)';ctx.lineWidth=1.6;
  rr(ctx,cx-tw/2,cy+s*0.66,tw,Math.max(19,s*0.52),7);ctx.stroke();
  ctx.fillStyle='#ffeec2';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(nm,cx,cy+s*0.66+Math.max(19,s*0.52)/2+1);
 }
 // всплывающий урон
 B.floaters=B.floaters.filter(f=>now-f.t0<1500);
 for(const f of B.floaters){
  if(now<f.t0)continue;
  const [cx,cy]=hexCenter(f.x,f.y),t=(now-f.t0)/1500;
  const scale=1+Math.max(0,0.55-t*2.2);
  ctx.font='bold '+Math.round(s*0.60*scale)+'px system-ui';ctx.textAlign='center';
  ctx.globalAlpha=t<0.65?1:1-(t-0.65)/0.35;
  ctx.fillStyle=f.color;ctx.strokeStyle='rgba(20,10,5,.9)';ctx.lineWidth=4;
  const fy=cy-s*0.72-t*s*0.85;
  ctx.strokeText(f.text,cx,fy);ctx.fillText(f.text,cx,fy);
  ctx.globalAlpha=1;
 }
 ctx.restore();
}

function renderBattlePanel(){
 if(!B)return;
 const sideName=B.sideTurn==='atk'?`${C[B.atkCountry].flag} ${C[B.atkCountry].name} (атака)`:`${C[B.defCountry].flag} ${C[B.defCountry].name} (оборона)`;
 $('battleTurnInfo').textContent=`Раунд ${B.round}/12 · ходит: ${sideName}`+
  (B.pvp?(sideControlled(B.sideTurn)?' · твой ход':' · ждём ход соперника…'):'');
 $('btnEndBattleTurn').disabled=!sideControlled(B.sideTurn)||B.over;
 $('btnAutoBattle').disabled=B.pvp;
 $('btnRetreat').disabled=false; // отступить/сдать город можно в любой момент
 const airLeft=B.sideTurn==='atk'?B.airAtk:B.airDef;
 $('btnAir').disabled=!airLeft||!sideControlled(B.sideTurn);
 $('btnAir').textContent=B.airMode?'✈️ Выбери цель…':'✈️ Авиаудар';
 const mk=(side,title)=>`<h3>${title}</h3>`+B.units.filter(u=>u.side===side).map(u=>
  `<button class="unitBtn ${u.id===B.sel?'sel':''} ${u.acted||u.count<=0?'done':''}" ${u.count<=0?'disabled':''}
    onclick="battleSelectUnit(${u.id})">${UTYPES[u.type].icon} ${UTYPES[u.type].name} ×${u.count}
    <span class="small">❤${Math.max(0,u.hp)} · ход ${UTYPES[u.type].move} · дальн. ${UTYPES[u.type].range}${u.count<=0?' · разбит':u.acted?' · ходил':''}</span></button>`).join('');
 $('battleUnits').innerHTML=mk('atk',`${C[B.atkCountry].flag} Атакующие`)+mk('def',`${C[B.defCountry].flag} Защитники ${SETTLEMENTS[B.tgt][S_NAME]}`);
 const sel=B.units.find(u=>u.id===B.sel);
 if(sel){
  const t=UTYPES[sel.type],ter=TER[B.terrain[sel.y][sel.x]];
  $('battleInfo').innerHTML=
   '<div class="unitCard"><canvas id="unitPortrait" width="104" height="82"></canvas>'+
   '<div><b>'+t.icon+' '+t.name+' ×'+sel.count+'</b><br>'+
   '<span class="small">❤'+Math.max(0,sel.hp)+' ⚔️'+t.atk+' 🛡️'+t.def+
   '<br>👣 ход '+t.move+' · 🎯 дальн. '+t.range+
   (t.antiArmor?'<br>💥 ×1.9 против танков':'')+(t.armor?'<br>🛡️ броня':'')+
   '<br>📍 '+ter.name+(ter.def?' (защита '+(ter.def>0?'+':'')+ter.def+')':'')+
   '</span></div></div>'+
   '<div class="small">Зелёные гексы — куда можно дойти, скрещённые мечи — кого можно ударить. Лес и холм дают защиту, город — самую сильную, река замедляет.</div>';
  const pc=$('unitPortrait');
  if(pc){const pctx=pc.getContext('2d');
   const pg=pctx.createLinearGradient(0,0,0,96);
   pg.addColorStop(0,'#4a6b42');pg.addColorStop(1,'#2c4630');
   pctx.fillStyle=pg;pctx.fillRect(0,0,104,82);
   pctx.fillStyle='rgba(255,240,190,.12)';
   pctx.beginPath();pctx.ellipse(52,38,46,32,0,0,7);pctx.fill();
   const fake={...sel,vx:0,vy:0,face:sel.side==='atk'?1:-1};
   drawUnitSprite(pctx,fake,52,28,54,sel.side==='atk'?C[B.atkCountry].color:C[B.defCountry].color,performance.now());
  }
 }
 const blogEl=$('battleLog');
 if(blogEl&&B.fx)blogEl.innerHTML=B.fx.blog.map(l=>'<div>'+l+'</div>').join('');
}
function battleSelectUnit(id){
 if(!B||B.over)return;
 const u=B.units.find(x=>x.id===id);
 if(!u||u.count<=0)return;
 if(u.side!==B.sideTurn||!sideControlled(u.side)){B.sel=id;B.reachable=new Map()}
 else{B.sel=id;B.reachable=u.acted?new Map():computeReachable(u)}
 renderBattlePanel();drawBattle();
}
function battleHexClick(x,y){
 if(!B||B.over||!sideControlled(B.sideTurn))return;
 const clicked=unitAt(x,y);
 if(B.airMode){
  if(clicked&&clicked.side!==B.sideTurn){
   doAirstrike(clicked);
  }
  return;
 }
 const sel=B.units.find(u=>u.id===B.sel);
 if(clicked&&clicked.side===B.sideTurn){battleSelectUnit(clicked.id);return}
 if(!sel||sel.acted||sel.side!==B.sideTurn)return;
 if(clicked&&clicked.side!==B.sideTurn){
  if(hexDist(sel,clicked)<=UTYPES[sel.type].range){
   const res=battleAttack(sel,clicked);
   if(B.pvp)NET.sendBattleAction({kind:'attack',unit:sel.id,target:clicked.id,dmg:res.dmg,counter:res.counter});
   B.reachable=new Map();
   afterBattleAction();
  }else hint('Враг вне дальности удара. Сначала подойди ближе.');
  return;
 }
 if(B.reachable.has(x+','+y)){
  sel.face=x>=sel.x?1:-1;sel.x=x;sel.y=y;sel.moved=true;
  if(B.pvp)NET.sendBattleAction({kind:'move',unit:sel.id,x,y});
  B.reachable=computeReachable(sel);
  // после движения можно ещё ударить; если врагов в радиусе нет — отряд закончил
  const foes=aliveUnits(sel.side==='atk'?'def':'atk').filter(e=>hexDist(sel,e)<=UTYPES[sel.type].range);
  if(!foes.length){sel.acted=true;B.reachable=new Map();
   if(B.pvp)NET.sendBattleAction({kind:'acted',unit:sel.id});}
  afterBattleAction();
 }
}
function afterBattleAction(){
 renderBattlePanel();drawBattle();
 if(checkBattleEnd())return;
 const mine=aliveUnits(B.sideTurn);
 if(mine.length&&mine.every(u=>u.acted)){
  hint('Все отряды походили — ход переходит сопернику.');
  setTimeout(()=>{if(B&&!B.over)endBattleSideTurn()},600);
 }
}
function doAirstrike(target){
 const side=B.sideTurn;
 if(side==='atk')B.airAtk=false;else B.airDef=false;
 B.airMode=false;
 let dmg=14+Math.round(Math.random()*12);if(B.weather==='fog'||B.weather==='snow')dmg=Math.round(dmg*0.45);else if(B.weather==='rain')dmg=Math.round(dmg*0.7);
 const lost=applyDamage(target,dmg);
 B.floaters.push({x:target.x,y:target.y,text:'✈️-'+dmg+(lost?' ☠'+lost:''),t0:performance.now()+680,color:'#7fd4ff'});
 spawnAirstrikeFx(target);
 blogPush('✈️ Авиаудар по «'+UTYPES[target.type].name+'»: −'+dmg+(lost?' ☠'+lost:''));
 if(B.pvp)NET.sendBattleAction({kind:'air',target:target.id,dmg});
 afterBattleAction();
}
$('battleCanvas').addEventListener('pointerdown',e=>{
 if(!B)return;
 const rect=$('battleCanvas').getBoundingClientRect();
 const mx=e.clientX-rect.left,my=e.clientY-rect.top;
 let best=null,bd=1e9;
 for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){
  const [cx,cy]=hexCenter(x,y),d=Math.hypot(cx-mx,cy-my);
  if(d<bd){bd=d;best=[x,y]}
 }
 if(best&&bd<battleGeom.size*1.05)battleHexClick(best[0],best[1]);
});
$('btnEndBattleTurn').onclick=()=>endBattleSideTurn();
$('btnAir').onclick=()=>{if(!B)return;B.airMode=!B.airMode;renderBattlePanel();
 if(B.airMode)hint('✈️ Нажми на вражеский отряд — авиаудар (один за бой).')};
$('btnRetreat').onclick=()=>{
 if(!B||B.over)return;
 const atkAlive=aliveUnits('atk').reduce((a,u)=>a+u.count,0);
 const defAlive=aliveUnits('def').reduce((a,u)=>a+u.count,0);
 const iAmAtk=B.pvp?B.mySide==='atk':B.controlAtk;
 const win=iAmAtk?false:true; // отступил тот, кто нажал: если это защитник в hotseat — город сдан
 const res={win:B.pvp?(B.mySide==='def'):win,atkSurvivors:atkAlive,defSurvivors:defAlive};
 if(B.pvp)NET.sendBattleAction({kind:'retreat',res});
 B.over=true;$('battleOverlay').style.display='none';
 const cb=B.onFinish,bb=B;B=null;
 log('🏳 Отступление в бою за '+SETTLEMENTS[bb.tgt][S_NAME]+'.');
 if(cb)cb(res,bb);
};
$('btnAutoBattle').onclick=()=>{
 if(!B||B.over||B.pvp)return;
 const atkDivs=aliveUnits('atk').reduce((a,u)=>a+u.count,0);
 const defDivs=aliveUnits('def').reduce((a,u)=>a+u.count,0);
 const r=autoResolveBattle(atkDivs,C[B.atkCountry].tier,defDivs,C[B.defCountry].tier,B.fort,B.settleType);
 const res={win:r.win,atkSurvivors:atkDivs-r.atkLoss,defSurvivors:defDivs-r.defLoss};
 B.over=true;$('battleOverlay').style.display='none';
 const cb=B.onFinish,bb=B;B=null;
 hint(r.win?'🤖 Автобой: победа!':'🤖 Автобой: атака отбита.');
 if(cb)cb(res,bb);
};
/* применение хода соперника по сети */
function applyRemoteBattleAction(a){
 if(!B)return;
 if(a.kind==='move'){const u=B.units.find(x=>x.id===a.unit);if(u){u.face=a.x>=u.x?1:-1;u.x=a.x;u.y=a.y;u.moved=true}}
 else if(a.kind==='acted'){const u=B.units.find(x=>x.id===a.unit);if(u)u.acted=true}
 else if(a.kind==='attack'){
  const att=B.units.find(x=>x.id===a.unit),def=B.units.find(x=>x.id===a.target);
  if(att&&def)battleAttack(att,def,{dmg:a.dmg,counter:a.counter});
 }
 else if(a.kind==='air'){
  const t=B.units.find(x=>x.id===a.target);
  if(t){const lost=applyDamage(t,a.dmg);
   B.floaters.push({x:t.x,y:t.y,text:'✈️-'+a.dmg+(lost?' ☠'+lost:''),t0:performance.now()+680,color:'#7fd4ff'});
   spawnAirstrikeFx(t);blogPush('✈️ Авиаудар соперника: −'+a.dmg);
   if(B.sideTurn==='atk')B.airAtk=false;else B.airDef=false;}
 }
 else if(a.kind==='endTurn'){endBattleSideTurn(true);return}
 else if(a.kind==='retreat'){
  B.over=true;$('battleOverlay').style.display='none';
  const cb=B.onFinish,bb=B;B=null;
  hint('🏳 Соперник отступил!');
  if(cb)cb(a.res,bb);return;
 }
 renderBattlePanel();drawBattle();checkBattleEnd();
}

