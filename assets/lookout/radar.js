/* Stratford radar: Environment Canada's rain and snow radar (GeoMet, layers RADAR_1KM_RRAI and RADAR_1KM_RSNO) over a small map
   in Lookout's colours. A new image comes every six minutes; this plays the last hour and a half, then rests on the newest one.
   Radar.start(place,{cold}) puts it in an element and returns a function that takes it away. Lake shapes: Natural Earth (public domain). */
window.Radar=(()=>{
const W=960,H=540,BOX='-9317052,5198360,-8712252,5538560',KM=.458,HOME=[480,270],GEO='https://geo.weather.gc.ca/geomet?SERVICE=WMS&VERSION=1.3.0';   /* KM: ground kilometres in one map unit */
const LAKES='M931.9 133.2L921.7 139.3L918.1 140.1L903.7 136.8L899.2 136.6L888.1 141.1L863.3 146.1L855.4 149.4L851.3 150.1L838.2 148.8L833.8 150.1L822.5 157.6L818.8 158.6L812.7 158.8L809.1 162.2L805.8 168.8L794.2 176.2L780.2 189.6L769.9 196.6L764.3 202.7L750.8 201.1L746.6 202.1L739.9 213.7L732.6 216.2L728.9 218.2L725.6 220.9L723.4 224L720.6 239.8L709 258.9L697.4 271.8L692.8 279.8L693.2 289.1L698.9 296.4L707.4 301.4L724.9 307.6L733.6 309.2L751.3 308.2L759.9 309.1L767.4 312.9L771.5 313.9L778.5 308.9L789.2 304.4L799.2 297L815.9 294.2L819.5 292.5L831.6 290.4L854.3 281.3L873.4 277.9L884.8 272.3L939.4 263.9L966.4 267.8L980.1 265.6L980.2 123.8L957.1 126zM634.1 560L637.4 558.1L640.4 559.4L640.9 560.2L649.9 559.7L657.8 553L665.1 550.6L672.9 544.8L697.1 534.7L700.7 531.7L705.7 529.3L718.9 518.8L731 514.1L736.9 507.9L746.8 502.4L755.1 491.1L760.3 488.4L764.9 482.6L775.5 477.8L784.7 471.7L788.5 466.5L802.4 461.7L805.5 457.1L808.4 450.7L813 447.9L815.8 443.7L819.6 434.9L824.4 428.8L831.1 424.6L844.8 418.3L848.4 415.8L851.1 412.7L852.9 408.4L853.5 396.9L852.1 391.7L847.4 381.8L846.1 371.1L842.1 366.7L841.3 364.6L842.8 359.3L848.9 352.7L849.9 347.3L845 341L825.4 338.6L818 333.9L816.3 338.3L823.9 346.4L822.2 353L822.2 357.4L826.2 362.3L834.9 369L842.6 372.9L844.5 376.2L842.8 380.9L839.7 383.9L835.9 386.1L816.2 390.8L814.3 392.5L812.9 395.4L809.9 394.8L802.3 390L794 388.4L764.8 390.1L750.9 388.3L748.4 388.9L744.2 393.3L742.4 393.8L727.5 392.9L722.7 393.6L719.4 395.8L716.3 396.8L703.1 391.5L682.3 399.9L675.2 399.9L619.9 409.5L612.1 413.1L602.2 423.2L596.8 426.9L593.8 436.7L591.8 439.2L590 438.7L587.7 434.6L581.6 438.6L574.6 446.9L572.8 451.6L574.8 456.3L592.6 455.5L595 458.8L600.1 460.4L636.1 463.1L641.6 465.2L641.4 466L640.1 466.1L633.8 469.5L626.2 467.5L608.7 465.8L594.7 461.5L589.9 460.8L562.9 462.4L551.1 458L528.9 453L519.7 447.6L515.5 447L488.4 439.8L436 439.1L412.9 444L402.6 451L395.4 453.7L391.7 455.7L387.1 460L380.9 462.6L364.1 479.3L360.3 484L336.2 502.7L332.3 509.4L331.6 513.6L328.3 522.3L326.8 533.1L324.8 537.6L322 539.4L318.4 537.8L319.9 533.8L324.8 527.6L325.3 521.6L311.8 531.4L312.8 535.6L312.5 536.3L288.9 536.9L284.7 538.4L277.9 543L246.8 560zM828.3 347.4L828.4 344L837 342.8L844.2 345.6L845.7 347.6L845.1 350.7L836 365L833.1 364.4L826.2 357L826 355.5zM782.9 30.1L783.6 26.6L785.2 25.9L790.2 29.2L792.8 29.1L795.2 27.9L801.9 6.7L802.5 0.9L801.6 -2.6L791.7 -20.2L759 -20.2L758.9 -18L755 -13.7L750.9 -11L736.9 8.5L734.7 10.4L726 15L717.7 14.7L713.6 15.3L711.3 18.8L717.9 21L723.3 18.8L728.4 15.4L733.3 13.9L736.5 15L737.3 16.7L736.8 53.5L737.3 58.5L738.6 61.4L740.8 62.6L743.7 62.8L746.2 61.2L747.9 57.6L747.6 54L743.2 50.8L742.1 44L742.1 42.3L746.9 35.9L755.3 33.2L772.1 32.5zM595.8 -14.9L609.8 -13.3L618.5 -9.2L626.5 -3.8L634 -1L641.4 -4.9L647.8 -10.8L651 -14.9L652.4 -20L588.7 -20.1zM63.7 29.4L60.4 34.7L58.9 35.3L53.9 35.5L52.7 36.4L50.9 39.6L43.3 48.9L42.4 48.4L43.2 45.6L35.8 45.6L28.8 50.5L25 59.2L23.2 70.2L22.2 87.4L21.7 90.2L18.6 92.5L18 100.6L15.1 102.4L6.4 102.8L3.1 104.8L1 113.5L0 114.7L-7.1 113.1L-13.8 116.5L-20.2 115.2L-20.2 203.3L-11.5 206L-4.1 210.8L3.1 212.2L10.1 208.4L16.4 201.6L28.2 183.1L30.3 182.2L32.8 188.1L36.4 189L39.4 184.5L43.3 173.8L51.8 161.9L54.5 151.9L63.9 140.3L61.7 137.1L54.9 136.3L54.5 135.2L67.3 133.1L69.9 131.2L76 122L79 119.5L80.7 119L93.4 118.6L95.7 117.8L99.8 114.3L107.9 112.8L111 110.7L117.2 103.5L119.9 101.9L128.7 99L132.2 98.4L136.6 99.1L156.2 109.8L162.8 114.8L168.4 120.8L177.7 135.4L179.2 139.4L180.7 148L187 162.4L197.2 231.5L202.9 250.4L206.6 292.7L215.5 335L218.5 339.6L224.6 354L226 355.7L233.2 354.5L272.9 338.2L279.5 334.1L283 330.9L299 308.4L302.4 305.8L308.6 304.8L316.1 299.7L321.1 297.7L338.5 281.1L343.6 274.9L347.5 267.1L350.9 255.9L352.7 245.3L353.1 234.6L349 193.4L349.6 151.3L351.1 135.8L350.9 130.3L347.8 116.1L345.4 95.5L346.1 91.6L349 87.4L359.9 77.3L367.8 61.2L372.2 47.2L372.8 43.2L371.7 35.5L372.8 32.3L374.1 30.8L378.6 29.1L381.3 26L389.1 13L392.3 10.7L400.5 9.2L404.2 7.1L406 3.4L407.8 -6.4L409.6 -10.8L416.6 -20.1L67 -20.2L66.1 15.5zM121.7 523.4L128 518.8L132.3 517.7L150.1 520.9L163.1 525.4L189.1 525.4L198.2 522L215.3 522L222.4 518.6L227.3 508.6L228 503.4L227.4 498.1L226 493.1L224 489.2L225.3 487.3L226.5 480.7L225.5 479.1L222.8 479.5L217.6 483.5L213.9 478.5L207.6 476.7L195.2 477.3L193.4 476.1L186.1 467.4L186.1 465.3L187.3 463.8L192.4 461L187.6 456.1L189.5 452.1L188.7 449.6L186.2 446.1L188.4 439.4L188.4 436.4L184.7 436.1L177.5 433L175.1 431.3L164.2 440L159.9 441.1L155.6 443.4L155.7 448.5L158.7 453.5L162.8 456.6L162.1 459.1L161 460.1L156.9 460.8L149.1 464.1L147 466.1L143.8 476.1L143.5 480.8L145.9 489.2L142.3 503.1L139.6 506.7L134 511.8L126.6 513.4L115.5 517.9L108.5 525.5L100.7 535.3L97.1 543.8L93.5 560.2L95.4 560.1L96.4 555.4L97 554.9L97.6 555.5L97.7 560.2L103.7 560.1L105.2 541.4L107.4 531.4L109.7 526.9L117.4 521.4z';
const TOWNS=[['London',432,364],['Kitchener',567,251],['Goderich',351,180,-1],['Toronto',763,202],['Hamilton',676,297],['Sarnia',229,367],['Listowel',485,182],['Port Dover',618,410]];
const STEP=6*6e4,FRAMES=16,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const time=new Intl.DateTimeFormat('en-CA',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'America/Toronto'}),clock=t=>time.format(t).replace(/\s*([ap])\.?m\.?/i,(m,a)=>` ${a.toUpperCase()}M`);
const iso=t=>new Date(t).toISOString().replace('.000','');
const picture=(layer,t)=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=no;
 i.src=`${GEO}&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:3857&BBOX=${BOX}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/png&TRANSPARENT=TRUE&TIME=${iso(t)}`});

