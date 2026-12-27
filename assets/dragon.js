/* A dragon made of dice odds, a sibling to Ascending Ridge.
   Back:  the odds of every total on three dice (3 to 18). The rare totals are the tail and the shoulder.
   Wings: the odds of every total on two dice (2 to 12). Seven is the longest finger of each wing.
   Scales: real rolls. There are 216 ways three dice can land, so 216 rolls about fill the outline.
   Usage: <div class="dragon"></div> inside a figure; optional [data-roll] button and [data-say] text in the same figure. */
(()=>{
const D3=[1,3,6,10,15,21,25,27,27,25,21,15,10,6,3,1];      /* ways out of 216 */
const D2=[6,5,4,3,2,1];                                      /* ways out of 36 for 7,8..12 and, mirrored, 7,6..2 */
const BASE=412,U=4.9,X0=104,DX=21.4,X=i=>X0+i*DX,Y=i=>BASE-D3[i]*U;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const f=n=>n.toFixed(1);
let uid=0;
/* smooth curve through points (Catmull-Rom) */
const curve=p=>{let d='';for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;
 d+=`C${f(b[0]+(c[0]-a[0])/6)} ${f(b[1]+(c[1]-a[1])/6)} ${f(c[0]-(e[0]-b[0])/6)} ${f(c[1]-(e[1]-b[1])/6)} ${f(c[0])} ${f(c[1])}`}return d};
const back=D3.map((_,i)=>[X(i),Y(i)]);
/* a wing: one finger per dice total, length in proportion to its odds, skin scalloped between the tips */
function wing(rx,ry,a0,step,unit){
 const tips=D2.map((n,i)=>{const a=(a0+step*i)*Math.PI/180;return [rx+Math.cos(a)*n*unit,ry-Math.sin(a)*n*unit]});
 let skin=`M${f(rx)} ${f(ry)}L${f(tips[0][0])} ${f(tips[0][1])}`;
 for(let i=1;i<tips.length;i++){const a=tips[i-1],b=tips[i],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
  skin+=`Q${f(mx+(rx-mx)*.3)} ${f(my+(ry-my)*.3)} ${f(b[0])} ${f(b[1])}`}
 return {skin:skin+'Z',bones:tips.map(t=>`M${f(rx)} ${f(ry)}L${f(t[0])} ${f(t[1])}`).join(''),tips};
}
function svg(id){
 const near=wing(322,322,106,14,39),far=wing(346,326,66,-13,33);
 let r=11;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
 let stars='';for(let i=0;i<44;i++)stars+=`<circle cx="${f(rnd()*640)}" cy="${f(rnd()*230)}" r="${f(.6+rnd()*1.2)}" style="animation-delay:${f(rnd()*3)}s"/>`;
 const spikes=back.map(([x,y],i)=>{const a=back[i-1]||[x-DX,y+4],b=back[i+1]||[x+DX,y+4];const h=15+D3[i]*.5;
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L;
  return `M${f(x-tx*6)} ${f(y-ty*6+1)}L${f(x+ty*h-tx*5)} ${f(y-tx*h-ty*5)}L${f(x+tx*6)} ${f(y+ty*6+1)}Z`}).join('');
 const nape='C438 402 449 392 454 374C462 346 446 326 448 298C450 262 462 234 488 218';
 const body=`M${X(0)} ${f(Y(0))}${curve(back).slice(0)}${nape}L506 254C498 274 504 296 516 322C532 352 538 384 526 410L640 416V480H0V424C40 420 80 414 ${X(0)} ${f(Y(0))}Z`;
 const tail='M118 410C84 414 48 420 34 392C22 366 40 344 60 350L58 340L82 352L62 368L62 358C48 356 42 370 50 384C62 404 88 402 118 396Z';
 const head='M484 224C486 212 492 204 500 200C486 194 466 184 450 158C470 174 488 180 506 188C494 178 482 162 478 140C492 160 508 174 524 186C532 184 540 186 546 192C556 197 564 200 574 200C582 199 590 204 594 212C596 218 594 223 590 225C576 227 562 227 548 231C562 234 574 233 586 232C586 238 580 243 572 244C558 246 546 247 534 252L528 262L520 252L510 264L504 254C494 250 484 238 484 224Z';
 return `<svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A dragon resting like a mountain range at dusk. The curve of its back is a chart of the odds of every total on three dice, and the fingers of its wings show the odds on two dice.">
 <defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1730"/><stop offset=".5" stop-color="#27406a"/><stop offset=".78" stop-color="#a4603c"/><stop offset="1" stop-color="#d08a5c"/></linearGradient>
 <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4379b4"/><stop offset="1" stop-color="#1c4273"/></linearGradient>
 <clipPath id="${id}c"><path d="M${X(0)-14} ${BASE+1}V60H${X(15)+14}V${BASE+1}Z"/></clipPath></defs>
 <rect width="640" height="480" fill="url(#${id}s)"/><g class="dst" fill="#fff">${stars}</g>
 <path d="M118 82A34 34 0 1 0 152 128A30 30 0 1 1 118 82Z" fill="#f6e6cf"/>
 <path d="M0 352C70 318 130 336 200 322S330 300 400 330S560 316 640 296V480H0Z" fill="#3a5a86" opacity=".75"/>
 <path d="M0 384C80 362 160 376 250 362S440 372 520 358S610 362 640 350V480H0Z" fill="#284a76"/>
 <g class="dwf"><path d="${far.skin}" fill="#1a3761"/><path d="${far.bones}" fill="none" stroke="#6f8fb8" stroke-opacity=".7" stroke-width="1.6"/></g>
 <path d="${tail}" fill="#0f2542"/><path d="${body}" fill="#0f2542"/><path d="${spikes}" fill="#0f2542"/>
 <g class="dsc" clip-path="url(#${id}c)" fill="none" stroke="#d9824c" stroke-width="1.5" stroke-linecap="round"></g>
 <g class="dwn"><path d="${near.skin}" fill="url(#${id}w)" fill-opacity=".96"/><path d="${near.bones}" fill="none" stroke="#e9b58f" stroke-width="2" stroke-linecap="round"/>${near.tips.map(t=>`<circle cx="${f(t[0])}" cy="${f(t[1])}" r="3.2" fill="#e9b58f"/>`).join('')}</g>
 <path d="${head}" fill="#0f2542"/>
 <path d="M${X(0)} ${f(Y(0))}${curve(back)}" fill="none" stroke="#e79a63" stroke-width="3" stroke-linecap="round"/>
 <path d="M${X(15)} ${f(Y(15))}${nape}" fill="none" stroke="#e79a63" stroke-width="2" stroke-opacity=".75" stroke-linecap="round"/>
 <path d="M500 200C486 194 466 184 450 158M524 186C508 174 492 160 478 140M524 186C532 184 540 186 546 192C556 197 564 200 574 200C582 199 590 204 594 212" fill="none" stroke="#e79a63" stroke-width="2" stroke-opacity=".75" stroke-linecap="round"/>
 <g class="ddt" fill="#0f2542" stroke="#e79a63" stroke-width="2.4">${back.map(([x,y])=>`<circle cx="${f(x)}" cy="${f(y)}" r="4"/>`).join('')}</g>
 <path class="dey" d="M524 208C529 202 537 202 542 207C536 211 530 211 524 208Z" fill="#ffc48f"/><circle cx="582" cy="209" r="1.8" fill="#e79a63"/>
 </svg>`}
function mount(el){
 const id='dr'+(++uid),fig=el.closest('figure')||el;el.innerHTML=svg(id);
 const sc=el.querySelector('.dsc'),dots=el.querySelectorAll('.ddt circle'),say=fig.querySelector('[data-say]'),btn=fig.querySelector('[data-roll]');
 const NS='http://www.w3.org/2000/svg',d=()=>1+Math.floor(Math.random()*6);
 let busy=0;
 function add(count){const i=d()+d()+d()-3,k=++count[i],x=X(i),y=BASE-(k-1)*U-1.5;
  const p=document.createElementNS(NS,'path');p.setAttribute('d',`M${f(x-8)} ${f(y-3)}Q${f(x)} ${f(y+3.6)} ${f(x+8)} ${f(y-3)}`);
  p.setAttribute('stroke-opacity',(.4+.5*Math.min(1,k/D3[i])).toFixed(2));sc.append(p);return i}
 const done=c=>{const m=Math.max(...c),t=c.map((v,i)=>v===m?i+3:0).filter(Boolean);
  if(say)say.textContent=`216 rolls of three dice. ${t.length>1?t.slice(0,-1).join(', ')+' and '+t[t.length-1]:t[0]} came up most.`;if(btn)btn.disabled=false;busy=0};
 function roll(){if(busy)return;busy=1;sc.replaceChildren();if(btn)btn.disabled=true;const c=D3.map(()=>0);let n=0;
  if(still){while(n++<216)add(c);return done(c)}
  let last=-1;const t0=performance.now();
  const step=()=>{const goal=Math.min(216,Math.ceil((performance.now()-t0)/5000*216)); /* five seconds, whatever the frame rate */
   for(;n<goal;n++){if(last>=0)dots[last].classList.remove('hit');last=add(c);dots[last].classList.add('hit')}
   if(say)say.textContent=`Rolling three dice: ${n} of 216`;
   if(n<216)requestAnimationFrame(step);else{dots[last].classList.remove('hit');done(c)}};step()}
 if(btn)btn.addEventListener('click',roll);
 if('IntersectionObserver' in window&&!still){const io=new IntersectionObserver(e=>{if(e[0].isIntersecting){io.disconnect();roll()}},{threshold:.4});io.observe(el)}else roll();
}
document.querySelectorAll('.dragon').forEach(mount);
})();
