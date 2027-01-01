/* The four sliders in Lookout's header. Each is a real range input (so dragging, clicking, Tab and the arrow keys all work)
   lying invisibly over a small drawing: a flag on the peaks, a boat, a bird on a wire, and a sound wave.
   Slider(place, {name, theme, col, stops, pick}) builds one and returns a function that moves it: move(2). pick(i) runs when someone chooses. */
window.Slider=(()=>{
const LINE='#e6a883',CREAM='#f6efe4',H=30;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="2.6" fill="#0a1628" stroke="${LINE}" stroke-width="1.6"/>`,line=d=>`<path d="${d}" fill="none" stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`;
const THEMES={
 /* a flag planted on whichever peak you're on */
 peaks(c,n){const y=[17,14,18,15],W=c*n;let d='M0 27';for(let i=0;i<n;i++)d+=`L${c*(i+.5)} ${y[i]}L${c*(i+1)} ${i<n-1?26:27}`;
  return {y:i=>y[i],back:`<path d="${d}V${H}H0z" fill="#24497a"/>${line(d)}${y.slice(0,n).map((v,i)=>dot(c*(i+.5),v)).join('')}`,
   thumb:`<path d="M0 0V-13" stroke="${CREAM}" stroke-width="1.8" stroke-linecap="round"/><path d="M.8-13L12-9.500.8-6z" fill="${CREAM}"/><circle r="3.200" fill="${LINE}"/>`}},
 /* calm water on the left, livelier on the right, and a lighthouse to see ahead from */
 water(c,n){const W=c*n;let d='M0 22',e='M0 27';for(let x=2;x<=W;x+=2){const a=3.2*Math.max(0,(x/W-.38)/.62);d+=`L${x} ${(22+Math.sin(x*.42)*a).toFixed(1)}`;e+=`L${x} ${(27+Math.sin(x*.42+2)*a*.5).toFixed(1)}`}
  return {y:()=>20,back:`<path d="${d}V${H}H0z" fill="#24497a"/>${line(d)}<path d="${e}" fill="none" stroke="#5f86b8" stroke-width="1.300"/>${n>2?`<path d="M${W-14} 21l1.500-14h5l1.500 14z" fill="${CREAM}"/><path d="M${W-13.300} 7h6.600v-3.500l-3.300-2.500-3.300 2.500z" fill="${LINE}"/><path d="M${W-13} 13h6" stroke="${LINE}" stroke-width="2"/>`:''}`,
   thumb:`<path d="M-9-1H9L5.500 4H-5.500z" fill="${LINE}"/><path d="M-1-3V-17L-8-3z" fill="${CREAM}"/><path d="M1-3V-14L7-3z" fill="${CREAM}" opacity=".8"/>`}},
 /* a bird that sits by what you're hearing */
 wire(c,n){const W=c*n,y=x=>18+7*(1-((x/W-.5)*2)**2)-3;let d=`M0 ${y(0)}`;for(let x=6;x<=W;x+=6)d+=`L${x} ${y(x).toFixed(1)}`;
  return {y:i=>y(c*(i+.5)),back:line(d)+Array.from({length:n},(_,i)=>dot(c*(i+.5),y(c*(i+.5)))).join(''),
   thumb:`<path d="M-2 0V-3M2 0V-3" stroke="${CREAM}" stroke-width="1.300"/><path d="M-13-1L-5-9C-3-13 1-14.500 4-14.200A4 4 0 0 1 8.600-11L12-9.800 8.500-8.500C8-4.500 4-2.200 0-2.200-4-2.200-6-3.500-7-4.500z" fill="${CREAM}"/><circle cx="5" cy="-11" r="1" fill="#0a1628"/>`}},
 /* a sound wave, silent on the left and loud on the right. It lights up as far as you've turned it */
 sound(c,n){const W=c*n;let bars='';for(let x=4;x<W-2;x+=5){const k=Math.floor(x/c),p=x/W,swing=.45+.55*Math.abs(Math.sin(x*.21)*Math.cos(x*.083+1)),h=[0,6,14,23][k]*swing+2.400;
   bars+=`<rect class="bar" data-k="${k}" x="${(x-1.3).toFixed(1)}" y="${(15.500-h/2).toFixed(1)}" width="2.600" height="${h.toFixed(1)}" rx="1.300"/>`}
  return {y:()=>15.500,back:bars,thumb:`<path d="M0-13.500V13.500" stroke="#0a1628" stroke-width="7"/><path d="M0-13V13" stroke="${CREAM}" stroke-width="2.600" stroke-linecap="round"/><circle r="4.600" fill="${CREAM}"/>`}}
};
return (el,{name,theme,col,stops,pick,tip})=>{
 const n=stops.length,W=col*n,t=THEMES[theme](col,n);
 el.className=`slider ${theme}`;el.style.cssText=`width:${W+3}px;--col:${col}px`;if(tip)el.title=tip;
 el.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${t.back}<g class="thumb">${t.thumb}</g></svg><div aria-hidden="true">${stops.map(s=>`<span>${s}</span>`).join('')}</div><input type="range" min="0" max="${n-1}" step="1" aria-label="${name}">`;
 const input=el.querySelector('input'),thumb=el.querySelector('.thumb'),spans=el.querySelectorAll('span'),bars=el.querySelectorAll('.bar');let at=-1;
 const draw=i=>{thumb.style.transform=`translate(${col*(i+.5)}px,${t.y(i)}px)`;el.dataset.at=i;input.setAttribute('aria-valuetext',stops[i]);spans.forEach((s,k)=>s.classList.toggle('on',k===i));bars.forEach(b=>b.classList.toggle('lit',i>0&&b.dataset.k<=i))};
 const move=i=>{at=i;input.value=i;draw(i)};
 input.addEventListener('input',()=>draw(+input.value));                     /* follows your hand… */
 input.addEventListener('change',()=>{const i=+input.value;if(i!==at){at=i;pick(i)}if(!input.matches(':focus-visible'))input.blur()});   /* …and takes effect when you let go */
 /* TV remotes and some touch screens send a bare click, which a range input ignores: go to the stop that was pressed */
 let moved=0;input.addEventListener('input',()=>moved=performance.now());
 input.addEventListener('click',e=>{if(!e.clientX||performance.now()-moved<500)return;const i=Math.max(0,Math.min(n-1,Math.floor((e.clientX-input.getBoundingClientRect().left)/col)));if(i!==at){move(i);pick(i)}});
 move(0);return move;
};
})();
