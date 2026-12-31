/* Lookout. Three frames: headlines along the mountains, the drifting scene, and a live video.
   Active shows all three; Drift leaves out the video. Stories come from /api/lookout, channels are in feed.js, drawings in art.js, the landscape in scene.js. */
window.Lookout=(()=>{
const $=s=>document.querySelector(s),B=document.body;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let STORIES=[],stale=false;for(const c of CHANNELS)c.live=1;
/* claude.ai previews block outside pictures and players. Anywhere else, both load in place. */
const open=!/claude|anthropic/i.test(location.hostname)&&/^http/.test(location.protocol);
const picture=s=>ART[s.art||'live']+(open&&(s.yt||s.img)?`<img alt="" draggable="false" referrerpolicy="no-referrer" src="${esc(s.yt?`https://i.ytimg.com/vi/${s.yt}/hqdefault.jpg`:s.img)}" onerror="this.remove()">`:'');

const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?`${m} min ago`:m<1440?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} d ago`};

/* ---- headlines: each one rides inside its own mountain. scene.js says where the mountains are ---- */
const cards=new Map();
function place(at,top){
 if(!STORIES.length)return;const g=innerHeight-top;if(!(Math.abs(g-place.g)<.5)){place.g=g;document.documentElement.style.setProperty('--ground',g.toFixed(0)+'px')}
 const seen=new Set();
 for(const [m,x,w] of at){if(x+w<-20)continue;seen.add(m);let a=cards.get(m);
  if(!a){const i=((m%STORIES.length)+STORIES.length)%STORIES.length,s=STORIES[i];a=document.createElement('article');a.s=s;
   a.innerHTML=`<div>${s.yt?`<button class="pic" data-play aria-label="Play video: ${esc(s.t)}">${picture(s)}<i></i></button>`:`<span class="pic">${picture(s)}</span>`}<h2>${esc(s.t)}</h2><p>${esc(s.say)}</p><nav><a href="${esc(s.u)}" target="_blank" rel="noopener" draggable="false">Read at ${esc(s.src)}</a>${s.at?`<span>${ago(s.at)}</span>`:''}${voice?`<button data-say>${saying===s?'Stop':'Listen'}</button>`:''}</nav></div>`;
   cards.set(m,a);$('#news').append(a)}
  a.style.width=w+'px';a.style.transform=`translateX(${x.toFixed(1)}px)`;a.x=x}
 for(const [m,a] of cards)if(!seen.has(m)&&!a.contains(document.activeElement)){a.remove();cards.delete(m)}
}

/* ---- the video frame ---- */
let now=CHANNELS[0];
function screen(play){
 const s=now,el=$('#screen'),url=`https://www.youtube.com/watch?v=${encodeURIComponent(s.yt)}`;
 $('#chans').innerHTML=CHANNELS.map((c,i)=>`<button data-c="${i}" aria-pressed="${c===s}">${esc(c.t)}</button>`).join('')+(open?`<a href="${url}" target="_blank" rel="noopener">Won’t play? Open on YouTube</a>`:'');
 if(mode!=='active'){el.innerHTML='';return}
 /* a channel starts by itself with the sound off; anything you pressed plays with sound */
 el.innerHTML=open?`<iframe title="${esc(s.t)}" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(s.yt)}?autoplay=1&playsinline=1&rel=0${play?'':'&mute=1'}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
  :`${picture(s)}<div class="cap"><div><h2>${esc(s.t)}</h2><p>${esc(s.live?s.say:'From '+s.from)}</p></div><a href="${url}" target="_blank" rel="noopener">${s.live?'Watch live':'Play'} on YouTube</a></div>`;
}
function watch(s){now=s;hush();if(DriftMusic.on)music();if(mode!=='active')set('active',true);else screen(true)}

/* ---- sound ---- */
const voice=window.speechSynthesis;let saying=null;
function label(){document.querySelectorAll('[data-say]').forEach(b=>b.textContent=b.closest('article').s===saying?'Stop':'Listen')}
function hush(){saying=null;if(voice)voice.cancel();DriftMusic.duck(false);label()}
function speak(s){if(saying===s)return hush();voice.cancel();saying=s;const u=new SpeechSynthesisUtterance(`${s.t}. ${s.say}`);u.rate=.96;
 const v=voice.getVoices().filter(v=>/^en/i.test(v.lang));u.voice=v.find(v=>/natural|neural|google/i.test(v.name))||v.find(v=>v.lang==='en-CA')||v[0]||null;
 u.onend=u.onerror=()=>{if(saying===s){saying=null;DriftMusic.duck(false);label()}};DriftMusic.duck(true);voice.speak(u);label()}
function music(){DriftMusic.on?DriftMusic.stop():DriftMusic.start();$('#music').setAttribute('aria-pressed',DriftMusic.on)}

/* ---- modes ---- */
let mode='',quietAt=0;
const wake=()=>{B.classList.remove('quiet');quietAt=performance.now()+4000};
function set(m,play){if(m===mode)return;mode=m;B.className=m;hush();wake();screen(play);
 $('#goDrift').setAttribute('aria-pressed',m==='drift');$('#goActive').setAttribute('aria-pressed',m==='active');
 try{localStorage.setItem('lookout-mode',m)}catch(e){}}

/* ---- fresh stories: now, and every ten minutes. Mountains already in view keep the story they have ---- */
async function refresh(){
 if(!open){STORIES=FEED;return}
 try{const r=await fetch('/api/lookout',{signal:AbortSignal.timeout(15000)}),d=await r.json();if(!d.stories.length)throw 0;
  if(stale){for(const a of cards.values())a.remove();cards.clear();stale=false;$('#old').hidden=true}
  STORIES=d.stories;for(const c of CHANNELS){const id=d.live[c.key];if(id&&id!==c.yt){c.yt=id;if(c===now&&mode==='active')screen()}}
 }catch(e){if(!STORIES.length){STORIES=FEED;stale=true;$('#old').hidden=false}}
}

function start(){
 refresh();setInterval(()=>{if(!document.hidden)refresh()},6e5);
 let m='active';try{m=localStorage.getItem('lookout-mode')==='drift'?'drift':'active'}catch(e){}set(m);
 $('#goDrift').onclick=()=>set('drift');$('#goActive').onclick=()=>set('active');$('#music').onclick=music;
 $('#prev').onclick=()=>Scene.step(-1);$('#next').onclick=()=>Scene.step(1);
 $('#chans').onclick=e=>{const b=e.target.closest('[data-c]');if(b){const i=b.dataset.c;watch(CHANNELS[i]);$(`[data-c="${i}"]`).focus({preventScroll:true})}};
 const news=$('#news');let down=null,dragged=false;
 news.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')Scene.hold(true)});news.addEventListener('pointerleave',()=>Scene.hold(false));
 news.addEventListener('pointerdown',e=>{down={x:e.clientX,id:e.pointerId};dragged=false});
 news.addEventListener('pointermove',e=>{if(!down)return;const d=down.x-e.clientX;if(!dragged&&Math.abs(d)<7)return;if(!dragged){dragged=true;news.setPointerCapture(down.id)}Scene.push(d);down.x=e.clientX});
 for(const t of ['pointerup','pointercancel'])news.addEventListener(t,()=>down=null);
 news.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopPropagation();dragged=false;return}
  const p=e.target.closest('[data-play]'),s=e.target.closest('[data-say]');const story=e.target.closest('article')?.s;if(p)watch(story);else if(s)speak(story)},true);
 news.addEventListener('wheel',e=>{e.preventDefault();Scene.push(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)},{passive:false});
 news.addEventListener('focusin',e=>{if(!e.target.matches(':focus-visible'))return;Scene.hold(true);news.scrollLeft=0;const a=e.target.closest('article'),w=a.offsetWidth;if(a.x<0||a.x+w>innerWidth)Scene.show(a.x-Math.max(0,(innerWidth-w)/2))});
 news.addEventListener('focusout',()=>Scene.hold(false));
 addEventListener('pointermove',e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>2)wake()});addEventListener('pointerdown',wake);
 addEventListener('keydown',e=>{wake();if(e.target.closest('#chans')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowRight')Scene.step(1);else if(e.key==='ArrowLeft')Scene.step(-1);else if(e.key==='Escape')set('drift')});
 setInterval(()=>{if(mode==='drift'&&performance.now()>quietAt&&!document.activeElement.matches(':focus-visible'))B.classList.add('quiet')},500);
}
return {start,place};
})();
