/* The practice run on ai.html. Everything is scripted: no AI is called and nothing is sent or saved.
   Stops live in the address (#stop-1 to #stop-6), so the browser's Back button goes back one stop. */
(()=>{
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const button=(text,fn,cls='pick')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',()=>fn(b));return b};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the six stops ---------- */
const STOPS=[
 {name:'What it is',word:'Model',means:'The part of an AI that learned from all that writing and does the guessing.',x:80,y:140,p:0},
 {name:'Say hello',word:'Prompt',means:'Whatever you type or say to an AI.',x:240,y:118,p:.21},
 {name:'Ask well',word:'Context',means:'The details you add so the answer fits you.',x:400,y:98,p:.41},
 {name:'Catch a mistake',word:'Hallucination',means:'When an AI makes something up and sounds sure about it.',x:560,y:80,p:.61},
 {name:'Stay safe',word:'Deepfake',means:'A fake voice, photo or video made with AI to look or sound real.',x:730,y:62,p:.82},
 {name:'Try the real thing',word:'Chatbot',means:'An app you have a conversation with, like the ones above.',x:890,y:38,p:1}];
const did=new Set();let now=0;

const define=(s,box)=>{box.append(el('dt','',s.word),el('dd','',s.means));return box};
STOPS.forEach((s,i)=>{
 const a=el('a');a.href='#stop-'+(i+1);a.style.setProperty('--x',s.x/10+'%');a.style.setProperty('--y1',s.y/1.9+'%');
 a.append(el('span','',i+1));const li=el('li');li.append(a);$('pins').append(li);
 if(i<5){const won=$('s'+(i+1)).querySelector('.won');won.append(define(s,el('dl','word')))}
 $('know').append(define(s,el('div')));
});

const paint=()=>{
 const pins=$('pins').querySelectorAll('a');
 pins.forEach((a,i)=>{const n=i+1;a.classList.toggle('did',did.has(n));
  n===now?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current');
  a.setAttribute('aria-label','Stop '+n+', '+STOPS[i].name+(did.has(n)?', done':''))});
 if(!now)return;
 const c=$('course');c.style.setProperty('--p',STOPS[now-1].p);c.style.setProperty('--up',now/6);
 const last=now===6,next=$('next');
 $('back').href=now>1?'#stop-'+(now-1):'#cover';
 next.href=last?'#talk':'#stop-'+(now+1);
 next.textContent=last?'Ask about coaching':did.has(now)?'Next: '+STOPS[now].name:'Skip this one';
 next.classList.toggle('go',last||did.has(now));next.classList.toggle('ghost',!last&&!did.has(now));
};
const finish=n=>{if(did.has(n))return;did.add(n);const w=$('s'+n).querySelector('.won');if(w)w.hidden=false;paint()};

const route=first=>{
 const m=/^#stop-([1-6])$/.exec(location.hash);
 /* #talk is a link within the page, so it keeps whichever view is open */
 if(!m&&location.hash==='#talk'&&!first)return;
 const was=now;now=m?+m[1]:0;
 $('cover').hidden=!!now;$('course').hidden=!now;
 $('read').hidden=!!now;$('talk').hidden=now>0&&now<6;
 for(let i=1;i<=6;i++)$('s'+i).hidden=i!==now;
 paint();
 if(now){$('course').scrollIntoView();$('s'+now).querySelector('h2').focus({preventScroll:true})}
 else if(was){scrollTo(0,0);$('start').focus({preventScroll:true})}
};
addEventListener('hashchange',()=>route(false));

/* ---------- 1: guess the next word ---------- */
{const GAPS=[['For breakfast I had toast and ',['jam','eggs','shoelaces']],[' with a hot cup of ',['coffee','tea','gravel']],[', and then I went for a ',['walk','drive','piano']]];
 const ODD=['shoelaces','gravel','piano'],got=[];
 const draw=()=>{const s=$('say');s.replaceChildren();
  GAPS.forEach(([t],i)=>{if(i>got.length)return;s.append(t);s.append(i<got.length?el('mark','',got[i]):el('i'))});
  if(got.length===3)s.append('.');
  $('words').replaceChildren(...(got.length<3?GAPS[got.length][1].map(w=>button(w,()=>{got.push(w);draw();if(got.length<3)$('words').firstChild.focus();else{
    const odd=got.filter(x=>ODD.includes(x));$('odd').textContent=odd.length?'You picked “'+odd[0]+'”! AI makes odd choices now and then, too.':'';$('odd').hidden=!odd.length;finish(1);$('words').firstChild.focus({preventScroll:true})}})):[button('Try different words',()=>{got.length=0;draw();$('words').firstChild.focus()})]))};
 draw();}

/* ---------- 2: practice chat ---------- */
{const TALKS=[
  {q:'What can I make with eggs, potatoes and an onion?',a:'A Spanish omelette would be lovely. Slice the potatoes and onion thinly and cook them slowly in oil until they\'re soft. Stir them into beaten eggs, then cook until set.\n\nWould you like amounts for two people?',
   more:[['Yes please, for two','You\'ll need 4 eggs, 2 medium potatoes, 1 small onion, a few spoonfuls of oil and a pinch of salt. Allow about 40 minutes.'],['I don\'t like onion','No problem, leave it out. A handful of cheese or some leftover vegetables would be good instead.']]},
  {q:'What is “the cloud”? Keep it simple.',a:'It\'s other people\'s computers, looking after your things. When your photos are “in the cloud”, a company stores them in its own building and sends them to your phone over the internet.',
   more:[['Can I see them on another computer?','Usually, yes. Sign in there with the same account and your photos should show up.'],['Explain it like I\'m ten','Imagine a locker in another town. You put your drawings inside, and you can look at them from any phone, as long as you know the locker code.']]},
  {q:'Help me thank my neighbour for shovelling my driveway.',a:'Here\'s a note you could use:\n\n“Thank you so much for shovelling my driveway. It was a kind surprise and it made my whole day easier. I\'m lucky to have you next door.”',
   more:[['Make it shorter','“Thank you for shovelling my driveway. You made my day!”'],['Make it funnier','“Thank you for shovelling my driveway. My back sends its love, and my shovel says you can visit any time.”']]}];
 const log=$('chat'),asks=$('asks');
 const add=(who,text)=>{const p=el('p',who);if(who==='ai')p.append(el('b','','Practice AI'));p.append(text);log.append(p);return p};
 const reply=(q,a,then)=>{add('me',q);asks.replaceChildren();
  const wait=el('p','ai');const d=el('span','dots');d.append(el('i'),el('i'),el('i'));wait.append(d);wait.setAttribute('aria-hidden','true');log.append(wait);
  setTimeout(()=>{wait.remove();add('ai',a);then();asks.firstChild.focus({preventScroll:true});
   if(now===2)asks.lastChild.scrollIntoView({block:'nearest',behavior:calm?'auto':'smooth'})},calm?300:1100)};
 const start=()=>{log.replaceChildren();add('ai','Hello! What can I help you with today?');
  asks.replaceChildren(...TALKS.map(t=>button(t.q,()=>reply(t.q,t.a,()=>
   asks.replaceChildren(...t.more.map(([q,a])=>button(q,()=>reply(q,a,()=>{asks.replaceChildren(button('Ask something else',()=>{start();asks.firstChild.focus()}));finish(2)}))))))))};
 start();}

/* ---------- 3: add details ---------- */
{const OUT=['Happy birthday! Wishing you a wonderful day and a great year ahead.',
  'Happy 70th, Carol! I\'m so glad you\'re my sister. Have a wonderful day.',
  'Happy birthday! I hope your day is as lovely as your garden.',
  'Happy 70th, Carol! Everything you look after grows, and that includes me. I\'m so glad you\'re my sister.',
  'Happy birthday! You\'re not getting older. You\'re just getting harder to shop for.',
  'Happy 70th, Carol! I know all the family stories, and I promise to tell only half of them today.',
  'Happy birthday! May your tomatoes be huge and your weeds be someone else\'s problem.',
  'Happy 70th, Carol! Seventy years old and still playing in the dirt. I\'m proud to be related to you, and I expect tomatoes.'];
 const boxes=[...$('adds').querySelectorAll('input')];
 const go=()=>{const n=boxes.reduce((t,b)=>t+(b.checked?+b.value:0),0);$('out').textContent=OUT[n];if(n===7)finish(3)};
 boxes.forEach(b=>{b.checked=false;b.addEventListener('change',go)});go();}

/* ---------- 4: find the wrong fact ---------- */
{const FACTS=[['Canada has ten provinces and three territories.'],['The capital city is Ottawa.'],['The maple leaf flag first flew in 1867.',true],['Toronto is the city with the most people.']];
 const say=$('fact');
 $('facts').append(...FACTS.map(([t,wrong])=>button(t,b=>{
  if(wrong){for(const x of $('facts').children)x.disabled=true;b.classList.add('yes');say.textContent='You found it! The maple leaf flag first flew in 1965. The answer sounded sure, but it was almost a hundred years off.';finish(4)}
  else{b.disabled=true;say.textContent='That one is true. Try another.';[...$('facts').children].find(x=>!x.disabled).focus()}})));}

/* ---------- 5: what to share ---------- */
{const OK='Fine to share',NO='Keep it private';
 const ITEMS=[['A soup recipe you\'d like to change',OK,'Recipes are a great thing to ask about.'],
  ['Your bank password',NO,'Never share a password, not even with a chatbot that asks nicely.'],
  ['Ideas for a weekend away',OK,'Trip ideas are fine. Just leave out your passport and card numbers.'],
  ['A photo of your health card',NO,'Keep cards and ID numbers to yourself. The same goes for your Social Insurance Number.']];
 const HANG='Hang up and call him back',SEND='Send the money';let i=0;
 const show=()=>{const call=i===ITEMS.length;
  $('item').textContent=call?'The phone rings. It\'s your grandson\'s voice. He\'s in trouble, he needs money now, and he says not to tell anyone.':ITEMS[i][0];
  $('safe').replaceChildren(...(call?[SEND,HANG]:[OK,NO]).map(t=>button(t,()=>call?end(t):pick(t))))};
 const pick=t=>{const [,right,why]=ITEMS[i];$('fb').textContent=(t===right?'That\'s right. ':'Not quite. ')+why;i++;show();$('item').focus({preventScroll:true})};
 const end=t=>{$('fb').textContent=(t===HANG?'That\'s right. ':'This one fools a lot of people. ')+'AI can copy a voice. Hang up, then call him on the number you already have.';
  $('item').textContent='That\'s all of them.';$('safe').replaceChildren(button('Go through them again',()=>{i=0;$('fb').textContent='';show();$('item').focus({preventScroll:true})}));$('item').focus({preventScroll:true});finish(5)};
 show();}

/* ---------- 6: where next ---------- */
{const AIMS={'Everyday help':['Plan three easy suppers for two people. We don\'t eat fish.','Make me a packing list for a week at a cottage in July.','Explain how to clean a washing machine, step by step.'],
  'Writing':['Help me write a polite note asking my landlord to fix a tap.','Write a short toast for my friend\'s retirement party. He loves fishing.','Help me write down a story from my childhood. Ask me one question at a time.'],
  'Learning':['Explain how a heat pump works, using everyday words.','Teach me ten useful Spanish phrases for a holiday.','I\'d like to start birdwatching. What do I need to know first?'],
  'Just for fun':['Write a silly poem about a cat who runs a hardware store.','Give me a ten-question quiz about 1970s music, one question at a time.','Suggest five films for someone who loves old mysteries.']};
 const list=$('try');
 $('aims').append(...Object.keys(AIMS).map(k=>{const b=button(k,()=>{
  for(const x of $('aims').children)x.setAttribute('aria-pressed',x===b);
  list.replaceChildren(...AIMS[k].map(t=>{const li=el('li');const c=button('Copy',async()=>{
    try{await navigator.clipboard.writeText(t);c.textContent='Copied'}catch{getSelection().selectAllChildren(li.firstChild);c.textContent='Selected'}
    setTimeout(()=>c.textContent='Copy',2500)},'btn ghost');
   li.append(el('span','',t),c);return li}));
  list.hidden=false;finish(6)});b.setAttribute('aria-pressed','false');return b}));}

$('print').addEventListener('click',()=>print());
route(true);
})();
