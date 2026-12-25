/* Items and staircases, as 3D models for make.js. Part of models.js: see there for the coordinates.
   Copyright (C) 2026 contributors. GNU GPL, version 3 or later. */
/* Items have their own coordinates, in true units: x along the item (-13 to 13), y across, z away from what it lies on */
const ITEMLIB=`
vec3 Q;
float ib(vec3 q,vec3 c,vec3 h,float r){vec3 d=abs(q-c)-h+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
float ic(vec3 q,vec3 a,vec3 b,float r,float s){vec3 e=b-a,w=q-a;float h=clamp(dot(w,e)/dot(e,e),0.,1.);return length(w-e*h)-mix(r,s,h);}
float it(vec3 q,vec3 c,float R,float r){q-=c;return length(vec2(length(q.xy)-R,q.z))-r;}
float iz(vec3 q,vec3 c,float r,float h){q-=c;vec2 d=vec2(length(q.xy)-r,abs(q.z)-h)+.15;return length(max(d,0.))+min(max(d.x,d.y),0.)-.15;}
float ie(vec3 q,vec3 c,vec3 r){q=(q-c)/r;float k=length(q);return k*(k-1.)/max(length(q/r),1e-3);}
vec2 rot(vec2 v,float t){return vec2(cos(t)*v.x+sin(t)*v.y,-sin(t)*v.x+cos(t)*v.y);}
`;
const I={
  lockpick:`I(ic(q,vec3(-11.,-2.6,0.),vec3(6.,4.4,0.),.8,.6),32.);I(ic(q,vec3(6.,4.4,0.),vec3(8.4,2.9,0.),.6,.5),32.);I(ib(q-vec3(0.,0.,0.),vec3(-8.6,-1.6,0.),vec3(2.6,1.3,.5),.4),32.);I(ic(q,vec3(-9.,-4.8,0.),vec3(10.,-4.8,0.),.7,.7),32.);I(ic(q,vec3(10.,-4.8,0.),vec3(10.,-.4,0.),.7,.6),32.);`,
  key1:`I(it(q,vec3(-8.2,0.,0.),3.7,1.),32.);I(ic(q,vec3(-4.4,0.,0.),vec3(11.6,0.,0.),1.,.95),32.);I(ic(q,vec3(-3.4,-1.,0.),vec3(-3.4,1.,0.),1.,1.),32.);I(ib(q,vec3(9.8,-2.8,0.),vec3(1.,2.6,.5),.2),32.);I(ib(q,vec3(6.6,-2.4,0.),vec3(1.,2.1,.5),.2),32.);I(ib(q,vec3(8.2,-3.9,0.),vec3(1.6,.5,.5),.2),32.);`,
  key2:`I(it(q,vec3(-10.6,0.,0.),2.1,.85),8.);I(it(q,vec3(-7.4,2.4,0.),2.1,.85),8.);I(it(q,vec3(-7.4,-2.4,0.),2.1,.85),8.);I(ic(q,vec3(-5.6,0.,0.),vec3(12.,0.,0.),1.05,.9),8.);I(ic(q,vec3(-3.6,-.9,0.),vec3(-3.6,.9,0.),1.1,1.1),8.);I(ic(q,vec3(-1.4,-.6,0.),vec3(-1.4,.6,0.),1.,1.),8.);for(int i=0;i<3;i++)I(ib(q,vec3(6.2+2.3*float(i),-2.2-.4*mod(float(i),2.),0.),vec3(.75,2.1,.5),.2),8.);`,
  shovel:`{vec3 w=q;w.z-=.05*w.y*w.y-.25;float t=clamp((-7.-w.x)/6.,0.,1.);I(ib(w,vec3(-9.,0.,0.),vec3(4.2,3.7-1.7*t*t,.32),.3)*.8,32.);}I(ic(q,vec3(-8.6,0.,.5),vec3(-3.,0.,.4),.6,1.),32.);I(ic(q,vec3(-3.4,0.,.4),vec3(10.8,0.,.4),.85,.8),1.1);I(ic(q,vec3(11.4,-2.5,.4),vec3(11.4,2.5,.4),.95,.95),2.2);`,
  pickaxe:`I(ic(q,vec3(-9.6,0.,0.),vec3(12.,0.,0.),1.05,.9),1.1);{float y=q.y;vec2 w=vec2(q.x+8.6-.07*y*y,q.z);I(max((length(w)-max(.25,1.45-.15*abs(y)))*.75,abs(y)-7.4),32.);}I(ib(q,vec3(-8.6,0.,0.),vec3(1.5,1.6,1.4),.4),7.);`,
  saw:`{float t=clamp((q.x+5.)/17.5,0.,1.),top=3.1-1.2*t,low=-2.9+1.9*t+.55*abs(fract(q.x*.8)-.5)*2.;I(max(max(q.y-top,low-q.y)*.85,max(abs(q.z)-.28,max(-5.6-q.x,q.x-12.6)))*.9,32.);}
   {vec3 w=q-vec3(-8.6,.1,0.);w.xy=rot(w.xy,.18);float o=ib(w,vec3(0.),vec3(3.9,4.4,1.),1.);o=max(o,-(ib(w,vec3(-.6,0.,0.),vec3(1.4,2.2,9.),1.2)));I(o,2.1);I(iz(q,vec3(-6.1,1.4,1.),.45,.2),8.);I(iz(q,vec3(-6.1,-1.2,1.),.45,.2),8.);}`,
  rifle:`I(ic(q,vec3(-13.6,1.1,0.),vec3(3.,1.1,0.),.52,.62),23.);I(ic(q,vec3(-13.,1.9,0.),vec3(-13.,1.4,0.),.3,.3),23.);I(ic(q,vec3(-9.4,.45,0.),vec3(4.,.3,0.),.75,1.1),2.1);for(int i=0;i<2;i++)I(ic(q,vec3(-8.6+5.*float(i),1.3,0.),vec3(-8.6+5.*float(i),.2,0.),.95,.95),7.);I(ib(q,vec3(3.8,1.,0.),vec3(2.7,.85,.8),.3),23.);
   {vec3 w=q;w.z*=1.35;I(ic(w,vec3(5.,.2,0.),vec3(8.,-.5,0.),1.05,1.15)*.74,2.1);I(ic(w,vec3(8.,-.7,0.),vec3(12.6,-1.7,0.),1.2,2.1)*.74,2.1);}I(it(q,vec3(4.7,-1.3,0.),1.05,.24),23.);I(ic(q,vec3(5.2,1.2,.5),vec3(6.,.1,1.7),.35,.3),32.);I(length(q-vec3(6.,.1,1.8))-.6,32.);`,
  stone:`I((ie(q,vec3(0.,0.,0.),vec3(5.4,4.6,3.7))-.55*(noise(q*.55+3.)-.5)*2.-.2*noise(q*1.9))*.7,4.);`,
  candle:`I(iz(q,vec3(0.,0.,-6.2),5.4,.45),8.);I(max(abs(length(q.xy)-5.3)-.35,abs(q.z+5.6)-.6),8.);{vec3 w=q-vec3(6.4,0.,-5.);I(length(vec2(length(w.xz)-1.6,w.y))-.42,8.);}I(iz(q,vec3(0.,0.,-4.8),1.9,1.3),8.);I(iz(q,vec3(0.,0.,-.4),1.35,4.2),9.);I(ie(q,vec3(.9,-.7,1.6),vec3(.55,.55,2.2)),9.);I(ic(q,vec3(0.,0.,3.7),vec3(0.,0.,4.8),.15,.15),10.);I(ie(q,vec3(0.,0.,6.1),vec3(.95,.95,1.9)),39.);`,
  papers:`for(int i=0;i<3;i++){float k=float(i)-1.;vec3 w=q-vec3(k*5.6,-abs(k)*.8,k*.22);w.xy=rot(w.xy,k*.42);w.z-=.012*w.x*w.x;float d=ib(w,vec3(0.),vec3(4.4,5.7,.13),.05);if(d<D){Q=w;Q.z=k;}I(d,40.);}`,
  pass:`Q=q;I(ib(q,vec3(0.),vec3(11.,6.2,.35),.25),35.);`,
  stethoscope:`for(int i=0;i<2;i++){float s=i==0?1.:-1.;I(ic(q,vec3(-3.,.4*s,0.),vec3(-6.4,3.9*s,0.),.55,.5),32.);I(ic(q,vec3(-6.4,3.9*s,0.),vec3(-10.8,4.3*s,0.),.5,.5),32.);I(ic(q,vec3(-10.8,4.3*s,0.),vec3(-12.2,3.*s,0.),.5,.7),32.);I(length(q-vec3(-12.5,2.7*s,0.))-1.,9.);}
   {float x=clamp(q.x,-3.4,8.6);vec3 w=vec3(q.x-x,q.y-1.8*sin((x+3.)*.52),q.z);I((length(w)-.85)*.72,24.);}I(iz(q,vec3(10.6,-.6,.1),2.7,.7),32.);I(iz(q,vec3(10.6,-.6,.8),1.9,.25),7.);`,
  prisoner:`I(ib(q,vec3(0.,0.,-3.4),vec3(6.8,6.,1.5),1.),33.);I(ib(q,vec3(.1,0.,-1.1),vec3(6.5,5.7,1.3),1.),33.);I(ic(q,vec3(6.2,-3.6,-.4),vec3(1.4,0.,.5),.9,.7),33.1);I(ic(q,vec3(6.2,3.6,-.4),vec3(1.4,0.,.5),.9,.7),33.1);for(int i=0;i<3;i++)I(length(q-vec3(1.-2.4*float(i),0.,.35))-.5,8.);
   {vec3 w=q-vec3(-1.4,1.6,2.6);w.xy=rot(w.xy,.6);I(ie(w,vec3(0.,0.,0.),vec3(5.,2.2,2.7))*.8,33.);I(max(ie(w,vec3(0.,0.,-.5),vec3(5.3,2.5,2.5)),w.z-.1-.06*w.x*w.x*.4)*.8,33.1);I(length(w-vec3(3.2,-1.7,.6))-.5,8.);}`,
  guard:`I(ib(q,vec3(0.,0.,-3.4),vec3(6.8,6.,1.5),1.),34.);I(ib(q,vec3(.1,0.,-1.1),vec3(6.5,5.7,1.3),1.),34.);I(ic(q,vec3(6.2,-3.6,-.4),vec3(1.4,0.,.5),.9,.7),34.1);I(ic(q,vec3(6.2,3.6,-.4),vec3(1.4,0.,.5),.9,.7),34.1);for(int i=0;i<3;i++)I(length(q-vec3(2.-1.8*float(i),0.,.35))-.5,32.);
   {vec3 w=q-vec3(-1.2,1.2,1.4);float dome=ie(w,vec3(0.,0.,.6),vec3(4.4,3.9,4.3));I(max(dome,-w.z)*.85,41.);float rim=max(length(w.xy/vec2(1.16,1.))-4.5-.25*w.x*.2,abs(w.z+.05+.06*abs(w.x))-.35);I(rim*.75,41.);I(length(w-vec3(1.2,-3.5,2.2))-.4,32.);}`,
  satchel:`I(ib(q,vec3(0.,0.,-1.4),vec3(3.,7.4,5.2),1.),38.);{vec3 w=q-vec3(.35,0.,1.3);I(ib(w,vec3(0.),vec3(3.2,7.7,2.9),1.),38.1);}for(int i=0;i<2;i++){float y=i==0?-4.:4.;I(ib(q,vec3(3.5,y,-1.6),vec3(.35,.8,3.6),.2),2.3);I(ib(q,vec3(3.8,y,-2.6),vec3(.3,1.1,.9),.2),8.);}{vec3 w=q-vec3(-.6,0.,3.6);I(length(vec2(length(w.yz/vec2(1.5,1.))-4.4,w.x))*.7-.45,2.3);}`,
};
const code=(name,frame,s)=>`{vec3 P=p*M,q=${frame};q/=${s.toFixed(3)};Q=q;
#undef I
#define I(d,m) put((d)*${s.toFixed(3)},m)
${I[name]}}`;
/* As seen on a button: lying things from above, a little tilted, and the rest from where the castle is seen */
const flat='vec3(dot(P,vec3(.7071,.7071,0.)),dot(P,vec3(-.35355,.35355,.86603)),dot(P,vec3(.6124,-.6124,.5)))';
const icon=(name,s=1,turn=0,stand)=>[code(name,stand?'P':`vec3(${flat}.x,${flat}.y*${Math.cos(.38).toFixed(3)}-${flat}.z*${Math.sin(.38).toFixed(3)},${flat}.y*${Math.sin(.38).toFixed(3)}+${flat}.z*${Math.cos(.38).toFixed(3)});q.xy=rot(q.xy,${turn.toFixed(3)})`,s),-16,-8,32,16];
/* Lying on the floor, along the a or the b axis */
const lying=(name,s,axis,up)=>['put(p.z*M.z+.02,0.);'+code(name,`P-vec3(0.,0.,${(up*s).toFixed(2)});${axis==='b'?'q=vec3(q.y,-q.x,q.z)':''}`,s),-13,-11,26,20];
const FLOOR='put(p.z*M.z+.02,0.);';

