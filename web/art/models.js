/* Colditz Escape Enhanced: the furniture of the Remake graphics, as 3D models. Used by make.js, not by the game itself.
   Copyright (C) 2026 contributors. GNU GPL, version 3 or later.

   Coordinates are castle pixels: a goes down and to the right on the screen, b up and to the right, z up:
   x = a+b, y = (a-b)/2 - z, from the model's anchor. What stands against a wall is made for the left one (the plane a=0,
   with the room at a>0); mirrored models are for the right wall. Front models use s (right), n (away from us) and z.
   put(distance, material): 1 light, 2 middle, 3 dark wood (+.1, .2 or .3 for a grain along a, b or z), 4 stone, 5 blanket, 6 linen,
   7 iron, 8 brass, 9 white, 10 black, 11 sky behind glass, 12 paper, 13 books, 14 fire, 15 red, 16 blue cloth, 17 leaf green,
   18 plaster, 19 picture, 20 porcelain, 21 ember, 22 glowing glass, 23 dark steel, 24 pen red, 25 portrait */
const LIB=`
float D;float Mt;
void put(float d,float m){if(d<D){D=d;Mt=m;}}
const vec3 M=vec3(1.4142,1.4142,1.1547),MF=vec3(1.,2.,1.1547);
float box_(vec3 p,vec3 lo,vec3 hi,vec3 m,float r){vec3 q=abs(p-(lo+hi)*.5)*m-(hi-lo)*.5*m+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float bx(vec3 p,vec3 lo,vec3 hi){return box_(p,lo,hi,M,.18);}
float rb(vec3 p,vec3 lo,vec3 hi,float r){return box_(p,lo,hi,M,r);}
float fb(vec3 p,vec3 lo,vec3 hi){return box_(p,lo,hi,MF,.18);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=(p-a)*M,e=(b-a)*M;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float cz(vec3 p,vec3 c,float h,float r){vec3 q=(p-c)*M;vec2 e=vec2(length(q.xy)-r,abs(q.z-h*.5*M.z)-h*.5*M.z);return min(max(e.x,e.y),0.)+length(max(e,0.))-.08;}
float el(vec3 p,vec3 c,vec3 r){vec3 q=(p-c)*M/r;float k=length(q);return k*(k-1.)/max(length(q/r),1e-3);}
vec3 front(vec3 p){return vec3(p.x+p.y,(p.y-p.x)*.5,p.z);}
`;
/* A stone surround for a door in the plane a=0, open from b=8 to 25 and 31 high, with a dark passage behind */
const FRAME=`
 for(int i=0;i<6;i++){float z=float(i)*5.3,o=mod(float(i),2.)*.7;put(rb(p,vec3(-5.,5.2-o,z+.1),vec3(.9,8.,z+5.2),.4),4.);put(rb(p,vec3(-5.,25.,z+.1),vec3(.9,27.2+o,z+5.2),.4),4.);}
 put(rb(p,vec3(-5.,4.,31.4),vec3(1.2,27.8,34.8),.5),4.);`;
const PASSAGE=`put(bx(p,vec3(-9.,7.,-1.),vec3(-8.,40.,40.)),10.);put(bx(p,vec3(-9.,25.2,-1.),vec3(-4.6,27.,33.)),10.);put(bx(p,vec3(-9.,4.,31.4),vec3(-4.6,30.,36.)),10.);`;
const BEYOND='put(max(p.z*M.z+.02,p.x*M.x+.3),29.);',AJAR=`{vec3 q=(p-vec3(-4.4,24.6,0.))*M;float t=-1.02;q.xy=vec2(cos(t)*q.x+sin(t)*q.y,-sin(t)*q.x+cos(t)*q.y);q/=M;put(rb(q,vec3(-1.,-16.6,.2),vec3(0.,0.,31.),.12),3.3);put(length((q-vec3(.8,-14.8,15.4))*M)-.85,8.);}`;
const leaf=(turn,flip)=>`{vec3 l=p-vec3(-4.2,8.,0.);${flip?'l.y=17.-l.y;':''}float t=${turn.toFixed(2)};vec3 q=l*M;q.xy=vec2(cos(t)*q.x+sin(t)*q.y,-sin(t)*q.x+cos(t)*q.y);q/=M;
 put(rb(q,vec3(-1.1,.1,.3),vec3(0.,16.9,31.),.12),3.3);for(int i=0;i<2;i++){float z=float(i)*14.6+2.6;put(max(rb(q,vec3(-.1,2.2,z),vec3(.34,14.8,z+11.8),.2),-rb(q,vec3(-.2,3.2,z+1.),vec3(.8,13.8,z+10.8),.1)),2.3);}
 for(int i=0;i<2;i++)put(rb(q,vec3(-.1,.2,float(i)*20.+4.),vec3(.5,6.,float(i)*20.+5.3),.1),7.);
 put(length((q-vec3(.9,14.9,15.4))*M)-.85,8.);put(rb(q,vec3(0.,14.,13.),vec3(.35,15.8,17.4),.1),8.);}`;