let ground=null;
function map(){
 if(ground)return ground;const c=ground=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.scale(2,2);
 g.fillStyle='#0c1a30';g.fillRect(0,0,W,H);const p=new Path2D(LAKES);g.fillStyle='#264d7f';g.fill(p,'evenodd');g.strokeStyle='#e6a883';g.lineWidth=1.5;g.lineJoin='round';g.stroke(p);return c}
function labels(g){
 g.strokeStyle='#f6efe440';g.lineWidth=1.2;g.setLineDash([4,6]);for(const km of [50,100]){g.beginPath();g.arc(...HOME,km/KM,0,7);g.stroke()}g.setLineDash([]);
 g.lineJoin='round';const word=(t,x,y,size,fill,align)=>{g.font=`600 ${size}px "Hanken Grotesk",sans-serif`;g.textAlign=align;g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='#0a1628';g.strokeText(t,x,y);g.fillStyle=fill;g.fillText(t,x,y)};
 for(const [t,x,y,side=1] of TOWNS){g.beginPath();g.arc(x,y,3,0,7);g.fillStyle='#f6efe4';g.fill();g.lineWidth=1.5;g.strokeStyle='#0a1628';g.stroke();word(t,x+9*side,y,17,'#f6efe4',side>0?'left':'right')}
 g.beginPath();g.arc(...HOME,7,0,7);g.fillStyle='#0a1628';g.fill();g.lineWidth=3.5;g.strokeStyle='#e6a883';g.stroke();word('Stratford',HOME[0]+14,HOME[1],21,'#f6efe4','left')}