/* A round tower. e: to the right, f: towards us, h: up; o: how far round, from the front over the left */
const TOWER=`vec3 g=vec3(p.x+p.y,p.x-p.y,p.z);float R=length(g.xy),o=degrees(atan(-g.x,g.y));if(o<0.)o+=360.;Q=vec3(radians(o)*31.,g.z*1.1547,0.);`;
const flight=(lift)=>`{float n=clamp(floor((o-48.)/13.93),0.,13.);for(int i=-1;i<2;i++){float k=n+float(i);if(k<0.||k>13.)continue;float mid=48.+(k+.5)*13.93,top=(k+1.)*4.57+(${lift.toFixed(1)});float w=(abs(mod(o-mid+180.,360.)-180.)-7.6)*.01745*max(R,3.);
 float z0=g.z*1.1547,t1=top*1.1547,b1=${lift<0?'t1-9.':'max(-1.,t1-10.)'};vec3 d=vec3(max(w,-99.),max(R-31.,5.-R),max(z0-t1,b1-z0));put((length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-.12)*.7,42.);}}`;
const PILLAR=`put((max(R-5.9+.35*(1.-smoothstep(.1,.5,abs(mod(g.z,12.)-6.))),max(-g.z-80.,g.z-64.5)))*.8,18.);put((max(R-6.7,max(63.2-g.z,g.z-65.6)))*.8,4.);`;
const beam=(low,high)=>`{vec2 u=normalize(vec2(28.,-14.));float l=dot(g.xy,u),w=dot(g.xy,vec2(-u.y,u.x));put(max(max(abs(w-1.)-2.6,max(4.-l,l-31.)),max(${low.toFixed(1)}-g.z,g.z-${high.toFixed(1)}))*.8,18.);}`;
const back=(from,low,high)=>`put(max(max(max(31.5-R,R-33.),g.y),max(max(${low.toFixed(1)}-g.z,g.z-${high.toFixed(1)}),(${from.toFixed(1)}-o)*.3))*.75,36.);`;
/* The floor ends where the stairs go down */
const HOLE='{float w=min(o-48.,243.-o)*.01745*max(R,3.);put(max(max(g.z*1.1547+.02,-g.z*1.1547-3.),max(w,R-31.))*.75,abs(g.z)<.4?0.:4.);}';
const CUT='if(g.z<-.2)D=max(D,(length(vec2(g.x,g.y-2.*g.z))-31.)*.4);';
const TOWERS={
  pillar:[TOWER+PILLAR+beam(53,64).replace('l-31.','l-11.'),-32,-80,64,97],
  stairsA:[TOWER+back(90,-70,64.5)+flight(0)+flight(-64)+PILLAR+beam(53,64)+HOLE+CUT,-32,-80,64,97],
  stairsB:[TOWER+back(90,-2,64.5)+flight(0)+PILLAR+beam(53,64)+FLOOR,-32,-80,64,97],
  stairsC:[TOWER+back(188,-70,50)+flight(-64)+PILLAR+beam(53,66)+HOLE+`{vec2 u=normalize(vec2(-14.,23.));float l=dot(g.xy,u),w=dot(g.xy,vec2(-u.y,u.x));put(max(max(abs(w)-1.8,max(4.-l,l-29.)),max(-1.-g.z,g.z-64.))*.9,37.);}`+CUT,-32,-80,64,97],
};
const ITEMS={
  i_empty:icon('satchel',.88,0,1),i_lockpick:icon('lockpick',1.1),i_key1:icon('key1',1.08),i_key2:icon('key2',1.08),i_prisoner:icon('prisoner',.86,0,1),i_guard:icon('guard',.86,0,1),i_pass:icon('pass',1.05,.12),
  i_shovel:icon('shovel',1.04,-.2),i_pickaxe:icon('pickaxe',1,-.18),i_saw:icon('saw',1.02,.2),i_rifle:icon('rifle',1.04,-.14),i_stone:icon('stone',1.15,0,1),i_candle:icon('candle',.98,0,1),i_papers:icon('papers',1.05),i_stethoscope:icon('stethoscope',1.03,.12),
  f_papers:lying('papers',.62,'b',.4),f_key1:lying('key1',.36,'a',.9),f_key2:lying('key2',.36,'a',.9),f_saw:lying('saw',.52,'a',1),f_pickaxe:lying('pickaxe',.72,'a',1.3),f_shovel:lying('shovel',.72,'b',.9),f_stethoscope:lying('stethoscope',.55,'a',.8),
  f_lockpick:lying('lockpick',.42,'b',.8),f_stone:lying('stone',.42,'a',3),f_pass:lying('pass',.42,'b',.4),f_prisoner:lying('prisoner',.62,'a',4.8),f_guard:lying('guard',.62,'a',4.8),f_candle:lying('candle',.5,'a',6.6),
  f_rifle:[FLOOR+code('rifle','vec3(8.6-P.z,dot(P,vec3(.7071,.7071,0.)),dot(P,vec3(.7071,-.7071,0.)))',.66),-7,-20,14,24],
};
module.exports={ITEMLIB,ITEMS:{...ITEMS,...TOWERS}};
