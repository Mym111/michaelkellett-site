/* Lookout. Three frames: headlines along the mountains, the drifting scene, and a live video.
   Active shows all three; Drift leaves out the video. Stories are in feed.js, drawings in art.js, the landscape in scene.js. */
window.Lookout=(()=>{
const $=s=>document.querySelector(s),B=document.body;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORIES=FEED.filter(s=>!s.live),CHANNELS=FEED.filter(s=>s.live);
/* claude.ai previews block outside pictures and players. Anywhere else, both load in place. */
const open=!/claude|anthropic/i.test(location.hostname)&&/^http/.test(location.protocol);
const picture=s=>ART[s.art]+(open&&(s.yt||s.img)?`<img alt="" draggable="false" src="${esc(s.yt?`https://i.ytimg.com/vi/${s.yt}/hqdefault.jpg`:s.img)}" onerror="this.remove()">`:'');

/* ---- headlines: each one rides inside its own mountain. scene.js says where the mountains are ---- */
const cards=new Map();
function place(at,top){
 const g=innerHeight-top;if(!(Math.abs(g-place.g)<.5)){place.g=g;document.documentElement.style.setProperty('--ground',g.toFixed(0)+'px')}
 const seen=new Set();
 for(const [m,x,w] of at){if(x+w<-20)continue;seen.add(m);let a=cards.get(m);
  if(!a){const i=((m%STORIES.length)+STORIES.length)%STORIES.length,s=STORIES[i];a=document.createElement('article');a.dataset.i=i;
   a.innerHTML=`<div>${s.yt?`<button class="pic" data-play="${i}" aria-label="Play video: ${esc(s.t)}">${picture(s)}<i></i></button>`:`<span class="pic">${picture(s)}</span>`}<h2>${esc(s.t)}</h2><p>${esc(s.say)}</p><nav><a href="${esc(s.u)}" target="_blank" rel="noopener" draggable="false">Read at ${esc(s.src)}</a>${voice?`<button data-say="${i}">${saying===i?'Stop':'Listen'}</button>`:''}</nav></div>`;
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
const voice=window.speechSynthesis;let saying=-1;
function label(){document.querySelectorAll('[data-say]').forEach(b=>b.textContent=+b.dataset.say===saying?'Stop':'Listen')}
function hush(){saying=-1;if(voice)voice.cancel();DriftMusic.duck(false);label()}
function speak(i){if(saying===i)return hush();voice.cancel();saying=i;const s=STORIES[i],u=new SpeechSynthesisUtterance(`${s.t}. ${s.say}`);u.rate=.96;
 const v=voice.getVoices().filter(v=>/^en/i.test(v.lang));u.voice=v.find(v=>/natural|neural|google/i.test(v.name))||v.find(v=>v.lang==='en-CA')||v[0]||null;
 u.onend=u.onerror=()=>{if(saying===i){saying=-1;DriftMusic.duck(false);label()}};DriftMusic.duck(true);voice.speak(u);label()}
function music(){DriftMusic.on?DriftMusic.stop():DriftMusic.start();$('#music').setAttribute('aria-pressed',DriftMusic.on)}

/* ---- modes ---- */
let mode='',quietAt=0;
const wake=()=>{B.classList.remove('quiet');quietAt=performance.now()+4000};
function set(m,play){if(m===mode)return;mode=m;B.className=m;hush();wake();screen(play);
 $('#goDrift').setAttribute('aria-pressed',m==='drift');$('#goActive').setAttribute('aria-pressed',m==='active');
 try{localStorage.setItem('lookout-mode',m)}catch(e){}}

function start(){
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
  const p=e.target.closest('[data-play]'),s=e.target.closest('[data-say]');if(p)watch(STORIES[p.dataset.play]);else if(s)speak(+s.dataset.say)},true);
 news.addEventListener('wheel',e=>{e.preventDefault();Scene.push(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)},{passive:false});
 news.addEventListener('focusin',e=>{if(!e.target.matches(':focus-visible'))return;Scene.hold(true);news.scrollLeft=0;const a=e.target.closest('article'),w=a.offsetWidth;if(a.x<0||a.x+w>innerWidth)Scene.show(a.x-Math.max(0,(innerWidth-w)/2))});
 news.addEventListener('focusout',()=>Scene.hold(false));
 addEventListener('pointermove',e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>2)wake()});addEventListener('pointerdown',wake);
 addEventListener('keydown',e=>{wake();if(e.target.closest('#chans')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowRight')Scene.step(1);else if(e.key==='ArrowLeft')Scene.step(-1);else if(e.key==='Escape')set('drift')});
 setInterval(()=>{if(mode==='drift'&&performance.now()>quietAt&&!document.activeElement.matches(':focus-visible'))B.classList.add('quiet')},500);
}
return {start,place};
})();
