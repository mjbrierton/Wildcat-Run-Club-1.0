// Run with Remi: the first-person chase behind the PE timer.
// index.html loads this file only when a Run with Remi round is open on a big screen. It draws a picture and
// nothing else: it reads the timer, and never touches scores, the shared timer or the database.
//
//   const chase = RemiChase.create(canvas, { getTimer, getFloor });
//   chase.refresh();   // after the timer changes: start, pause, reset, or a new second
//
// getTimer() gives { started, running, squad, total, remaining } with remaining in seconds, fractions included.
// getFloor() gives how many pixels at the bottom are covered by the timer's buttons.
(() => {
// Remi's colors, eye, brow dots, collar and star come from her approved drawing (remi-source.js).
const RAD=Math.PI/180,TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k),wrap=p=>((p%1)+1)%1;
const mixP=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k)];
const rot=(p,a,o=[0,0])=>[o[0]+p[0]*cos(a)-p[1]*sin(a),o[1]+p[0]*sin(a)+p[1]*cos(a)];
const MINT='#6ee7b7',INK='#0d1418',SHINE='#4a6470';

// Smooth curve through timed keys [time, value]. Repeats every 1.
function loopKeys(k,p){
  p=wrap(p);const n=k.length;let i=n-1;for(let j=0;j<n;j++)if(k[j][0]<=p)i=j;
  const at=j=>{const q=((j%n)+n)%n;return[k[q][0]+Math.floor(j/n),k[q][1]]};
  if(p<k[0][0])p+=1;
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),h=c[0]-b[0],s=(p-b[0])/h;
  const m1=(c[1]-a[1])/(c[0]-a[0])*h,m2=(d[1]-b[1])/(d[0]-b[0])*h,s2=s*s,s3=s2*s;
  return(2*s3-3*s2+1)*b[1]+(s3-2*s2+s)*m1+(-2*s3+3*s2)*c[1]+(s3-s2)*m2;
}
// A foot on the ground moves back at exactly ground speed, so paws and shoes never slide.
function foot(g,p){
  p=wrap(p);
  if(p<g.duty)return[lerp(g.on,g.off,p/g.duty),0];
  return[loopKeys(g.x,p),Math.min(0,-loopKeys(g.y,p))];
}
function bend(a,c,l1,l2,dir){
  let dx=c[0]-a[0],dy=c[1]-a[1],d=Math.hypot(dx,dy)||1;const m=(l1+l2)*.995;
  if(d>m){c=[a[0]+dx/d*m,a[1]+dy/d*m];dx=c[0]-a[0];dy=c[1]-a[1];d=m}
  d=Math.max(d,Math.abs(l1-l2)+4);
  const t=Math.atan2(dy,dx)+dir*Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
  return[[a[0]+l1*cos(t),a[1]+l1*sin(t)],c];
}
function spline(pts,n=5){
  const o=[];for(let i=0;i<pts.length-1;i++){const a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],d=pts[i+2]||c;
    for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;o.push(b.map((_,k)=>.5*((2*b[k])+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3)))}}
  o.push(pts[pts.length-1]);return o;
}
// A tapered, rounded limb. Points are [x, y, radius]. from/to pick part of its length.
function limb(c,pts,col,grow=0,from=0,to=1){
  let s=spline(pts);const n=s.length-1;s=s.slice(Math.round(from*n),Math.round(to*n)+1);
  c.fillStyle=col;c.beginPath();
  // Up one side, around the tip, down the other side, around the start.
  const L=s.length-1,dir=i=>{const p=s[Math.max(0,i-1)],q=s[Math.min(L,i+1)];return Math.atan2(q[1]-p[1],q[0]-p[0])};
  const R=q=>Math.max(1,q[2]+grow),side=(i,m)=>{const q=s[i],a=dir(i)+m*Math.PI/2;return[q[0]+R(q)*cos(a),q[1]+R(q)*sin(a)]};
  for(let i=0;i<=L;i++){const p=side(i,-1);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}
  c.arc(s[L][0],s[L][1],R(s[L]),dir(L)-Math.PI/2,dir(L)+Math.PI/2);
  for(let i=L;i>=0;i--){const p=side(i,1);c.lineTo(p[0],p[1])}
  c.arc(s[0][0],s[0][1],R(s[0]),dir(0)+Math.PI/2,dir(0)+Math.PI*1.5);
  c.fill();
}
function blob(c,p){const n=p.length;c.beginPath();for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],d=p[(i+1)%n],e=p[(i+2)%n];
  if(!i)c.moveTo(b[0],b[1]);c.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}c.closePath()}
const P2={};const path=d=>P2[d]||(P2[d]=new Path2D(d));
const fill=(c,d,col)=>{c.fillStyle=col;c.fill(path(d))};
const line=(c,d,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.stroke(path(d))};
const oval=(c,x,y,rx,ry,col,a=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fill()};
const curve=(c,pts,col,w)=>{const s=spline(pts.map(p=>[p[0],p[1],0]));c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();s.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};

