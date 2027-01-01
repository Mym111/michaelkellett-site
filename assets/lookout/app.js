/* Lookout. Three frames: headlines along the mountains, the drifting scene, and a live video.
   Active shows all three; Drift leaves out the video; Forecast (forecast.js) turns the mountains into the days ahead; Wander takes turns between Drift and Forecast. Stories come from /api/lookout, channels are in feed.js, drawings in art.js, the landscape in scene.js. */
window.Lookout=(()=>{
const $=s=>document.querySelector(s),B=document.body;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let STORIES=[],ALL=null,stale=false,mood='news',first=null;const ON={};for(const k in MOODS){ON[k]=MOODS[k][0];for(const c of MOODS[k])c.live=1}   /* ON: the channel each mood was left on */
/* claude.ai previews block outside pictures and players. Anywhere else, both load in place. */
const open=!/claude|anthropic/i.test(location.hostname)&&/^http/.test(location.protocol);
const picture=s=>'wx' in s?`<b class="wx">${icon(s.wx,s.light)}</b>`:ART[s.art||'live']+(open&&(s.yt||s.img)?`<img alt="" draggable="false" referrerpolicy="no-referrer" src="${esc(s.yt?`https://i.ytimg.com/vi/${s.yt}/hqdefault.jpg`:s.img)}" onerror="this.remove()">`:'');

const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?`${m} min ago`:m<1440?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} d ago`};

/* ---- headlines: each one rides inside its own mountain. scene.js says where the mountains are ---- */
const cards=new Map();
function place(at,top){
 if(!STORIES.length)return;const g=innerHeight-top;if(!(Math.abs(g-place.g)<.5)){place.g=g;document.documentElement.style.setProperty('--ground',g.toFixed(0)+'px')}
 if(first===null)first=(at.find(([m,x,w])=>x>=-w*.2)||at[0])[0];                /* the first story starts at the left edge */
 const seen=new Set();
 for(const [m,x,w] of at){if(x+w<-20)continue;seen.add(m);let a=cards.get(m);
  if(!a){const n=STORIES.length,i=(((m-first)%n)+n)%n,s=STORIES[i];a=document.createElement('article');a.s=s;
   a.innerHTML=`<div>${s.yt?`<button class="pic" data-play aria-label="Play video: ${esc(s.t)}">${picture(s)}<i></i></button>`:`<span class="pic">${picture(s)}</span>`}<h2>${esc(s.t)}</h2><p>${esc(s.say)}</p><nav role="presentation">${s.yt?'<button data-play>Play here</button>':''}<a href="${esc(s.u)}" target="_blank" rel="noopener" draggable="false">${s.yt?`${esc(s.src)} on YouTube`:`Read at ${esc(s.src)}`}</a>${s.at?`<span>${ago(s.at)}</span>`:''}${voice?`<button data-say>${saying===s?'Stop':'Listen'}</button>`:''}</nav></div>`;
   const after=[...cards].filter(([n])=>n>m).sort((p,q)=>p[0]-q[0])[0];cards.set(m,a);$('#news').insertBefore(a,after?after[1]:null)}   /* same order for Tab and screen readers as on screen */
  a.style.width=w+'px';a.style.transform=`translateX(${x.toFixed(1)}px)`;a.x=x}
 for(const [m,a] of cards)if(!seen.has(m)&&!a.contains(document.activeElement)){a.remove();cards.delete(m)}
}

/* ---- sound. One thing is heard at a time: Live video, Music or Lofi Girl. Changing channel only changes the picture while music plays.
   Lofi Girl's player stays open, silent, while you listen to the video. The volume covers all of it, and Mute always wins ---- */
const VOL={mute:0,low:.05,medium:.3,normal:1},YT='https://www.youtube-nocookie.com';
const VOLS=['mute','low','medium','normal'],HEAR=['','video','music','lofi'],FEEL=['news','local','fun'],MODES=['drift','wander','active','forecast'],move={};   /* move: puts each slider where it belongs, see sliders.js */
let vol='normal',loud='normal',src='';              /* src: '', 'video', 'music' or 'lofi' */
const talk=()=>saying?.2:1;
/* TVs, tablets and phones often can't play two videos at once, so there only one player is ever open: the channel or Lofi Girl.
   navigator.platform gives them away even when a TV browser says it's a desktop one. /lookout?tv=1 turns this on by hand, ?tv=0 off */
const ASK=new URLSearchParams(location.search),ONE=ASK.has('tv')?ASK.get('tv')!=='0':/Linux (arm|aarch)/i.test(navigator.platform||'')||/Android|\bTV\b|SMART-TV|CrKey/i.test(navigator.userAgent);
const lofiOn=()=>!$('#lofibox').hidden;
/* /lookout?check lists what the players report, to read off a screen that has no developer tools */
const note=(()=>{if(!ASK.has('check'))return()=>{};const el=document.createElement('pre'),t0=performance.now(),rows=[];el.id='check';B.append(el);
 const put=s=>{rows.push(`${((performance.now()-t0)/1000).toFixed(1)}s ${s}`);if(rows.length>14)rows.splice(0,1);el.textContent=`One player at a time: ${ONE?'yes':'no'} · ${navigator.platform}\n${navigator.userAgent}\n${rows.join('\n')}`};put('opened');return put})();
const player=(s,name,sound)=>`<iframe data-p="${name}" title="${esc(s.t)}"${ONE?' tabindex="-1"':''} src="${YT}/embed/${encodeURIComponent(s.yt)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${sound&&vol==='normal'?'':'&mute=1'}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
const say=(f,m)=>{try{f.contentWindow.postMessage(JSON.stringify(m),YT)}catch(e){}};
const tell=(f,func,...args)=>say(f,{event:'command',func,args,id:1,channel:'widget'});
function sound(){
 DriftMusic.volume(VOL[vol]);
 for(const f of document.querySelectorAll('iframe[data-p]')){f.told=performance.now();const v=f.dataset.p===src&&!f.blocked?VOL[vol]*talk():0;
  if(v){tell(f,'setVolume',Math.max(1,Math.round(v*100)));tell(f,'unMute')}else tell(f,'mute')}
 if(tw&&tw.ready){const v=src==='video'?VOL[vol]*talk():0;tw.told=performance.now();try{tw.setMuted(!v);if(v)tw.setVolume(v)}catch(e){}}
 move.hear(HEAR.indexOf(src));move.vol(VOLS.indexOf(vol));
}
function volume(v){vol=v;if(v!=='mute')loud=v;if(saying)hush();sound();try{localStorage.setItem('lookout-vol',v)}catch(e){}}
function use(what){ /* hand the sound over */
 const had=lofiOn();
 if(src==='music'&&what!=='music')DriftMusic.stop(.6);
 if(what!=='lofi'&&(ONE||what!=='video')){$('#lofibox').innerHTML='';$('#lofibox').hidden=true}
 src=what;const again=$(`iframe[data-p="${what}"]`);if(again)again.blocked=false;   /* picked again: try its sound again */
 if(what!=='lofi')$('#blocked').hidden=true;else if(ONE&&shown&&!shown.radar){$('#screen').innerHTML='';shown=tw=null}   /* let go of one video before starting the next */if(what==='music')DriftMusic.start();
 if(what==='lofi'&&$('#lofibox').hidden){$('#lofibox').hidden=false;Scene.rest(8000);$('#lofibox').innerHTML=open?player({t:'Lofi Girl',yt:LOFI.yt},'lofi',true):picture({art:'live'})}
 if(ONE&&had!==lofiOn()&&!(shown&&shown.radar))screen();
 Forecast.redraw();sound();if(what&&vol==='mute')nudge();
}
const unhear=()=>use(lofiOn()?'lofi':'');       /* the video goes silent, and Lofi Girl comes back if she was on */
function nudge(){$('#said').textContent='';setTimeout(()=>$('#said').textContent='Everything is muted. Turn the volume up to hear it.',60);const b=$('#vol');b.classList.remove('nudge');b.offsetWidth;b.classList.add('nudge')}
/* Twitch's player comes from Twitch's own script, fetched the first time it's needed */
let tw=null,twitchScript=null;
function twitch(s){
 const box=$('#screen'),here=document.createElement('div');here.id='twitch';box.replaceChildren(here);
 twitchScript=twitchScript||new Promise((ok,no)=>{const j=document.createElement('script');j.src='https://player.twitch.tv/js/embed/v1.js';j.onload=ok;j.onerror=()=>{twitchScript=null;j.remove();no()};document.head.append(j)});
 twitchScript.then(()=>{if(!here.isConnected)return;const p=tw=new Twitch.Player('twitch',{channel:s.tw,width:'100%',height:'100%',parent:[location.hostname],muted:true,autoplay:true});
  p.addEventListener(Twitch.Player.READY,()=>{if(tw!==p)return;p.ready=true;const f=here.querySelector('iframe');if(f)f.title=`${s.t} on Twitch`;sound();try{p.play()}catch(e){}})},()=>{if(here.isConnected)here.textContent='Twitch can’t be reached right now.'});
}
setInterval(()=>{if(!tw||!tw.ready||performance.now()-tw.told<1500)return;let on=false;try{on=!tw.getMuted()}catch(e){}   /* unmuting in Twitch's player counts as picking it, too */
 if(on&&(src!=='video'||vol==='mute')){if(vol==='mute')volume(loud);use('video')}},700);
/* YouTube's players: greet each one until it answers, then set its volume. If you unmute in the player itself, that counts as picking it */
setInterval(()=>{for(const f of document.querySelectorAll('iframe[data-p]'))if(!f.ready)say(f,{event:'listening',id:1,channel:'widget'})},400);
addEventListener('message',e=>{if(e.origin!==YT)return;const f=[...document.querySelectorAll('iframe[data-p]')].find(f=>f.contentWindow===e.source);if(!f)return;
 let d;try{d=JSON.parse(e.data)}catch(x){return}
 if(d.event==='onReady'||(!f.ready&&d.event==='initialDelivery')){f.ready=true;sound()}
 const m=d.info&&d.info.muted,st=d.info&&d.info.playerState;if(m===true)f.wasMuted=true;
 if(d.event==='onError')note(`${f.title}: error ${d.info}`);
 if(st!==undefined&&st!==f.state){f.state=st;if(st===1)Scene.rest(0);note(`${f.title}: ${({'-1':'not started',0:'ended',1:'playing',2:'paused',3:'loading',5:'ready'})[st]??st}`)}
 if(m!==undefined&&m!==f.m){f.m=m;note(`${f.title}: sound ${m?'off':'on'}`)}
 /* some browsers stop a video when a page turns its sound on. Carry on silently, and ask for a press on the picture itself */
 if(st===2&&!f.blocked&&f.dataset.p===src&&vol!=='mute'&&performance.now()-f.told<3000&&document.activeElement!==f){f.blocked=true;f.wasMuted=false;note(`${f.title}: stopped by turning the sound on`);sound();tell(f,'playVideo');$('#blocked').hidden=false}
 if(m===false&&f.blocked&&f.wasMuted){f.blocked=f.wasMuted=false;$('#blocked').hidden=true;sound()}
 if(m===false&&f.wasMuted&&performance.now()-f.told>1500&&(f.dataset.p!==src||vol==='mute')){f.wasMuted=false;if(vol==='mute')volume(loud);use(f.dataset.p)}
});

/* ---- the video frame ---- */
let now=ON.news,shown=null;                                   /* shown: the channel whose player is open, if any */
const link=s=>s.radar?'https://weather.gc.ca/en/location/index.html?coords=43.37,-80.98':s.tw?`https://www.twitch.tv/${encodeURIComponent(s.tw)}`:`https://www.youtube.com/watch?v=${encodeURIComponent(s.yt)}`;
function names(){
 const at=document.activeElement?.dataset?.c,s=now,url=link(s);
 $('#chans').innerHTML=MOODS[mood].map((c,i)=>c.off?'':`<button data-c="${i}" aria-pressed="${c===s}">${esc(c.t)}</button>`).join('')+(open?`<a href="${url}" target="_blank" rel="noopener">${s.radar?'Forecast at Environment Canada':`Won’t play? Open on ${s.tw?'Twitch':'YouTube'}`}</a>`:'');
 if(at)$(`[data-c="${at}"]`)?.focus({preventScroll:true});
}
let radarOff=null;
function screen(){
 if(radarOff){radarOff();radarOff=null}
 const s=now,el=$('#screen'),url=link(s);tw=shown=null;if(src!=='lofi')$('#blocked').hidden=true;
 names();
 if(mode!=='active'){el.innerHTML='';return}
 if(ONE&&lofiOn()&&!s.radar){el.innerHTML=`${picture({art:'live'})}<div class="cap"><div><h2>Lofi Girl is playing</h2><p>This screen plays one video at a time. Pick a channel to watch it instead.</p></div><button data-watch>Watch ${esc(s.t)}</button></div>`;return}
 shown=s;if(open&&!s.radar)Scene.rest(8000);
 if(open&&s.radar){el.innerHTML='';radarOff=Radar.start(el,{cold:reading?reading.temp<=1.5:[10,11,0,1,2].includes(new Date().getMonth())});if(src==='video')unhear();return}   /* the radar has no sound */
 if(open&&s.tw){twitch(s);return}
 /* a channel starts by itself with the sound off; anything you pressed plays with sound */
 el.innerHTML=open?player(s,'video',src==='video')
  :`${picture(s)}<div class="cap"><div><h2>${esc(s.t)}</h2><p>${esc(s.live?s.say:'From '+s.from)}</p></div><a href="${url}" target="_blank" rel="noopener">${s.live?'Watch live':'Play'} on YouTube</a></div>`;
}
function watch(s,hear){hush();now=s;if(s.live)ON[mood]=s;if(!s.radar&&(hear||!src||ONE&&lofiOn()))use('video');if(mode!=='active')set('active');else if(shown!==s)screen()}

/* ---- reading aloud ---- */
const voice=window.speechSynthesis;let saying=null;
function label(){document.querySelectorAll('[data-say]').forEach(b=>b.textContent=b.closest('article').s===saying?'Stop':'Listen')}
function quietly(yes){DriftMusic.duck(yes);sound();label()}
function hush(){if(voice)voice.cancel();if(!saying)return;saying=null;quietly(false)}
function speak(s){if(saying===s)return hush();if(vol==='mute')return nudge();voice.cancel();saying=s;const u=new SpeechSynthesisUtterance(`${s.t}. ${s.say}`);u.rate=.96;u.volume={low:.12,medium:.5}[vol]||1;
 const v=voice.getVoices().filter(v=>/^en/i.test(v.lang));u.voice=v.find(v=>/natural|neural|google/i.test(v.name))||v.find(v=>v.lang==='en-CA')||v[0]||null;
 u.onend=u.onerror=()=>{if(saying===s){saying=null;quietly(false)}};voice.speak(u);quietly(true)}

/* ---- the clock and the day's forecast ---- */
const ZONE='America/Toronto',clock=new Intl.DateTimeFormat('en-CA',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:ZONE}),day=new Intl.DateTimeFormat('en-CA',{weekday:'long',month:'long',day:'numeric',timeZone:ZONE});
function tick(){const d=new Date(),t=clock.format(d).replace(/\s*([ap])\.?m\.?/i,(m,a)=>` ${a.toUpperCase()}M`);if($('#time').textContent!==t){$('#time').textContent=t;$('#date').textContent=day.format(d)}}
const deg=n=>`${Math.round(n)||0}°`.replace('-','−');
function icon(code,light){const k=Scene.KIND(code),c='#f6efe4',
 sun=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#f3c987"/>`,moon='<path d="M27 8a11 11 0 1 0 9 17A10 10 0 0 1 27 8z" fill="#f6e2c0"/>',cloud=(y,f)=>`<path d="M12 ${y+20}a7 7 0 0 1 1-14 10 10 0 0 1 19-1 7.500 7.500 0 0 1 2 15z" fill="${f}"/>`,
 fall=(d,s=c)=>`<path d="${d}" stroke="${s}" stroke-width="2.600" stroke-linecap="round" fill="none"/>`;
 const b={clear:light?sun(22,22,11):moon,cloud:(light?sun(28,15,9):`<g transform="translate(6 -4) scale(.8)">${moon}</g>`)+cloud(15,c),overcast:cloud(5,'#aebcd0')+cloud(14,c),fog:cloud(3,'#c9d3e0')+fall('M9 30h26M13 36h20'),
  drizzle:cloud(4,c)+fall('M16 31v3M23 33v3M30 31v3','#9cc4f0'),rain:cloud(4,c)+fall('M16 30l-2 7M23 30l-2 7M30 30l-2 7','#9cc4f0'),snow:cloud(4,c)+fall('M15 32v.1M22 36v.1M29 32v.1M16 39v.1M29 39v.1','#fff').replace('2.600','4.200'),storm:cloud(4,'#aebcd0')+'<path d="M24 26l-7 9h5l-2 7 8-10h-5z" fill="#f3c987"/>'}[k];
 return `<svg viewBox="0 0 44 44" aria-hidden="true">${b}</svg>`}
async function weather(){
 if(!open){Forecast.gaveUp();return}
 try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=43.37&longitude=-80.98&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,is_day&hourly=temperature_2m,weather_code,is_day,precipitation_probability,rain,showers,snowfall,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_probability_max,rain_sum,showers_sum,snowfall_sum,wind_speed_10m_max,sunrise,sunset&timezone=America%2FToronto&forecast_days=11',{signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw 0;const w=await r.json(),c=w.current,h=w.hourly,d=w.daily;Scene.weather(c.weather_code,c.wind_speed_10m,c.wind_direction_10m);
  const next=h.time.map((t,i)=>({t,i,n:+t.slice(11,13)})).filter(x=>x.t>c.time&&x.n%3===0&&(x.n>=6||x.n===0)).slice(0,3),hour=n=>n===0?'12 AM':n===12?'Noon':n<12?n+' AM':n-12+' PM';
  const list=Forecast.openMeteo(w);Forecast.take(list,'meteo');
  const p=d.precipitation_probability_max[0],feels=Math.round(c.apparent_temperature)!==Math.round(c.temperature_2m)?`, feels like ${deg(c.apparent_temperature)}`:'';
  $('#sky').innerHTML=`${icon(c.weather_code,c.is_day)}<b>${deg(c.temperature_2m)}</b><div><p>${Scene.WORD[Scene.KIND(c.weather_code)]}${feels}</p><p>High ${deg(d.temperature_2m_max[0])}, low ${deg(list[0].lo??d.temperature_2m_min[0])}${p==null?'':`, ${p}% chance of rain or snow`}</p></div>`;
  $('#later').innerHTML=next.map(x=>`<li><span>${hour(x.n)}</span>${icon(h.weather_code[x.i],h.is_day[x.i])}<span>${deg(h.temperature_2m[x.i])}</span></li>`).join('');weather.at=Date.now();weather.tried=true;credit('Weather data by Open-Meteo.com','https://open-meteo.com/');
 }catch(e){weather.tried=weather.failed=true;if(!weather.at||Date.now()-weather.at>72e5){weather.at=0;$('#later').textContent='';Forecast.lost();if(ahead)Forecast.take(Forecast.canada(ahead),'canada');Forecast.redraw();spare()}if(asked)Forecast.gaveUp()}   /* better none than old */
}

