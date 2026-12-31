// Temporary, fixed lists only. To be deleted.
const H={'user-agent':'Mozilla/5.0 (compatible; Lookout/1.0; +https://michaelkellett.com)','accept-language':'en-CA,en'};
export async function onRequestGet(){const out=[];
 for(const u of ['https://www.reddit.com/r/videos/hot.rss?limit=10','https://www.reddit.com/r/videos/.rss','https://www.reddit.com/r/movies/hot.rss?limit=5','https://www.reddit.com/r/boxoffice/.rss'])for(let i=0;i<3;i++){try{const r=await fetch(u,{headers:H,signal:AbortSignal.timeout(6000)}),t=await r.text();out.push([u,r.status,r.headers.get('retry-after'),r.headers.get('x-ratelimit-reset'),(t.match(/<entry>[\s\S]*?<\/entry>/)||[''])[0].slice(0,1200)])}catch(e){out.push([u,String(e)])}}
 const t=await (await fetch('https://www.the-numbers.com/daily-box-office-chart',{headers:H})).text();
 out.push(['title',(t.match(/<title>([^<]*)/)||[])[1],(t.match(/<h1[\s\S]*?<\/h1>/)||[])[0]],['rows',(t.match(/<tr[\s\S]*?<\/tr>/g)||[]).slice(0,5)]);
 out.push(['robots',(await (await fetch('https://www.the-numbers.com/robots.txt',{headers:H})).text()).slice(0,900)]);
 return new Response(JSON.stringify(out,null,1),{headers:{'content-type':'application/json','cache-control':'no-store'}})}
