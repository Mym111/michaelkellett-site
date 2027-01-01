/* A copy of Drift with its controls taken off.
   Drift: a slow day over the Ascending Ridge, on a loop. Opened by the tiny link under the painting on the home page.
   In Active the sky is the real one over Stratford, Ontario, right now. In Drift a whole day passes in ten minutes.
   For checking: ?weather=snow (clear, cloud, overcast, fog, drizzle, rain, snow, storm), ?dragon (comes soon). */
(()=>{
const $=s=>document.querySelector(s),cv=$('#scene'),g=cv.getContext('2d'),q=new URLSearchParams(location.search);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;     /* then nothing travels: only the light changes */
const LITE=Lookout.lite;let restTill=0;                                  /* TVs and tablets: a smaller drawing, fewer times a second, so the video gets the chip */
const DAY=600,PACES=[['Linger',.5,20],['Drift',1,10],['Breeze',1.7,6]];
const TAU=Math.PI*2,rad=Math.PI/180;
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k),rnd=(a,b)=>a+Math.random()*(b-a);
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const hash=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const noise=x=>{const i=Math.floor(x),f=x-i;return lerp(hash(i),hash(i+1),ease(f))};

/* ---------- where, when, weather ---------- */
const LAT=43.37,LON=-80.98;let kind='clear',heavy=0,wind=.15;
const KIND=c=>c>=95?'storm':c>=85?'snow':c>=80?'rain':c>=71?'snow':c>=61?'rain':c>=51?'drizzle':c>=45?'fog':c>=3?'overcast':c>=2?'cloud':'clear';
const WORD={clear:'Clear',cloud:'Partly cloudy',overcast:'Cloudy',fog:'Foggy',drizzle:'Drizzly',rain:'Raining',snow:'Snowing',storm:'Thunderstorms'};
function sun(t){ /* the same sum as the painting: height and direction of the sun, in degrees */
 const d=(t-Date.UTC(2000,0,1,12))/864e5,a=rad*(357.529+.98560028*d),L=rad*(280.459+.98564736*d+1.915*Math.sin(a)+.02*Math.sin(2*a)),e=rad*(23.439-3.6e-7*d);
 const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
 const ha=rad*(((18.697374558+24.06570982441908*d)%24+24)%24*15+LON)-ra,la=LAT*rad;
 const alt=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha));
 return {alt:alt/rad,az:((Math.atan2(-Math.sin(ha),Math.tan(dec)*Math.cos(la)-Math.sin(la)*Math.cos(ha))/rad)+360)%360};
}
const moonAge=t=>(((t-Date.UTC(2000,0,6,18,14))/864e5/29.530588)%1+1)%1; /* 0 new, .5 full */

/* ---------- light: sun height, sky top, middle, bottom, lake, darkness, stars ---------- */
const LIGHT=[
 [-18,'#070e20','#10213f','#23406a','#183359',.86,1],
 [-10,'#0a1630','#1d2c52','#4b4460','#142e52',.74,.7],
 [-4,'#14264a','#5c4a66','#c0704a','#24497a',.45,.2],
 [1,'#1d3a66','#b06a4c','#ecae7a','#35629a',.2,0],
 [9,'#2f639f','#93aecb','#f2d8b8','#4279b2',.04,0],
 [35,'#3a73b4','#9dbfe2','#e9eef2','#4a86c0',0,0]].map(k=>k.map(v=>typeof v==='string'?hx(v):v));
function light(alt){let i=0;while(i<LIGHT.length-2&&alt>LIGHT[i+1][0])i++;
 const a=LIGHT[i],b=LIGHT[i+1],k=clamp((alt-a[0])/(b[0]-a[0]));return a.map((v,j)=>Array.isArray(v)?mix(v,b[j],k):lerp(v,b[j],k))}

