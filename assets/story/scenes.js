/* The eight pictures. Each scene is drawn as a small, flat picture by paint(); story.js then redraws it live in pastel strokes.
   ink() adds pencil lines on top. Both get a canvas context, its size, the seconds since the scene began, and the layout.
   Options: paper = colour under the strokes; light = dark words on pale paper; shade = darkness behind the words;
   sharp = the real photo or painting comes through once the strokes have settled; wide = picture is wider than the screen;
    from/fly/wind = how the strokes arrive; rest = the second to show when motion is turned off; keys = seconds worth detail. */
window.STORY=(()=>{
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,part=(t,a,b)=>clamp((t-a)/(b-a)),smooth=t=>t*t*(3-2*t),
 out=t=>1-Math.pow(1-t,3),back=t=>1+2.4*Math.pow(t-1,3)+1.4*Math.pow(t-1,2),TAU=Math.PI*2;
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const img={};
const load=()=>Promise.all(Object.entries({me:'/assets/opening/me-large.webp',wall:'/assets/opening/wall.webp',socrates:'/assets/art/socrates.webp',
 horse:'/assets/ig/neigh.jpg',harvesters:'/assets/art/harvesters.webp',study:'/assets/story/art-study.jpg',logo:'/mym111-logo.webp'}).map(([k,src])=>{const i=img[k]=new Image();i.src=src;return i.decode()}));
const fall=(c,x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([o,v])=>g.addColorStop(o,v));return g};
const glow=(c,x,y,r,stops)=>{const g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([o,v])=>g.addColorStop(o,v));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
const poly=(c,pts,fill)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=fill;c.fill()};
/* a pencil line, drawn up to k of its length, gone over twice */
function pencil(c,pts,k,color,w,wob=1){
 if(k<=0)return;let len=0;const L=pts.map((p,i)=>i?len+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0),end=len*clamp(k);
 c.strokeStyle=color;c.lineCap=c.lineJoin='round';
 for(let q=0;q<2;q++){c.beginPath();c.lineWidth=w*(q?.55:1);
  const jig=i=>[Math.sin(i*12.9+q*4)*wob*w*.5*(q?1.5:.4),Math.sin(i*7.3+q*2)*wob*w*.5*(q?1.5:.4)];
  for(let i=0;i<pts.length;i++){const j=jig(i);if(!i){c.moveTo(pts[0][0]+j[0],pts[0][1]+j[1]);continue}
   if(L[i]<=end)c.lineTo(pts[i][0]+j[0],pts[i][1]+j[1]);else{const f=(end-L[i-1])/(L[i]-L[i-1]||1);c.lineTo(mix(pts[i-1][0],pts[i][0],f),mix(pts[i-1][1],pts[i][1],f));break}}
  c.stroke()}
}
const stars=(()=>{const r=seeded(11);return Array.from({length:110},()=>[r(),r(),.5+r(),r()*TAU])})();
function starry(c,w,h,t,top,a=1){const u=Math.min(w,h)/900;c.fillStyle='#fff6df';for(const [x,y,s,o] of stars){c.globalAlpha=a*(.45+.4*Math.sin(t*1.3+o));c.beginPath();c.arc(x*w,y*top,s*1.7*u+.3,0,TAU);c.fill()}c.globalAlpha=1}

/* ---- the row of bars that turns into a street ---- */
function row(w,h,tall){
 const n=tall?5:7,H=(tall?[.42,.6,.5,.78,1]:[.36,.52,.44,.68,.58,.82,1]),base=h*(tall?.6:.69),span=tall?w*.9:Math.min(w*.84,h*1.5),x0=(w-span)/2,step=span/n,max=h*(tall?.4:.52);
 return {base,step,bars:H.map((v,i)=>({x:x0+i*step+step*.09,w:step*.82,h:v*max}))};
}
const OCHRE='#c06c36',INK='#16233b';

/* ---- 2: loose numbers fall into place and add up to a chart ---- */
const loose=(()=>{const r=seeded(29),T=['4,210','$3,880','17','86.4%','2,655','#REF!','5,120','0.7','1,048','312','$95','23%','6,004','41','ok?','7.5K','880','12','3,391','64%','205','9','$1,750','33'];
 return Array.from({length:44},(_,i)=>({s:T[i%T.length],x:r(),y:r(),a:(r()-.5)*1.1,z:.75+r()*.9,o:r(),b:r()}))})();
