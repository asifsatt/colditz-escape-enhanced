/* Colditz Escape Enhanced: the people of the Remake graphics.
   Copyright (C) 2026 contributors. GNU GPL, version 3 or later. Put into the page by web/build.py.

   The original has a small picture for each step of each movement in each direction. Here, each of those pictures stands for a
   pose of a jointed figure, which is drawn in 3D from the castle's point of view. In between two pictures the joints move on.
   Every pose is drawn once, on a texture that is kept for as long as there is room. */
function createFigures(gl,program,texture){
const MAX=34,STEPS=6,KEEP=130;
/* The parts: 1 jacket, 2 trousers, 3 hands, 4 boots, 5 head, 6 cap, 7 rifle, 8 neck, 9 armband. Lengths are castle pixels. */
const DRAW=`#version 300 es
precision highp float;precision highp int;
uniform vec4 A[${MAX}],B[${MAX}];uniform int kind[${MAX}],n;uniform vec4 frame;uniform float px;uniform vec3 F,R,U,chest,hF,hR,hU,head,coat,legs,hair,skin;uniform int guard;uniform float cut,shut;
out vec4 color;
const vec3 V=vec3(0.,-.866,-.5);
float part(int i,vec3 p){vec3 a=A[i].xyz,b=B[i].xyz-a,q=p-a;float h=clamp(dot(q,b)/max(dot(b,b),1e-4),0.,1.);return length(q-b*h)-mix(A[i].w,B[i].w,h);}
float skull(vec3 p){vec3 q=p-head;vec3 l=vec3(dot(q,hR),dot(q,hF),dot(q,hU));
 float d=(length(l/vec3(2.35,2.65,3.05))-1.)*2.35;                                            /* skull */
 d=min(d,length((l-vec3(0.,.75,-1.55))/vec3(1.65,1.75,1.5))*1.5-1.5);                            /* jaw */
 d=min(d,length(l-vec3(0.,2.55,-.35))-.52);d=min(d,length(vec3(abs(l.x)-2.35,l.y+.1,l.z+.35)*vec3(1.6,1.,.8))-.62);   /* nose, ears */
 return d;}
float cap(vec3 p){vec3 q=p-head;vec3 l=vec3(dot(q,hR),dot(q,hF),dot(q,hU));
 if(guard==0){                                                                            /* hair */
  float d=(length((l-vec3(0.,-.35,.55))/vec3(2.62,2.75,2.95))-1.)*2.6;return max(d,max(l.y-1.55+max(0.,1.7-l.z)*1.15,-(l.z+2.1)));}
 float top=max(length((l-vec3(0.,.1,2.35)).xy)-3.15-.25*l.z*.3,abs(l.z-2.45)-.72)-.25,band=max(length(l.xy)-2.62,abs(l.z-1.35)-.62)-.12;
 float peak=max(max(length(l.xy-vec2(0.,1.35))-2.45,abs(l.z-1.-.22*(2.-l.y))-.13),1.5-l.y);return min(min(top,band),peak);}
/* Distance, and the nearest part */
float near(vec3 p,out int m){float d=1e3,cloth=1e3,quilt=1e3,c=1e3;m=0;
 for(int i=0;i<n;i++){float e=part(i,p);int k=kind[i];
  if(k==1){float h=clamp(.5+.5*(cloth-e)/1.1,0.,1.);cloth=mix(cloth,e,h)-1.1*h*(1.-h);}
  else if(k==10){float h=clamp(.5+.5*(quilt-e)/2.6,0.,1.);quilt=mix(quilt,e,h)-2.6*h*(1.-h);}
  else if(e<d){d=e;m=k;}}
 if(quilt<d){d=quilt;m=10;}
 if(cloth<d){d=cloth;m=1;}
 c=skull(p);if(c<d){d=c;m=5;}c=cap(p);if(c<d){d=c;m=6;}return max(d,cut-p.z);}
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);}
float line(float x,float w){return 1.-smoothstep(w,w+px,abs(x));}
void main(){
 vec2 s=vec2(frame.x+gl_FragCoord.x*px,frame.y+gl_FragCoord.y*px);
 vec3 o=vec3(s.x,-s.y*.5,s.y*.866)-V*45.,p=o,best=o;float t=0.,least=1e3;int m,hit=0;
 for(int i=0;i<44;i++){p=o+V*t;float d=near(p,m);if(d<least){least=d;best=p;}if(d<.02){hit=1;break;}t+=d*.92;if(t>90.)break;}
 float cover=1.-smoothstep(0.,px*1.1,least);if(cover<=0.){color=vec4(0.);return;}
 p=best;near(p,m);int q;vec2 e=vec2(.09,-.09);
 vec3 N=normalize(e.xyy*near(p+e.xyy,q)+e.yyx*near(p+e.yyx,q)+e.yxy*near(p+e.yxy,q)+e.xxx*near(p+e.xxx,q));
 vec3 c=coat,l=p-chest;vec3 b=vec3(dot(l,R),dot(l,F),dot(l,U));float shiny=0.;
 /* folds */
 float fold=noise(p*vec3(.55,.55,.9))+.5*noise(p*1.5);
 if(m==1){
  float front=step(.35,dot(N,F)),back=step(.35,-dot(N,F)),body=step(abs(b.x),4.3);
  c*=.84+.22*fold;
  c*=1.-.4*front*body*line(b.x,.07)*step(b.z,3.6);                                                            /* front seam */
  vec2 btn=vec2(b.x-.45,mod(b.z+20.,1.9)-.95);c=mix(c,guard==1?vec3(.75,.72,.6):coat*.45,front*step(b.z,3.2)*step(-6.5,b.z)*(1.-smoothstep(.2,.2+px,length(btn))));
  vec2 pk=abs(vec2(abs(b.x)-2.35,b.z-.9))-vec2(1.15,1.1);float pd=max(pk.x,pk.y);
  c*=1.-.38*front*line(pd,.06);c*=1.-.3*front*step(pd,0.)*line(b.z-1.35,.06);                                 /* pockets */
  c*=1.-.25*back*body*line(b.z-2.9,.06);
  float belt=body*(1.-smoothstep(.62,.62+px,abs(b.z+7.1)));c=mix(c,vec3(.2,.105,.045)*(1.+.3*fold),belt);shiny=.35*belt;
  vec2 bk=abs(vec2(b.x,b.z+7.1))-vec2(.8,.6);float kd=max(bk.x,bk.y);c=mix(c,vec3(.78,.66,.36),front*belt*step(-.28,kd)*step(kd,0.));
  c=mix(c,coat*1.35,body*smoothstep(3.7,3.9,b.z)*step(b.z,5.2)*front*step(.25,abs(b.x))*step(abs(b.x),1.9));  /* collar */
 }else if(m==2){c=legs*(.84+.24*fold);}
 else if(m==3||m==8){c=skin*(.95+.1*fold);}
 else if(m==4){c=vec3(.085,.07,.06);shiny=.8;}
 else if(m==7){c=mix(vec3(.23,.12,.055),vec3(.1),step(.5,noise(p*.4)));shiny=.7;}
 else if(m==10){c=vec3(.25,.31,.16)*(.8+.3*fold);}
 else if(m==9){c=vec3(.62,.07,.06)*(.9+.15*fold);}
 else{vec3 w=p-head;vec3 h=vec3(dot(w,hR),dot(w,hF),dot(w,hU));
  if(m==5){c=skin;float f=step(.6,h.y);vec2 u=vec2(abs(h.x)-.98,h.z-.05);
   c=mix(c,skin*vec3(1.1,.72,.62),.35*f*(1.-smoothstep(.2,1.,length(vec2(abs(h.x)-1.4,h.z+1.)))));
   c*=1.-.28*f*(1.-smoothstep(.45,.95,length(u*vec2(.9,1.3))));                                                       /* eye sockets */
   if(shut>.5)c=mix(c,skin*.35,f*(1.-smoothstep(0.,px,abs(u.y+.12-.25*u.x*u.x)-.07))*step(abs(u.x),.55));else{
   c=mix(c,vec3(.93,.9,.85),f*(1.-smoothstep(.0,px,length(u*vec2(1.,1.7))-.5)));c=mix(c,vec3(.06,.05,.05),f*(1.-smoothstep(0.,px,length(u*vec2(1.,.85))-.27)));}
   c=mix(c,hair*.8,f*(1.-smoothstep(0.,px,abs(u.y-.78+.12*u.x*u.x)-.1))*step(abs(u.x),.62)*.8);                       /* brow */
   c=mix(c,skin*vec3(.62,.38,.35),f*(1.-smoothstep(0.,px,abs(h.z+1.75)-.08))*step(abs(h.x),.7)*.8);                          /* mouth */
   c=mix(c,hair,.13*f*smoothstep(-1.,-1.6,h.z));}
  else if(guard==0){c=hair*(.7+.55*noise(vec3(h.x*3.2,h.y*.7,h.z*.9)));shiny=.35;}
  else{c=coat*1.05*(.92+.14*fold);float peak=step(h.z,1.62)*step(1.6,h.y)*step(2.7,length(h.xy));c=mix(c,vec3(.05),peak);shiny=.7*peak;
   c=mix(c,coat*.45,(1.-peak)*step(h.z,1.8)*step(.6,h.z));
   c=mix(c,vec3(.86,.84,.78),step(1.5,h.y)*(1.-smoothstep(.36,.36+px,length(vec2(h.x,h.z-2.6)))));}
 }
 vec3 K=normalize(vec3(-.55,.55,.72)),H=normalize(K-V);
 float k=max(dot(N,K),0.),sky=.5+.5*N.z,ao=clamp(.35+near(p+N*1.3,q)/1.9,0.,1.)*clamp(.55+near(p+N*.5,q)*.95,0.,1.);
 float rim=pow(1.-max(dot(N,-V),0.),3.);
 /* the head and the arms keep the light off what is below */
 float sh=1.,u=.7;for(int i=0;i<7;i++){float d=near(p+N*.15+K*u,q);sh=min(sh,5.*d/u);u+=clamp(d,.35,1.8);}sh=clamp(sh,0.,1.);
 c*=(vec3(1.18,1.08,.94)*k*(.35+.65*sh)+vec3(.36,.4,.47)*sky)*(.45+.55*ao)+.1;
 c+=shiny*pow(max(dot(N,H),0.),26.)*.55*sh+vec3(.5,.55,.65)*rim*.1*sky;
 color=vec4(pow(clamp(c,0.,1.),vec3(.92))*cover,cover);}`;
const FULL=`#version 300 es
void main(){vec2 u=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));gl_Position=vec4(u*2.-1.,0.,1.);}`;
const draw=program(FULL,DRAW),target=gl.createFramebuffer(),done=new Map;

/* ---- Poses ----
   Angles are in the plane the figure looks along, from straight down (0), positive to the front. lean and nod are from upright.
   hip: height of the hips. x, y: where that is in the original's picture, from the middle of the feet. out: how far the arms are off the body. */
const D=Math.PI/4,P=(o)=>({cut:-99,blanket:0,yaw:2,hip:18.6,lean:.03,nod:0,thigh:[0,0],shin:[0,0],arm:[-.04,-.04],fore:[.14,.14],out:.2,in:0,x:0,y:0,gun:0,...o});
const table=new Map;
const swing=(a,s)=>s>0?[a,-a]:[-a,a];
function strides(first,guard,run){for(let d=0;d<8;d++)for(let f=0;f<3;f++){
  const s=f===1?0:f?-1:1;let p;
  if(run)p=s?{hip:17.6,lean:.22,thigh:s>0?[.85,-.5]:[-.5,.85],shin:s>0?[.25,-1.25]:[-1.25,.25],arm:s>0?[-.75,.55]:[.55,-.75],fore:s>0?[.55,1.75]:[1.75,.55]}
    :{hip:18.4,lean:.15,thigh:[.12,.05],shin:[0,-.25],arm:[-.15,-.1],fore:[1.15,1.15]};
  else p=s?{hip:18.1,lean:.05,thigh:s>0?[.44,-.32]:[-.32,.44],shin:s>0?[.3,-.62]:[-.62,.3],arm:s>0?[-.4,.36]:[.36,-.4],fore:s>0?[-.12,.72]:[.72,-.12]}:{};
  if(guard)p.gun=run?2:1;if(guard&&run){p.arm=[.35,.1];p.fore=[1.25,1.35];p.in=.55}
  table.set(first+3*d+f,{guard,p:P({yaw:d,...p})})}}
strides(0,0,0);strides(31,0,1);strides(55,1,0);strides(87,1,1);
[6,7,0,1,2,3,4,5].forEach((d,i)=>table.set(79+i,{guard:1,p:P({yaw:d,thigh:[.16,-.2],shin:[.1,-.25],hip:18.2,arm:[1.25,.95],fore:[1.6,1.75],in:.75,gun:3})}));
for(const[a,g,b,c]of[[25,0,27,28],[205,1,29,30]]){
  table.set(a,{guard:g,p:P({yaw:2,hip:12.5,lean:.3,nod:.15,thigh:[1.05,.55],shin:[-.35,-1.1],arm:[.45,.4],fore:[.95,.9],in:.2,gun:g})});
  table.set(a+1,{guard:g,p:P({yaw:2,hip:8.5,lean:.55,nod:.3,thigh:[1.5,.55],shin:[-.15,-1.5],arm:[.6,.5],fore:[.9,.75],in:.2,gun:g})});
  for(const s of[b,c])table.set(s,{guard:s>28?1:0,p:P({yaw:6,hip:12,lean:s===b?.35:.25,thigh:[1.05,.4],shin:[-.3,-1.2],arm:[.6,s===b?1.1:.3],fore:[1,s===b?1.5:.8],gun:s>28?1:0})});}
for(const[a,g]of[[169,0],[173,1]]){
  table.set(a,{guard:g,p:P({yaw:1,hip:14.5,lean:.35,nod:.3,thigh:[.75,.3],shin:[-.4,-.7],arm:[.5,.4],fore:[1.7,1.6],in:.7})});
  table.set(a+1,{guard:g,p:P({yaw:1,hip:9.5,lean:.3,nod:.35,thigh:[1.45,1],shin:[-.2,-.7],arm:[.45,.4],fore:[1.6,1.5],in:.7})});
  table.set(a+2,{guard:g,p:P({yaw:.6,hip:5.5,lean:-.65,nod:-.2,thigh:[1.35,1.05],shin:[.75,.25],arm:[-.8,-.3],fore:[-.5,.4],out:.4})});
  table.set(a+3,{guard:g,p:P({yaw:.6,hip:2.8,lean:-1.42,nod:-.1,thigh:[1.5,1.35],shin:[1.35,.9],arm:[-1,-.4],fore:[-1.2,.1],out:.9})});}
for(const[a,g]of[[181,0],[193,1]])[3,1,7,5].forEach((d,k)=>{for(let f=0;f<3;f++){const s=f-1;
  table.set(a+3*k+f,{guard:g,p:P({yaw:d,hip:8.4,lean:1.32,nod:-1,thigh:[.42*s+.08,-.42*s+.08],shin:[-1.5,-1.5],arm:[.2-.5*s,.2+.5*s],fore:[.5-.35*s,.5+.35*s],out:.16})})}});

/* Out of a tunnel: only the top of the head is above the ground */
table.set(24,{guard:0,p:P({yaw:2,hip:-14.6,lean:.1,cut:0})});
/* In bed, under the blanket */
table.set(208,{guard:0,p:P({yaw:1,hip:2.2,lean:-1.55,nod:.2,thigh:[1.5,1.5],shin:[1.5,1.5],arm:[1.56,1.56],fore:[1.7,1.7],out:0,in:.5,blanket:1,x:8.6,y:2.6})});
const mix=(a,b,t)=>a+(b-a)*t;
function between(a,b,t){
  if(t<=0)return a;if(t>=1)return b;const o={gun:t<.5?a.gun:b.gun,cut:Math.max(a.cut,b.cut),blanket:b.blanket};
  for(const k in a){if(k in o)continue;if(k==='yaw'){let d=(b.yaw-a.yaw)%8;if(d>4)d-=8;if(d<-4)d+=8;o.yaw=a.yaw+d*t}
    else o[k]=Array.isArray(a[k])?a[k].map((v,i)=>mix(v,b[k][i],t)):mix(a[k],b[k],t)}
  return o;
}
const add=(a,...bs)=>bs.reduce((r,[v,k])=>[r[0]+v[0]*k,r[1]+v[1]*k,r[2]+v[2]*k],a);
/* The joints of a pose, as a list of parts */
function build(p,guard){
  const y=p.yaw*D,F=[Math.cos(y),Math.sin(y),0],R=[-Math.sin(y),Math.cos(y),0],Z=[0,0,1],list=[];
  const dir=a=>add([0,0,0],[F,Math.sin(a)],[Z,-Math.cos(a)]);
  const U=add([0,0,0],[F,Math.sin(p.lean)],[Z,Math.cos(p.lean)]),B=add([0,0,0],[F,Math.cos(p.lean)],[Z,-Math.sin(p.lean)]);
  const put=(k,a,ra,b,rb)=>list.push([k,a,ra,b,rb]);
  const hips=[0,0,p.hip],chest=add(hips,[U,8.4]),shoulders=add(hips,[U,11.4]);
  put(1,add(hips,[R,-1.5],[U,.4]),2.5,add(hips,[R,1.5],[U,.4]),2.5);
  put(1,add(chest,[R,-1.9]),2.75,add(chest,[R,1.9]),2.75);put(1,add(hips,[U,1]),2.95,add(chest,[U,-1]),3.15);
  put(1,add(shoulders,[R,-3]),1.55,add(shoulders,[R,3]),1.55);
  const skirt=guard?2.6:1;
  for(const i of[0,1]){const s=i?1:-1,h=add(hips,[R,1.75*s]),knee=add(h,[dir(p.thigh[i]),8.6]),foot=add(knee,[dir(p.shin[i]),8.2]);
    put(1,add(h,[U,.6]),2.45,add(h,[dir(p.thigh[i]),skirt],[R,.25*s]),guard?2.75:2.45);
    put(2,h,2.35,knee,1.8);put(2,knee,1.8,add(knee,[dir(p.shin[i]),5]),1.55);
    /* boots: the foot is square to the shin, but flat when that is about upright */
    const a=p.shin[i],flat=Math.max(-1.5,Math.min(.35,a*(Math.abs(a)<.35?.2:.85))),toe=add([0,0,0],[F,Math.cos(flat)],[Z,Math.sin(flat)]);
    put(4,add(knee,[dir(a),4.6]),1.68,add(foot,[dir(a),-.6]),1.4);put(4,add(foot,[toe,-.5]),1.32,add(foot,[toe,3.1],[R,.45*s]),1.12);
    const sh=add(shoulders,[R,4.35*s],[U,-.35]),spread=Math.max(-.3,p.out),up=dir(p.arm[i]),fo=dir(p.fore[i]);
    const elbow=add(sh,[up,6.3],[R,s*spread*4]),wrist=add(elbow,[fo,5.4],[R,-s*(p.in*5+spread*1.5)]);
    put(1,sh,1.75,elbow,1.5);put(1,elbow,1.5,wrist,1.25);put(3,add(wrist,[fo,.55]),1.12,add(wrist,[fo,1.55]),.95);
    if(guard&&s<0){const m1=add(sh,[up,2.2],[R,s*spread*1.4]),m2=add(sh,[up,3.8],[R,s*spread*2.4]);put(9,m1,1.86,m2,1.8)}
    if(i)list.right=wrist;else list.left=wrist}
  if(p.gun===1)put(7,add(chest,[R,2.6],[B,-3.7],[U,-9]),.55,add(chest,[R,3.4],[B,-3.5],[U,2]),.5),put(7,add(chest,[R,3.4],[B,-3.5],[U,2]),.32,add(chest,[R,3.8],[B,-3.4],[U,8.5]),.26);
  if(p.gun>1){const a=list.right,b=list.left,v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...v)||1,w=p.gun===3?F:v.map(x=>x/l),z=p.gun===3?.02:0;
    put(7,add(a,[w,-4.5],[Z,z-.6]),.8,add(a,[w,4]),.55);put(7,add(a,[w,4]),.4,add(a,[w,12]),.27)}
  if(p.blanket)for(const s of[-2.6,0,2.6])put(10,add(hips,[U,9.5],[R,s*1.35],[Z,.7]),3.4,add(hips,[U,-17],[R,s],[Z,-.3]),2.5);
  const nod=p.nod+p.lean,hU=add([0,0,0],[F,Math.sin(nod)],[Z,Math.cos(nod)]),hF=add([0,0,0],[F,Math.cos(nod)],[Z,-Math.sin(nod)]);
  const neck=add(shoulders,[U,1.2]),head=add(neck,[hU,3.7],[hF,.45]);put(8,add(shoulders,[U,-.3]),1.35,add(neck,[hU,1.6]),1.25);
  return{list,F:B,R,U,chest,hF,hU,head};
}
/* What a figure covers, seen from the castle's point of view: x, and up, which is height and away */
function extent(f){
  let x0=1e3,x1=-1e3,y0=1e3,y1=-1e3;const grow=(c,r)=>{const u=c[2]*.866-c[1]*.5;x0=Math.min(x0,c[0]-r);x1=Math.max(x1,c[0]+r);y0=Math.min(y0,u-r);y1=Math.max(y1,u+r)};
  for(const[,c,r,d,s]of f.list){grow(c,r);grow(d,s)}grow(f.head,4.6);return[x0,x1,y0,y1];
}
/* Who crawls or falls has to be where the original's picture is: its middle (from where the feet would be), and its lowest point */
function fit(ids,like,middle){const[x0,x1,y0]=extent(build(table.get(like).p,0));for(const i of ids)Object.assign(table.get(i).p,{x:middle-(x0+x1)/2,y:3.5+y0})}
for(const a of[181,184,187,190,193,196,199,202])fit([a,a+1,a+2],a+1,8);for(const a of[171,172,175,176])fit([a],a,-9);
/* Everybody looks a little different */
const HAIR=[[.42,.16,.06],[.075,.055,.045],[.16,.09,.045],[.11,.08,.07],[.3,.2,.1],[.05,.05,.055]],SKIN=[[.92,.67,.52],[.85,.6,.44],[.8,.55,.4],[.88,.63,.47]];
let clock=0;
/* {t: texture, x,y,w,h: where it goes from the feet, in castle pixels}, or null when there is no such pose */
function get(from,to,m,who,detail){
  const b=table.get(to);if(!b)return null;let a=table.get(from);if(!a||a.guard!==b.guard)a=b;
  const q=a===b?STEPS:Math.round(m*STEPS),look=who>4?4+who%2:who-1,key=[a===b?to:q>=STEPS?to:from,q>=STEPS?to:q<=0?from:to,q%STEPS,look,who%4,detail].join();
  let o=done.get(key);if(o){o.used=++clock;return o}
  const p=between(a.p,b.p,q/STEPS),f=build(p,b.guard);
  let[x0,x1,y0,y1]=extent(f);x0=Math.floor(x0-1);y0=Math.floor(y0-1);if(p.cut>-9)y0=Math.max(y0,Math.floor(p.cut*.866)-3);const w=Math.ceil(x1+1)-x0,h=Math.ceil(y1+1)-y0,W=w*detail,H=h*detail;
  const A=new Float32Array(4*MAX),B=new Float32Array(4*MAX),kind=new Int32Array(MAX);f.list.forEach(([k,c,r,d,s],i)=>{A.set([...c,r],4*i);B.set([...d,s],4*i);kind[i]=k});
  const t=texture(gl.LINEAR,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  const blend=gl.isEnabled(gl.BLEND),view=gl.getParameter(gl.VIEWPORT),u=draw.u;gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,W,H);gl.useProgram(draw.p);
  gl.uniform4fv(u.A,A);gl.uniform4fv(u.B,B);gl.uniform1iv(u.kind,kind);gl.uniform1i(u.n,f.list.length);gl.uniform4f(u.frame,x0,y0,0,0);gl.uniform1f(u.px,1/detail);gl.uniform1f(u.cut,p.cut);gl.uniform1f(u.shut,p.blanket);gl.uniform1i(u.guard,b.guard);
  for(const k of['F','R','U','chest','hF','hU','head'])gl.uniform3fv(u[k],f[k]);gl.uniform3fv(u.hR,f.R);
  gl.uniform3fv(u.coat,b.guard?[.2,.29,.47]:[.36,.38,.17]);gl.uniform3fv(u.legs,b.guard?[.16,.22,.36]:[.3,.31,.145]);gl.uniform3fv(u.hair,HAIR[look]);gl.uniform3fv(u.skin,SKIN[who%4]);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(...view);if(blend)gl.enable(gl.BLEND);
  if(done.size>=KEEP){let old=null;for(const[k,v]of done)if(!old||v.used<old[1].used)old=[k,v];gl.deleteTexture(old[1].t);done.delete(old[0])}
  o={t,x:x0+p.x,y:p.y-(y0+h),w,h,used:++clock};done.set(key,o);return o;
}
return{get,build,P};
}
