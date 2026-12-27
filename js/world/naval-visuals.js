'use strict';
/* --- корабли по воде: анимация перехода, морские гексы, торговые линии через каналы --- */
const _applyFleetMove=applyFleetMove;
applyFleetMove=function(ci,fleetId,to){
 const f=fleets.find(x=>x.id===fleetId&&x.owner===ci);
 const from=f?f.at:-1;
 const res=_applyFleetMove(ci,fleetId,to);
 if(res&&typeof res==='object'&&W3&&from>=0)
  W3.shipsSail=(W3.shipsSail||[]).concat([{from,to,t:0,owner:ci}]);
 return res;
};
const _drawMovingUnits=drawMovingUnits;
drawMovingUnits=function(ctx,toScreen,rect,now){
 _drawMovingUnits(ctx,toScreen,rect,now);
 if(!started||!W3)return;
 ctx.save();ctx.textAlign='center';
 // военные корабли плывут по воде постепенно, по морским клеткам
 W3.shipsSail=(W3.shipsSail||[]).filter(sh=>{
  sh.t+=0.008;const A=SETTLEMENTS[sh.from],B=SETTLEMENTS[sh.to],f=clamp(sh.t,0,1);
  const mx=A[S_X]+(B[S_X]-A[S_X])*f,my=A[S_Y]+(B[S_Y]-A[S_Y])*f+Math.sin(f*Math.PI)*30;
  const [x,y]=toScreen(mx,my);
  if(x>-30&&y>-30&&x<rect.width+30&&y<rect.height+30){
   ctx.font='17px system-ui';ctx.fillStyle='rgba(10,16,26,.72)';
   ctx.beginPath();ctx.arc(x,y,12,0,7);ctx.fill();ctx.fillText('🚢',x,y+6);
  }
  return sh.t<1;
 });
 // торговые корабли по морским линиям через каналы
 if(mapMode==='world'&&typeof W_CANALS!=='undefined'){
  for(const r of routes){
   if(r.kind!=='sea')continue;
   const A=SETTLEMENTS[r.from],B=SETTLEMENTS[r.to];
   const mid=W_CANALS.map(ch=>({ch,d:Math.hypot(ch.x-(A[S_X]+B[S_X])/2,ch.y-(A[S_Y]+B[S_Y])/2)}))
    .sort((a,b)=>a.d-b.d)[0];
   const pts=[[A[S_X],A[S_Y]]];
   if(mid&&mid.d<1400)pts.push([mid.ch.x,mid.ch.y]);
   pts.push([B[S_X],B[S_Y]]);
   ctx.strokeStyle='rgba(110,200,255,.55)';ctx.lineWidth=2;ctx.setLineDash([7,6]);
   ctx.lineDashOffset=-now/80;ctx.beginPath();
   pts.forEach((pt,k)=>{const [x,y]=toScreen(pt[0],pt[1]);k?ctx.lineTo(x,y):ctx.moveTo(x,y)});
   ctx.stroke();ctx.setLineDash([]);
   // корабль постепенно идёт по линии
   let total=0;const segs=[];
   for(let k=1;k<pts.length;k++){const d=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);segs.push(d);total+=d}
   let dist=((now/14000)+(r.id*0.31))%1*total,px=pts[0][0],py=pts[0][1];
   for(let k=1;k<pts.length;k++){
    if(dist<=segs[k-1]){const f=segs[k-1]?dist/segs[k-1]:0;
     px=pts[k-1][0]+(pts[k][0]-pts[k-1][0])*f;py=pts[k-1][1]+(pts[k][1]-pts[k-1][1])*f;break}
    dist-=segs[k-1];px=pts[k][0];py=pts[k][1];
   }
   const [x,y]=toScreen(px,py);
   if(x>-30&&y>-30&&x<rect.width+30&&y<rect.height+30){
    ctx.font='15px system-ui';ctx.fillStyle='rgba(10,16,26,.72)';
    ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill();ctx.fillText('⛵',x,y+5);
   }
  }
 }
 // морская гекс-сетка вокруг выбранного порта с флотом: куда может шагнуть корабль
 if(selSettle>=0&&fleets.some(f=>f.at===selSettle&&fleetShipsCount(f)>0)){
  const c=SETTLEMENTS[selSettle],R=95;
  ctx.strokeStyle='rgba(140,210,255,.5)';ctx.fillStyle='rgba(60,140,220,.10)';ctx.lineWidth=1.2;
  for(let gy=-2;gy<=2;gy++)for(let gx=-2;gx<=2;gx++){
   const hx=c[S_X]+gx*R*1.5,hy=c[S_Y]+gy*R*1.73+(gx%2?R*0.86:0);
   const [x,y]=toScreen(hx,hy);const s=R*mapScale();
   if(s<8)continue;
   ctx.beginPath();
   for(let k=0;k<6;k++){const ang=Math.PI/3*k+Math.PI/6;
    const vx=x+Math.cos(ang)*s,vy=y+Math.sin(ang)*s;k?ctx.lineTo(vx,vy):ctx.moveTo(vx,vy)}
   ctx.closePath();ctx.fill();ctx.stroke();
  }
 }
 ctx.restore();
};