const land=d=>1.7+d.o*2.2;                                   /* when each number drops into its bar */
function grown(i,n,t){const D=loose.filter(d=>Math.floor(d.b*n)===i);let k=0;D.forEach(d=>k+=smooth(part(t,land(d)+.55,land(d)+1.15)));return D.length?k/D.length:part(t,2,4)}
const data={paper:'#f4efe3',light:1,fly:.9,wind:[0,-.25],from:'down',rest:7,keys:[7],
 paint(c,w,h,t,L){
  c.fillStyle='#fbf6ea';c.fillRect(0,0,w,h);
  glow(c,w*.2,h*.2,h*.8,[[0,'#e9c9ad66'],[1,'#e9c9ad00']]);glow(c,w*.85,h*.35,h*.8,[[0,'#a9c3de80'],[1,'#a9c3de00']]);
  const R=row(w,h,L.tall);
  R.bars.forEach((b,i)=>{const k=grown(i,R.bars.length,t),y=R.base-b.h*k,last=i===R.bars.length-1;
   c.fillStyle=fall(c,0,R.base-b.h,0,R.base,last?[[0,'#cf7a40'],[1,'#a4501f']]:[[0,'#4a86c2'],[1,'#1d4577']]);c.fillRect(b.x,y,b.w,b.h*k)});
 },
 ink(c,w,h,t,L){
  const R=row(w,h,L.tall),u=L.u,n=R.bars.length;
  c.textAlign='center';c.textBaseline='middle';
  for(const d of loose){const b=R.bars[Math.floor(d.b*n)],t0=land(d),k=part(t,t0,t0+.95),e=k*k*(3-2*k),a=part(t,.7+d.o*.8,1.3+d.o*.8)*(1-part(k,.8,1));if(a<=0)continue;
   const x=mix(w*(.05+d.x*.9)+Math.sin(t*1.4+d.o*20)*6*u,b.x+b.w/2,e),y=mix(h*(.09+d.y*.55)+Math.cos(t*1.1+d.a*9)*6*u,R.base-b.h*.35,e*e);
   c.save();c.translate(x,y);c.rotate(d.a*(1-e));c.scale(mix(1,.55,e),mix(1,.55,e));c.globalAlpha=a*(k?1:.82);c.font=`400 ${(L.tall?40:50)*d.z*u}px "Reenie Beanie",cursive`;c.fillStyle=d.s==='#REF!'?'#a4501f':INK;c.fillText(d.s,0,0);c.restore()}
  c.globalAlpha=1;
  const x0=R.bars[0].x-14*u,x1=R.bars[n-1].x+R.bars[n-1].w+14*u;
  pencil(c,[[x0,R.base+3*u],[(x0+x1)/2,R.base+5*u],[x1,R.base+2*u]],smooth(part(t,1.2,2.4)),INK,3*u);
  const top=R.bars.map(b=>[b.x+b.w/2,R.base-b.h-26*u]),k=smooth(part(t,4.9,6.4));
  pencil(c,top,k,'#a4501f',5*u,.6);
  top.forEach((p,i)=>{const q=back(part(k*n,i,i+.6));if(k*n<=i)return;c.beginPath();c.arc(p[0],p[1],8*u*q,0,TAU);c.fillStyle='#fbf6ea';c.fill();c.lineWidth=3.5*u;c.strokeStyle='#a4501f';c.stroke()});
 }};