/* ---------- Remi ---------- */
// Gallop: back feet push, a long stretched flight, front feet, then a tucked flight with the back feet swinging past the front ones.
const DOG={
  stride:1420,step:340,           // ground covered in one gallop and one walk cycle
  gallop:{
    hind:{duty:.2,on:200,off:-84,x:[[0,200],[.2,-84],[.31,-250],[.42,-268],[.54,-165],[.66,10],[.78,175],[.9,262]],y:[[0,0],[.2,0],[.31,62],[.42,128],[.54,158],[.66,135],[.78,92],[.9,42]],
      a:[[0,40],[.1,14],[.2,-34],[.31,-68],[.42,-74],[.54,-42],[.66,2],[.78,30],[.9,46]]},
    fore:{duty:.22,on:165,off:-147.4,x:[[0,165],[.22,-147],[.33,-235],[.47,-205],[.62,-40],[.78,215],[.9,310]],y:[[0,0],[.22,0],[.33,90],[.47,195],[.62,235],[.78,215],[.9,120]],
      a:[[0,12],[.1,0],[.22,-42],[.33,-92],[.48,-122],[.64,-92],[.8,-6],[.92,20]]},
    at:{nh:.1,fh:0,nf:.45,ff:.55}},
  walk:{
    hind:{duty:.62,on:105,off:-105.8,x:[[0,105],[.62,-106],[.72,-95],[.84,20],[.94,112]],y:[[0,0],[.62,0],[.72,42],[.84,52],[.94,22]],a:[[0,24],[.3,6],[.62,-32],[.74,-46],[.88,0]]},
    fore:{duty:.62,on:105,off:-105.8,x:[[0,105],[.62,-106],[.72,-90],[.84,25],[.94,112]],y:[[0,0],[.62,0],[.72,55],[.84,72],[.94,30]],a:[[0,8],[.3,0],[.62,-34],[.75,-80],[.88,-24]]},
    at:{nh:0,nf:.25,fh:.5,ff:.75}}
};
function dogPose(p,w=0){
  const flex=cos(TAU*(p-.88))*(1-w),pitch=(-6.5*cos(TAU*(p-.17)))*(1-w)*RAD;
  const lift=(26+34*cos(2*TAU*(p-.37)))*(1-w)+5*cos(2*TAU*p)*w;
  const y=-424-lift,mid=[-10,y];
  const S=rot([178-16*flex,0],pitch,mid),H=rot([-182+44*flex,8*flex],pitch,mid);
  const ca=pitch+7*flex*RAD,pa=pitch-23*flex*RAD;
  const leg=(k,hind)=>{
    const g=DOG.gallop,s=DOG.walk,n=hind?'hind':'fore',q=p-g.at[k],r=p-s.at[k],home=hind?-190:178;
    const f=mixP(foot(g[n],q),foot(s[n],r),w),a=lerp(loopKeys(g[n].a,q),loopKeys(s[n].a,r),w)*RAD;
    const F=[home+f[0],f[1]-22],L=hind?118:74,A=[F[0]-L*sin(a),F[1]-L*cos(a)],J=hind?H:S;
    const[K,A2]=bend(J,A,hind?190:166,hind?198:206,hind?-1:1);
    const F2=[A2[0]+L*sin(a),A2[1]+L*cos(a)];
    return{J,K,A:A2,F:F2,toe:a<0?-a*1.05:-a*.55,hind};
  };
  return{p,w,flex,S,H,ca,pa,nh:leg('nh',1),fh:leg('fh',1),nf:leg('nf',0),ff:leg('ff',0)};
}
const HEAD='M-104 34 C-126 -46 -72 -118 14 -116 C62 -114 90 -94 110 -62 C142 -55 190 -52 222 -44 C250 -36 254 -8 240 10 C226 32 192 40 150 38 C120 46 90 60 62 62 L44 112 C0 132 -78 118 -104 34 Z';
const JAW='M-6 104 C46 142 112 158 158 146 C184 138 184 114 162 110 C122 106 90 92 62 56 L0 40 Z';
const MOUTH='M50 44 C62 68 100 62 206 32 L176 116 C124 114 78 104 50 44 Z';
const RUST='M98 -34 C140 -38 184 -32 208 -18 C218 4 216 24 206 34 C186 40 166 38 150 38 C120 46 92 62 62 62 C52 60 48 48 46 40 C46 74 66 100 96 116 L60 142 C24 134 2 122 -8 108 C-22 78 -14 52 8 26 C30 0 62 -24 98 -34 Z';
// Her head from the side. look 1 turns her eye back toward us.
function sideHead(c,p,run,look=0){
    fill(c,JAW,'#b9662f');fill(c,HEAD,'#1f2b32');
    fill(c,'M-40 -96 C0 -116 60 -108 92 -70 C130 -56 180 -50 214 -42 C180 -34 140 -44 104 -46 C60 -52 10 -70 -40 -96 Z','#2e3e48');
    fill(c,RUST,'#d17c3e');fill(c,MOUTH,'#2b1116');
    const tf=run*sin(TAU*(p-.5));
    const tongue=[[92,92,15],[136,98,21],[172,112+4*tf,24],[182-10*run,150+12*tf,24],[168-26*run,184+20*tf,17]];
    limb(c,tongue,'#2b1116',6);limb(c,tongue,'#f08ea6');curve(c,[[118,94],[160,106+4*tf],[174-10*run,146+12*tf],[166-22*run,170+17*tf]],'#d2688a',5);
    fill(c,'M176 38 C184 38 194 36 200 33 C200 50 196 62 191 62 C184 62 178 52 176 38 Z','#fff');
    fill(c,'M104 58 C110 58 118 55 122 53 C122 64 119 72 115 72 C110 72 105 66 104 58 Z','#fff');
    line(c,'M46 40 C52 60 74 64 92 60 C126 50 150 40 176 39 C202 38 226 28 238 8',INK,7);line(c,'M46 40 C42 34 40 28 42 22',INK,7);
    line(c,'M112 -20 C134 -24 158 -20 174 -14','#e79b5c',9);line(c,'M6 58 C0 74 4 88 12 98','#e79b5c',9);
    [[150,8],[168,2],[164,20],[184,12]].forEach(q=>oval(c,q[0],q[1],3.6,3.6,'#a4592a'));
    oval(c,234,-24,32,27,'#0a0f12',.12);oval(c,226,-38,15,6,'#86a1ab',.1);fill(c,'M246 -20 C254 -26 262 -22 262 -14 C258 -6 248 -8 246 -20 Z','#2b363c');
    oval(c,80,-88,22,13,'#d58342',.35);line(c,'M70 -94 C76 -97 82 -96 86 -93','#e79b5c',5);
    c.save();c.translate(60,-42);c.scale(1.12,1.12);oval(c,0,0,25,24,'#070b0d');oval(c,2,0,18,18,'#8a4c20');fill(c,'M-13 6 A16.5 16.5 0 0 0 17 6 C10 11 -6 11 -13 6 Z','#cf8a4a');oval(c,4-7*look,0,11,11,'#070b0d');oval(c,10-7*look,-8,6.5,6.5,'#fff');oval(c,-3,7,2.6,2.6,'rgba(255,255,255,.8)');line(c,'M-27 -7 C-18 -28 14 -31 27 -11',SHINE,5.5);c.restore();
}
// Remi from behind, for the first-person chase. The same skeleton as the side view, seen in perspective.
// cam: {f, hz, cx, h, x} and at: {X, Z, Y}, where Y is how high she has jumped. turn is -1..1: which shoulder she
// looks back over. lean tips her into a swerve, shake is the shake-off after a run, wag and bark move tail and head.
function drawRemiBehind(c,phase,cam,at,o={}){
  const w=o.walk||0,p=wrap(phase),d=dogPose(p,w),run=1-w,turn=o.turn||0;
  const shake=o.shake||0,fast=sin((o.t||0)*36),up=at.Y||0,sway=(10*sin(TAU*p))*run+16*sin(TAU*p)*w+(o.lean||0)+60*shake*fast;
  const P=(X,q,r=0)=>{const s=cam.f/Math.max(300,at.Z+q[0]*.6);return[cam.cx+(at.X+X+sway*(q[1]/-500)-cam.x)*s,cam.hz+(cam.h-up+q[1])*s,r*s]};
  const s0=cam.f/at.Z,G=17*s0,top=P(0,[0,-760])[1],bot=P(0,[0,0])[1];
  const coat=c.createLinearGradient(0,top,0,bot);coat.addColorStop(0,'#3a4e59');coat.addColorStop(.5,'#212e35');coat.addColorStop(1,'#151d22');
  const rust=c.createLinearGradient(0,lerp(top,bot,.6),0,bot);rust.addColorStop(0,'#da8745');rust.addColorStop(1,'#bf6c32');
  const leg=(l,X,cut)=>l.hind?{pts:[P(X*.86,l.J,72),P(X*1.2,mixP(l.J,l.K,.6),60),P(X*1.2,l.K,42),P(X*1.04,mixP(l.K,l.A,.6),30),P(X,l.A,24),P(X*.98,l.F,23)],F:l.F,X:X*.98,l,cut}
    :{pts:[P(X,l.J,58),P(X*1.12,l.K,40),P(X,l.A,24),P(X*.96,l.F,22)],F:l.F,X:X*.96,l,cut};
  const paw=(g,grow,col)=>{const q=P(g.X,[g.F[0],g.F[1]+2]),s=q[2]=cam.f/(at.Z+g.F[0]*.6),kick=clamp((g.l.toe-.45)/1);
    oval(c,q[0],q[1],35*s+grow,lerp(23,33,kick)*s+grow,col);
    // Paw pads show when a foot kicks back toward us.
    if(!grow&&kick>.15){c.globalAlpha=clamp(kick*1.6);oval(c,q[0],q[1]+6*s,15*s,11*s,'#2a1a14');[-20,-7,7,20].forEach((x,i)=>oval(c,q[0]+x*s,q[1]-(i%3?17:9)*s,6*s,7*s,'#2a1a14'));c.globalAlpha=1}};
  const drawL=(g,co,ru)=>{limb(c,g.pts,ru,0,g.cut-.08,1);paw(g,0,ru);limb(c,g.pts,co,.6*s0,0,g.cut)};
  const F1=leg(d.ff,-70,.5),F2=leg(d.nf,70,.5),B1=leg(d.fh,-68,.6),B2=leg(d.nh,68,.6);
  const ch=q=>rot(q,d.ca,d.S),pe=q=>rot(q,d.pa,d.H),mid=mixP(d.S,d.H,.5);
  const spine=[P(0,ch([10,-6]),120),P(0,ch([-70,-14]),117),P(0,[mid[0],mid[1]-12-16*d.flex],104),P(0,pe([30,-20]),98),P(0,pe([-24,-16]),94)];
  const hp=[lerp(400,360,w),lerp(-690,-715,w)-16*cos(TAU*(p-.17))*run-6*cos(2*TAU*p)*w];
  const side=turn<0?-1:1,k=Math.abs(turn),H=P(side*k*34,hp),hs=cam.f/(at.Z+hp[0]*.6);
  const neck=[P(0,ch([20,-40]),86),P(0,mixP(ch([30,-50]),hp,.55),70),P(0,[hp[0],hp[1]+20],66)];
  const tb=pe([-66,-84]),wag=26*sin(2*TAU*p)*(run*.7+.6*w)+34*(o.wag||0)*sin((o.t||0)*21),tail=[P(0,[tb[0],tb[1]+18],24),P(wag*.7,[tb[0]-24,tb[1]-14],20),P(wag*1.7,[tb[0]-40,tb[1]-42],13)];
  const flap=lerp(run*cos(TAU*(p-.47)),1.5*fast,shake),flap2=lerp(run*cos(TAU*(p-.56)),1.5*sin((o.t||0)*36-.7),shake);
  // Back of the head for a straight look ahead, her side face when she looks back.
  const back=k<.5,sq=back?lerp(1,.62,k*2):lerp(.55,1,(k-.5)*2);
  const inHead=f=>{c.save();c.translate(H[0],H[1]);c.scale(hs*(back?1:side)*sq,hs);c.rotate(((back?0:-2+3*sin(TAU*(p-.2))-13*(o.bark||0))+(back?14*shake*fast:0))*RAD);f();c.restore()};
  const earB=(m,x)=>{const a=(38-34*flap-6*w)*RAD,b=(66-52*flap2)*RAD,A=[m*78,-66],E=[A[0]+m*78*cos(a),A[1]+78*sin(a)],T=[E[0]+m*84*cos(b),E[1]+84*sin(b)];return[[...A,32],[...mixP(A,E,.45),44],[...E,51],[...T,35]]};
  const sEar=()=>{const a=(140+30*flap-30*w)*RAD,b=(146+46*flap2-42*w)*RAD,A=[-34,-76],E=[A[0]+72*cos(a),A[1]+72*sin(a)],T=[E[0]+78*cos(b),E[1]+78*sin(b)];return[[...A,30],[...mixP(A,E,.4),43],[...E,50],[...T,34]]};
  const SK='M0 -118 C62 -118 112 -84 116 -18 C118 40 92 92 54 108 C24 118 -24 118 -54 108 C-92 92 -118 40 -116 -18 C-112 -84 -62 -118 0 -118 Z',CH='M-104 34 C-112 66 -92 104 -60 116 C-24 128 24 128 60 116 C92 104 112 66 104 34 Z';
  // Outline
  [F1,F2].forEach(g=>{limb(c,g.pts,MINT,G);paw(g,G,MINT)});
  inHead(()=>{const g=17*s0/hs;if(back){line(c,SK,MINT,2*g);line(c,CH,MINT,2*g);limb(c,earB(-1),MINT,g);limb(c,earB(1),MINT,g)}else{line(c,HEAD,MINT,2*g);line(c,JAW,MINT,2*g);oval(c,234,-24,32+g,27+g,MINT);limb(c,sEar(),MINT,g)}});
  limb(c,neck,MINT,G);limb(c,spine,MINT,G);[B1,B2].forEach(g=>{limb(c,g.pts,MINT,G);paw(g,G,MINT)});limb(c,tail,MINT,G);
  // Front legs, then neck and collar, head, body, back legs, tail
  drawL(F1,'#10171b','#97552a');drawL(F2,'#10171b','#97552a');
  const head=()=>inHead(()=>{
    if(back){fill(c,CH,'#c57236');limb(c,earB(-1),coatLocal);limb(c,earB(1),coatLocal);fill(c,SK,'#25333b');fill(c,'M-60 -92 C-24 -108 24 -108 60 -92 C36 -78 20 -40 0 -36 C-20 -40 -36 -78 -60 -92 Z','#31434d');
      [-1,1].forEach(m=>{const e=earB(m);curve(c,[[e[1][0],e[1][1]-16],[e[2][0]+m*12,e[2][1]-16],[e[3][0]+m*8,e[3][1]-4]],SHINE,11)});line(c,'M-98 40 C-96 66 -84 86 -66 98','#e79b5c',9);line(c,'M98 40 C96 66 84 86 66 98','#e79b5c',9)}
    else{sideHead(c,p,1,1);const e=sEar();limb(c,e,INK,5);limb(c,e,coatLocal);curve(c,e.map((q,i)=>[q[0]+(6-i*2),q[1]-14+i*4]),SHINE,10)}});
  const coatLocal=c.createLinearGradient(0,-130,0,130);coatLocal.addColorStop(0,'#33454f');coatLocal.addColorStop(1,'#18222a');
  if(back)head();
  limb(c,neck,coat);
  const m=mixP(neck[0],neck[2],.52),ns=neck[1][2]/70*1.0,an=Math.atan2(neck[2][1]-neck[0][1],neck[2][0]-neck[0][0])+Math.PI/2;
  c.save();c.translate(m[0],m[1]);c.rotate(an);c.scale(ns,ns);const band='M-82 -26 Q0 -2 82 -26 L85 16 Q0 42 -85 16 Z';line(c,band,INK,13);fill(c,band,'#a56fe3');line(c,'M-30 -8 Q0 -4 34 -8','#cba6f6',7);fill(c,'M44 -16 Q64 -20 82 -26 L85 16 Q66 24 48 28 Z','#8fb0ff');line(c,'M44 -16 L48 28',INK,8);line(c,'M-46 -16 L-49 27',INK,9);c.restore();
  if(!back)head();
  limb(c,spine,coat);
  const z=(X,q)=>P(X,q);
  curve(c,[z(-52,ch([-60,-104])),z(-44,[mid[0],mid[1]-92]),z(-58,pe([10,-92]))],SHINE,8*s0);curve(c,[z(52,ch([-60,-104])),z(44,[mid[0],mid[1]-92]),z(58,pe([10,-92]))],SHINE,8*s0);
  drawL(d.fh.F[0]>d.nh.F[0]?B1:B2,coat,rust);drawL(d.fh.F[0]>d.nh.F[0]?B2:B1,coat,rust);
  // Rump over the tops of the legs, with a soft line down each hip.
  const rp=P(0,pe([-44,-20]),1);oval(c,rp[0],rp[1],88*rp[2],84*rp[2],coat);
  [-1,1].forEach(m=>{const l=m<0?d.fh:d.nh;curve(c,[z(m*70,pe([-50,-66])),z(m*100,mixP(l.J,l.K,.12)),z(m*108,mixP(l.J,l.K,.6))],SHINE,9*s0)});
  limb(c,tail,'#0f161a',5*s0);limb(c,tail,'#3a4e59');
}