/* When Open-Meteo can't be reached, Environment Canada's reading stands in */
let reading=null,ahead=null,asked=false;const credit=(t,u)=>{$('#credit').textContent=t;$('#credit').href=u};
function spare(){if(weather.at||!weather.tried)return;if(!reading){if(!asked)return;   /* still on its way */
 $('#sky').innerHTML='<p>Forecast can’t be reached right now</p>';return}
 const d=(ALL.local||[]).find(s=>'wx' in s&&!s.alert),h=new Date().getHours();Scene.weather(reading.code,8,250);credit('Weather from Environment Canada','https://weather.gc.ca/en/location/index.html?coords=43.37,-80.98');
 $('#sky').innerHTML=`${icon(reading.code,h>7&&h<18)}<b>${deg(reading.temp)}</b><div><p>${esc(reading.say||'Right now')}</p><p>${d?esc(d.t):''}</p></div>`}

/* ---- moods: News, Local or Fun. Each has its own stories and its own channels. Volume and music carry over ---- */
function deal(fresh){STORIES=ALL&&ALL[mood]||FEED;stale=STORIES===FEED;$('#old').hidden=!stale;if(fresh){for(const a of cards.values())a.remove();cards.clear();first=null}}
function feel(m){if(m===mood||!MOODS[m])return;mood=m;hush();now=ON[m];marks();if(ALL||stale)deal(true);screen();try{localStorage.setItem('lookout-mood',m)}catch(e){}}
const marks=()=>move.mood(FEEL.indexOf(mood));