/* ---- 3: the bars become a street of shops, and the lights come on ---- */
const WALL=[['#3f6f9f','#2b527c'],['#b3623a','#8a4524'],['#d8c3a0','#b39a74'],['#56799a','#3a5a78'],['#a7a08a','#7f7964'],['#2f5c8d','#1f436b'],['#c06c36','#96491f']];
/* the tall bars settle to the height of a main street */
const shops=(R,t,g)=>{const k=smooth(part(t,.5,1.7));return R.bars.map((b,i)=>({...b,h:mix(b.h,b.w*[1.2,1.75,1.35,1.8,1.3,2.15,1.7][i]*g,k)}))};
/* one example of the work on each shop; the words come from the Services page */
const SIGNS=['Spreadsheets','Reports','Reminders','Month-end','Stock','Approvals','Trying AI'],FEW=['Spreadsheets','Reports','Month-end','Stock','Trying AI'];
function signs(c,w,t,R,u,tall){
 const S=shops(R,t,tall?1.3:1),z=tall?Math.max(15,S[0].w*.24):Math.max(12,S[0].w*.135);c.font=`400 ${z}px "Young Serif",serif`;c.textAlign='center';c.textBaseline='middle';
 S.forEach((b,i)=>{const word=(tall?FEW:SIGNS)[i],k=back(part(t,2.3+i*.35,2.8+i*.35));if(part(t,2.3+i*.35,2.8+i*.35)<=0)return;
  const W=Math.max(c.measureText(word).width+z*1.1,tall?0:b.w*.86),H=z*1.65,up=tall&&i%2,       /* on a phone every second sign sits on the roof, so wide words fit */
   x=clamp(b.x+b.w/2,W/2+6,w-W/2-6),y=up?R.base-b.h-H*.35:R.base-b.w*.58-H*.62;
  c.save();c.translate(x,y);c.scale(1,Math.max(0,k));c.fillStyle='#fff3d9';c.fillRect(-W/2,-H/2,W,H);
  pencil(c,[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2],[-W/2,-H/2]],1,'#0c1830',2.4*u,.6);c.fillStyle=INK;c.fillText(word,0,z*.04);c.restore()});
}
const street={paper:'#1a2740',fly:.12,wind:[0,0],from:'right',rest:7,keys:[7],
 paint(c,w,h,t,L){
  const R=row(w,h,L.tall),dusk=smooth(part(t,0,4)),b0=R.base;
  c.fillStyle=fall(c,0,0,0,b0,[[0,'#17294a'],[.5,'#4a5a86'],[.8,'#c5764c'],[1,'#e8ac7c']]);c.fillRect(0,0,w,b0+2);
  c.fillStyle=`rgba(10,20,42,${.45*dusk})`;c.fillRect(0,0,w,b0);starry(c,w,h,t,h*.32,.8*dusk);
  glow(c,w*.16,h*.17,h*.13,[[0,'#fff1d2'],[.28,'#fff1d2'],[.34,'#fff1d255'],[1,'#fff1d200']]);
  c.fillStyle=fall(c,0,b0,0,h,[[0,'#2a3857'],[.35,'#17233c'],[1,'#0d1629']]);c.fillRect(0,b0,w,h-b0);
  shops(R,t,L.tall?1.3:1).forEach((b,i)=>{const j=L.tall?i+2:i,[a,d]=WALL[j%7],y=b0-b.h,s=b.w,dress=out(part(t,.7+i*.22,1.6+i*.22)),lit=part(t,2+i*.35,2.3+i*.35)*(.93+.07*Math.sin(t*5+i*2));
   c.fillStyle=fall(c,b.x,0,b.x+s,0,[[0,a],[1,d]]);c.fillRect(b.x,y,s,b.h);
   const r=s*.3*dress;                                         /* roof */
   if(j%3===1)poly(c,[[b.x-s*.05,y+1],[b.x+s/2,y-r*1.25],[b.x+s*1.05,y+1]],'#3a2a2c');
   else if(j%3===2)poly(c,[[b.x-s*.03,y+1],[b.x+s*.14,y-r*.7],[b.x+s*.86,y-r*.7],[b.x+s*1.03,y+1]],'#22344f');
   else{c.fillStyle='#22344f';c.fillRect(b.x-s*.05,y-r*.28,s*1.1,r*.42)}
   if(dress<=0)return;
   const shop=s*.78,rows=Math.max(0,Math.floor((b.h-shop-s*.12)/(s*.42)));
   for(let q=0;q<rows;q++)for(let m=0;m<2;m++){const on=(q*3+m*5+i)%4!==0,wx=b.x+s*(.18+m*.38),wy=y+s*.16+q*s*.42;
    c.fillStyle='#101c33';c.fillRect(wx,wy,s*.26*dress,s*.27);if(on){c.globalAlpha=part(t,2.6+q*.3+m*.2+i*.35,2.9+q*.3+m*.2+i*.35);c.fillStyle='#ffd08c';c.fillRect(wx,wy,s*.26,s*.27);c.globalAlpha=1}}
   const y1=b0-shop*.62;                                       /* shop window, door and awning */
   c.fillStyle='#101c33';c.fillRect(b.x+s*.08,y1,s*.5*dress,shop*.46);c.fillRect(b.x+s*.67,y1,s*.24*dress,shop*.62);
   c.globalAlpha=lit;c.fillStyle='#ffdfa3';c.fillRect(b.x+s*.08,y1,s*.5,shop*.46);c.fillStyle='#e9a566';c.fillRect(b.x+s*.67,y1,s*.24,shop*.6);c.globalAlpha=1;
   const ah=shop*.24*dress,m=4;for(let q=0;q<m;q++)poly(c,[[b.x+s*q/m,y1-ah*.5],[b.x+s*(q+1)/m,y1-ah*.5],[b.x+s*(q+1)/m+(q+1-m/2)*s*.02,y1+ah*.55],[b.x+s*q/m+(q-m/2)*s*.02,y1+ah*.55]],q%2?'#f7ead2':(i%2?'#1f4f8a':'#a4501f'));
   c.globalAlpha=lit*.55;c.fillStyle=fall(c,0,b0,0,b0+s*.9,[[0,'#ffc988'],[1,'#ffc98800']]);c.fillRect(b.x+s*.06,b0+2,s*.86,s*.9);c.globalAlpha=1;
  });
 },
 ink(c,w,h,t,L){
  const R=row(w,h,L.tall),u=L.u,k=smooth(part(t,.6,2.6));
  pencil(c,[[0,R.base+2*u],[w*.4,R.base+4*u],[w,R.base+2*u]],k,'#f6e6cfb0',2*u);
  shops(R,t,L.tall?1.3:1).forEach((b,i)=>{const s=b.w,y=R.base-b.h,q=part(t,1.5+i*.22,2.8+i*.22),I='#0c1830d0',y1=R.base-s*.78*.62,ah=s*.187;
   pencil(c,[[b.x,R.base],[b.x,y],[b.x+s,y],[b.x+s,R.base]],q,I,2.4*u);
   const p=[[b.x-s*.05,y1-ah*.5],[b.x+s*1.05,y1-ah*.5]];pencil(c,p,q,I,2.4*u);
   const e=[];for(let k=0;k<=40;k++)e.push([b.x-s*.05+s*1.1*k/40,y1+ah*.5+Math.abs(Math.sin(k/40*Math.PI*4))*ah*.28]);pencil(c,e,q,I,2.4*u,.3);
   pencil(c,[[b.x+s*.08,y1+ah*.7],[b.x+s*.08,y1+s*.36],[b.x+s*.58,y1+s*.36],[b.x+s*.58,y1+ah*.7]],q,I,2*u);pencil(c,[[b.x+s*.67,R.base],[b.x+s*.67,y1+ah*.7]],q,I,2*u);pencil(c,[[b.x+s*.91,R.base],[b.x+s*.91,y1+ah*.7]],q,I,2*u);
   if(q>=1){c.fillStyle=I;c.beginPath();c.arc(b.x+s*.71,R.base-s*.2,3*u,0,TAU);c.fill()}});
  signs(c,w,t,R,u,L.tall);
 }};

