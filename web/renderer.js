/* Colditz Escape Enhanced: the HD castle view.
   Copyright (C) 2026 contributors. GNU GPL, version 3 or later. Put into the page by web/build.py.

   The engine gives a bitmap of the castle without people, and a list of who stands where (ce_scene in
   port/colditz_embed.h). Every frame goes through these steps:
   1. the visible part of the castle is redrawn several times larger, with 5xBR, and its edges are drawn as
      smooth lines (only when the engine made a step)
   2. it is put on the screen at a sub-pixel position, with surface texture, light and shadows
   3. people are drawn from back to front, as distance fields that can be blended from one pose to the next
   4. the parts of the castle that stand in front of somebody are drawn again on top */
function createRenderer(gl,e,buffer){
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
uniform sampler2D pic,low,shape;uniform vec4 area,mask,lowmap;uniform vec3 shadows[${MAX_SHADOWS}];uniform float useMask;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 float cut=1.;if(useMask>.5){cut=smoothstep(.485,.515,texture(shape,(pos-mask.xy)/mask.zw).a);if(cut<.01)discard;}
 vec3 c=texture(pic,(pos-area.xy)/area.zw).rgb;
 float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/(hi+.02),lit=smoothstep(.02,.15,hi);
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
 float s=mix(mix(stone*.62,wood*.55,warm*smoothstep(.2,.5,sat)),cloth*.5,green);
 c*=1.+s*lit;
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
const clean=program(FULL,CLEAN),upscale=program(FULL,XBR),castle=program(RECT,CASTLE),person=program(RECT,PERSON),flowing=program(FULL,FLOW),along=program(FULL,ALONG),across=program(FULL,ACROSS),menu=program(FULL,TEXT);
const raw=texture(gl.NEAREST,gl.NEAREST),world=texture(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),big=texture(gl.LINEAR,gl.LINEAR),rough=texture(gl.LINEAR,gl.LINEAR),smooth=texture(gl.LINEAR,gl.LINEAR),flow=texture(gl.LINEAR,gl.LINEAR),menuText=texture(gl.NEAREST,gl.NEAREST),target=gl.createFramebuffer();
gl.bindTexture(gl.TEXTURE_2D,world);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WW,WH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
gl.bindTexture(gl.TEXTURE_2D,flow);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WW,WH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
let bigW=0,bigH=0,fine=true;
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
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,raw);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WW,WH,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(buffer(),e.ce_world(),WW*WH*4));
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,world,0);gl.viewport(0,0,WW,WH);gl.useProgram(clean.p);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.bindTexture(gl.TEXTURE_2D,world);gl.generateMipmap(gl.TEXTURE_2D);
    if(bigW!==rw*K||bigH!==rh*K){bigW=rw*K;bigH=rh*K;empty(big,bigW,bigH);empty(rough,fine?bigW:1,fine?bigH:1);empty(smooth,fine?bigW:1,fine?bigH:1)}
    pass(upscale,fine?rough:big,bigW,bigH,[['pic',world]],u=>{gl.uniform2i(u.from,rx,ry);gl.uniform1f(u.k,K)});
    if(fine){
      const where=u=>gl.uniform4f(u.where,K,rx,ry,0);
      pass(flowing,flow,WW,WH,[['pic',world]]);pass(along,smooth,bigW,bigH,[['pic',rough],['flow',flow]],where);
      pass(across,big,bigW,bigH,[['pic',smooth],['flow',flow],['shape',flow]],u=>{where(u);gl.uniform1f(u.useShape,0)});
    }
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
    if(i.who<128&&!now.tunnel&&ns<MAX_SHADOWS)shadows.set([i.px+i.off+6,i.py-2,1],3*ns++);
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
  gl.uniform4f(castle.u.area,rx-now.wx,ry-now.wy,rw,rh);gl.uniform4f(castle.u.lowmap,-now.wx,-now.wy,1/WW,1/WH);gl.uniform3fv(castle.u.shadows,shadows);gl.uniform1f(castle.u.useMask,0);
  gl.uniform4f(castle.u.rect,Math.max(cx-vw/2,rx-now.wx),Math.max(cy-vh/2,ry-now.wy),Math.min(vw,rw),Math.min(vh,rh));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  /* 3 and 4. People, and what is in front of them */
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);common(person);gl.uniform1f(person.u.soft,Math.min(.2,.7*UP/s*.5/RANGE));
  const drawn=[],hit=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3];
  for(const i of now.items){
    if(i.who&&i.who!==127){
      const p=i.pose||{a:i.sprite,b:i.sprite,offA:i.off,offB:i.off,m:1},a=getSprite(p.a)||getSprite(p.b),b=getSprite(p.b);if(!b)continue;
      const ra=place(a,i.px,i.py,p.offA),rb=place(b,i.px,i.py,p.offB),x=Math.min(ra[0],rb[0]),y=Math.min(ra[1],rb[1]),r=[x,y,Math.max(ra[0]+ra[2],rb[0]+rb[2])-x,Math.max(ra[1]+ra[3],rb[1]+rb[3])-y];
      gl.useProgram(person.p);bind(person,'a',0,a.t);bind(person,'b',2,b.t);gl.uniform4fv(person.u.ra,ra);gl.uniform4fv(person.u.rb,rb);gl.uniform1f(person.u.t,p.m);gl.uniform4fv(person.u.rect,r);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);drawn.push(r);
    }else if(drawn.length){
      const o=getSprite(i.sprite);if(!o)continue;const r=place(o,i.x,i.y,i.off);if(!drawn.some(d=>hit(d,r)))continue;
      gl.useProgram(castle.p);bind(castle,'pic',0,big);bind(castle,'low',1,world);bind(castle,'shape',2,o.t);gl.uniform1f(castle.u.useMask,1);gl.uniform3fv(castle.u.shadows,NO_SHADOWS);gl.uniform4fv(castle.u.mask,r);gl.uniform4fv(castle.u.rect,r);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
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
  const p=pixels(id);if(!p)return null;const w=p.w-2*crop,h=p.h-2*crop,c=new Uint32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)c[y*w+x]=p.s[(y+crop)*p.w+x+crop];
  const big=scale2x(scale2x(c,w,h),w*2,h*2);canvas.width=w*4;canvas.height=h*4;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(big.buffer),w*4,h*4),0,0);return{w,h};
}
return{step,draw,drawMenu,icon,setFine(on){if(fine!==on){fine=on;fresh=true;bigW=0}},scene:()=>now};
}