/* ---------- Kids ---------- */
const KID={stride:1760,step:560,
  run:{duty:.24,on:172,off:-250.4,x:[[0,172],[.24,-250],[.34,-335],[.48,-270],[.62,-50],[.76,170],[.89,238]],y:[[0,0],[.24,0],[.34,120],[.48,265],[.62,250],[.76,165],[.89,60]],t:[[0,-10],[.08,0],[.17,14],[.24,50],[.36,92],[.5,88],[.66,28],[.82,-12],[.93,-18]]},
  walk:{duty:.6,on:150,off:-186,x:[[0,150],[.6,-186],[.7,-185],[.83,20],[.94,160]],y:[[0,0],[.6,0],[.7,60],[.83,55],[.94,25]],t:[[0,-16],[.1,0],[.42,6],[.6,42],[.72,48],[.86,0],[.95,-16]]}};
const KIDS=[
  {skin:'#8a5433',shade:'#6d3f25',hair:'#22150f',style:'puffs',shirt:'#fcd34d',dark:'#d9a520',shorts:'#0e6b38',shoe:'#ffffff',sole:'#6ee7b7'},
  {skin:'#f3c39c',shade:'#d79c72',hair:'#7a4423',style:'messy',shirt:'#34d399',dark:'#1f9d70',shorts:'#1e3a5f',shoe:'#fcd34d',sole:'#ffffff'},
  {skin:'#d99a66',shade:'#b67a49',hair:'#1b1412',style:'pony',shirt:'#fb7185',dark:'#cf4d63',shorts:'#2b2f55',shoe:'#7dd3fc',sole:'#ffffff'},
  {skin:'#5f3a26',shade:'#472a1b',hair:'#15100e',style:'curls',shirt:'#60a5fa',dark:'#3b7fd1',shorts:'#e8eef0',shoe:'#fb923c',sole:'#ffffff'}
];
// cheer 0..1 lifts both arms; hop is the jump height.
function drawKid(c,phase,k,o={}){
  const w=o.walk||0,ch=o.cheer||0,p=wrap(phase),run=1-w;
  const still=ch,lift=(16+30*cos(2*TAU*(p-.36)))*run*(1-still)+8*cos(2*TAU*(p-.3))*w*(1-still)+(o.hop||0);
  const H=[0,-418-lift],lean=lerp(lerp(13,3,w),0,ch)*RAD,up=(v)=>rot([v[0],v[1]],lean,H);
  const S=up([0,-212]),hd=up([20,-392]);
  const leg=(q,side)=>{let f=mixP(foot(KID.run,q),foot(KID.walk,q),w),t=lerp(loopKeys(KID.run.t,q),loopKeys(KID.walk.t,q),w);
    f=mixP(f,[side*34,-(o.hop||0)],still);t=lerp(t,(o.hop||0)>8?28:0,still)*RAD;
    const a=[f[0]-46*sin(t)*.9-6,f[1]-52*cos(Math.min(t,1.2))+2],[K,A]=bend([H[0]+side*10,H[1]],a,206,196,-1);return{J:[H[0]+side*10,H[1]],K,A,t}};
  const arm=(q,side)=>{const s=sin(TAU*(q+.02)),u=lerp(lerp(-10-56*s,-4-24*s,w),side>0?216:142,ch)*RAD,e=lerp(lerp(92-14*s,24,w),side>0?-14:12,ch)*RAD;
    const r=1+.3*ch,E=[S[0]+122*r*sin(u),S[1]+20+122*r*cos(u)],W=[E[0]+112*r*sin(u+e),E[1]+112*r*cos(u+e)];return{S:[S[0],S[1]+20],E,W}};
  const nl=leg(p,1),fl=leg(p+.5,-1),na=arm(p,1),fa=arm(p+.5,-1);
  const DL=(l,skin,shorts,far)=>{
    limb(c,[[...l.J,56],[...l.K,37],[...mixP(l.K,l.A,.45),33],[...l.A,22]],skin);
    limb(c,[[...mixP(l.K,l.A,.72),27],[...l.A,24]],far?'#c9d6d3':'#f4f8f7');
    limb(c,[[...l.J,62],[...mixP(l.J,l.K,.66),53]],shorts);
    c.save();c.translate(l.A[0],l.A[1]);c.rotate(l.t);
    fill(c,'M-40 14 C-44 -6 -30 -22 -10 -20 C6 -20 16 -4 40 4 C68 10 78 22 76 38 L-40 40 Z',k.shoe);line(c,'M8 -6 L20 -14 M24 2 L34 -7',far?k.shirt:k.shirt,7);
    fill(c,'M-44 32 H78 C84 46 76 52 66 52 H-34 C-46 52 -48 42 -44 32 Z',k.sole);if(far){c.globalAlpha=.24;fill(c,'M-44 14 C-44 -6 -30 -22 -10 -20 C6 -20 16 -4 40 4 C68 10 84 22 78 44 L66 52 H-34 C-46 52 -46 40 -44 14 Z','#04150e');c.globalAlpha=1}
    c.restore()};
  const DA=(a,skin,sleeve)=>{limb(c,[[...a.S,32],[...a.E,27],[...a.W,21]],skin);oval(c,a.W[0],a.W[1],31,29,skin);limb(c,[[...a.S,42],[...mixP(a.S,a.E,.62),39]],sleeve)};
  const dk='rgba(4,21,14,.28)';
  DA(fa,k.shade,k.dark);DL(fl,k.shade,k.shorts,1);limb(c,[[...fl.J,62],[...mixP(fl.J,fl.K,.66),53]],dk);
  // Hair that hangs behind.
  const b=(run*(1-ch))*sin(2*TAU*(p-.22)),HD=f=>{c.save();c.translate(hd[0],hd[1]);c.rotate(lean*.35);f();c.restore()};
  HD(()=>{if(k.style==='pony')limb(c,[[-108,-70,30],[-172,-62+16*b,46],[-226+30*w+50*ch,-14+40*b+40*w+40*ch,38],[-250+80*w+110*ch,40+56*b+60*w+50*ch,12]],k.hair);
    if(k.style==='puffs'){oval(c,-112,-118+9*b,66,64,k.hair);oval(c,62,-158+9*b,58,54,k.hair)}
    if(k.style==='curls')for(let i=0;i<9;i++){const a=(150+i*24)*RAD;oval(c,-10+134*cos(a),-18+134*sin(a)+5*b,50,50,k.hair)}});
  limb(c,[[...up([4,-206]),40],[...up([12,-262]),38]],k.shade);
  limb(c,[[...H,66],[...up([0,-90]),70],[...up([0,-176]),76]],k.shirt);
  
  oval(c,H[0],H[1],67,64,k.shorts);DL(nl,k.skin,k.shorts,0);limb(c,[[...up([0,-42]),70],[...up([0,-120]),72]],k.shirt);
  // Head and face, turned a little toward us.
  HD(()=>{
    fill(c,'M-128 -10 C-134 -92 -70 -142 6 -142 C88 -142 142 -86 142 -8 C142 74 92 134 18 134 C-66 134 -122 74 -128 -10 Z',k.skin);
    [[46],[110]].forEach(([x])=>{oval(c,x,-2,15,21,'#1a1210');oval(c,x+5,-9,6,7,'#fff')});
    line(c,'M28 -44 Q46 -56 62 -46',k.hair,9);line(c,'M96 -46 Q112 -54 124 -42',k.hair,9);
    line(c,'M86 20 Q98 26 92 32',k.shade,8);
    fill(c,'M34 48 C62 60 98 60 122 46 C122 84 104 104 80 104 C54 104 36 82 34 48 Z','#5a1a22');fill(c,'M42 53 C66 61 96 60 116 51 L114 64 C92 72 64 72 46 66 Z','#fff');oval(c,80,95,22,9,'#f08ea6');
    c.globalAlpha=.4;oval(c,18,42,20,13,'#f0705f');c.globalAlpha=1;
    const cap='M-136 26 C-164 -104 -78 -166 8 -164 C96 -162 146 -106 142 -46 C112 -88 56 -102 4 -86 C-34 -72 -58 -34 -62 14 C-72 44 -124 62 -136 26 Z';
    if(k.style==='messy'){fill(c,'M-134 34 C-166 6 -172 -28 -150 -44 C-172 -76 -150 -118 -112 -112 C-112 -154 -66 -176 -34 -154 C-12 -184 46 -182 60 -154 C98 -168 132 -134 124 -108 C152 -96 156 -62 140 -44 C126 -66 108 -76 92 -76 C84 -62 66 -60 58 -78 C40 -62 14 -58 2 -74 C-6 -50 -34 -40 -48 -46 C-44 -20 -58 0 -62 18 C-76 46 -118 54 -134 34 Z',k.hair)}
    else if(k.style==='curls'){for(let i=0;i<8;i++){const a=(186+i*21)*RAD;oval(c,2+124*cos(a),-14+118*sin(a),40,38,k.hair)}line(c,'M-118 -52 Q10 -122 136 -56',k.shirt,24)}
    else{fill(c,cap,k.hair);if(k.style==='puffs'){oval(c,-86,-98,17,17,k.shirt);oval(c,50,-134,16,16,k.shirt)}else{oval(c,-120,-72,20,24,'#fcd34d')}}
    oval(c,-58,22,23,29,k.skin);line(c,'M-64 12 Q-48 20 -58 34',k.shade,7);
  });
  DA(na,k.skin,k.dark);limb(c,[[...na.S,39],[...mixP(na.S,na.E,.58),36]],k.shirt);
}
const rnd=i=>{const x=sin(i*127.1+31.7)*43758.5453;return x-Math.floor(x)};

