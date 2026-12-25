#!/usr/bin/env node
/* Draws the story pictures of sets.js with Chromium. Needs Playwright.
   Usage: pictures.js <folder> [-s <pixels wide>] [name...]: writes <folder>/<name>.png. Convert those to story/<name>.webp (960 wide, pass 720, quality 66) */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),NOISE=require('./noise.js'),S=require('./scenes.js'),{SETS,PAPER}=require('./sets.js'),{v,f}=S;
const WALLS=['','window','bunks','bar'];
const CASTLE=`{float w=1e3;p.z-=6.;
 vec3 q=p;float hill=(p.z+4.+.012*dot(p.xy,p.xy)*.35-1.6*noise(p*.09)*4.)*.6;put(hill,1018.);
 float b=1e3;
 #define HOUSE(X0,X1,YY,DP,H,R) {b=min(b,max(max(max(p.x-(X1),(X0)-p.x),abs(p.y-(YY))-(DP)),p.z-(H)));float rf=max(max(max(p.x-(X1)-.6,(X0)-.6-p.x),abs(p.y-(YY))+(p.z-(H))*(DP)/(R)-(DP)-.6),(H)-p.z);w=min(w,rf*.7);}
 HOUSE(-52.,-18.,2.,9.,26.,11.)HOUSE(-20.,16.,-4.,10.,33.,13.)HOUSE(14.,50.,3.,9.,24.,10.)
 #define TOWER(XX,YY,RA,H,R) {float l=length(p.xy-vec2(XX,YY));b=min(b,max(l-(RA),p.z-(H)));w=min(w,max(l+(p.z-(H))*(RA+.8)/(R)-(RA)-.8,(H)-p.z)*.75);}
 TOWER(-19.,9.,5.2,40.,13.)TOWER(15.,8.,4.4,35.,11.)TOWER(-54.,4.,5.,24.,9.)TOWER(51.,6.,4.6,20.,9.)TOWER(-62.,16.,5.,13.,6.)TOWER(62.,16.,5.,13.,6.)
 b=min(b,max(max(abs(p.x)-60.,abs(p.y-15.)-1.5),p.z-8.));
 put(b,1019.);put(w,1020.);}`;
