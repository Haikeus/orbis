'use strict';
/* ===== волны фронта ===== */
let waves=[];
function waveAnim(x1,y1,x2,y2,color,count,dur,onDone){
 const w={x1,y1,x2,y2,color,count,t0:performance.now(),dur:dur||1300,onDone,fired:false};
 waves.push(w);
 // страховка: если вкладка свёрнута и rAF стоит, бой всё равно начнётся
 setTimeout(()=>{if(!w.fired){w.fired=true;waves=waves.filter(x=>x!==w);if(onDone)onDone()}},(dur||1300)+120);
}
function captureWave(x,y,color){waves.push({ring:true,x1:x,y1:y,x2:x,y2:y,color,count:0,t0:performance.now(),dur:1100})}
(function waveLoop(){
 requestAnimationFrame(waveLoop);
 const cv=$('waveCanvas'),wrap=$('mapWrap');
 if(!wrap||!started)return;
 const rect=wrap.getBoundingClientRect();
 const dpr=Math.min(3,window.devicePixelRatio||1);
 if(cv.width!==Math.round(rect.width*dpr)||cv.height!==Math.round(rect.height*dpr)){
  cv.width=Math.round(rect.width*dpr);cv.height=Math.round(rect.height*dpr)}
 const ctx=cv.getContext('2d');
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.clearRect(0,0,rect.width,rect.height);
 const toScreen=(x,y)=>[(x-view.x)/view.w*rect.width,(y-view.y)/view.h*rect.height];
 const now=performance.now();
 drawTradeRoutes(ctx,toScreen,rect,now);
 // пульс приграничных городов на войне
 if(wars.size){
  const p=player();
  for(let i=0;i<S.length;i++){
   if(S[i].owner===p)continue;
   if(!atWar(p,S[i].owner))continue;
   if(nearestOwnGarrison(i,p,mapMode==='world'?175:120)<0)continue;
   const [sx,sy]=toScreen(SETTLEMENTS[i][S_X],SETTLEMENTS[i][S_Y]);
   if(sx<-20||sy<-20||sx>rect.width+20||sy>rect.height+20)continue;
   const r=8+4*Math.sin(now/280+i);
   ctx.beginPath();ctx.arc(sx,sy,r,0,7);ctx.strokeStyle='rgba(255,90,80,.75)';ctx.lineWidth=2;ctx.stroke();
  }
 }
 waves=waves.filter(w=>{
  const t=(now-w.t0)/w.dur;
  if(t>=1){if(!w.fired){w.fired=true;if(w.onDone)w.onDone()}return false}
  const [ax,ay]=toScreen(w.x1,w.y1),[bx,by]=toScreen(w.x2,w.y2);
  if(w.ring){
   const r=10+t*90;
   const gr=ctx.createRadialGradient(ax,ay,0,ax,ay,r);
   gr.addColorStop(0,w.color+'55');gr.addColorStop(0.75,w.color+'2a');gr.addColorStop(1,w.color+'00');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(ax,ay,r,0,7);ctx.fill();
   ctx.beginPath();ctx.arc(ax,ay,r*0.85,0,7);ctx.strokeStyle=w.color;ctx.globalAlpha=1-t;ctx.lineWidth=3;ctx.stroke();ctx.globalAlpha=1;
   return true;
  }
  // перетекающая волна: цепочка растущих пятен вдоль пути
  const steps=16;
  for(let k=0;k<=steps;k++){
   const f=k/steps;
   const local=clamp((t*1.25-f)*3.2,0,1);
   if(local<=0)continue;
   const x=ax+(bx-ax)*f,y=ay+(by-ay)*f;
   const r=(14+46*local)*(0.75+0.25*Math.sin(now/160+k));
   const gr=ctx.createRadialGradient(x,y,0,x,y,r);
   gr.addColorStop(0,w.color+'66');gr.addColorStop(1,w.color+'00');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
  }
  // маркер войск на гребне волны
  const f=Math.min(1,t*1.15),x=ax+(bx-ax)*f,y=ay+(by-ay)*f;
  ctx.font='bold 15px system-ui';ctx.textAlign='center';
  ctx.fillStyle='rgba(0,0,0,.65)';
  const label='⚔️'+w.count;
  const tw=ctx.measureText(label).width+12;
  ctx.beginPath();ctx.roundRect(x-tw/2,y-24,tw,21,7);ctx.fill();
  ctx.fillStyle='#fff';ctx.fillText(label,x,y-9);
  return true;
 });
 drawNukeFx(ctx,toScreen,rect,now);
})();