/* ---------- size, stars, clouds ---------- */
let W=0,H=0,u=1,stars=[],milky=null,clouds=[],drops=[],dropKind='';
let HORIZON=.6,LAKE=.7,LOW=.9,SW=560;   /* set in size(): the land leaves room for the headlines */
function size(){
 W=Math.max(1,cv.clientWidth);H=Math.max(1,cv.clientHeight);u=H/900;
 LOW=1-Math.min(W<680?300:262,H*.46)/H;HORIZON=LOW-.27;LAKE=LOW-.17;SW=Math.min(600,Math.max(340,W*.92));
 const d=Math.min(devicePixelRatio||1,2,Math.sqrt((LITE?.92e6:3.2e6)/(W*H)));cv.width=Math.round(W*d);cv.height=Math.round(H*d);
 g.setTransform(d,0,0,d,0,0);
 stars=[];const n=Math.round(clamp(W*H/2000,200,LITE?240:760));
 for(let i=0;i<n;i++)stars.push({x:hash(i),y:hash(i+500)**1.25*HORIZON*1.05,r:.55+hash(i+900)**4*1.45,p:hash(i+1300)*TAU,c:hash(i+1700)<.18?[255,214,180]:[236,242,255]});
 milky=document.createElement('canvas');milky.width=400;milky.height=220;const m=milky.getContext('2d');
 for(let i=0;i<90;i++){const x=hash(i+30),y=.92-x*.8+(hash(i+77)-.5)*.3*(1-Math.abs(x-.5)),r=12+hash(i+99)*30,c=hash(i)<.3?'230,170,140':'150,180,235';
  const s=m.createRadialGradient(x*400,y*220,0,x*400,y*220,r);s.addColorStop(0,`rgba(${c},.13)`);s.addColorStop(1,`rgba(${c},0)`);m.fillStyle=s;m.fillRect(0,0,400,220)}
 clouds=[];for(let i=0;i<9;i++)clouds.push({x:hash(i+40)*1.5-.25,y:.07+hash(i+60)*.34,w:.34+hash(i+80)*.36,v:.5+hash(i+20),s:i%3});
 dropKind='';
}
/* three cloud shapes, each in day, dusk and night paint */
const PAINT=[[250,248,244],[226,160,128],[52,72,108]].map((c,k)=>[0,1,2].map(v=>{const o=document.createElement('canvas');o.width=360;o.height=130;const m=o.getContext('2d');
 for(let i=0;i<60;i++){const n=i+v*70+300,x=62+hash(n)*236,r=(26+hash(n+7)*30)*(1-Math.abs(x-180)/230),y=82-hash(n+3)*32*(1-Math.abs(x-180)/170);
  const s=m.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,css(c,.17));s.addColorStop(1,css(c,0));m.fillStyle=s;m.fillRect(0,0,360,130)}
 return o}));

/* ---------- a day's own weather, over its peak in the forecast ----------
   s: {x,y (middle of the cloud), w, kind, force 0 to 1, rain, snow (true or false), wind, n}. The likelier and heavier, the bigger and darker
   the cloud and the more that falls. Drawn before the ridge, so it lands on the mountain. A clear day has none. */
function daySky(s,up,k,dark){
 const t=still?0:real,bob=still?0:Math.sin(real*.5+s.n*2)*2.5,x=s.x+(still?0:Math.sin(real*.23+s.n*1.7)*4),y=s.y+bob,w=s.w,h=w*.36,lean=clamp((s.wind||0)/60)*.45;
 const wet=s.rain||s.snow,storm=s.kind==='storm',body=mix(mix([246,239,228],[112,128,156],storm?1:s.kind==='cloud'?0:.22+.6*s.force),[30,46,78],dark*.38);
 g.save();g.globalAlpha=k;
 if(s.kind==='fog'){g.lineCap='round';g.lineWidth=5;for(let i=0;i<4;i++){const q=w*(.36+.14*hash(i+s.n*5)),dx=still?0:Math.sin(real*.35+i*1.9+s.n)*9;g.strokeStyle=css(body,.72-.1*i);g.beginPath();g.moveTo(s.x-q+dx,s.y-14+i*12);g.lineTo(s.x+q+dx,s.y-14+i*12);g.stroke()}g.restore();return}
 if(wet){
  const count=Math.round(5+s.force*30),from=y+h*.2,dt=still||s.at===undefined?0:Math.min(.1,real-s.at);s.at=real;
  s.fell=s.fell||Array.from({length:count},(_,i)=>hash(i*13+s.n*57+3.5));   /* how far down each one is, 0 to 1. Added up frame by frame, because the cloud bobs and the distance changes */
  for(let i=0;i<count;i++){const snow=s.snow&&(!s.rain||i%2===0),r=hash(i*7+s.n*131),r2=hash(i*13+s.n*57+3),x0=x+(r-.5)*w*.86,end=up(x0)+4,far=Math.max(20,end-from),speed=snow?(26+r2*16)*(.8+s.force*.4):(150+r2*70)*(s.kind==='drizzle'?.6:1),
    f=s.fell[i]=(s.fell[i]+dt*speed/far)%1,yy=from+f*far,xx=x0+lean*f*far+(snow?Math.sin(t*1.3+i*2.1)*4:0),a=Math.min(1,f*6,(1-f)*8);
   if(snow){g.fillStyle=css([255,255,255],.95*a);g.beginPath();g.arc(xx,yy,1.5+r2*1.3+s.force*.5,0,TAU);g.fill()}
   else{const l=s.kind==='drizzle'?4:8+s.force*7;g.strokeStyle=css([196,224,255],(.6+.35*s.force)*a);g.lineWidth=1.4+s.force*.7;g.lineCap='round';g.beginPath();g.moveTo(xx,yy);g.lineTo(xx-lean*l,yy-l);g.stroke()}}
 }
 /* thunder: a soft bolt every several seconds, never a strobe */
 if(storm){const c=(t+s.n*2.3)%7,b=still?.9:c<.12?c/.12:c<1?1-(c-.12)/.88:0;if(b>.01){const by=y+h*.25;g.strokeStyle=css([255,224,150],b);g.lineWidth=2.6;g.lineJoin='round';g.beginPath();g.moveTo(x+w*.05,by);g.lineTo(x-w*.05,by+13);g.lineTo(x+w*.04,by+15);g.lineTo(x-w*.05,by+31);g.stroke()}}
 const puffs=[[-.31,.1,.19],[-.12,-.09,.25],[.13,-.03,.22],[.32,.11,.17]],shape=(dx,dy,z)=>{g.beginPath();for(const [a,b,r] of puffs){g.moveTo(x+dx+(a+r)*w*z,y+dy+b*w*z);g.arc(x+dx+a*w*z,y+dy+b*w*z,r*w*z,0,TAU)}g.roundRect(x+dx-w*.46*z,y+dy+w*.06*z,w*.92*z,w*.22*z,w*.11*z);g.fill()};
 if(s.kind!=='cloud'){g.fillStyle=css(mix(body,[70,88,122],.42));shape(w*.13,-h*.22,.72)}      /* a second, darker cloud behind for a grey day */
 g.fillStyle=css(body);shape(0,0,1);g.restore()}