/* ---- 1, 4, 7: the photo, the painting and the drawings ---- */
const portrait={paper:'#0d0c0d',shade:1,sharp:[2.5,4.3],still:1,fly:1.1,wind:[.1,-.1],from:'in',rest:9,keys:[0],
 paint(c,w,h,t,L){
  c.fillStyle='#0d0c0d';c.fillRect(0,0,w,h);
  const s=L.tall?Math.max(w*1.3,h*.74):Math.max(h,w*.58),x=L.tall?w/2-s*.5:w-s,y=0,f=s*.17;
  if(!L.tall){c.globalAlpha=.65;c.drawImage(img.wall,0,0,x+f,h);c.globalAlpha=1}
  const m=document.createElement('canvas');m.width=Math.ceil(s);m.height=Math.ceil(s);const g=m.getContext('2d');g.drawImage(img.me,0,0,s,s);g.globalCompositeOperation='destination-in';
  g.fillStyle=L.tall?fall(g,0,0,0,s,[[0,'#000'],[.8,'#000'],[1,'#0000']]):fall(g,0,0,f,0,[[0,'#0000'],[1,'#000']]);g.fillRect(0,0,s,s);c.drawImage(m,x,y);
 }};
/* Two paintings, parted by a ridge that climbs from the lower left to the upper right.
   The crops keep Socrates' raised hand and the harvesters' lunch in view. */
const parting=(w,h,L)=>PEAK.map((v,i)=>{const k=(v-.08)/.84,x=i/11;return L.tall?[w*(x*1.04-.02),h*.66*mix(.84,.4,k)]:[w*mix(.31,.8,x),h*mix(1.03,-.03,k)]});
const paintings={paper:'#15110d',shade:'left',sharp:[2,5.6],reveal:'read',still:1,fly:.8,wind:[.2,0],from:'left',rest:9,keys:[0],
 paint(c,w,h,t,L){
  const H=L.tall?h*.66:h,P=parting(w,h,L),put=(i,x,y,s)=>c.drawImage(i,x,y,s*i.width/i.height,s);
  c.fillStyle='#15110d';c.fillRect(0,0,w,h);c.save();c.beginPath();c.rect(0,0,w,H);c.clip();
  if(L.tall){const s=Math.max(H*.86,w*.95);put(img.socrates,w*.42-s*1.537*.6,0,s)}else{const s=Math.max(h,w*.725);put(img.socrates,w*.36-s*1.537*.6,(h-s)*.45,s)}
  c.beginPath();P.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(L.tall){c.lineTo(w,H);c.lineTo(0,H)}else{c.lineTo(w,0);c.lineTo(w,h)}c.closePath();c.clip();
  if(L.tall){const s=Math.max(H*.8,w*1.2);put(img.harvesters,w*.975-s*1.363*.96,H-s,s)}else{const s=Math.max(h,w*.6);put(img.harvesters,w-s*1.363,h-s,s)}
  c.restore();
 },
 ink(c,w,h,t,L){const p=parting(w,h,L),u=L.u,k=smooth(part(t,1.4,4));pencil(c,p,k,'#f0a56c',6*u,.5);
  p.forEach((q,i)=>{const o=back(part(k*11,i,i+.8));if(k*11<=i||!i||i===11||i%2)return;c.beginPath();c.arc(q[0],q[1],9*u*o,0,TAU);c.fillStyle='#1c150f';c.fill();c.lineWidth=4*u;c.strokeStyle='#f0a56c';c.stroke()})}};