/* ---------- The chase, moved by the timer ---------- */
const RUN_SPEED=2700,WALK_SPEED=430;
// The timer says Final Push at 45 seconds and Walking at 30, so we close in from a minute out and catch her at 30.
const CATCH_AT=30,PUSH_FROM=62;
let cv,ctx,W=0,H=0,floor=0,S,options,calm=false;
const fresh=()=>({t:0,dist:0,dog:.1,step:.2,speed:1,walk:0,puffs:[],turn:0,weave:0,Z:null,done:0,sit:false,ready:false,move:null,rest:1.2,count:0,walked:0,log:null,Y:0,lean:0,bark:0,shake:0,wag:0,hop:0,air:0,fly:null});

// What she does, in turn. Every move takes her straight back to running or walking, so a pause or a phase change can land anywhere.
const RUN_MOVES=['look','jump','woof','butterfly','jump','zigzag'],WALK_MOVES=['shake','look','woof','look'];
const LASTS={look:2.3,woof:2.4,butterfly:5,zigzag:3.4,shake:1.5,jump:9};
const JUMP=1100,RUNUP=5200;       // how far before a log she takes off, and where she starts timing her steps for it
// Rises over the first part of a move and settles over the last part.
const hold=(t,long,edge=.3)=>ease(clamp(Math.min(t,long-t)/edge));
function startMove(q,walking,left){
  const list=walking?WALK_MOVES:RUN_MOVES;let name=list[(walking?q.walked++:q.count++)%list.length];
  // A log needs about six seconds to reach her, so none is laid just before the walk.
  if(name==='jump'&&left-CATCH_AT<8)name='look';
  q.move={name,t:0,side:(q.side=-(q.side||-1))};
  if(name==='jump')q.log={at:q.dist+q.Z+14500,step:null};
}
function playMove(q,dt,walking){
  const m=q.move;let turn=0,aim=null;q.bark=q.shake=0;q.fly=null;
  q.wag+=((walking?1:0)-q.wag)*Math.min(1,dt*3);
  if(m){
    m.t+=dt;const long=LASTS[m.name]*(walking&&m.name==='look'?1.9:1),k=hold(m.t,long);
    if(m.name==='look')turn=m.side*k;
    if(m.name==='woof'){turn=m.side*k;for(const at of[.55,1.15])q.bark=Math.max(q.bark,hold(m.t-at,.4,.14))}
    if(m.name==='shake')q.shake=hold(m.t,long,.35);
    if(m.name==='zigzag')aim=m.side*330*sin(TAU*m.t/1.7)*hold(m.t,long,.4);
    if(m.name==='butterfly'){
      // It drops in beside her, she watches and hops for it twice, and it flutters off.
      const away=Math.max(0,m.t-3.9),come=ease(clamp(m.t/1.2));
      q.fly={X:m.side*(lerp(1000,400,come)+45*sin(m.t*3.1)+520*away),Y:lerp(1500,850,come)+60*sin(m.t*4.7)+620*away*away+90*q.hop,t:m.t};
      turn=m.side*hold(m.t-.7,3.7);
      q.hop=Math.max(0,...[1.7,2.8].map(at=>{const u=(m.t-at)/.62;return u>0&&u<1?4*u*(1-u):0}));
    }else q.hop=0;
    if(m.t>=long||(m.name==='jump'&&!q.log)){q.move=null;q.rest=walking?1.1:1.5}
  }else q.hop=0;
  q.turn=turn;return aim;
}
function follow(timer,dt){
  const s=S;
  const left=timer.remaining,ready=!timer.started,walking=!timer.squad&&left<=CATCH_AT;
  // Remi sits and waits before the run, and sits again for Squad Spots.
  if(ready&&!s.ready)S=Object.assign(fresh(),{ready:true,sit:true,Z:1950});
  else if(!ready&&s.ready)S=Object.assign(fresh(),{speed:.25,Z:1950});
  else if(timer.squad&&!s.sit){s.sit=true;s.done=0}
  else if(!timer.squad&&!ready&&s.sit)S=fresh();
  const q=S;
  if(q.sit){q.done+=dt;q.speed=0;q.walk=1;q.puffs=[];q.log=null;if(!q.ready)q.Z=lerp(q.Z||1820,1820,1-Math.exp(-dt*3));return}
  q.t+=dt;
  const target=walking?0:1;if(calm)q.speed=target;else q.speed+=(target-q.speed)*Math.min(1,dt*2.2);
  q.walk=ease(clamp((1-q.speed)*1.25));
  const span=Math.max(1,timer.total-CATCH_AT),k=clamp((timer.total-left)/span),push=ease(clamp((PUSH_FROM-left)/(PUSH_FROM-CATCH_AT)));
  const Z=lerp(2550,1980,.3*k+.7*push)+(calm?0:130*sin(q.t*.5)*(1-push))-(walking?160:0);
  q.Z=q.Z===null||calm?Z:lerp(q.Z,Z,1-Math.exp(-dt*1.4));
  if(calm){q.dog=.3;q.turn=walking?1:0;return}
  const v=lerp(RUN_SPEED,WALK_SPEED,1-q.speed),w=q.walk,before=q.dog;
  q.dist+=v*dt;
  // The walk starts with a shake-off, whatever she was doing.
  if(walking!==q.walking){q.walking=walking;q.move=null;if(!q.air)q.log=null;q.rest=walking?1.4:1.2}
  if(!q.move&&(q.rest-=dt)<=0&&dt)startMove(q,walking,left);
  const aim=playMove(q,dt,walking);
  // Steps a second follow the ground speed, so paws keep their grip as everyone slows down.
  const stride=lerp(DOG.stride,DOG.step,w),gap=q.log?q.log.at-q.dist-q.Z:Infinity;
  if(gap<RUNUP&&gap>-JUMP){
    // Time the last strides so her back feet push off right at the log, and her front feet touch down after it.
    const l=q.log;if(l.step===null){l.from=q.dog;l.gap=gap;l.step=Math.max(1,Math.round(q.dog+(gap-JUMP)/stride-.2))+.2;if(l.step<=q.dog)l.step+=1}
    q.dog=gap>JUMP?lerp(l.from,l.step,clamp((l.gap-gap)/(l.gap-JUMP))):l.step+.25*(JUMP-gap)/(2*JUMP);
  }else q.dog+=dt*v/stride;
  q.step+=dt*v/lerp(KID.stride,KID.step,w)*2;
  const air=Math.abs(gap)<JUMP?1-(gap/JUMP)**2:0;q.Y=360*air+170*q.hop;
  if(q.air>0&&!air)for(let i=0;i<3;i++)q.puffs.push({a:-.12*i,r:44+10*i});
  q.air=air;if(gap<-q.Z)q.log=null;
  if(w<.4&&q.Y<20)for(const at of[.2,.29,.68,.76])if(Math.floor(before-at)<Math.floor(q.dog-at))q.puffs.push({a:0,r:26+18*((at*37)%1)});
  q.puffs.forEach(p=>{p.a+=dt*2.2});q.puffs=q.puffs.filter(p=>p.a<1);
  const was=q.weave,home=q.log&&gap<RUNUP?0:(170*sin(q.t*.8)+60*sin(q.t*1.9))*(1-w);
  q.weave=lerp(q.weave,aim===null?home:aim,1-Math.exp(-dt*(aim===null?3:9)));
  if(dt)q.lean=lerp(q.lean,clamp((q.weave-was)/dt*.055,-70,70),1-Math.exp(-dt*10));
}
function confetti(){
  const c=ctx,s=S;for(let i=0;i<70;i++){const t=s.done*(.35+.3*rnd(i+7))+rnd(i)*.25-.1;if(t<0||t>1.2)continue;c.save();c.translate(W*rnd(i+300)+H*.05*sin(s.done*3+i),H*(t*1.1-.1));c.rotate(s.done*4*(rnd(i+40)-.5)+i);c.fillStyle=['#fcd34d','#6ee7b7','#a56fe3','#fb7185','#8fb0ff'][i%5];c.fillRect(-H*.009,-H*.005,H*.018,H*.01);c.restore()}
}