/* ---------- the land ---------- */
const STEP=92;
/* The ridge: every story has a mountain of its own, SW wide, with two summits. The line cuts down deep between them.
   Six points to a mountain: the cut, a shoulder, a summit, a saddle, a summit, a shoulder. */
let given=null,skies=[],grow=0,going=false,hold=false,paused=false,slide=0,aim=0;
const mod=(a,n)=>((a%n)+n)%n,AT=[0,.045,.27,.5,.74,.955,1];
const ridgeX=f=>{const m=Math.floor(f/6),k=f-m*6,j=Math.floor(k);return (m+lerp(AT[j],AT[j+1],k-j))*SW};
const ridgeY=i=>{const j=mod(i,6),h=hash(i+7);return j===0?H-34:H*(j===1||j===5?LOW-.005*h:j===3?LOW-.045-.03*h:LOW-.09-.1*h)};
const ridgeAt=x=>{const i=Math.floor(x),f=x-i;return lerp(ridgeY(i),ridgeY(i+1),f)};
function range(off,scale,base,amp,color,seed){
 g.beginPath();g.moveTo(0,H);
 for(let x=0;x<=W+8;x+=8){const k=(x+off)/(scale*u);g.lineTo(x,H*(base-amp*(noise(k+seed)*.66+noise(k*2.7+seed*3)*.26+noise(k*8+seed)*.06)))}
 g.lineTo(W,H);g.closePath();g.fillStyle=color;g.fill();
}
function pine(x,y,h,lean){ /* the painting's pines: stacked triangles */
 const tier=(at,w)=>{const top=y-h*(at+.42),bot=y-h*at,l=k=>lean*h*k*k;
  g.moveTo(x-w*h+l(at),bot);g.lineTo(x+l(Math.min(1,at+.42)),top);g.lineTo(x+w*h+l(at),bot)};
 g.moveTo(x-h*.03,y+6*u);g.lineTo(x-h*.03,y-h*.2);g.lineTo(x+h*.03,y-h*.2);g.lineTo(x+h*.03,y+6*u);
 if(h>120*u){for(let i=0;i<7;i++)tierBig(x,y,h,lean,i)}else{tier(.1,.2);tier(.32,.16);tier(.58,.11)}
}
function tierBig(x,y,h,lean,i){ /* close up, more and looser branches */
 const a=.12+i*.118,w=.15*(1-i/8.2)*h,l=k=>lean*h*k*k,up=Math.min(1,a+.24),j=hash(i+Math.round(h))*.03*h;
 g.moveTo(x+l(up),y-h*up);g.quadraticCurveTo(x+w*.35+l(a),y-h*(a+.07),x+w+j+l(a),y-h*(a-.012));g.lineTo(x+l(a),y-h*(a+.02));g.lineTo(x-w-.03*h+j+l(a),y-h*(a-.012));g.quadraticCurveTo(x-w*.35+l(a),y-h*(a+.07),x+l(up),y-h*up);
}
function broad(x,y,h,lean,n){ /* a rounder tree, for company */
 const l=lean*h;g.moveTo(x-h*.03,y+6*u);g.lineTo(x-h*.018+l*.3,y-h*.5);g.lineTo(x+h*.018+l*.3,y-h*.5);g.lineTo(x+h*.03,y+6*u);
 for(let i=0;i<6;i++){const a=i/6*TAU+n,cx=x+l*.6+Math.cos(a)*h*.15,cy=y-h*.63+Math.sin(a)*h*.15,r=h*(.13+hash(n+i)*.06);g.moveTo(cx+r,cy);g.arc(cx,cy,r,0,TAU)}
}

/* ---------- state ---------- */
let T=0,real=0,dream=false,shift=0,step=1,speed=1,travel=0,figure=null,figWait=9,figBag=[],shoot=null,shootWait=20,birds=null,birdWait=14,flash=0,flashWait=12,gust=0;
let dragon=null,dragonWait=q.has('dragon')?6:rnd(200,320),embers=[],firelight=0;
const simTime=()=>Date.now()+shift;