/* ---- 7: a drawing, a video and some writing, taped to the wall ---- */
const ARTICLES=['Homer Watson: Canada\u2019s First Landscape Artist','Video Games That Actually Teach You to Code','BI Analyst\u2019s AI Roadmap: 2026\u20132027','Tabular Editor for Power BI'];
function writing(c,W,H,tall){                                  /* a page from Mym111, W by H, drawn from its middle */
 const m=W*(tall?.055:.08),z=H*(tall?.088:.047),x=-W/2+m;let y=-H/2+m;c.fillStyle='#fffdf6';c.fillRect(-W/2,-H/2,W,H);
 const l=z*2;c.drawImage(img.logo,x,y,l,l);c.fillStyle=INK;c.textAlign='left';c.textBaseline='middle';c.font=`400 ${z*1.15}px "Young Serif",serif`;c.fillText('Writing on Mym111',x+l*1.25,y+l*.54);y+=l+m*(tall?.45:.7);
 const list=tall?ARTICLES.slice(0,3):ARTICLES,step=(H/2-m*.5-y)/list.length;c.font=`400 ${z}px "Young Serif",serif`;
 if(tall){const k=Math.min(1,...list.map(a=>(W-m*2.1)/c.measureText(a).width));c.font=`400 ${z*k}px "Young Serif",serif`}   /* one line each */
 list.forEach((a,i)=>{const t=y+i*step;c.fillStyle='#c06c3680';c.fillRect(x,t,W-m*2,Math.max(1,H*.003));c.fillStyle=INK;
  const lines=[''];a.split(' ').forEach(q=>{const k=lines.length-1,n=(lines[k]+' '+q).trim();if(c.measureText(n).width>W-m*2)lines.push(q);else lines[k]=n});
  lines.forEach((q,k)=>c.fillText(q,x,t+step/2+(k-(lines.length-1)/2)*z*1.25))});
}
function video(c,W,H){const i=img.study,k=Math.max(W/i.width,H/i.height);c.drawImage(i,(i.width-W/k)/2,(i.height-H/k)/2,W/k,H/k,-W/2,-H/2,W,H);
 const b=H*.09;c.save();c.translate(W*.41,-H*.36);c.fillStyle='#0d1320c0';c.beginPath();c.roundRect(-b*1.4,-b,b*2.8,b*2,b*.4);c.fill();poly(c,[[-b*.42,-b*.55],[b*.62,0],[-b*.42,b*.55]],'#fffdf6');c.restore()}
const art={paper:'#e9e0d0',light:1,sharp:[2.6,5.4],reveal:'read',still:1,fly:1.2,wind:[0,.2],from:'out',rest:9,keys:[0],
 paint(c,w,h,t,L){
  c.fillStyle='#eee6d8';c.fillRect(0,0,w,h);glow(c,w*.1,h*.9,h*.7,[[0,'#d9a98255'],[1,'#d9a98200']]);glow(c,w*.95,h*.2,h*.8,[[0,'#9db8d455'],[1,'#9db8d400']]);
  const horse=(c,W,H)=>c.drawImage(img.horse,-W/2,-H/2,W,H),put=(draw,x,y,W,H,a)=>{const e=Math.min(w,h)*.011,q=Math.min(W,H);
   c.save();c.translate(x,y);c.rotate(a*Math.PI/180);c.fillStyle='#00000030';c.fillRect(-W/2-e*.5,-H/2+e*.6,W+e*2,H+e*1.4);c.fillStyle='#fffdf6';c.fillRect(-W/2-e,-H/2-e,W+e*2,H+e*2);
   draw(c,W,H);c.rotate(-.05);c.fillStyle='#d9a37f';c.globalAlpha=.8;c.fillRect(-q*.13,-H/2-q*.055,q*.26,q*.07);c.restore()};
  if(L.tall){const H=Math.min(h*.26,w*.39/.8),W=H*.8;
   put((c,W,H)=>writing(c,W,H,1),w*.5,h*.205,w*.86,Math.min(h*.215,w*.52),-.8);put(horse,w*.06+W/2,h*.35+H/2,W,H,-1.6);
   const v=w*.9-W-w*.06;put(video,w*.95-v/2,h*.35+H*.45,v,v*.5625,1.8);
  }else{const H=Math.min(h*.54,w*.93/2.86),W=H*.8,V=H*1.1,g=H*.08,x=w/2-(W*2+V+g*2)/2;
   put(horse,x+W/2,h*.36,W,H,-1.4);put(writing,x+W*1.5+g,h*.37,W,H,.8);put(video,x+W*2+g*2+V/2,h*.365,V,V*.5625,-1.2)}
 }};

