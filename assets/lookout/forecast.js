/* The Forecast landscape: the mountains are the forecast. Each day's high is a peak and each night's low is the valley after it.
   scene.js draws the ridge from the points worked out here; this file adds the words. 3, 7 or 10 days,
   or the next 8 hours, where every point on the ridge is one hour's temperature.
   Over each peak hangs that day's weather, drawn by daySky() in scene.js: the heavier the forecast, the more falls. Clear days have none.
   A day: {date, hi, lo (the night that follows), code, word, pop, amount, wind, feels, rise, set}. Anything can be missing. */
window.Forecast=(()=>{
const $=s=>document.querySelector(s),SPANS=[0,3,7,10],                                     /* 0: the next 8 hours */
 ZONE='America/Toronto';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const WORDS={clear:'Sunny',cloud:'Sun and cloud',overcast:'Cloudy',fog:'Fog',drizzle:'Drizzle',rain:'Rain',snow:'Snow',storm:'Thunderstorms'};
const iso=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}),fmt=o=>new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',...o});
const wd=fmt({weekday:'long'}),short=fmt({weekday:'short'}),md=fmt({month:'short',day:'numeric'}),noon=d=>new Date(d+'T12:00:00Z');
let days=[],hours=[],from='',waiting=true,alerts=[],span=7,on=false,moveSpan=null,deg=n=>n+'°';

/* Open-Meteo: up to ten days. The low is the coldest hour from that evening to the next morning */
function openMeteo(w){
 const d=w.daily,h=w.hourly,night={};
 hours=h.time.map((t,i)=>{const k=Scene.KIND(h.weather_code[i]),cm=h.snowfall?.[i]||0,mm=(h.rain?.[i]||0)+(h.showers?.[i]||0);
  return {t,hi:h.temperature_2m[i],code:h.weather_code[i],word:k==='clear'&&!h.is_day?.[i]?'Clear':k==='cloud'?h.is_day?.[i]?'Sun and cloud':'Some cloud':WORDS[k],pop:h.precipitation_probability?.[i],mm,cm,
   amount:[cm>=.1?`${cm<1?cm.toFixed(1):Math.round(cm)}\u00a0cm`:'',mm>=.1?`${mm<1?mm.toFixed(1):Math.round(mm)}\u00a0mm`:''].filter(Boolean).join(', '),wind:h.wind_speed_10m?.[i]}}).filter(x=>x.hi!=null);
 h.time.forEach((t,i)=>{const n=+t.slice(11,13),v=h.temperature_2m[i];if(v==null||(n>9&&n<18))return;const day=n>=18?t.slice(0,10):new Date(noon(t.slice(0,10))-864e5).toISOString().slice(0,10);if(!(night[day]<=v))night[day]=v});
 const clock=s=>s?s.slice(11,16).replace(/^(\d+):(\d+)$/,(m,a,b)=>`${a%12||12}:${b}`):'';
 return d.time.slice(0,10).map((t,i)=>{const snow=d.snowfall_sum?.[i],wet=(d.rain_sum?.[i]||0)+(d.showers_sum?.[i]||0);
  return {date:t,hi:d.temperature_2m_max[i],lo:night[t],code:d.weather_code[i],word:WORDS[Scene.KIND(d.weather_code[i])],pop:d.precipitation_probability_max[i],
   mm:wet||0,cm:snow||0,amount:[snow>=.5?`${Math.round(snow)||1}\u00a0cm`:'',wet>=.5?`${Math.round(wet)||1}\u00a0mm`:''].filter(Boolean).join(', '),wind:d.wind_speed_10m_max?.[i],feels:d.apparent_temperature_max?.[i],rise:clock(d.sunrise?.[i]),set:clock(d.sunset?.[i])}})}
/* Environment Canada: about a week, by day name. Used when Open-Meteo can't be reached */
function canada(list){
 const today=noon(iso.format(new Date()));let k=0;
 return list.map(x=>{for(let j=k;j<k+7;j++){const d=new Date(+today+j*864e5);if(x.day.startsWith(wd.format(d))){k=j+1;return {...x,date:d.toISOString().slice(0,10)}}}return null}).filter(x=>x&&x.hi!=null)}

