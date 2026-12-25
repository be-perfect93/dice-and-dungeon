(() => {
'use strict';
const canvas=document.getElementById('bossAnimation');
const ctx=canvas.getContext('2d');
const board=document.getElementById('board');
const app=document.getElementById('app');
const billboard=document.querySelector('.bossbb');
const arena=billboard.parentElement;
const boss=new Image(),chest=new Image(),goldMound=new Image();
let moundArt=goldMound;
goldMound.onload=()=>{
 const shaded=document.createElement('canvas');
 shaded.width=564;shaded.height=410;
 const g=shaded.getContext('2d');
 if(!g)return;
 g.filter='saturate(.62) brightness(.94)';
 g.imageSmoothingQuality='high';
 g.drawImage(goldMound,0,0,shaded.width,shaded.height);
 moundArt=shaded;
};
boss.src='assets/tree-boss.png';chest.src='assets/tile-chest.png';
goldMound.src='assets/boss-gold-mound-art.png';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
function pathOn(context,vertices){context.beginPath();vertices.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.closePath()}
function makeLink(edge){
 const art=document.createElement('canvas'),g=art.getContext('2d'),size=11;
 art.width=64;art.height=48;
 g.setTransform(3,0,0,3,32,24);
 const rx=size*.65, ry=size*(edge?.18:.34);
 g.beginPath();g.ellipse(0,0,rx,ry,0,0,Math.PI*2);
 g.strokeStyle='#282034';g.lineWidth=size*.37;g.stroke();
 g.strokeStyle='#80728f';g.lineWidth=size*.24;g.stroke();
 g.beginPath();g.ellipse(-.3,-.7,rx,ry,0,Math.PI,Math.PI*1.95);
 g.strokeStyle='#d9cce7';g.lineWidth=1;g.stroke();
 return art;
}
const chainLinks=[makeLink(false),makeLink(true)];
const sprite={x:185,y:122,w:390,h:305};
const ground={x:sprite.x+sprite.w/2,y:sprite.y+sprite.h};
const guardedChest={x:ground.x,y:ground.y+55};
const jackpotChest={x:ground.x,y:396};
// Independent artwork layers, in the original 512 x 400 sprite coordinates.
const rigSize={w:512,h:400};
const arms=[
 {pivot:{x:172,y:210},wrist:{x:100,y:253},
  cut:[[0,190],[133,190],[149,199],[167,190],[184,197],[189,215],[168,243],[160,270],[151,334],[0,334]],
  erase:[[0,190],[133,190],[149,199],[158,193],[173,200],[174,215],[157,239],[149,270],[145,334],[0,334]]},
 {pivot:{x:345,y:210},wrist:{x:414,y:260},
  cut:[[512,191],[408,191],[390,190],[365,189],[343,194],[327,207],[329,224],[350,246],[358,341],[512,347]],
  erase:[[512,191],[408,191],[390,190],[365,189],[352,197],[343,210],[344,224],[360,246],[365,341],[512,347]]}
];
const ankles=[{x:161,y:354},{x:343,y:354}];
let rigLayers=null;

function makeLayer(){
 const layer=document.createElement('canvas');layer.width=rigSize.w;layer.height=rigSize.h;return layer;
}
function createRig(){
 if(rigLayers||!boss.complete||!boss.naturalWidth)return;
 const body=makeLayer(),bodyCtx=body.getContext('2d');
 bodyCtx.drawImage(boss,0,0,rigSize.w,rigSize.h);
 const armLayers=arms.map(arm=>{
   const layer=makeLayer(),c=layer.getContext('2d');
   pathOn(c,arm.cut);c.clip();c.drawImage(boss,0,0,rigSize.w,rigSize.h);
   // Keep a small shoulder overlap on the body for a clean rotating joint.
   bodyCtx.save();bodyCtx.globalCompositeOperation='destination-out';pathOn(bodyCtx,arm.erase);bodyCtx.fill();bodyCtx.restore();
   return layer;
 });
 rigLayers={body,armLayers};
}
function armAngle(i,t,rage){
 const side=i===0?1:-1;
 const idle=Math.sin(t*1.55+i*.9)*.012;
 // Left hand claws outward first, then the right hand follows.
 const phase=clamp((rage-(i===0?.03:.48))/(i===0?.49:.50),0,1);
 const anticipation=-.075*Math.sin(Math.PI*smooth(0,.22,phase))*(1-smooth(.12,.26,phase));
 const swipe=.25*Math.sin(Math.PI*smooth(.18,.93,phase));
 const recoil=-.055*Math.sin(Math.PI*smooth(.68,1,phase));
 return side*(idle+anticipation+swipe+recoil);
}
function rotatePoint(p,pivot,angle){
 const dx=p.x-pivot.x,dy=p.y-pivot.y;
 return {x:pivot.x+dx*Math.cos(angle)-dy*Math.sin(angle),y:pivot.y+dx*Math.sin(angle)+dy*Math.cos(angle)};
}
function rigTransform(t,scale){
 // Spine boss: no code breathing, the idle animation carries the motion.
 return {x:sprite.x+sprite.w/2,y:sprite.y+sprite.h,sx:sprite.w/rigSize.w*scale,sy:sprite.h/rigSize.h*scale};
}
function worldPoint(p,transform){
 return {x:transform.x+(p.x-rigSize.w/2)*transform.sx,y:transform.y+(p.y-rigSize.h)*transform.sy};
}
function getSockets(t,rage,scale){
 const transform=rigTransform(t,scale);
 if(spineBoss.sockets)return spineBoss.sockets.map(k=>{
   const b=spineBoss.sk.findBone(k.bone),p=toWorld(boneMatrix(b),k.local);
   return {...worldPoint(p,transform),angle:Math.atan2(b.c,b.a)-k.angle};
 });
 return [...arms.map(arm=>({...worldPoint(arm.wrist,transform),angle:0})),...ankles.map(ankle=>({...worldPoint(ankle,transform),angle:0}))];
}
function drawRageEyes(t,rage){
 const power=smooth(0,.11,rage)*(1-smooth(.84,1,rage));
 if(power<.001)return;
 const eyes=[
   {x:206,y:209,points:[[194,198],[214,209],[216,213],[208,219],[200,214]]},
   {x:262,y:209,points:[[249,211],[274,197],[270,211],[263,218],[253,218]]}
 ];
 ctx.save();
 for(let i=0;i<eyes.length;i++){
   const eye=eyes[i],flicker=.85+.15*Math.sin(t*26+i*2.4);
   const strength=power*flicker;
   ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=strength*.83;
   const glow=ctx.createRadialGradient(eye.x,eye.y,1,eye.x,eye.y,32);
   glow.addColorStop(0,'#fff0a8');glow.addColorStop(.25,'#ff851e');glow.addColorStop(.55,'#d82c09a0');glow.addColorStop(1,'#b8190500');
   ctx.fillStyle=glow;ctx.fillRect(eye.x-34,eye.y-34,68,68);
   ctx.restore();
   ctx.save();ctx.globalAlpha=strength;
   const flame=ctx.createLinearGradient(eye.x,eye.y+5,eye.x,eye.y-37);
   flame.addColorStop(0,'#fff7cf');flame.addColorStop(.32,'#ffd24f');flame.addColorStop(.65,'#ff651e');flame.addColorStop(1,'#fd301200');
   const sway=Math.sin(t*17+i*1.9)*5;
   const height=22+8*Math.sin(t*22+i);
   ctx.fillStyle=flame;ctx.shadowColor='#ff5a18';ctx.shadowBlur=13;
   ctx.beginPath();ctx.moveTo(eye.x-9,eye.y+3);
   ctx.bezierCurveTo(eye.x-19,eye.y-7,eye.x-5,eye.y-18,eye.x-7+sway,eye.y-height);
   ctx.bezierCurveTo(eye.x+5,eye.y-17,eye.x+4,eye.y-10,eye.x+8+sway,eye.y-height*.68);
   ctx.bezierCurveTo(eye.x+15,eye.y-11,eye.x+13,eye.y+1,eye.x+8,eye.y+4);
   ctx.closePath();ctx.fill();
   ctx.shadowBlur=7;ctx.fillStyle='#fff6b6';pathOn(ctx,eye.points);ctx.fill();
   ctx.shadowBlur=0;
   for(let j=0;j<5;j++){
     const age=(t*1.9+j*.2+i*.11)%1;
     ctx.globalAlpha=strength*(1-age)*.85;ctx.fillStyle=j%2?'#ff952b':'#ffe299';
     ctx.beginPath();ctx.arc(eye.x+Math.sin(j*2.7+age*5)*age*12,eye.y-10-age*35,1.5*(1-age)+.2,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
 }
 ctx.restore();
}
// ---- Spine boss (anim_boss) ----
// Spine units = pixels of the original 512 x 400 sprite, origin at (258, 388), y up.
const spineBoss={sk:null,state:null,renderer:null,pages:[],sockets:null,eyesRef:null,freed:false};
const BOSS_ORIGIN={x:258,y:388};
const boneMatrix=b=>({a:b.a,b:b.b,c:b.c,d:b.d,x:b.worldX,y:b.worldY});
const toWorld=(m,p)=>({x:m.a*p.x+m.b*p.y+m.x,y:m.c*p.x+m.d*p.y+m.y});
const toLocal=(m,p)=>{const det=m.a*m.d-m.b*m.c,dx=p.x-m.x,dy=p.y-m.y;return {x:(m.d*dx-m.b*dy)/det,y:(-m.c*dx+m.a*dy)/det}};
const CHAIN_ANIM={hand_R:'chain_break_1',hand_L:'chain_break_2',foot_R:'chain_break_3',foot_L:'chain_break_4'};
window.loadSpineSkeleton('anim_boss').then(data=>{
 const sk=new spine.Skeleton(data);
 sk.x=BOSS_ORIGIN.x;sk.y=BOSS_ORIGIN.y;sk.scaleY=-1;
 sk.setToSetupPose();sk.updateWorldTransform();
 // The game's chain sockets and eye glow keep their places on the art, attached to the bones that carry them.
 const nearest=(p,names)=>names.map(n=>sk.findBone(n)).sort((a,b)=>Math.hypot(a.worldX-p.x,a.worldY-p.y)-Math.hypot(b.worldX-p.x,b.worldY-p.y))[0];
 spineBoss.sockets=[...arms.map(a=>a.wrist).map(p=>[p,nearest(p,['hand_R','hand_L'])]),...ankles.map(p=>[p,nearest(p,['foot_R','foot_L'])])]
  .map(([p,b])=>({bone:b.data.name,local:toLocal(boneMatrix(b),p),angle:Math.atan2(b.c,b.a)}));
 spineBoss.eyesRef=boneMatrix(sk.findBone('eyes'));
 const stateData=new spine.AnimationStateData(data);stateData.defaultMix=.1;
 const state=new spine.AnimationState(stateData);
 state.setAnimation(0,'idle_chained',true);
 const renderer=new spine.canvas.SkeletonRenderer(ctx);renderer.triangleRendering=true;
 const pages=data.canvasTextures.map(texture=>({
  texture,
  pixelsPerUnit:texture.getImage().src.endsWith('/anim_boss-art-hd.png')?2:1
 }));
 Object.assign(spineBoss,{sk,state,renderer,pages});
}).catch(error=>console.error('anim_boss',error));
function playBoss(name,...next){
 if(!spineBoss.state)return;
 spineBoss.state.setAnimation(0,name,false);
 for(const n of next)spineBoss.state.addAnimation(0,n,false,0);
 spineBoss.state.addAnimation(0,'idle_chained',true,0);
}
// ---- Spine chest (anim_chest) ----
// One chest on the gold mound for the whole round. Its level follows the chains broken:
// 0-1 chains idle_lvl1, 2 chains lvl1_to_lvl2, 3 chains lvl2_to_lvl3, 4 chains (boss freed) lvl3_to_lvlmax.
// Drawn twice the width of the old static chest, on two canvases over the boss canvas:
// coins/chest normal, add_ slots additive (mix-blend-mode plus-lighter) so the FX add onto the board.
// scales per level (lvl1, lvl2, lvl3, lvlmax): 1 = twice the old static chest's width (180 units); the size
// changes over the level's transition. down: shift below the old ground line.
const CHEST={width:180,scales:[.75,.8,.9,1],down:12,levels:['idle_lvl1','idle_lvl2','idle_lvl3','idle_lvlmax'],
 steps:['lvl1_to_lvl2','lvl2_to_lvl3','lvl3_to_lvlmax']};
const spineChest={sk:null,state:null,level:0,shown:0,box:null};
const chestLayer=blend=>{const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');
 c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2'+(blend?';mix-blend-mode:'+blend:'');
 canvas.after(c);return c};
const chestA=chestLayer(CSS.supports('mix-blend-mode','plus-lighter')?'plus-lighter':'screen'),chestN=chestLayer('');
chestN.classList.add('chest-art');
chestA.style.opacity='.78';
canvas.after(chestN);   // order: boss canvas, chest normal, chest additive
const chestCtxN=chestN.getContext('2d'),chestCtxA=chestA.getContext('2d');
const chestPalettePages=new WeakMap();
function chestPalettePage(source){
 if(chestPalettePages.has(source))return chestPalettePages.get(source);
 const art=document.createElement('canvas'),g=art.getContext('2d');
 if(!g||!('filter' in g))return source;
 g.filter='url(#chestPalette)';
 if(g.filter==='none')return source;
 art.width=source.width;art.height=source.height;
 g.filter='url(#chestPalette)';
 g.drawImage(source,0,0);
 chestN.classList.remove('chest-art');
 chestPalettePages.set(source,art);
 return art;
}
window.loadSpineSkeleton('anim_chest').then(data=>{
 const sk=new spine.Skeleton(data),state=new spine.AnimationState(new spine.AnimationStateData(data));
 state.setAnimation(0,CHEST.levels[0],true);state.apply(sk);sk.updateWorldTransform();
 // the closed chest's box (chest_lv1 in idle_lvl1) sets the size and the ground line
 const sl=sk.findSlot('chest_lv1'),v=new Array(8);sl.getAttachment().computeWorldVertices(sl.bone,v,0,2);
 const xs=[v[0],v[2],v[4],v[6]],ys=[v[1],v[3],v[5],v[7]];
 spineChest.box={cx:(Math.min(...xs)+Math.max(...xs))/2,bottom:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
 const r=c=>{const x=new spine.canvas.SkeletonRenderer(c);x.triangleRendering=true;return x};
 Object.assign(spineChest,{sk,state,texture:data.canvasTexture,rN:r(chestCtxN),rA:r(chestCtxA)});
 setChestLevel(spineChest.level,true);
}).catch(error=>console.error('anim_chest',error));
// anim_wintier's transition plays once on the chest at each level-up, 0.5 s after the chain breaks
// (when the camera has arrived). Its core burst (about 1000 units) is drawn 2x the chest's current width.
const CHEST_FX={delay:.5,core:1000,ofChest:2};
let chestFxData=null;const chestFx=[];
window.loadSpineSkeleton('anim_wintier').then(d=>{chestFxData=d}).catch(error=>console.error('anim_wintier',error));
function chestLevelUpFx(){
 if(!chestFxData)return;
 const sk=new spine.Skeleton(chestFxData),state=new spine.AnimationState(new spine.AnimationStateData(chestFxData));
 const entry=state.setAnimation(0,'transition',false);
 chestFx.push({sk,state,entry,wait:CHEST_FX.delay});
}
function setChestLevel(level,instant){
 const c=spineChest;
 if(!c.state){c.level=level;return}
 if(instant){chestFx.length=0;c.shown=c.level=level;c.state.setAnimation(0,CHEST.levels[level],true);c.grow={from:CHEST.scales[level],to:CHEST.scales[level],t:0,dur:0};return}
 if(level<=c.shown)return;
 let dur=c.state.setAnimation(0,CHEST.steps[c.shown],false).animation.duration;
 for(let k=c.shown+1;k<level;k++)dur+=c.state.addAnimation(0,CHEST.steps[k],false,0).animation.duration;
 c.grow={from:chestScale(),to:CHEST.scales[level],t:0,dur};
 chestLevelUpFx();
 c.state.addAnimation(0,CHEST.levels[level],true,0);
 c.shown=c.level=level;
}
function chestScale(){const g=spineChest.grow;if(!g)return CHEST.scales[0];if(!g.dur||g.t>=g.dur)return g.to;const k=g.t/g.dur,e=k*k*(3-2*k);return g.from+(g.to-g.from)*e}
function chestLevelFromChains(){const n=brokenAt.filter(v=>v!==null).length;return Math.max(0,n-1)}
function drawSpineChest(position,dt,m,dpr){
 const c=spineChest;
 if(!c.sk)return;
 // Match the camera, but allocate only around the chest and its bursts.
 const scale=m.a/dpr, cx=(m.e+position.x*m.a)/dpr, cy=(m.f+position.y*m.d)/dpr;
 const left=Math.max(0,Math.floor(cx-330*scale)), top=Math.max(0,Math.floor(cy-455*scale));
 const right=Math.min(canvas.width/dpr,Math.ceil(cx+330*scale)), bottom=Math.min(canvas.height/dpr,Math.ceil(cy+230*scale));
 const w=Math.max(0,Math.round((right-left)*dpr)),h=Math.max(0,Math.round((bottom-top)*dpr));
 const layout=[left,top,w,h].join();
 for(const g of [chestCtxN,chestCtxA]){
  if(layout!==c.layout){
   const layer=g.canvas;
   if(layer.width!==w)layer.width=w;
   if(layer.height!==h)layer.height=h;
   Object.assign(layer.style,{left:left+'px',top:top+'px',width:w/dpr+'px',height:h/dpr+'px'});
  }
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,g.canvas.width,g.canvas.height);
 }
 c.layout=layout;
 const tx=m.e-left*dpr,ty=m.f-top*dpr;
 c.state.update(dt);c.state.apply(c.sk);
 if(c.grow)c.grow.t+=dt;
 const s=CHEST.width*chestScale()/c.box.w;
 c.sk.scaleX=s;c.sk.scaleY=-s;c.sk.x=position.x-c.box.cx*s;c.sk.y=position.y+CHEST.down+c.box.bottom*s;
 c.sk.updateWorldTransform();
 const px=Math.hypot(m.a,m.b)*s,mips=c.texture.mips;
 if(mips){let k=0;while(k<mips.length-1&&1/2**(k+1)>=px)k++;c.texture._image=mips[k]}
 const source=c.texture.getImage();
 const order=c.sk.drawOrder,add=sl=>sl.data.blendMode===spine.BlendMode.Additive;
 for(const [g,r,pick] of [[chestCtxN,c.rN,false],[chestCtxA,c.rA,true]]){
  g.setTransform(m.a,m.b,m.c,m.d,tx,ty);r.inflate=1/(px||1);
  c.texture._image=pick?source:chestPalettePage(source);
  c.sk.drawOrder=order.filter(sl=>add(sl)===pick);
  r.draw(c.sk);
 }
 c.sk.drawOrder=order;
 // level-up transitions, centred on the chest
 const cs=chestScale(),fxY=position.y+CHEST.down-c.box.h*s/2,fs=CHEST.width*cs*CHEST_FX.ofChest/CHEST_FX.core;
 for(let k=chestFx.length-1;k>=0;k--){
  const f=chestFx[k];
  if(f.wait>0){f.wait-=dt;continue}
  f.state.update(dt);f.state.apply(f.sk);
  if(f.entry.isComplete()){chestFx.splice(k,1);continue}
  f.sk.x=position.x;f.sk.y=fxY;f.sk.scaleX=fs;f.sk.scaleY=-fs;f.sk.updateWorldTransform();
  const tex=chestFxData.canvasTexture,fpx=Math.hypot(m.a,m.b)*fs;
  if(tex.mips){let q=0;while(q<tex.mips.length-1&&1/2**(q+1)>=fpx)q++;tex._image=tex.mips[q]}
  const fo=f.sk.drawOrder;
  for(const [g,r,pick] of [[chestCtxN,c.rN,false],[chestCtxA,c.rA,true]]){
   g.setTransform(m.a,m.b,m.c,m.d,tx,ty);r.inflate=.6/(fpx||1);
   f.sk.drawOrder=fo.filter(sl=>add(sl)===pick);
   r.draw(f.sk);
  }
  f.sk.drawOrder=fo;
 }
}
function drawBoss(t,rage,dt){
 const {sk,state,renderer,pages}=spineBoss;
 if(!sk)return;
 state.update(dt);state.apply(sk);sk.updateWorldTransform();
 const transform=rigTransform(t,1);
 ctx.save();ctx.translate(transform.x,transform.y);ctx.scale(transform.sx,transform.sy);ctx.translate(-rigSize.w/2,-rigSize.h);
 const m=ctx.getTransform(),px=Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d));
 // Choose the smallest mip that still supplies at least one texel per canvas pixel.
 for(const {texture,pixelsPerUnit} of pages){
  const mips=texture.mips;
  let k=0;
  while(k<mips.length-1&&pixelsPerUnit/2**(k+1)>=px)k++;
  texture._image=mips[k];
 }
 renderer.inflate=1.2/px;   // overlap mesh triangles ~1.2 screen px so no seams show
 renderer.draw(sk);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 // The game's rage glow, carried by the eyes bone (moves, turns and scales with it).
 const r=spineBoss.eyesRef,n=boneMatrix(sk.findBone('eyes')),det=r.a*r.d-r.b*r.c;
 const L11=(n.a*r.d-n.b*r.c)/det,L12=(n.b*r.a-n.a*r.b)/det,L21=(n.c*r.d-n.d*r.c)/det,L22=(n.d*r.a-n.c*r.b)/det;
 ctx.transform(L11,L21,L12,L22,n.x-(L11*r.x+L12*r.y),n.y-(L21*r.x+L22*r.y));
 drawRageEyes(t,rage);
 ctx.restore();
}
function chain(a,b,t,rage,breakTime){
 const length=Math.hypot(b.x-a.x,b.y-a.y), n=Math.max(3,Math.ceil(length/8));
 const sag=7+Math.sin(t*1.8)*1.3-3*Math.sin(Math.PI*rage);
 const broken=breakTime>=0;
 if(breakTime>.95)return;
 ctx.save();if(broken)ctx.globalAlpha=1-smooth(.35,.95,breakTime);
 for(let i=0;i<=n;i++){
  const f=i/n;
  const drop=broken?Math.min(1,breakTime)*Math.min(1,breakTime)*38*(.3+Math.sin(f*Math.PI)):0;
  if(broken&&Math.abs(f-.5)<breakTime*.45)continue;
  const x=mix(a.x,b.x,f)+ (broken?(f<.5?-1:1)*breakTime*14:0);
  const y=mix(a.y,b.y,f)+Math.sin(Math.PI*f)*sag+drop;
  const angle=Math.atan2(b.y-a.y+Math.PI*Math.cos(Math.PI*f)*sag,b.x-a.x);
  const link=chainLinks[i%2];
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(link,-32/3,-8,64/3,16);ctx.restore();
 }
 ctx.restore();
}
function cuff(p,side,broken,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(p.x,p.y);ctx.rotate(side*.17+(p.angle||0));
 ctx.beginPath();ctx.roundRect(-14,-6,28,13,5);ctx.fillStyle=broken?'#414a51':'#626e79';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#232a34';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-10,-3);ctx.lineTo(10,-3);ctx.strokeStyle='#aab2b1';ctx.lineWidth=1.5;ctx.stroke();
 for(const x of [-7,7]){ctx.beginPath();ctx.arc(x,1,1.8,0,7);ctx.fillStyle='#d5d7d9';ctx.fill()}
 ctx.restore();
}
function drawGoldMound(){
 if(!goldMound.naturalWidth)return;
 const width=282,height=205;
 ctx.drawImage(moundArt,ground.x-width/2,ground.y-79,width,height);
}
function drawFootShadows(t,scale,alpha){
 if(!goldMound.naturalWidth||alpha<=0)return;
 const transform=rigTransform(t,scale);
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#60340f66';
 for(const foot of [{x:153,y:387},{x:353,y:387}]){
   const p=worldPoint(foot,transform);
   ctx.beginPath();ctx.ellipse(p.x,p.y,22*scale,6*scale,0,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function drawChest(t,position,guarded){
 if(!chest.complete||!chest.naturalWidth)return;
 const reveal=smooth(.95,1.75,t);
 const scale=guarded?mix(.82,1.02,reveal):mix(.55,1,reveal);
 ctx.save();ctx.globalAlpha=guarded?1:reveal;ctx.translate(position.x,position.y);ctx.scale(scale,scale);
 const glow=ctx.createRadialGradient(0,-57,4,0,-57,110);
 glow.addColorStop(0,guarded&&t<0?'#ffdc6459':'#ffdc6499');glow.addColorStop(1,'#ffd04b00');
 ctx.fillStyle=glow;ctx.fillRect(-116,-170,232,220);
 if(guarded){
  ctx.beginPath();ctx.ellipse(0,-5,56,9,0,0,Math.PI*2);
  ctx.fillStyle='#542c0e80';ctx.fill();
 }
 ctx.save();ctx.translate(0,-6);
 // The chest comes from the existing tile art; clip off the stone base.
 ctx.beginPath();ctx.moveTo(-54,0);ctx.lineTo(-54,-57);ctx.lineTo(-40,-96);ctx.lineTo(40,-96);ctx.lineTo(54,-57);ctx.lineTo(54,0);ctx.closePath();ctx.clip();
 ctx.drawImage(chest,52/298*chest.naturalWidth,67/303*chest.naturalHeight,181/298*chest.naturalWidth,161/303*chest.naturalHeight,-55,-98,110,98);
 ctx.restore();ctx.restore();
}
function sparkle(t,position){
 const a=smooth(.15,.45,t)*(1-smooth(.5,1.4,t));
 ctx.save();ctx.globalAlpha=a;
 for(let i=0;i<26;i++){const theta=i*2.399,r=15+(i%7)*9+100*t;const x=position.x+Math.cos(theta)*r,y=position.y-77+Math.sin(theta)*r*.7;ctx.fillStyle=i%2?'#e1b961':'#f7e8ac';ctx.fillRect(x,y,2+i%3,2+i%3)}
 ctx.restore();
}

let lastNow=0, start=performance.now(), activeAt=null, fireAt=null, anchorElements=[], brokenAt=[null,null,null,null];
function reset(){start=performance.now();activeAt=null;fireAt=null;anchorElements=[];brokenAt=[null,null,null,null];if(spineBoss.state)spineBoss.state.setAnimation(0,'idle_chained',true);setChestLevel(0,true)}
function setAnchors(elements){anchorElements=elements}
function breakChain(id,silent){if(!(Number.isInteger(id)&&id>=0&&id<4&&brokenAt[id]===null))return;brokenAt[id]=performance.now();
 if(!silent&&spineBoss.sockets)playBoss(CHAIN_ANIM[spineBoss.sockets[id].bone]);
 setChestLevel(chestLevelFromChains())}
function activate(){activeAt=performance.now();for(let i=0;i<4;i++)breakChain(i,true);playBoss('free','chest_open')}
function breatheFire(){
 const rect=billboard.getBoundingClientRect();
 fireAt=performance.now();playBoss('breathe_fire');
 const scale=rect.width/sprite.w;
 const mouth=worldPoint({x:231,y:248},rigTransform((fireAt-start)/1000,1));
 return {x:rect.left+rect.width/2+(mouth.x-sprite.x-sprite.w/2)*scale,
  y:rect.bottom+(mouth.y-sprite.y-sprite.h)*scale};
}
function draw(now){
 requestAnimationFrame(draw);
 const dt=lastNow?Math.min((now-lastNow)/1000,.1):0;lastNow=now;
 if(app.inert)return;
 const bounds=board.getBoundingClientRect(), rect=billboard.getBoundingClientRect();
 if(!bounds.width||!bounds.height||!rect.width)return;
 const dpr=Math.min(window.devicePixelRatio||1,1.5);
 const w=Math.round(board.clientWidth*dpr),h=Math.round(board.clientHeight*dpr);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
 const scale=rect.width/sprite.w;
 if(scale<=0)return;
 const x=rect.left+rect.width/2-bounds.left-(sprite.x+sprite.w/2)*scale;
 const y=rect.bottom-bounds.top-(sprite.y+sprite.h)*scale;
 ctx.setTransform(scale*dpr,0,0,scale*dpr,x*dpr,y*dpr);
 const t=(now-start)/1000,phase=t%10;
 const fire=fireAt===null?1:(now-fireAt)/620;
 const idleRage=activeAt===null&&t>=10&&phase<2.2?phase/2.2:0;
 const rage=fire<1?.16+fire*.84:idleRage;
 const active=activeAt===null?-1:(now-activeAt)/1000;
 // Spine build: the freed boss stays on the board at full size (no fade, no shrink).
 const alpha=1,bossScale=1;
 const points=getSockets(t,rage,bossScale);
 const breaks=brokenAt.map(value=>value===null?-1:Math.max(0,(now-value)/1000));
 const anchors=anchorElements.map((el,i)=>{
   if(!el||breaks[i]>.95)return null;
   const r=el.getBoundingClientRect();
   return {x:(r.left+r.width/2-bounds.left-x)/scale,y:(r.top+r.height/2-bounds.top-y)/scale};
 });
 const guarded=arena.classList.contains('bare');
 const chestPosition=guarded?guardedChest:jackpotChest;
 if(guarded)drawGoldMound();
 if(anchors[3])chain(anchors[3],points[3],t,rage,breaks[3]);
 if(guarded)drawFootShadows(t,bossScale,alpha);
 drawBoss(t,rage,dt);
 for(let i=0;i<3;i++)if(anchors[i])chain(anchors[i],points[i],t,rage,breaks[i]);
 points.forEach((p,i)=>{const a=alpha*(breaks[i]<0?1:1-smooth(0,.45,breaks[i]));if(a>0)cuff(p,i===0?-1:i===1?1:0,false,a)});
 // Spine build: one anim_chest on the mound (guarded position) for the whole round; no code glow/sparkle.
 drawSpineChest(guardedChest,dt,ctx.getTransform(),dpr);
}
// Where the chest sits on screen (px, relative to #board), for the camera's chest focus.
function chestPoint(){
 const bounds=board.getBoundingClientRect(),rect=billboard.getBoundingClientRect(),scale=rect.width/sprite.w;
 const x=rect.left+rect.width/2-bounds.left-(sprite.x+sprite.w/2)*scale,y=rect.bottom-bounds.top-(sprite.y+sprite.h)*scale;
 return {x:x+guardedChest.x*scale,y:y+(guardedChest.y+CHEST.down-50)*scale};
}
window.BossAnimation={reset,setAnchors,breakChain,activate,breatheFire,chestPoint};
requestAnimationFrame(draw);
})();