/* Where is the nearest rain or snow? Looks at the newest image in small squares and skips specks, which are mostly noise */
const SIDES=['east','southeast','south','southwest','west','northwest','north','northeast'];
function nearest(img,what){
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,W,H);
 let d;try{d=g.getImageData(0,0,W,H).data}catch(e){return ''}
 const N=10;let best=1e9,bx=0,by=0;
 for(let y=0;y<H;y+=N)for(let x=0;x<W;x+=N){let n=0;for(let j=0;j<N;j+=2)for(let i=0;i<N;i+=2)if(d[((y+j)*W+x+i)*4+3]>60)n++;
  if(n<10)continue;const dx=x+N/2-HOME[0],dy=y+N/2-HOME[1],r=Math.hypot(dx,dy);if(r<best){best=r;bx=dx;by=dy}}
 const km=best*KM;if(km>250)return `No ${what} showing on the map`;if(km<6)return `${what[0].toUpperCase()+what.slice(1)} over Stratford now`;
 const side=SIDES[(Math.round(Math.atan2(by,bx)/(Math.PI/4))+8)%8],far=km<20?Math.round(km):Math.round(km/5)*5;return `Nearest ${what}: about ${far} km ${side}`}

function start(el,{cold}={}){
 const layer=cold?'RADAR_1KM_RSNO':'RADAR_1KM_RRAI',what=cold?'snow or rain':'rain';
 el.innerHTML=`<div class="radar"><canvas width="${W*2}" height="${H*2}" role="img" aria-label="Radar map around Stratford"></canvas><div class="rt"><b>Stratford radar</b><span></span></div><p class="rs" role="status">Loading the radar…</p><div class="rk"><span>Light</span><i></i><span>Heavy</span></div><a class="rc" href="https://weather.gc.ca/en/location/index.html?coords=43.37,-80.98" target="_blank" rel="noopener">Radar: Environment and Climate Change Canada</a></div>`;
 const cv=el.querySelector('canvas'),g=cv.getContext('2d'),when=el.querySelector('.rt span'),says=el.querySelector('.rs');
 let frames=[],at=0,alive=true,next=0,held=false,loading=false;
 const draw=()=>{g.setTransform(1,0,0,1,0,0);g.drawImage(map(),0,0);g.setTransform(2,0,0,2,0,0);const f=frames[at];if(f){g.globalAlpha=.88;g.drawImage(f.img,0,0,W,H);g.globalAlpha=1}labels(g);
  when.textContent=f?clock(f.t)+(at===frames.length-1?', latest':''):''};
 async function load(){
  if(loading||document.hidden)return;loading=true;
  try{
   const r=await fetch(`${GEO}&REQUEST=GetCapabilities&LAYER=${layer}`,{signal:AbortSignal.timeout(15000)}),x=await r.text(),end=Date.parse((x.match(/<Dimension[^>]*name="time"[^>]*default="([^"]+)"/)||[])[1]);if(!end)throw 0;
   if(!frames.length||frames[frames.length-1].t<end){
    const have=new Map(frames.map(f=>[f.t,f])),want=Array.from({length:FRAMES},(_,i)=>end-(FRAMES-1-i)*STEP);
    const last=have.get(end)||{t:end,img:await picture(layer,end)};if(!alive)return;                                  /* the newest first, so there's something to see */
    if(!frames.length){frames=[last];at=0;draw()}
    const text=nearest(last.img,what);says.textContent=text;cv.setAttribute('aria-label',`Radar map around Stratford at ${clock(end)}. ${text}`);
    const got=(await Promise.all(want.map(t=>t===end?last:have.get(t)||picture(layer,t).then(img=>({t,img}),()=>null)))).filter(Boolean);if(!alive)return;
    frames=got;at=frames.length-1;next=performance.now()+2500;draw()}
  }catch(e){if(alive&&(!frames.length||Date.now()-frames[frames.length-1].t>45*6e4)){frames=[];draw();says.textContent='The radar can’t be reached right now. It will try again in a few minutes.'}}
  finally{loading=false}
 }
 const play=setInterval(()=>{
  const stop=still||(window.Scene&&Scene.PAUSED());if(stop){if(!held){held=true;if(frames.length){at=frames.length-1;draw()}}return}held=false;     /* paused: the newest image, standing still */
  if(frames.length<2||performance.now()<next)return;at=(at+1)%frames.length;next=performance.now()+(at===frames.length-1?3500:230);draw()},60);
 const look=setInterval(load,15e4),back=()=>{if(!document.hidden)load()};document.addEventListener('visibilitychange',back);
 draw();load();if(document.fonts)document.fonts.ready.then(()=>{ if(alive)draw()});
 return ()=>{alive=false;clearInterval(play);clearInterval(look);document.removeEventListener('visibilitychange',back)};
}
return {start};
})();
