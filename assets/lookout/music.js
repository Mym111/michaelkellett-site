/* Drift's music: played live with Web Audio, so there are no sound files and it never quite repeats.
   Soft chords overlap, a few chance notes ring on top, and the harmony follows the time of day. */
window.DriftMusic=(()=>{
const hz=m=>440*2**((m-69)/12);
/* bass note, then the chord; all from G major, so any mood can follow any other */
const MOODS={
 night:{cut:850, chords:[[40,55,59,64,66],[36,52,59,64,67],[45,55,60,64,71],[35,54,57,62,66]],tune:[64,67,71,74,76,79]},
 dawn: {cut:2100,chords:[[36,55,59,62,64],[43,55,59,62,69],[45,55,60,64,67],[38,55,57,62,69]],tune:[67,71,74,76,79,83,86]},
 day:  {cut:1800,chords:[[43,54,59,62,66],[36,55,59,64,67],[40,55,59,62,67],[38,54,57,64,69]],tune:[67,69,71,74,76,79,83]},
 dusk: {cut:1250,chords:[[45,55,59,60,64],[40,55,59,62,67],[36,55,59,62,64],[35,54,57,62,69]],tune:[64,67,69,71,74,76]}};
let ac=null,level=.9,master=1,out,bus,echo,filter,hush,timer=0,on=false,next=0,bar=0,mood='day',pace=1,weather='';
const pick=a=>a[Math.floor(Math.random()*a.length)];

function build(){
 ac=new (window.AudioContext||window.webkitAudioContext)();
 out=ac.createGain();out.gain.value=0;
 const comp=ac.createDynamicsCompressor();out.connect(comp).connect(ac.destination);
 filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=MOODS[mood].cut;filter.Q.value=.3;filter.connect(out);
 bus=ac.createGain();bus.connect(filter);
 /* rain or wind: filtered noise, very quiet */
 const n=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),d=n.getChannelData(0);let b=0;
 for(let i=0;i<d.length;i++){b=.96*b+.04*(Math.random()*2-1);d[i]=b*4}
 const src=ac.createBufferSource();src.buffer=n;src.loop=true;hush=ac.createGain();hush.gain.value=0;src.connect(hush).connect(out);src.start();
 setHush();
}
const HUSH={rain:.05,storm:.06,drizzle:.025,snow:.01};
function setHush(){if(ac)hush.gain.setTargetAtTime(HUSH[weather]||.007,ac.currentTime,2)}
/* A new tempo gets a new echo, and the old one rings out. Changing the time of a sounding echo would bend its pitch, like a tape slowing down. */
let echoTime=0;
function setEcho(secs){
 if(Math.abs(secs-echoTime)<.001)return;echoTime=secs;
 const d=ac.createDelay(3),back=ac.createGain();d.delayTime.value=secs;back.gain.value=.4;d.connect(back).connect(d);d.connect(filter);
 const old=echo;echo=d;if(old)setTimeout(()=>old.disconnect(),20000);
}
function tone(type,f,t,peak,rise,hold,fall,to,detune){
 const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;if(detune)o.detune.value=detune;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+rise);g.gain.setValueAtTime(peak,t+rise+hold);g.gain.setTargetAtTime(0,t+rise+hold,fall/4);
 o.connect(g);for(const x of to)g.connect(x);o.start(t);o.stop(t+rise+hold+fall*1.6);return o;
}
function chord(t){
 const m=MOODS[mood],beat=60/(44+16*pace),len=beat*8,c=m.chords[bar++%4];
 filter.frequency.setTargetAtTime(m.cut,t,3);setEcho(beat*.75);
 tone('sine',hz(c[0]),t,.13,1.5,len-2,3,[bus]);
 for(const n of c.slice(1)){
  const late=Math.random()*.5;
  tone('triangle',hz(n),t+late,.036,2.2,len-2.6,4,[bus]);
  tone('sine',hz(n),t+late,.03,2.6,len-3,4,[bus],6);
 }
 for(let i=0;i<16;i++)if(Math.random()<.08+.1*pace){
  tone('sine',hz(pick(m.tune)),t+i*beat/2+Math.random()*.04,.03+Math.random()*.025,.02,.05,2.6,[bus,echo]);
 }
 return len;
}
function tick(){if(next<ac.currentTime)next=ac.currentTime+.1;while(next<ac.currentTime+1.2)next+=chord(next)}
function fade(to,secs){out.gain.cancelScheduledValues(ac.currentTime);out.gain.setTargetAtTime(to,ac.currentTime,secs/3)}
return {
 get on(){return on},
 start(){if(!ac)build();on=true;ac.resume();fade(level*master,2);clearInterval(timer);tick();timer=setInterval(tick,300)},
 stop(secs=1){if(!ac||!on)return;on=false;clearInterval(timer);fade(0,secs);setTimeout(()=>{if(!on)ac.suspend()},secs*1500)},
 /* step back while someone is talking */
 duck(yes){level=yes?.2:.9;if(ac&&on)fade(level*master,1.2)},
 /* 0 to 1. Turning down is quick, for when the phone rings */
 volume(v){const down=v<master;master=v;if(ac&&on)fade(level*master,down?.12:.8)},
 sleep(asleep){if(ac&&on)asleep?ac.suspend():ac.resume()},
 set(m,p){mood=m;pace=p},
 weather(k){weather=k;setHush()},
 /* the dragon: slow drums, a low swell and its wingbeats */
 dragon(secs,beats){
  if(!ac||!on)return;const t=ac.currentTime;
  const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.setValueAtTime(90,t);low.frequency.linearRampToValueAtTime(620,t+secs*.5);low.frequency.linearRampToValueAtTime(90,t+secs);low.connect(out);
  for(const [n,v] of [[28,.09],[40,.06],[47,.045],[52,.03]])tone('sawtooth',hz(n),t,v,secs*.45,secs*.1,secs*.5,[low],Math.random()*8-4);
  for(const b of beats){
   const o=tone('sine',88,t+b,.34,.008,.03,.9,[out]);o.frequency.setValueAtTime(88,t+b);o.frequency.exponentialRampToValueAtTime(38,t+b+.35);
   const s=ac.createBufferSource(),g=ac.createGain();s.buffer=ac.createBuffer(1,ac.sampleRate*.7,ac.sampleRate);
   const d=s.buffer.getChannelData(0);let q=0;for(let i=0;i<d.length;i++){q=.93*q+.07*(Math.random()*2-1);d[i]=q*3*Math.sin(Math.PI*i/d.length)**2}
   g.gain.value=.13;s.connect(g).connect(out);s.start(t+b);
  }
 }
}})();