const legs=(a,b,z)=>[[.8,.8],[a-1.9,.8],[.8,b-1.9],[a-1.9,b-1.9]].map(([x,y])=>`put(bx(p,vec3(${x.toFixed(1)},${y.toFixed(1)},0.),vec3(${(x+1.3).toFixed(1)},${(y+1.3).toFixed(1)},${z.toFixed(1)})),3.3);`).join('');
const table=(a,b)=>`put(rb(p,vec3(-.3,-.3,12.6),vec3(${(a+.3).toFixed(1)},${(b+.3).toFixed(1)},13.9),.3),1.${a>b?1:2});put(bx(p,vec3(.6,.6,10.4),vec3(${(a-.6).toFixed(1)},${(b-.6).toFixed(1)},12.7)),2.${a>b?1:2});${legs(a,b,12)}`;
const BED=`
 for(int k=0;k<2;k++){float z=k==0?3.8:24.8;
  put(bx(p,vec3(.6,-.2,z),vec3(26.6,1.,z+6.)),2.1);put(bx(p,vec3(.6,15.8,z),vec3(26.6,17.,z+6.)),2.1);put(bx(p,vec3(26.,.4,z),vec3(27.2,16.4,z+6.)),2.2);put(bx(p,vec3(0.,.4,z),vec3(1.,16.4,z+6.)),2.2);
  float sag=.35*sin(p.x*.5)*sin(p.y*.7)+.12*sin(p.x*1.9+p.y*2.3);
  put(rb(p,vec3(.9,.9,z+1.),vec3(26.2,15.9,z+6.4),.9)*.8,6.);put((rb(p,vec3(9.,.8,z+3.),vec3(26.3,16.,z+7.3+.4*sag),1.)-.05)*.7,5.);
  put((rb(p,vec3(8.2,.8,z+3.),vec3(11.,16.,z+7.75+.4*sag),.8))*.7,6.1);
  put(el(p,vec3(4.6,8.4,z+7.9+.3*sag),vec3(4.6,8.8,2.1))*.7,6.);}
 for(int i=0;i<4;i++){vec2 c=vec2(i==0||i==2?0.:26.8,i<2?0.:16.4);put(rb(p,vec3(c-.95,0.),vec3(c+.95,i==2?30.5:33.5),.3),1.3);put(length((p-vec3(c,i==2?30.9:33.9))*M)-1.15,1.3);}`;
const CUPBOARD=`
 put(rb(p,vec3(-5.4,-.4,35.),vec3(.7,17.5,36.6),.3),1.2);put(bx(p,vec3(-5.,0.,1.),vec3(-.3,17.,35.2)),2.3);put(bx(p,vec3(-5.2,-.2,0.),vec3(.2,17.2,1.8)),3.2);
 for(int i=0;i<2;i++){float b=float(i)*8.3+.5;put(rb(p,vec3(-.6,b,2.2),vec3(0.,b+7.9,34.6),.12),2.3);
  for(int j=0;j<2;j++){float z=j==0?4.:19.8,h=j==0?14.:13.;put(max(rb(p,vec3(-.2,b+1.3,z),vec3(.45,b+6.6,z+h),.15),-rb(p,vec3(-.1,b+2.,z+.8),vec3(1.,b+5.9,z+h-.8),.1)),1.3);}
  put(length((p-vec3(.7,i==0?7.7:9.6,18.6))*M)-.6,8.);for(int j=0;j<2;j++)put(cz(p,vec3(.2,i==0?.5:16.6,float(j)*22.+6.),2.,.32),8.);}`;
const PANELS=`
 put(rb(p,vec3(0.,-90.,15.4),vec3(1.7,90.,17.),.35),1.2);put(bx(p,vec3(0.,-90.,0.),vec3(.5,90.,15.6)),2.2);put(rb(p,vec3(0.,-90.,0.),vec3(1.2,90.,2.2),.3),2.2);
 {vec3 q=p;q.y=mod(p.y,16.);put(max(rb(q,vec3(.2,1.8,3.6),vec3(1.,14.2,14.2),.3),-rb(q,vec3(.4,2.9,4.6),vec3(2.,13.1,13.2),.3)),1.2);put(rb(q,vec3(.2,4.,5.6),vec3(.8,12.,12.2),.35),3.2);}`;
/* The recess of a window: open from b=7.5 to 25, z=13.5 to 33.5 */
const WINDOW=`
 put(bx(p,vec3(-7.,7.,13.),vec3(-6.4,26.,34.)),11.);put(rb(p,vec3(-6.4,25.,12.8),vec3(.25,26.4,34.6),.2),18.);put(rb(p,vec3(-6.4,6.1,12.8),vec3(.25,7.5,34.6),.2),18.);
 put(rb(p,vec3(-6.4,5.6,33.4),vec3(.4,26.4,34.8),.2),4.);put(rb(p,vec3(-6.4,5.9,12.7),vec3(1.1,26.6,14.),.3),4.);
 put(bx(p,vec3(-6.4,7.4,13.2),vec3(-5.2,25.,14.6)),1.2);put(bx(p,vec3(-6.4,7.4,32.2),vec3(-5.2,25.,33.6)),1.2);put(bx(p,vec3(-6.4,15.6,13.2),vec3(-5.,17.,33.6)),1.3);put(bx(p,vec3(-6.4,7.4,26.2),vec3(-5.,25.,27.4)),1.2);
 put(bx(p,vec3(-6.4,23.9,13.2),vec3(-5.2,25.1,33.6)),1.3);`;