/* ---- modes ---- */
let mode='',quietAt=0,roam=false,turnAt=0;                  /* mode: what is showing. roam: Wander is on, and changes it */
const wake=()=>{B.classList.remove('quiet');quietAt=performance.now()+4000};
function set(m){
 const w=m==='wander';if(w===roam&&(w||m===mode))return;roam=w;view(w?(mode==='forecast'?mode:'drift'):m);
 move.mode(MODES.indexOf(m));try{localStorage.setItem('lookout-mode',m)}catch(e){}}
function view(m,alone){                                      /* alone: Wander moved on by itself, so the controls stay hidden */
 if(roam)turnAt=performance.now()+(m==='forecast'?5e4:12e4);Scene.dream(m==='drift'||roam);if(!alone)wake();
 if(m===mode)return;mode=m;const q=alone&&B.classList.contains('quiet');B.className=m+(q?' quiet':'');hush();Scene.hold(false);if(m!=='active'&&src==='video')unhear();screen();Forecast.open(m==='forecast');for(const id of ['#prev','#next'])$(id).disabled=m==='forecast'}
/* Wander: two minutes of headlines, fifty seconds of forecast. It waits while you're moving the mouse, reading with the keyboard, listening to a story, or paused */
function wander(){const t=performance.now();
 if(!roam||t<turnAt||t<quietAt+11000||document.hidden||Scene.PAUSED()||saying||document.activeElement.closest('#news,#fore,.seg')?.querySelector(':focus-visible'))return;
 if(mode==='forecast')view('drift',true);else if(Forecast.ready())view('forecast',true)}