// Each plant, rock and post is drawn once and then stamped, which is much lighter than drawing every leaf again.
// A stamp is k wide, and its feet are at (0, 0).
const STAMPS={};
const PLANTS={
  oak0:[360,430,c=>oak(c,'#12654d','#1b7a5c')],
  oak1:[360,430,c=>oak(c,'#2a6b3a','#3b8247')],
  pine:[300,470,c=>{oval(c,0,0,120,13,SHADE);fill(c,'M-13 0 L-9 -110 H9 L13 0 Z','#4d3827');
    for(const[y,w,h,a,b]of[[-60,140,150,'#0d4a3a','#146049'],[-150,115,140,'#0f5341','#176b52'],[-240,88,130,'#115c48','#1b785b'],[-325,58,125,'#146650','#208766']]){
      fill(c,`M0 ${y-h} L${w} ${y} Q${w*.72} ${y-14} ${w*.5} ${y+8} Q${w*.25} ${y-10} 0 ${y+10} Q${-w*.25} ${y-10} ${-w*.5} ${y+8} Q${-w*.72} ${y-14} ${-w} ${y} Z`,a);
      fill(c,`M0 ${y-h} L${-w} ${y} Q${-w*.72} ${y-14} ${-w*.5} ${y+8} Q${-w*.3} ${y-40} 0 ${y-h} Z`,b)}}],
  bush:[200,130,c=>{oval(c,0,0,88,11,SHADE);oval(c,-48,-34,40,36,'#1f7a4c');oval(c,48,-32,42,34,'#1f7a4c');oval(c,0,-54,56,52,'#27895a');oval(c,-14,-72,28,22,'#3aa76c');oval(c,0,-16,74,18,'#1f7a4c');for(const[x,y]of[[-52,-38],[-22,-34],[10,-52],[34,-76],[30,-26],[62,-38]])oval(c,x,y,6,6,'#fb7185')}],
  grass:[130,80,c=>{for(const[x,a,l,g]of[[-34,-26,52,0],[-18,-10,70,1],[0,4,58,0],[16,12,74,1],[34,28,50,0]]){c.save();c.translate(x,0);c.rotate(a*RAD);fill(c,`M-9 2 Q-5 ${-l*.6} 0 ${-l} Q7 ${-l*.6} 9 2 Z`,g?'#3aa76c':'#2b8f5c');c.restore()}}],
  bloom:[150,110,c=>{for(const[x,h,p]of[[-42,62,'#fcd34d'],[-6,88,'#c9a2f5'],[36,66,'#fcd34d']]){line(c,`M${x*.6} 0 Q${x} ${-h*.5} ${x} ${-h}`,'#2b8f5c',6);for(let i=0;i<5;i++){const a=i*TAU/5;oval(c,x+11*cos(a),-h+11*sin(a),9,9,p)}oval(c,x,-h,7,7,'#7a4a1f')}}],
  rock:[200,120,c=>{oval(c,0,0,92,12,SHADE);fill(c,'M-84 2 C-92 -40 -62 -84 -18 -90 C34 -98 82 -58 84 0 Z','#6f7f7c');fill(c,'M-66 -34 C-54 -68 -24 -82 6 -80 C-10 -62 -34 -46 -66 -34 Z','#93a5a0');fill(c,'M10 2 C22 -30 52 -44 78 -30 C84 -18 84 -8 84 2 Z','#2f8f5b')}],
  log:[340,130,c=>{oval(c,0,2,160,13,SHADE);fill(c,'M-140 0 V-78 H118 V0 Z','#6a4a30');line(c,'M-120 -56 H70','#83603f',7);line(c,'M-90 -28 H96','#543a25',7);oval(c,118,-39,27,40,'#c99a63');oval(c,118,-39,17,27,'#a87643');oval(c,118,-39,7,12,'#c99a63');fill(c,'M-146 -74 C-120 -100 -60 -92 -30 -84 C0 -92 20 -84 26 -74 C-20 -62 -100 -58 -146 -74 Z','#37995f')}],
  fallen:[900,120,c=>{oval(c,0,2,430,14,SHADE);fill(c,'M-420 0 C-432 -30 -428 -66 -414 -84 L398 -92 V0 Z','#6a4a30');line(c,'M-380 -62 H-60 M20 -66 H330','#83603f',7);line(c,'M-300 -30 H120 M210 -30 H360','#543a25',7);oval(c,398,-46,26,46,'#c99a63');oval(c,398,-46,16,30,'#a87643');oval(c,398,-46,7,13,'#c99a63');fill(c,'M-330 -78 C-290 -108 -190 -104 -150 -90 C-110 -104 -60 -98 -40 -82 C-120 -66 -260 -62 -330 -78 Z','#37995f')}],
  post:[150,250,c=>{oval(c,0,0,46,8,SHADE);fill(c,'M-17 0 V-222 L0 -238 L17 -222 V0 Z','#6a4a30');line(c,'M-8 -8 V-205','#83603f',5);fill(c,'M-66 -204 H44 L70 -170 L44 -136 H-66 Z','#c08a52');line(c,'M-58 -196 H40','#dbab74',5);
    oval(c,-10,-160,15,12,'#4a2f1a');for(const[x,y]of[[-29,-172],[-17,-184],[-2,-184],[10,-172]])oval(c,x,y,6,7.5,'#4a2f1a')}]
};
const SHADE='rgba(2,18,12,.3)';
function oak(c,g,hi){
  oval(c,0,0,140,15,SHADE);fill(c,'M-26 0 C-14 -40 -14 -120 -16 -190 H16 C14 -120 14 -40 26 0 Z','#4d3827');line(c,'M-6 -20 V-150','#65492f',6);
  oval(c,-62,-205,88,80,g);oval(c,62,-198,88,80,g);oval(c,0,-285,112,118,g);oval(c,-26,-318,60,56,hi);oval(c,-84,-222,34,28,hi);
}
// Far-away plants use a small copy, which is quicker to draw.
function stamp(c,name,x,y,k,flip=1){
  const[w,h,draw]=PLANTS[name],size=k<.14?.14:k<.4?.4:1,id=name+size;let t=STAMPS[id];
  if(!t){t=STAMPS[id]=document.createElement('canvas');t.width=Math.ceil(w*size);t.height=Math.ceil((h+20)*size);const d=t.getContext('2d');d.scale(size,size);d.translate(w/2,h);draw(d)}
  c.save();c.translate(x,y);if(flip<0)c.scale(-1,1);c.drawImage(t,-w/2*k,-h*k,t.width/size*k,t.height/size*k);c.restore();
}
/* ---------- Chase cam: we are the runner ---------- */
// A dirt trail winding through the woods. Things are placed by how far down the path they are, then seen in perspective.
function drawScene(){
  const c=ctx,s=S,dpr=cv.width/W,run=1-s.walk,done=s.sit;c.setTransform(dpr,0,0,dpr,0,0);
  const step=s.step,D=s.dist;
  // Small, soft camera movement: about 1% of the picture.
  const B=H-floor,F=Math.min(B,W*.8),bob=done||calm?0:(9*run+4*s.walk)*sin(TAU*step),cam={f:F*1.02,cx:W/2,hz:B*.42+bob*F/1000,h:930,x:(done||calm?0:8)*sin(TAU*step/2)};
  const bend=2.6e-5*(sin(D/9000)+.6*sin(D/5200+1)),off=z=>bend*z*z,head=9000*(1-cos(D/9000))+.6*5200*(cos(1)-cos(D/5200+1));
  const P=(X,z,y=0)=>{const q=cam.f/z;return[cam.cx+(X+off(z)-cam.x)*q,cam.hz+(cam.h+y)*q,q]};
  const hz=cam.hz;
  const sky=c.createLinearGradient(0,0,0,hz);sky.addColorStop(0,'#06281f');sky.addColorStop(.6,'#0f5a47');sky.addColorStop(1,'#4fc297');c.fillStyle=sky;c.fillRect(0,0,W,hz+2);
  const pan=-head*2.6e-5*F*.9;
  [[.115,.035,5,'#1f7f63',.6],[.055,.022,11,'#176b53',1]].forEach(([b,a,wl,col,k])=>{c.fillStyle=col;c.beginPath();c.moveTo(0,hz+2);for(let x=0;x<=W+16;x+=16){const q=(x-pan*k)/F*wl;c.lineTo(x,hz-F*(b+a*sin(q)+a*.5*sin(q*2.3+1)))}c.lineTo(W+16,hz+2);c.fill()});
  c.fillStyle='#1c7f5c';c.fillRect(0,hz,W,H-hz+2);
  const near=cam.f*cam.h/(H-hz+20),FAR=16000,Zs=[];{let z=near;while(z<FAR){Zs.push(z);z*=1.16}Zs.push(FAR)}
  const strip=(a,b,z0,z1,part)=>{const L=Zs.filter(z=>z>z0&&z<z1);L.unshift(Math.max(z0,near));L.push(Math.min(z1,FAR));if(!part)c.beginPath();L.forEach((z,i)=>{const q=P(a,z);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});for(let i=L.length-1;i>=0;i--){const q=P(b,L[i]);c.lineTo(q[0],q[1])}c.closePath();if(!part)c.fill()};
  // Things every `gap` along the path. i stays with the same thing as we pass it.
  const along=(gap,f,far=FAR)=>{const a=Math.ceil((D+near*.8)/gap),n=Math.floor((D+far)/gap);for(let i=n;i>=a;i--)f(i*gap-D,i)};
  // The trail: worn dirt with uneven edges. Edge points stay on the same spot of ground, so they pass by instead of wobbling.
  const edge=(g,m)=>m*(700+55*sin(g/610+m)+34*sin(g/237+m*2)),spots=[near];
  for(let g=Math.ceil((D+near+1)/130)*130;g<D+FAR;g+=g-D<3500?130:g-D<8000?390:1170){if(g-D>=3500)g=Math.ceil(g/390)*390;spots.push(g-D)}
  const dirt=(k,col)=>{c.fillStyle=col;c.beginPath();for(const m of[-1,1]){const n=spots.length;for(let i=0;i<n;i++){const z=spots[m<0?i:n-1-i],q=P(edge(z+D,m)*k,z);i||m>0?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}}c.closePath();c.fill()};
  // Soft patches of moss on the forest floor.
  along(900,(z,i)=>{const m=i%2?1:-1,q=P(m*(1300+2600*rnd(i+3)),z),k=q[2];oval(c,q[0],q[1],(420+380*rnd(i))*k,(420+380*rnd(i))*k*cam.h/z*.8,i%3?'#218a65':'#176f51')},11000);
  dirt(1,'#5b432c');dirt(.86,'#755739');dirt(.5,'#84643f');
  // Pebbles and fallen leaves lie flat on the dirt.
  along(230,(z,i)=>{const q=P((rnd(i+11)-.5)*1240,z),k=q[2],f=cam.h/z,r=(14+20*rnd(i+2))*k,leaf=i%3===0;if(z<near)return;oval(c,q[0],q[1],leaf?r*1.35:r,(leaf?r:r*1.25)*Math.max(.3,f),leaf?['#c9803a','#d8a53d','#5f9a4a'][Math.abs(i/3)%3]:i%2?'#a08560':'#4e3925',leaf?rnd(i)*.8-.4:0)},4200);
  // Woods, plants, trail posts and cheering classmates, far to near, with Remi in her place among them.
  const list=[],put=(name,X,z,size,flip)=>{const q=P(X,z);if(q[0]<-size*q[2]||q[0]>W+size*q[2])return;const k=size/PLANTS[name][0]*q[2];if(z>9500){c.globalAlpha=clamp((13000-z)/2500);stamp(c,name,q[0],q[1],k,flip);c.globalAlpha=1}else stamp(c,name,q[0],q[1],k,flip)};
  along(680,(z,i)=>{const m=i%2?1:-1,r=rnd(i+9),x=m*(1500+1900*rnd(i));list.push([z,()=>put(r<.42?'pine':r<.72?'oak0':'oak1',x,z,1250+650*rnd(i+5),rnd(i+4)>.5?1:-1)])},12000);
  along(380,(z,i)=>{const m=i%2?1:-1,r=rnd(i+21),far=60+200*rnd(i+8);list.push([z,()=>put(r<.55?'grass':r<.82?'bush':'bloom',edge(z+D,m)*1.04+m*far,z,r<.55?230:r<.82?380:250,rnd(i)>.5?1:-1)])},6500);
  along(2300,(z,i)=>{const m=i%2?-1:1;list.push([z,()=>put(i%3?'rock':'log',m*(i%3?940:1130),z,i%3?300+140*rnd(i):700,m)])},11000);
  along(6400,(z,i)=>{const m=i%2?1:-1;list.push([z+3300,()=>put('post',m*900,z+3300,400)])},9500);
  along(6400,(z,i)=>{const m=i%2?-1:1;for(const j of[0,1])list.push([z+j*330,()=>{const q=P(m*(1080+j*330),z+j*330),k=q[2]*.92,hop=Math.max(0,sin(TAU*(s.t*1.4+j*.4)))*90;if(z>9500||z<near)return;oval(c,q[0],q[1],170*k,24*k,'rgba(2,18,12,.35)');c.save();c.translate(q[0],q[1]);c.scale(-m*k,k);drawKid(c,.2,KIDS[(i*2+j+4)%4],{cheer:1,hop});c.restore()}])},9500);
  if(s.log&&!done){const z=s.log.at-D;if(z>near&&z<FAR)list.push([z,()=>{const q=P(0,z);c.globalAlpha=clamp((14500-z)/3000);stamp(c,'fallen',q[0],q[1],1.75*q[2]);c.globalAlpha=1}])}
  const RX=done?0:s.weave;
  list.push([s.Z,()=>{const q=P(RX,s.Z),k=q[2],vy=-off(s.Z);const low=done?1:1-.45*clamp(s.Y/360);oval(c,q[0],q[1],(done?230:190)*k*low,40*k*low,'rgba(2,18,12,.45)');
    s.puffs.forEach(p=>{if(p.a<0)return;c.globalAlpha=.45*(1-p.a);for(const m of[-1,1])oval(c,q[0]+m*(90+90*p.a)*k,q[1]-(10+60*p.a)*k,(p.r+60*p.a)*k,(p.r+40*p.a)*k,'#cdb08a')});c.globalAlpha=1;
    if(done){const b=calm?1:1+.014*sin(s.done*5),e=calm||s.ready?1:ease(clamp(s.done*4)),h=.95*1060*k;c.save();c.translate(q[0],q[1]);c.scale(lerp(.5,1,e)/Math.sqrt(b),lerp(.9,1,e)*b);drawSitting(c,h,calm?{}:sitting(s.done,s.ready));c.restore()}
    else drawRemiBehind(c,s.dog,cam,{X:RX-vy,Z:s.Z,Y:s.Y},{walk:s.walk,turn:s.turn,t:s.t,lean:s.lean,shake:s.shake,wag:s.wag,bark:s.bark});
    if(done)return;
    const at=(X,Y)=>[q[0]+X*k,q[1]-Y*k];
    if(s.fly){const b=at(s.fly.X,s.fly.Y);butterfly(c,b[0],b[1],k*1.7,s.fly.t)}
    if(s.shake)for(let i=0;i<9;i++){const u=wrap(s.t*1.9+i*.37),a=(i/9*200-190)*RAD,b=at(cos(a)*(190+330*u),520-sin(a)*(230+260*u)-260*u*u);c.globalAlpha=s.shake*(1-u);oval(c,b[0],b[1],11*k,11*k,'#cdb08a');c.globalAlpha=1}
    if(s.bark>.05){const m=s.turn<0?-1:1,b=at(m*470,980);bubble(c,'WOOF!',b[0],b[1],k*(.75+.25*s.bark),m,clamp(s.bark*2))}}]);
  list.sort((a,b)=>b[0]-a[0]).forEach(q=>q[1]());
  if(done&&!s.ready&&!calm&&s.done<6)confetti();
}