const picture=(m)=>`put(rb(p,vec3(.1,0.,0.),vec3(.5,12.,18.),.05),${m});put(max(rb(p,vec3(0.,-.4,-.5),vec3(1.2,12.4,18.5),.35),-rb(p,vec3(-1.,1.2,1.3),vec3(3.,10.8,16.7),.1)),8.);`;
const SCONCE=`put(rb(p,vec3(0.,8.4,5.),vec3(.6,10.,12.),.3),8.);put(cap(p,vec3(1.8,9.2,6.),vec3(1.8,3.2,5.),.4),8.);put(cap(p,vec3(1.8,9.2,6.),vec3(1.8,15.2,5.),.4),8.);put(cap(p,vec3(.4,9.2,6.),vec3(1.8,9.2,6.),.45),8.);
 for(int i=0;i<2;i++){float b=i==0?3.2:15.2;put(cz(p,vec3(1.8,b,5.),1.4,1.),8.);put(el(p,vec3(1.8,b,9.4),vec3(2.5,2.5,3.7)),22.);}`;
const SHELL=`put(bx(p,vec3(-7.,0.,0.),vec3(0.,1.2,32.)),2.3);put(bx(p,vec3(-7.,20.8,0.),vec3(0.,22.,32.)),2.3);put(bx(p,vec3(-7.,0.,0.),vec3(-6.4,22.,32.)),3.3);
 put(rb(p,vec3(-7.5,-.4,31.8),vec3(.6,22.4,33.2),.3),1.2);for(int i=0;i<3;i++){float z=float(i)*10.+1.6;put(bx(p,vec3(-6.6,.8,z-.9),vec3(-.1,21.4,z)),1.2);}
 for(int i=0;i<3;i++){float z=float(i)*10.+1.6;float k=clamp(floor(p.y/1.35),1.,14.),h=fract(sin(k*12.99+float(i)*78.2)*437.58);vec3 q=p;q.y=p.y-k*1.35;put(rb(q,vec3(-5.5,.08,z),vec3(-1.+h*.5,1.27,z+6.6+2.2*h),.2)*.8,13.);}
 put(rb(p,vec3(-7.2,-.2,0.),vec3(.4,22.2,.9),.2),3.2);`;
const FIREPLACE=(seed)=>floor+`put(max(p.x*M.x+7.4,-bx(p,vec3(-99.,4.6,-9.),vec3(99.,37.6,31.4))),0.);
 put(rb(p,vec3(-6.,-.5,33.6),vec3(1.,42.8,36.2),.4),1.2);put(bx(p,vec3(-5.,0.,0.),vec3(0.,5.2,33.8)),2.3);put(bx(p,vec3(-5.,37.,0.),vec3(0.,42.2,33.8)),2.3);put(bx(p,vec3(-5.,0.,31.2),vec3(0.,42.2,33.8)),2.2);
 put(rb(p,vec3(-.3,.9,2.),vec3(.4,4.3,30.),.25),1.3);put(rb(p,vec3(-.3,37.9,2.),vec3(.4,41.3,30.),.25),1.3);put(rb(p,vec3(-.3,6.,32.),vec3(.45,36.2,33.2),.25),1.2);
 put(bx(p,vec3(-15.,4.,-.5),vec3(-13.,60.,32.)),23.);put(bx(p,vec3(-15.,37.,-.5),vec3(-4.,40.,32.)),23.);put(rb(p,vec3(-13.,5.,-.4),vec3(-3.7,37.2,.7),.2),4.);
 for(int i=0;i<4;i++){float b=float(i)*7.+9.;put(cap(p,vec3(-8.5+mod(float(i),2.)*2.,b,2.6),vec3(-9.5-mod(float(i),2.),b+6.5,3.+mod(float(i),2.)),1.3),21.);}
 for(int i=0;i<6;i++)put(cap(p,vec3(-5.6,float(i)*5.+8.,.8),vec3(-5.6,float(i)*5.+8.,5.2),.3),7.);put(cap(p,vec3(-5.6,7.5,4.6),vec3(-5.6,34.5,4.6),.35),7.);
 for(int i=0;i<7;i++){float k=float(i),s=${seed.toFixed(1)}+k*2.7,b=k*3.7+9.5+sin(s*1.7),h=6.5+5.*abs(sin(s*2.3))*(1.-.5*abs(k-3.)/3.);float u=clamp((p.z-3.)/h,0.,1.);vec3 q=(p-vec3(-9.+.6*sin(s+u*4.),b+1.1*sin(s*2.+u*5.),3.+u*h))*M;put((length(q)-1.9*sqrt(u+.05)*(1.-u)*1.5)*.5,14.);}
 put(cap(p,vec3(-1.6,5.,30.),vec3(-1.6,37.4,30.),.3),7.);
 for(int i=0;i<5;i++){float b=float(i)*6.1+8.6;put(cap(p,vec3(-1.5,b,29.8),vec3(-1.5,b,20.5),.26),i==1||i==3?8.:7.);put(i==0?el(p,vec3(-1.5,b,18.6),vec3(1.,1.5,2.2)):i==1?cz(p,vec3(-1.4,b,17.),3.4,1.9):i==2?el(p,vec3(-1.4,b,18.8),vec3(.5,2.2,2.6)):i==3?length((p-vec3(-1.4,b,18.8))*M)-1.9:rb(p,vec3(-1.7,b-.9,17.),vec3(-1.2,b+.9,21.),.2),i==1||i==3?8.:7.);}`;