/* ===== ядерный удар: полёт ракеты, вспышка, гриб, ударная волна ===== */
let nukeFx=[];
function nukeStrikeFx(x1,y1,x2,y2,intercepted){
 nukeFx.push({x1,y1,x2,y2,intercepted:!!intercepted,t0:performance.now(),seed:Math.random()*1e9});
}
function drawNukeFx(ctx,toScreen,rect,now){
 // радиоактивные руины на месте ударов
 for(let i=0;i<S.length;i++){
  if(!S[i].nuked)continue;
  const [sx,sy]=toScreen(SETTLEMENTS[i][S_X],SETTLEMENTS[i][S_Y]);
  if(sx<-40||sy<-40||sx>rect.width+40||sy>rect.height+40)continue;
  const sc=mapScale(),r=Math.max(9,26*sc);
  const gr=ctx.createRadialGradient(sx,sy,0,sx,sy,r);
  gr.addColorStop(0,'rgba(20,18,14,.85)');gr.addColorStop(.55,'rgba(46,42,30,.55)');gr.addColorStop(1,'rgba(120,160,60,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.62,0,0,7);ctx.fill();
  ctx.font=Math.max(11,15*sc)+'px system-ui';ctx.textAlign='center';
  ctx.fillText('☢️',sx,sy-r*.55);
 }
 nukeFx=nukeFx.filter(f=>{
  const t=(now-f.t0)/1000; // секунды
  if(t>4.6){const w=$('mapWrap');if(w)w.style.transform='';return false}
  const [ax,ay]=toScreen(f.x1,f.y1),[bx,by]=toScreen(f.x2,f.y2);
  const dist=Math.hypot(bx-ax,by-ay),lift=Math.max(60,dist*.45);
  const cx=(ax+bx)/2,cy=Math.min(ay,by)-lift;
  const pt=u=>{const v=1-u;return [v*v*ax+2*v*u*cx+u*u*bx, v*v*ay+2*v*u*cy+u*u*by]};
  const FLIGHT=1.5;
  if(t<FLIGHT){
   const u=t/FLIGHT,[mx,my]=pt(u),[px,py]=pt(Math.max(0,u-.02));
   // дымный след
   for(let k=0;k<=26;k++){
    const uu=u*k/26,[tx,ty]=pt(uu),age=u-uu;
    ctx.beginPath();ctx.arc(tx,ty,1.5+age*16,0,7);
    ctx.fillStyle=`rgba(230,235,245,${.5*(1-age*1.6)})`;ctx.fill();
   }
   // ракета
   const ang=Math.atan2(my-py,mx-px);
   ctx.save();ctx.translate(mx,my);ctx.rotate(ang);ctx.scale(1.7,1.7);
   const fl=10+Math.random()*8;
   const fg=ctx.createLinearGradient(-fl-6,0,-4,0);
   fg.addColorStop(0,'rgba(255,120,30,0)');fg.addColorStop(1,'rgba(255,190,60,.95)');
   ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(-4,-3);ctx.lineTo(-fl-8,0);ctx.lineTo(-4,3);ctx.closePath();ctx.fill();
   ctx.fillStyle='#e8ecf2';ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(2,-3.4);ctx.lineTo(-6,-3.4);ctx.lineTo(-6,3.4);ctx.lineTo(2,3.4);ctx.closePath();ctx.fill();
   ctx.fillStyle='#c0392b';ctx.beginPath();ctx.moveTo(-6,-3.4);ctx.lineTo(-11,-7);ctx.lineTo(-9,0);ctx.lineTo(-11,7);ctx.lineTo(-6,3.4);ctx.closePath();ctx.fill();
   ctx.restore();
   ctx.font='bold 13px system-ui';ctx.textAlign='center';
   ctx.fillStyle='rgba(0,0,0,.6)';const lb='🚀 ядерная ракета';
   const tw=ctx.measureText(lb).width+12;
   ctx.beginPath();ctx.roundRect(mx-tw/2,my-34,tw,20,7);ctx.fill();
   ctx.fillStyle='#ffd9a0';ctx.fillText(lb,mx,my-20);
   return true;
  }
  const e=t-FLIGHT; // время после взрыва
  if(f.intercepted){
   const r=14+e*46;
   const gr=ctx.createRadialGradient(bx,by,0,bx,by,r);
   gr.addColorStop(0,'rgba(255,240,200,.95)');gr.addColorStop(.4,'rgba(255,150,50,.7)');gr.addColorStop(1,'rgba(255,80,30,0)');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(bx,by,r,0,7);ctx.fill();
   ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';
   ctx.fillText('🛡️ перехвачена ПРО!',bx,by-r-8);
   return e<1.4;
  }
  // тряска экрана
  const wrap=$('mapWrap');
  if(wrap&&e<1.1){const sh=(1-e/1.1)*9;wrap.style.transform=`translate(${(Math.random()-.5)*2*sh}px,${(Math.random()-.5)*2*sh}px)`}
  else if(wrap)wrap.style.transform='';
  // вспышка на весь экран
  if(e<0.45){
   ctx.fillStyle=`rgba(255,250,230,${.92*(1-e/0.45)})`;
   ctx.fillRect(0,0,rect.width,rect.height);
  }
  const R=Math.min(rect.width,rect.height);
  // ударная волна
  const sw=e* R*.85;
  if(sw<R){
   ctx.beginPath();ctx.ellipse(bx,by,sw,sw*.62,0,0,7);
   ctx.strokeStyle=`rgba(255,220,170,${.8*Math.max(0,1-sw/R)})`;ctx.lineWidth=5;ctx.stroke();
   ctx.beginPath();ctx.ellipse(bx,by,sw*.72,sw*.45,0,0,7);
   ctx.strokeStyle=`rgba(200,200,210,${.5*Math.max(0,1-sw/R)})`;ctx.lineWidth=9;ctx.stroke();
  }
  // огненный шар -> гриб
  const rise=clamp(e/2.2,0,1),capY=by-26-rise*R*.20,capR=(22+rise*R*.115)*(e<.3?e/.3:1);
  // ножка гриба
  const stemW=capR*.34;
  const sg=ctx.createLinearGradient(0,by,0,capY);
  sg.addColorStop(0,'rgba(70,60,52,.92)');sg.addColorStop(.6,'rgba(120,105,92,.88)');sg.addColorStop(1,'rgba(160,145,130,.85)');
  ctx.fillStyle=sg;ctx.beginPath();
  ctx.moveTo(bx-stemW,by);ctx.quadraticCurveTo(bx-stemW*.55,(by+capY)/2,bx-stemW*.8,capY+capR*.25);
  ctx.lineTo(bx+stemW*.8,capY+capR*.25);ctx.quadraticCurveTo(bx+stemW*.55,(by+capY)/2,bx+stemW,by);
  ctx.closePath();ctx.fill();
  // пыль у основания
  for(let k=0;k<9;k++){
   const a=k/9*Math.PI*2+f.seed,rr=capR*(.8+.35*Math.sin(f.seed+k*7));
   ctx.beginPath();ctx.ellipse(bx+Math.cos(a)*rr,by+Math.sin(a)*rr*.28,capR*.42,capR*.20,0,0,7);
   ctx.fillStyle='rgba(105,92,78,.55)';ctx.fill();
  }
  // шляпка: слои клубов дыма и огня
  for(let layer=0;layer<3;layer++){
   const n=11-layer*2;
   for(let k=0;k<n;k++){
    const a=(k/n)*Math.PI*2+f.seed+layer*1.7;
    const rr=capR*(.78-layer*.24),x=bx+Math.cos(a)*rr,y=capY+Math.sin(a)*rr*.42-layer*capR*.16;
    const pr=capR*(.34-layer*.05)*(0.85+0.3*Math.sin(f.seed*3+k*13+layer));
    const gr=ctx.createRadialGradient(x,y-pr*.3,0,x,y,pr);
    if(e<0.8&&layer===2){gr.addColorStop(0,'rgba(255,246,210,.98)');gr.addColorStop(.55,'rgba(255,170,60,.92)');gr.addColorStop(1,'rgba(230,80,25,0)')}
    else{const tone=layer===0?'96,88,82':layer===1?'128,116,104':'168,152,136';
     gr.addColorStop(0,`rgba(${tone},.95)`);gr.addColorStop(1,`rgba(${tone},0)`)}
    ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x,y,pr,0,7);ctx.fill();
   }
  }
  // искры и обломки
  for(let k=0;k<42;k++){
   const a=f.seed+k*2.399,sp=.25+((k*37)%10)/14,life=clamp(e/(1.1+((k*13)%10)/9),0,1);
   if(life>=1)continue;
   const x=bx+Math.cos(a)*sp*R*.42*life,y=by-Math.sin(Math.abs(a))*R*.30*life+life*life*R*.22;
   ctx.beginPath();ctx.arc(x,y,2.4*(1-life)+.6,0,7);
   ctx.fillStyle=life<.5?'rgba(255,200,90,.95)':'rgba(120,110,100,.8)';ctx.fill();
  }
  // подпись
  if(e>0.25){
   ctx.font='bold 16px system-ui';ctx.textAlign='center';
   const lb='☢️ ЯДЕРНЫЙ УДАР';
   const tw=ctx.measureText(lb).width+18;
   ctx.fillStyle='rgba(40,8,4,.78)';
   ctx.beginPath();ctx.roundRect(bx-tw/2,Math.max(6,capY-capR-40),tw,26,8);ctx.fill();
   ctx.fillStyle='#ffd9a0';ctx.fillText(lb,bx,Math.max(24,capY-capR-22));
  }
  return true;
 });
}