function butterfly(c,x,y,k,t){
  const open=.25+.75*Math.abs(cos(t*11));c.save();c.translate(x,y);c.scale(k,k);c.rotate(.25*sin(t*2.3));
  for(const m of[-1,1]){c.save();c.scale(m*open,1);oval(c,42,-26,42,34,INK,-.5);oval(c,42,-26,35,27,'#fcd34d',-.5);oval(c,32,26,30,25,INK,.5);oval(c,32,26,23,18,'#c9a2f5',.5);oval(c,50,-32,9,8,'#fff4cc');c.restore()}
  oval(c,0,0,8,34,INK);line(c,'M-2 -30 Q-8 -52 -20 -58 M2 -30 Q8 -52 20 -58',INK,5);c.restore();
}
function bubble(c,text,x,y,k,m,show){
  c.save();c.globalAlpha=show;c.translate(x,y);c.scale(k,k);c.rotate(m*.07);
  c.save();c.scale(m,1);fill(c,'M-160 40 L-215 150 L-70 78 Z','#f4fbf8');c.restore();
  fill(c,'M-190 -85 H190 Q225 -85 225 -50 V50 Q225 85 190 85 H-190 Q-225 85 -225 50 V-50 Q-225 -85 -190 -85 Z','#f4fbf8');
  c.fillStyle='#0b3d2e';c.font='800 122px Inter, system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,7);c.restore();
}

