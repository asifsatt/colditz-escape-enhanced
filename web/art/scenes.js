/* The story pictures, as small 3D sets with the figures of figures.js and the heads of faces.js. Used by make.js.
   Copyright (C) 2026 contributors. GNU GPL, version 3 or later.
   x to the right, y towards us, z up. Somebody is about 38 high. */
const fs=require('fs'),path=require('path'),{PORTRAIT,FACES}=require('./faces.js');
const nothing=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:nothing,apply:()=>nothing});
const{build,P}=new Function('gl','program','texture',fs.readFileSync(path.join(__dirname,'..','figures.js'),'utf8')+';return createFigures(gl,program,texture)')(nothing,()=>nothing,()=>nothing);
const f=x=>(+x).toFixed(3),v=a=>`vec3(${a.map(f).join()})`;
const PEOPLE={...FACES,
  pole:{hair:[.09,.07,.06],skin:[.8,.57,.43],jaw:[1,1,1],curl:0,tache:0,beard:.3,part:1,brow:1.1,smile:-.2},
  officer:{hair:[.16,.13,.1],skin:[.85,.62,.48],jaw:[1.12,1,1.1],curl:0,tache:0,beard:.1,part:1,brow:1.2,smile:-.7},
  guard:{hair:[.2,.15,.1],skin:[.78,.56,.43],jaw:[1,1.06,1.05],curl:0,tache:0,beard:.45,part:1,brow:1.2,smile:-.6},
  woman:{hair:[.72,.52,.26],skin:[.93,.7,.57],jaw:[.86,.96,.8],curl:0,tache:0,beard:0,part:1,brow:.6,smile:1.1}};
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error(a);return s.slice(i,j)};
const SRC=PORTRAIT(''),TOOLS=cut(SRC,'float D,Mt;','/* x to the right'),FACE=cut(SRC,'float face(','void scene('),
  HEAD=cut(SRC,'void scene(','/* shirt').replace('void scene(vec3 w)','void headscene(vec3 w)').replace('p=rot(w)','p=w').replace('if(beret.x>=0.)','if(beret.x>=5.)').replace('put(length(ey)-.135,2.)','put(length(ey)-.135,2.)').replace('float up=(q.y-.045','float up=(q.y+shut-.045')+'}',
  PAINT=cut(SRC,'if(m==1){','else if(m==5||m==6)');
