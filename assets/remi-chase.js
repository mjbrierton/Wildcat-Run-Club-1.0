// Run with Remi: the first-person chase behind the PE timer.
// index.html loads this file only when a Run with Remi round is open on a big screen. It draws a picture,
// plays one bark (assets/remi-bark.mp3) and does nothing else: it reads the timer, and never touches scores, the shared timer or the database.
//
//   const chase = RemiChase.create(canvas, { getTimer, getFloor, getSetting });
//   chase.refresh();   // after the timer changes: start, pause, reset, or a new second
//
// getTimer() gives { started, running, squad, total, remaining } with remaining in seconds, fractions included.
// getSetting() gives where the run happens: trail, winter, school, city or moon.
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
// w blends a gallop into a walk. still blends either one into standing on all four feet.
function dogPose(p,w=0,still=0){
  const go=1-still,flex=cos(TAU*(p-.88))*(1-w)*go,pitch=(-6.5*cos(TAU*(p-.17)))*(1-w)*RAD*go;
  const lift=((26+34*cos(2*TAU*(p-.37)))*(1-w)+5*cos(2*TAU*p)*w)*go;
  const y=-424-lift,mid=[-10,y];
  const S=rot([178-16*flex,0],pitch,mid),H=rot([-182+44*flex,8*flex],pitch,mid);
  const ca=pitch+7*flex*RAD,pa=pitch-23*flex*RAD;
  const leg=(k,hind)=>{
    const g=DOG.gallop,s=DOG.walk,n=hind?'hind':'fore',q=p-g.at[k],r=p-s.at[k],home=hind?-190:178;
    const f=mixP(mixP(foot(g[n],q),foot(s[n],r),w),[hind?-16:-6,0],still),a=lerp(lerp(loopKeys(g[n].a,q),loopKeys(s[n].a,r),w),hind?9:3,still)*RAD;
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
// looks back over. yaw turns all of her around: 0 is running away from us and half a turn is facing us. lean tips her into a swerve, shake is the shake-off after a run, wag and bark move tail and head.
function drawRemiBehind(c,phase,cam,at,o={}){
  const still=o.still||0,w=o.walk||0,p=wrap(phase),d=dogPose(p,w,still),run=(1-w)*(1-still),turn=o.turn||0;
  const yaw=o.yaw||0,co=cos(yaw),si=sin(yaw)*(o.way||1);
  const shake=o.shake||0,fast=sin((o.t||0)*36),up=at.Y||0,sway=(10*sin(TAU*p))*run+16*sin(TAU*p)*w*(1-still)+(o.lean||0)+60*shake*fast;
  const deep=(X,q)=>q[0]*co-X*si; // how much farther from us than her middle
  const P=(X,q,r=0)=>{const s=cam.f/Math.max(300,at.Z+deep(X,q)*.6);return[cam.cx+(at.X+X*co+q[0]*si+sway*(q[1]/-500)-cam.x)*s,cam.hz+(cam.h-up+q[1])*s,r*s]};
  const s0=cam.f/at.Z,G=17*s0,top=P(0,[0,-760])[1],bot=P(0,[0,0])[1];
  const coat=c.createLinearGradient(0,top,0,bot);coat.addColorStop(0,'#3a4e59');coat.addColorStop(.5,'#212e35');coat.addColorStop(1,'#151d22');
  const rust=c.createLinearGradient(0,lerp(top,bot,.6),0,bot);rust.addColorStop(0,'#da8745');rust.addColorStop(1,'#bf6c32');
  const leg=(l,X,cut)=>l.hind?{pts:[P(X*.86,l.J,72),P(X*1.2,mixP(l.J,l.K,.6),60),P(X*1.2,l.K,42),P(X*1.04,mixP(l.K,l.A,.6),30),P(X,l.A,24),P(X*.98,l.F,23)],F:l.F,X:X*.98,l,cut}
    :{pts:[P(X,l.J,58),P(X*1.12,l.K,40),P(X,l.A,24),P(X*.96,l.F,22)],F:l.F,X:X*.96,l,cut};
  const paw=(g,grow,col)=>{const q=P(g.X,[g.F[0],g.F[1]+2]),s=q[2]=cam.f/(at.Z+deep(g.X,g.F)*.6),kick=yaw?0:clamp((g.l.toe-.45)/1);
    oval(c,q[0],q[1],35*s+grow,lerp(23,33,kick)*s+grow,col);
    // Paw pads show when a foot kicks back toward us.
    if(!grow&&kick>.15){c.globalAlpha=clamp(kick*1.6);oval(c,q[0],q[1]+6*s,15*s,11*s,'#2a1a14');[-20,-7,7,20].forEach((x,i)=>oval(c,q[0]+x*s,q[1]-(i%3?17:9)*s,6*s,7*s,'#2a1a14'));c.globalAlpha=1}};
  const drawL=(g,co,ru)=>{limb(c,g.pts,ru,0,g.cut-.08,1);paw(g,0,ru);limb(c,g.pts,co,.6*s0,0,g.cut)};
  const F1=leg(d.ff,-70,.5),F2=leg(d.nf,70,.5),B1=leg(d.fh,-68,.6),B2=leg(d.nh,68,.6);
  const ch=q=>rot(q,d.ca,d.S),pe=q=>rot(q,d.pa,d.H),mid=mixP(d.S,d.H,.5);
  const spine=[P(0,ch([10,-6]),120),P(0,ch([-70,-14]),117),P(0,[mid[0],mid[1]-12-16*d.flex],104),P(0,pe([30,-20]),98),P(0,pe([-24,-16]),94)];
  const hp=[lerp(400,360,w),lerp(-690,-715,w)-16*cos(TAU*(p-.17))*run-6*cos(2*TAU*p)*w];
  const side=turn<0?-1:1,k=Math.abs(turn),H=P(side*k*34,hp),hs=cam.f/(at.Z+deep(0,hp)*.6);
  const neck=[P(0,ch([20,-40]),86),P(0,mixP(ch([30,-50]),hp,.55),70),P(0,[hp[0],hp[1]+20],66)];
  const tb=pe([-66,-84]),wag=26*sin(2*TAU*p)*(run*.7+.6*w)+34*(o.wag||0)*sin((o.t||0)*21),tail=[P(0,[tb[0],tb[1]+18],24),P(wag*.7,[tb[0]-24,tb[1]-14],20),P(wag*1.7,[tb[0]-40,tb[1]-42],13)];
  const flap=lerp(run*cos(TAU*(p-.47)),1.5*fast,shake),flap2=lerp(run*cos(TAU*(p-.56)),1.5*sin((o.t||0)*36-.7),shake);
  if(yaw){drawRemiTurned();return}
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

  // Any other way around. The far legs go behind her body and the near ones in front of it.
  function drawRemiTurned(){
    const legs=[F1,F2,B1,B2].map(g=>[deep(g.X,g.F),g]).sort((a,b)=>b[0]-a[0]),far=legs.filter(q=>q[0]>=0),close=legs.filter(q=>q[0]<0);
    const facing=co<-.45,away=co>.55,G2=G/hs,bob=6*sin((o.t||0)*13)*still;
    // Her front uses the approved sitting drawing's units: x = 0 is the middle of her face and y = 0 is the top of it.
    const front=(f,dy=0,a=0)=>{const q=P(0,[lerp(178,hp[0],.6),-858]);c.save();c.translate(q[0],q[1]);c.scale(hs*.93*(facing?lerp(.62,1,clamp((-co-.45)/.4)):1),hs*.93);c.translate(0,dy+300);c.rotate(a);c.translate(0,-300);f();c.restore()};
    const sideFace=f=>{c.save();c.translate(H[0],H[1]);c.scale(hs*(si<0?-1:1)*lerp(.6,1,clamp(Math.abs(si)*1.3-.3)),hs);c.rotate(-3*RAD);f();c.restore()};
    const skull=f=>{c.save();c.translate(H[0],H[1]);c.scale(hs*lerp(.62,1,clamp((co-.55)/.45)),hs);f();c.restore()};
    const ear=[[-34,-76,30],[-62,-48,43],[-92,-28,50],[-128,34,34]],earBack=m=>[[m*78,-66,32],[m*108,-44,44],[m*138,-20,51],[m*170,48,35]];
    const BACK='M0 -118 C62 -118 112 -84 116 -18 C118 40 92 92 54 108 C24 118 -24 118 -54 108 C-92 92 -118 40 -116 -18 C-112 -84 -62 -118 0 -118 Z';
    const tilt=(o.tilt||0)*9*RAD;
    legs.forEach(([,g])=>{limb(c,g.pts,MINT,G);paw(g,G,MINT)});limb(c,neck,MINT,G);limb(c,spine,MINT,G);limb(c,tail,MINT,G);
    if(facing)front(()=>{c.rotate(-2*RAD);line(c,FACE,MINT,2*G2);for(const m of[-1,1]){c.save();c.scale(m,1);line(c,FACE_EAR,MINT,2*G2);c.restore()}sideTongue(c,o.t||0,G2+4,MINT)},bob,tilt);
    else if(away)skull(()=>{line(c,BACK,MINT,2*G2);for(const m of[-1,1])limb(c,earBack(m),MINT,G2)});
    else sideFace(()=>{line(c,HEAD,MINT,2*G2);line(c,JAW,MINT,2*G2);oval(c,234,-24,32+G2,27+G2,MINT);limb(c,ear,MINT,G2)});
    const collar=()=>{const m=mixP(neck[0],neck[2],.5),n=neck[1][2]/70,an=Math.atan2(neck[2][1]-neck[0][1],neck[2][0]-neck[0][0])+Math.PI/2;
      c.save();c.translate(m[0],m[1]);c.rotate(an);c.scale(n,n);line(c,BAND,INK,13);fill(c,BAND,'#a56fe3');c.restore()};
    const head=()=>{
      if(facing)front(()=>{c.drawImage(SIT.face,-285,-60,620,1060);c.rotate(-2*RAD);sideTongue(c,o.t||0)},bob,tilt);
      else if(away)skull(()=>{for(const m of[-1,1])limb(c,earBack(m),'#26343c');fill(c,BACK,'#25333b')});
      else sideFace(()=>{sideHead(c,p,1,0);limb(c,ear,INK,5);limb(c,ear,'#26343c');curve(c,[[-28,-88],[-60,-60],[-88,-38],[-126,32]],SHINE,10)});
    };
    const tb=()=>{limb(c,tail,'#0f161a',5*s0);limb(c,tail,'#3a4e59')},tailFar=co<.2;
    if(tailFar)tb();
    far.forEach(([,g])=>drawL(g,'#141c21','#a55f2e'));
    if(co>0){head();limb(c,neck,coat);collar()}
    limb(c,spine,coat);
    if(co<=0&&!facing)limb(c,neck,coat);
    close.forEach(([,g])=>drawL(g,coat,rust));
    if(!tailFar)tb();
    if(co<=0){
      if(facing)limb(c,neck,coat);
      if(co<-.93){
        // Her chest: the two rust patches, then the collar with its star.
        front(()=>{c.save();c.translate(0,96);c.scale(.72,.74);for(const m of[-1,1]){c.save();c.scale(m,1);fill(c,CHEST,'#cf7a3a');line(c,'M74 546 C92 544 108 538 122 546','#e79b5c',9);c.restore()}c.restore();
          line(c,COLLAR,INK,14);fill(c,COLLAR,'#a56fe3');line(c,'M-30 369 Q0 372 26 368','#cba6f6',7);fill(c,'M-101 338 Q-80 349 -60 353 C-46 356 -42 366 -43 377 C-44 390 -50 398 -62 396 Q-88 391 -111 378 Z','#8fb0ff');
          line(c,STAR,INK,22);fill(c,STAR,'#c37bff');line(c,STAR,'#f6e2ff',5.5)});
        for(const[,g]of close)for(const x of[-11,11]){const a=P(g.X,g.F);oval(c,a[0]+x*a2(g),a[1]+13*a2(g),3*a2(g),10*a2(g),'#7d4420')}
      }else collar();
      head();
    }
    function a2(g){return cam.f/(at.Z+deep(g.X,g.F)*.6)}
  }
}
// Her front view, from the approved sitting drawing in index.html. Her face picture comes from there too, without its tongue.
const FACE='M0 0 C42 0 74 4 95 22 C113 38 118 64 117 96 C116 130 121 158 118 194 C111 234 90 276 62 304 C44 322 26 327 0 327 C-26 327 -44 322 -62 304 C-90 276 -111 234 -118 194 C-121 158 -116 130 -117 96 C-118 64 -113 38 -95 22 C-74 4 -42 0 0 0 Z';
const FACE_EAR='M54 10 C96 12 126 34 160 47 C200 62 220 98 216 136 C213 168 201 198 186 215 C172 229 150 220 136 203 C117 180 114 150 108 112 Z';
const CHEST='M20 552 C36 534 52 540 68 528 C88 532 108 518 132 530 C146 562 138 604 116 634 C106 628 100 640 90 628 C78 632 70 612 58 610 C40 596 24 574 20 552 Z';
const COLLAR='M-101 338 Q0 384 101 338 L111 378 Q0 428 -111 378 Z',BAND='M-82 -26 Q0 -2 82 -26 L85 16 Q0 42 -85 16 Z';
const STAR='M0 426L13.1 450L39.9 455L21.2 474.9L24.7 502L0 490.3L-24.7 502L-21.2 474.9L-39.9 455L-13.1 450Z';
// Her tongue lies in her mouth, folds over the lip on one side and hangs down past her chin. It bounces as she pants.
function sideTongue(c,t,grow=0,col){
  const b=6*sin(t*13),x=3*sin(t*13-.8);
  const hang=()=>{c.beginPath();c.moveTo(24,270);c.bezierCurveTo(32,240,82,232,94,256);
    c.bezierCurveTo(102,276,107+x*.5,304+b*.4,106+x,344+b);c.bezierCurveTo(106+x,378+b,92+x,394+b,74+x,394+b);c.bezierCurveTo(55+x,394+b,42+x,378+b,42+x,350+b);
    c.bezierCurveTo(42+x*.5,326+b*.4,40,306,26,292);c.closePath()};
  const bed=(grow,col)=>oval(c,24,298,88+grow,54+grow,col,-.1);
  c.lineJoin='round';
  if(col){hang();c.strokeStyle=col;c.lineWidth=2*grow;c.stroke();return}
  // The part that lies in her mouth stays behind her lip.
  const inMouth=f=>{c.save();c.clip(path(FACE_MOUTH));f();c.restore()};
  inMouth(()=>bed(6,'#4a1a26'));hang();c.strokeStyle='#2b1116';c.lineWidth=13;c.stroke();
  inMouth(()=>bed(0,'#e27f9a'));hang();c.fillStyle='#f08ea6';c.fill();
  // The fold over her lip, the crease down the middle and a little shine.
  c.save();c.clip();c.globalAlpha=.5;oval(c,60,300+b*.2,60,13,'#d2688a',-.2);c.restore();
  curve(c,[[2,262],[34,256],[62,276+b*.2],[73+x*.6,314+b*.6],[74+x,356+b]],'#d2688a',6);
  curve(c,[[90,286+b*.3],[95+x*.6,318+b*.6],[94+x,352+b]],'#ffc6d4',7);
}
const FACE_MOUTH='M-92 204 C-68 222 -32 214 -18 196 C-10 182 10 182 18 196 C32 214 68 222 92 204 C100 198 107 204 104 216 C95 264 56 295 0 295 C-56 295 -95 264 -104 216 C-107 204 -100 198 -92 204 Z';
const TOOTH='M52 215 C58 214 66 213 71 211 C71 224 67 233 63 233 C58 233 53 225 52 215 Z';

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
const fresh=()=>({t:0,dist:0,dog:.1,step:.2,speed:1,walk:0,puffs:[],turn:0,weave:0,Z:null,done:0,sit:false,ready:false,move:null,rest:1.2,count:0,walked:0,log:null,Y:0,lean:0,bark:0,shake:0,wag:0,hop:0,air:0,fly:null,base:null,ahead:0,own:0,pace:1,yaw:0,still:0,tilt:0,trail:[],left:Infinity,finished:false});

// What she does, in turn. Every move takes her straight back to running or walking, so a pause or a phase change can land anywhere.
const RUN_MOVES=['look','dash','jump','woof','butterfly','jump','zigzag'],WALK_MOVES=['shake','look','woof','look'];
const LASTS={look:2.3,woof:2.4,butterfly:5,zigzag:3.4,shake:1.5,jump:9,dash:9};
// The dash: she sprints far ahead, skids to a stop, turns around and stands there panting for a moment, then takes off again.
// Seconds into the move when each part ends. We keep running, so we gain on her while she waits.
const DASH={speed:7600,sprint:.9,stop:1.2,turned:1.6,wait:3,back:3.35,off:3.95};
// Rises over the first part of a move and settles over the last part.
const hold=(t,long,edge=.3)=>ease(clamp(Math.min(t,long-t)/edge));
function startMove(q,walking,left){
  const list=walking?WALK_MOVES:RUN_MOVES;let name=list[(walking?q.walked++:q.count++)%list.length];
  // A log needs about six seconds to reach her, so none is laid just before the walk.
  if((name==='jump'||name==='dash')&&left-CATCH_AT<8)name='look';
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
    if(m.name==='zigzag')aim=m.side*330*(setting.swerve||1)*sin(TAU*m.t/1.7)*hold(m.t,long,.4);
    if(m.name==='butterfly'){
      // It drops in beside her, she watches and hops for it twice, and it flutters off.
      const away=Math.max(0,m.t-3.9),come=ease(clamp(m.t/1.2));
      q.fly={X:m.side*(lerp(1000,400,come)+45*sin(m.t*3.1)+520*away),Y:lerp(1500,850,come)+60*sin(m.t*4.7)+620*away*away+90*q.hop,t:m.t};
      turn=m.side*hold(m.t-.7,3.7);
      q.hop=Math.max(0,...[1.7,2.8].map(at=>{const u=(m.t-at)/.62;return u>0&&u<1?4*u*(1-u):0}));
    }else q.hop=0;
    if(m.name==='dash')aim=0;
    if(m.t>=long||(m.name==='jump'&&!q.log)||(m.name==='dash'&&m.t>DASH.off&&q.ahead<60)){q.move=null;q.rest=walking?1.1:1.5}
  }else q.hop=0;
  q.turn=turn;return aim;
}
// Moves her ahead of us and turns her around. v is how fast we run. Returns how fast she covers the ground.
function playDash(q,dt,v){
  const m=q.move&&q.move.name==='dash'?q.move:null,part=(a,b)=>ease(clamp((m.t-a)/(b-a)));
  if(!m||m.t>=DASH.off){
    // Back to her usual place, from wherever she is.
    const was=q.ahead;q.ahead*=Math.exp(-dt*1.6);if(q.ahead<2)q.ahead=0;
    q.still=Math.max(0,q.still-dt*4);q.tilt=Math.max(0,q.tilt-dt*4);
    if(q.yaw){q.yaw+=(q.yaw>=Math.PI?1:-1)*dt*9;if(q.yaw<=0||q.yaw>=TAU)q.yaw=0}
    return dt?Math.max(0,v+(q.ahead-was)/dt):v;
  }
  const own=m.t<DASH.sprint?lerp(v,DASH.speed,part(0,.45)):m.t<DASH.back?DASH.speed*(1-part(DASH.sprint,DASH.stop)):v*1.25*part(DASH.back,DASH.back+.35);
  q.ahead=Math.max(0,q.ahead+(own-v)*dt);
  q.still=part(DASH.sprint+.1,DASH.stop)*(1-part(DASH.back-.05,DASH.back+.2));
  q.yaw=Math.PI*(part(DASH.stop-.1,DASH.turned)+part(DASH.wait,DASH.back));if(q.yaw>=TAU-.001)q.yaw=0;
  q.wag=part(DASH.stop,DASH.turned)*(1-part(DASH.wait,DASH.back));q.tilt=part(DASH.turned+.15,DASH.turned+.45)*(1-part(DASH.wait-.3,DASH.wait));
  return own;
}
// On the second lap she runs into West PE to say hi. Seconds into the visit when each part ends.
const VISIT={in:.7,run:2.5,leave:6.3,end:7};
function follow(timer,dt){
  const s=S;
  const left=timer.remaining,ready=!timer.started,walking=!timer.squad&&left<=CATCH_AT;
  // Remi sits and waits before the run, and sits again for Squad Spots.
  // If the Squad Spots timer ran all the way down, she stays right where she is and barks. A reset takes her back to the start.
  if(ready&&!s.ready){const finished=s.sit&&s.left<=1.1;S=Object.assign(fresh(),{ready:true,sit:true,Z:1950},finished?{finished,Z:s.Z,dist:s.dist,t:s.t+s.done}:{})}
  else if(!ready&&s.ready)S=Object.assign(fresh(),{speed:.25,Z:1950});
  else if(timer.squad&&!s.sit){s.sit=true;s.done=0}
  else if(!timer.squad&&!ready&&s.sit)S=fresh();
  const q=S;
  if(q.sit)q.visit=null;
  if(q.sit){q.done+=dt;if(timer.squad)q.left=timer.remaining;q.speed=0;q.walk=1;q.puffs=[];q.trail=[];q.log=null;q.base=null;q.ahead=q.yaw=q.still=q.tilt=0;if(!q.ready)q.Z=lerp(q.Z||1820,1820,1-Math.exp(-dt*3));return}
  // We stop at the gym while she is in there. The timer keeps going.
  if(q.visit){const v=q.visit;v.t+=dt;q.bark=hold(v.t-VISIT.run-.35,.5,.13);if(v.t>=VISIT.end){q.visit=null;q.bark=0}return}
  const b=setting.building,gym=b&&b.first+b.every+300;
  if(b&&!calm&&!walking&&!ready&&!q.visited&&q.dist>=gym&&q.dist<gym+2000){q.visited=true;q.visit={t:0};q.move=q.log=q.fly=null;q.ahead=q.yaw=q.still=q.tilt=q.weave=q.lean=q.turn=q.hop=q.Y=q.wag=q.shake=0;q.puffs=[];q.trail=[];q.rest=1.5;return}
  q.t+=dt;
  const target=walking?0:1;if(calm)q.speed=target;else q.speed+=(target-q.speed)*Math.min(1,dt*2.2);
  q.walk=ease(clamp((1-q.speed)*1.25));
  const span=Math.max(1,timer.total-CATCH_AT),k=clamp((timer.total-left)/span),push=ease(clamp((PUSH_FROM-left)/(PUSH_FROM-CATCH_AT)));
  const Z=lerp(2550,1980,.3*k+.7*push)+(calm?0:130*sin(q.t*.5)*(1-push))-(walking?160:0);
  if(q.base===null)q.base=q.Z;
  q.base=q.base===null||calm?Z:lerp(q.base,Z,1-Math.exp(-dt*1.4));q.Z=q.base+q.ahead;
  if(calm){q.Z=Z;q.ahead=q.yaw=q.still=q.tilt=0;q.trail=[];q.dog=.3;q.turn=walking?1:0;return}
  // While she stands and waits, we ease off a little too, so she gets her moment.
  const waits=q.move&&q.move.name==='dash'&&q.move.t>DASH.sprint&&q.move.t<DASH.back;q.pace=lerp(q.pace,waits?.62:1,1-Math.exp(-dt*5));
  const v=lerp(RUN_SPEED,WALK_SPEED,1-q.speed)*q.pace,w=q.walk,before=q.dog;
  q.dist+=v*dt;
  // The walk starts with a shake-off, whatever she was doing.
  if(walking!==q.walking){q.walking=walking;q.move=null;if(!q.air)q.log=null;q.rest=walking?1.4:1.2}
  if(!q.move&&(q.rest-=dt)<=0&&dt)startMove(q,walking,left);
  const aim=playMove(q,dt,walking),own=playDash(q,dt,v);q.Z=q.base+q.ahead;
  // Steps a second follow the ground speed, so paws keep their grip as everyone slows down.
  const J=setting.jump||JUMP,reach=J.reach,runup=reach+4100; // she takes off `reach` before a log and times her steps from `runup`
  const stride=lerp(DOG.stride,DOG.step,w),gap=q.log?q.log.at-q.dist-q.Z:Infinity;
  if(gap<runup&&gap>-reach){
    // Time the last strides so her back feet push off right at the log, and her front feet touch down after it.
    const l=q.log;if(l.step===null){l.from=q.dog;l.gap=gap;l.step=Math.max(1,Math.round(q.dog+(gap-reach)/stride-.2))+.2;if(l.step<=q.dog)l.step+=1}
    q.dog=gap>reach?lerp(l.from,l.step,clamp((l.gap-gap)/(l.gap-reach))):l.step+.25*(reach-gap)/(2*reach);
  }else q.dog+=dt*Math.min(4.2,own/stride);
  q.step+=dt*v/lerp(KID.stride,KID.step,w)*2;
  const air=Math.abs(gap)<reach?1-(gap/reach)**2:0;q.Y=J.high*air+J.hop*q.hop;
  if(q.air>0&&!air)for(let i=0;i<3;i++)q.puffs.push({a:-.12*i,r:44+10*i});
  q.air=air;if(gap<-q.Z)q.log=null;
  if(w<.4&&q.Y<20&&!q.still)for(const at of[.2,.29,.68,.76])if(Math.floor(before-at)<Math.floor(q.dog-at))q.puffs.push({a:0,r:26+18*((at*37)%1)});
  // Dust hangs over the ground she tore across, on the sprint, the skid and the takeoff.
  if(q.move&&q.move.name==='dash'&&(own>v*1.4||(q.still>.02&&q.still<.98))&&(q.kick=(q.kick||0)+dt)>.045){q.kick=0;const i=q.trail.length+q.t*50;q.trail.push({g:q.dist+q.Z,x:q.weave+150*(rnd(Math.floor(i))-.5),r:70+60*rnd(Math.floor(i)+7),a:0})}
  q.trail.forEach(p=>{p.a+=dt*1.1});q.trail=q.trail.filter(p=>p.a<1);
  q.puffs.forEach(p=>{p.a+=dt*2.2});q.puffs=q.puffs.filter(p=>p.a<1);
  const was=q.weave,home=q.log&&gap<runup?0:(170*sin(q.t*.8)+60*sin(q.t*1.9))*(1-w)*(setting.swerve||1);
  q.weave=lerp(q.weave,aim===null?home:aim,1-Math.exp(-dt*(aim===null?3:9)));
  if(dt)q.lean=lerp(q.lean,clamp((q.weave-was)/dt*.055,-70,70),1-Math.exp(-dt*10));
}
function confetti(){
  const c=ctx,s=S;for(let i=0;i<70;i++){const t=s.done*(.35+.3*rnd(i+7))+rnd(i)*.25-.1;if(t<0||t>1.2)continue;c.save();c.translate(W*rnd(i+300)+H*.05*sin(s.done*3+i),H*(t*1.1-.1));c.rotate(s.done*4*(rnd(i+40)-.5)+i);c.fillStyle=['#fcd34d','#6ee7b7','#a56fe3','#fb7185','#8fb0ff'][i%5];c.fillRect(-H*.009,-H*.005,H*.018,H*.01);c.restore()}
}

// Each plant, rock, building and post is drawn once and then stamped, which is much lighter than drawing every leaf again.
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
  snowpine:[300,470,c=>{oval(c,0,0,120,13,'rgba(30,60,90,.25)');fill(c,'M-13 0 L-9 -110 H9 L13 0 Z','#4d3827');for(const[y,w,h]of[[-60,140,150],[-150,115,140],[-240,88,130],[-325,58,125]]){fill(c,`M0 ${y-h} L${w} ${y} Q${w*.5} ${y+16} 0 ${y+10} Q${-w*.5} ${y+16} ${-w} ${y} Z`,'#1f6a5a');fill(c,`M0 ${y-h} L${w*.8} ${y-24} Q${w*.55} ${y-4} ${w*.38} ${y-34} Q${w*.15} ${y-6} 0 ${y-36} Q${-w*.2} ${y-4} ${-w*.42} ${y-34} Q${-w*.6} ${y-2} ${-w*.8} ${y-24} Z`,'#f2f9fc')}}],
  bare:[360,430,c=>{oval(c,0,0,140,15,'rgba(30,60,90,.25)');fill(c,'M-24 0 C-14 -40 -14 -120 -14 -230 H14 C14 -120 14 -40 24 0 Z','#5a4636');for(const d of['M0 -200 L-90 -330','M0 -180 L95 -300','M0 -210 L20 -390','M-50 -272 L-110 -270','M52 -240 L60 -350'])line(c,d,'#5a4636',14);oval(c,-88,-338,46,22,'#f2f9fc');oval(c,96,-308,44,20,'#f2f9fc');oval(c,20,-394,42,22,'#f2f9fc');oval(c,-112,-276,28,14,'#f2f9fc')}],
  snowman:[200,130,c=>{oval(c,0,0,60,8,'rgba(30,60,90,.25)');oval(c,0,-32,38,34,'#fff');oval(c,0,-80,27,25,'#fff');oval(c,0,-114,19,14,'#a56fe3');line(c,'M-24 -62 H24','#fb7185',9);oval(c,-8,-84,3.5,3.5,'#0d1418');oval(c,8,-84,3.5,3.5,'#0d1418');line(c,'M0 -76 L16 -73','#fb923c',6)}],
  drift:[130,80,c=>{oval(c,0,-6,50,20,'#fff');oval(c,18,-14,28,18,'#fff');oval(c,0,4,50,8,'#cfe2ee')}],
  berries:[150,110,c=>{oval(c,0,-8,60,22,'#fff');for(const x of[-24,4,28]){line(c,`M${x} -10 V-60`,'#5a4636',5);oval(c,x,-62,9,9,'#e0445c')}}],
  snowrock:[200,120,c=>{oval(c,0,0,92,12,'rgba(30,60,90,.25)');fill(c,'M-84 2 C-92 -40 -62 -84 -18 -90 C34 -98 82 -58 84 0 Z','#8397a3');fill(c,'M-82 -34 C-76 -68 -50 -88 -18 -92 C34 -98 76 -66 82 -30 C60 -44 44 -26 20 -40 C-4 -52 -30 -28 -50 -42 C-62 -48 -74 -44 -82 -34 Z','#fff')}],
  snowlog:[340,130,c=>{oval(c,0,2,160,13,'rgba(30,60,90,.25)');fill(c,'M-140 0 V-78 H118 V0 Z','#6a4a30');line(c,'M-90 -28 H96','#543a25',7);oval(c,118,-39,27,40,'#c99a63');oval(c,118,-39,17,27,'#a87643');fill(c,'M-146 -66 C-146 -104 -60 -100 0 -98 C60 -102 124 -100 124 -74 C90 -56 60 -72 20 -62 C-30 -54 -80 -72 -146 -66 Z','#fff')}],
  snowfallen:[900,130,c=>{oval(c,0,2,430,14,'rgba(30,60,90,.25)');fill(c,'M-420 0 C-432 -30 -428 -66 -414 -84 L398 -92 V0 Z','#6a4a30');line(c,'M-300 -30 H120 M210 -30 H360','#543a25',7);oval(c,398,-46,26,46,'#c99a63');oval(c,398,-46,16,30,'#a87643');fill(c,'M-428 -70 C-420 -112 -300 -104 -180 -100 C-20 -118 180 -112 330 -110 C400 -112 412 -92 398 -74 C330 -56 260 -78 180 -64 C80 -48 -40 -76 -140 -60 C-240 -46 -340 -72 -428 -70 Z','#fff')}],
  oak2:[360,430,c=>oak(c,'#2f7d43','#46a05a')],
  oak3:[360,430,c=>oak(c,'#3a8a4a','#55b06a')],
  posts:[620,400,c=>{oval(c,0,4,300,20,'rgba(2,18,12,.22)');
    // A playground built from tall wooden posts: two decks, a slide, a net and a bridge.
    for(const[x,h]of[[-215,250],[-95,300],[35,250],[150,330]])line(c,`M${x} -6 V${-h}`,'#b98d52',15);
    line(c,'M-300 -12 L-215 -150 M-268 -12 L-215 -100 M-300 -12 H-215 M-286 -40 H-215 M-262 -78 H-215','#e9dcc0',6);
    fill(c,'M-228 -168 H-82 V-146 H-228 Z M22 -188 H163 V-166 H22 Z','#2f7d5b');line(c,'M-215 -212 H-95 M35 -232 H150','#2f7d5b',9);line(c,'M-95 -160 Q-30 -136 35 -172','#8a6235',11);line(c,'M-95 -206 Q-30 -186 35 -222','#5b6a72',5);
    fill(c,'M163 -184 C215 -170 218 -56 292 -30 V-6 C190 -20 182 -120 150 -150 Z','#4a90d9');line(c,'M163 -184 C215 -170 218 -56 292 -30','#a9d2f5',8);
    for(const[x,h]of[[-265,170],[-155,215],[-30,180],[95,205]])line(c,`M${x} -6 V${-h}`,'#d0a468',13);for(const[x,h]of[[-215,250],[-95,300],[35,250],[150,330]])oval(c,x,-h,8,5,'#d9b27c')}],
  climb:[300,240,c=>{oval(c,0,4,140,13,'rgba(2,18,12,.22)');fill(c,'M-118 0 V-196 H118 V0 Z','#7b5a45');fill(c,'M-108 -8 V-186 H108 V-8 Z','#94705a');line(c,'M-118 0 V-206 M118 0 V-206','#b98d52',14);
    for(const[x,y,col]of[[-76,-40,'#fcd34d'],[-28,-70,'#e0445c'],[36,-38,'#5aa7e8'],[78,-78,'#34d399'],[-66,-108,'#5aa7e8'],[6,-118,'#fcd34d'],[62,-140,'#e0445c'],[-34,-156,'#34d399'],[-86,-160,'#e0445c'],[20,-164,'#5aa7e8']])oval(c,x,y,11,8,col,.4)}],
  spruce:[300,470,c=>{oval(c,0,0,120,13,SHADE);fill(c,'M-13 0 V-80 H13 V0 Z','#4d3827');for(const[y,w,h]of[[-46,138,130],[-118,118,130],[-196,92,130],[-272,66,120],[-342,40,112]]){fill(c,`M0 ${y-h} L${w} ${y} Q0 ${y+26} ${-w} ${y} Z`,'#3f7f76');fill(c,`M0 ${y-h} L${-w} ${y} Q${-w*.5} ${y+20} ${-w*.1} ${y+14} Z`,'#57998c')}}],
  swings:[420,300,c=>{oval(c,0,4,190,16,'rgba(2,18,12,.22)');line(c,'M-180 0 L-140 -260 L-100 0 M180 0 L140 -260 L100 0 M-140 -258 H140','#5aa7e8',13);line(c,'M-78 -254 L-90 -70 M-40 -254 L-52 -70 M40 -254 L66 -78 M78 -254 L104 -84','#5b6b74',5);line(c,'M-96 -68 H-46 M60 -74 L110 -84','#e0445c',13)}],
  goal:[420,230,c=>{let d='';for(let x=-170;x<=170;x+=34)d+=`M${x} -180 V0 `;for(let y=-160;y<0;y+=32)d+=`M-180 ${y} H180 `;line(c,d,'rgba(255,255,255,.4)',3);line(c,'M-184 0 V-188 H184 V0','#ffffff',13)}],
  bench:[340,130,c=>{oval(c,0,2,130,10,'rgba(2,18,12,.22)');line(c,'M-90 0 V-44 M90 0 V-44','#4b5a62',10);fill(c,'M-120 -40 H120 V-54 H-120 Z M-120 -62 H120 V-80 H-120 Z M-120 -88 H120 V-104 H-120 Z','#b07a48')}],
  ball:[200,120,c=>{oval(c,0,0,46,7,'rgba(2,18,12,.22)');oval(c,0,-40,40,40,'#fff');oval(c,0,-40,13,13,'#1c262c');for(let i=0;i<5;i++){const a=i*TAU/5-1.57;oval(c,31*cos(a),-40+31*sin(a),8,8,'#1c262c')}}],
  northSign:[300,300,c=>{oval(c,0,0,95,11,'rgba(2,18,12,.22)');fill(c,'M-100 0 V-250 H-84 V0 Z M84 0 V-250 H100 V0 Z','#5b6a72');fill(c,'M-146 -110 V-280 H146 V-110 Z','#ffffff');fill(c,'M-138 -118 V-272 H138 V-118 Z','#0e6b38');words(c,'WOODLAND',0,-240,42,'#ffffff',250);words(c,'INTERMEDIATE',0,-198,42,'#ffffff',256);fill(c,'M-62 -148 L-30 -172 V-157 H62 V-139 H-30 V-124 Z','#fcd34d')}],
  hurdle:[900,150,c=>{oval(c,0,2,400,12,'rgba(2,18,12,.22)');line(c,'M-370 0 V-112 M370 0 V-112','#5b6b74',16);line(c,'M-420 0 H-320 M320 0 H420','#5b6b74',14);fill(c,'M-390 -130 H390 V-86 H-390 Z','#f4fbf8');for(const x of[-300,-100,100,300])fill(c,`M${x-50} -130 h100 v44 h-100 Z`,'#0e6b38')}],
  poplar:[200,520,c=>{oval(c,0,0,60,9,SHADE);line(c,'M0 0 V-420','#e6e9e4',11);line(c,'M-3 -60 h6 M-3 -120 h6 M-3 -200 h6','#4b5a52',4);for(const[x,y,a,b,g]of[[0,-250,48,90,'#6fae4e'],[-18,-330,42,80,'#7fc05a'],[18,-340,40,82,'#6fae4e'],[0,-430,34,74,'#93cf68']])oval(c,x,y,a,b,g)}],
  prairie:[200,130,c=>{for(let i=0;i<11;i++){c.save();c.translate(-70+i*14,0);c.rotate((-26+i*5.2)*RAD);const l=70+34*((i*7)%5)/4;fill(c,`M-5 2 Q-3 ${-l*.6} 0 ${-l} Q4 ${-l*.6} 5 2 Z`,['#8fb04e','#c2a552','#6f9f4a'][i%3]);if(i%3===1)oval(c,0,-l,5,14,'#d9b96a');c.restore()}}],
  cone:[150,110,c=>{for(const[x,h]of[[-40,66],[-8,92],[26,72],[48,56]]){line(c,`M${x*.6} 0 Q${x} ${-h*.5} ${x} ${-h}`,'#5f8f45',5);fill(c,`M${x-20} ${-h+10} Q${x} ${-h-14} ${x+20} ${-h+10} Q${x} ${-h+2} ${x-20} ${-h+10} Z`,'#c97be0');oval(c,x,-h-3,9,8,'#a5522a')}}],
  light:[150,420,c=>{oval(c,0,0,26,6,SHADE);line(c,'M0 0 V-390 Q0 -408 -20 -408 H-62','#9aa7ae',9);fill(c,'M-78 -414 H-34 V-402 H-78 Z','#5d6b73')}],
  marker:[150,250,c=>{oval(c,0,0,34,7,SHADE);fill(c,'M-26 0 V-190 H26 V0 Z','#8d989e');fill(c,'M-20 -120 V-182 H20 V-120 Z','#2c6fb7');oval(c,0,-146,11,9,'#fff');for(const[x,y]of[[-13,-157],[-5,-166],[5,-166],[13,-157]])oval(c,x,y,4,5,'#fff')}],
  puddle:[900,90,c=>{oval(c,0,-22,400,24,'#5e8fb0');oval(c,-20,-26,350,17,'#8cc3e2');oval(c,-140,-30,90,5,'#d6eefa');oval(c,120,-22,60,4,'#d6eefa')}],
  crystal:[300,470,c=>{oval(c,0,0,110,13,'rgba(10,8,40,.4)');fill(c,'M-90 0 L-110 -170 L-70 -230 L-40 0 Z','#7fd6ff');fill(c,'M-50 0 L-40 -330 L0 -410 L44 -330 L50 0 Z','#a56fe3');fill(c,'M-50 0 L-40 -330 L0 -410 L0 0 Z','#c39af2');fill(c,'M44 0 L74 -200 L108 -150 L92 0 Z','#6ee7b7')}],
  moonrock:[360,430,c=>{oval(c,0,0,150,16,'rgba(10,8,40,.4)');fill(c,'M-140 0 C-150 -90 -90 -170 -40 -190 C0 -260 60 -240 80 -180 C130 -160 150 -70 140 0 Z','#6f6a96');fill(c,'M-120 -60 C-100 -130 -60 -170 -20 -180 C-40 -130 -70 -90 -120 -60 Z','#928dbb');oval(c,50,-90,30,24,'#5a5580');oval(c,-20,-60,18,14,'#5a5580')}],
  crater:[200,130,c=>{oval(c,0,-12,90,24,'#8d88b4');oval(c,0,-12,70,15,'#4c4773')}],
  moondust:[130,80,c=>{oval(c,0,-8,28,16,'#9a95c2')}],
  moonbloom:[150,110,c=>{for(const[x,h,p]of[[-30,50,'#7fd6ff'],[4,76,'#fcd34d'],[34,46,'#ff9fe0']]){line(c,`M${x*.6} 0 V${-h}`,'#6ee7b7',5);oval(c,x,-h,14,14,p)}}],
  boulder:[200,120,c=>{oval(c,0,0,88,11,SHADE);fill(c,'M-80 2 C-90 -40 -60 -80 -18 -86 C34 -94 78 -56 80 2 Z','#928dbb');fill(c,'M-64 -34 C-52 -66 -24 -78 6 -76 C-10 -60 -34 -44 -64 -34 Z','#b9b4da');oval(c,30,-36,15,11,'#6f6a96')}],
  lander:[340,130,c=>{oval(c,0,2,120,13,SHADE);line(c,'M-70 0 L-46 -40 M70 0 L46 -40','#c9d3e8',9);oval(c,-72,0,20,7,'#c9d3e8');oval(c,72,0,20,7,'#c9d3e8');fill(c,'M-70 -36 L-50 -96 H50 L70 -36 Z','#e8ecf8');fill(c,'M-50 -36 H50 V-50 H-50 Z','#fcd34d');oval(c,0,-72,17,17,'#3b8fe0');oval(c,-5,-77,6,5,'#bfe3ff');line(c,'M30 -96 V-124','#c9d3e8',5);oval(c,30,-126,7,7,'#fb7185')}],
  bigcrater:[900,120,c=>{oval(c,0,-30,430,40,'#8d88b4');oval(c,0,-30,385,27,'#39345e')}],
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
/* ---------- Settings ---------- */
// Where the run happens. Every setting shares the same Remi, timer and moves; these are only the colors, the things
// along the way, and what she jumps over. `trail` is the one used when a round has none saved.
//   trees, edge, big    pick(r) names a drawing from PLANTS for a random r in 0..1, with how far apart and how large
//   behind, skyline, below, beside, between   optional extra drawing, from the sky forward. v holds the view.
const SETTINGS={
  trail:{
    sky:['#06281f','#0f5a47','#4fc297'],hills:[[.115,.035,5,'#1f7f63',.6],[.055,.022,11,'#176b53',1]],
    ground:'#1c7f5c',patches:['#218a65','#176f51'],path:[[1,'#5b432c'],[.86,'#755739'],[.5,'#84643f']],
    leaves:['#c9803a','#d8a53d','#5f9a4a'],pebbles:['#a08560','#4e3925'],dust:'#cdb08a',
    trees:{gap:680,pick:r=>r<.42?'pine':r<.72?'oak0':'oak1',from:1500,spread:1900,size:1250,more:650},
    edge:[['grass',230],['bush',380],['bloom',250]],big:[['rock',940,300],['log',1130,700]],sign:['post',6400,3300,400],hurdle:'fallen'
  },
  winter:{
    sky:['#2c5d8f','#6fa9cf','#dff1fa'],hills:[[.115,.035,5,'#b9d9ea',.6],[.055,.022,11,'#cfe6f1',1]],
    ground:'#e9f4fa',patches:['#f7fbfd','#d5e7f1'],path:[[1,'#a9c6d8'],[.86,'#c3dae7'],[.5,'#d5e6ef']],
    leaves:['#ffffff','#eef6fa','#ffffff'],pebbles:['#ffffff','#9dbccf'],dust:'#ffffff',
    trees:{gap:680,pick:r=>r<.42?'snowpine':r<.72?'bare':'snowpine',from:1500,spread:1900,size:1250,more:650},
    edge:[['drift',230],['snowman',380],['berries',250]],big:[['snowrock',940,300],['snowlog',1130,700]],sign:['post',6400,3300,400],hurdle:'snowfallen',flyer:'flake'
  },
  school:{
    sky:['#1b5f9e','#5fb0de','#d6f0f7'],hills:[[.115,.035,5,'#7fb98a',.6],[.055,.022,11,'#5fa374',1]],
    ground:'#4aa561',mown:'#53b06b',path:[[1,'#8f7346'],[.86,'#c6a36a'],[.5,'#d3b27a']],
    leaves:['#e6cf9f','#e6cf9f','#b98f55'],pebbles:['#e6cf9f','#a8834d'],dust:'#ead9b4',bend:.4,
    trees:{gap:1500,pick:r=>r<.4?'oak2':r<.75?'oak3':'spruce',from:3600,spread:5200,size:1250,more:650,side:-1},
    edge:[['grass',230],['bush',380],['bloom',250]],big:[['ball',940,300],['bench',1130,700]],hurdle:'hurdle',
    skyline:woods,below:grounds,between:playground,clear:frontClear,building:{first:9000,every:75000,long:30000}
  },
  city:{ // the 606 in Chicago: an old rail line about 20 feet above the street, now a path with soft blue running strips
    sky:['#1f6db3','#74bde6','#e4f4f8'],hills:[[.012,.006,25,'#8fb59a',.6],[.006,.004,31,'#7ea688',1]],
    ground:'#86a98e',straight:760,path:[[1,'#2f78c4'],[.84,'#c9cdca'],[.5,'#d6d9d5']],
    leaves:['#c2a552','#8fb04e','#c2a552'],pebbles:['#b7bcb9','#b7bcb9'],dust:'#e3e6e4',
    trees:{gap:1700,pick:()=>'poplar',from:1290,spread:110,size:560,more:160},
    edge:[['prairie',330],['prairie',420],['cone',260]],big:[['light',1420,560],['marker',900,330]],hurdle:'puddle',swerve:.5,
    skyline,below:embankment,beside:railings,between(v){bridges(v);neighbors(v);hangouts(v)},cheer:3
  },
  moon:{
    sky:['#070522','#17123f','#3a2f78'],hills:[[.115,.035,5,'#4a4480',.6],[.055,.022,11,'#565091',1]],
    ground:'#7b76a6',patches:['#8883b3','#6c6797'],path:[[1,'#4f4a78'],[.86,'#a49fc9'],[.5,'#b5b0d8']],
    leaves:['#d9d5f2','#8d88b4','#d9d5f2'],pebbles:['#8d88b4','#6b6695'],dust:'#d9d5f2',
    trees:{gap:680,pick:r=>r<.42?'crystal':'moonrock',from:1500,spread:1900,size:1250,more:650},
    edge:[['moondust',230],['crater',380],['moonbloom',250]],big:[['boulder',940,300],['lander',1130,700]],sign:['post',6400,3300,400],hurdle:'bigcrater',flyer:'star',
    behind:space,jump:{reach:2300,high:980,hop:330}      // low gravity: long, floaty jumps
  }
};
const JUMP={reach:1100,high:360,hop:170};
let setting=SETTINGS.trail;

// The moon's sky, with Earth coming up.
function space({c,W,F,hz}){
  for(let i=0;i<90;i++)oval(c,W*rnd(i),hz*rnd(i+99),1+1.6*rnd(i+5),1+1.6*rnd(i+5),'#fff');
  oval(c,W*.3,hz*.62,F*.1,F*.1,'#3b8fe0');oval(c,W*.28,hz*.58,F*.045,F*.035,'#4fc27e',.4);oval(c,W*.33,hz*.7,F*.035,F*.025,'#4fc27e',-.3);oval(c,W*.31,hz*.5,F*.04,F*.01,'#eaf6ff',.1);
}

/* School: Woodland Intermediate, as one lap: in through the west side doors, West PE, one long main hallway, East PE,
   out through the east side doors, left and around to the front of the school, west past the main entrance and the W flag,
   left at the end of the building, past the playground, and left again back in the west side doors. Out front she is on the
   sidewalk right beside the building. Out front the
   school is on our left and the road is on our right. Coming in the west side, nothing is built on our left.
   On the second lap she stops in at West PE to say hi to Coach, then carries on. */
const GYMS=['WEST PE','EAST PE']; // in the order we pass them
const PLAY=2600;                  // how far from the doors the playground starts
// Calls f(front, back) for each school near us: how far ahead its first and last doors are.
function schools(D,f){const b=setting.building,n=Math.floor((D-b.first)/b.every);for(const i of[n+1,n]){const z=b.first+i*b.every-D;if(i>=0)f(z,z+b.long)}}
// The outside of a lap, as distances past the east doors: out the doors, along the front, facing the playground,
// then in toward the west doors. She turns left between each of the last three.
const LAP={exit:6000,front:22000,play:8000,approach:9000};
// Her four left turns, as distances past the east doors. Each curves over `long`; `sharp` is how hard it turns.
const CORNERS={at:[600,3600,27400,32600],long:2600,sharp:1.1};
// How far we are past the last east doors.
const past=D=>{const b=setting.building;return((((D-b.first)%b.every)+b.every)%b.every)-b.long};
// The path's sideways shift (x) and slope at distance s, from the turns around this lap.
function turns(s,from=s){
  const b=setting.building;let x=0,slope=0;if(!b)return{x,slope};
  const{at,long,sharp}=CORNERS,lap=Math.floor((from-b.first)/b.every);
  for(let n=lap-1;n<=lap+1;n++)for(const c of at){const u=s-(b.first+n*b.every+b.long+c);if(u<=0)continue;
    x-=sharp*(u<long?u*u/(2*long):u-long/2);slope-=sharp*Math.min(1,u/long)}
  return{x,slope};
}
// Which of those we are in at distance D, or 'inside'.
function zone(D){
  const b=setting.building,u=((((D-b.first)%b.every)+b.every)%b.every)-b.long;
  return u<0?'inside':u<LAP.exit?'exit':u<LAP.exit+LAP.front?'front':u<LAP.exit+LAP.front+LAP.play?'play':'approach';
}
// The sidewalk out front, and how far off it the wings and the middle section of the building stand.
const SIDEWALK=['#a9a69c','#d6d2c6','#dcd8cd'],WINGS=-2200,MIDDLE=-1700;
// No trees where the front of the school stands.
function frontClear(D,z,side,tree){return tree&&zone(D+z)==='front'}
// The forest behind the school, along the horizon on our right. It gets taller toward the edge, where it is closer.
function woods(v){
  const{c,W,F,hz,pan,D}=v;if(zone(D)==='front')return;
  const from=W*.5+pan*.6+F*.12,gap=F*.034;
  for(const[row,col,lit]of[[1,'#2a7a54','#348a60'],[0,'#1f6b45','#2a7d50']])for(let i=0;i<60;i++){
    const x=from+(i+row*.5)*gap+row*F*.05,near=clamp((x-from)/(F*.8));if(x-gap*2>W)break;
    const r=rnd(i+row*70),h=F*(.018+.055*near+.022*row)*(.8+.4*r),w=gap*(.62+.5*near);
c.fillStyle=col;c.beginPath();c.moveTo(x-w,hz+3);c.bezierCurveTo(x-w,hz-h*.75,x-w*.45,hz-h,x,hz-h);c.bezierCurveTo(x+w*.45,hz-h,x+w,hz-h*.75,x+w,hz+3);c.fill();oval(c,x-w*.3,hz-h*.72,w*.32,h*.16,lit)}
}
// Painted on the grass: the field lines, the playground's wood chips and the trail that loops around the school.
function grounds({c,P,D,W,near,FAR,strip}){
  // The near part of the forest, far to near.
  for(let i=Math.floor((D+15500)/750);i>=(D+near)/750;i--){
    const z=i*750-D,r=rnd(i+3),back=i%2,q=P(11300+(back?2200:0)+900*r,z),k=q[2],size=(back?3700:3100)+900*rnd(i+8);
    if(q[0]>W+size*k||q[0]<-size*k)continue;c.globalAlpha=clamp((15500-z)/3000);stamp(c,r<.45?'pine':r<.75?'oak2':'oak3',q[0],q[1],size/360*k,r>.6?1:-1);c.globalAlpha=1;
  }
  const here=zone(D);
  const chips=(x0,x1,a,b)=>{if(b<=near||a>=FAR)return;c.fillStyle='#a97f4f';strip(x0,x1,a,b);c.fillStyle='#bd9260';strip(x0+90,x1-90,a+130,b-130)};
  schools(D,(front,back)=>{
    if(here==='inside'||here==='exit')chips(1250,5300,back+PLAY,back+PLAY+3400);
    if(here==='approach')chips(1250,5300,front-PLAY-3400,front-PLAY);
    // Passing the playground at the west end, on our right.
    if(here==='play'){const at=back+LAP.exit+LAP.front;chips(1250,5300,at+3500,at+11500)}
    // Out front, on our right: the school road and the parking lot, with yellow lines.
    if(here==='exit'||here==='front'||here==='play'){const a=back+LAP.exit-2000,b=back+LAP.exit+LAP.front+9000;if(b>near&&a<FAR){c.fillStyle='#d8d2c4';strip(1700,2300,a,b);c.fillStyle='#4a5054';strip(2300,4900,a,b);c.fillStyle='#a5a6a2';strip(4900,8700,a,b);
      c.fillStyle='#e8c25a';for(let g=a+600;g<b;g+=1100)if(g>near&&g<9000){strip(3560,3640,g,g+500);strip(4900,7400,g,g+70)}
      // Marked stalls right by the sidewalk, all empty.
      for(let g=a+200;g<b;g+=520)if(g>near&&g<9000){c.strokeStyle='#e8c25a';const p=P(2360,g),q=P(3250,g+260);c.lineWidth=Math.max(1,40*p[2]);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()}}}
  });
}
// The front of the school beside us, as it looks from the sidewalk: the long brick wall with the school's name, tall
// windows behind planted trees, and the dark brick tower. Drawn in pieces so nearer things are drawn over it.
// u is the distance past the east doors, and we pass it going from small u to large.
function lettering(){
  let t=STAMPS.lettering;
  if(!t){t=STAMPS.lettering=document.createElement('canvas');t.width=1800;t.height=170;const d=t.getContext('2d');d.fillStyle='#eef1f0';d.font='800 130px Inter, system-ui, sans-serif';d.textAlign='center';d.textBaseline='middle';d.fillText('WOODLAND INTERMEDIATE',900,90,1780)}
  return t;
}
function frontWall(v,back){
  const{c,P,near,list,put,W}=v,piece=1000,from=LAP.exit-1000,to=LAP.exit+LAP.front+5000;
  const NAME=[LAP.exit+6000,LAP.exit+14000],TOWER=LAP.exit+18000,named=u=>u>=NAME[0]&&u<NAME[1];
  const face=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z,y],i)=>{const q=P(x,Math.max(z,near),y);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath();c.fill()};
  const fade=z=>clamp((16000-z)/3000);
  for(let u=from;u<to;u+=piece){const z0=back+u,z1=z0+piece;if(z1<=near||z0>16000)continue;
    list.push([z1,()=>{
      const solid=named(u),X=solid?MIDDLE:WINGS,top=solid?-2500:-2050;
      const quad=(a,b,y0,y1,col)=>{if(b>near)face([[X,a,y0],[X,b,y0],[X,b,y1],[X,a,y1]],col)};
      c.globalAlpha=fade(z0);
      quad(z0,z1+20,0,top,'#8e4a3c');quad(z0,z1+20,0,-150,'#b9a892');quad(z0,z1+20,top,top-130,'#3a2f2d');quad(z0,z1+20,top-130,top-200,'#57484a');
      // The end of the name wall, where it steps out toward the sidewalk.
      if(solid&&!named(u-piece)&&z0>near)face([[WINGS,z0,0],[MIDDLE,z0,0],[MIDDLE,z0,-2500],[WINGS,z0,-2500]],'#703a30');
      if(!solid){ // Tall windows with white grids between brick piers.
        quad(z0+150,z0+850,-420,-1780,'#e7ecea');quad(z0+185,z0+815,-455,-1745,'#3f5f73');
        for(const y of[-885,-1315])quad(z0+150,z0+850,y,y-35,'#e7ecea');quad(z0+485,z0+515,-420,-1780,'#e7ecea')}
      c.globalAlpha=1}]);
  }
  // The name, drawn in thin slices so the letters lean back with the wall.
  const a=back+NAME[0]+900,long=6200;
  if(a+long>near&&a<15000)list.push([back+NAME[0]+1,()=>{const t=lettering(),cuts=36,w=long/cuts,tw=t.width/cuts;c.globalAlpha=fade(a);
    for(let j=cuts-1;j>=0;j--){const z=a+j*w;if(z<near)continue;const l=P(MIDDLE,z,-1500),r=P(MIDDLE,z+w,-1500),dx=r[0]-l[0];if(dx<=0||l[0]>W||r[0]<0)continue;
      const tall=560;c.save();c.transform(1,(r[1]-l[1])/dx,0,1,l[0],l[1]);c.drawImage(t,j*tw,0,Math.min(tw+2,t.width-j*tw),t.height,0,0,dx+1,tall*(l[2]+r[2])/2);c.restore()}
    c.globalAlpha=1}]);
  // Trees in brick planters along the windows.
  for(let u=LAP.exit+800;u<LAP.exit+LAP.front;u+=2200){if(u>NAME[0]-1800&&u<NAME[1]+400)continue;const z=back+u;if(z<near||z>14000)continue;
    list.push([z,()=>{c.globalAlpha=fade(z);face([[WINGS+200,z,0],[WINGS+750,z,0],[WINGS+750,z,-240],[WINGS+200,z,-240]],'#7b4537');c.globalAlpha=1;put('oak2',WINGS+470,z,1050,u%4400?1:-1)}])}
  // The tall dark brick tower with its square openings.
  const t=back+TOWER;
  if(t>near&&t<16000)list.push([t,()=>{const x0=WINGS-700,x1=WINGS+450;c.globalAlpha=fade(t);
    face([[x1,t,0],[x1,t+900,0],[x1,t+900,-4300],[x1,t,-4300]],'#3f2d2c');face([[x0,t,0],[x1,t,0],[x1,t,-4300],[x0,t,-4300]],'#54393a');
    for(const y of[-2750,-3350,-3950])face([[x0+420,t,y],[x0+760,t,y],[x0+760,t,y-340],[x0+420,t,y-340]],'#cfe6f3');c.globalAlpha=1}]);
}
function playground(v){
  const{D,near,list,put,P,t}=v;
  const add=(name,x,z,size)=>{if(z>near&&z<13000)list.push([z,()=>put(name,x,z,size)])};
  const here=zone(D);
  schools(D,(front,back)=>{
    if(here==='inside'||here==='exit'){add('posts',3050,back+PLAY+1000,3300);add('swings',3000,back+PLAY+2700,2400)}
    if(here==='approach'){add('swings',3000,front-PLAY-2700,2400);add('posts',3050,front-PLAY-900,3300);add('northSign',-2300,front-3600,1150)}
    if(here==='play'){const at=back+LAP.exit+LAP.front;add('posts',2900,at+5800,3300);add('swings',2900,at+7800,2400);add('climb',2400,at+9600,1500)}
    if(here==='exit'||here==='front'||here==='play'){
      for(let u=LAP.exit+2000;u<LAP.exit+LAP.front;u+=4200)add('light',2000,back+u,1500);
      const flagAt=back+LAP.exit+14600;if(flagAt>near&&flagAt<15000)list.push([flagAt,()=>{const[x,y,q]=P(-1000,flagAt);flag(ctx,[x,y,q*.42],t)}]);
      frontWall(v,back);
    }
  });
}
// The app's W with the paw. It is 120 by 100.
function bigW(c,edge='#052e16'){
  fill(c,'M8 14 H32 L42 62 L52 24 H68 L78 62 L88 14 H112 L92 88 H68 L60 54 L52 88 H28 Z','#fff');line(c,'M8 14 H32 L42 62 L52 24 H68 L78 62 L88 14 H112 L92 88 H68 L60 54 L52 88 H28 Z',edge,4);
  c.save();c.translate(76,56);c.scale(.9,.9);for(const[x,y,a,b]of[[20,24,11,9],[8,11,4.5,4.5],[16,6,4.5,4.5],[25,6,4.5,4.5],[33,11,4.5,4.5]]){oval(c,x,y,a+1.2,b+1.2,'#fff');oval(c,x,y,a-1,b-1,'#0e6b38')}c.restore();
}
// Wiley's proud smirk, a flat version of the Why We Run button's face. It is about 92 wide, centered on 0,0.
function wiley(c){
  for(const m of[-1,1]){oval(c,m*32,-29,12.5,12.5,'#6ee7b7');oval(c,m*32,-29,6.5,6.5,'#2f9e74')}
  fill(c,'M0 -40 C21 -40 35 -28 37 -10 L45 5 L39 8 L43 19 L34 22 C29 34 18 44 0 44 C-18 44 -29 34 -34 22 L-43 19 L-39 8 L-45 5 L-37 -10 C-35 -28 -21 -40 0 -40 Z','#6ee7b7');
  line(c,'M0 -38 V-27 M-9.5 -37 L-6.5 -28 M9.5 -37 L6.5 -28 M40 4 L30 3 M38 15 L30 12 M-40 4 L-30 3 M-38 15 L-30 12','#2f9e74',4.4);oval(c,0,21,20,15,'#a7f3d0');
  for(const m of[-1,1]){oval(c,m*15,-5,8.6,8.4,'#d9fbea');oval(c,m*15+.4,-5.6,5.1,5.1,'#0a4a36');oval(c,m*15+2.2,-7.6,1.7,1.7,'#d9fbea')}
  line(c,'M-25 -20 Q-16.5 -28 -7.5 -22.5 M7.5 -19.5 Q16 -25 25 -17.5 M-14 18 Q-3 31 12 22.5','#0a4a36',4.2);fill(c,'M-6 7 H6 L0 13 Z','#fbbf24');
}
// The big W flag out front, waving in slices.
function flag(c,[x,y,q],t){
  let f=STAMPS.flag;
  if(!f){f=STAMPS.flag=document.createElement('canvas');f.width=480;f.height=320;const d=f.getContext('2d');d.fillStyle='#0e6b38';d.fillRect(0,0,480,320);d.fillStyle='#fcd34d';d.fillRect(0,0,480,16);d.fillRect(0,304,480,16);d.translate(75,22);d.scale(2.75,2.75);bigW(d)}
  const w=2700*q,h=1800*q,n=40,up=y-5600*q;
  oval(c,x,y,190*q,30*q,'rgba(2,18,12,.25)');c.fillStyle='#c9d3d8';c.fillRect(x-45*q,up,90*q,5600*q);oval(c,x,up,95*q,95*q,'#fcd34d');
  for(let i=n-1;i>=0;i--){const u=i/n,dy=sin(t*4-u*7)*150*q*u,a=x-45*q-w*(i+1)/n;c.drawImage(f,480-480*(i+1)/n,0,480/n,320,a,up+130*q+dy,w/n+.8,h);
    const shade=cos(t*4-u*7)*.16*Math.min(1,u*3);if(shade>0){c.fillStyle=`rgba(0,20,10,${shade.toFixed(2)})`;c.fillRect(a,up+130*q+dy,w/n+.3,h)}}
}
const words=(c,text,x,y,size,col,room)=>{c.fillStyle=col;c.font=`900 ${size}px Inter, system-ui, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,room)};
// Woodland pride painted along the hallway: 900 by 420 each, with the wall color behind it.
const MURALS=[
  ['#0e6b38',c=>{c.save();c.translate(20,65);c.scale(2.5,2.9);bigW(c);c.restore();words(c,'WOODLAND',605,150,100,'#ffffff',540);words(c,'WILDCATS',605,275,100,'#fcd34d',540)}],
  ['#fcd34d',c=>{for(const[i,l,w]of[[0,'R','RESPECTFUL'],[1,'O','OWNERSHIP'],[2,'A','ACCEPTING'],[3,'R','READY']]){const x=120+i*220;fill(c,`M${x-98} 45 h196 v330 h-196 Z`,'#0e6b38');words(c,l,x,175,210,'#ffffff');words(c,w,x,325,34,'#fcd34d',176)}}],
  ['#09522b',c=>{c.save();c.translate(190,215);c.scale(3.5,3.9);wiley(c);c.restore();words(c,'#LifeintheW',620,210,104,'#ffffff',500)}],
  ['#ffffff',c=>{words(c,'GO',250,135,150,'#0e6b38');words(c,'WILDCATS!',450,300,140,'#0e6b38',820);c.fillStyle='#fcd34d';for(const x of[470,610,750]){oval(c,x,155,38,31,'#fcd34d');for(const[a,b]of[[-40,-42],[-14,-60],[14,-60],[40,-42]])oval(c,x+a,155+b,14,16,'#fcd34d')}}]
];
function mural(i){
  const id='mural'+i;let t=STAMPS[id];
  if(!t){t=STAMPS[id]=document.createElement('canvas');t.width=900;t.height=420;MURALS[i][1](t.getContext('2d'))}
  return t;
}
// Words are slow to draw, so each sign is drawn once and copied: white edge, green board.
function sign(text,w,h,size,col='#ffffff',board=true){
  const id='sign'+text+w;let t=STAMPS[id];
  if(!t){t=STAMPS[id]=document.createElement('canvas');t.width=w;t.height=h;const d=t.getContext('2d'),rows=text.split('|');
    if(board){d.fillStyle='#ffffff';d.fillRect(0,0,w,h);d.fillStyle='#0e6b38';d.fillRect(h*.07,h*.07,w-h*.14,h*.86)}
    rows.forEach((row,i)=>words(d,row,w/2,h*(i+.5)/rows.length+(rows.length>1?(i?-1:1)*h*.03:0)+size*.04,size,i?'#fcd34d':col,w*.86))}
  return t;
}
// A gym with its big doors open: wood floor, a hoop on the far wall, and its name over the doors and on a hanging sign.
function gym({c,P,wall,paint,half,a},name,m,z){
  const z1=z+2900,z0=Math.max(z,a),deep=z1+500,wide=half+5200,tall=-2150;
  if(z0<z1){
    const quad=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,g,y],i)=>{const q=P(m*x,g,y);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath();c.fill()};
    wall(m,z-90,z1+90,0,tall-90,'#ffffff');
    c.save();c.beginPath();[[z0,0],[z1,0],[z1,tall],[z0,tall]].forEach(([g,y],i)=>{const q=P(m*half,g,y);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath();c.clip();
    quad([[half,deep,0],[wide,deep,0],[wide,deep,-3600],[half,deep,-3600]],'#f3e3bd');quad([[half,deep,0],[wide,deep,0],[wide,deep,-900],[half,deep,-900]],'#0e6b38');quad([[half,deep,-900],[wide,deep,-900],[wide,deep,-960],[half,deep,-960]],'#fcd34d');
    quad([[half,z0,0],[wide,z0,0],[wide,deep,0],[half,deep,0]],'#dca463');
    for(let x=half+300;x<wide;x+=600)quad([[x,z0,0],[x+300,z0,0],[x+300,deep,0],[x,deep,0]],'#d59a57');
    quad([[half+900,z0,0],[half+960,z0,0],[half+960,deep,0],[half+900,deep,0]],'#0e6b38');
    const o=P(m*(half+1250),deep-60),k=o[2]*10;c.translate(o[0],o[1]);c.scale(k,k);
    fill(c,'M-62 -240 H62 V-160 H-62 Z','#0d1418');fill(c,'M-58 -236 H58 V-164 H-58 Z','#ffffff');line(c,'M-20 -172 V-206 H20 V-172','#0e6b38',5);line(c,'M-20 -158 L-12 -128 H12 L20 -158 M-7 -158 L-3 -128 M7 -158 L3 -128','#dfe7ea',3);line(c,'M-22 -160 H22','#f97316',6);
    oval(c,m*-34,-13,13,13,'#f97316');line(c,`M${m*-34-13} -13 H${m*-34+13} M${m*-34} -26 V0`,'#7a3a10',2);oval(c,m*30,-13,13,13,'#fcd34d');
    c.restore();
  }
  wall(m,z-90,z1+90,tall-100,tall-640,'#ffffff');wall(m,z-40,z1+40,tall-145,tall-595,'#0e6b38');paint(sign(name,900,180,170,'#ffffff',false),m,z+200,2500,tall-150,tall-590);
}
const HALL={half:1500,top:2950,door:1050,doorTop:2500,tile:520};
// The next school we have not run all the way through yet.
// straight is 0..1: the path stops bending by the time we reach the doors, because the main hallway is straight.
function schoolAhead({D,near}){
  const b=setting.building;if(!b)return null;
  // Out front we are facing away from the doors. They come into view around the third turn.
  const here=zone(D);if(here==='exit'||here==='front'||(here==='play'&&past(D)<CORNERS.at[2]+2000))return null;
  const n=Math.max(0,Math.ceil((D+near*.55-b.long-b.first)/b.every)),front=b.first+n*b.every-D;
  return front>40000?null:{front,back:front+b.long,long:b.long,inside:front<=near*.55,straight:ease(clamp((12000-front)/9000))*ease(clamp((front+b.long)/6000))};
}
function hallway({c,P,D,W,near},school){
  const{half,top,door,doorTop,tile}=HALL,a=Math.max(near*.55,school.front),end=school.back,rows=[a];
  // Tiles are drawn one by one up to about 9000 away. Past that they are too small to see, so a few long rows do.
  for(let g=Math.ceil((a+D+1)/tile)*tile-D;g<end;g+=g>9000?tile*8:tile)rows.push(g);rows.push(end);
  const shape=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z,y],i)=>{const q=P(x,z,y);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath();c.fill()};
  const flat=(x0,x1,z0,z1,y,col)=>shape([[x0,z0,y],[x1,z0,y],[x1,z1,y],[x0,z1,y]],col),side=(x,z0,z1,y0,y1,col)=>shape([[x,z0,y0],[x,z1,y0],[x,z1,y1],[x,z0,y1]],col);
  // The far wall, with daylight showing through its open doors.
  {const q=P(0,end),k=q[2];c.fillStyle='#e9dcc0';c.beginPath();c.rect(q[0]-half*k,q[1]-top*k,2*half*k,top*k+1);c.rect(q[0]-door*k,q[1]-doorTop*k,2*door*k,doorTop*k+1);c.fill('evenodd')}
  for(let i=rows.length-2;i>=0;i--){
    // Each row reaches a little under the one behind it, so no thin gaps show.
    const z0=rows[i],z1=rows[i+1],far=Math.min(end,z1+30),n=Math.round((rows[i+1]+D)/tile);
    const distant=z0>9000;flat(-half,half,z0,far,0,distant?'#fdeaa0':'#fffdf5');
    // White and yellow tiles, like a checkerboard.
    c.fillStyle='#fbd64a';c.beginPath();if(!distant)for(let t=0;t<6;t++)if((t+n)%2===0){const x=-half+t*500;[[x,z0],[x+500,z0],[x+500,z1],[x,z1]].forEach(([X,z],j)=>{const q=P(X,z);j?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath()}c.fill();
    flat(-half,half,z0,far,-top,n%2?'#f4efe2':'#ece6d6');if(n%4===0&&!distant)flat(-420,420,z0,z1,-top,'#ffffff');
    for(const m of[-1,1]){
      const x=m*half;side(x,z0,far,-930,-top,m<0?'#f3e3bd':'#eedcb2');
      side(x,z0,far,0,-820,m<0?'#0e6b38':'#0c5f32');side(x,z0,far,-820,-880,'#ffffff');side(x,z0,far,-880,-930,'#fcd34d');
    }
  }
  // Classroom doors and Woodland murals, farthest first. Murals are drawn in thin slices so the words lean back with the wall.
  const wall=(m,z0,z1,y0,y1,col)=>{const p=Math.max(z0,a);if(p<z1)for(let g=p;g<z1;g+=1000)side(m*half,g,Math.min(z1,g+1000),y0,y1,col)};
  const paint=(t,m,z,long,y0,y1)=>{
    const cuts=z<2500?26:z<5000?20:12,bands=z<2500?3:z<5000?2:1,w=long/cuts,tw=t.width/cuts,th=t.height/bands;
    for(let j=cuts-1;j>=0;j--){const z0=z+j*w;if(z0<a)continue;
      const p=P(m*half,z0),q=P(m*half,z0+w),x=Math.min(p[0],q[0]),dx=Math.abs(q[0]-p[0]);if(x>W||x+dx<0)continue;
      const[l,r]=m<0?[p,q]:[q,p],u=(m<0?j:cuts-1-j)*tw;
      for(let b=0;b<bands;b++){const h=(y1-y0)/bands,top=y1-b*h,lt=l[1]+top*l[2],rt=r[1]+top*r[2],hl=-h*l[2],hr=-h*r[2];if(Math.max(lt+hl,rt+hr)<0)continue;
        const sw=Math.min(tw+3,t.width-u),sh=Math.min(th+3,t.height-b*th),tall=(hl+hr)/2;
        // Each piece is tilted to follow the wall.
        if(z>=5000){c.drawImage(t,u,0,sw,sh,l[0],(lt+rt)/2,dx*sw/tw,tall*sh/th);continue}
        c.save();c.transform(1,((rt+hr/2)-(lt+hl/2))/dx,0,1,l[0],0);c.drawImage(t,u,b*th,sw,sh,0,lt+hl/2-tall/2,dx*sw/tw,tall*sh/th);c.restore()}}
  };
  const gyms=[{name:GYMS[0],m:-1,z:2600},{name:GYMS[1],m:-1,z:school.long-4300}].map(g=>({...g,z:g.z+school.front}));
  const stops=gyms.map(g=>({...g,gym:1}));
  for(let n=0;n*4600<school.long;n++)for(const m of[-1,1]){const z=school.front+500+n*4600+(m>0?700:0);
    if(!gyms.some(g=>g.m===m&&z<g.z+3100&&z+4100>g.z)&&z+4100<end)stops.push({z,m,i:(n*2+(m>0?1:0))%4})}
  stops.sort((p,q)=>q.z-p.z).forEach(({z,m,i,gym:open,name})=>{
    if(z>10500||z+4200<a)return;
    if(open)return gym({c,P,wall,paint,half,a},name,m,z);
    const door=z+3250;wall(m,door,door+850,0,-2080,'#ffffff');wall(m,door+70,door+780,0,-2010,'#a8693a');wall(m,door+220,door+630,-1150,-1800,'#cfeefa');
    wall(m,z-60,z+3060,-1010,-2510,'#ffffff');wall(m,z,z+3000,-1070,-2450,MURALS[i][0]);paint(mural(i),m,z,3000,-1070,-2450);
  });
  // Green, white and gold pennants, and Woodland banners hanging between them.
  for(let n=Math.ceil((end-school.front)/1800);n>0;n--){const g=school.front+n*1800;if(g>end-300||g<a+300)continue;const k=P(0,g)[2];
    if(n%2)for(let j=0;j<9;j++){const p=P(-1500+j*333,g,-2900+200*sin((j+.5)/9*Math.PI));c.fillStyle=['#0e6b38','#ffffff','#fcd34d'][j%3];c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0]+320*k,p[1]);c.lineTo(p[0]+160*k,p[1]+300*k);c.fill()}
    else if(g<14000){const p=P(0,g,-2880);c.drawImage(sign(['WOODLAND WILDCATS','#LifeintheW','GO WILDCATS!'][(n/2)%3],784,248,96,n%4?'#ffffff':'#fcd34d'),p[0]-980*k,p[1],1960*k,620*k)}}
  // A sign sticking out from the wall just before each gym, low enough to read on the way in.
  for(const{name,m,z}of gyms){const g=z-250;if(g<a+100||g>14000)continue;const p=P(m*half,g,-2250),k=p[2],w=880*k;
    c.fillStyle='#5b6a72';c.fillRect(m>0?p[0]-w:p[0],p[1]-60*k,w,60*k);c.drawImage(sign(name.replace(' ','|'),440,330,150),m>0?p[0]-w:p[0],p[1],w,660*k)}
}
// The west end of the building, ten times smaller than life. The gym is behind the dark brick on the left, blue side doors
// to the main hallway are in the middle, and classrooms run off to the right. The east end is the mirror image.
const DOORWAY='M-105 0 V-250 H105 V0 Z',GABLE=`M-310 0 V-395 L0 -520 L310 -395 V0 Z ${DOORWAY}`;
function schoolFront(v,school,drawInside){
  const{c,P,t}=v,o=P(0,school.front),k=o[2];
  c.save();c.globalAlpha=clamp((40000-school.front)/8000);
  if(school.front<20000){c.save();c.beginPath();c.rect(o[0]-1050*k,o[1]-2500*k,2100*k,2500*k);c.clip();hallway(v,school);drawInside();c.restore()}
  c.translate(o[0],o[1]);c.scale(k*10,k*10);
  if(school.front>=20000)fill(c,DOORWAY,'#f3e3bd');
  // Classrooms: red brick, narrow windows in pairs, solar panels on the roof.
  fill(c,'M170 -298 L205 -378 H585 L625 -298 Z','#6b5f58');for(const x of[232,322,412,502])fill(c,`M${x} -312 L${x+8} -366 H${x+72} L${x+80} -312 Z`,'#35568c');
  fill(c,'M185 0 V-300 H600 V0 Z','#b5573f');fill(c,'M175 -290 H612 V-306 H175 Z','#3d3532');fill(c,'M185 0 V-22 H600 V0 Z','#d9c7a8');
  for(const x of[222,318,414,510]){fill(c,`M${x-7} -40 h72 v-226 h-72 Z`,'#6a453c');for(const l of[x,x+34])for(const y of[-256,-128]){c.fillStyle='#e9e2d4';c.fillRect(l-3,y-3,30,82);c.fillStyle='#bfe0ef';c.fillRect(l,y,24,76)}}
  // The peaked dark brick entrance, with its striped windows and the big arched window over the open doors.
  c.fillStyle='#54393a';c.fill(path(GABLE),'evenodd');line(c,'M-322 -392 L0 -522 L322 -392','#2e2423',20);
  for(const y of[-320,-268,-216,-164,-112]){c.fillStyle='#d9e2e6';c.fillRect(-270,y,110,14)}
  const arch='M-100 -270 V-355 C-100 -410 -55 -440 0 -440 C55 -440 100 -410 100 -355 V-270 Z';
  fill(c,arch,'#a9d3e8');line(c,arch,'#eef2f3',10);line(c,'M-50 -270 V-428 M0 -270 V-438 M50 -270 V-428 M-100 -355 H100','#eef2f3',6);
  fill(c,'M-140 -250 H140 V-268 H-140 Z','#c9c4bb');line(c,'M-108 0 V-250 H108 V0','#eef2f3',9);
  fill(c,'M-165 0 L-112 -4 V-244 L-165 -258 Z M165 0 L112 -4 V-244 L165 -258 Z','#3a4a55');fill(c,'M-155 -40 L-122 -42 V-226 L-155 -234 Z M155 -40 L122 -42 V-226 L155 -234 Z','#a9d3e8');
  c.restore();
}

/* City: the 606. */
const LOOP=30000,BRIDGE=4000,TRAIN=19000; // the bridge and the train crossing come around again every LOOP
function skyline({c,W,F,hz,pan}){
  const u=F/1000,b=W*.44+pan*.25,box=(x,h,w)=>c.fillRect(b+x*u,hz-h*u,w*u,h*u+3);
  c.fillStyle='#7fa9c9';for(let i=0;i<30;i++)box((i-15)*27,40+150*rnd(i+17)*Math.exp(-(((i-15)/9)**2)),26+20*rnd(i+3));
  c.fillStyle='#6c98bb';box(-60,200,22);box(-66,168,34);box(-74,118,50);box(-56,240,3);box(-46,240,3);box(82,226,3);box(96,226,3);
  c.beginPath();c.moveTo(b+66*u,hz+3);c.lineTo(b+76*u,hz-190*u);c.lineTo(b+104*u,hz-190*u);c.lineTo(b+114*u,hz+3);c.fill();
}
// Homes along the 606: brick, shaded brick, trim, and what is on the roof. Plain rectangles are quicker to draw than a copied picture.
const HOMES=[['#b0563f','#8f4231','#ead9bd'],['#c9a27a','#a98560','#f3ead8',[-60,-650,9,60]],['#8d4a3c','#70382d','#d9c7a8'],['#7c8790','#636d75','#eef2f3',[-150,-640,110,50]]];
function building(c,[wall,shade,trim,roof],x,y,k,flip){
  const box=(l,t,w,h,col)=>{c.fillStyle=col;c.fillRect(x+(flip<0?-l-w:l)*k,y+t*k,w*k,h*k)};
  box(-170,-560,340,560,wall);box(110,-560,60,560,shade);box(-180,-590,360,34,trim);if(roof)box(...roof,'#5d6b73');
  for(const t of[-520,-350,-180])for(const l of[-140,-50,40]){if(y+(t-8)*k>c.canvas.height)continue;box(l-8,t-8,76,116,trim);box(l,t,60,46,'#cfeaf6');box(l,t+53,60,47,'#cfeaf6')}
}
const loops=(D,at,f)=>{for(const n of[1,0,-1])f((Math.floor(D/LOOP)+n)*LOOP+at-D)};
function embankment({c,P,D,W,near,FAR,along,strip}){
  // The street is far below, so only upper floors and rooftops show past the railings.
  const homes=[];along(2100,(z,i)=>{for(const m of[-1,1])homes.push([z,i,m])},14000);
  homes.sort((a,b)=>b[0]-a[0]).forEach(([z,i,m])=>{const r=rnd(i*2+m+40),q=P(m*(3500+900*r),z,3000+900*rnd(i+m*3));if(q[0]<-1600*q[2]||q[0]>W+1600*q[2])return;
    c.globalAlpha=clamp((14500-z)/3500);building(c,HOMES[(((i+(m>0?1:0))%4)+4)%4],q[0],q[1],(2700+300*r)/360*q[2],m);c.globalAlpha=1});
  loops(D,TRAIN,z=>{if(z>near&&z<FAR)for(const m of[-1,1]){const p=P(m*3300,z),k=p[2];c.fillStyle='#5b6a72';c.fillRect(p[0]-160*k,p[1]-3300*k,320*k,9000*k)}});
  c.fillStyle='#9fa9ac';strip(-1640,1640,near,FAR);c.fillStyle='#7fa352';strip(-1500,1500,near,FAR);c.fillStyle='#8fb25c';strip(-1180,-760,near,FAR);strip(760,1180,near,FAR);
}
function railings({c,P,near,Zs,along}){
  // Joints in the concrete, then the steel railings.
  const stroke=(col,w,a,b)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()};
  c.lineCap='butt';along(900,z=>{if(z>=near){const a=P(-638,z);stroke('rgba(120,128,128,.55)',Math.max(.7,9*a[2]),a,P(638,z))}},8000);
  const reach=[near,...Zs.filter(z=>z>near&&z<12000)];
  for(const m of[-1,1]){const x=m*1570;
    along(620,z=>{if(z>=near){const a=P(x,z);stroke('#b8c4ca',Math.max(1,34*a[2]),a,P(x,z,-1050))}},8000);
    // Each rail is one tapered shape: along its top edge, and back along its bottom.
    for(const[y,w]of[[-1050,46],[-800,16],[-600,16],[-400,16],[-200,16]]){c.fillStyle=y===-1050?'#d3dce0':'#aab7bd';c.beginPath();
      reach.forEach((z,i)=>{const q=P(x,z,y-w/2);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});for(let i=reach.length-1;i>=0;i--){const q=P(x,reach[i],y+w/2);c.lineTo(q[0],q[1]+.7)}c.fill()}}
}
function bridges({c,P,D,near,FAR,list,t}){
  // The steel arches of the bridge, one on each side.
  const long=5600,at=(z0,u)=>[z0+long*u,-1050-1750*sin(Math.PI*u)];
  loops(D,BRIDGE,z0=>{if(z0>FAR||z0+long<near)return;
    for(const m of[-1,1])for(let j=13;j>=0;j--){const a=at(z0,j/14),b=at(z0,(j+1)/14);if(a[0]<near)continue;
      list.push([a[0],()=>{const p=P(m*1570,...a),q=P(m*1570,...b),r=P(m*1570,a[0],-1050),bar=(x,y,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x[0],x[1]);c.lineTo(y[0],y[1]);c.stroke()};
        c.lineCap='round';if(j&&j%2===0)bar(p,r,'#7f4a35',60*r[2]);bar(p,q,'#96583f',190*p[2]);bar([p[0],p[1]-45*p[2]],[q[0],q[1]-45*q[2]],'#b8735a',50*p[2])}])}});
  // The "L" going by overhead.
  loops(D,TRAIN,z=>{if(z<near||z>FAR)return;list.push([z,()=>{
    const o=P(0,z),k=o[2]*10,slide=(t*160)%330;c.save();c.globalAlpha=clamp((FAR-z)/2500);c.translate(o[0],o[1]);c.scale(k,k);c.fillStyle='#5b6a72';c.fillRect(-2600,-350,5200,40);c.fillStyle='#46545b';c.fillRect(-2600,-318,5200,10);
    for(let n=-5;n<5;n++){const x=n*330+slide;c.fillStyle='#d5dde1';c.fillRect(x-158,-500,316,146);c.fillStyle='#2c6fb7';c.fillRect(x-158,-402,316,14);c.fillStyle='#e0445c';c.fillRect(x-158,-388,316,6);c.fillStyle='#35505f';for(let w=0;w<5;w++)c.fillRect(x-138+w*58,-478,42,54)}
    c.restore()}])});
}
// Other people out on the 606. way 1 comes toward us, and -1 goes our way but slower, so we pass them. They keep to the
// edges of the path and have no bright outline, so Remi stays the one to follow.
const NEIGHBORS=[
  {who:'runner',way:1,speed:1500,at:9000,top:'#fb923c',legs:'#2b2f55',skin:'#d99a66',hair:'#1b1412',tail:1},
  {who:'skater',way:-1,speed:1500,at:14500,top:'#a56fe3',legs:'#37474f',skin:'#8a5433',hair:'#22150f',helmet:'#fcd34d'},
  {who:'walker',way:1,speed:450,at:19500,top:'#34d399',legs:'#3b5b8c',skin:'#f3c39c',hair:'#7a4423',dog:{coat:'#e0a95c',shade:'#c08a42',muzzle:'#f3d9a8'}},
  {who:'runner',way:-1,speed:1300,at:25500,top:'#5aa7e8',legs:'#1c262c',skin:'#5f3a26',hair:'#15100e'},
  {who:'skater',way:1,speed:1900,at:31000,top:'#fb7185',legs:'#2b2f55',skin:'#f3c39c',hair:'#c98a3c',helmet:'#5aa7e8',tail:1},
  {who:'walker',way:-1,speed:450,at:36500,top:'#fcd34d',legs:'#4a5a62',skin:'#d99a66',hair:'#1b1412',tail:1,dog:{coat:'#f4f1ea',shade:'#d6d0c4',muzzle:'#ffffff'}}
];
// How much somebody at distance z has noticed Remi: they look up as she comes near and wave as she goes by.
const notice=(z,remi)=>ease(clamp((3600-(z-remi.Z))/1100))*ease(clamp((z-remi.Z+1500)/500));
function neighbors({c,P,D,W,near,list,t,remi}){
  const loop=42000;
  NEIGHBORS.forEach((n,i)=>{const z=near*.7+(((n.at-D-n.way*n.speed*t)%loop)+loop)%loop;if(z>12500||z<near)return;
    list.push([z,()=>{const q=P(-n.way*545,z),k=q[2]*1.02;if(q[0]<-700*k||q[0]>W+700*k)return;
      c.save();c.globalAlpha=clamp((12500-z)/2500);c.translate(q[0],q[1]);c.scale(k,k);
      const p=t*(n.who==='runner'?1.45:n.who==='skater'?.62:.95)+i*.3;
      oval(c,0,0,150,20,'rgba(2,18,12,.3)');if(n.dog)smallDog(c,p*1.6,n.dog,n.way,-n.way*255);person(c,p,n,{look:n.way*.9,seen:notice(z,remi),t});c.restore()}])});
}
// People hanging out beside the path: on a bench, chatting, walking a dog, or taking a photo.
const HANGOUTS=[
  {bench:1,people:[[-105,{top:'#fcd34d',legs:'#3b5b8c',skin:'#5f3a26',hair:'#15100e',tail:1},1],[115,{top:'#5aa7e8',legs:'#4a5a62',skin:'#f3c39c',hair:'#7a4423'},-1]],say:1},
  {people:[[-150,{top:'#a56fe3',legs:'#2b2f55',skin:'#d99a66',hair:'#1b1412',cup:1},1],[150,{top:'#fb923c',legs:'#37474f',skin:'#8a5433',hair:'#22150f',tail:1},-1]]},
  {people:[[70,{top:'#fb7185',legs:'#3b5b8c',skin:'#f3c39c',hair:'#c98a3c',tail:1},-.4]],dog:{coat:'#8a5a34',shade:'#6d4526',muzzle:'#d9a76c'}},
  {people:[[0,{top:'#34d399',legs:'#4a5a62',skin:'#8a5433',hair:'#15100e',phone:1},.5]]}
];
function hangouts({c,P,W,along,near,list,t,remi}){
  along(4300,(z0,i)=>{const z=z0+1900,m=i%2?1:-1,g=HANGOUTS[((i*3)%4+4)%4];if(z<near)return;
    list.push([z,()=>{const q=P(m*1190,z),k=q[2];if(q[0]<-600*k||q[0]>W+600*k)return;const seen=notice(z,remi);
      c.save();c.globalAlpha=clamp((9500-z)/1500);c.translate(q[0],q[1]);c.scale(k,k);
      if(g.bench){oval(c,0,0,300,22,'rgba(2,18,12,.3)');fill(c,'M-290 -215 H290 V-250 H-290 Z M-290 -330 H290 V-365 H-290 Z M-290 -390 H290 V-425 H-290 Z','#b07a48');fill(c,'M-250 0 V-430 H-222 V0 Z M222 0 V-430 H250 V0 Z','#5d6b73')}
      if(g.dog)smallDog(c,0,g.dog,1,-190,1,seen?t*2.2:0);
      for(const[x,n,look]of g.people){c.save();c.translate(x,0);if(!g.bench)oval(c,0,0,120,17,'rgba(2,18,12,.3)');person(c,0,{...n,who:g.bench?'sit':'stand',way:1},{look:look*(1-seen)+-m*seen,seen,t:t+x,arm:x>0?1:-1});c.restore()}
      if(g.say&&seen>.4)bubble(c,'REMI!',0,-1130,.72,-m,clamp(seen*2-.8));
      c.restore()}])},7600);
}
// A person seen from the front (way 1) or from behind. Feet are at y = 0.
// look is -1..1, which way the face turns. seen is 0..1, how much they have noticed Remi: a big smile and a wave.
function person(c,p,n,{look=0,seen=0,t=0,arm=1}={}){
  const skate=n.who==='skater',run=n.who==='runner',front=n.way>0,sit=n.who==='sit',still=sit||n.who==='stand',s=still?0:sin(TAU*p),bob=run?26*Math.abs(cos(TAU*p)):skate||still?0:8*Math.abs(cos(TAU*p)),lean=skate?46*s:0;
  const drop=skate?48:sit?-(270-430):0,hip=[lean*.6,-430-bob+drop],neck=[lean,-770-bob+drop],shoe=n.legs==='#1c262c'?'#fcd34d':'#ffffff';
  for(const m of[-1,1]){
    // up is how far this foot is off the ground. Skaters push out to the side instead.
    const f=m*s,up=skate?0:clamp(f)*(run?150:46),out=skate?m*(62+130*clamp(-f)):m*52,F=[hip[0]*.4+out,-26-up-(skate?20+26*clamp(-f):0)],K=sit?[m*62,-262]:[lerp(hip[0]+m*46,F[0],.5)+(skate?m*16:0),lerp(hip[1],F[1],run?.5-.1*clamp(f):.5)];
    limb(c,[[hip[0]+m*40,hip[1],48],[...K,38],[F[0],F[1]-24,28]],n.legs);
    if(skate){oval(c,F[0],F[1]-14,38,36,'#e8eef0');for(const w of[-20,0,20])oval(c,F[0]+w*.7,-12-26*clamp(-f),11,13,'#2b363c');oval(c,K[0],K[1],30,28,'#2b363c')}
    else oval(c,F[0],F[1]+4,36,up>40&&!front?34:24,shoe);
  }
  limb(c,[[hip[0],hip[1]-6,78],[lerp(hip[0],neck[0],.5),lerp(hip[1],neck[1],.5),82],[neck[0],neck[1]+58,80]],n.top);
  for(const m of[-1,1]){
    const f=-m*s,S=[neck[0]+m*84,neck[1]+52],E=skate?[S[0]+m*(70+20*f),S[1]+104]:[S[0]+m*30,S[1]+122],lift=run?-96-36*f:skate?70:n.dog&&m===n.way*-1?64:112;
    let Hd=[E[0]+(skate?m*34:run?-m*34:m*2),E[1]+lift];
    if(sit)Hd=[S[0]-m*8,S[1]+196];
    if((n.cup&&m<0)||(n.phone&&m>0))Hd=[S[0]-m*30,S[1]+30-(n.phone?70*seen:0)];
    // One arm goes up to wave.
    else if(front&&m===arm&&seen&&!n.dog&&!skate){const u=[S[0]+m*78,S[1]+20],w=[u[0]+m*(20+34*sin(t*9)),u[1]-128];E[0]=lerp(E[0],u[0],seen);E[1]=lerp(E[1],u[1],seen);Hd=mixP(Hd,w,seen)}
    limb(c,[[...S,34],[...mixP(S,E,.7),31]],n.top);limb(c,[[...mixP(S,E,.6),25],[...E,24],[...Hd,21]],n.skin);oval(c,Hd[0],Hd[1],27,26,n.skin);
    if(n.cup&&m<0){c.save();c.translate(Hd[0],Hd[1]);fill(c,'M-20 -48 H20 L14 14 H-14 Z','#f4fbf8');fill(c,'M-24 -58 H24 V-44 H-24 Z','#7a4a2b');c.restore()}
    if(n.phone&&m>0){c.save();c.translate(Hd[0],Hd[1]);fill(c,'M-22 -62 H22 V14 H-22 Z',INK);oval(c,10,-50,5,5,'#8cc3e2');c.restore()}
  }
  const h=[neck[0],neck[1]-96];limb(c,[[neck[0],neck[1]+22,30],[h[0],h[1]+40,30]],n.skin);
  if(n.tail)oval(c,h[0]+(front?0:26*s),h[1]-(front?100:-34),front?40:32,front?34:74,n.hair);
  oval(c,h[0],h[1],104,108,front?n.skin:n.hair);
  if(front){
    c.save();c.beginPath();c.ellipse(h[0],h[1],106,110,0,0,TAU);c.clip();oval(c,h[0],h[1]-96,122,72,n.hair);c.restore();
    for(const m of[-1,1]){const x=h[0]+m*38+look*30;oval(c,x,h[1]+4,12,15,INK);oval(c,x+4,h[1]-1,4,5,'#fff')}
    c.save();c.translate(h[0]+look*30,h[1]);if(seen>.35||run||skate)fill(c,'M-34 36 Q0 48 34 36 Q26 76 0 76 Q-26 76 -34 36 Z','#7a2430');else line(c,'M-24 42 Q0 60 24 42','#7a2430',8);c.restore();
  }
  if(n.helmet){c.save();c.translate(h[0],h[1]);fill(c,front?'M-114 -22 C-118 -150 118 -150 114 -22 Q0 -58 -114 -22 Z':'M-114 14 C-122 -150 122 -150 114 14 Q0 40 -114 14 Z',n.helmet);line(c,'M-40 -108 Q-46 -80 -48 -54 M40 -108 Q46 -80 48 -54 M0 -116 V-60','rgba(13,20,24,.35)',9);c.restore()}
}
// Somebody else's dog, on a leash. x is how far to the side of its person it trots.
function smallDog(c,p,d,way,x,person=0,wag=0){
  const s=sin(TAU*p),b=9*Math.abs(cos(TAU*p)),front=way>0,hand=person?x+165:x*.46;
  c.strokeStyle='#e0445c';c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(x,-262-b);c.quadraticCurveTo(lerp(x,hand,.7),-250,hand,-540);c.stroke();
  c.save();c.translate(x,0);oval(c,0,0,96,15,'rgba(2,18,12,.3)');
  if(!front||wag){const w=wag?sin(wag*TAU):sin(TAU*p*2),x0=front?46:0;limb(c,[[x0,-210-b,18],[x0*1.9+20*w,-250-b,20],[x0*2.3+36*w,-306-b,16]],d.coat)}
  for(const m of[-1,1]){limb(c,[[m*42,-120,24],[m*44,-20-34*clamp(-m*s),20]],d.shade);limb(c,[[m*34,-150,27],[m*36,-18-34*clamp(m*s),23]],d.coat)}
  oval(c,0,-168-b,70,74,d.coat);
  if(front){
    c.strokeStyle='#5aa7e8';c.lineWidth=15;c.beginPath();c.moveTo(-42,-222-b);c.quadraticCurveTo(0,-204-b,42,-222-b);c.stroke();
    const y=-280-b;oval(c,0,y,66,62,d.coat);oval(c,-60,y+4,22,46,d.shade,.25);oval(c,60,y+4,22,46,d.shade,-.25);oval(c,0,y+24,37,31,d.muzzle);oval(c,0,y+10,15,11,INK);oval(c,-26,y-12,9,10,INK);oval(c,26,y-12,9,10,INK);oval(c,0,y+52,13,19,'#f08ea6');
  }else{const y=-292-b;oval(c,0,y,60,56,d.shade);oval(c,-54,y+8,20,42,d.coat,.25);oval(c,54,y+8,20,42,d.coat,-.25);oval(c,0,-150-b,64,66,d.coat)}
  c.restore();
}

/* ---------- Chase cam: we are the runner ---------- */
// A path winding ahead of us. Things are placed by how far down the path they are, then seen in perspective.
// The picture turns to look in at West PE, and turns back again.
function drawPicture(){
  const v=S.visit;if(!v)return drawScene(0);
  const k=ease(clamp(v.t/VISIT.in))*(1-ease(clamp((v.t-VISIT.leave)/(VISIT.end-VISIT.leave))));
  drawScene(W*k);drawWestGym(W*(k-1),v.t);
}
const COACH={who:'stand',way:1,top:'#0e6b38',legs:'#2b2f55',skin:'#d99a66',hair:'#3a2418'};
function drawWestGym(shift,t){
  const c=ctx,dpr=cv.width/W,B=H-floor,F=Math.min(B,W*.8),cam={f:F*1.4,cx:W/2,hz:B*.48,h:930,x:0};
  const P=(X,z,y=0)=>{const q=cam.f/z;return[cam.cx+X*q,cam.hz+(cam.h+y)*q,q]};
  const quad=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z,y],i)=>{const q=P(x,z,y);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath();c.fill()};
  const wall=(y0,y1,col)=>quad([[-9000,5200,y0],[9000,5200,y0],[9000,5200,y1],[-9000,5200,y1]],col);
  c.save();c.setTransform(dpr,0,0,dpr,shift*dpr,0);c.beginPath();c.rect(0,0,W,H);c.clip();
  c.fillStyle='#e9e2d0';c.fillRect(0,0,W,H);c.fillStyle='#dca463';c.fillRect(0,P(0,5200)[1],W,H);
  for(let x=-6000;x<6000;x+=700)quad([[x,700,0],[x+350,700,0],[x+350,5200,0],[x,5200,0]],'#d59a57');
  for(const x of[-1500,1440])quad([[x,700,0],[x+60,700,0],[x+60,5200,0],[x,5200,0]],'#0e6b38');
  wall(0,-3600,'#f3e3bd');wall(0,-800,'#0e6b38');wall(-800,-870,'#fcd34d');
  {const q=P(0,5200,-2300),k=q[2];c.drawImage(sign('WEST PE',901,190,150),q[0]-1200*k,q[1]-240*k,2400*k,480*k)}
  // Hoops on both sides of the sign, and two classmates cheering from the back.
  for(const m of[-1,1]){const q=P(m*2300,5200,-2100),k=q[2];c.save();c.translate(q[0],q[1]);c.scale(k,k);fill(c,'M-420 -300 H420 V260 H-420 Z','#ffffff');line(c,'M-420 -300 H420 V260 H-420 Z M-140 200 V-30 H140 V200','#0e6b38',34);line(c,'M-170 210 H170','#f97316',44);line(c,'M-160 220 L-90 440 H90 L160 220 M-60 220 L-35 440 M60 220 L35 440','#8d989e',16);c.restore()}
  for(const[i,x]of[[0,1250],[1,1700]]){const q=P(x,4200),k=q[2]*.92,hop=Math.max(0,sin(TAU*(t*1.4+i*.4)))*90;oval(c,q[0],q[1],170*k,24*k,'rgba(2,18,12,.3)');c.save();c.translate(q[0],q[1]);c.scale(-k,k);drawKid(c,.2,KIDS[i+1],{cheer:1,hop});c.restore()}
  // Coach stands on the left, then Remi runs up and sits beside Coach for a high five.
  const coach=P(-520,3000),seen=ease(clamp((t-1)/.8));
  c.save();c.translate(coach[0],coach[1]);c.scale(coach[2],coach[2]);oval(c,0,0,190,26,'rgba(2,18,12,.3)');person(c,0,COACH,{look:.6*seen,seen,t,arm:-1});line(c,'M-52 -700 L0 -560 L52 -700','#fcd34d',10);oval(c,0,-548,24,20,'#c9d3d8');c.restore();
  if(t<VISIT.run){
    const k=ease(clamp((t-VISIT.in*.5)/(VISIT.run-VISIT.in*.5))),X=lerp(900,330,k),Z=lerp(1500,2900,k),q=P(X,Z);
    oval(c,q[0],q[1],190*q[2],34*q[2],'rgba(2,18,12,.4)');drawRemiBehind(c,t*2.4,cam,{X,Z,Y:0},{walk:0,turn:0,t,lean:-20*(1-k),shake:0,wag:k,bark:0,yaw:0,still:0,tilt:0,way:-1});
  }else{
    const q=P(330,2850),u=t-VISIT.run,h=.95*1060*q[2];
    oval(c,q[0],q[1],230*q[2],40*q[2],'rgba(2,18,12,.4)');c.save();c.translate(q[0],q[1]);
    drawSitting(c,h,{tilt:0,five:hold(u-1.1,2.6,.35),blink:0,tap:sin(clamp((u-1.6)/.45)*Math.PI),t:u,bark:hold(u-.35,.6,.13),side:u>.95});c.restore();
    if(u>.5){const m=P(-520,3000,-1250);bubble(c,'HI REMI!',m[0],m[1],m[2]*1.25,-1,clamp((u-.5)*3))}
  }
  c.restore();
}
function drawScene(shift){
  const c=ctx,s=S,T=setting,dpr=cv.width/W,run=1-s.walk,done=s.sit;c.setTransform(dpr,0,0,dpr,shift*dpr,0);
  const step=s.step,D=s.dist;
  // Small, soft camera movement: about 1% of the picture.
  const B=H-floor,F=Math.min(B,W*.8),bob=done||calm?0:(9*run+4*s.walk)*sin(TAU*step),cam={f:F*1.02,cx:W/2,hz:B*.42+bob*F/1000,h:930,x:(done||calm?0:8)*sin(TAU*step/2)};
  const beside=!!T.building&&['exit','front'].includes(zone(D))&&past(D)>CORNERS.at[0],ahead=schoolAhead({D,near:900}),bend=2.6e-5*(T.bend||1)*(1-(ahead?ahead.straight:0))*(sin(D/9000)+.6*sin(D/5200+1))*(beside?0:1),turn=turns(D),off=z=>bend*z*z+(T.building?turns(D+z,D).x-turn.x-turn.slope*z:0),head=9000*(1-cos(D/9000))+.6*5200*(cos(1)-cos(D/5200+1));
  const P=(X,z,y=0)=>{const q=cam.f/z;return[cam.cx+(X+off(z)-cam.x)*q,cam.hz+(cam.h+y)*q,q]};
  const hz=cam.hz;
  const sky=c.createLinearGradient(0,0,0,hz);T.sky.forEach((col,i)=>sky.addColorStop([0,.6,1][i],col));c.fillStyle=sky;c.fillRect(0,0,W,hz+2);
  const pan=-head*2.6e-5*(T.bend||1)*F*.9,near=cam.f*cam.h/(H-hz+20),FAR=16000,Zs=[];{let z=near;while(z<FAR){Zs.push(z);z*=1.16}Zs.push(FAR)}
  // t keeps other people moving while Remi rests in Squad Spots.
  const v={c,P,W,F,hz,pan,D,near,FAR,Zs,t:s.t+(s.ready?0:s.done),remi:{X:done?0:s.weave,Z:s.Z}};
  if(T.behind)T.behind(v);
  T.hills.forEach(([b,a,wl,col,k])=>{c.fillStyle=col;c.beginPath();c.moveTo(0,hz+2);for(let x=0;x<=W+16;x+=16){const q=(x-(pan-(T.building?turn.slope*F:0))*k)/F*wl;c.lineTo(x,hz-F*(b+a*sin(q)+a*.5*sin(q*2.3+1)))}c.lineTo(W+16,hz+2);c.fill()});
  if(T.skyline)T.skyline(v);
  c.fillStyle=T.ground;c.fillRect(0,hz,W,H-hz+2);
  const strip=(a,b,z0,z1,part)=>{const L=Zs.filter(z=>z>z0&&z<z1);L.unshift(Math.max(z0,near));L.push(Math.min(z1,FAR));if(!part)c.beginPath();L.forEach((z,i)=>{const q=P(a,z);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});for(let i=L.length-1;i>=0;i--){const q=P(b,L[i]);c.lineTo(q[0],q[1])}c.closePath();if(!part)c.fill()};
  // Things every `gap` along the path. i stays with the same thing as we pass it.
  const along=(gap,f,far=FAR)=>{const a=Math.ceil((D+near*.8)/gap),n=Math.floor((D+far)/gap);for(let i=n;i>=a;i--)f(i*gap-D,i)};
  Object.assign(v,{strip,along});
  // A trail has uneven edges, and they stay on the same spot of ground, so they pass by instead of wobbling. Built paths are straight.
  const edge=(g,m)=>m*(beside?750:T.straight||700+55*sin(g/610+m)+34*sin(g/237+m*2)),spots=[near];
  for(let g=Math.ceil((D+near+1)/130)*130;g<D+FAR;g+=g-D<3500?130:g-D<8000?390:1170){if(g-D>=3500)g=Math.ceil(g/390)*390;spots.push(g-D)}
  const dirt=(k,col)=>{c.fillStyle=col;c.beginPath();for(const m of[-1,1]){const n=spots.length;for(let i=0;i<n;i++){const z=spots[m<0?i:n-1-i],q=P(edge(z+D,m)*k,z);i||m>0?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}}c.closePath();c.fill()};
  // Soft patches on the ground, or mowing stripes on a field.
  if(T.patches)along(900,(z,i)=>{const m=i%2?1:-1,q=P(m*(1300+2600*rnd(i+3)),z),k=q[2];oval(c,q[0],q[1],(420+380*rnd(i))*k,(420+380*rnd(i))*k*cam.h/z*.8,T.patches[i%3?0:1])},11000);
  if(T.mown){c.fillStyle=T.mown;c.beginPath();for(let g=Math.floor((D+near)/2400)*2400-D;g<FAR;g+=2400)if(g+1200>near)strip(-16000,16000,g,Math.min(g+1200,FAR),1);c.fill()}
  if(T.below)T.below(v);
  T.path.forEach(([k,col],i)=>dirt(k,beside?SIDEWALK[i]:col));
  // Pebbles and fallen leaves lie flat on the path.
  along(230,(z,i)=>{const q=P((rnd(i+11)-.5)*1240,z),k=q[2],f=cam.h/z,r=(14+20*rnd(i+2))*k,leaf=i%3===0;if(z<near)return;oval(c,q[0],q[1],leaf?r*1.35:r,(leaf?r:r*1.25)*Math.max(.3,f),leaf?T.leaves[Math.abs(i/3)%3]:T.pebbles[i%2?0:1],leaf?rnd(i)*.8-.4:0)},4200);
  if(T.beside)T.beside(v);
  // Trees, plants, signs and cheering classmates, far to near, with Remi in her place among them.
  const list=[],put=(name,X,z,size,flip)=>{const q=P(X,z);if(q[0]<-size*q[2]||q[0]>W+size*q[2])return;const k=size/PLANTS[name][0]*q[2];if(z>9500){c.globalAlpha=clamp((13000-z)/2500);stamp(c,name,q[0],q[1],k,flip);c.globalAlpha=1}else stamp(c,name,q[0],q[1],k,flip)};
  Object.assign(v,{list,put});
  along(T.trees.gap,(z,i)=>{if(T.clear&&T.clear(D,z,-1,true))return;const m=T.trees.side||(i%2?1:-1),x=m*(T.trees.from+T.trees.spread*rnd(i));list.push([z,()=>put(T.trees.pick(rnd(i+9)),x,z,T.trees.size+T.trees.more*rnd(i+5),rnd(i+4)>.5?1:-1)])},12000);
  along(380,(z,i)=>{if(T.clear&&T.clear(D,z,i%2?1:-1))return;const m=i%2?1:-1,r=rnd(i+21),far=60+200*rnd(i+8),[name,size]=T.edge[r<.55?0:r<.82?1:2];list.push([z,()=>put(name,edge(z+D,m)*1.04+m*far,z,size,rnd(i)>.5?1:-1)])},6500);
  along(2300,(z,i)=>{if(T.clear&&T.clear(D,z,i%2?-1:1))return;const m=i%2?-1:1,[name,x,size]=T.big[i%3?0:1];list.push([z,()=>put(name,m*x,z,i%3&&!T.straight?size+140*rnd(i):size,m)])},11000);
  if(T.sign){const[name,gap,on,size]=T.sign;along(gap,(z,i)=>{const m=i%2?1:-1;list.push([z+on,()=>put(name,m*900,z+on,size)])},9500)}
  if(T.between)T.between(v);
  along(6400,(z,i)=>{if(T.cheer&&i%T.cheer)return;const m=i%2?-1:1;for(const j of[0,1])list.push([z+j*330,()=>{const q=P(m*(1080+j*330),z+j*330),k=q[2]*.92,hop=Math.max(0,sin(TAU*(s.t*1.4+j*.4)))*90;if(z>9500||z<near)return;oval(c,q[0],q[1],170*k,24*k,'rgba(2,18,12,.35)');c.save();c.translate(q[0],q[1]);c.scale(-m*k,k);drawKid(c,.2,KIDS[(i*2+j+4)%4],{cheer:1,hop});c.restore()},'hall'])},9500);
  if(s.log&&!done){const z=s.log.at-D;if(z>near&&z<FAR)list.push([z,()=>{const q=P(0,z);c.globalAlpha=clamp((14500-z)/3000);stamp(c,T.hurdle,q[0],q[1],1.75*q[2]);c.globalAlpha=1},'hall'])}
  const RX=done?0:s.weave;
  s.trail.forEach(p=>{const z=p.g-D;if(z>near&&z<12000)list.push([z,()=>{const q=P(p.x,z),k=q[2],r=p.r*(1+1.6*p.a)*k;c.globalAlpha=.6*(1-p.a);oval(c,q[0],q[1]-(20+90*p.a)*k,r*1.25,r,T.dust);c.globalAlpha=1},'hall'])});
  if(!s.visit)list.push([s.Z,()=>{const q=P(RX,s.Z),k=q[2],vy=-off(s.Z);const low=done?1:1-.45*clamp(s.Y/(T.jump||JUMP).high);oval(c,q[0],q[1],(done?230:190)*k*low,40*k*low,'rgba(2,18,12,.45)');
    s.puffs.forEach(p=>{if(p.a<0)return;c.globalAlpha=.45*(1-p.a);for(const m of[-1,1])oval(c,q[0]+m*(90+90*p.a)*k,q[1]-(10+60*p.a)*k,(p.r+60*p.a)*k,(p.r+40*p.a)*k,T.dust)});c.globalAlpha=1;
    if(done){const b=calm?1:1+.014*sin(s.done*5),e=calm||s.ready?1:ease(clamp(s.done*4)),h=.95*1060*k;c.save();c.translate(q[0],q[1]);c.scale(lerp(.5,1,e)/Math.sqrt(b),lerp(.9,1,e)*b);drawSitting(c,h,!calm?sitting(s.done,s.ready,s.finished,s.left):s.ready?{}:{side:true,treats:true,bark:s.left<=1?1:0});c.restore();}
    else drawRemiBehind(c,s.dog,cam,{X:RX-vy,Z:s.Z,Y:s.Y},{walk:s.walk,turn:s.turn,t:s.t,lean:s.lean,shake:s.shake,wag:s.wag,bark:s.bark,yaw:s.yaw,still:s.still,tilt:s.tilt,way:s.move?s.move.side:1});
    if(done)return;
    const at=(X,Y)=>[q[0]+X*k,q[1]-Y*k];
    if(s.fly){const b=at(s.fly.X,s.fly.Y);(FLYERS[T.flyer]||butterfly)(c,b[0],b[1],k*1.7,s.fly.t)}
    if(s.shake)for(let i=0;i<9;i++){const u=wrap(s.t*1.9+i*.37),a=(i/9*200-190)*RAD,b=at(cos(a)*(190+330*u),520-sin(a)*(230+260*u)-260*u*u);c.globalAlpha=s.shake*(1-u);oval(c,b[0],b[1],11*k,11*k,'#cdb08a');c.globalAlpha=1}},'hall']);
  list.sort((a,b)=>b[0]-a[0]);
  // A school stands across the trail: first what shows beyond it, then the building, then whatever is in the hallway or in front.
  const school=schoolAhead(v),draw=keep=>list.forEach(q=>{if(keep(q))q[1]()});
  if(!school)draw(()=>true);
  else{
    const inside=()=>draw(q=>q[2]&&q[0]<=school.back&&(school.inside||q[0]>=school.front));
    if(school.inside){draw(q=>q[0]>school.back);hallway(v,school);inside()}
    else{schoolFront(v,school,inside);draw(q=>q[0]<school.front)}
  }
  if(done&&!s.ready&&!calm&&s.done<6)confetti();
}

// What she hops for in settings where a butterfly would be out of place.
const FLYERS={
  flake(c,x,y,k,t){c.save();c.translate(x,y);c.scale(k,k);c.rotate(t*1.3);for(const[col,w]of[['#2c5d8f',20],['#ffffff',10]])line(c,'M0 -56 V56 M-48 -28 L48 28 M-48 28 L48 -28 M-14 -48 L0 -34 L14 -48 M-14 48 L0 34 L14 48',col,w);c.restore()},
  star(c,x,y,k,t){c.save();c.translate(x,y);c.scale(k,k);c.rotate(.5*sin(t*3));fill(c,'M0 -62 L18 -22 L60 -18 L28 10 L38 52 L0 30 L-38 52 L-28 10 L-60 -18 L-18 -22 Z',INK);fill(c,'M0 -46 L13 -14 L44 -12 L20 8 L28 38 L0 22 L-28 38 L-20 8 L-44 -12 L-13 -14 Z','#fcd34d');oval(c,-10,-10,7,9,'#fff4cc');c.restore()}
};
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
// a paw now and then. In Squad Spots she starts with a high five. In the last few seconds we toss her two small treats, her
// tongue hangs out to the side, and when the timer finishes she barks once.
// TREAT.left is how many seconds are left when the toss starts. Then, how long after it the treats are in the air, she licks
// her lips and she is done. FINISH is how long she keeps her tongue out after the timer finishes.
const TREAT={left:5.2,fly:.75,lick:2.9,done:3.7},FINISH=2.8;
function sitting(t,waiting,finished,left=Infinity){
  if(finished&&t<FINISH)return{tilt:0,five:0,blink:0,tap:0,t,side:true,bark:hold(t-.05,.6,.13)};
  const u=waiting?(t+4)%12:t%11,five=waiting?hold(u-8.2,2.6,.35):left-TREAT.left>4.5-u?hold(u-1.1,3.4,.35):0; // no high five that the treats would cut short
  const tilt=waiting?hold(u-5,2.4,.4)-.5*five:hold(u-5.6,1.9,.4)-hold(u-8.1,1.9,.4)-.45*five;
  if(!waiting&&left<=TREAT.left){
    const b=TREAT.left-left;
    if(b<TREAT.done)return{tilt:.45*sin((b-TREAT.fly)*5)*hold(b-TREAT.fly-.2,TREAT.lick-TREAT.fly-.2),five:0,blink:0,tap:0,t,treat:b};
    return{tilt:0,five:0,blink:0,tap:0,t,side:true};
  }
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
  // In a still picture, two treats wait by her paws.
  if(o.treats){biscuit(c,-190,985,.5,-.2);biscuit(c,-60,992,.5,.25)}
  c.translate(0,330);c.rotate((o.tilt||0)*11*RAD);c.translate(0,-330);
  if(o.treat!==undefined){drawTreat(c,o.treat,layer);return}
  if(o.bark>.05){drawBark(c,o.bark,layer)}else if(o.side){layer(SIT.face);c.save();c.rotate(-2*RAD);sideTongue(c,o.t||0);c.restore()}else layer(SIT.head);
  if(o.blink){c.rotate(-2*RAD);for(const x of[-70,70]){c.save();c.translate(x+10,70);c.beginPath();c.ellipse(0,0,29,27,0,0,TAU);c.clip();c.fillStyle='#26343c';c.fillRect(-30,-29,60,58*o.blink);c.restore();if(o.blink>.7)line(c,`M${x-14} 82 Q${x+10} 96 ${x+34} 82`,INK,6)}}
}

const BISCUIT='M-52 -17 C-60 -48 -104 -46 -102 -14 C-124 -4 -116 34 -90 30 C-80 48 -54 38 -52 17 H52 C54 38 80 48 90 30 C116 34 124 -4 102 -14 C104 -46 60 -48 52 -17 Z';
// One big bark: her head comes up and her mouth opens wide.
function drawBark(c,k,layer){
  c.translate(0,-26*k);layer(SIT.plain);c.rotate(-2*RAD);
  c.save();c.translate(0,204);c.scale(1,lerp(.8,1.22,k));c.translate(0,-204);fill(c,FACE_MOUTH,'#2b1116');c.clip(path(FACE_MOUTH));oval(c,0,304,62,42,'#e27f9a');c.restore();
  for(const side of[-1,1]){c.save();c.scale(side,1);fill(c,TOOTH,'#fff');c.restore()}
}
function biscuit(c,x,y,k,a){c.save();c.translate(x,y);c.scale(k,k);c.rotate(a);line(c,BISCUIT,INK,20);fill(c,BISCUIT,'#e9b565');line(c,'M-78 -20 C-70 -26 -62 -22 -58 -8 H46','#f8dca4',9);c.restore()}
// She watches the two treats come, snaps them up, munches with her eyes shut and licks her lips. t is seconds since the toss.
function drawTreat(c,t,layer){
  const T=TREAT,fly=clamp(t/T.fly),flying=t<T.fly,licking=t>=T.lick,munching=!flying&&!licking;
  const m=t-T.fly,u=m*2.6,chew=munching&&m>.08?Math.abs(sin(u*Math.PI)):0,snap=flying?0:hold(m,.24,.1);
  const open=licking?.25:flying?1.05*ease(clamp(fly*1.6-.4)):.42*chew;
  c.translate(0,-14*(flying?ease(fly):0)+20*snap+8*chew);
  layer(SIT.plain);c.rotate(-2*RAD);
  // Her mouth, as open as it needs to be.
  if(open>.04){c.save();c.beginPath();c.rect(-140,196,280,140);c.clip();c.translate(0,204);c.scale(1,open);c.translate(0,-204);fill(c,FACE_MOUTH,'#2b1116');c.restore();
    if(open>.5)for(const side of[-1,1]){c.save();c.scale(side,1);fill(c,TOOTH,'#fff');c.restore()}}
  line(c,SMILE,'#2b1116',7);
  // Full cheeks, one side and then the other.
  if(chew){const side=Math.floor(u)%2?1:-1;c.globalAlpha=.55;oval(c,side*66,226,26+12*chew,22+12*chew,'#e39a5a');c.globalAlpha=1}
  if(munching||licking){const shut=licking?1-ease(clamp((t-T.lick-.5)/.3)):ease(clamp((m-.15)/.15));
    if(shut>.5)for(const x of[-70,70]){oval(c,x,70,29,27,'#26343c');line(c,x<0?'M-92 78 Q-70 52 -48 78':'M48 78 Q70 52 92 78','#e7f0f2',8)}}
  if(munching&&m>.05)for(let i=0;i<8;i++){const v=wrap(u*.5+i*.37),side=i%2?1:-1;c.globalAlpha=(1-v)*.95;oval(c,side*(30+90*v+12*(i%3)),262-60*v+240*v*v,11-4*v,9-3*v,i%3?'#f8dca4':'#e9b565')}
  c.globalAlpha=1;
  if(licking){const v=clamp((t-T.lick)/(T.done-T.lick)),x=lerp(-74,74,ease(v)),up=sin(v*Math.PI);const pts=[[x*.2,232,24],[x*.7,238-14*up,25],[x,216-34*up,19]];limb(c,pts,'#2b1116',6);limb(c,pts,'#f08ea6')}
  if(flying){const e=1-(1-fly)*(1-fly),y=lerp(1050,240,e)-330*sin(fly*Math.PI)*.8,k=lerp(1,.5,e);for(const side of[-1,1])biscuit(c,lerp(330,0,e)+side*lerp(95,34,e),y+side*14,k,side*(.5+fly*TAU))}
}
const SMILE='M-92 204 C-68 222 -32 214 -18 196 C-10 182 10 182 18 196 C32 214 68 222 92 204';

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
  const choose=()=>{const next=SETTINGS[options.getSetting()]||SETTINGS.trail;if(next!==setting){setting=next;S=fresh()}};
  // Her bark: heard when she barks on the run, and once when the Squad Spots timer finishes. The mute button turns off both.
  // A browser only allows sound on a page that has been tapped or clicked since it loaded; until then she barks without it.
  const sound=new Audio('./assets/remi-bark.mp3');sound.preload='auto';
  const paint=dt=>{
    if(!W)return;floor=options.getFloor();choose();const was=S.finished,quiet=!(S.bark>.05);follow(options.getTimer(),dt);
    if((S.finished&&!was||quiet&&S.bark>.05)&&onScreen&&!options.getMuted()){sound.currentTime=0;sound.play().catch(()=>{})}
    drawPicture();
  };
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
    if(S.ready&&waiting()&&sitting(S.done+gap/1000,true,S.finished).still&&rested)S.done+=Math.min(.1,gap/1000);
    else{paint(Math.min(.1,gap/1000));rested=S.ready&&sitting(S.done,true,S.finished).still}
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
const SIT={body:new Image(),lifted:new Image(),head:new Image(),face:new Image(),plain:new Image()};
const LIFTED_LEG=['M36 650','M112 640','M44 752','M84 806','M42 918','M74 918'];
const TONGUE=['M-50 252','M0 234','M-34 250'],LIPS=['M-92 204','M52 215'];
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
  const only=(all,head)=>{[...all.children].forEach(n=>{if(n!==head)n.remove()})};
  picture(SIT.head,only);
  const without=parts=>(all,head)=>{only(all,head);head.querySelectorAll('path').forEach(n=>{if(parts.some(d=>(n.getAttribute('d')||'').startsWith(d)))n.remove()})};
  picture(SIT.face,without(TONGUE));
  picture(SIT.plain,without([...TONGUE,...LIPS]));
}
window.RemiChase={create,settings:Object.keys(SETTINGS)};
})();