const DESK=`put(rb(p,vec3(-.4,-.4,14.1),vec3(20.4,28.4,15.4),.3),1.2);put(bx(p,vec3(.3,.3,.6),vec3(19.4,8.,14.2)),2.1);put(bx(p,vec3(.3,20.,.6),vec3(19.4,27.7,14.2)),2.1);put(bx(p,vec3(.3,.3,2.),vec3(1.3,27.7,14.2)),3.2);put(bx(p,vec3(.5,.5,0.),vec3(19.2,7.8,.8)),3.1);put(bx(p,vec3(.5,20.2,0.),vec3(19.2,27.5,.8)),3.1);
 put(bx(p,vec3(18.,8.,11.4),vec3(19.2,20.,14.2)),2.2);
 for(int k=0;k<2;k++)for(int i=0;i<3;i++){float b=k==0?1.:20.7,z=float(i)*4.3+1.5;put(rb(p,vec3(19.,b,z),vec3(19.9,b+6.3,z+3.8),.2),1.2);put(length((p-vec3(20.2,b+3.15,z+1.9))*M)-.55,8.);}
 put(rb(p,vec3(9.5,10.,15.3),vec3(18.6,20.6,15.65),.1),10.);put(rb(p,vec3(10.8,11.3,15.4),vec3(17.4,19.2,15.8),.05),12.);put(cap(p,vec3(13.,12.6,16.1),vec3(16.,14.6,16.3),.22),24.);
 put(rb(p,vec3(12.6,1.8,15.3),vec3(17.8,6.6,17.),.7),10.);put(cap(p,vec3(13.4,1.6,18.4),vec3(17.4,7.,18.4),.75),10.);put(length((p-vec3(13.4,1.6,18.1))*M)-1.15,10.);put(length((p-vec3(17.4,7.,18.1))*M)-1.15,10.);
 put(cz(p,vec3(4.4,4.,15.4),.8,2.7),7.);put(cap(p,vec3(4.4,4.,16.),vec3(2.8,3.4,22.),.32),8.);put(cap(p,vec3(2.8,3.4,22.),vec3(5.2,6.6,25.),.32),8.);{vec3 q=(p-vec3(6.4,7.8,23.6))*M;put(max(length(q)-2.5,-(length(q+vec3(0.,0.,.8))-2.2))*.8,17.);put(length(q)-1.,22.);}
 put(rb(p,vec3(3.,13.,15.3),vec3(5.,18.,16.3),.2),3.2);for(int i=0;i<3;i++)put(cap(p,vec3(4.,14.+float(i)*1.5,16.),vec3(3.6,14.3+float(i)*1.5,20.),.22),i==1?24.:10.);
 put(max(rb(p,vec3(2.2,22.6,15.3),vec3(3.,26.8,22.),.15),-rb(p,vec3(2.7,23.2,16.),vec3(4.,26.2,21.3),.05)),8.);put(rb(p,vec3(2.2,23.,15.8),vec3(2.75,26.4,21.5),.02),25.);`;
const SAFE=`put(rb(p,vec3(0.,0.,1.),vec3(15.6,16.,28.),.5),23.);put(rb(p,vec3(.6,.6,0.),vec3(15.,15.4,1.2),.2),10.);put(rb(p,vec3(15.2,1.6,3.),vec3(16.4,14.6,26.),.4),23.);put(max(rb(p,vec3(16.,2.4,4.),vec3(16.8,13.8,25.),.2),-rb(p,vec3(15.,3.2,4.8),vec3(18.,13.,24.2),.2)),7.);
 {vec3 q=(p-vec3(17.,6.,15.5))*M;put(max(length(q.yz)-1.7,abs(q.x)-.5),8.);q=(p-vec3(17.5,10.6,14.5))*M;put(abs(length(q.yz)-1.9)-.22+max(abs(q.x)-.2,0.),8.);for(int i=0;i<2;i++)put(cap(p,vec3(17.4,10.6-1.3*float(i),14.5-1.6*float(1-i)),vec3(17.4,10.6+1.3*float(i),14.5+1.6*float(1-i)),.22),8.);}
 for(int i=0;i<2;i++)put(cz(p,vec3(16.,15.1,float(i)*13.+5.5),4.,.6),7.);`;
