/* Photo opening. Scroll position drives one number, p: 0 = portrait fills the screen, 1 = home page as usual.
   A stand-in print (.op-card) travels from the full screen to the small portrait on the introduction page and swaps with it on arrival. */
(()=>{
 const root=document.documentElement,SEEN='mk-opening-seen',SPOT='mk-opening-spot';
 const save=(st,k,v)=>{try{st.setItem(k,v)}catch(e){}};
 /* A reload after the opening has played shows the plain page, which is shorter: put the reader back where they were */
 if(window.opSpot!=null){scrollTo({top:window.opSpot,behavior:'instant'});addEventListener('load',()=>setTimeout(()=>{history.scrollRestoration='auto'},400))}
 if(!root.classList.contains('op'))return;
 const $=s=>document.querySelector(s),still=root.classList.contains('op-still');
 const card=$('.op-card'),ph=$('.op-ph'),img=ph.querySelector('img'),wall=$('.op-wall'),floor=$('.op-floor'),cap=$('.op-cap'),
  [ink,cream]=card.querySelectorAll('.op-hi'),go=$('.op-go'),book=$('.op-book'),home=$('.op-home'),track=$('.op-track'),bar=$('header.bar'),
  me=$('.snap'),mimg=me.querySelector('img'),hi=$('.k-mine'),cue=go.querySelector('span'),q=$('.op-q'),arrow=go.querySelector('svg'),tiles=[...document.querySelectorAll('.bento>.t')].filter(t=>!t.classList.contains('hi')),hiPage=$('.t.hi');
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,part=(p,a,b)=>clamp((p-a)/(b-a)),
  smooth=t=>t*t*(3-2*t),inOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,3);
 const IMG=1000; // px size the photo is laid out at before scaling
 let G,p=0,last=0,raf=0,landed=null;

 /* Untransformed box of an element inside the pinned page, plus the tilt of the tile it sits on */
 const box=el=>{let x=0,y=0,e=el;while(e&&e!==home){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}return{x,y,w:el.offsetWidth,h:el.offsetHeight}};
 const tilt=el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return Math.atan2(m.b,m.a)*180/Math.PI};

 /* A phone's address bar comes and goes: the photo covers the tallest screen, the words sit inside the shortest */
 const probe=document.body.appendChild(document.createElement('div'));probe.style.cssText='position:absolute;visibility:hidden;width:0;top:0';
 const unit=h=>{probe.style.height=h;const v=probe.offsetHeight;probe.style.height='0';return v||innerHeight};

 function measure(){
  const vw=root.clientWidth,sv=unit('100svh'),vh=still?sv:Math.max(innerHeight,unit('100lvh')),wide=vw>vh;
  const side=wide?Math.max(vh,vw*.58):Math.max(vw*1.42,vh*.82),pic=wide?{x:vw-side,y:0,s:side}:{x:vw/2-side*.5,y:0,s:side};
  const T=box(me),I=box(mimg),K=box(hi),hiTile=box($('.hi'));
  const pad=wide?Math.max(28,Math.min(vw*.06,(vw-1240)/2+16)):24;
  root.style.setProperty('--gx',pad+'px');root.style.setProperty('--gow',go.offsetWidth+'px');
  G={vw,vh,wide,pic,T,I:{x:I.x-T.x,y:I.y-T.y,w:I.w,h:I.h},K,hiTile,tm:tilt(me),th:tilt($('.hi')),
   run:track.offsetHeight-home.offsetHeight,
   hi0:{x:go.offsetLeft+cue.offsetLeft,y:go.offsetTop+cue.offsetTop+cue.offsetHeight,s:cue.offsetHeight/ink.offsetHeight},hi1:hi.offsetHeight/ink.offsetHeight,
   move:tiles.map((t,i)=>({t,b:box(t)})).filter(o=>o.b.y<innerHeight*1.25)};
 }

 const cover=(w,h)=>{const s=Math.max(w,h);return{x:(w-s)*.5,y:(h-s)*.35,s}};
 function draw(){
  const {vw,vh,pic,T,I,K,hiTile}=G,off=still?{left:0,top:0}:home.getBoundingClientRect();
  /* where a point on the tilted introduction page ends up on screen */
  const a=G.th*Math.PI/180,ox=hiTile.x+hiTile.w/2,oy=hiTile.y+hiTile.h/2;
  const at=(x,y)=>[ox+(x-ox)*Math.cos(a)-(y-oy)*Math.sin(a)+off.left,oy+(x-ox)*Math.sin(a)+(y-oy)*Math.cos(a)+off.top];
  const [tx,ty]=at(T.x+T.w/2,T.y+T.h/2);
  const e=inOut(part(p,.04,.96));
  /* print */
  const w=mix(vw,T.w,e),h=mix(vh,T.h,e),cx=mix(vw/2,tx,e),cy=mix(vh/2,ty,e),r=(G.th+G.tm)*e;
  const M=new DOMMatrix().translate(cx,cy).rotate(r).translate(-w/2,-h/2);
  card.style.width=w+'px';card.style.height=h+'px';if(!still)card.style.transform=M;
  const b={l:I.x*e,t:I.y*e,r:(T.w-I.x-I.w)*e,b:(T.h-I.y-I.h)*e};
  ph.style.inset=`${b.t}px ${b.r}px ${b.b}px ${b.l}px`;
  const pw=w-b.l-b.r,phh=h-b.t-b.b,c=cover(pw,phh),k=smooth(part(e,0,.7)),X=mix(pic.x,c.x,k),Y=mix(pic.y,c.y,k),S=mix(pic.s,c.s,k);
  img.style.transform=`translate(${X}px,${Y}px) scale(${S/IMG})`;
  /* wall to the left of the photo, darkness below it; both gone once the photo fills the print */
  const fade=S*.17,ww=Math.max(0,X+fade);wall.style.width=ww+'px';wall.style.setProperty('--fade',fade+'px');wall.style.opacity=X>0?1:clamp(ww/fade);
  const gap=G.wide?phh*.34:Math.max(0,phh-(Y+S))+S*.34;floor.style.height=gap+'px';floor.style.opacity=(G.wide?.6:1)*(1-part(e,.45,.8));
  cap.style.opacity=part(p,.86,.98);
  q.style.opacity=1-part(p,.06,.24);
  /* "Here's mine": ink on the page, cream where it is over the photo */
  const g=inOut(part(p,.24,.95)),s=mix(G.hi0.s,G.hi1,g),[fx,fy]=at(K.x,K.y+K.h);
  const gx=mix(G.hi0.x,fx,g),gy=mix(G.hi0.y,fy,g),H=new DOMMatrix().translate(gx,gy).rotate(G.th*g).scale(s).translate(0,-ink.offsetHeight),inv=still?new DOMMatrix():M.inverse();
  ink.style.transform=inv.multiply(H);cream.style.transform=new DOMMatrix().translate(-b.l,-b.t).multiply(inv).multiply(H);
  go.style.opacity=1-part(p,.02,.14);go.style.visibility=p>.14?'hidden':'';book.style.opacity=go.style.opacity;book.style.visibility=go.style.visibility;
  if(still)return;
  /* the introduction page rides in with "Here's mine"; the others land on the desk one after another */
  hiPage.style.translate=g<1?`${gx-fx}px ${gy-fy}px`:'';
  G.move.forEach((o,i)=>{const q=1-out(part(p,.3+i*.05,.86+i*.035)),d=o.b.x+o.b.w/2<vw*.5?-1:1;
   o.t.style.translate=q?`${d*q*vw*.06}px ${q*vh*.55}px`:'';o.t.style.rotate=q?`${d*q*7}deg`:''});
  const up=1-out(part(p,.55,.95));bar.style.translate=up?`0 ${-up*110}px`:'';
 }

 function state(){
  const done=p>=1;if(done===landed)return;
  root.classList.toggle('op-moving',!done);root.classList.toggle('op-landed',done&&landed===false);
  card.classList.toggle('gone',done);landed=done;if(done)save(localStorage,SEEN,'1');
 }
 const want=()=>scrollY>=G.run-1.5?1:clamp(scrollY/G.run);
 function tick(now){
  raf=0;const t=want(),dt=clamp(now-last,8,50);last=now;
  p=scrollY>G.run+innerHeight*.6?1:p+(t-p)*(1-Math.exp(-dt/70));
  if(Math.abs(t-p)<.0008)p=t;
  draw();state();
  if(p!==t)raf=requestAnimationFrame(tick);
 }
 const wake=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}};

 /* Getting past it: the arrow, a tab key, or any link to a section */
 let glide=0;const stop=()=>{cancelAnimationFrame(glide);glide=0};
 ['wheel','touchstart','keydown'].forEach(n=>addEventListener(n,stop,{passive:true}));
 function glideTo(y){stop();const a=scrollY,t0=performance.now(),ms=1700,f=n=>{const t=clamp((n-t0)/ms);scrollTo({top:mix(a,y,smooth(t)),behavior:'instant'});glide=t<1?requestAnimationFrame(f):0};glide=requestAnimationFrame(f)}
 /* the story ends on the home page: show the page itself then, not this opening again */
 book.addEventListener('click',()=>save(localStorage,SEEN,'1'));
 go.addEventListener('click',ev=>{ev.preventDefault();if(still)home.scrollIntoView();else glideTo(G.run)});

 measure();
 if(still){p=0;draw();save(localStorage,SEEN,'1');const re=()=>{measure();draw()};addEventListener('resize',re);document.fonts&&document.fonts.ready.then(re);return}
 const jump=el=>{scrollTo({top:G.run+box(el).y-(parseFloat(getComputedStyle(el).scrollMarginTop)||0),behavior:'instant'});p=1;draw();state()};
 document.addEventListener('click',ev=>{const a=ev.target.closest&&ev.target.closest('a[href^="#"]');if(!a||a===go||ev.defaultPrevented)return;
  const el=document.getElementById(a.getAttribute('href').slice(1));if(el){ev.preventDefault();history.pushState(null,'',a.getAttribute('href'));jump(el)}});
 home.addEventListener('focusin',()=>{if(p<1&&scrollY<G.run){scrollTo({top:G.run,behavior:'instant'});p=1;draw();state()}});
 addEventListener('pagehide',()=>save(sessionStorage,SPOT,Math.max(0,scrollY-G.run)));
 p=want();draw();state();
 addEventListener('scroll',wake,{passive:true});
 const again=()=>{measure();draw();state();wake()};let W=innerWidth,H=innerHeight;
 addEventListener('resize',()=>{if(innerWidth!==W||Math.abs(innerHeight-H)>140){W=innerWidth;H=innerHeight;G=null;again()}});
 addEventListener('load',again);document.fonts&&document.fonts.ready.then(again);
 new ResizeObserver(()=>{measure();wake()}).observe(home);
})();
