/* The dice dragon from the home page (assets/dragon.js), in flight.
   Its body is as thick as the odds of each total on three dice; its wing fingers are the odds on two. */
window.DriftDragon=(()=>{
const D3=[1,3,6,10,15,21,25,27,27,25,21,15,10,6,3,1],D2=[6,5,4,3,2,1];
const HEAD=new Path2D('M484 224C486 212 492 204 500 200C486 194 466 184 450 158C470 174 488 180 506 188C494 178 482 162 478 140C492 160 508 174 524 186C532 184 540 186 546 192C556 197 564 200 574 200C582 199 590 204 594 212C596 218 594 223 590 225C576 227 562 227 548 231C562 234 574 233 586 232C586 238 580 243 572 244C558 246 546 247 534 252L528 262L520 252L510 264L504 254C494 250 484 238 484 224Z');
const HORNS=new Path2D('M500 200C486 194 466 184 450 158M524 186C508 174 492 160 478 140M524 186C532 184 540 186 546 192C556 197 564 200 574 200C582 199 590 204 594 212');
const EYE=new Path2D('M524 208C529 202 537 202 542 207C536 211 530 211 524 208Z');
const FROM=.3,TO=.86,N=56,LEN=610;                       /* the dice run from FROM to TO along the spine */
const odds=s=>{const i=(s-FROM)/(TO-FROM)*15;if(i<=0||i>=15)return 0;const a=Math.floor(i);return D3[a]+(D3[a+1]-D3[a])*(i-a)};
function spine(s,t){
 const wave=Math.sin(t*2.1-(1-s)*5.4)*(5+(1-s)**1.4*46);
 const neck=s>.8?((s-.8)/.2)**2*34:0;
 return [(s-1)*LEN,wave-neck];
}
function draw(g,t,o){
 const P=[];for(let i=0;i<=N;i++)P.push(spine(i/N,t));
 const nrm=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/l,-(b[0]-a[0])/l]};
 const half=s=>Math.max(1.5+s*11,odds(s)/27*50+s*8,s>.8?17:0);
 const top=[],bot=[];
 P.forEach((p,i)=>{const n=nrm(i),h=half(i/N);top.push([p[0]+n[0]*h*.95,p[1]+n[1]*h*.95]);bot.push([p[0]-n[0]*h*.8,p[1]-n[1]*h*.8])});
 const at=s=>{const x=s*N,i=Math.min(N-1,Math.floor(x)),f=x-i;return [top[i][0]+(top[i+1][0]-top[i][0])*f,top[i][1]+(top[i+1][1]-top[i][1])*f]};
 const beat=t*3.1;
 const wing=(s,a0,step,unit,lag,fill,bone,dots)=>{
  const [rx,ry]=spine(s,t),y0=ry-14;
  const pt=(a,r)=>{const v=Math.sin(beat-lag-r*.0036);return [rx+Math.cos(a)*r*(1-.12*(1-v)),y0-Math.sin(a)*r*(v>0?v*.86:v*1.12)-r*.06]};
  const F=D2.map((n,i)=>{const a=(a0+step*i)*Math.PI/180,r=n*unit;return {tip:pt(a,r),mid:pt(a,r*.5)}});
  g.beginPath();g.moveTo(rx,y0);g.quadraticCurveTo(...ctl([rx,y0],F[0]),...F[0].tip);
  for(let i=1;i<F.length;i++){const a=F[i-1].tip,b=F[i].tip,m=[(a[0]+b[0])/2,(a[1]+b[1])/2];g.quadraticCurveTo(m[0]+(rx-m[0])*.26,m[1]+(y0-m[1])*.26,b[0],b[1])}
  g.closePath();g.fillStyle=fill;g.fill();
  g.beginPath();for(const f of F){g.moveTo(rx,y0);g.quadraticCurveTo(...ctl([rx,y0],f),...f.tip)}
  g.strokeStyle=bone;g.lineWidth=2.2;g.stroke();
  if(dots){g.fillStyle=bone;for(const f of F){g.beginPath();g.arc(...f.tip,3.6,0,7);g.fill()}}
 };
 const ctl=(r,f)=>[2*f.mid[0]-(r[0]+f.tip[0])/2,2*f.mid[1]-(r[1]+f.tip[1])/2];
 g.lineCap=g.lineJoin='round';
 wing(.7,58,15,40,.35,o.far,'rgba(111,143,184,.75)',false);
 /* tail blade, body, spikes */
 g.fillStyle=o.body;
 const tl=P[0],tn=nrm(0);g.beginPath();g.moveTo(...P[2]);g.lineTo(tl[0]+tn[0]*17-8,tl[1]+tn[1]*17);g.lineTo(tl[0]-34,tl[1]);g.lineTo(tl[0]-tn[0]*17-8,tl[1]-tn[1]*17);g.closePath();g.fill();
 g.beginPath();top.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));for(let i=N;i>=0;i--)g.lineTo(...bot[i]);g.closePath();g.fill();
 for(const [s,l] of [[.5,64],[.74,44]]){const p=spine(s,t),h=half(s)*.55;    /* legs, tucked back */
  g.beginPath();g.moveTo(p[0]+16,p[1]+h);g.quadraticCurveTo(p[0]-4,p[1]+h+34,p[0]-l*.6,p[1]+h+26);g.lineTo(p[0]-l*1.15,p[1]+h+30);g.lineTo(p[0]-l*.72,p[1]+h+15);g.quadraticCurveTo(p[0]-20,p[1]+h+10,p[0]-20,p[1]);g.closePath();g.fill()}
 g.beginPath();
 for(let i=1;i<20;i++){const s=.14+i*.041,p=at(s),q=at(s+.018),h=7+odds(s)*.55,l=Math.hypot(q[0]-p[0],q[1]-p[1]),tx=(q[0]-p[0])/l,ty=(q[1]-p[1])/l;
  g.moveTo(p[0]-tx*6-ty*-1,p[1]-ty*6+1);g.lineTo(p[0]+ty*h-tx*8,p[1]-tx*h-ty*8);g.lineTo(p[0]+tx*6,p[1]+ty*6+1)}
 g.fill();
 g.beginPath();top.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=o.line;g.lineWidth=2.8;g.stroke();
 /* one dot for each total, 3 to 18 */
 g.lineWidth=2.2;for(let i=0;i<16;i++){const p=at(FROM+(TO-FROM)*i/15);g.beginPath();g.arc(...p,4,0,7);g.fillStyle=o.body;g.fill();g.stroke()}
 /* head: the same drawing as on the home page */
 const e=P[N];g.save();g.translate(e[0]-6,e[1]);g.rotate(.06+Math.sin(t*2.1)*.05);g.translate(-494,-236);
 g.fillStyle=o.body;g.fill(HEAD);g.strokeStyle=o.line;g.lineWidth=2.2;g.stroke(HORNS);g.fillStyle='#ffc48f';g.fill(EYE);
 const m=g.getTransform().transformPoint(new DOMPoint(592,230));g.restore();
 wing(.68,72,16,46,0,o.near,o.line,true);
 return m; /* where the mouth is, in canvas pixels */
}
return {draw,BEAT:2*Math.PI/3.1};
})();