const CHAIR=`for(int i=0;i<4;i++){float t=float(i)*1.5708+.5;put(cap(p,vec3(0.,0.,3.),vec3(3.6*cos(t),3.6*sin(t),1.4),.5),7.);put(length((p-vec3(3.6*cos(t),3.6*sin(t),.9))*M)-.9,10.);}put(cz(p,vec3(0.,0.,2.),7.,.6),7.);
 put(rb(p,vec3(-4.,-4.,8.6),vec3(4.,4.,11.),1.),10.);put(rb(p,vec3(-3.6,3.,12.),vec3(3.8,4.6,23.),1.),10.);put(cap(p,vec3(0.,4.6,9.),vec3(0.,4.8,14.),.5),7.);
 for(int i=0;i<2;i++){float a=i==0?-4.4:4.4;put(cap(p,vec3(a,3.2,14.6),vec3(a,-2.4,14.6),.75),10.);put(cap(p,vec3(a,-1.4,14.4),vec3(a*.8,-1.4,10.),.35),7.);}`;
const ALTAR=`put(rb(p,vec3(0.,0.,1.),vec3(40.,15.6,14.8),.4)-.12*sin(p.x*2.2)*step(p.y,.4)-.12*sin(p.y*2.2)*step(39.7,p.x),16.);put(rb(p,vec3(13.,-.3,3.),vec3(27.,15.8,15.1),.35),6.);
 {vec3 q=p;q.x=mod(p.x,1.6)-.8;put(max(cap(q,vec3(0.,-.1,0.),vec3(0.,-.1,1.6),.32),max(-p.x,p.x-40.))*.9,8.);q=p;q.y=mod(p.y,1.6)-.8;put(max(cap(q,vec3(40.1,0.,0.),vec3(40.1,0.,1.6),.32),max(max(-p.y,p.y-15.6),p.x-40.6))*.9,8.);}
 for(int i=0;i<2;i++){vec3 c=vec3(i==0?5.:33.,8.,14.8);put(cz(p,c,.9,2.2),8.);put(cz(p,c,10.,.5),8.);put(cz(p,c+vec3(0.,0.,10.),.9,1.5),8.);put(cz(p,c+vec3(0.,0.,10.6),7.,.75),9.);{vec3 q=(p-c-vec3(0.,0.,19.2))*M;put(length(q*vec3(1.6,1.6,.8))-.9,22.);}}
 {vec3 c=vec3(20.,11.,15.);put(cz(p,c,1.,2.5),8.);put(cz(p,c,1.9,1.5),8.);put(rb(p,c+vec3(-.6,-.6,0.),c+vec3(.6,.6,21.),.2),8.);put(rb(p,c+vec3(-6.,-.6,14.),c+vec3(6.,.6,15.4),.2),8.);}`;
/* An arch with a rounded niche behind it: 32 wide, up to the wall's 48 */
const ARCH=`{vec2 q=(p.yz-vec2(16.,31.5))*M.yz;float r=11.2*M.y,hole=q.y>0.?length(q)-r:abs(q.x)-r;
 float niche=(q.y>0.?length(vec3(p.x*M.x*1.25,q))-r:length(vec2(p.x*M.x*1.25,q.x))-r);
 put(max(p.x*M.x+.05,-niche)*.8,hole<0.?18.:0.);
 float ring=max(abs(q.y>0.?length(q)-r-1.3:abs(q.x)-r-1.3)-1.3,abs(p.x*M.x)-.9);put(max(ring,-q.y)-.15,4.);
 for(int i=0;i<2;i++){float b=i==0?2.9:29.1;put(cz(p,vec3(-.4,b,2.),27.,1.9),4.);put(rb(p,vec3(-2.6,b-2.,0.),vec3(1.,b+2.,2.6),.3),4.);put(rb(p,vec3(-2.6,b-2.,29.),vec3(1.8,b+2.,32.),.3),4.);}}`;
const NOTICES=`put(max(rb(p,vec3(0.,0.,0.),vec3(1.2,19.,22.),.3),-rb(p,vec3(.6,1.,1.),vec3(3.,18.,21.),.1)),2.2);put(rb(p,vec3(.1,.5,.5),vec3(.7,18.5,21.5),.02),17.);
 ${[[2,11,6,9],[9.5,14.5,4,5],[14.4,9,3.2,8.5],[2.4,5.4,4,4.4],[8.4,2.4,5,10],[2,1.6,5,3],[14.2,2,3.4,5.4]].map(([b,z,w,h])=>`put(rb(p,vec3(.6,${b.toFixed(1)},${z.toFixed(1)}),vec3(.95,${(b+w).toFixed(1)},${(z+h).toFixed(1)}),.02),12.);put(length((p-vec3(1.,${(b+w/2).toFixed(1)},${(z+h-.6).toFixed(1)}))*M)-.38,15.);`).join('')}`;
const BANNER=`vec3 f=front(p);put(cap(p,vec3(-13.,-13.,45.),vec3(13.,13.,45.),.01)+10.,2.);{vec3 q=f;float w=.35*sin(q.x*.55)+.2*sin(q.x*1.2+q.z*.1);put(box_(q,vec3(-11.5,-.9+w*.5,4.),vec3(11.5,-.4+w*.5,44.6),MF,.1)*.8,26.);
 put(box_(q,vec3(-14.,-1.2,44.4),vec3(14.,-.3,46.),MF,.5),2.1);for(int i=0;i<2;i++)put(length((q-vec3(i==0?-14.4:14.4,-.7,45.2))*MF)-1.25,8.);
 vec3 t=q;t.x=mod(q.x,1.4)-.7;put(max(length((t.xy-vec2(0.,-.7))*MF.xy)-.34,max(max(1.6-q.z,q.z-4.2)*1.15,abs(q.x)-11.5)),8.);}`;