/* ---- fresh stories: now, and every ten minutes. Mountains already in view keep the story they have ---- */
async function refresh(){
 if(!open){stale=true;deal();return}
 const got=await Promise.allSettled([mood,...FEEL.filter(m=>m!==mood)].map(async m=>{
  const r=await fetch(`/api/lookout?mood=${m}`,{signal:AbortSignal.timeout(20000)}),d=await r.json();if(!d.stories.length)throw 0;
  const first=stale||!ALL||!ALL[m];ALL={...ALL,[m]:d.stories};let due=false;if('now' in d){reading=d.now;spare()}
  if(m==='local'){Forecast.warn(d.stories.filter(s=>s.alert));if(d.days){ahead=d.days;if(weather.tried)Forecast.take(Forecast.canada(ahead),'canada')}}
  if(m===mood){stale=false;$('#old').hidden=true;deal(first)}
  for(const c of MOODS[m]){const v=d.live[c.key];if(!v)continue;const shown=c===now,n=typeof v==='string'?{yt:v}:v,same=!!c.off===!!n.off&&(n.off||(c.yt===n.yt&&c.tw===n.tw));if(same)continue;
   if(!n.off){c.yt=n.yt;c.tw=n.tw}c.off=n.off;if(c.off&&ON[m]===c){ON[m]=MOODS[m].find(x=>!x.off);if(now===c)now=ON[m]}
   if(m===mood){due=due||shown;names()}}
  if(due&&mode==='active')screen();
  if(d.live.lofi)LOFI.yt=d.live.lofi;
 }));
 if(got[0].status==='rejected'&&!(ALL&&ALL[mood])&&!STORIES.length){stale=true;deal();spare();$('#old').hidden=false}
 asked=true;if(!reading)spare();if(weather.failed)Forecast.gaveUp();
}

