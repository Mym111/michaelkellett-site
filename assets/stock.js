/* Stock & Inventory Tracker: the sums behind inventory.html. No page code here, and nothing is sent anywhere.
   Days are whole numbers (days since 1 Jan 1970) so time zones and clock changes can't shift them.
   A store is {name, set:{lead,cushion,cover,cur}, products:[{id,n,cat,cost,rop}], moves:[[productId, day, type, qty], ...]} */
window.Stock=(()=>{
 const MAX_DAYS=1095;
 /* dir: +1 adds stock, -1 removes it, 0 = signed amount as entered, '=' = a count that replaces the running total */
 const TYPES={
  sold:{label:'Sold',dir:-1},in:{label:'Received',dir:1},loss:{label:'Damaged or lost',dir:-1},
  ret:{label:'Returned by customer',dir:1},count:{label:'Stock count',dir:'='},adj:{label:'Adjustment',dir:0}};
 const DEFAULTS={lead:7,cushion:7,cover:30,cur:'$'};

 /* ---------- days ---------- */
 const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5};
 const ymd=(y,m,d)=>{if(y<100)y+=2000;const t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d?t.getTime()/864e5:null};
 const iso=d=>new Date(d*864e5).toISOString().slice(0,10);
 const fmtDay=(d,o)=>new Intl.DateTimeFormat(undefined,{timeZone:'UTC',...(o||{day:'numeric',month:'short',year:'numeric'})}).format(new Date(d*864e5));

 /* ---------- reading cells ---------- */
 function toNum(v){
  if(typeof v==='number')return isFinite(v)?v:null;
  if(typeof v!=='string')return null;
  let s=v.trim();if(!s)return null;
  const neg=/^\(.*\)$/.test(s)||/^[^\d]*[-−]/.test(s);
  s=s.replace(/[()$€£\s+−-]|CA|US/g,'');
  s=/^\d+,\d{1,2}$/.test(s)?s.replace(',','.'):s.replace(/,/g,'');
  if(!/^(\d+\.?\d*|\.\d+)$/.test(s))return null;
  return neg?-Number(s):Number(s);
 }
 const SLASH=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})(?!\d)/;
 function toDay(v,order){
  if(typeof v==='number')return v>20000&&v<80000?Math.floor(v)-25569:null; /* Excel date number */
  if(typeof v!=='string')return null;
  const s=v.trim();let m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
  if(m)return ymd(+m[1],+m[2],+m[3]);
  if(m=s.match(SLASH))return order==='dmy'?ymd(+m[3],+m[2],+m[1]):ymd(+m[3],+m[1],+m[2]);
  if(!/[a-z]{3}/i.test(s)||!/\d{4}/.test(s))return null;
  const d=new Date(s);return isNaN(d)?null:ymd(d.getFullYear(),d.getMonth()+1,d.getDate());
 }
 /* Which way round are dates like 03/04/2026? 'dmy' or 'mdy' when the column proves it, 'either' when it can't, null when it doesn't matter. */
 function dateOrder(vals){
  let a=false,b=false,any=false;
  for(const v of vals){const m=typeof v==='string'&&v.trim().match(SLASH);if(!m)continue;any=true;if(+m[1]>12)a=true;if(+m[2]>12)b=true}
  return !any?null:a&&!b?'dmy':b&&!a?'mdy':'either';
 }
 function readType(s){
  s=String(s??'').toLowerCase().trim();if(!s)return null;
  if(/return.*(supplier|vendor)|rtv/.test(s))return 'loss';
  if(/return|refund/.test(s))return 'ret';
  if(/adjust|correct/.test(s))return 'adj';
  if(/count|stock ?take|opening|starting|initial|balance|on hand/.test(s))return 'count';
  if(/waste|damag|loss|lost|spoil|expire|shrink|theft|stolen|scrap|write/.test(s))return 'loss';
  if(/receiv|purchase|restock|deliver|replen|bought|\bin\b|\binbound\b|^po$/.test(s))return 'in';
  if(/sale|sold|sell|ship|\bout\b|\boutbound\b|issue|picked|\bused?\b|usage|consum|dispatch/.test(s))return 'sold';
  return null;
 }

 /* ---------- understanding an uploaded sheet ---------- */
 const HEAD={
  date:/^(date|day|when|transaction date|order date|sale date|.*\bdate\b.*)$/,
  product:/^(product|item|sku|name|article|description|(product|item) ?(name|title|description)|title)$/,
  qty:/^(qty|quantity|units?|count|amount|change|movement|on ?hand( now)?|in ?stock|stock( level| on hand| count)?|qty on hand|quantity on hand|balance|(units|qty|quantity) ?(sold|received|counted)|sold|inventory|current stock)$/,
  type:/^(type|in ?\/ ?out|in or out|direction|action|reason|movement type|transaction type|transaction)$/,
  cat:/^(category|department|group|product type|class|collection)$/,
  cost:/^(cost|unit cost|cost price|cost per (unit|item)|cost each|buy price|purchase price)$/,
  rop:/^(re-?order( at| point| level)?|min|minimum|min(imum)? (stock|level|qty)|par|par level|low stock( alert| level)?)$/};
 const norm=h=>String(h??'').toLowerCase().replace(/[_*:]+/g,' ').replace(/\s*\(.*\)\s*/g,' ').replace(/\s+/g,' ').trim();
 function findHeader(aoa){
  let best=0,score=0;
  for(let i=0;i<Math.min(15,aoa.length);i++){
   const s=(aoa[i]||[]).filter(c=>typeof c==='string'&&Object.values(HEAD).some(r=>r.test(norm(c)))).length;
   if(s>score){score=s;best=i}
  }
  if(!score){const i=aoa.findIndex(r=>r&&r.filter(c=>String(c??'').trim()).length>1);best=Math.max(0,i)}
  return best;
 }
 function guess(heads){
  const h=heads.map(norm),m={};
  for(const k of ['date','type','cost','rop','cat','qty'])m[k]=h.findIndex(x=>HEAD[k].test(x));
  /* a real name beats a code when a sheet has both */
  m.product=-1;
  for(const r of [/^(product|item)( ?(name|title))?$/,/^(name|title|article)$/,/description/,/sku/])if(m.product<0)m.product=h.findIndex(x=>HEAD.product.test(x)&&r.test(x));
  return m;
 }
 /* mode: type | sale | in | change | count */
 function guessMode(map,heads,rows){
  if(map.type>=0)return 'type';
  const q=map.qty>=0?norm(heads[map.qty]):'';
  if(map.date<0||/on ?hand|stock|count|balance|inventory/.test(q))return 'count';
  if(/sold|sale/.test(q))return 'sale';
  if(/received/.test(q))return 'in';
  if(/change|movement/.test(q)||rows.some(r=>(toNum(r[map.qty])??0)<0))return 'change';
  return 'sale';
 }
 /* Turns sheet rows into tidy entries plus a plain account of anything left out. */
 function interpret(rows,map,mode,order,now){
  const out=[],skip={blank:0,product:0,qty:0,date:0,future:0,type:0},words=new Set();
  const cell=(r,k)=>map[k]>=0?r[map[k]]:undefined;
  const flips={};
  if(mode==='type')for(const r of rows){const t=readType(cell(r,'type')),q=toNum(cell(r,'qty'));if(t&&q)(flips[t]=flips[t]||[0,0])[q<0?1:0]++}
  for(const r of rows){
   if(!r||!r.some(c=>String(c??'').trim())){skip.blank++;continue}
   const n=String(cell(r,'product')??'').trim();
   if(!n||/^(grand )?totals?:?$/i.test(n)){skip.product++;continue}
   let q=toNum(cell(r,'qty'));if(q==null){skip.qty++;continue}
   let d=now;
   if(map.date>=0){d=toDay(cell(r,'date'),order);if(d==null){skip.date++;continue}if(d>now){skip.future++;continue}}
   let t;
   if(mode==='type'){
    t=readType(cell(r,'type'));
    if(!t){skip.type++;words.add(String(cell(r,'type')??'').trim()||'(blank)');continue}
    /* A few minus signs among mostly plus signs (or the reverse) are reversals: a negative sale is a return. */
    if(t!=='count'&&t!=='adj'){const [p,m]=flips[t]||[1,0],odd=(q<0)!==(m>p);if(odd&&q)t={sold:'ret',ret:'sold',in:'loss',loss:'in'}[t];q=Math.abs(q)}
   }else if(mode==='count')t='count';
   else if(mode==='sale'){t=q<0?'ret':'sold';q=Math.abs(q)}
   else if(mode==='in'){t=q<0?'loss':'in';q=Math.abs(q)}
   else{t=q<0?'sold':'in';q=Math.abs(q)}
   if(!q&&t!=='count')continue;
   out.push({n,d,t,q,cat:String(cell(r,'cat')??'').trim(),cost:toNum(cell(r,'cost')),rop:toNum(cell(r,'rop'))});
  }
  /* The same product counted twice on one day usually means two shelves or locations, so add them up. */
  let merged=0;const seen=new Map(),res=[];
  for(const e of out){
   if(e.t==='count'){const k=e.d+'|'+e.n.toLowerCase(),p=seen.get(k);if(p){p.q+=e.q;merged++;continue}seen.set(k,e)}
   res.push(e);
  }
  return {entries:res,skip,merged,words:[...words]};
 }
 function addEntries(store,entries){
  const by=new Map(store.products.map(p=>[p.n.toLowerCase(),p]));let id=store.products.reduce((a,p)=>Math.max(a,p.id),0),made=0;
  for(const e of entries){
   let p=by.get(e.n.toLowerCase());
   if(!p){p={id:++id,n:e.n,cat:'',cost:null,rop:null};by.set(e.n.toLowerCase(),p);store.products.push(p);made++}
   if(e.cat)p.cat=e.cat;if(e.cost!=null&&e.cost>=0)p.cost=e.cost;if(e.rop!=null&&e.rop>=0)p.rop=e.rop;
   store.moves.push([p.id,e.d,e.t,e.q]);
  }
  return made;
 }

 /* ---------- the running stock ---------- */
 function build(store,now){
  let first=now,last=-Infinity;
  for(const m of store.moves){if(m[1]<first)first=m[1];if(m[1]>last)last=m[1]}
  /* An old file shouldn't trail off into months of nothing, so stop where its records stop. */
  const end=last===-Infinity?now:now-last>14?last:now;
  const start=Math.max(Math.min(first,end-1),end-MAX_DAYS+1),days=end-start+1;
  const P=new Map(store.products.map(p=>[p.id,{p,list:[]}]));
  store.moves.forEach((m,i)=>{const x=P.get(m[0]);if(x)x.list.push([m,i])});
  const items=[];
  for(const {p,list} of P.values()){
   list.sort((a,b)=>a[0][1]-b[0][1]||a[1]-b[1]); /* by day, then in the order they were entered */
   const stock=new Float64Array(days),inn=new Float64Array(days),out=new Float64Array(days),used=new Float64Array(days);
   const countsOnly=list.length>0&&list.every(([m])=>m[2]==='count');
   let s=0,at=0,lastCount=null,firstDay=null,min=0,lastDay=null;
   for(const [m] of list){
    const [,d,t,q]=m,i=Math.max(0,d-start),old=d<start;
    if(firstDay==null)firstDay=i;
    while(at<i)stock[at++]=s;
    const dir=TYPES[t].dir;
    if(dir==='='){
     if(countsOnly&&lastCount!=null){ /* no sales log: a drop between two counts is the best evidence of what was used */
      const diff=q-s;
      if(diff>0){if(!old)inn[i]+=diff}
      else if(diff<0){if(!old)out[i]-=diff;const from=Math.min(lastCount+1,i),n=i-from+1;for(let k=from;k<=i;k++)used[k]-=diff/n}
     }
     s=q;lastCount=i;
    }else{
     const c=(dir||1)*q;s+=c;
     if(!old&&t!=='adj'){if(c>0)inn[i]+=c;else out[i]-=c}
     if(!old&&t==='sold')used[i]+=q;
    }
    s=Math.round(s*1000)/1000;
    if(s<min)min=s;
    lastDay=i;
   }
   while(at<days)stock[at++]=s;
   items.push({p,stock,inn,out,used,first:firstDay??days,lastDay,countsOnly,min});
  }
  return {start,end,days,items,clipped:first<start};
 }
 /* Where one product stands on day i. */
 function status(it,i,set){
  const S={...DEFAULTS,...set},onHand=it.stock[i],from=Math.max(it.first,i-29);
  const upto=it.countsOnly?Math.min(i,it.lastDay??i):i;
  let used=0,inStock=0;
  for(let k=from;k<=upto;k++){used+=it.used[k];if(it.used[k]>0||it.stock[k]>0||(k>0&&it.stock[k-1]>0))inStock++}
  /* Only count days there was something to sell, so an empty shelf doesn't look like low demand. */
  const rate=inStock?used/inStock:0;
  const auto=rate*(S.lead+S.cushion),rop=it.p.rop!=null?it.p.rop:Math.ceil(auto-1e-9);
  const left=rate>0?Math.max(0,onHand)/rate:null;
  let code;
  if(i<it.first)code='none';
  else if(onHand<0)code='check';
  else if(onHand===0)code='out';
  else if(rop>0&&onHand<=rop)code='low';
  else if(i-it.first>=29&&(rate===0||left>180))code='slow';
  else code='ok';
  const order=(code==='out'||code==='low')?Math.max(0,Math.ceil(Math.max(rop,auto)+rate*S.cover-onHand-1e-9)):0;
  return {onHand,used,rate,rop,auto:it.p.rop==null,left,code,order,value:it.p.cost!=null?Math.max(0,onHand)*it.p.cost:null};
 }

 /* ---------- a made-up store ---------- */
 function sample(now){
  let r=20261;const rnd=()=>{r=(r*1664525+1013904223)>>>0;return r/4294967296};
  const pois=l=>{const L=Math.exp(-l);let k=0,p=1;do{k++;p*=rnd()}while(p>L);return k-1};
  /* name, category, cost, demand a day, order size, reorder at, trend over the period, days before today when restocking stopped */
  const L=[
   ['Ground coffee 340 g','Pantry',7.5,3.2,96,34,1.35,0],['Loose leaf tea','Pantry',5.25,1.5,48,16,1.1,0],
   ['Maple syrup 250 ml','Pantry',6.8,1.9,60,20,1.5,24],['Oat crackers','Pantry',2.4,2.6,72,26,1,0],
   ['Raspberry jam','Pantry',3.6,1.3,36,14,.9,34],
   ['Beeswax candle','Home',6.1,1.7,48,18,1.8,20],['Lavender hand soap','Home',3.2,2.2,60,24,1,0],
   ['Stoneware mug','Home',9.4,1.1,36,12,1.3,0],['Tea towel','Home',4.5,.8,30,9,1,0],
   ['Wool socks','Clothing',8.9,1.2,40,14,2.1,0],['Canvas tote bag','Clothing',5.6,.9,36,10,.8,0],['Folding umbrella','Clothing',11.5,.12,50,2,.6,0],
   ['Dotted notebook','Stationery',4.2,1.6,48,18,1,0],['Greeting card','Stationery',1.3,3.4,120,36,1.4,0]];
  const N=180,s0=now-N+1,products=[],moves=[];
  L.forEach(([n,cat,cost,dem,lot,rop,trend,stop],i)=>{
   const id=i+1;products.push({id,n,cat,cost,rop});
   let have=Math.round(lot*(.7+rnd()*.5)),due=-1;moves.push([id,s0,'count',have]);
   for(let k=1;k<N;k++){
    const d=s0+k,wd=(d+4)%7; /* 0 = Sunday */
    if(k===due){moves.push([id,d,'in',lot]);have+=lot;due=-1}
    const want=pois(dem*(1+(trend-1)*k/N)*[.7,.75,.8,.9,1,1.35,1.5][wd]),sell=Math.min(want,have);
    if(sell){moves.push([id,d,'sold',sell]);have-=sell}
    if(have>2&&rnd()<.006){moves.push([id,d,'loss',1]);have--}
    if(have<=rop&&due<0&&N-k>stop)due=Math.min(Math.max(k+1,N-1-i%7),k+4+Math.floor(rnd()*5)+(rnd()<.12?9:0)); /* now and then a delivery runs late; the last ones all land before today */
   }
  });
  moves.sort((a,b)=>a[1]-b[1]);
  return {name:'Sample store',set:{...DEFAULTS},products,moves};
 }
 return {TYPES,DEFAULTS,today,ymd,iso,fmtDay,toNum,toDay,dateOrder,readType,findHeader,guess,guessMode,interpret,addEntries,build,status,sample};
})();
