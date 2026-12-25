/* Colditz Escape Enhanced: the HD castle view.
   Copyright (C) 2026 contributors. GNU GPL, version 3 or later. Put into the page by web/build.py.

   The engine gives a bitmap of the castle without people, and a list of who stands where (ce_scene in
   port/colditz_embed.h). Every frame goes through these steps:
   1. the visible part of the castle is redrawn several times larger, with 5xBR, and its edges are drawn as
      smooth lines (only when the engine made a step)
   2. it is put on the screen at a sub-pixel position, with surface texture, light and shadows
   3. people are drawn from back to front, as distance fields that can be blended from one pose to the next
   4. the parts of the castle that stand in front of somebody are drawn again on top */
function createRenderer(gl,e,buffer,materials,art){
const WW=640,WH=360,PAD=8,UP=4,FINE=6,RANGE=20,MAX_SPRITES=110,MAX_SHADOWS=16,MAX_LIGHTS=4,POSE_MS=125,TURN_MS=70;

/* ---- Shaders ---- */
const FULL=`#version 300 es
out vec2 uv;void main(){uv=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));gl_Position=vec4(uv*2.-1.,0.,1.);}`;
/* The artists mixed two colours in a chequerboard to get a third: do that mix for real */
const CLEAN=`#version 300 es
precision highp float;precision highp int;uniform sampler2D pic;out vec4 color;
#define P(x,y) texelFetch(pic,clamp(at+ivec2(x,y),ivec2(0),ivec2(${WW-1},${WH-1})),0).rgb
float same(vec3 a,vec3 b){return step(dot(abs(a-b),vec3(1.)),.02);}
void main(){ivec2 at=ivec2(gl_FragCoord.xy);vec3 E=P(0,0),n=P(0,-1),s=P(0,1),w=P(-1,0),e=P(1,0);
 vec3 N=same(n,s)+same(n,w)+same(n,e)>=2.?n:s;
 float sides=same(N,n)+same(N,s)+same(N,w)+same(N,e),corners=same(E,P(-1,-1))+same(E,P(1,-1))+same(E,P(-1,1))+same(E,P(1,1));
 bool mixed=sides>2.5&&corners>2.5&&same(E,N)<.5&&dot(abs(E-N),vec3(.333))<.4;color=vec4(mixed?(E+N)*.5:E,1.);}`;
/* 5xBR v3.7c (squared), Copyright (C) 2011, 2012 Hyllian/Jararaca, GLSL by crazy46guy. GNU GPL, version 2 or later. */
const XBR=`#version 300 es
precision highp float;precision highp int;
uniform sampler2D pic;uniform ivec2 from;uniform float k;out vec4 color;
float L(vec3 c){return dot(c,48.*vec3(.299,.587,.114));}
vec4 L4(vec3 a,vec3 b,vec3 c,vec3 d){return vec4(L(a),L(b),L(c),L(d));}
vec4 df(vec4 a,vec4 b){return abs(a-b);}
vec4 cl(vec4 a,vec4 b){return vec4(lessThan(df(a,b),vec4(15.)));}
vec4 ne(vec4 a,vec4 b){return vec4(notEqual(a,b));}
vec4 no(vec4 a){return 1.-a;}
vec4 wd(vec4 a,vec4 b,vec4 c,vec4 d,vec4 e,vec4 f,vec4 g,vec4 h){return df(a,b)+df(a,c)+df(d,e)+df(d,f)+4.*df(g,h);}
#define P(x,y) texelFetch(pic,clamp(at+ivec2(x,y),ivec2(0),ivec2(${WW-1},${WH-1})),0).rgb
void main(){
 vec2 t=gl_FragCoord.xy/k,fp=fract(t);ivec2 at=from+ivec2(floor(t));
 vec3 A1=P(-1,-2),B1=P(0,-2),C1=P(1,-2),A=P(-1,-1),B=P(0,-1),C=P(1,-1),D=P(-1,0),E=P(0,0),F=P(1,0),G=P(-1,1),H=P(0,1),I=P(1,1);
 vec3 G5=P(-1,2),H5=P(0,2),I5=P(1,2),A0=P(-2,-1),D0=P(-2,0),G0=P(-2,1),C4=P(2,-1),F4=P(2,0),I4=P(2,1);
 vec4 b=L4(B,D,H,F),c=L4(C,A,G,I),e=L4(E,E,E,E),d=b.yzwx,f=b.wxyz,g=c.zwxy,h=b.zwxy,i=c.wxyz;
 vec4 i4=L4(I4,C1,A0,G5),i5=L4(I5,C4,A1,G0),h5=L4(H5,F4,B1,D0),f4=h5.yzwx,K=vec4(1.,-1.,-1.,1.),W=vec4(.5/k);
 #define EDGE(v,t) smoothstep(t-W*1.5,t+W*1.5,v)
 vec4 fx=EDGE(K*fp.y+vec4(1.,1.,-1.,-1.)*fp.x,vec4(1.5,.5,-.5,.5));
 vec4 fl=EDGE(K*fp.y+vec4(.5,2.,-.5,-2.)*fp.x,vec4(1.,1.,-.5,0.));
 vec4 fu=EDGE(K*fp.y+vec4(2.,.5,-2.,-.5)*fp.x,vec4(2.,0.,-1.,.5));
 vec4 l1=ne(e,f)*ne(e,h)*min(vec4(1.),no(cl(f,b))*no(cl(f,c))+no(cl(h,d))*no(cl(h,g))+cl(e,i)*min(vec4(1.),no(cl(f,f4))*no(cl(f,i4))+no(cl(h,h5))*no(cl(h,i5)))+cl(e,g)+cl(e,c));
 vec4 ed=vec4(lessThan(wd(e,c,g,i,h5,f4,h,f),wd(h,d,i5,f,i4,b,e,i)))*l1;
 vec4 el=vec4(lessThanEqual(2.*df(f,g),df(h,c)))*ne(e,g)*ne(d,g),eu=vec4(greaterThanEqual(df(f,g),2.*df(h,c)))*ne(e,c)*ne(b,c);
 vec4 w=ed*max(fx,max(el*fl,eu*fu));bvec4 px=lessThanEqual(df(e,f),df(e,h));
 vec3 r=E;r=mix(r,px.x?F:H,w.x);r=mix(r,px.y?B:F,w.y);r=mix(r,px.z?D:B,w.z);r=mix(r,px.w?H:D,w.w);color=vec4(r,1.);}`;

/* Slanted lines are still steps after that. So find out which way the edges run, smooth along them, and then make them crisp again.
   FLOW: the direction, as a structure tensor, at the size of the original */
const FLOW=`#version 300 es
precision highp float;precision highp int;uniform sampler2D pic;out vec4 color;
float L(ivec2 p){ivec2 m=textureSize(pic,0)-1;return dot(sqrt(texelFetch(pic,clamp(p,ivec2(0),m),0).rgb),vec3(.35,.45,.2));}
void main(){ivec2 at=ivec2(gl_FragCoord.xy);vec3 t=vec3(0.);float v[49];
 for(int y=0;y<7;y++)for(int x=0;x<7;x++)v[y*7+x]=L(at+ivec2(x-3,y-3));
 for(int y=1;y<6;y++)for(int x=1;x<6;x++){int i=y*7+x;vec2 g=vec2(v[i-6]+2.*v[i+1]+v[i+8]-v[i-8]-2.*v[i-1]-v[i+6],v[i+6]+2.*v[i+7]+v[i+8]-v[i-8]-2.*v[i-7]-v[i-6])*.25;
  vec2 d=vec2(x-3,y-3);t+=vec3(g*g,g.x*g.y)*exp(-dot(d,d)*.3);}
 t/=max(max(t.x,t.y),.02);color=vec4(t.xy,t.z*.5+.5,1.);}`;
const WAY=`#version 300 es
precision highp float;precision highp int;uniform sampler2D pic,flow;uniform vec4 where;out vec4 color;
/* where: this pass' pixels for one of the original, and the original's position of the corner */
vec3 way(vec2 p){vec3 t=texture(flow,p/vec2(textureSize(flow,0))).xyz;t.z=t.z*2.-1.;float d=sqrt((t.x-t.y)*(t.x-t.y)+4.*t.z*t.z),l=(t.x+t.y+d)*.5;
 vec2 e=abs(t.z)>.004?vec2(t.z,l-t.x):t.x>=t.y?vec2(0.,1.):vec2(-1.,0.);if(abs(t.z)>.004)e=normalize(vec2(l-t.y,t.z)).yx*vec2(-1.,1.);
 return vec3(e,smoothstep(.62,.93,d/(t.x+t.y+.03)));}`;
const ALONG=WAY+`
void main(){vec2 at=gl_FragCoord.xy,p=at/where.x+where.yz,size=vec2(textureSize(pic,0));vec3 w=way(p);vec4 s=texture(pic,at/size);float n=1.,spot=0.;
 if(w.z>.02){vec2 a=p,b=p,da=w.xy,db=-w.xy;
  for(int i=1;i<=5;i++){float k=exp(-float(i*i)*.09);
   a+=da*.5*w.z;b+=db*.5*w.z;s+=k*(texture(pic,(a-where.yz)*where.x/size)+texture(pic,(b-where.yz)*where.x/size));n+=2.*k;
   vec3 q=way(a);da=dot(q.xy,da)<0.?-q.xy:q.xy;q=way(b);db=dot(q.xy,db)<0.?-q.xy:q.xy;}
  /* a step in a line has its colour on one side at least */
  vec3 o=texture(pic,at/size).rgb;float ea=length(texture(pic,(p+w.xy*1.6-where.yz)*where.x/size).rgb-o),eb=length(texture(pic,(p-w.xy*1.6-where.yz)*where.x/size).rgb-o);spot=smoothstep(.15,.3,min(ea,eb));}
 vec3 o=texture(pic,at/size).rgb;s/=n;
 /* a small spot, like an eye or a door handle, is not part of a line: leave it */
 float gone=length(o-s.rgb);color=vec4(mix(s.rgb,o,smoothstep(.16,.3,gone)*spot),1.);}`;
const ACROSS=WAY+`
uniform sampler2D shape;uniform float useShape;
void main(){vec2 at=gl_FragCoord.xy,size=vec2(textureSize(pic,0));vec3 w=way(at/where.x+where.yz);vec2 n=vec2(-w.y,w.x)*where.x*.62;
 vec3 c=texture(pic,at/size).rgb,a=texture(pic,(at+n)/size).rgb,b=texture(pic,(at-n)/size).rgb,d=b-a;float l=dot(d,d),f=dot(c-a,d)/max(l,1e-4),r=.9/where.x;
 vec3 e=mix(a,b,smoothstep(.5-r,.5+r,f));
 /* only where the colour goes from one side to the other: a thin line is something else */
 float off=length(c-mix(a,b,clamp(f,0.,1.)))/(sqrt(l)+.02);
 color=vec4(mix(c,e,w.z*smoothstep(.004,.02,l)*(1.-smoothstep(.12,.35,off))),1.);if(useShape>.5)color.a=texture(shape,at/size).a;}`;

/* The Remake graphics. pic: the castle, with every surface in its plain colour. stuff: what each original pixel is made of (materials.py) */
const REMAKE=`#version 300 es
precision highp float;precision highp int;uniform sampler2D pic,stuff,plain;uniform vec4 where;uniform vec2 zero;out vec4 color;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float px;
float line(float d,float w){return 1.-smoothstep(w,w+px*1.3,abs(d));}
int stuffAt(ivec2 i){return int(texelFetch(stuff,clamp(i,ivec2(0),ivec2(${WW-1},${WH-1})),0).r*255.+.5);}
bool ground(int m){return m>0&&m<6||m==13;}
/* A board: where across it (0 to 1), and along it */
float board(float v,float along,float size,float id,float seam){
 float grain=noise(vec2(along*.09+id*17.,v*size*2.6+id*5.))*.6+noise(vec2(along*.35,v*size*7.+id*9.))*.4,ring=sin((v*size+1.6*noise(vec2(along*.05+id*7.,v*1.3+id)))*5.5);
 float k=noise(vec2(along*.045+id*31.,id*3.7));vec2 q=vec2((fract(along*.045+id*.7)-.5)*22.,(v-.5-.2*(k-.5))*size);float knot=step(.66,hash(vec2(floor(along*.045+id*.7),id)))*(1.-smoothstep(.2,1.3,length(q*vec2(.6,1.2))));
 float t=(.8+.34*hash(vec2(id,3.1)))*(.86+.24*grain+.035*ring)*(1.-.42*knot);
 float d=min(v,1.-v)*size;t*=1.-.72*(1.-smoothstep(seam,seam+max(px,.16),d));t*=1.+.17*(1.-smoothstep(0.,.55,abs(v*size-seam-.45)));return t;}
void main(){
 px=1./where.x;vec2 w=gl_FragCoord.xy*px+where.yz,p=w-zero;ivec2 at=ivec2(floor(w));vec3 c=texture(pic,gl_FragCoord.xy/vec2(textureSize(pic,0))).rgb;
 int m=0;float best=1e3,off=1.;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 i=clamp(at+ivec2(x,y),ivec2(0),ivec2(${WW-1},${WH-1}));vec3 d=abs(texelFetch(plain,i,0).rgb-c);float e=d.r+d.g+d.b,s=e+.035*length(vec2(i)+.5-w);if(s<best){best=s;off=e;m=stuffAt(i);}}
 float a=p.x*.5+p.y,b=p.y-p.x*.5,t=1.;vec3 tint=vec3(1.);vec2 q=p+4000.;
 if(m==1){ /* floor boards */
  float r=floor(b/5.4),v=fract(b/5.4),l=(a+hash(vec2(r,1.7))*90.)/54.,n=floor(l),x=(l-n)*54.;t=board(v,a,5.4,r*7.+n*3.1,.1);
  float j=min(x,54.-x);t*=1.-.68*line(j,.1);vec2 nail=vec2(j-1.6,(abs(v-.5)-.27)*5.4*.9);t*=1.-.6*(1.-smoothstep(.2,.2+px*1.3,length(nail)));tint=mix(vec3(1.06,1.,.92),vec3(.95,1.,1.06),hash(vec2(r,n)));t*=1.07;
 }else if(m==2||m==3){ /* cobbles */
  float r=floor(b/5.2),l=a/8.4+hash(vec2(r,9.))*.6+mod(r,2.)*.5,n=floor(l);vec2 f=vec2((l-n-.5)*8.4,(b/5.2-r-.5)*5.2);float h=hash(vec2(r,n)),h2=hash(vec2(n,r+7.));
  vec2 z=vec2(3.75-.5*h,2.2-.3*h2);vec2 e=abs(f-vec2(h2-.5,h-.5)*.35)-z+1.15;float d=length(max(e,0.))+min(max(e.x,e.y),0.)-1.15;d+=.3*(noise(q*.9)-.5);
  float dome=clamp(-d/1.5,0.,1.);vec2 g=f/z;float lit=dot(g,vec2(-.32,-.5));                              /* light from the upper left */
  t=mix(.36+.12*noise(q*2.1),(.86+.34*h)*(.72+.34*sqrt(dome)+.3*lit*(1.-.6*dome))*(.86+.18*noise(q*1.3)+.12*noise(q*4.7)),1.-smoothstep(-px,px*1.2,d));tint=mix(vec3(1.05,1.,.93),vec3(.93,.99,1.07),h2);t*=1.12;
 }else if(m==4||m==5){ /* grass */
  t=.62+.3*noise(q*.13)+.22*noise(q*.5);
  for(int k=0;k<3;k++){vec2 g=(q+float(k)*vec2(3.7,5.3))/vec2(1.5,3.);vec2 i=floor(g);
   for(int y=0;y<2;y++)for(int x=-1;x<2;x++){vec2 j=i+vec2(x,y);float h=hash(j+float(k)*13.),lean=(h-.5)*1.5;vec2 u=(g-j-vec2(h,-hash(j.yx)*.6))*vec2(1.5,3.);float up=clamp(-u.y/3.2+.3,0.,1.),e=abs(u.x-lean*up*up)-.3*(1.-up);
    if(u.y<1.&&u.y>-2.4)t=mix(t,.68+.75*up*(.6+.6*h),(1.-smoothstep(0.,px*1.3,e))*.8);}}
  c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.86,1.08,.5),.6);tint=mix(vec3(1.12,1.02,.75),vec3(.9,1.,.95),noise(q*.21));
 }else if(m==6||m==7){ /* rubble */
  vec2 g=q/vec2(7.4,5.2),i=floor(g);float d1=9.,d2=9.;vec2 id=i,o=vec2(0.);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=i+vec2(x,y);vec2 u=j+vec2(.18)+.64*vec2(hash(j),hash(j+37.))-g;vec2 s=abs(u)*vec2(1.,.95);float d=pow(pow(s.x,2.6)+pow(s.y,2.6),1./2.6);if(d<d1){d2=d1;d1=d;id=j;o=u;}else d2=min(d2,d);}
  float edge=(d2-d1)*5.+.5*(noise(q*1.1)-.5),h=hash(id+5.),dome=clamp(edge/2.2,0.,1.),lit=dot(o,vec2(.55,.8));
  t=(.74+.52*h)*(.7+.36*sqrt(dome)+.42*lit*(1.-.45*dome))*(.8+.22*noise(q*.8)+.2*noise(q*3.3));t=mix(.5+.14*noise(q*2.7),t,smoothstep(.35,.35+max(px*4.,.35),edge));
  tint=mix(vec3(1.09,1.01,.9),vec3(.93,.99,1.06),hash(id+91.));t*=1.1;
 }else if(m==8){ /* roof tiles */
  float r=floor(p.y/4.2),v=p.y/4.2-r,l=p.x/5.+mod(r,2.)*.5,n=floor(l),x=l-n-.5,h=hash(vec2(r,n));float e=v-(.98-1.1*x*x);
  if(e>0.){v=e;h=hash(vec2(r+1.,floor(l+.5)));}t=(.95+.6*h)*(.62+.7*v)*(.85+.25*noise(q*1.7));t*=1.-.55*line(e,.05);t*=1.-.35*line(abs(x)-.5,.04)*step(e,0.);tint=mix(vec3(1.1,.98,.9),vec3(.95,1.,1.05),h);t*=1.15;
 }else if(m==9){ /* wallpaper: stripes with a small flower */
  float x=mod(p.x,14.)-7.;t=.97+.1*step(abs(x),3.2)+.05*(noise(q*.3)-.5)+.05*(noise(q*5.)-.5);t*=1.-.13*line(abs(x)-3.2,.12);
  vec2 f=vec2(x,mod(p.y+floor(p.x/14.)*8.,16.)-8.);float an=atan(f.y,f.x),fl=length(f)-1.7-.75*cos(an*4.);t*=1.+.2*(1.-smoothstep(0.,px*1.5,fl))-.28*(1.-smoothstep(0.,px*1.5,length(f)-.55));t*=1.+.14*line(length(f*vec2(1.,.62))-3.6,.1);tint=vec3(1.03,1.,.94);t*=1.05;
 }else if(m==10||m==11){float r=floor(p.x/6.4);t=board(fract(p.x/6.4),p.y,6.4,r+3.,.12)*1.08;}
 else if(m==12){float r=floor(p.y/5.3),l=(p.x+hash(vec2(r,4.))*70.)/62.,n=floor(l);t=board(fract(p.y/5.3),p.x,5.3,r*5.+n,.14)*1.08;t*=1.-.6*line((l-n-.5)*62.,.12);}
 else if(m==13){ /* carpet */
  vec2 g=vec2(a/16.,b/16.),i=floor(g),f=abs(fract(g)-.5);float d=f.x+f.y;vec3 k=vec3(.17,.05,.055);k=mix(k,vec3(.045,.07,.19),1.-smoothstep(.40,.40+px*.1,d));k=mix(k,vec3(.62,.47,.2),line(d-.41,.012));
  k=mix(k,vec3(.52,.1,.08),1.-smoothstep(.2,.2+px*.1,d));k=mix(k,vec3(.62,.5,.26),line(d-.2,.01));k=mix(k,vec3(.66,.55,.32),1.-smoothstep(.055,.055+px*.1,d));k=mix(k,vec3(.6,.47,.22),1.-smoothstep(.03,.03+px*.1,length(f-.5)-.02));
  c=k*1.5;t=(.82+.2*sin(a*7.)*sin(b*7.)*min(1.,where.x/7.)+.2*noise(q*.4));
 }else if(m==14){ /* earth */
  float h=noise(q*.35)*1.2+noise(q*.9)*.6+noise(q*2.3)*.3,h2=noise((q+vec2(-.5,-.6))*.35)*1.2+noise((q+vec2(-.5,-.6))*.9)*.6+noise((q+vec2(-.5,-.6))*2.3)*.3;t=1.+(h2-h)*-1.1+.25*(h-1.);
  vec2 g=q/6.,i=floor(g);vec2 u=(fract(g)-.3-.4*vec2(hash(i),hash(i+9.)))*6.;float s=length(u*vec2(1.,1.35))-.5-1.1*hash(i+3.);if(hash(i+77.)>.55){float in_=1.-smoothstep(0.,px*1.4,s);t=mix(t*(1.-.35*(1.-smoothstep(0.,.7,s))),1.15-.24*(u.x+u.y*1.3),in_);tint=mix(tint,vec3(.86,1.,1.2),in_);}
 }else if(m>14){ /* plaster: brushed, a little stained, with a crack here and there */
  t=1.+.13*(noise(q*vec2(.07,.045))-.5)+.1*(noise(q*.4)-.5)+.07*(noise(q*vec2(1.2,3.6))-.5)+.05*(noise(q*6.)-.5);
  float k=abs(noise(q*.06+noise(q*.5)*.22)-.5);t*=1.-.2*(1.-smoothstep(.0,.0035+px*.012,k))*smoothstep(.52,.62,noise(q*.035+7.));tint=mix(vec3(1.07,1.,.9),vec3(1.),noise(q*.05));
 }else{ /* furniture and the rest: wood with a grain, worked stone, cloth */
  float hi=max(c.r,max(c.g,c.b)),sat=(hi-min(c.r,min(c.g,c.b)))/(hi+.02),warm=smoothstep(.02,.12,c.r-c.g)*step(c.b,c.g+.02)*smoothstep(.2,.5,sat),green=smoothstep(.02,.12,c.g-c.r);vec2 g=vec2(p.x+2.*p.y,p.x-2.*p.y);
  float wood=noise(vec2(g.x*.06,g.y*1.1))*.45+noise(vec2(g.x*.2,g.y*3.6))*.35+.12,stone=noise(q*.6)*.4+noise(q*2.2)*.3+noise(q*6.)*.2,cloth=.5+.12*sin(p.x*9.)*sin(p.y*9.)+.25*(noise(q*.5)-.5);
  t=1.+smoothstep(.02,.15,hi)*mix(mix((stone-.45)*.5,(wood-.5)*.55,warm),(cloth-.5)*.7,green);off=0.;
  /* the palette of 1991 had few colours: blankets become wool, and red wood brown */
  float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(.92,1.06,.66)+vec3(.012,.018,.008),green*.62);c=mix(c,mix(vec3(l)*vec3(1.42,.92,.55),c,.42),warm*.8);
  vec2 e=vec2(.7,0.)*where.x/vec2(textureSize(pic,0));vec2 v=gl_FragCoord.xy/vec2(textureSize(pic,0));
  /* edges that face the light catch it */
  float d=dot(texture(pic,v+e.x*vec2(.8,1.)*vec2(1.,float(textureSize(pic,0).x)/float(textureSize(pic,0).y))).rgb-texture(pic,v-e.x*vec2(.8,1.)*vec2(1.,float(textureSize(pic,0).x)/float(textureSize(pic,0).y))).rgb,vec3(.333));t*=1.-clamp(d*.5,-.16,.16);
 }
 /* it's darker where a wall or furniture meets the ground */
 bool g0=ground(m);float shade=1.;if(m>0){float s=g0?-1.:1.,f=fract(w.x-.5);int x0=int(floor(w.x-.5));shade=0.;
  for(int e=-1;e<3;e++){float o=0.;for(int k=0;k<7;k++){ivec2 i=ivec2(x0+e,at.y+int(s)*k);if(ground(stuffAt(i))!=g0){if(dot(texelFetch(plain,clamp(i,ivec2(0),ivec2(${WW-1},${WH-1})),0).rgb,vec3(1.))>.12)o=1.-clamp((abs(float(i.y)+(g0?1.:0.)-w.y))/7.,0.,1.);break;}}
   float u=abs(float(e)-f);shade+=o*max(0.,2.-u)*.25;}
  shade=1.-(g0?.42:.22)*shade*shade*(1.6-.6*shade);}
 if(m>0){float k=1.-smoothstep(.1,.3,off);c*=mix(vec3(1.),t*tint,k)*shade;}else c*=t;
 color=vec4(c,1.);}`;

/* A rectangle in castle pixels */
const RECT=`#version 300 es
uniform vec4 rect,view;out vec2 pos;
void main(){pos=rect.xy+vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*rect.zw;vec2 q=(pos-view.xy)*view.zw;gl_Position=vec4(q.x,-q.y,0.,1.);}`;
/* view: centre, and 2/size. Light and colour are shared by the castle and the people in it. */
const LIGHT=`#version 300 es
precision highp float;
uniform vec4 lights[${MAX_LIGHTS}];uniform vec4 lamp;uniform vec4 grade;uniform float fade;in vec2 pos;out vec4 color;
/* lamp: centre, radius, how much of it; grade: colour of the daylight, contrast */
vec3 shine(vec3 c){
 c=pow(c,vec3(.88));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.98);
 float d=length((pos-lamp.xy)*vec2(1.,1.35))/lamp.z;
 vec3 day=grade.rgb*mix(1.,mix(1.16,.62,smoothstep(.1,1.,d)),grade.a);
 vec3 candle=vec3(1.35,1.1,.8)*(1.-smoothstep(.25,1.,d));
 vec3 r=c*mix(day,candle,lamp.w);
 for(int i=0;i<${MAX_LIGHTS};i++){float a=length((pos-lights[i].xy)*vec2(1.,1.5))/95.,q=lights[i].z*exp(-a*a*3.);r+=c*vec3(1.5,.62,.18)*q+vec3(.05,.016,.0)*q;}
 return r*fade;
}`;
const CASTLE=LIGHT+`
uniform sampler2D pic,low,shape;uniform vec4 area,mask,lowmap;uniform vec3 shadows[${MAX_SHADOWS}];uniform float useMask,painted;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 float cut=1.;if(useMask>.5){cut=smoothstep(.485,.515,texture(shape,(pos-mask.xy)/mask.zw).a);if(cut<.01)discard;}
 vec3 c=texture(pic,(pos-area.xy)/area.zw).rgb;
 float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/(hi+.02),lit=smoothstep(.02,.15,hi);
 float s=0.;if(painted<.5){
 /* Surfaces: speckled stone and plaster, wood with a grain along the castle's diagonals, woven cloth and grass */
 vec2 p=pos+4000.;
 float stone=(noise(p*.9)+noise(p*2.3)*.8+noise(p*.17)*1.3)/3.1-.5;
 vec2 g=vec2(p.x+2.*p.y,p.x-2.*p.y);
 float wood=(noise(vec2(g.x*.12,g.y*1.7))+noise(vec2(g.x*.05,g.y*.7))+noise(p*.21))/3.-.5;
 float cloth=(noise(p*3.1)+noise(p*.35))/2.-.5;
 float warm=smoothstep(.02,.12,c.r-c.g)*step(c.b,c.g+.02),green=smoothstep(.02,.12,c.g-c.r);
 /* and what can only be seen close by */
 float grit=(noise(p*5.3)-.5)*.5+(noise(p*9.7)-.5)*.35,fibre=noise(vec2(g.x*.3,g.y*4.3))-.5;
 stone+=grit*.38;wood+=fibre*.3;cloth+=(noise(vec2(p.x*7.,p.y*2.))-.5)*.3;
 s=mix(mix(stone*.62,wood*.55,warm*smoothstep(.2,.5,sat)),cloth*.5,green);}
 c*=1.+s*lit*(1.-painted);
 /* Broad light and dark: corners get darker, and bright areas glow a little */
 vec2 q=(pos-lowmap.xy)*lowmap.zw;
 vec3 near=textureLod(low,q,3.).rgb,far=textureLod(low,q,4.6).rgb;float n=dot(near,vec3(.333)),f=dot(far,vec3(.333));
 c*=mix(1.,clamp(.72+.9*min(n,f)/(.12+.5*max(hi,.12)),.7,1.12),.8*lit);
 float sh=1.;for(int i=0;i<${MAX_SHADOWS};i++){vec2 v=(pos-shadows[i].xy)*vec2(1.,2.1);float a=length(v)/9.;sh=min(sh,1.-shadows[i].z*.62*(1.-smoothstep(.25,1.,a)));
  /* and a longer, fainter one away from the light */
  vec2 w=pos-shadows[i].xy-vec2(9.,-3.5);w=vec2(w.x*.93-w.y*.37,w.x*.37+w.y*.93);sh=min(sh,1.-shadows[i].z*.24*(1.-smoothstep(.3,1.,length(w*vec2(.075,.24)))));}
 c=shine(c*sh)+far*far*.16*fade*(1.-lamp.w);
 vec2 b=min(q,1.-q)*vec2(${WW}.,${WH}.);c*=smoothstep(2.,26.,min(b.x,b.y));
 color=vec4(c,1.)*cut;}`;
const PERSON=LIGHT+`
uniform sampler2D a,b;uniform vec4 ra,rb;uniform float t,soft;
void main(){
 vec2 ua=(pos-ra.xy)/ra.zw,ub=(pos-rb.xy)/rb.zw;
 vec4 p=texture(a,ua),q=texture(b,ub);
 if(any(notEqual(ua,clamp(ua,0.,1.))))p=vec4(q.rgb,0.);
 if(any(notEqual(ub,clamp(ub,0.,1.))))q=vec4(p.rgb,0.);
 float d=mix(p.a,q.a,t),o=smoothstep(.5-soft,.5+soft,d);if(o<.004)discard;
 /* colours come from whichever pose is solid here */
 float wa=(1.-t)*smoothstep(.42,.56,p.a)+.001,wb=t*smoothstep(.42,.56,q.a)+.001;
 vec3 c=(p.rgb*wa+q.rgb*wb)/(wa+wb);
 color=vec4(shine(c*1.04)*o,o);}`;
/* Furniture and doors: pictures that were made from 3D models (web/art), put on the castle. solid: leave out the soft shadows. */
const ART=`#version 300 es
precision highp float;uniform sampler2D pic;uniform vec4 map;uniform float solid,shape;in vec2 pos;out vec4 color;
void main(){vec4 c=texture(pic,pos*map.xy+map.zw);if(shape>.5){float a=smoothstep(.485,.515,c.a);color=vec4(c.rgb*a,a);}else color=c*mix(1.,smoothstep(.45,.55,c.a),solid);}`;
/* Somebody who was drawn by figures.js */
const FIGURE=LIGHT+`
uniform sampler2D a;uniform vec4 ra;void main(){vec4 p=texture(a,vec2(0.,1.)+(pos-ra.xy)/ra.zw*vec2(1.,-1.));if(p.a<.004)discard;color=vec4(shine(p.rgb/p.a)*p.a,p.a);}`;
const TEXT=`#version 300 es
precision highp float;uniform sampler2D pic;uniform float k;in vec2 uv;out vec4 color;
void main(){vec2 t=vec2(uv.x,1.-uv.y)*vec2(480.,272.),c=floor(t-.5)+.5,f=t-c;f=smoothstep(.5-.42,.5+.42,f);
 vec4 a=texelFetch(pic,ivec2(c),0),b=texelFetch(pic,ivec2(c)+ivec2(1,0),0),d=texelFetch(pic,ivec2(c)+ivec2(0,1),0),e=texelFetch(pic,ivec2(c)+ivec2(1),0);
 a.rgb*=a.a;b.rgb*=b.a;d.rgb*=d.a;e.rgb*=e.a;vec4 m=mix(mix(a,b,f.x),mix(d,e,f.x),f.y);float w=min(1.,.6/k*2.);
 color=m*smoothstep(.5-w*.5,.5+w*.5,max(m.a,max(max(a.a,b.a),max(d.a,e.a))*step(.02,m.a)*m.a));}`;

function program(vs,fs){
  const p=gl.createProgram();
  for(const[type,src]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const name=gl.getActiveUniform(p,i).name.replace('[0]','');u[name]=gl.getUniformLocation(p,name)}
  return{p,u};
}
function texture(min,mag){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,min],[gl.TEXTURE_MAG_FILTER,mag],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return t;
}
const clean=program(FULL,CLEAN),upscale=program(FULL,XBR),castle=program(RECT,CASTLE),person=program(RECT,PERSON),flowing=program(FULL,FLOW),along=program(FULL,ALONG),across=program(FULL,ACROSS),remake=program(FULL,REMAKE),figure=program(RECT,FIGURE),furniture=program(RECT,ART),menu=program(FULL,TEXT);
const raw=texture(gl.NEAREST,gl.NEAREST),world=texture(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),big=texture(gl.LINEAR,gl.LINEAR),rough=texture(gl.LINEAR,gl.LINEAR),smooth=texture(gl.LINEAR,gl.LINEAR),flow=texture(gl.LINEAR,gl.LINEAR),menuText=texture(gl.NEAREST,gl.NEAREST),target=gl.createFramebuffer();
gl.bindTexture(gl.TEXTURE_2D,world);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WW,WH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
gl.bindTexture(gl.TEXTURE_2D,flow);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WW,WH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
const EARTH=14,stuff=texture(gl.NEAREST,gl.NEAREST),plain=texture(gl.NEAREST,gl.NEAREST),figures=createFigures(gl,program,texture);
let bigW=0,bigH=0,fine=true,redrawn=false,tones=null,tonesOf=-1;
/* The mended patch in a floor: its picture also has some of the old floor around it */
const PILLAR=127,COVERS={177:2,178:4,179:3,180:5};   // the pillar of a tower is in its picture already: it only hides people. Covers of holes outside: which material
/* The art that takes the place of the furniture, once its picture is ready. quads: where it is in what was drawn last */
let atlas=null,artImage=null,quads=[];
function loadArt(){
  if(atlas||!art||loadArt.busy)return;loadArt.busy=true;
  const image=new Image;image.onload=()=>{
    atlas=texture(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);artImage=image;fresh=true;bigW=0;art.ready?.()};
  image.onerror=()=>console.warn('No furniture');image.src='data:image/webp;base64,'+art.picture;art.picture='';
}
/* What has to be drawn: model, its corner in the castle, the part of it that shows */
function furnish(cells){
  quads=[];const seen=new Set,twins=[];
  /* a covered hole stays hidden */
  const covers=now.items.filter(i=>!i.who&&COVERS[i.sprite]&&pixels(i.sprite)).map(i=>{const p=pixels(i.sprite);return[i.x+i.off+now.wx+p.w/2,i.y-p.h/2+now.wy]});
  for(let y=0,i=0;y<WH;y++)for(let x=0;x<WW;x++,i++){const v=cells[i]-1;if(v<0||(v&31&&x)||(v>>5&15&&y))continue;
    const parts=art.tiles[v>>9];if(!parts)continue;const x0=x-(v&31),y0=y-(v>>5&15),key=x0+','+y0;if(seen.has(key))continue;seen.add(key);if(covers.some(c=>Math.abs(c[0]-x0-16)<12&&Math.abs(c[1]-y0-8)<7))continue;
    for(const[m,sx,sy]of parts){const[a,b,w,h]=art.boxes[m],l=Math.max(0,a-sx),u=Math.max(0,b-sy),r=Math.min(32,a+w-sx),d=Math.min(16,b+h-sy);
      if(l<r&&u<d)quads.push({x:x0+l,y:y0+u,w:r-l,h:d-u,sx:sx+l,sy:sy+u,t:atlas});twins.push([m,x0-sx,y0-sy])}}
  for(const i of now.items){if(i.who||i.sprite===PILLAR)continue;const s=art.sprites[i.sprite],p=pixels(i.sprite);if(!p)continue;const x=i.x+i.off+now.wx,y=Math.floor(i.y-p.h+now.wy);
    if(s){const[m,sx,sy,x0,y0,x1,y1]=s,twin=twins.some(t=>t[0]===m&&Math.abs(t[1]-x+sx)<2.5&&Math.abs(t[2]-y+sy)<2.5);quads.push({x:x+x0,y:y+y0,w:x1-x0,h:y1-y0,sx:sx+x0,sy:sy+y0,t:atlas,solid:twin})}
    else if(!COVERS[i.sprite]){const q={x,y,w:p.w,h:p.h,sprite:i.sprite};if(quads.some(a=>a.x<x+p.w&&x<a.x+a.w&&a.y<y+p.h&&y<a.y+a.h))quads.push(q)}}
}
function drawFurniture(K,rx,ry){
  const list=quads.filter(q=>q.x<rx+bigW/K&&q.x+q.w>rx&&q.y<ry+bigH/K&&q.y+q.h>ry);for(const q of list)if(q.sprite){const o=getSprite(q.sprite);q.t=o&&o.t}
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,big,0);gl.viewport(0,0,bigW,bigH);gl.useProgram(furniture.p);
  const u=furniture.u;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(u.pic,0);gl.uniform4f(u.view,rx+bigW/K/2,ry+bigH/K/2,2*K/bigW,-2*K/bigH);
  const aw=artImage.width/art.unit,ah=artImage.height/art.unit;gl.activeTexture(gl.TEXTURE0);
  for(const q of list){if(!q.t)continue;gl.bindTexture(gl.TEXTURE_2D,q.t);gl.uniform4f(u.rect,q.x,q.y,q.w,q.h);gl.uniform1f(u.solid,q.solid?1:0);gl.uniform1f(u.shape,q.sprite?1:0);
    if(q.sprite){const w=q.w+2*PAD,h=q.h+2*PAD;gl.uniform4f(u.map,1/w,1/h,(PAD-q.x)/w,(PAD-q.y)/h)}else gl.uniform4f(u.map,1/aw,1/ah,(q.sx-q.x)/aw,(q.sy-q.y)/ah);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.disable(gl.BLEND);
}
/* The castle with every surface in its plain colour, and what those surfaces are */
const ids=new Uint8Array(WW*WH),flat=new Uint32Array(WW*WH);
function sortOut(){
  const world=new Uint32Array(buffer(),e.ce_world(),WW*WH),cells=new Uint32Array(buffer(),e.ce_world_cells(),WW*WH);
  if(tonesOf!==palette){tonesOf=palette;tones=[0,...materials.tones.map(t=>e.ce_cell_mean(t)>>>0)]}
  if(atlas){ /* the castle without its furniture, and then the things that have no new picture */
    const tiles=new Uint32Array(buffer(),e.ce_tiles_cells(),WW*WH),own=[];
    for(let i=0;i<ids.length;i++){const v=tiles[i]-1;if(v<0){ids[i]=0;flat[i]=0xff000000;continue}
      const t=v>>9,m=art.map[t]?art.map[t][v&511]:materials.map[v];if(m===255){ids[i]=0;flat[i]=0xff000000;continue}ids[i]=m;if(m)flat[i]=tones[m];else{const p=own[t]||(own[t]=new Uint32Array(buffer(),e.ce_cell_pixels(t),512));flat[i]=(p[v&511]|0xff000000)>>>0}}
    for(const i of now.items){if(i.who||art.sprites[i.sprite])continue;const p=pixels(i.sprite);if(!p)continue;const x0=i.x+i.off+now.wx,y0=Math.floor(i.y-p.h+now.wy);
      for(let y=Math.max(0,-y0);y<p.h&&y0+y<WH;y++)for(let x=Math.max(0,-x0);x<p.w&&x0+x<WW;x++){const c=p.s[y*p.w+x];if(!c)continue;const j=(y0+y)*WW+x0+x,cover=COVERS[i.sprite]||0,r=cover?Math.hypot((x-15.5)/13,(y-7.5)/6.4):0;ids[j]=cover;flat[j]=cover?r<1.08&&r>.9?0xff000000|(tones[cover]&0xfefefe)>>>1:tones[cover]:c}}
    furnish(tiles);
  }else for(let i=0;i<ids.length;i++){const m=cells[i]?materials.map[cells[i]-1]:0;ids[i]=m;flat[i]=m?tones[m]:world[i]}
  /* A tunnel is nothing but earth: there, the light and the shade of the original show the way */
  for(let i=5*WW;i<ids.length-5*WW;i++)if(ids[i]===EARTH){let r=0,g=0,b=0,n=0;
    for(let y=-2;y<3;y++)for(let x=-3;x<4;x++){const j=i+y*WW+x;if(ids[j]!==EARTH)continue;const c=world[j];r+=c&255;g+=c>>8&255;b+=c>>16&255;n++}
    const lit=v=>Math.min(255,v/n*1.45+8|0);flat[i]=(0xff000000|lit(b)<<16|lit(g)<<8|lit(r))>>>0}
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,stuff);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,WW,WH,0,gl.RED,gl.UNSIGNED_BYTE,ids);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.bindTexture(gl.TEXTURE_2D,plain);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WW,WH,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(flat.buffer));return new Uint8Array(flat.buffer);
}
const empty=(t,w,h)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)};
/* Is the visible part of the castle different from the last one that was drawn? */
let last=null,lastX=-1,lastY=-1;
function changed(rx,ry){
  const p=new Uint32Array(buffer(),e.ce_world(),WW*WH);let same=last&&rx===lastX&&ry===lastY;
  for(let i=0;same&&i<p.length;i++)same=p[i]===last[i];if(same)return false;
  last=last||new Uint32Array(WW*WH);last.set(p);lastX=rx;lastY=ry;return true;
}
/* One pass over a whole texture. inputs: [name, texture]... */
function pass(q,to,w,h,inputs,set){
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,to,0);gl.viewport(0,0,w,h);gl.useProgram(q.p);
  inputs.forEach(([name,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(q.u[name],i)});set?.(q.u);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.activeTexture(gl.TEXTURE0);
}