/* One person: at, turned to yaw (in eighths, 2 is towards us), size s, a pose of figures.js */
function person(id,o){
  const p=P({yaw:2,...o.pose}),g=build(p,o.skirt||0),s=o.s||1,cloth=[],rest=[],hands=[];let lo=[1e3,1e3,1e3],hi=[-1e3,-1e3,-1e3];
  for(const[k,a,ra,b,rb]of g.list){for(const q of[a,b])q.forEach((x,i)=>{lo[i]=Math.min(lo[i],x-3.6);hi[i]=Math.max(hi[i],x+3.6)});
    if(k===3)hands.push([a,b]);else if(k===1||k===2)cloth.push([k,a,ra*(k===1?o.fat||1:1),b,rb*(k===1?o.fat||1:1)]);else if(k!==8&&k!==9)rest.push([k,a,ra,b,rb])}
  g.head.forEach((x,i)=>{lo[i]=Math.min(lo[i],x-5);hi[i]=Math.max(hi[i],x+5)});
  const c=lo.map((x,i)=>(x+hi[i])/2),r=Math.hypot(...lo.map((x,i)=>(hi[i]-x)/2));
  let t=`{vec3 b=(p-${v(o.at)})/${f(s)};vec3 e=abs(b-${v(c)})-${v(lo.map((x,i)=>(hi[i]-x)/2))};float far=length(max(e,0.));if(far>1.2)put(far*${f(s)},0.);else{float j=1e3,l=1e3,x=1e3;`;
  for(const[k,a,ra,d,rb]of cloth)t+=k===1?`j=sm(j,cp(b,${v(a)},${v(d)},${f(ra)},${f(rb)}),1.2);`:`l=sm(l,cp(b,${v(a)},${v(d)},${f(ra)},${f(rb)}),.5);`;
  t+=`float w=(noise(b*vec3(.42,.42,.8))-.5)*.36+(noise(b*vec3(.9,.9,1.7))-.5)*.13;put((j-w)*${f(.8*s)},${id*32+1}.);put((l-w)*${f(.8*s)},${id*32+2}.);`;
  for(const[k,a,ra,d,rb]of rest)t+=`put(cp(b,${v(a)},${v(d)},${f(ra)},${f(rb)})*${f(s)},${id*32+k}.);`;
  /* hands: a palm, four fingers and a thumb */
  hands.forEach(([a,b],i)=>{const h=(o.hands||[])[i]||{},sub=(x,y)=>x.map((q,n)=>q-y[n]),len=x=>Math.hypot(...x),unit=x=>x.map(q=>q/(len(x)||1)),add=(x,y,k)=>x.map((q,n)=>q+y[n]*k),dot=(x,y)=>x.reduce((q,z,n)=>q+z*y[n],0),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
    const d=unit(h.dir||sub(b,a));let n=h.palm||(Math.abs(d[2])<.8?[0,0,-1]:g.R.map(q=>q*(i?-1:1)));n=unit(add(n,d,-dot(n,d)));const side=cross(d,n),curl=h.curl===undefined?.75:h.curl;
    t+=`{vec3 q=b-${v(add(a,d,.9))};q=vec3(dot(q,${v(side)}),dot(q,${v(n)}),dot(q,${v(d)}));float y=el(q,vec3(0.,0.,.35),vec3(1.05,.5,1.25));`;
    for(let k=0;k<4;k++){const x=(k-1.5)*.52,L=[.95,1.1,1.05,.85][k],p0=[x,0,1.2],c1=curl*.8,p1=[x*1.05,Math.sin(c1)*L,1.2+Math.cos(c1)*L],c2=curl*2,p2=[x*1.08,p1[1]+Math.sin(c2)*L,p1[2]+Math.cos(c2)*L];t+=`y=sm(y,min(cp(q,${v(p0)},${v(p1)},.3,.27),cp(q,${v(p1)},${v(p2)},.27,.22)),.12);`}
    const sgn=(i?1:-1)*(h.flip?-1:1);t+=`y=sm(y,min(cp(q,vec3(${f(sgn*.75)},.15,-.1),vec3(${f(sgn*1.35)},.45,.8),.34,.29),cp(q,vec3(${f(sgn*1.35)},.45,.8),vec3(${f(sgn*(1.35-curl*.5))},${f(.5+curl*.4)},1.75),.28,.23)),.15);put(y*${f(s*.9)},${id*32+3}.);}`});
  /* the head */
  const F=PEOPLE[o.face],hat=o.hat||0;
  t+=`vec3 u=b-${v(g.head)};u=vec3(-dot(u,${v(g.R)}),dot(u,${v(g.hU)}),dot(u,${v(g.hF)}))/3.05;${o.tilt?`u.xy=mat2(${f(Math.cos(o.tilt))},${f(-Math.sin(o.tilt))},${f(Math.sin(o.tilt))},${f(Math.cos(o.tilt))})*u.xy;`:''}${o.look?`u.xz=mat2(${f(Math.cos(o.look))},${f(Math.sin(o.look))},${f(-Math.sin(o.look))},${f(Math.cos(o.look))})*u.xz;`:''}u.y+=.06;float hb=length(u-vec3(0.,-.1,0.))-${hat?2.05:1.75};if(hb>.25)put(max(hb,.05)*${f(3.05*s)},0.);else{float D0=D,M0=Mt;look(${id});headscene(u);if(u.y<-1.15)D=max(D,-u.y-1.15);${hat?`hat(u,${hat});`:''}float d=D*${f(2.7*s)},m=Mt;D=D0;Mt=M0;put(d,${id*32+10}.+m);}`;
  t+='}}';
  const n=o.hatCut?1:hat&&hat!==3?1:-1,look=`if(id==${id}){hair=${v(F.hair)};skin=${v(F.skin)};jaw=${v(F.jaw)};beret=vec3(${n}.,0.,0.);curl=${f(F.curl)};tache=${f(F.tache)};beard=${f(F.beard)};pipe=${f(o.pipe?1:0)};part=${f(F.part)};brow=${f(F.brow)};smile=${f(o.smile===undefined?F.smile:o.smile)};shut=${f(o.shut||0)};}`;
  const frame=`if(id==${id}){at=${v(o.at)};size=${f(s)};chest=${v(g.chest)};aF=${v(g.F)};aR=${v(g.R)};aU=${v(g.U)};coat=${v(o.coat)};legs=${v(o.legs||o.coat)};style=${o.style||0};}`;
  return{t,look,frame};
}
/* Hats, in the size of the head: 1 peaked cap, 2 steel helmet, 3 long hair, 4 cloth cap */
const HATS=`void hat(vec3 p,int h){
 if(h==1){vec3 q=p;q.yz=mat2(.985,.17,-.17,.985)*q.yz;put(max(length(q.xz/vec2(.86,.95))-1.,abs(q.y-.66)-.15)*.8,10.);float up=.16*q.z;put(el(q,vec3(0.,.98+up*.5,.02),vec3(1.2,.3,1.22)),11.);put(max(el(q,vec3(0.,.5,.72),vec3(.72,.1,.55)),.62-q.z),12.);put(cp(vec3(abs(q.x),q.yz),vec3(0.,.6,1.),vec3(.8,.62,.42),.035,.035),13.);put(el(q,vec3(0.,1.,1.16),vec3(.17,.13,.06)),13.);put(length(q-vec3(0.,.7,.95))-.08,13.);}
 if(h==2){vec3 q=p;float dome=el(q,vec3(0.,.42,-.06),vec3(1.02,.84,1.1));dome=max(dome,.36-q.y);float w=.36-q.y;float side=smoothstep(.75,.2,q.z);float skirt=max(abs(length(q.xz/vec2(1.,1.08))-1.-.32*max(w,0.))-.045,max(q.y-.4,-(q.y-.18+.42*side)));put(min(dome,skirt)*.75,14.);put(cp(vec3(abs(q.x),q.yz),vec3(.86,.2,.1),vec3(.3,-.98,.42),.035,.035),12.);}
 if(h==3){vec3 q=p;float n=.06*sin(q.y*9.+3.*sin(q.x*4.+q.z*3.))+.05*(noise(q*vec3(16.,3.,16.))-.5);float d=el(q,vec3(0.,.42,-.18),vec3(.98,.86,.98));d=sm(d,el(vec3(abs(q.x),q.yz),vec3(.66,-.35,-.25),vec3(.38,.85,.5)),.25);d=sm(d,el(q,vec3(0.,-.55,-.62),vec3(.8,.95,.42)),.3);d-=n;d=max(d,-el(q,vec3(0.,-.12,.95),vec3(.6,.72,.8)));put(d*.65,3.);}
 if(h==4){put(el(p,vec3(0.,.8,-.05),vec3(1.05,.32,1.1)),11.);put(max(el(p,vec3(0.,.66,.75),vec3(.7,.09,.5)),.4-p.z),11.);}
}`;
/* What the cloth, the hats and the things of the sets look like */
const COLOURS=`
vec3 at,chest,aF,aR,aU,coat,legs;float size;int style;
vec3 cloth(int id,int k,vec3 p,vec3 N,out float g){frame(id);vec3 q=(p-at)/size,l=q-chest;vec3 b=vec3(dot(l,aR),dot(l,aF),dot(l,aU));g=.05;
 float weave=.94+.1*noise(q*9.)+.05*sin(q.x*26.)*sin(q.z*26.),fold=noise(q*vec3(.55,.55,.9))+.5*noise(q*1.5);vec3 c=coat*(.8+.24*fold)*weave;
 if(k==1){float fr=smoothstep(.2,.5,dot(N,aF)),body=step(abs(b.x),4.4);
  if(style==1){c=vec3(.84,.8,.71)*(.78+.26*fold)*weave;c*=1.-.4*fr*smoothstep(.14,.05,abs(b.x))*step(1.,b.z);}      /* a collarless shirt */
  else if(style==2){float lap=step(abs(b.x),.25+max(0.,b.z+1.)*.42)*step(-1.,b.z);c=mix(c,vec3(.8,.77,.7),fr*lap);if(abs(b.x)<.42&&b.z>-1.)c=mix(c,vec3(.12,.1,.1),fr);c*=1.-.5*fr*step(abs(abs(b.x)-(.45+max(0.,b.z+1.)*.42)),.1);}   /* jacket, shirt and tie */
  else{c*=1.-.45*fr*body*smoothstep(.16,.06,abs(b.x))*step(b.z,3.6);vec2 n=vec2(b.x-.4,mod(b.z+20.,1.9)-.95);float bt=smoothstep(.27,.2,length(n))*step(b.z,3.2)*step(-6.4,b.z);c=mix(c,style==3?vec3(.8,.76,.62):coat*.4,fr*bt);
   vec2 pk=abs(vec2(abs(b.x)-2.35,b.z-.7))-vec2(1.2,1.2);float d=max(pk.x,pk.y);c*=1.-.45*fr*smoothstep(.12,.03,abs(d));c*=1.-.35*fr*step(d,0.)*smoothstep(.12,.03,abs(b.z-1.2));
   float belt=body*smoothstep(.72,.62,abs(b.z+7.1));c=mix(c,vec3(.17,.1,.05),belt);g+=.3*belt;c=mix(c,vec3(.75,.68,.5),belt*fr*step(max(abs(b.x)-.8,abs(b.z+7.1)-.6),0.));
   float col=smoothstep(3.75,3.95,b.z)*step(b.z,5.4)*fr*step(.2,abs(b.x))*step(abs(b.x),2.1);c=mix(c,style==3?coat*.45:coat*1.3,col);
   if(style==3){vec2 e=vec2(abs(b.x-2.35),b.z-2.7);if(e.x<1.3&&abs(e.y-.1*e.x)<.2||length(e)<.35)c=mix(c,vec3(.8),fr);vec2 m=abs(b.xz-vec2(0.,3.35));if(min(m.x,m.y)<.16&&max(m.x,m.y)<.5)c=mix(c,vec3(.75),fr);}}}
 else if(k==2)c=legs*(.8+.24*fold)*weave;else if(k==4){c=vec3(.07,.06,.055);g=.6;}else if(k==7){c=vec3(.15,.09,.05);g=.5;}
 return c;}
vec3 hatty(int m,vec3 p,out float g){g=.05;if(m==10)return coat*.35;if(m==11)return coat*(.9+.15*noise(p*3.));if(m==12){g=.8;return vec3(.03);}if(m==13){g=.8;return vec3(.8,.76,.66);}g=.35;return vec3(.27,.29,.28)*(.88+.2*noise(p*1.3));}`;
/* Where a hand is: 0 is on the right when somebody looks at us */
function hand(o,i,k=1.6){const g=build(P({yaw:2,...o.pose}),0),a=g.list.filter(q=>q[0]===3)[i],s=o.s||1;return a[1].map((x,n)=>o.at[n]+s*(x+(a[3][n]-x)*k))}
module.exports={person,hand,TOOLS,FACE,HEAD,PAINT,HATS,COLOURS,f,v,P,PEOPLE};