function figures(dt,dark,mx){
 if(!figure){if(dark>.8&&!dragon&&(figWait-=dt)<0){
   if(!figBag.length)figBag=Object.keys(DRIFT_FIGURES).sort(()=>Math.random()-.5);
   const L=DRIFT_FIGURES[figBag.pop()],pts=L.flat(),X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0;
   const s=Math.min(W*.62/w,H*.33/h),room=W-w*s,side=mx!==null?(mx>W/2?rnd(.12,.34):rnd(.66,.88)):rnd(.2,.8);
   figure={L,x0,y0,s,x:room*side,y:H*rnd(.06,.1),t:0,n:L.reduce((a,l)=>a+l.length-1,0),from:travel}}
  return}
 const f=figure,DRAW=16,HOLD=16,FADE=7;f.t+=dt;if(f.t>DRAW+HOLD+FADE){figure=null;figWait=rnd(24,34);return}
 const a=(f.t>DRAW+HOLD?1-(f.t-DRAW-HOLD)/FADE:1)*clamp((dark-.3)/.4),at=p=>[f.x+(p[0]-f.x0)*f.s-(travel-f.from)*1.4*u,f.y+(p[1]-f.y0)*f.s];
 let done=(still?1:clamp(f.t/DRAW))*f.n;const fade=still?clamp(f.t/6):1,seen=new Set();
 g.lineWidth=Math.max(1,1.25*u);g.strokeStyle=css([198,214,244],.42*a*fade);g.beginPath();const pts=[];
 for(const l of f.L){let p=at(l[0]);if(done>0){pts.push(p);g.moveTo(...p)}
  for(let i=1;i<l.length&&done>0;i++,done--){const b=at(l[i]),k=ease(Math.min(1,done));g.lineTo(lerp(p[0],b[0],k),lerp(p[1],b[1],k));if(k>.96)pts.push(b);p=b}}
 g.stroke();
 for(const p of pts){const id=(p[0]|0)+','+(p[1]|0);if(seen.has(id))continue;seen.add(id);
  const r=(1.5+hash(seen.size)*1.1)*Math.max(1,u),tw=.8+.2*Math.sin(real*1.3+seen.size*2);
  g.fillStyle=css([255,226,200],.13*a*fade);g.beginPath();g.arc(...p,r*3.4,0,TAU);g.fill();
  g.fillStyle=css([255,246,234],tw*a*fade);g.beginPath();g.arc(...p,r,0,TAU);g.fill()}
}
function moon(t,dark){
 const age=moonAge(t),m=sun(t-age*864e5);if(m.alt<-4)return null;       /* the moon trails the sun by its age */
 const x=W*(.5+(m.az-180)/70*.28),y=high(m.alt),r=clamp(24*u,17,34),a=clamp(.16+dark*.84);
 if(dark>.05){const s=g.createRadialGradient(x,y,r*.6,x,y,r*7);s.addColorStop(0,css([214,224,250],.2*dark));s.addColorStop(1,css([214,224,250],0));g.fillStyle=s;g.fillRect(x-r*7,y-r*7,r*14,r*14)}
 g.save();g.translate(x,y);if(age>.5)g.scale(-1,1);
 const c=Math.cos(age*TAU);g.beginPath();g.arc(0,0,r,-Math.PI/2,Math.PI/2);g.ellipse(0,0,Math.abs(c)*r,r,0,Math.PI/2,-Math.PI/2,c>0);
 g.fillStyle=css([248,236,216],a);g.fill();g.restore();
 return {x,y,a:dark*(1-Math.abs(age-.5)*1.6)};
}
const high=alt=>H*(HORIZON-.04)-H*.46*(alt>0?1-Math.exp(-alt/30):alt/30);

