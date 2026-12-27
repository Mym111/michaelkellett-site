/* The sketchbook on the introduction page. A click picks it up: /story loads in a clear frame over this page, starts exactly where the
   little book lies, grows until its cover fills the middle of the screen, and opens. Closing it flies it back to its spot.
   The link is an ordinary link to /story for everything else: new tabs, no scripts, and people who ask for less motion. */
(()=>{
 const link=document.querySelector('.mybook');if(!link)return;
 const thumb=link.querySelector('.bookpic'),root=document.documentElement,title=document.title,calm=matchMedia('(prefers-reduced-motion: reduce)');
 let f=null,start=null,wanted=false,open=false,late=0,closing=false,put=-1e4;

 /* where the little book is on the screen: its middle, size and tilt, counting the tilt of the page it lies on */
 const place=()=>{let a=0;for(let e=thumb;e;e=e.parentElement){const s=getComputedStyle(e);if(s.rotate!=='none')a+=parseFloat(s.rotate);if(s.transform!=='none'){const m=new DOMMatrix(s.transform);a+=Math.atan2(m.b,m.a)*180/Math.PI}}
  const r=thumb.getBoundingClientRect(),t=Math.abs(a)*Math.PI/180,w=thumb.offsetWidth,h=thumb.offsetHeight,k=r.width/(w*Math.cos(t)+h*Math.sin(t));
  return{x:r.x+r.width/2,y:r.y+r.height/2,w:w*k,h:h*k,a}};

 function fetchBook(){                                         /* get it ready out of sight, on the first sign of interest */
  if(f||calm.matches)return;
  f=document.createElement('iframe');f.className='storyin';f.title='My story';f.src='/story';document.body.append(f);
 }
 function lift(){
  if(!start||!wanted||open)return;open=true;clearTimeout(late);
  const bar=innerWidth-root.clientWidth;root.style.overflow='hidden';if(bar)document.body.style.paddingRight=bar+'px';   /* the scroll bar goes, the page stays put */
  f.style.visibility="visible";f.classList.add("up");start();
 }
 function pick(){if(wanted)return;wanted=true;link.classList.add('held');fetchBook();late=setTimeout(()=>{if(!open)location.replace('/story')},9000);lift()}
 function tidy(){
  clearTimeout(late);if(f)f.remove();const was=open;f=start=null;wanted=open=closing=false;link.classList.remove('held','gone');document.title=title;
  root.style.overflow='';document.body.style.paddingRight='';[...document.body.children].forEach(e=>{if(e.dataset.under){delete e.dataset.under;e.inert=false}});
  if(was){put=performance.now();link.focus({preventScroll:true,focusVisible:false})}
 }
 /* what the story asks of this page (story.js) */
 window.storyDesk={place,
  ready(go){start=go;lift()},
  up(){link.classList.add('gone');document.title='My story · Michael Kellett';[...document.body.children].forEach(e=>{if(e!==f&&!e.inert){e.dataset.under=1;e.inert=true}});f.contentWindow.focus()},
  closing(){closing=true;f.classList.remove('up')},
  done(){const back=history.state&&history.state.story;tidy();if(back)history.back()},
  fail(){location.replace('/story?still')}};

 link.addEventListener('pointerenter',()=>{if(performance.now()-put>1500)fetchBook()});   /* not when the book is put back under a resting pointer */
 link.addEventListener('touchstart',fetchBook,{passive:true});
 link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))fetchBook()});
 link.addEventListener('click',e=>{if(calm.matches||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;e.preventDefault();if(wanted)return;history.pushState({story:1},'','/story');pick()});
 /* Back closes the book, Forward picks it up again */
 addEventListener('popstate',()=>{const there=history.state&&history.state.story;
  if(there){if(calm.matches)location.reload();else pick()}
  else if(open&&!closing){if(!f.contentWindow.closeStory||!f.contentWindow.closeStory())tidy()}
  else if(wanted&&!open)tidy()});
})();