/* ---- phones, tablets and very small windows get a short note first. Nothing else loads until they choose to go on, or the window grows ---- */
const SMALL=matchMedia('(hover:none) and (pointer:coarse),(max-width:899px),(max-height:519px)');
function begin(){
 if(!SMALL.matches)return start();
 B.className='gate';$('#gate').hidden=false;
 const go=()=>{SMALL.removeEventListener('change',grew);$('#gate').hidden=true;B.className='opening';start()},grew=()=>{if(!SMALL.matches)go()};
 SMALL.addEventListener('change',grew);$('#anyway').onclick=()=>{go();$('#mode input').focus({preventScroll:true})};
}
function start(){
 try{const v=localStorage.getItem('lookout-vol');if(v in VOL){vol=v;if(v!=='mute')loud=v}}catch(e){}
 try{const m=localStorage.getItem('lookout-mood');if(MOODS[m]){mood=m;now=ON[m]}}catch(e){}
 move.mood=Slider($('#mood'),{name:'Mood',theme:'peaks',col:62,stops:['News','Local','Fun'],pick:i=>{feel(FEEL[i]);if(mode==='forecast')roam?view('drift'):set('active')}});
 move.mode=Slider($('#mode'),{name:'Mode',theme:'water',col:58,stops:['Drift','Wander','Active','Forecast'],pick:i=>set(MODES[i])});
 move.hear=Slider($('#hear'),{name:'What you hear',theme:'wire',col:74,stops:['Nothing','Live video','Music','Lofi Girl'],pick:i=>{use(HEAR[i]);if(HEAR[i]==='video'&&mode!=='active')set('active')}});
 move.vol=Slider($('#vol'),{name:'Volume for everything',theme:'sound',col:62,stops:['Mute all','Very low','Medium','Normal'],tip:'M mutes and unmutes',pick:i=>volume(VOLS[i])});
 marks();Forecast.start({deg});
 tick();setInterval(tick,1000);weather();setInterval(weather,9e5);sound();
 setTimeout(()=>{if(weather.tried)return;weather.tried=true;spare();if(ahead)Forecast.take(Forecast.canada(ahead),'canada')},3000);   /* Open-Meteo is slow today: show Environment Canada's meanwhile */
 refresh();setInterval(()=>{if(!document.hidden)refresh()},6e5);
 /* keep the screen on while Lookout is showing; ask again if the browser lets go */
 let lock=null;const awake=async()=>{if(!navigator.wakeLock||document.hidden||lock&&!lock.released)return;try{lock=await navigator.wakeLock.request('screen')}catch(e){}};
 document.addEventListener('visibilitychange',awake);setInterval(awake,6e4);awake();
 let m='active';try{const v=localStorage.getItem('lookout-mode');if(MODES.includes(v))m=v}catch(e){}set(m);
 $('#pause').hidden=Scene.STILL;$('#pause').onclick=e=>{const b=e.currentTarget,p=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',p);Scene.pause(p)};
 $('#prev').onclick=()=>Scene.step(-1);$('#next').onclick=()=>Scene.step(1);
 $('#chans').onclick=e=>{const b=e.target.closest('[data-c]');if(b){const i=b.dataset.c;watch(MOODS[mood][i]);$(`[data-c="${i}"]`).focus({preventScroll:true})}};
 $('#screen').addEventListener('click',e=>{if(e.target.closest('[data-watch]')){watch(now,true);$('#chans [aria-pressed=true]')?.focus({preventScroll:true})}});
 $('#lofioff').onclick=()=>{use('');$('#hear input').focus({preventScroll:true})};
 const news=$('#news');let down=null,dragged=false;
 news.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')Scene.hold(true)});news.addEventListener('pointerleave',()=>Scene.hold(false));
 /* drag the stories, or the mountains above them, to the left or right. Without the dragstart line the browser may start dragging text instead */
 news.addEventListener('dragstart',e=>e.preventDefault());
 for(const el of [news,$('#scene')]){
 el.addEventListener('pointerdown',e=>{if(e.button||mode==='forecast')return;down={x:e.clientX,id:e.pointerId};dragged=false});
 el.addEventListener('pointermove',e=>{if(!down)return;const d=down.x-e.clientX;if(!dragged&&Math.abs(d)<7)return;if(!dragged){dragged=true;el.setPointerCapture(down.id)}Scene.push(d);down.x=e.clientX});
 for(const t of ['pointerup','pointercancel'])el.addEventListener(t,()=>{down=null;if(el!==news)dragged=false})}
 news.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopPropagation();dragged=false;return}
  const p=e.target.closest('[data-play]'),s=e.target.closest('[data-say]');const story=e.target.closest('article')?.s;if(p)watch(story,true);else if(s)speak(story)},true);
 news.addEventListener('wheel',e=>{e.preventDefault();Scene.push(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)},{passive:false});
 news.addEventListener('focusin',e=>{if(!e.target.matches(':focus-visible'))return;Scene.hold(true);news.scrollLeft=0;const a=e.target.closest('article'),w=a.offsetWidth;if(a.x<0||a.x+w>innerWidth)Scene.show(a.x-Math.max(0,(innerWidth-w)/2))});
 news.addEventListener('focusout',()=>Scene.hold(false));
 addEventListener('pointermove',e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>2)wake()});addEventListener('pointerdown',wake);
 addEventListener('keydown',e=>{wake();if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='m'||e.key==='M'){volume(vol==='mute'?loud:'mute');return}if(e.target.type==='range')return;if(mode==='forecast'&&/^Arrow/.test(e.key))return;if(e.key==='ArrowRight')Scene.step(1);else if(e.key==='ArrowLeft')Scene.step(-1);else if(e.key==='Escape')set('drift')});
 setInterval(()=>{wander();if((mode==='drift'||roam)&&performance.now()>quietAt&&!document.activeElement.matches(':focus-visible'))B.classList.add('quiet')},500);
}
return {start:begin,place,lite:ONE};
})();
