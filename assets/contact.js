/* Contact form, shared by services.html, contact.html and ai.html.
   The form appears only when /api/contact says it is set up; until then the email button shows. */
(()=>{const $=id=>document.getElementById(id),form=$('form'),st=$('fs'),send=$('send');const to='hello@michaelkellett.com';let token='',wid=null,waiting=false;
 const say=(t,ok)=>{st.textContent=t;st.classList.toggle('ok',!!ok)};
 const failed="That didn't go through. Your message is still here, so please try again, or email "+to+'.';
 $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(to);$('addr').textContent='Copied: '+to}catch{$('addr').textContent='Please copy it from here: '+to}});
 /* Quick-start buttons (services.html): put a short outline in the message box, ready to fill in */
 const fills=[...document.querySelectorAll('[data-fill]')],untouched=v=>fills.some(b=>b.dataset.fill.trim()===v.trim());
 for(const b of fills)b.addEventListener('click',()=>{const m=$('fm'),own=m.value.trim()&&!untouched(m.value)?m.value.trimEnd()+'\n\n':'';
  m.value=own+b.dataset.fill;m.dispatchEvent(new Event('input'));
  /* cursor goes to the end of the first line to fill in */
  const at=m.value.indexOf(': ',own.length)+2;m.focus();m.setSelectionRange(at,at)});
 const digits=v=>v.replace(/\D/g,'').length;
 const fields=[['fn','fne',v=>!!v],['fc','fce',v=>/^\S+@\S+\.\S+$/.test(v)||digits(v)>=7],['fm','fme',v=>!!v&&!untouched(v)]];
 const check=([i,e,ok])=>{const good=ok($(i).value.trim());$(e).hidden=good;good?$(i).removeAttribute('aria-invalid'):$(i).setAttribute('aria-invalid','true');return good};
 for(const f of fields)$(f[0]).addEventListener('input',()=>{if($(f[0]).hasAttribute('aria-invalid'))check(f)});
 const busy=b=>{send.disabled=b;send.textContent=b?'Sending…':'Send'};
 const post=async()=>{waiting=false;busy(true);say('');
  const t=token;token='';
  try{const r=await fetch('/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({page:location.pathname,...Object.fromEntries(new FormData(form)),token:t})});
   if(!r.ok)throw 0;
   form.hidden=true;say("Thanks, I've got your message. I'll get back to you.",true);st.focus()}
  catch{turnstile.reset(wid);say(failed)}
  busy(false)};
 form.addEventListener('submit',e=>{e.preventDefault();const bad=fields.filter(f=>!check(f));
  if(bad.length){$(bad[0][0]).focus();return}
  if(token)post();else{waiting=true;say('Checking that you\'re not a robot. If a box appears above, please tick it.')}});
 const load=src=>new Promise((y,n)=>{const s=document.createElement('script');s.src=src;s.onload=y;s.onerror=n;document.head.append(s)});
 (async()=>{try{const c=await(await fetch('/api/contact')).json();if(!c.ready)return;
  await load('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
  form.hidden=false;$('direct').classList.add('small');
  wid=turnstile.render('#ts',{sitekey:c.siteKey,theme:'dark',size:'flexible',appearance:'interaction-only','response-field':false,
   callback:t=>{token=t;if(waiting)post()},'expired-callback':()=>{token=''},'error-callback':()=>{token='';if(waiting){waiting=false;say(failed)}return true}});
 }catch{form.hidden=true;$('direct').classList.remove('small')}})();})();