/* ---- Sprites ---- */
/* Doubles a picture without blurring it (Scale2x) */
function scale2x(s,w,h){
  const d=new Uint32Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,E=s[i],B=y?s[i-w]:0,H=y<h-1?s[i+w]:0,D=x?s[i-1]:0,F=x<w-1?s[i+1]:0,o=(y*2*w+x)*2;
    const on=B!==H&&D!==F;
    d[o]=on&&D===B?D:E;d[o+1]=on&&B===F?F:E;d[o+2*w]=on&&D===H?D:E;d[o+2*w+1]=on&&H===F?F:E}
  return d;
}
/* Copies a sprite from the engine: opaque pixels, or 0 */
function pixels(id){
  const p=e.web_sprite(id);if(!p)return null;
  const[w,h]=new Int32Array(buffer(),p,2),s=new Uint32Array(buffer(),p+8,w*h).slice();
  for(let i=0;i<s.length;i++)s[i]=s[i]>>>24>127?(s[i]|0xff000000)>>>0:0;
  return{w,h,s};
}
/* Squared distance to the nearest set pixel, one line at a time (Felzenszwalb and Huttenlocher) */
function distance(set,w,h){
  const INF=1e9,n=Math.max(w,h),f=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1),d=new Float64Array(w*h);
  for(let i=0;i<w*h;i++)d[i]=set[i]?0:INF;
  const line=(start,step,len)=>{
    for(let i=0;i<len;i++)f[i]=d[start+i*step];
    let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
    for(let q=1;q<len;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF}
    k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;const r=v[k];d[start+q*step]=(q-r)*(q-r)+f[r]}
  };
  for(let x=0;x<w;x++)line(x,w,h);for(let y=0;y<h;y++)line(y*w,1,w);
  return d;
}
let sprites=new Map,palette=-1;
/* Four times larger, with the distance to the outline as alpha: that stays sharp at any size, and shapes can be blended */
function getSprite(id){
  let o=sprites.get(id);if(o!==undefined)return o;
  const src=pixels(id);if(!src){sprites.set(id,null);return null}
  const{w,h}=src,W0=w+2*PAD,H0=h+2*PAD;let s=new Uint32Array(W0*H0);
  for(let y=0;y<h;y++)s.set(src.s.subarray(y*w,y*w+w),(y+PAD)*W0+PAD);
  s=scale2x(scale2x(s,W0,H0),W0*2,H0*2);
  const W=W0*UP,H=H0*UP,inside=new Uint8Array(W*H),outside=new Uint8Array(W*H);
  for(let i=0;i<s.length;i++){inside[i]=s[i]?1:0;outside[i]=s[i]?0:1}
  const din=distance(outside,W,H),dout=distance(inside,W,H),sd=new Float32Array(W*H),out=new Uint32Array(W*H);
  for(let i=0;i<sd.length;i++)sd[i]=(s[i]?Math.sqrt(din[i])-.5:.5-Math.sqrt(dout[i]));
  /* grow the colours outwards, so that none of the background gets in */
  for(let n=0;n<10;n++){const c=s.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!c[i])s[i]=c[i-1]||c[i+1]||c[i-W]||c[i+W]}}
  const ch=(v,b)=>v>>>b&255;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;
    const d=(4*sd[i]+2*(sd[i-1]+sd[i+1]+sd[i-W]+sd[i+W])+sd[i-W-1]+sd[i-W+1]+sd[i+W-1]+sd[i+W+1])/16;
    let c=0;for(const b of[0,8,16])c|=(4*ch(s[i],b)+ch(s[i-1]||s[i],b)+ch(s[i+1]||s[i],b)+ch(s[i-W]||s[i],b)+ch(s[i+W]||s[i],b)>>3)<<b;
    out[i]=(c|Math.max(0,Math.min(255,Math.round(127.5+d*127.5/RANGE)))<<24)>>>0}
  const t=texture(gl.LINEAR,gl.LINEAR);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(out.buffer));
  o={t:redraw(src.s,w,h,t),w,h};sprites.set(id,o);
  if(sprites.size>MAX_SPRITES)for(const[k,v]of sprites){if(k===id)continue;sprites.delete(k);if(v){gl.deleteTexture(v.t);break}}
  return o;
}
/* The colours again, in the same way as the castle. The outline is the one in shape's alpha. */
function redraw(src,w,h,shape){
  const W0=w+2*PAD,H0=h+2*PAD,W=W0*FINE,H=H0*FINE;let s=new Uint32Array(W0*H0);
  for(let y=0;y<h;y++)s.set(src.subarray(y*w,y*w+w),(y+PAD)*W0+PAD);
  for(let n=0;n<4;n++){const c=s.slice();for(let y=1;y<H0-1;y++)for(let x=1;x<W0-1;x++){const i=y*W0+x;if(!c[i])s[i]=c[i-1]||c[i+1]||c[i-W0]||c[i+W0]||0}}
  const blend=gl.isEnabled(gl.BLEND),view=gl.getParameter(gl.VIEWPORT);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);
  const a=texture(gl.NEAREST,gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W0,H0,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(s.buffer));
  const f=texture(gl.LINEAR,gl.LINEAR),b=texture(gl.LINEAR,gl.LINEAR),c=texture(gl.LINEAR,gl.LINEAR),t=texture(gl.LINEAR,gl.LINEAR);empty(f,W0,H0);for(const x of[b,c,t])empty(x,W,H);
  pass(flowing,f,W0,H0,[['pic',a]]);pass(upscale,b,W,H,[['pic',a]],u=>{gl.uniform2i(u.from,0,0);gl.uniform1f(u.k,FINE)});
  pass(along,c,W,H,[['pic',b],['flow',f]],u=>gl.uniform4f(u.where,FINE,0,0,0));
  pass(across,t,W,H,[['pic',c],['flow',f],['shape',shape]],u=>{gl.uniform4f(u.where,FINE,0,0,0);gl.uniform1f(u.useShape,1)});
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(...view);if(blend)gl.enable(gl.BLEND);for(const x of[a,b,c,f,shape])gl.deleteTexture(x);return t;
}
/* Where a sprite's texture goes, for somebody who stands at x,y */
const place=(o,x,y,off)=>[x+off-PAD,y-o.h-PAD,o.w+2*PAD,o.h+2*PAD];