/* ---------- Sitting ---------- */
// What she does while she sits, from how long she has been sitting. Before the run she tilts her head, blinks and offers
// a paw now and then. In Squad Spots she starts with a high five.
function sitting(t,waiting){
  const u=waiting?(t+4)%12:t%11,five=waiting?hold(u-8.2,2.6,.35):hold(u-1.1,3.4,.35);
  const tilt=waiting?hold(u-5,2.4,.4)-.5*five:hold(u-5.6,1.9,.4)-hold(u-8.1,1.9,.4)-.45*five;
  const b=t%3.7,blink=Math.max(hold(b-3.1,.26,.1),t%7.4>3.7?hold(b-3.4,.26,.1):0);
  return{tilt,five,blink,still:!tilt&&!five&&!blink,tap:sin(clamp((u-(waiting?8.6:1.5))/.45)*Math.PI),t};
}
// Drawn in the picture's own units, where x = 0 is the middle of her head and y = 0 is the top of it.
function drawSitting(c,h,o){
  if(!SIT.body.naturalWidth||!SIT.head.naturalWidth||!SIT.lifted.naturalWidth)return;
  const u=h/1060,five=o.five||0,layer=i=>c.drawImage(i,-285,-60,620,1060);
  c.translate(-310*u,-h*.945);c.scale(u,u);c.translate(285,60);
  layer(five?SIT.lifted:SIT.body);
  if(five){
    // Her front leg comes up and shows us the pads.
    const wave=o.tap*16,F=[lerp(62,196,five),lerp(890,548-wave,five)],K=[lerp(84,168,five),lerp(770,752,five)];
    limb(c,[[84,640,50],[...K,44],[...F,40]],'#0d1418',7);limb(c,[[84,640,50],[...K,44],[...mixP(K,F,.3),41]],'#1c262c');limb(c,[[...mixP(K,F,.28),41],[...mixP(K,F,.6),39],[...F,42]],'#cf7a3a');
    c.save();c.translate(F[0],F[1]);const g=lerp(.72,1.4+.14*o.tap,five);c.scale(g,g);
    for(const[x,y]of[[-37,-28],[-14,-48],[14,-48],[37,-28]])oval(c,x,y,21,23,'#0d1418');oval(c,0,0,57,49,'#0d1418');
    for(const[x,y]of[[-37,-28],[-14,-48],[14,-48],[37,-28]])oval(c,x,y,17,19,'#da8745');oval(c,0,0,52,44,'#da8745');
    c.globalAlpha=clamp(five*2-1);oval(c,0,8,25,20,'#3a231a');for(const[x,y]of[[-34,-27],[-13,-45],[13,-45],[34,-27]])oval(c,x,y,9,11,'#3a231a');
    if(o.tap>.05)for(let i=0;i<7;i++){const a=(-160+i*23)*RAD,r=88+26*o.tap;c.globalAlpha=o.tap;c.strokeStyle='#fcd34d';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(r*cos(a),r*sin(a));c.lineTo((r+26)*cos(a),(r+26)*sin(a));c.stroke()}
    c.restore();
  }
  c.translate(0,330);c.rotate((o.tilt||0)*11*RAD);c.translate(0,-330);layer(SIT.head);
  if(o.blink){c.rotate(-2*RAD);for(const x of[-70,70]){c.save();c.translate(x+10,70);c.beginPath();c.ellipse(0,0,29,27,0,0,TAU);c.clip();c.fillStyle='#26343c';c.fillRect(-30,-29,60,58*o.blink);c.restore();if(o.blink>.7)line(c,`M${x-14} 82 Q${x+10} 96 ${x+34} 82`,INK,6)}}
}