function drawFlock(dt,day){
 if(!birds){if(day>.75&&(kind==='clear'||kind==='cloud'||kind==='overcast')&&(birdWait-=dt)<0)birds={x:W+40,y:H*rnd(.2,.38),n:5+Math.floor(Math.random()*4)};return}
 birds.x-=dt*30*u+dt*8*Math.max(0,-wind);if(birds.x<-240*u){birds=null;birdWait=rnd(45,80);return}
 g.strokeStyle=css([20,38,66],.7*day);g.lineWidth=Math.max(1.2,1.7*u);g.beginPath();
 for(let i=0;i<birds.n;i++){const s=(i%2?1:-1)*Math.ceil(i/2),x=birds.x+Math.abs(s)*26*u+hash(i)*8*u,y=birds.y+s*13*u+Math.sin(real*.7+i)*4*u,f=Math.sin(real*5+i*1.7)*4*u,w=8*u;
  g.moveTo(x-w,y-f);g.quadraticCurveTo(x-w*.4,y-f*.3-2*u,x,y);g.quadraticCurveTo(x+w*.4,y-f*.3-2*u,x+w,y-f)}
 g.stroke();
}
function weatherOver(dt,dark,amount){
 if(dropKind!==kind){dropKind=kind;drops=[];const area=W*H/1e5;
  const n=kind==='snow'?(heavy?52:32):kind==='drizzle'?30:kind==='rain'||kind==='storm'?(heavy?80:52):0;
  for(let i=0;i<Math.min(750,area*n);i++)drops.push({x:rnd(0,W),y:rnd(0,H),z:rnd(.4,1),p:rnd(0,TAU)})}
 if(!still){
 if(kind==='snow'){g.fillStyle='#fff';for(const d of drops){d.y+=dt*(16+26*d.z)*u;d.x+=dt*(wind*46*d.z+Math.sin(real*.8+d.p)*8-6);
   if(d.y>H){d.y=-4;d.x=rnd(0,W)}d.x=(d.x+W)%W;g.globalAlpha=(.25+.5*d.z)*amount;g.beginPath();g.arc(d.x,d.y,.7+1.7*d.z,0,TAU);g.fill()}g.globalAlpha=1}
 else if(drops.length){const slow=kind==='drizzle';g.lineWidth=1;g.strokeStyle=css([222,232,248],(slow?.17:.24)*amount);g.beginPath();
  for(const d of drops){const v=(slow?170:430)*(.6+.5*d.z)*Math.max(u,.7),l=(slow?7:15)*(.6+.6*d.z),s=wind*.5;d.y+=v*dt;d.x+=v*s*dt;
   if(d.y>H){d.y=-l;d.x=rnd(-W*.2,W*1.2)}g.moveTo(d.x,d.y);g.lineTo(d.x-l*s,d.y-l)}g.stroke()}
 /* sheet lightning: one soft glow at a time, never a strobe */
 if(kind==='storm'){if((flashWait-=dt)<0){flash=1;flashWait=rnd(18,34)}if(flash>0){flash-=dt*.8;const x=W*(.2+hash(flashWait|0)*.6),s=g.createRadialGradient(x,H*.3,0,x,H*.3,W*.6);
  s.addColorStop(0,css([214,222,250],.24*Math.max(0,flash)));s.addColorStop(1,css([214,222,250],0));g.fillStyle=s;g.fillRect(0,0,W,H)}}
 }
 if(kind==='fog')for(let i=0;i<4;i++){const y=H*(.5+i*.1),x=W*(.5+.35*Math.sin(real*.02*(i+1)+i*2)),s=g.createRadialGradient(0,0,0,0,0,W*.8);
  s.addColorStop(0,css(mix([232,236,240],[70,88,120],dark),.34*amount));s.addColorStop(1,css([200,210,225],0));
  g.save();g.translate(x,y);g.scale(1,Math.min(.24,H*.14/(W*.8)));g.fillStyle=s;g.beginPath();g.arc(0,0,W*.8,0,TAU);g.fill();g.restore()}
}
/* ---------- the dragon's visit: once in a while, and then briefly not chill at all ---------- */
const VISIT=15;
function visit(dt,dark){
 if(!dragon){if(still||(dragonWait-=dt)>0)return;
  dragon={t:0};if(figure)figure.t=Math.max(figure.t,32);figWait=16;const beats=[];for(let b=1.2;b<VISIT-1.5;b+=DriftDragon.BEAT)beats.push(b);DriftMusic.dragon(VISIT,beats)}
 const d=dragon,L=Math.min(W*1.05,H*1.02),k=(d.t+=dt)/VISIT;
 if(k>=1){dragon=null;dragonWait=rnd(540,900);return}
 const px=k=>lerp(-L*.1,W+L*1.15,k),py=k=>H*(.17+.2*Math.sin(clamp(k*1.1)*Math.PI))-H*.02*Math.sin(d.t*3.1);
 const slope=Math.atan2(py(k+.02)-py(k-.02),px(k+.02)-px(k-.02));
 gust=Math.max(gust,Math.sin(clamp(k*1.15)*Math.PI)*.5);
 g.save();g.translate(px(k),py(k));g.rotate(slope*.8);g.scale(L/720,L/720);
 const m=DriftDragon.draw(g,d.t,{body:css(mix([15,37,66],[9,20,40],dark)),line:css(mix([231,154,99],[240,170,118],dark)),far:css(mix([26,55,97],[16,34,64],dark),.96),near:css(mix([48,92,146],[30,62,108],dark),.95)});
 g.restore();
 const o=g.getTransform(),x=m.x/o.a,y=m.y/o.a;
 const burn=x>W*.42&&x<W*.42+W*.38?1:0;firelight=lerp(firelight,burn,1-Math.exp(-dt*5));
 if(burn){const n=Math.ceil(dt*260);for(let i=0;i<n&&embers.length<900;i++){const a=slope*.8+.2+rnd(-.13,.13),v=rnd(280,640)*L/720;
  embers.push({x,y,vx:Math.cos(a)*v+(W+L)/VISIT*.7,vy:Math.sin(a)*v,life:rnd(.5,1.15),t:0,r:rnd(3,9)*L/720,slow:Math.random()<.12})}}
 d.x=x;d.y=y;
}
function drawEmbers(dt,dark){
 const add=dark>.5;                                   /* fire glows at night, and is painted by day */
 if(!dragon)firelight=Math.max(0,firelight-dt);
 if(firelight>.02&&dragon){const x=dragon.x+W*.08,s=g.createRadialGradient(x,dragon.y,0,x,dragon.y,H*.6);
  s.addColorStop(0,css([255,176,110],.3*firelight*lerp(.35,1,dark)));s.addColorStop(1,css([255,140,80],0));g.globalCompositeOperation='lighter';g.fillStyle=s;g.fillRect(0,0,W,H)}
 g.globalCompositeOperation=add?'lighter':'source-over';
 embers=embers.filter(e=>{e.t+=dt;const k=e.t/(e.slow?e.life*6:e.life);if(k>=1)return false;
  const drag=Math.exp(-dt*(e.slow?2.4:1.5));e.vx*=drag;e.vy=e.vy*drag-(e.slow?9:26)*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;
  const c=mix(add?[255,224,168]:[255,206,120],add?[214,84,40]:[205,84,38],Math.min(1,k*(add?1.4:2.2))),r=e.slow?e.r*.3:e.r*(.5+k*1.9);
  g.fillStyle=css(c,(e.slow?.8:add?.3:.5)*(1-k));g.beginPath();g.arc(e.x,e.y,Math.max(.8,r),0,TAU);g.fill();return true});
 g.globalCompositeOperation='source-over';
}