/* ---- Scene ---- */
function readScene(previous){
  const v=new Int32Array(buffer(),e.ce_get_scene(previous),9+6*128),items=[];
  for(let i=0;i<v[8];i++){const o=9+6*i;items.push({sprite:v[o],who:v[o+1],x:v[o+2],y:v[o+3]/2,off:v[o+4],dir:v[o+5]})}
  return{room:v[0],prisoner:v[1],x:v[2],y:v[3]/2,wx:v[4],wy:v[5],outside:v[6],tunnel:v[7],items};
}
let now=null,before=null,fresh=true;
const poses=new Map,NO_SHADOWS=new Float32Array(3*MAX_SHADOWS);
/* The engine shows 8 poses a second. Keep the last two of everybody, to go from one to the other. */
function pose(it,t){
  const key=it.who;let p=poses.get(key);
  if(!p||t-p.seen>400||t<p.seen){p={a:it.sprite,b:it.sprite,offA:it.off,offB:it.off,t:t-1e4,dir:it.dir,ms:1,seen:t};poses.set(key,p)}
  p.seen=t;
  if(it.sprite!==p.b){p.a=p.b;p.offA=p.offB;p.b=it.sprite;p.offB=it.off;p.ms=it.dir===p.dir?POSE_MS:TURN_MS;p.dir=it.dir;p.t=t}
  p.m=Math.min(1,(t-p.t)/p.ms);return p;
}
const mix=(a,b,t)=>a+(b-a)*t;

