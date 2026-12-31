/* The Forecast landscape: the mountains are the forecast. Each day's high is a peak and each night's low is the valley after it.
   scene.js draws the ridge from the points worked out here; this file adds the words. 3, 7 or 10 days.
   A day: {date, hi, lo (the night that follows), code, word, pop, amount, wind, feels, rise, set}. Anything can be missing. */
window.Forecast=(()=>{
const $=s=>document.querySelector(s),SPANS=[3,7,10],ZONE='America/Toronto';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const WORDS={clear:'Sunny',cloud:'Sun and cloud',overcast:'Cloudy',fog:'Fog',drizzle:'Drizzle',rain:'Rain',snow:'Snow',storm:'Thunderstorms'};
const iso=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}),fmt=o=>new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',...o});
const wd=fmt({weekday:'long'}),short=fmt({weekday:'short'}),md=fmt({month:'short',day:'numeric'}),noon=d=>new Date(d+'T12:00:00Z');
let days=[],from='',alerts=[],span=7,on=false,moveSpan=null,icon=()=>'',deg=n=>n+'°';

/* Open-Meteo: up to ten days. The low is the coldest hour from that evening to the next morning */
function openMeteo(w){
 const d=w.daily,h=w.hourly,night={};
 h.time.forEach((t,i)=>{const n=+t.slice(11,13),v=h.temperature_2m[i];if(v==null||(n>9&&n<18))return;const day=n>=18?t.slice(0,10):new Date(noon(t.slice(0,10))-864e5).toISOString().slice(0,10);if(!(night[day]<=v))night[day]=v});
 const clock=s=>s?s.slice(11,16).replace(/^(\d+):(\d+)$/,(m,a,b)=>`${a%12||12}:${b}`):'';
 return d.time.slice(0,10).map((t,i)=>{const snow=d.snowfall_sum?.[i],wet=d.rain_sum?.[i];
  return {date:t,hi:d.temperature_2m_max[i],lo:night[t],code:d.weather_code[i],word:WORDS[Scene.KIND(d.weather_code[i])],pop:d.precipitation_probability_max[i],
   amount:[snow>=.5?`${Math.round(snow)||1} cm snow`:'',wet>=.5?`${Math.round(wet)||1} mm rain`:''].filter(Boolean).join(', '),wind:d.wind_speed_10m_max?.[i],feels:d.apparent_temperature_max?.[i],rise:clock(d.sunrise?.[i]),set:clock(d.sunset?.[i])}})}
/* Environment Canada: about a week, by day name. Used when Open-Meteo can't be reached */
function canada(list){
 const today=noon(iso.format(new Date()));let k=0;
 return list.map(x=>{for(let j=k;j<k+7;j++){const d=new Date(+today+j*864e5);if(x.day.startsWith(wd.format(d))){k=j+1;return {...x,date:d.toISOString().slice(0,10)}}}return null}).filter(x=>x&&x.hi!=null)}

function take(list,source){if(!list.length||(source==='canada'&&from==='meteo'))return;days=list;from=source;if(on)draw()}
function lost(){if(from==='meteo'){from='';days=[]}}          /* too old to show */
function warn(list){alerts=list;if(on)draw()}

function draw(){
 const el=$('#fore'),W=innerWidth,H=innerHeight,show=days.slice(0,span),n=show.length;
 $('#fnote').textContent=!n?'The forecast can’t be reached right now. It will try again by itself.':span>n?`Only ${n} days are available right now.`:span===10?'Past a week, treat it as a rough guide.':'';
 $('#falert').innerHTML=alerts.map(a=>`<a href="${esc(a.u)}" target="_blank" rel="noopener">${esc(a.t)}</a>`).join('');
 if(!n){$('#days').innerHTML='';Scene.ground([[0,H-210],[W*.3,H-250],[W*.62,H-215],[W*.8,H-260],[W,H-210]]);return}
 const col=W/n,all=show.flatMap(d=>[d.hi,d.lo]).filter(v=>v!=null),mid=(Math.min(...all)+Math.max(...all))/2,half=Math.max(4,(Math.max(...all)-Math.min(...all))/2);
 const low=H-(col>=300?222:172),high=Math.min(low-50,Math.max($('#lofibox').hidden?285:428,H*.42)),Y=v=>low-(v-(mid-half))/(half*2)*(low-high);
 const los=show.map((d,i)=>Y(d.lo??Math.min(d.hi,show[i+1]?.hi??d.hi)-3)),his=show.map(d=>Y(d.hi)),pts=[[0,Math.max(los[0],his[0]+18)]];
 show.forEach((d,i)=>pts.push([col*(i+.5),his[i]],[col*(i+1),Math.max(los[i],his[i]+8)]));
 Scene.ground(pts);
 const today=iso.format(new Date());
 el.dataset.size=col>=300?'wide':col>=150?'mid':'slim';
 $('#days').innerHTML=show.map((d,i)=>{const t=noon(d.date),chance=d.pop?`${d.pop}% chance${d.amount&&col>=150?', '+d.amount:''}`:'';
  return `<li style="left:${(col*i).toFixed(1)}px;width:${col.toFixed(1)}px"><div class="day"><b>${d.date===today?'Today':(col>=200?wd:short).format(t)}</b> <span>${md.format(t)}</span><p>${esc(d.word||'')}</p>${chance?`<p class="wet">${esc(chance)}</p>`:''}${col>=300?`<p class="more">${[d.feels!=null&&Math.round(d.feels)!==Math.round(d.hi)?`Feels like ${deg(d.feels)}`:'',d.wind?`Wind up to ${Math.round(d.wind)} km/h`:''].filter(Boolean).join(', ').replace(', W',', w')}</p>${d.rise?`<p class="more">Sun up ${d.rise}, down ${d.set}</p>`:''}`:''}</div>`
   +`<div class="hi" style="top:${his[i].toFixed(0)}px">${icon(d.code,1)}<b><span class="sr">High </span>${deg(d.hi)}</b></div>${d.lo!=null?`<div class="lo${i===n-1?' end':''}" style="top:${pts[i*2+2][1].toFixed(0)}px"><span class="sr">Overnight low </span>${deg(d.lo)}</div>`:''}</li>`}).join('')}

function open(yes){on=yes;$('#fore').hidden=!yes;if(yes)draw();else Scene.ground(null)}
function start(tools){({icon,deg}=tools);try{const s=+localStorage.getItem('lookout-days');if(SPANS.includes(s))span=s}catch(e){}
 moveSpan=Slider($('#span'),{name:'How many days',theme:'peaks',col:66,stops:SPANS.map(s=>s+' days'),pick:i=>{span=SPANS[i];draw();try{localStorage.setItem('lookout-days',span)}catch(e){}}});moveSpan(SPANS.indexOf(span));
 addEventListener('resize',()=>{if(on)draw()})}
return {start,open,take,lost,warn,openMeteo,canada,redraw(){if(on)draw()}};
})();
