'use strict';
/* --- отрисовка поверх карты: местность, каналы, корабли, поезда, спутники, погода --- */
const _drawTradeRoutes=drawTradeRoutes;
drawTradeRoutes=function(ctx,toScreen,rect,now){
 drawWorldOverlay(ctx,toScreen,rect,now);
 _drawTradeRoutes(ctx,toScreen,rect,now);
 drawMovingUnits(ctx,toScreen,rect,now);
};
function drawWorldOverlay(ctx,toScreen,rect,now){
 if(!started||!W3)return;
 const scale=mapScale();
 /* Местность (леса/горы/пустыни/снег) рисуется текстурой внутри суши в SVG
    и появляется только с приближением — здесь её нет, ничего не висит в воздухе. */
 // ресурсы: только реальные месторождения, маленькие значки, близкий зум
 if(typeof W_DEPOSITS!=='undefined'){
  const op=tierFade(scale,mapMode==='world'?0.55:1.1,mapMode==='world'?0.85:1.6);
  if(op>0.02){
   ctx.save();ctx.textAlign='center';ctx.globalAlpha=op;
   const ICON={oil:'🛢️',gas:'🔥',gold:'🥇',diamond:'💎',uranium:'☢️',rare:'🧲',coal:'⬛'};
   const placed=[];
   for(const d of W_DEPOSITS){
    let mx=d.x,my=d.y;
    if(mapMode!=='world'){ if(d.lon<-25||d.lon>50||d.lat<34||d.lat>72)continue;
     mx=(d.lon+25)*15;my=(72-d.lat)*23.5; }
    const [x,y]=toScreen(mx,my);
    if(x<0||y<0||x>rect.width||y>rect.height)continue;
    if(placed.some(b=>Math.abs(b[0]-x)<26&&Math.abs(b[1]-y)<20))continue;
    if(lastLabelBoxes.some(b=>x>b.x-4&&x<b.x+b.w+4&&y>b.y-4&&y<b.y+b.h+4))continue;
    placed.push([x,y]);
    ctx.font='11px system-ui';
    ctx.fillStyle='rgba(10,16,26,.55)';
    ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();
    ctx.fillText(ICON[d.t]||'⛏️',x,y+4);
   }
   ctx.restore();
  }
 }
 // погода: только при приближении, маленькая и над сушей региона
 if(W3.weather){
  const op=tierFade(scale,0.38,0.65);
  if(op>0.02){
   ctx.save();ctx.textAlign='center';ctx.font='11px system-ui';ctx.globalAlpha=op*0.9;
   const placed=[];
   for(const i in W3.weather){
    const r=REGIONS[i];if(!r)continue;
    const [x,y]=toScreen(r[R_CX],r[R_CY]);
    if(x<0||y<0||x>rect.width||y>rect.height)continue;
    if(placed.some(b=>Math.abs(b[0]-x)<40&&Math.abs(b[1]-y)<26))continue;
    placed.push([x,y]);
    ctx.fillStyle=W3.weather[i]==='snow'?'rgba(220,236,250,.35)':'rgba(140,180,225,.30)';
    ctx.beginPath();ctx.ellipse(x,y-8,16,7,0,0,7);ctx.fill();
    ctx.fillText(W3.weather[i]==='snow'?'❄':W3.weather[i]==='storm'?'⛈':'🌧',x,y-4);
   }
   ctx.restore();
  }
 }
 // каналы и проливы: только при приближении, без наезда на подписи городов
 if(mapMode==='world'&&typeof W_CANALS!=='undefined'){
  const op=tierFade(scale,0.42,0.7);
  if(op>0.02){
   ctx.save();ctx.textAlign='center';ctx.globalAlpha=op;
   const placed=[];
   for(const ch of W_CANALS){
    const [x,y]=toScreen(ch.x,ch.y);
    if(x<30||y<14||x>rect.width-30||y>rect.height-14)continue;
    ctx.font='10.5px system-ui';
    const label='⚓ '+ch.name,tw=ctx.measureText(label).width+10;
    if(placed.some(b=>Math.abs(b[0]-x)<(b[2]+tw)/2+6&&Math.abs(b[1]-y)<20))continue;
    if(lastLabelBoxes.some(b=>x-tw/2<b.x+b.w&&x+tw/2>b.x&&y-9<b.y+b.h&&y+9>b.y))continue;
    placed.push([x,y,tw]);
    ctx.fillStyle='rgba(8,30,48,.78)';
    ctx.beginPath();ctx.roundRect(x-tw/2,y-8,tw,16,6);ctx.fill();
    ctx.fillStyle='#bfe6ff';ctx.fillText(label,x,y+3);
   }
   ctx.restore();
  }
 }
 // железные дороги
 if(scale>0.30&&W3.rails){
  ctx.save();ctx.strokeStyle='rgba(220,220,230,.35)';ctx.lineWidth=1.4;ctx.setLineDash([4,4]);
  for(const rr of W3.rails){const a=rr.a,b=rr.b;if(!rr.built)continue;
   if(S[a].owner!==player()&&S[b].owner!==player())continue;
   const [ax,ay]=toScreen(SETTLEMENTS[a][S_X],SETTLEMENTS[a][S_Y]);
   const [bx,by]=toScreen(SETTLEMENTS[b][S_X],SETTLEMENTS[b][S_Y]);
   if(Math.max(ax,bx)<-40||Math.min(ax,bx)>rect.width+40)continue;
   ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
  }
  ctx.restore();
 }
 // спутники на орбите
 const p=player(),w=w3c(p);
 if(w&&w.sats.length){
  ctx.save();ctx.textAlign='center';ctx.font='16px system-ui';
  w.sats.forEach((s,k)=>{
   const ang=now/9000+k*2.1+s.t*6;
   const x=rect.width/2+Math.cos(ang)*rect.width*0.42,y=34+Math.sin(ang)*16;
   ctx.fillText('🛰️',x,y);
  });
  ctx.restore();
 }
}
function drawMovingUnits(ctx,toScreen,rect,now){
 if(!started||!W3)return;
 ctx.save();ctx.textAlign='center';
 const icon=(x,y,txt,label)=>{
  if(x<-30||y<-30||x>rect.width+30||y>rect.height+30)return;
  ctx.font='15px system-ui';ctx.fillStyle='rgba(10,16,26,.72)';
  ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill();ctx.fillText(txt,x,y+5);
  if(label){ctx.font='bold 10px system-ui';ctx.fillStyle='#fff';ctx.fillText(label,x,y-14)}
 };
 // армии/поезда в пути
 for(const a of W3.armies){
  const f=clamp(a.t/a.turns,0,1),A=SETTLEMENTS[a.from],B=SETTLEMENTS[a.to];
  const [x,y]=toScreen(A[S_X]+(B[S_X]-A[S_X])*f,A[S_Y]+(B[S_Y]-A[S_Y])*f);
  icon(x,y,a.rail?'🚂':'🪖',String(a.n));
 }
 // самолёты десанта (анимация)
 W3.planesFly=W3.planesFly.filter(pl=>{
  pl.t+=0.012;const A=SETTLEMENTS[pl.from],B=SETTLEMENTS[pl.to];
  const f=clamp(pl.t,0,1);
  const [x,y]=toScreen(A[S_X]+(B[S_X]-A[S_X])*f,A[S_Y]+(B[S_Y]-A[S_Y])*f-Math.sin(f*Math.PI)*60);
  icon(x,y,'✈️');return pl.t<1;
 });
 // военные корабли на воде: флоты рисуются у портов + гекс-сетка моря при выборе флота
 for(const f of fleets){
  if(!fleetShipsCount(f))continue;
  const st=SETTLEMENTS[f.at];const [x,y]=toScreen(st[S_X]+26,st[S_Y]+18);
  icon(x,y,'🚢',String(fleetShipsCount(f)));
 }
 ctx.restore();
}