/* ---- 5: the ridge climbs, one point at a time ---- */
const PEAK=[.08,.2,.15,.33,.28,.46,.38,.6,.53,.76,.7,.92];
function ridge(w,h,t,L,a=.3,b=.7){const base=h*(L.tall?.62:.7),max=h*(L.tall?.4:.5),n=PEAK.length;return PEAK.map((v,i)=>[i*w/(n-1),base-max*v*back(part(t,a+i*b*.33,a+i*b*.33+1.5))])}
const hills=(w,h,y,a,s,t=0)=>{const p=[[0,h]];for(let i=0;i<=40;i++){const x=i/40;p.push([x*w,y+Math.sin(x*7+s+t)*a+Math.sin(x*17+s*3+t)*a*.4])}p.push([w,h]);return p};
function land5(c,w,h,L,pts,lo){poly(c,[[0,h],...pts,[w,h]],fall(c,0,h*.25,0,h,lo))}
const mountain={paper:'#22345a',fly:.7,wind:[0,.25],from:'left',rest:9,keys:[9],
 paint(c,w,h,t,L){
  const set=smooth(part(t,0,14)),sy=h*mix(.2,.4,set);
  c.fillStyle=fall(c,0,0,0,h*.72,[[0,'#21457a'],[.4,'#6d86ae'],[.68,'#d98d62'],[1,'#f0bd92']]);c.fillRect(0,0,w,h);
  c.fillStyle=`rgba(16,26,58,${.42*set})`;c.fillRect(0,0,w,h);
  glow(c,w*.3,sy,h*.42,[[0,'#ffe9c4'],[.13,'#ffe9c4'],[.15,'#ffdcae88'],[1,'#ffb98000']]);
  c.fillStyle='#fff0dc';for(let i=0;i<4;i++){c.globalAlpha=.22;const x=((i*.31+t*.006)%1.2-.1)*w,y=h*(.13+.075*i);for(let q=0;q<5;q++){c.beginPath();c.ellipse(x+q*w*.026,y+Math.sin(q*2+i)*h*.008,w*.045,h*.012,0,0,TAU);c.fill()}}c.globalAlpha=1;
  poly(c,hills(w,h,h*(L.tall?.47:.5),h*.035,1),'#6c83a8');poly(c,hills(w,h,h*(L.tall?.53:.58),h*.03,4),'#3f6494');
  land5(c,w,h,L,ridge(w,h,t,L),[[0,'#2a5790'],[.35,'#173763'],[.62,'#0f2542'],[1,'#0b1a30']]);
 },
 ink(c,w,h,t,L){const p=ridge(w,h,t,L),u=L.u;pencil(c,p,smooth(part(t,.9,4.6)),'#f0a56c',6*u,.5);
  p.forEach((q,i)=>{if(!(i%2)||i===p.length-1)return;const k=back(part(t,1.6+i*.3,2.2+i*.3));if(part(t,1.6+i*.3,2.2+i*.3)<=0)return;c.beginPath();c.arc(q[0],q[1],9*u*Math.max(0,k),0,TAU);c.fillStyle='#0f2542';c.fill();c.lineWidth=4*u;c.strokeStyle='#f0a56c';c.stroke()})}};

/* ---- 6: something was asleep behind the ridge ---- */
function flight(w,h,t,L){const k=smooth(part(t,1.3,5)),s=L.tall?w*.00126:Math.min(w*.00098,h*.00155),x=L.tall?mix(1.1,.87,k):mix(.62,.72,k),y=L.tall?mix(.72,.24,k):mix(.86,.3,k);
 return {k,s,x:w*x+Math.sin(t*.5)*w*.014,y:h*y+Math.sin(t*.9)*h*.014,r:mix(-.5,-.09,k)}}
const NIGHT={body:'#10294a',near:'#3f78b5',far:'#23497a',line:'#f0a56c'};
const dragon={paper:'#101c36',fly:.5,wind:[0,-.2],from:'up',rest:8,keys:[8,3],
 sky(c,w,h,t,L){
  c.fillStyle=fall(c,0,0,0,h*.75,[[0,'#0b1733'],[.45,'#27406f'],[.8,'#7d5560'],[1,'#c97f58']]);c.fillRect(0,0,w,h);
  glow(c,w*.5,h*.4,h*.65,[[0,'#5b79b066'],[1,'#5b79b000']]);starry(c,w,h,t,h*.5);
  poly(c,hills(w,h,h*(L.tall?.5:.53),h*.03,1),'#33507f');},
 paint(c,w,h,t,L){
  dragon.sky(c,w,h,t,L);const F=flight(w,h,t,L);
  if(t>1.2){c.save();c.translate(F.x,F.y);c.rotate(F.r);c.scale(F.s,F.s);DriftDragon.draw(c,t,NIGHT);c.restore()}
  const shake=t<1.8?Math.sin(t*46)*h*.004*part(t,.5,1.3)*(1-part(t,1.5,1.8)):0;
  c.save();c.translate(shake,0);land5(c,w,h,L,ridge(w,h*1.12,9,L),[[0,'#1b3a66'],[.45,'#10264a'],[.65,'#0c1b36'],[1,'#091428']]);c.restore();
 },
 ink(c,w,h,t,L){
  const u=L.u,F=flight(w,h,t,L),clip=ridge(w,h*1.12,9,L);
  /* a twenty-sided die in the stars */
  const D=window.DRIFT_FIGURES.d20,z=(L.tall?2.6:4.2)*u,ox=L.tall?w*.1:w*.09,oy=h*(L.tall?.1:.1);
  D.forEach((l,i)=>{const p=l.map(q=>[ox+q[0]*z,oy+q[1]*z]);pencil(c,p,smooth(part(t,3.4+i*.55,4.4+i*.55)),'#fff6df90',1.8*u,.4);if(t>3.4+i*.55){c.fillStyle='#fff6df';p.forEach(q=>{c.beginPath();c.arc(q[0],q[1],3.4*u,0,TAU);c.fill()})}});
  c.save();c.beginPath();c.moveTo(0,0);clip.forEach(p=>c.lineTo(...p));c.lineTo(w,0);c.closePath();c.clip();
  if(t>1.2){c.translate(F.x,F.y);c.rotate(F.r);c.scale(F.s,F.s);c.globalAlpha=.62;DriftDragon.draw(c,t,NIGHT)}c.restore();
  pencil(c,clip,1,'#f0a56c70',2.4*u,.5);
 }};