/* ---------- Keeping it light ---------- */
// Slow computers get a slightly softer picture instead of a jumpy one. It never changes the timer.
const SHARP=[1.5,1,.8,.65];
function create(canvas,opts){
  cv=canvas;ctx=cv.getContext('2d');options=opts;S=fresh();
  const calmQuery=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,last=0,late=0,level=0,slow=0,onScreen=true;
  const size=()=>{const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,SHARP[level]);
    if(!w||!h){W=0;return}
    W=w;H=h;const pw=Math.round(w*d),ph=Math.round(h*d);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}};
  // While she sits and waits, only her head tilts, blinks and paw lifts are drawn. In between, the picture rests.
  let rested=false;
  const waiting=()=>!options.getTimer().started;
  const paint=dt=>{if(!W)return;floor=options.getFloor();follow(options.getTimer(),dt);drawScene()};
  const shouldMove=()=>W>0&&onScreen&&!calm&&(options.getTimer().running||waiting());
  const loop=now=>{
    frame=0;if(!shouldMove()){last=0;return}
    let gap=last?now-last:16;last=now;
    // About a second of slow frames in a row lowers the sharpness one step.
    slow=gap>30&&gap<400?slow+1:Math.max(0,slow-2);
    if(slow>30&&level<SHARP.length-1){level++;slow=0;size()}
    // Waiting needs only about 25 pictures a second.
    if(waiting()){late+=gap;if(late<38){frame=requestAnimationFrame(loop);return}gap=late}
    late=0;
    if(S.ready&&waiting()&&sitting(S.done+gap/1000,true).still&&rested)S.done+=Math.min(.1,gap/1000);
    else{paint(Math.min(.1,gap/1000));rested=S.ready&&sitting(S.done,true).still}
    frame=requestAnimationFrame(loop);
  };
  const refresh=()=>{
    calm=calmQuery.matches;if(!W)size();
    if(shouldMove()){if(!frame||waiting())rested=false;if(!frame){last=0;frame=requestAnimationFrame(loop)}}
    else paint(0);
  };
  new ResizeObserver(()=>{size();if(W){paint(0);refresh()}}).observe(cv);
  if(window.IntersectionObserver)new IntersectionObserver(e=>{onScreen=e[e.length-1].isIntersecting;refresh()}).observe(cv);
  calmQuery.addEventListener('change',refresh);
  loadSitting(()=>{rested=false;refresh()});
  return{refresh,sharpness:()=>SHARP[level]};
}
// Her sitting picture is the approved drawing that is already in index.html, split so her head and one paw can move.
const SIT={body:new Image(),lifted:new Image(),head:new Image()};
const LIFTED_LEG=['M36 650','M112 640','M44 752','M84 806','M42 918','M74 918'];
function loadSitting(ready){
  const symbol=document.getElementById('icon-remi-sitting');if(!symbol)return;
  const picture=(image,edit)=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox',symbol.getAttribute('viewBox'));svg.setAttribute('width','496');svg.setAttribute('height','848');
    [...symbol.childNodes].forEach(n=>svg.appendChild(n.cloneNode(true)));
    // Inside the scaled group: the outline first, then her body and legs, and her head last.
    const parts=svg.querySelector('g[transform*="scale(.1)"]');parts.firstElementChild.remove();edit(parts,parts.lastElementChild);
    image.onload=ready;image.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  };
  picture(SIT.body,(all,head)=>head.remove());
  picture(SIT.lifted,(all,head)=>{head.remove();[...all.children].forEach(n=>{if(LIFTED_LEG.some(d=>(n.getAttribute('d')||'').startsWith(d)))n.remove()})});
  picture(SIT.head,(all,head)=>{[...all.children].forEach(n=>{if(n!==head)n.remove()})});
}
window.RemiChase={create};
})();