/* Call after each step of the engine, or else nothing seems to move */
function step(){fresh=true}

/* view: {x,y,w,h} on the canvas in pixels from the bottom left, scale: pixels per castle pixel, and where the hero goes */
function draw(view,time){
  if(palette!==e.ce_palette()){for(const o of sprites.values())if(o)gl.deleteTexture(o.t);sprites=new Map;palette=e.ce_palette()}
  gl.disable(gl.BLEND);
  if(fresh){now=readScene(0);before=readScene(1)}
  const k=e.ce_scene_progress(),moved=before.room===now.room&&before.prisoner===now.prisoner&&Math.hypot(before.x-now.x,before.y-now.y)<12;
  const cx=moved?mix(before.x,now.x,k):now.x,cy=(moved?mix(before.y,now.y,k):now.y)-14,s=view.scale;
  const vw=view.w/s,vh=view.h/s;
  /* 1. The visible part of the castle, larger */
  const K=Math.max(3,Math.min(8,Math.ceil(s-.1))),rw=Math.min(WW,Math.ceil(vw)+6),rh=Math.min(WH,Math.ceil(vh)+6);
  const clampTo=(v,max)=>Math.max(0,Math.min(max,v));
  const rx=clampTo(Math.floor(now.x+now.wx-rw/2),WW-rw),ry=clampTo(Math.floor(now.y-14+now.wy-rh/2),WH-rh);
  if((fresh&&changed(rx,ry))||bigW!==rw*K||bigH!==rh*K){
    const source=redrawn?sortOut():new Uint8Array(buffer(),e.ce_world(),WW*WH*4);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,raw);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WW,WH,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,world,0);gl.viewport(0,0,WW,WH);gl.useProgram(clean.p);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.bindTexture(gl.TEXTURE_2D,world);gl.generateMipmap(gl.TEXTURE_2D);
    if(bigW!==rw*K||bigH!==rh*K){bigW=rw*K;bigH=rh*K;empty(big,bigW,bigH);empty(rough,fine||redrawn?bigW:1,fine||redrawn?bigH:1);empty(smooth,fine?bigW:1,fine?bigH:1)}
    pass(upscale,fine||redrawn?rough:big,bigW,bigH,[['pic',world]],u=>{gl.uniform2i(u.from,rx,ry);gl.uniform1f(u.k,K)});
    if(fine){
      const where=u=>gl.uniform4f(u.where,K,rx,ry,0);
      pass(flowing,flow,WW,WH,[['pic',world]]);pass(along,smooth,bigW,bigH,[['pic',rough],['flow',flow]],where);
      pass(across,redrawn?rough:big,bigW,bigH,[['pic',smooth],['flow',flow],['shape',flow]],u=>{where(u);gl.uniform1f(u.useShape,0)});
    }
    if(redrawn)pass(remake,big,bigW,bigH,[['pic',rough],['stuff',stuff],['plain',plain]],u=>{gl.uniform4f(u.where,K,rx,ry,0);gl.uniform2f(u.zero,now.wx,now.wy)});
    if(redrawn&&atlas)drawFurniture(K,rx,ry);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  fresh=false;
  /* People, and what gives light */
  const old=new Map(before.items.filter(i=>i.who).map(i=>[i.who,i])),shadows=new Float32Array(3*MAX_SHADOWS),lights=new Float32Array(4*MAX_LIGHTS);let ns=0,nl=0;
  for(const i of now.items){
    if(i.who===127){if(nl<MAX_LIGHTS){const q=time/1000+nl*7;lights.set([i.x+i.off+16,i.y-14,.62+.1*Math.sin(q*9.1)+.08*Math.sin(q*14.7+1)+.06*Math.sin(q*23.3),0],4*nl++)}continue}
    if(!i.who)continue;
    const o=old.get(i.who);i.px=i.x;i.py=i.y;
    if(moved&&o&&Math.hypot(o.x-i.x,o.y-i.y)<12){i.px=mix(o.x,i.x,k);i.py=mix(o.y,i.y,k)}
    if(i.who<128)i.pose=pose(i,time);
    if(i.who<128&&!now.tunnel&&i.sprite!==208&&ns<MAX_SHADOWS)shadows.set([i.px+i.off+6,i.py-2,1],3*ns++);
  }
  const vp=[cx,cy,2/vw,2/vh],hour=new Int32Array(buffer(),e.ce_get_panel(),2),h=hour[0]+hour[1]/60;
  /* Daylight outside: cool at night, warm around dawn and dusk */
  let day=[1.04,1,.95],deep=.75;
  if(now.outside){const n=Math.max(0,Math.min(1,h<12?(7.5-h)/2:(h-18.5)/2)),w=Math.exp(-(((h<12?h-7.5:h-18.3)/1.3)**2));day=[mix(1.03,.78,n)+.1*w,mix(1.02,.88,n),mix(.98,1.22,n)-.12*w];deep=.45+.3*n}
  const lamp=now.tunnel?[cx-14,cy+8,62+1.6*Math.sin(time/90)+1.2*Math.sin(time/47),1]:[cx,cy+8,Math.max(vw*.62,vh*.75),0],fade=e.ce_fade();
  const common=q=>{gl.useProgram(q.p);gl.uniform4fv(q.u.view,vp);gl.uniform4fv(q.u.lights,lights);gl.uniform4fv(q.u.lamp,lamp);gl.uniform4f(q.u.grade,...day,deep);gl.uniform1f(q.u.fade,fade)};
  const bind=(q,name,unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(q.u[name],unit)};
  /* 2. The castle */
  gl.viewport(view.x,view.y,view.w,view.h);common(castle);
  bind(castle,'pic',0,big);bind(castle,'low',1,world);bind(castle,'shape',2,world);
  gl.uniform4f(castle.u.area,rx-now.wx,ry-now.wy,rw,rh);gl.uniform4f(castle.u.lowmap,-now.wx,-now.wy,1/WW,1/WH);gl.uniform3fv(castle.u.shadows,shadows);gl.uniform1f(castle.u.useMask,0);gl.uniform1f(castle.u.painted,redrawn?1:0);
  gl.uniform4f(castle.u.rect,Math.max(cx-vw/2,rx-now.wx),Math.max(cy-vh/2,ry-now.wy),Math.min(vw,rw),Math.min(vh,rh));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  /* 3 and 4. People, and what is in front of them */
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);common(person);gl.uniform1f(person.u.soft,Math.min(.2,.7*UP/s*.5/RANGE));
  let asleep=0;const drawn=[],hit=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3];
  for(const i of now.items){
    if(i.who&&i.who!==127){if(i.sprite===208)asleep=1e3;
      const p=i.pose||{a:i.sprite,b:i.sprite,offA:i.off,offB:i.off,m:1};
      const f=redrawn&&i.who<128?figures.get(p.a,p.b,p.m,i.who,Math.max(3,Math.min(8,Math.ceil(s-.1)))):null;
      if(f){const r=[i.px+9+f.x,i.py-3.5+f.y,f.w,f.h];gl.useProgram(figure.p);common(figure);bind(figure,'a',0,f.t);gl.uniform4fv(figure.u.ra,r);gl.uniform4fv(figure.u.rect,r);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);drawn.push(r);continue}
      const a=getSprite(p.a)||getSprite(p.b),b=getSprite(p.b);if(!b)continue;
      const ra=place(a,i.px,i.py,p.offA),rb=place(b,i.px,i.py,p.offB),x=Math.min(ra[0],rb[0]),y=Math.min(ra[1],rb[1]),r=[x,y,Math.max(ra[0]+ra[2],rb[0]+rb[2])-x,Math.max(ra[1]+ra[3],rb[1]+rb[3])-y];
      gl.useProgram(person.p);bind(person,'a',0,a.t);bind(person,'b',2,b.t);gl.uniform4fv(person.u.ra,ra);gl.uniform4fv(person.u.rb,rb);gl.uniform1f(person.u.t,p.m);gl.uniform4fv(person.u.rect,r);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);drawn.push(r);
    }else if(drawn.length){
      const s=redrawn&&atlas&&(art.sprites[asleep+i.sprite]||art.sprites[i.sprite]),p=s&&pixels(i.sprite);let o,r,mask;
      if(p){const x=i.x+i.off,y=Math.floor(i.y-p.h);o={t:atlas};r=[x+s[3],y+s[4],s[5]-s[3],s[6]-s[4]];mask=[x-s[1],y-s[2],artImage.width/art.unit,artImage.height/art.unit]}
      else{o=getSprite(i.sprite);if(!o)continue;r=mask=place(o,i.x,i.y,i.off)}
      if(!drawn.some(d=>hit(d,r)))continue;
      gl.useProgram(castle.p);bind(castle,'pic',0,big);bind(castle,'low',1,world);bind(castle,'shape',2,o.t);gl.uniform1f(castle.u.useMask,1);gl.uniform3fv(castle.u.shadows,NO_SHADOWS);gl.uniform4fv(castle.u.mask,mask);gl.uniform4fv(castle.u.rect,r);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
  }
  gl.activeTexture(gl.TEXTURE0);
}
function drawMenu(x,y,w,h){
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,menuText);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,480,272,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(buffer(),e.ce_menu_layer(),480*272*4));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.viewport(x,y,w,h);gl.useProgram(menu.p);gl.uniform1f(menu.u.k,w/480);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
/* A sprite on a canvas, for buttons */
function icon(id,canvas,crop=0){
  if(redrawn&&artImage&&id>212&&id<217){const s=32*art.unit,c=canvas.getContext('2d'),p=pixels(id);canvas.width=canvas.height=192;c.drawImage(artImage,(id-213+.13)*s,(art.faces*art.unit+.05*s),s*.74,s*.74,0,0,192,192);return{w:p.w-2*crop,h:p.h-2*crop}}
  if(redrawn&&artImage&&id>230&&id<246){const[x,y]=art.icons[id-231],u=art.unit,w=(32-2*crop)*u,h=(16-2*crop)*u;canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(artImage,(x+crop)*u,(y+crop)*u,w,h,0,0,w,h);return{w:32-2*crop,h:16-2*crop}}
  const p=pixels(id);if(!p)return null;const w=p.w-2*crop,h=p.h-2*crop,c=new Uint32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)c[y*w+x]=p.s[(y+crop)*p.w+x+crop];
  const big=scale2x(scale2x(c,w,h),w*2,h*2);canvas.width=w*4;canvas.height=h*4;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(big.buffer),w*4,h*4),0,0);return{w,h};
}
return{step,draw,drawMenu,icon,setRedrawn(on){if(on)loadArt();if(redrawn!==on){redrawn=on;fresh=true;bigW=0}},setFine(on){if(fine!==on){fine=on;fresh=true;bigW=0}},scene:()=>now};
}