const TOILET=`put(rb(p,vec3(.2,3.,30.),vec3(5.,14.6,38.4),.6),20.);put(rb(p,vec3(0.,2.6,38.),vec3(5.4,15.,39.4),.4),20.);put(cap(p,vec3(1.2,8.8,30.),vec3(1.2,8.8,9.),.45),7.);
 for(int i=0;i<9;i++)put(length((p-vec3(4.4,.6,29.5-float(i)*1.5))*M)-.38,8.);put(el(p,vec3(4.4,.6,15.4),vec3(.8,.8,1.5)),2.3);put(cap(p,vec3(3.,3.,35.),vec3(4.4,.6,31.),.3),7.);
 put(el(p,vec3(8.,8.8,6.),vec3(6.6,5.4,3.8)),20.);put(cz(p,vec3(7.,8.8,0.),4.,3.),20.);put(rb(p,vec3(1.,6.,0.),vec3(4.,11.6,8.),.6),20.);
 {vec3 q=(p-vec3(8.,8.8,9.2))*M;float e=length(q.xy/vec2(1.18,1.))-4.6;put(max(abs(e)-1.35,abs(q.z)-.5)-.1,2.1);put(max(e,abs(q.z+.7)-.1),10.);}
 {vec3 q=(p-vec3(1.6,8.8,15.4))*M;put(max(length(q.yz/vec2(1.,1.25))-5.4,abs(q.x)-.45)-.1,2.3);}`;
const SHOWER=`put(cap(p,vec3(1.2,0.,5.),vec3(1.2,0.,26.),.5),7.);put(cap(p,vec3(1.2,0.,26.),vec3(5.6,1.5,26.4),.45),7.);{vec3 q=(p-vec3(6.4,1.8,25.2))*M;put(max(length(q.xy)-1.1-max(0.,-q.z)*.8,abs(q.z)-1.),7.);}
 put(cap(p,vec3(1.2,-4.6,5.),vec3(1.2,4.6,5.),.55),7.);for(int i=0;i<2;i++){float b=i==0?-3.:3.;put(cap(p,vec3(1.2,b,5.),vec3(2.8,b,5.),.4),7.);put(cap(p,vec3(2.8,b-1.1,5.),vec3(2.8,b+1.1,5.),.5),i==0?15.:27.);put(cap(p,vec3(2.8,b,3.9),vec3(2.8,b,6.1),.5),i==0?15.:27.);}`;