function take(list,source){if(!list.length||(source==='canada'&&from==='meteo'))return;days=list;from=source;if(on)draw()}
function lost(){if(from==='meteo'){from='';days=[];hours=[]}}          /* too old to show */
function warn(list){alerts=list;if(on)draw()}

/* What the day brings: rain, snow or either */
const what=d=>{const k=Scene.KIND(d.code);return d.cm>.05&&d.mm>.2||/snow|flurr/i.test(d.word)&&/rain|shower/i.test(d.word)?'rain or snow':d.cm>.05||k==='snow'?'snow':d.mm>.2||/rain|drizzle|storm/.test(k)?'rain':d.hi<=0?'snow':d.hi<5?'rain or snow':'rain'};
/* The cloud over a day's peak: nothing for a clear day. Its force comes from how likely and how much */
function above1(d,y,col,n,full=[12,8]){                    /* full: the mm and cm that count as a downpour */
 const kind=Scene.KIND(d.code),wet=/drizzle|rain|snow|storm/.test(kind);if(kind==='clear')return null;
 const likely=d.pop?d.pop/100:1,much=d.mm==null?likely:Math.min(1,d.mm/full[0]+d.cm/full[1]),force=wet?Math.max(.08,Math.min(1,likely*.45+much*.65)):kind==='overcast'?.25:0,w=what(d);
 const size=Math.min(col*.68,128)*(kind==='cloud'?.62:kind==='overcast'||kind==='fog'?.8:.8+force*.2);
 return {x:col*(n+.5),y:y-62-size*.24,w:size,kind,force,rain:wet&&/rain/.test(w),snow:wet&&/snow/.test(w),wind:d.wind,n}}

