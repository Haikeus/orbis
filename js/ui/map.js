'use strict';
/* ===== карта =====
   Мир: проекция Меркатора (Европа без растяжения, как в европейской версии).
   view.h всегда подгоняется под пропорции контейнера: SVG и canvas-оверлей
   совпадают пиксель в пиксель, ничего не «висит в воздухе». */
let MAPW=7200,MAPH=(typeof W_META!=='undefined'?W_META.height:4711),mapMode='world';
let COUNTRIES=W_COUNTRIES,REGIONS=W_REGIONS,SETTLEMENTS=W_SETTLEMENTS;
let view={x:0,y:0,w:7200,h:4711};
const svgNS='http://www.w3.org/2000/svg';
let pathEls=[],dotEls=[],labelEls=[],shelfEls=[],islandEls=[],regionBBox=[],terrainEls=[];
function wrapRect(){const r=$('mapWrap').getBoundingClientRect();
 return {width:r.width||390,height:r.height||460,left:r.left,top:r.top}}
/* подогнать высоту вида под контейнер: масштаб по X и Y одинаковый */
function syncAspect(){
 const r=wrapRect();view.h=view.w*r.height/r.width;
}
function clampView(){
 syncAspect();
 const mx=Math.max(160,(view.w-MAPW)/2+160),my=Math.max(140,(view.h-MAPH)/2+140);
 view.x=clamp(view.x,-mx,MAPW-view.w+mx);
 view.y=clamp(view.y,-my,MAPH-view.h+my);
}
function fitMap(){
 const r=wrapRect();
 const w=Math.max(MAPW,MAPH*r.width/r.height)*1.02;
 view={x:(MAPW-w)/2,y:0,w,h:w*r.height/r.width};
 view.y=(MAPH-view.h)/2;clampView();applyView(true);
}
function pathBBox(d){
 const n=d.match(/-?\d+(?:\.\d+)?/g);if(!n)return[0,0,0,0];
 let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;
 for(let k=0;k+1<n.length;k+=2){const x=+n[k],y=+n[k+1];
  if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 return[x0,y0,x1,y1];
}
function buildMap(){
 const g=$('mapG'),sg=$('settleG'),lg=$('labelG'),sh=$('shelfG'),ig=$('islandG'),
       clip=$('landClip');
 g.innerHTML='';sg.innerHTML='';lg.innerHTML='';sh.innerHTML='';ig.innerHTML='';
 clip.innerHTML='';
 pathEls=[];dotEls=[];labelEls=[];shelfEls=[];islandEls=[];regionBBox=[];terrainEls=[];
 const capOfRegion={};
 SETTLEMENTS.forEach((s,i)=>{if(s[S_TYPE]===3)capOfRegion[s[S_REG]]=i});
 REGIONS.forEach((r,i)=>{
  const bb=pathBBox(r[R_PATH]);regionBBox.push(bb);
  const cp=document.createElementNS(svgNS,'path');
  cp.setAttribute('d',r[R_PATH]);clip.appendChild(cp);
  const shelf=document.createElementNS(svgNS,'path');
  shelf.setAttribute('d',r[R_PATH]);sh.appendChild(shelf);shelfEls.push(shelf);
  const p=document.createElementNS(svgNS,'path');
  p.setAttribute('d',r[R_PATH]);p.dataset.reg=i;
  p.setAttribute('stroke','rgba(9,16,26,.62)');
  g.appendChild(p);pathEls.push(p);
  /* местность НЕ рисуется узором: только лёгкий оттенок заливки в paintMap,
     а тип местности виден текстом в карточке города/области */
  /* островной диск: мелкая суша видна как земля, а не точка названия */
  const bw=bb[2]-bb[0],bh=bb[3]-bb[1];
  if(Math.max(bw,bh)<64&&bw*bh<2600){
   const cap=capOfRegion[i];
   const cx=cap!==undefined?SETTLEMENTS[cap][S_X]:r[R_CX];
   const cy=cap!==undefined?SETTLEMENTS[cap][S_Y]:r[R_CY];
   const el=document.createElementNS(svgNS,'ellipse');
   el.setAttribute('cx',cx);el.setAttribute('cy',cy);
   el.setAttribute('stroke','rgba(9,16,26,.75)');
   el.dataset.reg=i;el.style.pointerEvents='none';
   ig.appendChild(el);
   islandEls.push({el,reg:i,cx,cy,real:Math.max(bw,bh)/2});
  }
 });
 SETTLEMENTS.forEach((s,i)=>{
  const c=document.createElementNS(svgNS,'circle');
  c.setAttribute('cx',s[S_X]);c.setAttribute('cy',s[S_Y]);
  c.setAttribute('r',2);
  c.setAttribute('stroke','rgba(9,16,26,.85)');
  c.dataset.settle=i;sg.appendChild(c);dotEls.push(c);
  const t=document.createElementNS(svgNS,'text');
  t.setAttribute('fill',s[S_TYPE]===3?'#f7f9fc':'#dde6f2');
  t.setAttribute('stroke','rgba(8,14,24,.62)');t.setAttribute('paint-order','stroke');
  t.setAttribute('font-weight',s[S_TYPE]>=2?'600':'400');
  t.textContent=(s[S_TYPE]===3?'★ ':'')+s[S_NAME];
  t.dataset.settle=i;t.style.pointerEvents='none';t.style.display='none';
  lg.appendChild(t);labelEls.push(t);
 });
 lastStyleScale=0;applyView(true);paintMap();
}
/* экранный масштаб: пикселей на единицу карты (одинаковый по X и Y) */
function mapScale(){
 const r=wrapRect();return r.width/view.w;
}
const LABEL_PX=[10,10.5,11.5,12.5],DOT_PX=[1.6,2.1,2.7,3.6];
let lastStyleScale=0,lastTier='',lastLabelBoxes=[];
/* ярусы зума: мир/континент — чисто; регион — текстура; близко — горы/леса/ресурсы */
function zoomTier(scale){
 if(mapMode!=='world')return scale<0.55?0:scale<1.3?1:2;
 return scale<0.20?0:scale<0.55?1:2;
}
function tierFade(scale,a,b){return clamp((scale-a)/(b-a),0,1)}
function labelTier(type,scale){
 if(mapMode==='world'){
  if(type===3)return scale>0.045;
  if(type===2)return scale>0.34;
  if(type===1)return scale>0.85;
  return scale>1.7;
 }
 if(type===3)return scale>0.28;
 if(type===2)return scale>0.8;
 if(type===1)return scale>1.6;
 return scale>3.0;
}
function applyView(force){
 clampView();
 $('map').setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`);
 const scale=mapScale();
 const tier=[3,2,1,0].map(t=>labelTier(t,scale)?1:0).join('')+zoomTier(scale);
 if(!force&&lastStyleScale&&Math.abs(scale/lastStyleScale-1)<0.03&&tier===lastTier)return;
 lastStyleScale=scale;lastTier=tier;
 const u=1/scale; // одна экранная точка в единицах карты
 for(let i=0;i<pathEls.length;i++){
   pathEls[i].setAttribute('stroke-width',(i===selRegion?1.8:0.75)*u);
   shelfEls[i].setAttribute('stroke-width',5.5*u);
 }
 /* островные диски: минимум ~7px на мире, с приближением уступают настоящему полигону */
 const islFade=1-tierFade(scale,0.4,0.9);
 for(const isl of islandEls){
  const realPx=isl.real*scale;
  const rPx=Math.max(realPx,7*islFade);
  const r=rPx*u;
  isl.el.setAttribute('rx',r);isl.el.setAttribute('ry',r*0.74);
  isl.el.setAttribute('stroke-width',1.1*u);
  /* диск нужен только пока настоящая земля мельче ~6px */
  isl.el.style.display=(realPx>=6.5||rPx<2)?'none':'';
 }
 for(let i=0;i<dotEls.length;i++){
   const s=SETTLEMENTS[i],type=s[S_TYPE];
   const show=mapMode==='world'?(type===3||(type===2&&scale>0.42)||(type===1&&scale>0.95)||(type===0&&scale>1.6)||i===selSettle):(type===3||(type===2&&scale>0.55)||(type===1&&scale>1.3)||(type===0&&scale>2.4)||i===selSettle);
   dotEls[i].style.display=show?'':'none';
   dotEls[i].setAttribute('r',DOT_PX[type]*u);
   dotEls[i].setAttribute('stroke-width',(i===selSettle?1.6:0.85)*u);
 }
 /* подписи: экранный размер + отсечение пересечений по приоритету */
 const order=SETTLEMENTS.map((s,i)=>i).sort((a,b)=>{
   const pa=(a===selSettle?1e9:0)+SETTLEMENTS[a][S_TYPE]*1e6+Math.log10(SETTLEMENTS[a][S_POP]+10)*1e4
     +(S[a]&&S[a].owner===player()?5000:0);
   const pb=(b===selSettle?1e9:0)+SETTLEMENTS[b][S_TYPE]*1e6+Math.log10(SETTLEMENTS[b][S_POP]+10)*1e4
     +(S[b]&&S[b].owner===player()?5000:0);
   return pb-pa});
 const placed=[],cell=64,grid=new Map();lastLabelBoxes=placed;
 const pad=scale<0.2?10:5;
 for(const i of order){
   const s=SETTLEMENTS[i],t=labelEls[i],type=s[S_TYPE];
   if(!labelTier(type,scale)&&i!==selSettle){t.style.display='none';continue}
   const px=LABEL_PX[type],name=t.textContent;
   const wpx=name.length*px*0.60+6,hpx=px+4;
   const X=(s[S_X]-view.x)*scale+DOT_PX[type]+3,Y=(s[S_Y]-view.y)*scale-hpx/2;
   let clash=false;
   const gx=Math.floor(X/cell),gy=Math.floor(Y/cell);
   for(let ax=gx-2;ax<=gx+2&&!clash;ax++)for(let ay=gy-1;ay<=gy+1&&!clash;ay++){
     const lst=grid.get(ax+'_'+ay);if(!lst)continue;
     for(const b of lst)if(X<b.x+b.w+pad&&X+wpx+pad>b.x&&Y<b.y+b.h+3&&Y+hpx+3>b.y){clash=true;break}
   }
   if(clash&&i!==selSettle){t.style.display='none';continue}
   const box={x:X,y:Y,w:wpx,h:hpx};placed.push(box);
   const k=Math.floor(X/cell)+'_'+Math.floor(Y/cell);
   if(!grid.has(k))grid.set(k,[]);grid.get(k).push(box);
   t.style.display='';
   t.setAttribute('font-size',px*u);
   t.setAttribute('stroke-width',2.6*u);
   t.setAttribute('x',s[S_X]+(DOT_PX[type]+3)*u);
   t.setAttribute('y',s[S_Y]+px*0.35*u);
 }
 paintStacks(false);
}
function centerOn(cx,cy,zoom){
 const r=wrapRect();
 const base=Math.max(MAPW,MAPH*r.width/r.height);
 const w=clamp(base/(zoom||1),90,base*1.05);
 view={x:cx-w/2,y:cy-(w*r.height/r.width)/2,w,h:w*r.height/r.width};
 applyView(true);
}
/* стартовый вид: вся своя страна в кадре с запасом */
function frameCountry(ci){
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,n=0;
 SETTLEMENTS.forEach((s,i)=>{if(S[i]&&S[i].owner===ci){n++;
   x0=Math.min(x0,s[S_X]);x1=Math.max(x1,s[S_X]);y0=Math.min(y0,s[S_Y]);y1=Math.max(y1,s[S_Y])}});
 if(!n){fitMap();return}
 const r=wrapRect(),asp=r.width/r.height;
 const bw=Math.max(70,x1-x0),bh=Math.max(60,y1-y0);
 const minW=mapMode==='world'?340:320;
 const w=clamp(Math.max(bw*1.55,bh*1.55*asp,minW),minW,MAPW*1.05);
 view={x:(x0+x1)/2-w/2,y:(y0+y1)/2-(w/asp)/2,w,h:w/asp};
 applyView(true);
}
window.addEventListener('resize',()=>applyView(true));
function paintMap(){
 for(let i=0;i<REGIONS.length;i++){
  const owner=R[i].owner;
  const terTint=REGIONS[i][R_TER]==='mountain'?-16:REGIONS[i][R_TER]==='north'?13:REGIONS[i][R_TER]==='coast'?5:0;
  pathEls[i].setAttribute('fill',shade(C[owner].color,(owner===player()?24:-12)+terTint));
  pathEls[i].setAttribute('stroke',i===selRegion?'#ffd76a':'rgba(9,16,26,.62)');
 }
 for(const isl of islandEls){
  const owner=R[isl.reg].owner;
  isl.el.setAttribute('fill',shade(C[owner].color,owner===player()?30:-6));
 }
 for(let i=0;i<S.length;i++){
  const s=S[i];
  dotEls[i].setAttribute('fill',s.owner===player()?'#ffd76a':shade(C[s.owner].color,40));
  dotEls[i].setAttribute('stroke',i===selSettle?'#fff':'rgba(10,16,26,.8)');
 }
 paintStacks(true);updateTop();
}
let lastBadgeScale=0;
function paintStacks(force){
 const g=$('stackG');
 const scale=mapScale();
 if(force===false&&lastBadgeScale&&Math.abs(scale/lastBadgeScale-1)<0.03)return;
 lastBadgeScale=scale;
 g.innerHTML='';
 const u=1/scale,me=player();
 const cand=[];
 for(let i=0;i<S.length;i++){
   const s=S[i],type=SETTLEMENTS[i][S_TYPE];
   const show=i===selSettle
     ||(scale>1.9&&s.gar>=5)
     ||(scale>1.0&&type>=2&&s.gar>=6&&me>=0&&atWar(me,s.owner));
   if(show)cand.push(i);
 }
 cand.sort((a,b)=>(b===selSettle?1e9:0)+S[b].gar*100+SETTLEMENTS[b][S_TYPE]
   -((a===selSettle?1e9:0)+S[a].gar*100+SETTLEMENTS[a][S_TYPE]));
 const placed=[];
 for(const i of cand){
   const s=S[i],st=SETTLEMENTS[i];
   const txt=String(s.gar),wpx=txt.length*6.4+9,hpx=14;
   const X=(st[S_X]-view.x)*scale-wpx/2,Y=(st[S_Y]-view.y)*scale-DOT_PX[st[S_TYPE]]-hpx-3;
   if(i!==selSettle&&(placed.some(b=>X<b.x+b.w+2&&X+wpx+2>b.x&&Y<b.y+b.h+2&&Y+hpx+2>b.y)
     ||lastLabelBoxes.some(b=>X<b.x+b.w&&X+wpx>b.x&&Y<b.y+b.h&&Y+hpx>b.y)))continue;
   placed.push({x:X,y:Y,w:wpx,h:hpx});
   const own=s.owner===me,war=me>=0&&atWar(me,s.owner);
   const grp=document.createElementNS(svgNS,'g');grp.style.pointerEvents='none';
   const r=document.createElementNS(svgNS,'rect');
   r.setAttribute('x',st[S_X]-wpx/2*u);r.setAttribute('y',st[S_Y]-(DOT_PX[st[S_TYPE]]+hpx+3)*u);
   r.setAttribute('width',wpx*u);r.setAttribute('height',hpx*u);r.setAttribute('rx',7*u);
   r.setAttribute('fill',own?'rgba(52,66,34,.92)':war?'rgba(74,36,36,.92)':'rgba(30,40,56,.92)');
   r.setAttribute('stroke',own?'rgba(216,190,110,.85)':war?'rgba(216,140,130,.7)':'rgba(150,168,196,.55)');
   r.setAttribute('stroke-width',0.9*u);
   const t=document.createElementNS(svgNS,'text');
   t.setAttribute('x',st[S_X]);t.setAttribute('y',st[S_Y]-(DOT_PX[st[S_TYPE]]+hpx/2+3)*u+3.4*u);
   t.setAttribute('text-anchor','middle');t.setAttribute('font-size',10*u);
   t.setAttribute('font-weight','700');
   t.setAttribute('fill',own?'#f3e9c8':war?'#f2d7d2':'#dbe4f0');
   t.textContent=txt;
   grp.appendChild(r);grp.appendChild(t);g.appendChild(grp);
 }
}
function updateTop(){
 if(!started)return;
 const p=player(),c=C[p];
 $('tbCountry').textContent=`${c.flag} ${c.name}`+(mode!=='solo'?` · ${humans[curHuman].name}`:'');
 $('tbTurn').textContent=`Ход ${turn} · ${MONTHS[(turn-1)%12]} ${(scenario==='2026'?2026:+scenario)+Math.floor((turn-1)/12)} · ${SEASON_RU[seasonOfTurn()]}`;
 $('rMoney').textContent=fmt(c.money);$('rFood').textContent=fmt(c.food);
 $('rSteel').textContent=fmt(c.steel);$('rOil').textContent=fmt(c.oil);
 $('rMan').textContent=fmt(c.man);$('rArmy').textContent=fmt(countryArmy(p));
 const mine=countrySettlements(p).length,caps=S.filter((s,i)=>s.owner===p&&SETTLEMENTS[i][S_TYPE]===3).length;
 $('goalBox').innerHTML=`Цель: 35% населённых пунктов или 15 столиц.<br>У тебя: <b>${mine}</b> из ${S.length} (${(mine/S.length*100).toFixed(1)}%), столиц: <b>${caps}</b>.`+
  (mode==='online'?`<br>Комната: <b>${NET.code||'—'}</b> · ${NET.connected?'🟢 на связи':'🔴 нет связи'}`:'');
}
/* панорама и масштаб: равномерный масштаб, инерция, плавный зум */
(function(){
 const wrap=$('mapWrap');let pointers=new Map(),lastDist=0,moved=0,sx=0,sy=0;
 let velX=0,velY=0,lastT=0,inertiaId=0;
 function stopInertia(){if(inertiaId)cancelAnimationFrame(inertiaId);inertiaId=0}
 function startInertia(){
  stopInertia();
  let vx=velX,vy=velY; // px/ms
  if(Math.hypot(vx,vy)<0.05)return;
  let prev=performance.now();
  const step=now=>{
   const dt=Math.min(50,now-prev);prev=now;
   const rect=wrapRect(),scale=view.w/rect.width;
   view.x-=vx*dt*scale;view.y-=vy*dt*scale;
   clampView();applyView();
   const decay=Math.pow(0.94,dt/16.7);vx*=decay;vy*=decay;
   if(Math.hypot(vx,vy)>0.02)inertiaId=requestAnimationFrame(step);
   else inertiaId=0;
  };
  inertiaId=requestAnimationFrame(step);
 }
 wrap.addEventListener('pointerdown',e=>{stopInertia();velX=velY=0;lastT=performance.now();
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   sx=e.clientX;sy=e.clientY;moved=0;
   if(pointers.size===2){const p=[...pointers.values()];lastDist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}});
 wrap.addEventListener('pointermove',e=>{
   if(!pointers.has(e.pointerId))return;
   const prev=pointers.get(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   moved+=Math.abs(e.clientX-prev.x)+Math.abs(e.clientY-prev.y);
   const rect=wrapRect(),scale=view.w/rect.width;
   if(pointers.size===1&&moved>4){
     const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
     view.x-=dx*scale;view.y-=dy*scale;clampView();applyView();
     const now=performance.now(),dt=Math.max(1,now-lastT);lastT=now;
     velX=velX*0.7+(dx/dt)*0.3;velY=velY*0.7+(dy/dt)*0.3;
   }else if(pointers.size===2){
     const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
     if(lastDist>0)zoomAt((p[0].x+p[1].x)/2,(p[0].y+p[1].y)/2,lastDist/d);
     lastDist=d;
   }});
 const up=e=>{const wasClick=moved<6&&pointers.size===1;pointers.delete(e.pointerId);
   if(wasClick)mapClick(e);else if(pointers.size===0)startInertia();};
 wrap.addEventListener('pointerup',up);wrap.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId)});
 wrap.addEventListener('wheel',e=>{e.preventDefault();stopInertia();
   zoomAt(e.clientX,e.clientY,e.deltaY>0?1.16:0.87)},{passive:false});
 function zoomAt(cx,cy,f){
   const rect=wrapRect();
   const mx=view.x+(cx-rect.left)/rect.width*view.w,
         my=view.y+(cy-rect.top)/rect.height*view.h;
   const maxW=Math.max(MAPW,MAPH*rect.width/rect.height)*1.08;
   const nw=clamp(view.w*f,mapMode==='world'?110:70,maxW);
   const nh=nw*rect.height/rect.width;
   view.x=mx-(cx-rect.left)/rect.width*nw;
   view.y=my-(cy-rect.top)/rect.height*nh;
   view.w=nw;view.h=nh;clampView();applyView();
 }
 $('zoomIn').onclick=()=>{const r=wrapRect();zoomAt(r.left+r.width/2,r.top+r.height/2,0.68)};
 $('zoomOut').onclick=()=>{const r=wrapRect();zoomAt(r.left+r.width/2,r.top+r.height/2,1.47)};
 $('zoomHome').onclick=()=>fitMap();
})();
function screenToMap(e){
 const rect=$('mapWrap').getBoundingClientRect();
 return {x:view.x+(e.clientX-rect.left)/rect.width*view.w,
         y:view.y+(e.clientY-rect.top)/rect.height*view.h};
}
function mapClick(e){
 if(!started||gameOver)return;
 const m=screenToMap(e);
 let best=-1,bd=1e9;
 for(let i=0;i<S.length;i++){
   const s=SETTLEMENTS[i];
   if(s[S_TYPE]===0&&view.w>700)continue;
   const d=Math.hypot(s[S_X]-m.x,s[S_Y]-m.y);
   if(d<bd){bd=d;best=i}
 }
 const thresh=Math.max(9,view.w/34);
 if(best>=0&&bd<thresh){selectSettle(best);return}
 const el=document.elementFromPoint(e.clientX,e.clientY);
 if(el&&el.dataset&&el.dataset.reg!==undefined)selectRegion(+el.dataset.reg);
}

