/* The story slide show.
   One set of pastel strokes makes every picture. A scene (scenes.js) paints a small flat picture; each stroke has a home in it,
   takes its colour from the picture under it and lies along the shapes it finds there, so moving pictures stay hand-made.
   Between scenes the same strokes fly from their old homes to their new ones. Drawn with WebGL 2; without it the flat pictures show.
   To check one scene: /story?scene=4. To hold it still at a moment: /story?scene=4&at=6. */
(()=>{
const {scenes,load,clamp,mix,smooth,part}=window.STORY,$=s=>document.querySelector(s),Q=new URLSearchParams(location.search);
const stage=$('#stage'),view=$('#paint'),inkC=$('#ink'),ink=inkC.getContext('2d'),slides=[...document.querySelectorAll('#words section')];
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,hold=Q.has('at')?parseFloat(Q.get('at')):null;
const root=document.documentElement,shut=()=>root.classList.contains('shut'),PAGE='#fffdf6',LAST=scenes.length-1,FLY=2.5,FADE=.7;
const gl=view.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const flat=gl?null:view.getContext('2d');
let L,dpr,N,cur=clamp((parseInt(Q.get('scene'))||1)-1,0,LAST),was=null,queue=0,p=1,rate=1,fresh=false,say=false,clock=0,began=0,left=0,ready=false;

/* ---------- strokes ---------- */
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec2 q;layout(location=1) in vec3 a;layout(location=2) in vec3 b;layout(location=3) in vec4 r;
uniform sampler2D tA,tB;uniform vec2 res,wind;uniform vec4 vA,vB;/* wide, pan, zoom, seconds */uniform float p,fly,time;uniform int from;
out vec2 uv;out vec3 col;out float grain;out float soft;
vec2 on(vec2 h,vec4 v){vec2 s=vec2(h.x*v.x-(v.x-1.)*v.y,h.y);return (s-.5)*v.z+.5;}
vec3 at(sampler2D t,vec2 h){return textureLod(t,h,0.).rgb;}
/* which way the shapes run at this spot, as a doubled angle so opposite directions agree */
vec2 lie(sampler2D t,vec2 h,float wide){vec2 e=vec2(3.2)/vec2(textureSize(t,0));const vec3 l=vec3(.35,.5,.15);
 float gx=dot(at(t,h+vec2(e.x,0))-at(t,h-vec2(e.x,0)),l),gy=dot(at(t,h+vec2(0,e.y))-at(t,h-vec2(0,e.y)),l);
 vec2 g=vec2(-gy,gx);vec2 d=vec2(g.x*g.x-g.y*g.y,2.*g.x*g.y);float m=length(g);
 float f=.5+.7*sin(h.x*5.*wide+1.)+.6*cos(h.y*6.);
 return (m>1e-4?d/m:vec2(0))*4.+vec2(cos(2.*f),sin(2.*f))*.22;}
void main(){
 float order=from==0?r.x:from==1?mix(b.x,r.x,.25):from==2?mix(1.-b.x,r.x,.25):from==3?mix(length(b.xy-.5)*1.3,r.x,.3):from==4?mix(1.-length(b.xy-.5)*1.3,r.x,.3):from==5?mix(b.y,r.x,.3):mix(1.-b.y,r.x,.3);
 float k=clamp((p*1.85-clamp(order,0.,1.)*.85),0.,1.);k=k*k*(3.-2.*k);
 vec2 A=on(a.xy,vA),B=on(b.xy,vB);
 vec3 cA=k<1.?at(tA,a.xy):vec3(0),cB=k>0.?at(tB,b.xy):vec3(0);col=mix(cA,cB,smoothstep(.15,.85,k));
 vec2 d=vec2(0);if(k<1.)d+=lie(tA,a.xy,vA.x)*(1.-k);if(k>0.)d+=lie(tB,b.xy,vB.x)*k;
 float mid=sin(3.14159*k),ang=.5*atan(d.y,d.x)+(r.y-.5)*.5+mid*(r.z-.5)*7.*fly;
 vec2 P=mix(A,B,k);
 float th=P.x*7.+P.y*5.+r.w*1.5+k*3.;P+=mid*fly*(wind+.16*vec2(cos(th),sin(th*1.3))*(.4+r.z));
 float beat=floor(time*7.+r.w*7.);P+=(fract(sin(vec2(beat*12.99+r.x*78.2,beat*39.3+r.y*11.1))*43758.5)-.5)*1.1/res;
 float s=mix(a.z,b.z,k)*(1.+mid*.35*fly);
 vec2 o=q*vec2(1.45+r.z*.5,.62)*s;o.y+=(q.x*q.x-.5)*s*(r.w-.5)*.5;
 o=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*o;
 vec2 px=P*res+o;gl_Position=vec4(px/res*2.-1.,0,1);gl_Position.y*=-1.;
 uv=q;grain=r.x;soft=clamp(1.6/s,.05,.5);
 col*=1.+(r.y-.5)*.13;col+=(r.z-.5)*.022;}`;
const FS=`#version 300 es
precision mediump float;
in vec2 uv;in vec3 col;in float grain;in float soft;uniform sampler2D tooth;out vec4 o;
void main(){
 float n=texture(tooth,gl_FragCoord.xy/256.).r,m=texture(tooth,uv*vec2(.12,.3)+grain*7.).r;
 vec2 e=abs(uv);float d=max(length(vec2(max(e.x-.55,0.)/.45,e.y*.98)),e.y);
 float a=1.-smoothstep(1.-soft-.16,1.,d+(m-.5)*.5);
 a*=smoothstep(.02,.4,n+.62-e.x*.34);if(a<.02)discard;
 vec3 c=col*(.955+.09*m);o=vec4(c*a,a);}`;
/* the real picture, let through as the strokes settle */
const VQ=`#version 300 es
layout(location=0) in vec2 q;uniform vec4 v;out vec2 uv,scr;void main(){scr=q*.5+.5;vec2 s=(scr-.5)/v.z+.5;uv=vec2((s.x+(v.x-1.)*v.y)/v.x,s.y);gl_Position=vec4(q.x,-q.y,0,1);}`;
const FQ=`#version 300 es
precision mediump float;in vec2 uv,scr;uniform sampler2D t,tooth;uniform float k,alpha;uniform int read;uniform vec2 res;out vec4 o;
void main(){float n=texture(tooth,scr*res/900.).r*.55+texture(tooth,scr*res/300.).r*.3+texture(tooth,scr*res/90.).r*.15;
 float w=read==1?uv.x*.8+n*.2:n;float a=smoothstep(w-.005,w+.13,k*1.14)*alpha;o=vec4(texture(t,uv).rgb*a,a);}`;
let prog,pq,U,Uq,vao,vaoq,tooth,bufs=[],texs=[],R4;
const small=[0,1].map(()=>{const c=document.createElement('canvas');return c.getContext('2d',{alpha:false})});
function build(vs,fs){const g=gl.createProgram();[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].forEach(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(g,h)});
 gl.linkProgram(g);const u={};for(let i=0,n=gl.getProgramParameter(g,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(g,i).name;u[a]=gl.getUniformLocation(g,a)}return [g,u]}
function texture(src,wrap=gl.CLAMP_TO_EDGE,mip){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t}
function paper(){                                             /* the tooth of the paper: soft noise that repeats */
 const S=256,f=new Float32Array(S*S);let r=5;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
 for(const [n,a] of [[32,.3],[96,.4],[256,.5]]){const g=Array.from({length:n*n},rnd);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const X=x*n/S,Y=y*n/S,i=X|0,j=Y|0,u=X-i,v=Y-j,at=(i,j)=>g[(j%n)*n+i%n];f[y*S+x]+=a*mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)}}
 let lo=9,hi=0;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v)}const d=new ImageData(S,S);f.forEach((v,i)=>{d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=(v-lo)/(hi-lo)*255;d.data[i*4+3]=255});
 const c=document.createElement('canvas');c.width=c.height=S;c.getContext('2d').putImageData(d,0,0);return c}

const wide=s=>s.wide?s.wide(L):1;
function paintInto(c,s,t,max){const W=wide(s),k=max/Math.max(L.W,L.H),w=Math.round(L.W*W*k),h=Math.round(L.H*k);
 if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';s.paint(c,w,h,t,L);return c.canvas}

/* A place along a path that visits near neighbours one after another, so strokes that sit together travel together */
function hilbert(x,y){let d=0,n=64,X=clamp(x)*63|0,Y=clamp(y)*63|0;for(let s=n/2;s>=1;s/=2){const rx=(X&s)>0?1:0,ry=(Y&s)>0?1:0;d+=s*s*((3*rx)^ry);if(!ry){if(rx){X=s-1-(X&(s-1));Y=s-1-(Y&(s-1))}else{X&=s-1;Y&=s-1}const t=X;X=Y;Y=t}else{X&=s-1;Y&=s-1}}return d+Math.random()*2}
/* Give every stroke a home: a third cover the page evenly, the rest crowd in where there is something to see */
function homes(s){
 const out=new Float32Array(N*3),W=wide(s),nb=Math.floor(N*.34),nd=N-nb,area=L.W*W*L.H;
 const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),keys=s.keys;let den,w,h;
 for(const t of keys){paintInto(c,s,t,300);w=c.canvas.width;h=c.canvas.height;const d=c.getImageData(0,0,w,h).data,l=new Float32Array(w*h);for(let i=0;i<l.length;i++)l[i]=d[i*4]*.35+d[i*4+1]*.5+d[i*4+2]*.15;
  den=den||new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,g=Math.hypot(l[i+1]-l[i-1],l[i+w]-l[i-w]);den[i]=Math.max(den[i],Math.min(70,g))}}
 const soft=new Float32Array(w*h),tmp=new Float32Array(w*h);                                  /* spread it out a little */
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=0,n=0;for(let k=-3;k<=3;k++)if(x+k>=0&&x+k<w){a+=den[y*w+x+k];n++}tmp[y*w+x]=a/n}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=0,n=0;for(let k=-3;k<=3;k++)if(y+k>=0&&y+k<h){a+=tmp[(y+k)*w+x];n++}soft[y*w+x]=2.2+a/n}
 let sum=0;const cdf=new Float32Array(w*h);for(let i=0;i<cdf.length;i++)cdf[i]=sum+=soft[i];
 const list=[[],[]],cell=Math.sqrt(area/nb),cols=Math.max(1,Math.round(L.W*W/cell)),rows=Math.ceil(nb/cols);
 for(let i=0;i<nb;i++){const x=((i%cols)+Math.random())/cols*1.04-.02,y=((i/cols|0)+Math.random())/rows*1.04-.02;list[0].push([x,y,cell*1.02])}
 for(let i=0;i<nd;i++){const v=(i+Math.random())/nd*sum;let a=0,b=cdf.length-1;while(a<b){const m=(a+b)>>1;cdf[m]<v?a=m+1:b=m}
  const gap=Math.sqrt(area/(w*h)/(nd*soft[a]/sum));list[1].push([((a%w)+Math.random())/w,((a/w|0)+Math.random())/h,clamp(gap*.86,2.1,cell)])}
 let o=0;list.forEach((l,k)=>{const at=k?nb:0;l.forEach(e=>e[3]=hilbert(e[0],e[1]));l.sort((a,b)=>a[3]-b[3]);l.forEach((e,i)=>{const j=(at+shuffle[k][i])*3;out[j]=e[0];out[j+1]=e[1];out[j+2]=e[2]});o+=l.length});
 return out}
let shuffle;const mixed=n=>{const a=Uint32Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- size ---------- */
let sets=[],sharps=[];
function size(){
 const W=stage.clientWidth,H=stage.clientHeight;L={W,H,tall:H>W*1.05,u:Math.min(W/1440*(H>W*1.05?2.3:1),H/860)};
 L.u=clamp(L.u,.42,2);dpr=Math.min(devicePixelRatio||1,1.5);
 view.width=Math.round(W*(gl?dpr:1));view.height=Math.round(H*(gl?dpr:1));const di=Math.min(devicePixelRatio||1,2);inkC.width=Math.round(W*di);inkC.height=Math.round(H*di);L.di=di;
 if(!gl)return;
 N=parseInt(Q.get('n'))||Math.round(clamp(W*H/44,15000,34000));const nb=Math.floor(N*.34);shuffle=[mixed(nb),mixed(N-nb)];sets=[];
 sharps.forEach(t=>t&&gl.deleteTexture(t));sharps=[];
 const r=new Float32Array(N*4);for(let i=0;i<r.length;i++)r[i]=Math.random();
 gl.bindBuffer(gl.ARRAY_BUFFER,R4);gl.bufferData(gl.ARRAY_BUFFER,r,gl.STATIC_DRAW);draws=N;
}
const set=i=>sets[i]||(sets[i]=homes(scenes[i]));
function sharp(i){const s=scenes[i];if(!s.sharp)return null;if(!sharps[i]){const c=document.createElement('canvas').getContext('2d',{alpha:false});c.imageSmoothingQuality='high';paintInto(c,s,0,Math.min(2400,Math.max(L.W,L.H)*dpr));sharps[i]=texture(c.canvas)}return sharps[i]}
function give(slot,data){gl.bindBuffer(gl.ARRAY_BUFFER,bufs[slot]);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)}
function show(slot,i,t){gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,texs[slot]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paintInto(small[slot],scenes[i],t,760))}

/* ---------- each frame ---------- */
let draws=0,held=[null,null],slow=0,frames=0,lastT=0,raf=0;
const zoom=t=>still?1:1+.035*(1-Math.exp(-Math.max(0,t)/7));
const cam=(i,t)=>[wide(scenes[i]),scenes[i].pan?scenes[i].pan(t,L):0,zoom(t),t];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function frame(now){
 raf=requestAnimationFrame(frame);let dt=(now-lastT)/1000;lastT=now;if(dt>.5)dt=.016;
 if(!still&&p>=1&&frames<90&&!Q.has('n')&&gl){frames++;slow+=dt;if(frames===45&&slow/45>.03){draws=Math.round(N*.62);if(dpr>1){dpr=1;view.width=L.W;view.height=L.H}}}
 dt=Math.min(dt,.05);clock+=dt;
 if(p<1){p=Math.min(1,p+dt*rate/(still?FADE:FLY));if(fresh&&p>.5)stage.classList.remove('blank');if(say&&p>.55){say=false;words();if(byKey&&cur===LAST)slides[LAST].querySelector('a').focus({preventScroll:true,focusVisible:false})}if(p>=1){was=null;fresh=false;rate=1;if(queue){const q=queue;queue=0;go(cur+q)}}}
 render();
}
function render(){
 const s=scenes[cur],t=hold!=null?hold:still?s.rest:clock-began,tA=was==null?0:left;
 if(gl)strokes(s,t,tA);else plain(s,t);
 /* pencil */
 ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,inkC.width,inkC.height);
 const pen=(i,t,a)=>{if(!scenes[i].ink||a<=0)return;const z=zoom(t),D=L.di;ink.save();inkC.style.opacity=a;ink.setTransform(D*z,0,0,D*z,(1-z)*L.W*D/2,(1-z)*L.H*D/2);scenes[i].ink(ink,L.W,L.H,t,L);ink.restore()};
 const out=still?1-p*2:1-p*4;if(was!=null&&out>0)pen(was,tA,out);else pen(cur,t,was==null||hold!=null?1:clamp(still?p*2-1:(p-.25)*4));
}
function strokes(s,t,tA){
 const A=was==null?cur:was,a=scenes[A];
 if(held[1]!==cur||!s.still||p<1){if(!(s.still&&held[1]===cur)){show(1,cur,s.still?0:t);held[1]=cur}}
 if(was!=null&&held[0]!==was){show(0,was,scenes[was].still?0:tA);held[0]=was}
 gl.viewport(0,0,view.width,view.height);const c0=rgb(fresh&&p<1?PAGE:a.paper),c1=rgb(s.paper),e=smooth(p);gl.clearColor(...c0.map((v,i)=>mix(v,c1[i],e)),1);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const vA=cam(A,was==null?t:tA),vB=cam(cur,t);
 gl.useProgram(prog);gl.uniform1i(U.tA,was==null?1:0);gl.uniform1i(U.tB,1);gl.uniform1i(U.tooth,2);gl.uniform2f(U.res,L.W,L.H);
 gl.uniform4f(U.vA,...vA);gl.uniform4f(U.vB,...vB);gl.uniform1f(U.p,still?1:p);gl.uniform1f(U.fly,s.fly);gl.uniform2f(U.wind,...s.wind);gl.uniform1f(U.time,still?0:clock%1000);
 gl.uniform1i(U.from,{left:1,right:2,in:3,out:4,down:5,up:6}[s.from]||0);
 gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,draws);
 const through=(i,k,al,v)=>{const x=sharp(i);if(!x||k<=0||al<=0)return;gl.useProgram(pq);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(Uq.t,3);gl.uniform1i(Uq.tooth,2);gl.uniform4f(Uq.v,...v);gl.uniform2f(Uq.res,L.W,L.H);
  gl.uniform1f(Uq.k,k);gl.uniform1f(Uq.alpha,al);gl.uniform1i(Uq.read,scenes[i].reveal==='read'?1:0);gl.bindVertexArray(vaoq);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
 if(was!=null&&!still&&a.sharp)through(was,part(tA,...a.sharp),1-p*5,vA);
 if(s.sharp)through(cur,part(t,...s.sharp),1,vB);
}
function plain(s,t){const w=view.width,h=view.height,v=cam(cur,t),z=v[2];flat.globalAlpha=1;flat.fillStyle=s.paper;flat.fillRect(0,0,w,h);
 const one=(i,t,a)=>{const c=paintInto(small[i===cur?1:0],scenes[i],t,1000),W=wide(scenes[i])*w,x=-(W-w)*(scenes[i].pan?scenes[i].pan(t,L):0);flat.globalAlpha=a;flat.drawImage(c,x-(z-1)*w/2,-(z-1)*h/2,W*z,h*z)};
 if(was!=null)one(was,left,1);one(cur,t,was==null?1:smooth(p))}

/* ---------- moving on ---------- */
function words(){
 slides.forEach((e,i)=>{e.classList.toggle('on',i===cur);e.inert=i!==cur});
 const s=scenes[cur];stage.classList.toggle('paper',!!s.light);stage.classList.toggle('shade',!!s.shade);stage.classList.toggle('left',s.shade==='left');stage.classList.toggle('end',cur===LAST);
 $('#count').textContent=`${cur+1} / ${LAST+1}`;$('#back').disabled=!cur;$('#next').disabled=cur===LAST;
 document.querySelector('meta[name=theme-color]').content=s.paper;
}
function go(i){
 if(!ready||shut()||i<0||i>LAST||i===cur)return;
 if(p<1){queue=clamp(i-cur,-1,1);rate=5;return}                 /* already moving: hurry, then carry on */
 was=cur;left=hold!=null?hold:still?scenes[cur].rest:clock-began;cur=i;began=clock;p=0;
 if(gl){give(0,set(was));give(1,set(cur));held[0]=null;held[1]=null;if(still){give(0,set(cur))}}
 slides[was].classList.remove('on');slides[was].inert=true;say=true;$('#live').textContent=[...slides[cur].querySelectorAll('h1,h2,p:not(.mail)')].map(e=>e.textContent).join('. ');
 if(gl)later(()=>{[cur+1,cur-1].forEach(j=>{if(scenes[j]){set(j);sharp(j)}})});
}
const later=f=>setTimeout(()=>window.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):f(),FLY*1000+300);
const step=d=>go(cur+d);
let byKey=false;                                              /* the Next button goes away on the last slide: hand its focus on */
$('#next').addEventListener('click',e=>{byKey=e.detail===0;step(1)});
$('#back').addEventListener('click',()=>step(-1));
let down=null,swiped=0;
stage.addEventListener('pointerdown',e=>{down=e.isPrimary?{x:e.clientX,y:e.clientY}:null});
stage.addEventListener('pointerup',e=>{if(!down)return;const x=e.clientX-down.x,y=e.clientY-down.y;down=null;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.3){swiped=performance.now();step(x<0?1:-1)}});
stage.addEventListener('pointercancel',()=>down=null);
stage.addEventListener('click',e=>{if(performance.now()-swiped<400){e.preventDefault();return}if(e.target.closest('a,button')||String(getSelection()))return;step(1)});
stage.addEventListener('dragstart',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;const on=e.target.closest&&e.target.closest('a,button');
 if(e.key==='ArrowRight'||e.key==='PageDown'||(!on&&(e.key===' '||e.key==='Enter')))step(1);else if(e.key==='ArrowLeft'||e.key==='PageUp')step(-1);else if(e.key==='Escape')$('#leave').click();else return;e.preventDefault()});

/* ---------- the sketchbook: the page is the window, and the cover is the same size, hinged on its left edge ----------
   'shut' on <html> closes it (story.css moves it). It starts shut, set in the page's head, unless motion is turned off. */
let leaving=false;
/* On the home page's own copy (open.js) the book starts and ends as the little one lying there: same middle, size and tilt. */
const desk=root.classList.contains('desk')?parent.storyDesk:null,book=$('#book'),tf=(x,y,a,w,h,s)=>`translate(${x}px,${y}px) rotate(${a}deg) scale(${w},${h}) translate(${s}px,0px)`;
function lying(){const o=desk.place(),W=root.clientWidth,H=root.clientHeight,m=Math.min(W,H)*.016;return tf(o.x-W/2,o.y-H/2,o.a,o.w/(W+m),o.h/(H+2*m),-m/2)}
const lifted=()=>{const k=innerHeight>innerWidth?.72:.62;return tf(0,0,0,k,k,0)};
const after=f=>requestAnimationFrame(()=>requestAnimationFrame(f));
function putBack(){
 if(leaving)return true;if(!ready)return false;
 leaving=true;root.classList.add('closing','shut');book.style.transform=lifted();
 setTimeout(()=>{desk.closing();book.style.transition='transform .85s cubic-bezier(.5,0,.25,1)';book.style.transform=lying()},1300);
 setTimeout(()=>{cancelAnimationFrame(raf);desk.done()},2190);return true;
}
if(desk){window.closeStory=putBack;document.querySelectorAll('a[href]:not(#leave):not(#close)').forEach(a=>a.target='_top')}
function leave(href){
 if(desk){putBack();return}
 if(leaving)return;if(still||!ready||hold!=null){location.href=href;return}
 leaving=true;root.classList.add('closing');$('#cover').offsetWidth;root.classList.add('shut');
 setTimeout(()=>location.href=href,1750);
}
[$('#leave'),$('#close')].forEach(a=>a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;e.preventDefault();leave(a.href)}));
addEventListener('pageshow',e=>{if(e.persisted&&leaving)location.reload()});   /* came back to a closed book: open it again */
addEventListener('popstate',()=>{if(!/story/.test(location.pathname))location.reload()});       /* Back to the home page the book was opened from */

/* ---------- start ---------- */
let timer=0;
function begin(){
 size();held=[null,null];
 if(gl){
  /* the strokes blow in from outside and settle into the first picture */
  const home=set(cur),far=home.slice();for(let i=0;i<N;i++){const a=Math.random()*6.283,d=.75+Math.random()*.5;far[i*3]=.5+Math.cos(a)*d;far[i*3+1]=.5+Math.sin(a)*d}
  give(1,home);give(0,far);if(!still&&hold==null){p=0;fresh=true}
 }
}
addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(!ready)return;const W=stage.clientWidth,H=stage.clientHeight;if(W===L.W&&Math.abs(H-L.H)<2)return;
 size();was=null;p=1;queue=0;if(say){say=false;words()}held=[null,null];if(gl){give(0,set(cur));give(1,set(cur))}},160)});
view.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});
words();
Promise.all([load(),shut()&&Promise.all([...document.querySelectorAll('.front img')].map(i=>i.decode().catch(()=>{}))),document.fonts?Promise.all(['Reenie Beanie','Young Serif'].map(f=>document.fonts.load(`40px "${f}"`))).catch(()=>{}):0]).then(()=>{
 if(gl){
  [prog,U]=build(VS,FS);[pq,Uq]=build(VQ,FQ);R4=gl.createBuffer();bufs=[gl.createBuffer(),gl.createBuffer()];
  const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  vaoq=gl.createVertexArray();gl.bindVertexArray(vaoq);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  [[1,bufs[0],3],[2,bufs[1],3],[3,R4,4]].forEach(([i,b,n])=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(i,1)});
  gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE2);tooth=texture(paper(),gl.REPEAT);gl.activeTexture(gl.TEXTURE0);texs=[texture(),texture()];
 }
 begin();
 const play=()=>{ready=true;began=clock;lastT=performance.now();stage.dataset.ready='1';raf=requestAnimationFrame(frame);
  if(gl)setTimeout(()=>{if(scenes[cur+1]){set(cur+1);sharp(cur+1)}},3200)};
 if(!shut()){stage.classList.remove('blank');play();return}
 render();                                                    /* an empty page, waiting under the cover */
 if(!fresh)stage.classList.remove('blank');
 const open=()=>{root.classList.remove('shut');book.style.transform='';setTimeout(play,650)};
 if(!desk){setTimeout(open,Math.max(60,1000-performance.now()));return}
 desk.ready(()=>{                                             /* picked up: lie where the little book lies, rise, open */
  if(stage.clientWidth!==L.W||stage.clientHeight!==L.H){begin();render()}
  book.style.transition='none';book.style.transform=lying();
  after(()=>{desk.up();book.style.transition='transform .95s cubic-bezier(.45,0,.2,1)';book.offsetWidth;book.style.transform=lifted();setTimeout(()=>{book.style.transition='';open()},1080)});
 });
}).catch(e=>{console.error(e);if(desk)desk.fail();else location.replace('/')});
})();