const holeL=(b0,b1,z0,z1)=>`put(max(p.x*M.x+.3,-bx(p,vec3(-99.,${b0},${z0}),vec3(99.,${b1},${z1}))),0.);`,LEFT=holeL('7.6','25.4','-9.','31.8');
const wall='put(p.x*M.x+.02,0.);',floor='put(p.z*M.z+.02,0.);',wallR='put(-p.y*M.y+.02,0.);',wallF='put(-front(p).y*2.+.02,0.);';
const mirror=s=>`p=vec3(-p.y,-p.x,p.z);`+s;
/* name: [code, x and y of the picture's corner from the anchor, width, height] in castle pixels. only: leave out everything but those materials' parts */
const MODELS={
  bed:[floor+BED,-3,-46,52,64],
  cupboardL:[floor+'put(p.x*M.x+7.4,0.);'+CUPBOARD,-8,-48,30,54],cupboardR:[floor+mirror('put(p.x*M.x+7.4,0.);'+CUPBOARD),-22,-48,30,54],
  frameL:[floor+LEFT+FRAME+PASSAGE+BEYOND,0,-54,34,58],frameR:[floor+mirror(LEFT+FRAME+PASSAGE+BEYOND+AJAR),-34,-54,34,58],
  frameF:[floor+`{vec3 f=front(p);put(max(-f.y*2.+.3,-fb(f,vec3(-9.,-99.,-9.),vec3(9.,99.,33.8))),0.);for(int i=0;i<7;i++){float z=float(i)*5.,o=mod(float(i),2.)*.6;put(box_(f,vec3(-12.2-o,-.5,z+.1),vec3(-8.6,3.4,z+4.9),MF,.4),4.);put(box_(f,vec3(8.6,-.5,z+.1),vec3(12.2+o,3.4,z+4.9),MF,.4),4.);}put(box_(f,vec3(-13.,-.8,33.4),vec3(13.,3.4,37.6),MF,.5),4.);put(fb(f,vec3(-20.,16.,-1.),vec3(20.,17.,60.)),10.);put(max(f.z*1.15+.02,-f.y*2.+.3),30.);
   vec3 q=(f-vec3(-8.6,3.4,0.))*MF;float t=1.1;q.xy=vec2(cos(t)*q.x+sin(t)*q.y,-sin(t)*q.x+cos(t)*q.y);q.z/=1.1547;put(box_(q,vec3(0.,-.5,.2),vec3(17.,.5,33.),vec3(1.,1.,1.1547),.12),3.3);put(length((q-vec3(15.2,-1.2,16.6))*vec3(1.,1.,1.1547))-.95,8.);}`,-16,-42,32,46],
  doorL:[LEFT+leaf(0),0,-54,34,58,1],doorR:[mirror(LEFT+leaf(0,1)),-34,-54,34,58,1],
  doorL2:[LEFT+leaf(.3),0,-54,34,58,1],doorR2:[mirror(LEFT+leaf(.5,1)),-34,-54,34,58,1],
  doorF:[`{vec3 f=front(p);put(box_(f,vec3(-8.7,3.,.2),vec3(8.7,3.8,33.4),MF,.12),3.3);for(int i=0;i<2;i++){float z=float(i)*15.8+2.6;put(max(box_(f,vec3(-6.9,2.8,z),vec3(6.9,3.1,z+12.8),MF,.2),-box_(f,vec3(-5.8,2.,z+1.1),vec3(5.8,3.6,z+11.7),MF,.1)),2.3);}for(int i=0;i<2;i++)put(box_(f,vec3(-8.6,2.75,float(i)*21.+5.),vec3(-3.,3.1,float(i)*21.+6.3),MF,.1),7.);put(box_(f,vec3(5.8,2.75,14.),vec3(7.6,3.1,18.6),MF,.1),8.);put(length((f-vec3(6.7,2.4,16.6))*MF)-.95,8.);}`,-16,-42,32,46,1],
  doorF2:[`{vec3 f=front(p);put(max(-f.y*2.+.3,-fb(f,vec3(-9.,-99.,-9.),vec3(9.,99.,33.8))),0.);vec3 q=(f-vec3(-8.6,3.4,0.))*MF;float t=.75;q.xy=vec2(cos(t)*q.x+sin(t)*q.y,-sin(t)*q.x+cos(t)*q.y);q.z/=1.1547;put(box_(q,vec3(0.,-.5,.2),vec3(17.,.5,33.),vec3(1.,1.,1.1547),.12),3.3);put(length((q-vec3(15.2,-1.2,16.6))*vec3(1.,1.,1.1547))-.95,8.);}`,-16,-42,32,46,1],
  panelsL:[wall+floor+PANELS,0,-40,32,44],panelsDL:[PANELS+'D=max(D,-bx(p,vec3(-99.,7.,-9.),vec3(99.,26.,99.)));'+wall+floor,0,-40,32,44],panelsDR:[mirror(PANELS+'D=max(D,-bx(p,vec3(-99.,-25.,-9.),vec3(99.,-6.,99.)));')+wall+floor,0,-20,32,40],panelsR:[wallR+floor+mirror(PANELS),0,-20,32,40],
  panelsF:[wallF+floor+`{vec3 f=front(p);put(box_(f,vec3(-90.,-.8,14.6),vec3(90.,0.,16.2),MF,.35),1.1);put(fb(f,vec3(-90.,-.2,0.),vec3(90.,0.,15.)),2.1);put(box_(f,vec3(-90.,-.6,0.),vec3(90.,0.,2.),MF,.3),2.1);vec3 q=f;q.x=mod(f.x,32.);put(max(box_(q,vec3(2.4,-.5,3.4),vec3(29.6,0.,13.6),MF,.3),-box_(q,vec3(3.7,-2.,4.5),vec3(28.3,-.2,12.5),MF,.3)),1.1);put(box_(q,vec3(5.4,-.4,5.6),vec3(26.6,0.,11.4),MF,.35),3.1);}`,0,-24,32,26],
  panelsDF:[`{vec3 f=front(p);put(box_(f,vec3(-90.,-.8,14.6),vec3(90.,0.,16.2),MF,.35),1.1);put(fb(f,vec3(-90.,-.2,0.),vec3(90.,0.,15.)),2.1);put(box_(f,vec3(-90.,-.6,0.),vec3(90.,0.,2.),MF,.3),2.1);vec3 q=f;q.x=mod(f.x,32.);put(max(box_(q,vec3(2.4,-.5,3.4),vec3(29.6,0.,13.6),MF,.3),-box_(q,vec3(3.7,-2.,4.5),vec3(28.3,-.2,12.5),MF,.3)),1.1);put(box_(q,vec3(5.4,-.4,5.6),vec3(26.6,0.,11.4),MF,.35),3.1);D=max(D,-fb(f,vec3(4.5,-99.,-9.),vec3(27.,99.,99.)));}`+wallF+floor,0,-24,32,26],
  windowL:[holeL('7.1','25.4','11.6','33.9')+WINDOW,0,-50,32,46],windowR:[mirror(holeL('7.1','25.4','11.6','33.9')+WINDOW),-32,-50,32,46],
  windowF:[`{vec3 f=front(p);put(max(-f.y*2.+.3,-fb(f,vec3(-10.8,-99.,14.6),vec3(10.8,99.,36.))),0.);put(fb(f,vec3(-11.,4.,16.),vec3(11.,4.5,38.)),11.);put(box_(f,vec3(-12.,-.2,35.4),vec3(12.,4.,37.2),MF,.3),4.);put(box_(f,vec3(-12.4,-1.,13.),vec3(12.4,4.,15.6),MF,.3),4.);for(int i=0;i<2;i++){float s=i==0?-11.4:10.;put(box_(f,vec3(s,-.1,14.),vec3(s+1.4,4.,36.),MF,.2),18.);}for(int i=0;i<3;i++){float s=float(i)*9.7-9.7;put(fb(f,vec3(s-.7,3.2,15.),vec3(s+.7,4.,36.)),1.3);}for(int i=0;i<3;i++){float z=i==0?15.8:i==1?28.:34.6;put(fb(f,vec3(-10.4,3.2,z-.6),vec3(10.4,4.,z+.8)),1.1);}}`,-16,-42,32,34],
  pictureL:[wall+picture('19.'),-2,-28,18,36],pictureR:[wallR+mirror(picture('19.')),-16,-28,18,36],darkL:[wall+picture('25.'),-2,-28,18,36],darkR:[wallR+mirror(picture('25.')),-16,-28,18,36],
  sconceL:[wall+SCONCE,-2,-24,26,30],sconceR:[wallR+mirror(SCONCE),-24,-24,26,30],
  sconceF:[wallF+`{vec3 f=front(p);put(box_(f,vec3(-1.,-.5,5.),vec3(1.,0.,13.),MF,.3),8.);for(int i=0;i<2;i++){float s=i==0?-7.:7.;put(length((f-vec3(clamp(f.x,min(0.,s),max(0.,s)),-1.1,5.6-abs(clamp(f.x,min(0.,s),max(0.,s)))*.12))*MF)-.5,8.);vec3 q=(f-vec3(s,-1.1,9.))*MF;put((length(q/vec3(2.6,2.6,3.9))-1.)*2.6,22.);put(max(length(q.xy)-1.4,abs(q.z+4.)-.7),8.);}}`,-14,-20,28,24],
  bookcase:[floor+SHELL,-9,-46,34,50],
  fire0:[FIREPLACE(1),-8,-62,54,66],fire1:[FIREPLACE(4.3),-8,-62,54,66],fire2:[FIREPLACE(8.1),-8,-62,54,66],
  tableB:[floor+table(15,33),-3,-34,54,46],tableA:[floor+table(33,15),-3,-26,54,46],tableS:[floor+table(15,16.5),-3,-28,38,42],
  tableF:['put((p.z+3.)*M.z,0.);put((4.2-front(p).y)*2.,0.);'+`{vec3 f=front(p);put(box_(f,vec3(.2,-9.,8.),vec3(31.8,4.,9.4),MF,.3),1.1);put(fb(f,vec3(1.,-8.4,6.4),vec3(31.,-7.9,8.2)),2.1);put(fb(f,vec3(1.,-8.6,-3.),vec3(2.8,-7.8,8.)),3.3);put(fb(f,vec3(29.2,-8.6,-3.),vec3(31.,-7.8,8.)),3.3);}`,0,-16,32,34],
  desk:[floor+DESK,-3,-46,54,60],safe:[floor+SAFE,-3,-38,40,50],chair:[floor+CHAIR,-9,-27,18,33],altar:[floor+ALTAR,-3,-46,64,72],
  arch:[floor+ARCH,0,-66,32,70],notices:[wallR+mirror(NOTICES),-22,-36,26,40],
  banner:[wallF+BANNER,-18,-50,36,54],
  officer:[wallF+`{vec3 f=front(p);put(max(box_(f,vec3(-10.,-.7,0.),vec3(10.,0.,24.),MF,.4),-box_(f,vec3(-8.,-3.,2.),vec3(8.,-.0,22.),MF,.1)),8.);put(fb(f,vec3(-8.4,-.42,1.6),vec3(8.4,0.,22.4)),28.);}`,-13,-27,26,31],
  toilet:[wall+floor+TOILET,-3,-60,36,70],shower:[wallR+mirror(SHOWER),-12,-36,24,44],
};
/* what is in front of somebody in the lower bunk */
MODELS.bedTop=[floor+BED.replace('int k=0;','int k=1;').replace('i<4;i++){','i<4;i++){if(i==2)continue;')+'put(bx(p,vec3(.6,-.2,3.8),vec3(26.6,1.,9.8)),2.1);put(bx(p,vec3(26.,.4,3.8),vec3(27.2,16.4,9.8)),2.2);',...MODELS.bed.slice(1)];
/* doorways without a door */
MODELS.passR=[floor+mirror(LEFT+FRAME+PASSAGE+BEYOND),...MODELS.frameR.slice(1)];MODELS.passF=[MODELS.frameF[0].split('\n')[0]+'}',...MODELS.frameF.slice(1)];
const{ITEMLIB,ITEMS}=require('./items.js'),{FLOORLIB,FLOORS}=require('./floor.js');Object.assign(MODELS,ITEMS,FLOORS);
module.exports={LIB:LIB+ITEMLIB+FLOORLIB,MODELS};