/* The next 8 hours. The ridge joins each hour's temperature, so there are no valleys that aren't in the forecast */
const here=new Intl.DateTimeFormat('sv-SE',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
const coming=()=>{const now=here.format(new Date()).replace(' ','T');return hours.filter(x=>x.t>now).slice(0,8)};
function drawHours(list){
 const W=innerWidth,H=innerHeight,n=list.length,col=(W-20)/n,all=list.map(x=>x.hi),mid=(Math.min(...all)+Math.max(...all))/2,half=Math.max(2.5,(Math.max(...all)-Math.min(...all))/2);
 const low=H-250,high=Math.min(low-40,Math.max($('#lofibox').hidden?316:462,H*.42)),y=all.map(v=>low-(v-(mid-half))/(half*2)*(low-high));
 Scene.ground([[0,y[0]+(y[0]-y[1])*.5],...y.map((v,i)=>[col*(i+.5),v]),[W+30,y[n-1]+(y[n-1]-y[n-2])*.5]],y.map((v,i)=>above1(list[i],v,col,i,[4,2])).filter(Boolean));
 $('#fore').dataset.size=col>=150?'mid':'slim';$('#fnote').textContent='';
 $('#days').innerHTML=list.map((d,i)=>{const h=+d.t.slice(11,13),chance=d.pop?`${d.pop}% chance${col>=150?` of ${what(d)}${d.amount?', '+d.amount:''}`:''}`:'';
  return `<li style="left:${(col*i).toFixed(1)}px;width:${col.toFixed(1)}px"><div class="day"><b>${h%12||12} ${h<12?'AM':'PM'}</b>${h===0?` <span>${short.format(noon(d.t.slice(0,10)))}</span>`:''}<p>${esc(d.word)}</p>${chance?`<p class="wet">${esc(chance)}</p>`:''}${d.wind?`<p class="more">Wind ${Math.round(d.wind)} km/h</p>`:''}</div><div class="hi" style="top:${y[i].toFixed(0)}px"><b>${deg(d.hi)}</b></div></li>`}).join('')}

function draw(){
 const soon=span?[]:coming(),long=span||3;
 const el=$('#fore'),W=innerWidth,H=innerHeight,show=days.slice(0,long),n=show.length;
 $('#fnote').textContent=!n?waiting?'':'The forecast can’t be reached right now. It will try again by itself.':!span?'Hour by hour can’t be reached right now, so here are the days ahead.':span>n?`Only ${n} days are available right now.`:span===10?'Past a week, treat it as a rough guide.':'';
 $('#falert').innerHTML=alerts.map(a=>`<a href="${esc(a.u)}" target="_blank" rel="noopener">${esc(a.t)}</a>`).join('');
 if(soon.length===8)return drawHours(soon);
 if(!n){$('#days').innerHTML='';Scene.ground([[0,H-210],[W*.3,H-250],[W*.62,H-215],[W*.8,H-260],[W,H-210]]);return}
 const col=(W-46)/n,all=show.flatMap(d=>[d.hi,d.lo]).filter(v=>v!=null),mid=(Math.min(...all)+Math.max(...all))/2,half=Math.max(4,(Math.max(...all)-Math.min(...all))/2);
 const low=H-(col>=300?256:206),high=Math.min(low-50,Math.max($('#lofibox').hidden?316:462,H*.42)),Y=v=>low-(v-(mid-half))/(half*2)*(low-high);
 const los=show.map((d,i)=>Y(d.lo??Math.min(d.hi,show[i+1]?.hi??d.hi)-3)),his=show.map(d=>Y(d.hi)),pts=[[0,Math.max(los[0],his[0]+18)]];
 show.forEach((d,i)=>pts.push([col*(i+.5),his[i]],[col*(i+1),Math.max(los[i],his[i]+8)]));
 pts.push([W+30,pts[pts.length-1][1]-34]);                 /* a little land after the last night, so its low has somewhere to sit */
 const today=iso.format(new Date()),above=his.map((y,i)=>above1(show[i],y,col,i)).filter(Boolean);
 Scene.ground(pts,above);
 el.dataset.size=col>=300?'wide':col>=150?'mid':'slim';
 $('#days').innerHTML=show.map((d,i)=>{const t=noon(d.date),chance=d.pop?`${d.pop}% chance${col>=150?` of ${what(d)}${d.amount?', '+d.amount:''}`:''}`:'';
  return `<li style="left:${(col*i).toFixed(1)}px;width:${col.toFixed(1)}px"><div class="day"><b>${d.date===today?'Today':(col>=200?wd:short).format(t)}</b> <span>${md.format(t)}</span><p>${esc(d.word||'')}</p>${chance?`<p class="wet">${esc(chance)}</p>`:''}${col>=300?`<p class="more">${[d.feels!=null&&Math.round(d.feels)!==Math.round(d.hi)?`Feels like ${deg(d.feels)}`:'',d.wind?`Wind up to ${Math.round(d.wind)} km/h`:''].filter(Boolean).join(', ').replace(', W',', w')}</p>${d.rise?`<p class="more">Sun up ${d.rise}, down ${d.set}</p>`:''}`:''}</div>`
   +`<div class="hi" style="top:${his[i].toFixed(0)}px"><b><span class="sr">High </span>${deg(d.hi)}</b></div>${d.lo!=null?`<div class="lo" style="top:${pts[i*2+2][1].toFixed(0)}px"><span class="sr">Overnight low </span>${deg(d.lo)}</div>`:''}</li>`}).join('')}

function open(yes){on=yes;if(yes)draw();else Scene.ground(null)}
function start(tools){({deg}=tools);try{const s=localStorage.getItem('lookout-days');if(s&&SPANS.includes(+s))span=+s}catch(e){}
 moveSpan=Slider($('#span'),{name:'How far ahead',theme:'peaks',col:64,stops:SPANS.map(s=>s?s+' days':'8 hours'),pick:i=>{span=SPANS[i];draw();try{localStorage.setItem('lookout-days',span)}catch(e){}}});moveSpan(SPANS.indexOf(span));
 let first='';setInterval(()=>{const t=span?'':coming()[0]?.t;if(t!==first){first=t;if(on&&!span)draw()}},5000);   /* a new hour: the last one drops off */
 addEventListener('resize',()=>{if(on)draw()})}
return {start,open,take,lost,warn,ready:()=>days.length>0,gaveUp(){if(waiting){waiting=false;if(on)draw()}},openMeteo,canada,redraw(){if(on)draw()}};
})();