/* ---- 8: a fire, some company, and everything from before in the distance ---- */
function person(c,x,y,s,f,col,rim,t){                         /* sitting on a log, facing the fire; f = 1 looks right */
 c.save();c.translate(x,y);c.scale(s*f,s);c.rotate(Math.sin(t*.9+x)*.015);
 c.fillStyle=col;c.beginPath();c.moveTo(-26,-4);c.bezierCurveTo(-32,-44,-24,-74,-4,-80);c.bezierCurveTo(12,-80,16,-62,16,-40);c.lineTo(20,-26);c.lineTo(46,-28);c.quadraticCurveTo(54,-26,52,-16);c.lineTo(46,14);c.lineTo(58,17);c.lineTo(58,22);c.lineTo(34,22);c.lineTo(36,-6);c.lineTo(4,-2);c.closePath();c.fill();
 c.beginPath();c.moveTo(4,-66);c.quadraticCurveTo(26,-52,44,-44);c.lineTo(42,-36);c.quadraticCurveTo(16,-44,0,-52);c.closePath();c.fill();
 c.beginPath();c.ellipse(3,-98,15,17.5,.1,0,TAU);c.fill();
 c.strokeStyle=rim;c.lineWidth=3.4;c.lineCap='round';c.beginPath();c.ellipse(3,-98,15,17.5,.1,-1.1,1);c.stroke();c.beginPath();c.moveTo(12,-74);c.quadraticCurveTo(20,-60,44,-45);c.moveTo(24,-27);c.lineTo(46,-28);c.quadraticCurveTo(54,-26,52,-16);c.lineTo(47,12);c.stroke();c.restore();
}
const camp=(w,h,L)=>L.tall?{x:w*.52,y:h*.5,s:Math.min(w/390,h/844)*.74}:{x:w*.725,y:h*.735,s:Math.min(w/1440,h/860)*1.32};
/* the ridge across the lake, high enough to clear the roofs of the little town */
const distant=(w,h,L)=>PEAK.map((v,i)=>[i*w/11,h*(L.tall?.39-.09-.18*v:.56-.055-.26*v)]);
const fire={paper:'#0c1529',fly:1,wind:[0,-.35],from:'in',rest:8,keys:[8,6],
 paint(c,w,h,t,L){
  const shore=h*(L.tall?.39:.56),F=camp(w,h,L),lit=smooth(part(t,1.2,3.2)),fl=1+.06*Math.sin(t*9)+.05*Math.sin(t*14.3+1);
  c.fillStyle=fall(c,0,0,0,shore,[[0,'#091328'],[.6,'#1f3562'],[1,'#5d5672']]);c.fillRect(0,0,w,shore+1);starry(c,w,h,t,h*.42);
  const p=distant(w,h,L);poly(c,[[0,shore],...p,[w,shore]],fall(c,0,shore-h*.3,0,shore,[[0,'#274a7c'],[1,'#152c52']]));
  const n=L.tall?8:7,sw=L.tall?w*.08:Math.min(w*.038,h*.058),x0=w*(L.tall?.5:.625)-n*sw*.54;for(let i=0;i<n;i++){const x=x0+i*sw*1.08,b=sw*(1+.55*((i*37)%10)/10);c.fillStyle=['#24406b','#4b3740','#2d4a72'][i%3];c.fillRect(x,shore-b,sw,b);if(i%2)poly(c,[[x-sw*.05,shore-b],[x+sw/2,shore-b-sw*.45],[x+sw*1.05,shore-b]],'#1a2a48');
   c.globalAlpha=part(t,1+i*.25,1.4+i*.25);c.fillStyle='#ffd08c';c.fillRect(x+sw*.18,shore-b*.8,sw*.27,sw*.32);c.fillRect(x+sw*.55,shore-b*.8,sw*.27,sw*.32);c.fillRect(x+sw*.2,shore-sw*.36,sw*.6,sw*.28);c.globalAlpha=1}
  c.fillStyle=fall(c,0,shore,0,h*.8,[[0,'#41466a'],[.35,'#1c335c'],[1,'#0c1a35']]);c.fillRect(0,shore,w,h-shore);
  for(let i=0;i<n;i+=1){const x=x0+i*sw*1.08;c.globalAlpha=.4*part(t,1+i*.25,1.4+i*.25);c.fillStyle='#ffc988';for(let q=0;q<4;q++)c.fillRect(x+sw*.2+Math.sin(t*2+q*2+i)*sw*.12,shore+h*(.006+q*.013),sw*.5,h*.005)}c.globalAlpha=1;
  poly(c,hills(w,h,F.y-20*F.s,h*.008,2),'#0c1629');
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=lit*fl;c.translate(F.x,F.y+8*F.s);c.save();c.scale(1,.36);glow(c,0,0,330*F.s,[[0,'#d5783aee'],[.4,'#8a452266'],[1,'#8a452200']]);c.restore();glow(c,0,-60*F.s,300*F.s,[[0,'#e08a4866'],[1,'#e08a4800']]);c.restore();
  const s=F.s,log=(x,W)=>{c.fillStyle='#2b1d1c';c.beginPath();c.roundRect(F.x+x*s,F.y-4*s,W*s,24*s,11*s);c.fill();c.fillStyle=`rgba(224,138,72,${.45*lit})`;c.fillRect(F.x+(x+8)*s,F.y-4*s,(W-16)*s,4*s)};
  log(-245,150);log(105,150);
  const rim=`rgba(247,170,108,${.2+.8*lit*fl})`;person(c,F.x-205*s,F.y,s,1,'#1b2a49',rim,t);person(c,F.x-133*s,F.y+2*s,s*.94,1,'#233457',rim,t);person(c,F.x+145*s,F.y,s,-1,'#1f2f50',rim,t);
  /* the fire */
  c.strokeStyle='#3a2520';c.lineWidth=11*s;c.lineCap='round';c.beginPath();c.moveTo(F.x-38*s,F.y+18*s);c.lineTo(F.x+32*s,F.y+2*s);c.moveTo(F.x+38*s,F.y+18*s);c.lineTo(F.x-32*s,F.y+2*s);c.stroke();
  [['#c4501f',1,38],['#ec8a3c',.74,28],['#ffd58a',.46,17]].forEach(([col,k,r],q)=>{for(let i=-1;i<2;i++){const H=lit*(112-Math.abs(i)*38)*k*s*(1+.16*Math.sin(t*8+i*2+q)+.08*Math.sin(t*13+i*5)),x=F.x+i*17*k*s,W=r*s*(i?.62:1),sway=Math.sin(t*5+i*1.7+q*.6)*9*s;
   c.fillStyle=col;c.beginPath();c.moveTo(x-W,F.y+4*s);c.bezierCurveTo(x-W*1.15,F.y-H*.42,x+sway-W*.3,F.y-H*.62,x+sway,F.y-H);c.bezierCurveTo(x+sway+W*.35,F.y-H*.6,x+W*1.15,F.y-H*.4,x+W,F.y+4*s);c.closePath();c.fill()}});
 },
 ink(c,w,h,t,L){const F=camp(w,h,L),u=L.u;                    /* sparks go up and stay as stars */
  for(let i=0;i<46;i++){const r=seeded(i*77+5);r();const a=r(),b=r(),d=r(),T=5+d*4,k=((t-2.4+a*T)%T)/T;if(t<2.4+a*2)continue;
   const x=F.x+(b-.5)*50*F.s+Math.sin(k*7+a*9)*26*F.s*(1+k)+(b-.5)*k*w*.5,y=F.y-70*F.s-out(k)*(F.y-70*F.s-h*(.05+d*.25));
   c.globalAlpha=(k<.08?k/.08:1-part(k,.75,1))*.95;c.fillStyle=k<.45?'#ffb36b':'#fff0d6';c.beginPath();c.arc(x,y,mix(3.4,1.9,k)*u,0,TAU);c.fill()}c.globalAlpha=1;
  if(t>3){c.save();c.translate((((t-3)*.035)%1.5)*w*1.05-w*.1,h*.17+Math.sin(t*.5)*h*.02);c.scale(.2*u,.2*u);DriftDragon.draw(c,t,{body:'#0b1a34',near:'#4a80ba',far:'#23497a',line:'#f0a56c'});c.restore()}
  pencil(c,distant(w,h,L),smooth(part(t,1,4)),'#f0a56c99',2.4*u,.5)}};

return {load,scenes:[portrait,data,street,paintings,mountain,dragon,art,fire],clamp,mix,part,smooth};
})();
