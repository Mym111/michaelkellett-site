/* Tile style previews: a switcher (only on preview links or with ?style=) and the Ridge layout. */
(()=>{
const STYLES=[['','Current'],['editorial','Editorial'],['ridge','Ridge'],['notebook','Notebook']];
const root=document.documentElement,bento=document.querySelector('.bento');
const param=new URLSearchParams(location.search).get('style');
const onPreview=!/(^|\.)michaelkellett\.com$/.test(location.hostname);
if(!(onPreview||param!==null))return;

/* ---------- switcher ---------- */
const nav=document.createElement('nav');nav.className='stylesw';nav.setAttribute('aria-label','Preview tile styles');
nav.innerHTML='<span>Tile style</span>'+STYLES.map(([k,l])=>`<button type="button" data-k="${k}">${l}</button>`).join('');
document.body.appendChild(nav);
const mark=()=>nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String((root.dataset.style||'')===b.dataset.k)));
nav.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;set(b.dataset.k)});
function set(k){
 if(k)root.dataset.style=k;else delete root.dataset.style;
 const u=new URL(location.href);if(k)u.searchParams.set('style',k);else u.searchParams.delete('style');history.replaceState(null,'',u);
 mark();ridge();
}
mark();

/* ---------- Ridge: one climbing line per row of tiles ---------- */
const NS='http://www.w3.org/2000/svg';
const BASE=[360,338,346,312,322,288,300,262,274,236,246,222].map(v=>(v-222)/138); /* the painting's ridge, 0 = peak */
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let svg=null,io=null,rows=[];
function clear(){
 if(svg){svg.remove();svg=null}if(io){io.disconnect();io=null}
 bento.querySelectorAll(':scope>.t').forEach(t=>{t.style.clipPath='';t.style.removeProperty('--rh')});rows=[];
}
function ridge(){
 clear();
 if(root.dataset.style!=='ridge')return;
 const RH=innerWidth<600?34:64;
 const tiles=[...bento.querySelectorAll(':scope>.t')].filter(t=>t.offsetParent);
 tiles.forEach(t=>t.style.setProperty('--rh',RH+'px'));
 const by=new Map();tiles.forEach(t=>{const k=Math.round(t.offsetTop);if(!by.has(k))by.set(k,[]);by.get(k).push(t)});
 svg=document.createElementNS(NS,'svg');svg.classList.add('ridgefx');svg.setAttribute('aria-hidden','true');
 svg.setAttribute('width',bento.clientWidth);svg.setAttribute('height',bento.scrollHeight);
 let ri=0;
 for(const [top,row] of [...by].sort((a,b)=>a[0]-b[0])){
  row.sort((a,b)=>a.offsetLeft-b.offsetLeft);
  const x0=row[0].offsetLeft,x1=row.at(-1).offsetLeft+row.at(-1).offsetWidth,w=Math.max(1,x1-x0);
  /* each row uses a slightly different slice of the ridge so rows don't look stamped */
  const sh=(ri*3)%4,src=BASE.map((v,i)=>BASE[Math.min(BASE.length-1,Math.max(0,i+((i%2)?sh%2:0)))]);
  const N=src.length-1,f=x=>{const u=Math.max(0,Math.min(N,(x-x0)/w*N)),i=Math.min(N-1,Math.floor(u)),r=u-i;return (src[i]+(src[i+1]-src[i])*r)*(RH-8)+4};
  const knots=src.map((_,i)=>x0+w*i/N);
  row.forEach(t=>{
   const a=t.offsetLeft,b=a+t.offsetWidth,pts=[[0,f(a)]];
   knots.forEach(x=>{if(x>a&&x<b)pts.push([x-a,f(x)])});pts.push([b-a,f(b)]);
   t.style.clipPath=`polygon(${pts.map(([x,y])=>`${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')},100% 100%,0 100%)`;
  });
  const g=document.createElementNS(NS,'g'),pl=document.createElementNS(NS,'polyline');
  const P=knots.map(x=>[x,top+f(x)]);
  pl.setAttribute('points',P.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' '));g.appendChild(pl);
  const dots=[];
  P.forEach(([x,y],i)=>{if(i===N||(i>0&&src[i]<src[i-1]&&src[i]<=src[i+1])){const c=document.createElementNS(NS,'circle');c.setAttribute('cx',x.toFixed(1));c.setAttribute('cy',y.toFixed(1));c.setAttribute('r',i===N?6:4.5);c.dataset.r=c.getAttribute('r');g.appendChild(c);dots.push([x,c])}});
  svg.appendChild(g);
  rows.push({g,pl,row,dots});ri++;
 }
 bento.appendChild(svg);
 rows.forEach(r=>{
  const len=r.pl.getTotalLength();
  if(still){r.g.classList.add('on');return}
  r.pl.style.strokeDasharray=len;r.pl.style.strokeDashoffset=len;
 });
 if(!still){
  svg.getBoundingClientRect();
  io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const r=rows.find(r=>r.row.includes(e.target));if(!r||r.g.classList.contains('on'))return;
   r.pl.style.strokeDashoffset=0;setTimeout(()=>r.g.classList.add('on'),900)}),{rootMargin:'0px 0px -10% 0px'});
  rows.forEach(r=>io.observe(r.row[0]));
 }
}
/* hovering a tile lights up the data points above it */
bento.addEventListener('pointerover',e=>{
 if(root.dataset.style!=='ridge')return;const t=e.target.closest('.bento>.t');
 rows.forEach(r=>r.dots.forEach(([x,c])=>{const hot=!!t&&r.row.includes(t)&&x>=t.offsetLeft-2&&x<=t.offsetLeft+t.offsetWidth+2;c.classList.toggle('hot',hot)}));
});
let q=0;const again=()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(root.dataset.style==='ridge')ridge()})};
let lastW=bento.clientWidth,lastH=bento.scrollHeight;
new ResizeObserver(()=>{const w=bento.clientWidth,h=bento.scrollHeight;if(Math.abs(w-lastW)>1||Math.abs(h-lastH)>40){lastW=w;lastH=h;again()}}).observe(bento);
if(document.fonts)document.fonts.ready.then(again);
ridge();
})();