/* ---------- one frame ---------- */
function frame(dt){
 real+=dt;speed+=(PACES[step][1]-speed)*(1-Math.exp(-dt*1.5));const d=dt*speed;T+=d;
 if(dream)shift+=d/DAY*864e5;else if(shift){shift%=864e5;const to=shift>432e5?864e5:0;shift+=(to-shift)*(1-Math.exp(-dt*1.6));if(Math.abs(to-shift)<2e4)shift=0}if(!still&&!hold)travel+=d;
 gust*=Math.exp(-dt*.7);
 const t=simTime(),{alt,az}=sun(t),L=light(alt),shade=L[5],dark=L[6];
 /* the weather eases off after dark, so the stars get their turn */
 const wet={clear:0,cloud:.3,overcast:.8,fog:.6,drizzle:.8,rain:.9,snow:.7,storm:1}[kind],calm=1-.72*dark,amount=(.8+.2*Math.sin(T*.035))*lerp(1,.55,dark);
 const cover=wet*calm,grey=c=>{const l=c[0]*.3+c[1]*.55+c[2]*.15;return mix(c,[l*.95,l,l*1.08],cover*.62)};
 const top=grey(L[1]),mid=grey(L[2]),low=grey(L[3]),lake=grey(L[4]);
 const starry=dark*(1-cover*.7);

 let s=g.createLinearGradient(0,0,0,H*LAKE);s.addColorStop(0,css(top));s.addColorStop(.6,css(mid));s.addColorStop(.95,css(low));g.fillStyle=s;g.fillRect(0,0,W,H);
 /* stars */
 if(starry>.01){
  g.globalAlpha=starry*.6;g.drawImage(milky,-W*.1-(travel*.5*u)%(W*.1),0,W*1.3,H*HORIZON);
  for(const p of stars){const x=(((p.x*(W+40)-travel*1.4*u)%(W+40))+W+40)%(W+40)-20;g.globalAlpha=starry*(p.r>1?1:.8)*(.72+.28*Math.sin(real*(.5+p.p*.2)+p.p*9));
   g.fillStyle=css(p.c);if(p.r<1){g.fillRect(x-p.r,p.y*H-p.r,p.r*2,p.r*2)}else{g.beginPath();g.arc(x,p.y*H,p.r,0,TAU);g.fill()}}
  g.globalAlpha=1;
  if(!shoot){if(starry>.6&&!still&&(shootWait-=dt)<0)shoot={x:W*rnd(.3,.95),y:H*rnd(.05,.22),t:0,a:rnd(2.5,2.8)}}
  else{shoot.t+=dt/1.3;const k=shoot.t;if(k>=1){shoot=null;shootWait=rnd(30,70)}else{const l=260*u,x=shoot.x+Math.cos(shoot.a)*l*k*1.6,y=shoot.y+Math.sin(shoot.a)*l*k*1.6,tx=x-Math.cos(shoot.a)*l*.5*Math.sin(k*3.14),ty=y-Math.sin(shoot.a)*l*.5*Math.sin(k*3.14);
   const m=g.createLinearGradient(x,y,tx,ty);m.addColorStop(0,css([255,246,232],Math.sin(k*3.14)*starry));m.addColorStop(1,css([255,246,232],0));g.strokeStyle=m;g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke()}}
 }
 const moonAt=moon(t,dark*(1-cover*.4));
 figures(d,starry,moonAt?moonAt.x:null);
 /* sun */
 const sx=W*(.5+(az-180)/70*.28),sy=high(alt),sr=clamp(46*u,24,Math.min(56,Math.max(24,W*.072))),glow=clamp((alt+9)/10)*(1-cover*.75);
 if(glow>0){const R=H*.62,m=g.createRadialGradient(sx,Math.min(sy,H*HORIZON),0,sx,Math.min(sy,H*HORIZON),R),warm=mix([240,150,96],[255,246,222],clamp(alt/16));
  m.addColorStop(0,css(warm,.5*glow));m.addColorStop(.35,css(warm,.16*glow));m.addColorStop(1,css(warm,0));g.fillStyle=m;g.fillRect(0,0,W,H*LAKE);
  g.fillStyle=css(mix([252,214,168],[255,250,234],clamp(alt/18)),1-cover*.95);g.beginPath();g.arc(sx,sy,sr,0,TAU);g.fill()}
 /* the painting's faint chart lines */
 g.strokeStyle=css([255,255,255],.1);g.lineWidth=1;g.setLineDash([3,6]);g.beginPath();for(const y of [.24,.36,.48]){g.moveTo(0,H*y);g.lineTo(W,H*y)}g.stroke();g.setLineDash([]);
 /* clouds */
 const dusk=clamp(1-Math.abs(alt-0)/9),n=Math.round(lerp(3,9,wet)),ca=lerp(.42,.72,wet);
 for(let i=0;i<n;i++){const c=clouds[i],cw=c.w*Math.max(W*.62,H*.7)*(1+wet*.9),ch=cw*.36,x=((c.x*(W+cw)-(still?0:(travel*3+real*(2+Math.abs(wind)*8))*c.v*u))%(W+cw)+W+cw)%(W+cw)-cw,set=[(1-dusk)*(1-dark),dusk,dark*.8*(1-dusk)];
  set.forEach((a,k)=>{if(a>.02){g.globalAlpha=a*ca*(k===2?.6:1);g.drawImage(PAINT[k][c.s],x,c.y*H-ch*.3,cw,ch)}})}
 g.globalAlpha=1;
 if(!still)drawFlock(dt,clamp((alt-1)/6));
 /* land, far to near */
 const land=(day,k)=>css(mix(mix(hx(day),[9,20,40],shade*.86),low,k));
 range(travel*2.4*u,330,HORIZON,.2,land('#4b6f98',.3),3);
 range(travel*5*u,270,HORIZON+.065,.13,land('#2c5583',.12),9);
 s=g.createLinearGradient(0,H*LAKE,0,H);s.addColorStop(0,css(mix(lake,low,.34)));s.addColorStop(.5,css(lake));s.addColorStop(1,css(mix(lake,[8,20,40],.5)));g.fillStyle=s;g.fillRect(0,H*LAKE,W,H*(1-LAKE));
 const shine=(x,c,a,w)=>{if(a<.02)return;g.fillStyle=css(c,a);for(let i=0;i<9;i++){const y=H*(LAKE+.012+i*.0165),ww=w*(1-i*.08)*(.7+.3*Math.sin(real*.9+i*1.9));g.beginPath();g.ellipse(x+Math.sin(real*.6+i*2.3)*5*u,y,ww,Math.max(1,1.6*u),0,0,TAU);g.fill()}};
 shine(sx,[255,220,176],clamp((alt+3)/7)*.42*(1-cover*.8),sr*1.05);if(moonAt)shine(moonAt.x,[226,232,250],moonAt.a*.34,26*u);
 if(dragon&&firelight>.02)shine(dragon.x+W*.08,[255,160,96],firelight*.4,120*u);
 /* the ridge: a line chart that never ends, with trees on it */
 const near=mix([15,37,66],[6,14,28],shade),off=travel*13*u+slide,m0=Math.floor(off/SW)-1,i0=m0*6,cnt=(Math.ceil(W/SW)+3)*6;
 slide+=(aim-slide)*(still?1:1-Math.exp(-dt*7));
 const sway=(n,k)=>still?0:(Math.sin(real*.8+n*1.7)*.012+wind*.05+gust*Math.sin(real*5+n)*.05+gust*.16)*k;
 if(given){                                                  /* the forecast's own ridge: see forecast.js */
  /* it rises out of the stories' ridge, and settles back into it when you leave */
  grow=still||paused?+!going:clamp(grow+(going?-dt:dt)/1.5);
  const k=ease(grow),on=L=>x=>{let i=1;while(i<L.length-1&&L[i][0]<x)i++;const [a,b]=[L[i-1],L[i]];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]||1)))};
  const S=[];if(k<1){for(let i=i0;i<i0+cnt;i++)S.push([ridgeX(i)-off,ridgeY(i),i%2===0?1-k:0]);const at=[];for(let m=m0;m*SW-off<W;m++)at.push([m,m*SW-off,SW]);Lookout.place(at,H*LOW)}
  const from=k<1?on(S):null,to=on(given),P=k<1?[...S.filter(p=>p[0]>0&&p[0]<given[given.length-1][0]),...given.map((p,i)=>[p[0],p[1],i?k:0])].sort((a,b)=>a[0]-b[0]).map(([x,y,r])=>[x,lerp(from(x),to(x),k),r]):given.map((p,i)=>[p[0],p[1],i?1:0]),up=on(P);
  for(const s of skies)daySky(s,up,k,dark);
  g.fillStyle=css(near);g.beginPath();
  for(let i=1;i<given.length;i++){const [a,b]=[given[i-1],given[i]],w=b[0]-a[0];for(let j=0;j<Math.floor(w/46);j++){const q=.3+.42*hash(i*31+j*7),x=a[0]+w*q;if(hash(i*17+j)<.62&&w>70){const h=(22+hash(i*13+j)*26)*Math.max(u,.6)*k;hash(i+j+70)<.8?pine(x,up(x),h,sway(i+j,1)):broad(x,up(x),h*.95,sway(i+j,1),i)}}}
  g.fill();g.beginPath();g.moveTo(-9,H+9);g.lineTo(-9,P[0][1]);for(const q of P)g.lineTo(q[0],q[1]);g.lineTo(W+9,P[P.length-1][1]);g.lineTo(W+9,H+9);g.closePath();g.fill();
  g.beginPath();for(const q of P)g.lineTo(q[0],q[1]);g.lineJoin='round';if(dark>.05){g.strokeStyle=css([236,160,108],.16*dark);g.lineWidth=9*Math.max(u,.7);g.stroke()}
  g.strokeStyle=css([226,146,92]);g.lineWidth=Math.max(2,3*u);g.stroke();for(const q of P){if(q[2]<.05)continue;g.beginPath();g.arc(q[0],q[1],Math.max(3.4,5*u)*q[2],0,TAU);g.fillStyle=css(near);g.fill();g.stroke()}
  if(going&&!grow){given=null;going=false;skies=[]}
 }else{
 g.fillStyle=css(near);g.beginPath();
 for(let i=i0*3;i<(i0+cnt)*3;i++){if(mod(i,18)>3&&mod(i,18)<14&&hash(i+4000)<.8*(noise(i*.12+7)>.42?1:.2)){const f=i/3+hash(i)*.2,x=ridgeX(f)-off,h=(34+hash(i+9)*42)*Math.max(u,.6);hash(i+70)<.8?pine(x,ridgeAt(f),h,sway(i,1)):broad(x,ridgeAt(f),h*.95,sway(i,1),i)}}
 g.fill();
 g.beginPath();g.moveTo(ridgeX(i0)-off,H);for(let i=i0;i<i0+cnt;i++)g.lineTo(ridgeX(i)-off,ridgeY(i));g.lineTo(W+SW*2,H);g.closePath();g.fill();
 g.beginPath();for(let i=i0;i<i0+cnt;i++)g.lineTo(ridgeX(i)-off,ridgeY(i));g.lineJoin='round';
 if(dark>.05){g.strokeStyle=css([236,160,108],.16*dark);g.lineWidth=9*Math.max(u,.7);g.stroke()}
 g.strokeStyle=css([226,146,92]);g.lineWidth=Math.max(2,3*u);g.stroke();
 for(let i=i0;i<i0+cnt;i++)if(i%2===0){g.beginPath();g.arc(ridgeX(i)-off,ridgeY(i),Math.max(3.4,5*u),0,TAU);g.fillStyle=css(near);g.fill();g.stroke()}
 {const at=[];for(let m=m0;m*SW-off<W;m++)at.push([m,m*SW-off,SW]);Lookout.place(at,H*LOW)}
 }
 visit(dt,dark);
 weatherOver(dt,dark,amount);
 drawEmbers(dt,dark);
 s=g.createLinearGradient(0,H*.8,0,H);s.addColorStop(0,'rgba(5,10,23,0)');s.addColorStop(1,'rgba(5,10,23,.35)');g.fillStyle=s;g.fillRect(0,H*.8,W,H*.2);

 DriftMusic.set(alt<-7?'night':alt<9?(az<180?'dawn':'dusk'):'day',PACES[step][1]);
}
window.Scene={
 still,size,rest(ms){restTill=ms?performance.now()+ms:0},   /* nearly stand still while a video loads (LITE only) */
 dream(v){dream=v},
 weather(c,speed,from){const test=q.get('weather');kind=WORD[test]?test:KIND(c);heavy=[65,67,75,82,86,99].includes(c)?1:0;wind=clamp((speed||0)/50,.08,.7)*(Math.sin((from||0)*rad)>0?-1:1)},
 KIND,WORD,STILL:still,hold(v){hold=v},pause(v){paused=v},PAUSED(){return paused},   /* paused: everything stands still, but the arrows still work */
 push(px){aim+=px;slide+=px},          /* follow a finger or a wheel */
 ground(p,over){if(!p){going=!!given;return}if(!given)grow=0;going=false;given=p;skies=over||[]},   /* points for a ridge of your own, or null for the stories' one */
 step(n){const o=travel*13*u+aim;aim+=(Math.round(o/SW+n)*SW)-o},   /* glide to the next story */
 show(x){aim+=x},
 skwah(){if(!dragon)dragonWait=0},
 pace(n){step=n}
};
let last=0;
function loop(now){requestAnimationFrame(loop);if(document.hidden)return;
 if(now-last<(!LITE?14:given||Math.abs(aim-slide)>.5||dragon?30:now<restTill?480:paused?960:62))return;
 const dt=Math.min(LITE?.1:.05,(now-last)/1000);last=now;if(cv.width)frame(paused&&Math.abs(aim-slide)<.5?0:dt)}
new ResizeObserver(size).observe(cv);size();
document.addEventListener('visibilitychange',()=>DriftMusic.sleep(document.hidden));
requestAnimationFrame(loop);
})();
