(() => {
'use strict';
const canvas=document.getElementById('bossAnimation');
const ctx=canvas.getContext('2d');
const board=document.getElementById('board');
const billboard=document.querySelector('.bossbb');
const arena=billboard.parentElement;
const boss=new Image(),chest=new Image(),goldMound=new Image();
boss.src='assets/tree-boss.png';chest.src='assets/tile-chest.png';
goldMound.src='assets/boss-gold-mound.png';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
function pathOn(context,vertices){context.beginPath();vertices.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.closePath()}
function link(x,y,angle,size=12,edge=false){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const rx=size*.65, ry=size*(edge?.18:.34);
 ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);
 ctx.strokeStyle='#171b21';ctx.lineWidth=size*.37;ctx.stroke();
 ctx.strokeStyle='#777f8b';ctx.lineWidth=size*.24;ctx.stroke();
 ctx.beginPath();ctx.ellipse(-.3,-.7,rx,ry,0,Math.PI,Math.PI*1.95);
 ctx.strokeStyle='#c8d0d5';ctx.lineWidth=Math.max(1,size*.075);ctx.stroke();
 ctx.restore();
}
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
 const breath=Math.sin(t*Math.PI*2/3.5);
 return {x:sprite.x+sprite.w/2,y:sprite.y+sprite.h,
  sx:sprite.w/rigSize.w*(1+.008*breath)*scale,sy:sprite.h/rigSize.h*(1+.012*breath)*scale};
}
function worldPoint(p,transform){
 return {x:transform.x+(p.x-rigSize.w/2)*transform.sx,y:transform.y+(p.y-rigSize.h)*transform.sy};
}
function getSockets(t,rage,scale){
 const transform=rigTransform(t,scale);
 return [...arms.map((arm,i)=>{
   const angle=armAngle(i,t,rage);
   return {...worldPoint(rotatePoint(arm.wrist,arm.pivot,angle),transform),angle};
 }),...ankles.map(ankle=>({...worldPoint(ankle,transform),angle:0}))];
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
function drawBoss(t,rage,alpha,scale){
 createRig();if(!rigLayers)return;
 const transform=rigTransform(t,scale);
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(transform.x,transform.y);ctx.scale(transform.sx,transform.sy);ctx.translate(-rigSize.w/2,-rigSize.h);
 // Draw each arm behind the overlapping shoulder on the main body.
 arms.forEach((arm,i)=>{
   ctx.save();ctx.translate(arm.pivot.x,arm.pivot.y);ctx.rotate(armAngle(i,t,rage));
   ctx.translate(-arm.pivot.x,-arm.pivot.y);ctx.drawImage(rigLayers.armLayers[i],0,0);ctx.restore();
 });
 ctx.drawImage(rigLayers.body,0,0);drawRageEyes(t,rage);ctx.restore();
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
  link(x,y,angle,11,i%2===1);
 }
 ctx.restore();
}
function cuff(p,side,broken,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(p.x,p.y);ctx.rotate(side*.17+(p.angle||0));
 ctx.beginPath();ctx.roundRect(-14,-6,28,13,5);ctx.fillStyle=broken?'#4c5053':'#7c8389';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#25282c';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-10,-3);ctx.lineTo(10,-3);ctx.strokeStyle='#c6cccf';ctx.lineWidth=1.5;ctx.stroke();
 for(const x of [-7,7]){ctx.beginPath();ctx.arc(x,1,1.8,0,7);ctx.fillStyle='#d5d7d9';ctx.fill()}
 ctx.restore();
}
function drawGoldMound(){
 if(!goldMound.naturalWidth)return;
 const width=282,height=205;
 ctx.drawImage(goldMound,ground.x-width/2,ground.y-79,width,height);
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

let start=performance.now(), activeAt=null, fireAt=null, anchorElements=[], brokenAt=[null,null,null,null];
function reset(){start=performance.now();activeAt=null;fireAt=null;anchorElements=[];brokenAt=[null,null,null,null]}
function setAnchors(elements){anchorElements=elements}
function breakChain(id){if(Number.isInteger(id)&&id>=0&&id<4&&brokenAt[id]===null)brokenAt[id]=performance.now()}
function activate(){activeAt=performance.now();for(let i=0;i<4;i++)breakChain(i)}
function breatheFire(){
 const rect=billboard.getBoundingClientRect();
 fireAt=performance.now();
 const scale=rect.width/sprite.w;
 const mouth=worldPoint({x:231,y:248},rigTransform((fireAt-start)/1000,1));
 return {x:rect.left+rect.width/2+(mouth.x-sprite.x-sprite.w/2)*scale,
  y:rect.bottom+(mouth.y-sprite.y-sprite.h)*scale};
}
function draw(now){
 requestAnimationFrame(draw);
 const bounds=board.getBoundingClientRect(), rect=billboard.getBoundingClientRect();
 if(!bounds.width||!bounds.height||!rect.width)return;
 const dpr=Math.min(window.devicePixelRatio||1,2);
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
 const alpha=active<0?1:1-smooth(.35,1.15,active);
 const bossScale=active<0?1:1-.16*smooth(.45,1.2,active);
 const points=getSockets(t,rage,bossScale);
 const anchors=anchorElements.map(el=>{
   if(!el)return null;
   const r=el.getBoundingClientRect();
   return {x:(r.left+r.width/2-bounds.left-x)/scale,y:(r.top+r.height/2-bounds.top-y)/scale};
 });
 const breaks=brokenAt.map(value=>value===null?-1:Math.max(0,(now-value)/1000));
 const guarded=arena.classList.contains('bare');
 const chestPosition=guarded?guardedChest:jackpotChest;
 if(guarded)drawGoldMound();
 if(anchors[3])chain(anchors[3],points[3],t,rage,breaks[3]);
 if(guarded)drawFootShadows(t,bossScale,alpha);
 drawBoss(t,rage,alpha,bossScale);
 for(let i=0;i<3;i++)if(anchors[i])chain(anchors[i],points[i],t,rage,breaks[i]);
 points.forEach((p,i)=>{const a=alpha*(breaks[i]<0?1:1-smooth(0,.45,breaks[i]));if(a>0)cuff(p,i===0?-1:i===1?1:0,false,a)});
 if(active>=0)sparkle(active,chestPosition);
 if(guarded||active>=0)drawChest(active,chestPosition,guarded);
}
window.BossAnimation={reset,setAnchors,breakChain,activate,breatheFire};
requestAnimationFrame(draw);
})();