const SHADER=(o)=>{
  const men=o.people.map((x,i)=>S.person(i,x)),W=WALLS.indexOf(o.wall||'');
  return`#version 300 es
precision highp float;precision highp int;uniform vec2 res,off;out vec4 color;
${NOISE}
vec3 hair,skin,jaw,beret;float curl,tache,beard,pipe,part,brow,smile,shut;
const int WALL=${W};const vec3 LIGHT=${v(o.light)};const float SKY=${f(o.sky)},RIM=${f(o.rim||0)};
${S.TOOLS}
float rb3(vec3 p,vec3 a,vec3 b,float r){vec3 q=abs(p-(a+b)*.5)-(b-a)*.5+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
void look(int id){${men.map(m=>m.look).join('')}}
${S.FACE}
${S.HEAD}
${S.HATS}
void scene(vec3 p){D=1e3;Mt=0.;
${men.map(m=>m.t).join('\n')}
${o.things}${o.castle?CASTLE:''}}
float dist(vec3 p){scene(p);return D;}
${S.COLOURS.replace('vec3 cloth(',()=>`void frame(int id){${men.map(m=>m.frame).join('')}}\nvec3 cloth(`)}
float bars(vec2 u,vec2 h){vec2 e=abs(u)-h;if(max(e.x,e.y)>0.)return 0.;float k=h.x*2./5.;float x=abs(fract((u.x+h.x)/k)-.5)*k;return smoothstep(.45,.75,k*.5-x)*smoothstep(.5,.8,abs(u.y));}
vec3 stone(vec2 u,vec2 s){float r=floor(u.y/s.y);u.x+=s.x*.5*mod(r,2.)+hash(vec3(r,3.,1.))*2.;float n=floor(u.x/s.x);vec2 k=(vec2(fract(u.x/s.x),fract(u.y/s.y))-.5)*s;vec2 e=s*.5-abs(k);float h=hash(vec3(n,r,5.));return vec3(.52,.48,.43)*(.72+.4*h)*(.72+.5*fbm(vec3(u*.6,2.)))*(.45+.55*smoothstep(.05,.45,min(e.x,e.y)-.25*noise(vec3(u*1.5,1.))));}
vec3 boards(vec2 u,float w){float r=floor(u.x/w);return vec3(.4,.27,.16)*(.7+.4*hash(vec3(r,2.,4.))+.3*noise(vec3(u.x*3.,u.y*.25,r)))*(.3+.7*smoothstep(.02,.09,min(fract(u.x/w),1.-fract(u.x/w))));}
/* Things: the colour, how it shines, and light of its own */
vec3 thing(int m,vec3 p,vec3 N,out float g,out vec3 own){g=.05;own=vec3(0.);vec3 c=vec3(.5);
 if(m==1){vec2 u=p.xz;
  if(WALL==1){c=stone(u,vec2(9.,5.4));vec2 w=u-vec2(-24.,34.);if(max(abs(w.x)-7.6,abs(w.y)-7.6)<0.){c=vec3(.3,.28,.25);own=vec3(1.5,1.45,1.3)*bars(w,vec2(6.,6.));}}
  else if(WALL==2){c=vec3(.6,.57,.5)*(.75+.4*fbm(p*.25));vec2 w=u-vec2(-29.,31.);vec2 e=abs(w)-vec2(7.,9.);if(max(e.x,e.y)<1.){c=vec3(.34,.27,.18);if(max(e.x,e.y)<0.)own=vec3(1.3,1.25,1.1)*smoothstep(.35,.6,min(abs(w.x),abs(abs(w.y)-3.)))*(.85+.3*fbm(vec3(w*.3,1.)));}}
  else{c=p.z<19.?boards(u,3.4)*.8:vec3(.6,.5,.36)*(.8+.2*fbm(p*.3))*(.92+.08*step(.5,fract(u.x/5.)));if(abs(p.z-19.)<.7)c=vec3(.3,.19,.1);
   vec2 a=abs(vec2(abs(u.x+6.)-26.,u.y-40.))-vec2(5.,6.5);float e=max(a.x,a.y);if(e<0.)c=e>-.8?vec3(.28,.18,.09):mix(vec3(.75,.68,.5),vec3(.3,.32,.26),fbm(vec3(u*.35,u.x>0.?3.:8.)));}}
 else if(m==2)c=boards(p.xy,4.2);
 else if(m==3)c=vec3(.46,.32,.19)*(.72+.35*noise(vec3(p.x*.5,p.y*2.,p.z*2.))+.15*noise(p*2.));
 else if(m==4){c=vec3(.7,.68,.62)*(.85+.2*noise(p*3.));g=.9;}
 else if(m==5)c=${o.back||o.station?'vec3(.38,.36,.33)*(.8+.3*fbm(p*.5))':`stone(p.xy,vec2(5.,4.))*.95`};
 else if(m==6){c=stone(vec2(p.x+p.y,p.z),vec2(8.,4.6))*.9;${o.size[0]===148&&o.people.length>3?`vec2 w=vec2(mod(p.x+8.,26.)-13.,p.z-38.);if(p.y<-60.&&max(abs(w.x)-4.2,abs(w.y)-7.)<0.){c=vec3(.6,.57,.5);if(max(abs(w.x)-3.4,abs(w.y)-6.2)<0.)c=vec3(.07)+.4*step(min(abs(w.x),abs(abs(w.y)-2.2)),.25);}`:''}}
 else if(m==7){float n=fbm(p*.7);c=mix(vec3(.3,.25,.17),vec3(.36,.38,.2),smoothstep(.4,.6,n))*(.6+.7*fbm(p*2.4));}
 else if(m==8){vec3 q=normalize(p-vec3(-3.,3.,50.));c=vec3(.85,.8,.7);float l=min(min(abs(q.x*.7+q.z*.7),abs(q.y)),abs(abs(q.x*.7-q.z*.7)-.55));c*=.45+.55*smoothstep(.02,.06,l);g=.2;}
 else if(m==9)c=vec3(.5,.47,.41)*(.75+.4*fbm(p*.25));
 else if(m==10){c=p.z>0.?vec3(.8,.77,.7):vec3(.5);c*=.85+.25*noise(p*.8);if(p.x>-3.)c=vec3(.34,.33,.25)*(.8+.4*noise(p*.9));}
 else if(m==11){c=vec3(.1,.1,.105);g=1.1;}
 else if(m==12)c=vec3(.01);
 else if(m==13){vec3 q=p-${v(PAPER)};q.xy=mat2(.8,.6,-.6,.8)*q.xy;c=vec3(.93,.9,.8);if(abs(q.x)<2.4&&abs(q.z)<1.9&&fract(q.z*1.7)<.3&&noise(vec3(q.x*4.,floor(q.z*1.7),1.))>.35)c*=.35;}
 else if(m==14){c=vec3(.2,.2,.19);own=vec3(.16,.14,.11)+vec3(.55,.5,.4)*smoothstep(.55,.8,fbm(vec3(p.x*.13,p.z*.1,4.)))+.12*smoothstep(.4,.0,abs(fract((p.x+p.z)*.06)-.5));g=.6;}
 else if(m==15){c=vec3(.42,.26,.14)*(.7+.5*noise(vec3(p.x*.35,p.y*2.6,1.)));g=.55;}
 else if(m==16){c=vec3(.75,.74,.7);g=1.4;}
 else if(m==17){c=vec3(.8,.44,.1);g=1.;own=vec3(.3,.15,.03)*(.8+.4*noise(p*2.));}
 else if(m==21)c=vec3(.95,.92,.82)*(.88+.15*noise(p*4.));
 else if(m==18)c=vec3(.2,.2,.15)*(.6+.8*fbm(p*.35));
 else if(m==19){vec2 u=vec2(p.x+p.y*.3,p.z-6.);c=vec3(.62,.57,.48)*(.75+.4*fbm(p*.5));vec2 w=vec2(mod(u.x,4.6)-2.3,mod(u.y+1.,6.2)-3.1);vec2 id=floor(vec2(u.x/4.6,(u.y+1.)/6.2));if(p.y<14.&&N.y>.5&&max(abs(w.x)-.75,abs(w.y)-1.35)<0.&&u.y>4.){c=vec3(.05);if(hash(vec3(id,3.))>.78)own=vec3(1.5,1.2,.7);}}
 else if(m==20){c=vec3(.3,.24,.21)*(.7+.4*noise(p*vec3(1.,1.,3.)));}
 return c;}
vec3 behind(vec3 ro,vec3 rd,vec2 u){${o.castle?`float cl=fbm(vec3(u.x*2.2,u.y*5.,2.));vec3 c=vec3(.05,.055,.07)+vec3(.13)*smoothstep(.42,.75,cl);float r=length(u-vec2(.62,.4));c+=vec3(1.1)*smoothstep(.075,.068,r)*(1.-.35*fbm(vec3(u*22.,1.)))+.22*exp(-r*5.);if(hash(vec3(floor(gl_FragCoord.xy/2.),1.))>.9992)c+=.35;return c;`
    :o.station?`vec2 q=ro.xz+rd.xz*((-60.-ro.y)/rd.y);vec3 c=vec3(.3,.28,.25)*(.6+.5*fbm(vec3(q*.05,1.)));float x=mod(q.x+10.,46.)-23.;if(abs(q.y-36.)<9.&&abs(x)<17.){float k=abs(mod(x+17.,17.)-8.5);c=k<6.8?vec3(.75,.68,.5)*(.55+.4*fbm(vec3(q*.12,5.))):vec3(.13,.11,.1);}else if(q.y<52.&&q.y>2.)c=vec3(.17,.14,.12)*(.8+.3*noise(vec3(q.x*2.,q.y*.2,1.)));if(abs(q.y-22.)<.7)c=vec3(.5,.45,.35);return c*mix(.55,1.,smoothstep(-40.,30.,q.x))+vec3(.25)*pow(fbm(vec3(u*2.2,7.)),2.);`
    :`return mix(vec3(.62,.58,.5),vec3(.08,.075,.07),smoothstep(0.,1.25,length((u-vec2(-.1,.1))*vec2(1.,1.35))))*(.8+.4*fbm(vec3(u*2.,1.)));`}}
void main(){vec3 sum=vec3(0.);const vec3 E=${v(o.eye)};vec3 fw=normalize(${v(o.to)}-E),rt=normalize(${o.up?`vec3(1.,0.,0.)`:'vec3(-fw.y,fw.x,0.)'}),up=${o.up?v(o.up):'vec3(0.)'};${o.up?'up=normalize(up-fw*dot(up,fw));':'if(rt.x<0.)rt=-rt;up=normalize(vec3(0.,0.,1.)-fw*fw.z);'}
 for(int sy=0;sy<2;sy++)for(int sx=0;sx<2;sx++){vec2 fc=gl_FragCoord.xy-.25+.5*vec2(sx,sy),u=(fc*2.-res)/res.x;
  vec3 rd=normalize(fw+(rt*u.x+up*u.y)*${f(o.fov)}),p;float t=${o.castle?'90.':o.up?'8.':'14.'},far=${o.castle?'420.':'230.'};bool hit=false;
  for(int i=0;i<260;i++){p=E+rd*t;float d=dist(p);if(d<.0006*t){hit=true;break;}t+=d*.78;if(t>far)break;}
  vec3 r;if(!hit)r=behind(E,rd,u);else{
  scene(p);float M=Mt;vec2 e=vec2(1.,-1.)*max(.012,.0005*t);vec3 N=normalize(e.xyy*dist(p+e.xyy)+e.yyx*dist(p+e.yyx)+e.yxy*dist(p+e.yxy)+e.xxx*dist(p+e.xxx));
  vec3 c,own=vec3(0.);float g=.1,pw=22.,soft=0.;
  if(M>=1000.)c=thing(int(M-999.5),p,N,g,own);
  else{int id=int(M+.5)/32,k=int(M+.5)-32*id;look(id);frame(id);
   if(k>10){int m=k-10;vec3 q;HEADQ;vec3 a=vec3(abs(q.x),q.yz);if(k>=20&&HATTED){c=hatty(m,q,g);}else{c=skin;g=.12;soft=m==1?.25:0.;${S.PAINT}}}
   else if(k==3){c=skin*(.9+.15*noise(p*2.));c=mix(c,skin*vec3(1.05,.75,.66),.25);soft=.25;}
   else{c=cloth(id,k,p,N,g);if(c.x<0.){c=skin*(.9+.15*noise(p));soft=.25;}}}
  vec3 L=LIGHT-p;float ll=length(L);vec3 K=L/ll;float sh=1.,k=.35+.5*hash(vec3(fc,1.));for(int i=0;i<56;i++){float d=dist(p+N*.1+K*k);sh=min(sh,9.*(d+.02)/k);k+=clamp(d*.7,.12,3.)*(.8+.4*hash(vec3(fc,float(i))));if(sh<.01||k>min(ll-2.,90.))break;}sh=clamp(sh,0.,1.);
  float ao=0.,w=1.;for(int i=1;i<6;i++){float h=float(i)*${o.castle?'1.4':'.5'};ao+=w*max(0.,h-dist(p+N*h));w*=.7;}ao=clamp(1.-${o.castle?'.12':'.38'}*ao,.08,1.);
  float dl=max((dot(N,K)+soft)/(1.+soft),0.)*mix(sh,1.,soft*.5);
  ${W===1?`/* the light falls through the bars */
  {float s=(-15.-p.y)/(K.y-1e-4);}`:''}
  vec3 F=normalize(vec3(.75,.55,.35));
  r=c*(vec3(1.32,1.22,1.05)*dl+SKY*vec3(1.,1.02,1.08)*(1.1+.6*N.z)*ao+.22*max(dot(N,F),0.)*ao)+own+g*pow(max(dot(N,normalize(K-rd)),0.),pw)*sh*.75;
  r+=RIM*vec3(.5)*pow(1.-max(dot(N,-rd),0.),3.)*ao;
  ${o.castle?'r*=mix(.35,1.,smoothstep(75.,5.,p.z));r=mix(r,vec3(.06),.15);':o.up?'':`r=mix(r,vec3(.34,.32,.29),.55*smoothstep(80.,200.,t));`}}
  sum+=pow(clamp(r,0.,1.6),vec3(.8));}
 vec3 c=sum/4.;vec2 u=(gl_FragCoord.xy/res-.5)*2.;float l=dot(c,vec3(.36,.5,.14));l=l*(1.-.32*pow(length(u*vec2(.8,.75)),2.6));l=clamp(l,0.,1.25);l=mix(l,l*l*(3.-2.*min(l,1.)),.45);
 l+=(hash(vec3(gl_FragCoord.xy*.71,3.))-.5)*.022;
 vec3 s=l<.5?mix(vec3(.055,.035,.025),vec3(.50,.36,.23),l*2.):mix(vec3(.50,.36,.23),vec3(1.,.94,.80),min(l*2.-1.,1.15));
 color=vec4(mix(s,s+(c-dot(c,vec3(.36,.5,.14)))*.5,${o.wall==='bar'?'.8':'.28'}),1.);}`
  .replace('HEADQ',men.length?men.map((m,i)=>{const t=m.t,a=t.indexOf('vec3 u=b-'),b=t.indexOf('float hb=');const x=o.people[i];return`if(id==${i}){vec3 b=(p-at)/size;${t.slice(a,b)}q=u;}`}).join(''):'q=p')
  .replace('HATTED','m>=10');};
(async()=>{
  let[dir,...only]=process.argv.slice(2),width=1040;if(only[0]==='-s'){width=+only[1];only=only.slice(2)}
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();
  await p.setContent('<canvas id=c></canvas>');
  for(const n in SETS){if(only.length&&!only.includes(n))continue;const o=SETS[n],w=width,h=Math.round(width*o.size[1]/o.size[0]),t0=Date.now();
    try{const url=await p.evaluate(([src,w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const gl=c.getContext('webgl2',{preserveDrawingBuffer:true});gl.bindVertexArray(gl.createVertexArray());const q=gl.createProgram();
      for(const[t,s]of[[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(u*2.-1.,0,1);}'],[gl.FRAGMENT_SHADER,src]]){const z=gl.createShader(t);gl.shaderSource(z,s);gl.compileShader(z);if(!gl.getShaderParameter(z,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(z));gl.attachShader(q,z)}
      gl.linkProgram(q);gl.useProgram(q);gl.viewport(0,0,w,h);gl.uniform2f(gl.getUniformLocation(q,'res'),w,h);gl.enable(gl.SCISSOR_TEST);for(let y=0;y<h;y+=96)for(let x=0;x<w;x+=128){gl.scissor(x,y,128,96);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.finish()}return c.toDataURL()},[SHADER(o),w,h]);
      fs.writeFileSync(path.join(dir,n+'.png'),Buffer.from(url.split(',')[1],'base64'));console.log(n,w,h,Date.now()-t0,'ms')}
    catch(e){console.log(n,e.message.slice(0,600));fs.writeFileSync(path.join(dir,n+'.glsl'),SHADER(o))}}
  await b.close();
})();
