#!/usr/bin/env node
/* Draws the models of models.js and items.js, and the portraits, with Chromium. Needs Playwright.
   Usage: make.js <folder> [name...]: writes <folder>/<name>.png, 8 pixels per castle pixel. Then run pack.py */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{LIB,MODELS}=require('./models.js'),{PORTRAIT,FACES}=require('./faces.js');
const NOISE=require('./noise.js');
const SCENE=(map,soft)=>`#version 300 es
precision highp float;uniform vec4 frame;out vec4 color;${NOISE}${LIB}
void scene(vec3 p){D=1e3;Mt=0.;${map}}
float dist(vec3 p){scene(p);return D;}
const vec3 DIR=vec3(-1.,1.,-1.)/2.3094;
vec3 paint(float m,vec3 p,vec3 N,out float gloss){
 float k=floor(m+.001),x=fract(m+.001);vec3 c=vec3(.5);gloss=.05;
 if(k<4.&&k>0.){vec3 q=x<.15?p.zyx*vec3(1.,1.,1.):x<.25?p.zxy:p.xyz;q=x<.05?p:x<.15?vec3(p.y,p.z,p.x):x<.25?vec3(p.x,p.z,p.y):p;
  float g=noise(vec3(q.xy*2.6,q.z*.12))*.5+noise(vec3(q.xy*7.,q.z*.35))*.3+noise(vec3(q.xy*.7,q.z*.06))*.4,r=sin((q.x+q.y*.7+1.8*noise(vec3(q.xy*.5,q.z*.07)))*6.)*.5+.5;
  vec3 a=k<1.5?vec3(.66,.44,.23):k<2.5?vec3(.50,.29,.135):vec3(.33,.175,.085);c=a*(.72+.42*g+.1*r);gloss=.1;}
 else if(k==4.)c=vec3(.56,.54,.5)*(.72+.5*fbm(p*.9))*(.9+.2*noise(p*6.));
 else if(k==5.){float w=.5+.5*sin(p.x*14.)*sin(p.y*14.);c=vec3(.29,.35,.22)*(.8+.25*w+.25*noise(p*.6));float s=abs(p.x-24.);c=mix(c,vec3(.62,.58,.42),(1.-smoothstep(.5,.6,abs(s-.3)))*.8);}
 else if(k==6.){c=vec3(.83,.81,.75)*(.86+.2*noise(p*1.1));if(x>.05)c*=.96;}
 else if(k==7.){c=vec3(.22,.215,.21)*(.8+.4*noise(p*3.));gloss=.5;}
 else if(k==8.){c=vec3(.68,.5,.2)*(.8+.35*noise(p*2.));gloss=.75;}
 else if(k==9.)c=vec3(.92,.9,.82);
 else if(k==10.){c=vec3(.055,.052,.05);gloss=.3;}
 else if(k==11.){float t=clamp((p.z-13.)/22.,0.,1.);c=mix(vec3(.62,.72,.8),vec3(.27,.45,.72),t)+.16*smoothstep(.5,.75,fbm(vec3((p.y-p.x)*.16,p.z*.3,3.)));c*=1.15;}
 else if(k==12.){c=vec3(.88,.85,.76);float l=mod(p.z*1.6+p.x*.4,1.);c*=1.-.3*step(.72,l)*step(.3,noise(vec3(p.y*1.5+p.x*1.5,floor(p.z*1.6+p.x*.4)*5.,1.)));}
 else if(k==13.){float i=floor(p.y/1.35),h=hash(vec3(i,floor((p.z-.8)/9.4),7.));c=h<.18?vec3(.42,.1,.08):h<.36?vec3(.12,.2,.33):h<.52?vec3(.14,.27,.15):h<.68?vec3(.35,.22,.1):h<.82?vec3(.16,.14,.13):vec3(.5,.4,.22);float z=mod(p.z-1.6,9.4);c=mix(c,vec3(.75,.6,.3),step(abs(abs(z-3.)-1.6),.16)*.8);}
 else if(k==14.)c=vec3(1.);
 else if(k==15.)c=vec3(.6,.08,.06);
 else if(k==16.){c=vec3(.09,.13,.36)*(.85+.3*noise(p*1.2))*(.95+.1*sin(p.x*12.)*sin((p.y+p.z)*12.));c=mix(c,vec3(.7,.55,.25),1.-smoothstep(.22,.3,abs(p.z-3.2)));}
 else if(k==17.){c=vec3(.14,.25,.15)*(.85+.3*noise(p*5.));gloss=.1;}
 else if(k==18.)c=vec3(.6,.58,.54)*(.86+.2*fbm(p*.4)+.06*noise(p*5.));
 else if(k==19.){vec2 u=vec2(abs(p.x)>abs(p.y)?-p.x:p.y,p.z);u=vec2(u.x,u.y);float hill=5.5+1.6*sin(u.x*.55)+.7*noise(vec3(u*1.2,1.));c=mix(vec3(.75,.78,.72),vec3(.32,.47,.62),u.y/18.)+.12*fbm(vec3(u*.6,2.));
   if(u.y<8.5+2.*sin(u.x*.4+2.))c=vec3(.33,.42,.46);float tw=max(max(abs(u.x-6.4)-1.5,u.y-12.6),-u.y);float t2=max(abs(u.x-8.6)-1.2,u.y-10.6),roof=max(abs(u.x-6.4)-1.9+(u.y-12.6)*.7,12.6-u.y);if(min(tw,t2)<0.)c=vec3(.68,.6,.48)*(u.x<6.3?1.1:.8);if(roof<0.)c=vec3(.42,.19,.13);
   if(u.y<hill)c=vec3(.2,.3,.12)*(.7+.7*noise(vec3(u*2.,4.)));c*=.95;gloss=.2;}
 else if(k==20.){c=vec3(.85,.85,.82)*(.93+.1*noise(p*.6));gloss=.8;}
 else if(k==21.)c=mix(vec3(.13,.07,.045),vec3(1.5,.42,.08),smoothstep(.42,.75,fbm(p*.9+3.)));
 else if(k==22.){c=vec3(1.25,1.02,.62);}
 else if(k==23.){c=vec3(.17,.18,.19)*(.8+.35*noise(p*1.3));gloss=.4;}
 else if(k==24.){c=vec3(.5,.1,.06);gloss=.5;}
 else if(k==25.||k==28.){vec2 u=k==28.?vec2(front(p).x*.62,(p.z-4.)*.95-1.5):vec2((abs(p.x)>abs(p.y)?-p.x:p.y)-6.,p.z-3.);c=vec3(.17,.15,.1)+.08*fbm(vec3(u*.5,1.));
   float body=length((u-vec2(0.,-1.2))/vec2(5.2,6.))-1.,head=length((u-vec2(0.,8.2))/vec2(1.9,2.6))-1.;if(body<0.){c=k==28.?vec3(.2,.23,.2):vec3(.1,.09,.09);if(abs(u.x)<.9*(1.-(4.8-u.y)*.25)&&u.y>1.)c=vec3(.75,.72,.65);if(k==28.&&length(vec2(abs(u.x)-2.4,u.y-1.))<.45)c=vec3(.7,.56,.25);}
   if(head<0.||(abs(u.x)<.8&&u.y>4.4&&u.y<6.8)){c=vec3(.74,.54,.4)*(1.-.28*smoothstep(-.5,1.6,u.x));if(u.y>9.6-.5*abs(u.x)*.4)c=k==28.?vec3(.16,.14,.12):vec3(.45,.43,.4);if(length(vec2(abs(u.x)-.75,u.y-8.5))<.22)c=vec3(.08);if(abs(u.y-6.9)<.13&&abs(u.x)<.6)c=vec3(.4,.2,.16);}gloss=.2;}
 else if(k==26.){vec3 f=front(p);c=vec3(.5,.055,.05)*(.85+.25*noise(p*2.));vec2 u=vec2(f.x,f.z-26.);float r=length(u);if(r<7.4)c=vec3(.8,.78,.72);if(abs(r-6.7)<.22)c=vec3(.12);
   /* an eagle */
   float w=abs(u.x);bool b=(length(u/vec2(1.5,3.2))<1.)||(length(u-vec2(0.,3.6))<1.05)||(w<5.6&&w>.6&&u.y<3.2-.12*w&&u.y>.9-.0*w-1.9*fract(w*.9)*step(1.4,w))||(u.y<-2.2&&u.y>-4.6&&w<.5+(-2.2-u.y)*.75);if(b&&r<6.4)c=vec3(.09,.085,.08);}
 else if(k==31.){c=vec3(.42,.43,.44)*(.8+.35*fbm(p*.7));gloss=.35;}
 else if(k==32.){c=vec3(.66,.67,.69)*(.86+.2*noise(p*3.));gloss=.9;}
 else if(k==33.){c=vec3(.33,.38,.19)*(.82+.25*noise(p*4.)+.08*sin(p.x*22.)*sin((p.y+p.z)*22.));if(x>.05)c*=1.2;}
 else if(k==34.){c=vec3(.36,.42,.45)*(.82+.25*noise(p*4.)+.08*sin(p.x*22.)*sin((p.y+p.z)*22.));if(x>.05)c=vec3(.2,.25,.24);}
 else if(k==35.){vec2 u=Q.xy;c=vec3(.89,.85,.73)*(.95+.08*noise(p*3.));if(abs(abs(u.x)-10.2)<.18&&abs(u.y)<5.4||abs(abs(u.y)-5.4)<.18&&abs(u.x)<10.2)c=vec3(.2,.27,.45);if(u.y>2.6&&u.y<4.5&&u.x>-9.&&u.x<1.&&fract(u.x*.42)<.72)c=vec3(.13,.24,.5);
  float l=fract(u.y*.62+.2);if(u.y<1.8&&u.y>-4.6&&u.x>-9.&&u.x<2.6-.8*floor(u.y*.62)&&l<.34&&noise(vec3(u.x*2.2,floor(u.y*.62)*7.,1.))>.3)c=vec3(.2);vec2 v=u-vec2(6.2,-.4);float r=length(v);if(abs(r-3.)<.32||(abs(v.x)<.42&&abs(v.y)<2.)||(abs(v.y-.7+.25*abs(v.x))<.45&&abs(v.x)<2.1))c=mix(c,vec3(.68,.1,.08),.9);}
 else if(k==36.||k==37.){vec2 u=k==36.?Q.xy:vec2(length(vec2(p.x+p.y,p.x-p.y)),p.z*1.1547);float r=floor(u.y/6.2);u.x+=3.1*mod(r,2.)+2.*hash(vec3(r,3.,1.));float n=floor(u.x/9.6);vec2 f=vec2((fract(u.x/9.6)-.5)*9.6,(fract(u.y/6.2)-.5)*6.2);float h=hash(vec3(n,r,5.));vec2 e=abs(f)-vec2(4.5,2.85)+.7;float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.7+.25*(noise(p*1.3)-.5);
  c=vec3(.5,.48,.44)*(.68+.5*h)*(.8+.35*fbm(p*.8))*mix(vec3(1.06,1.,.92),vec3(.94,1.,1.06),hash(vec3(r,n,9.)));c*=1.+.22*dot(f/vec2(4.8,3.1),vec2(-.4,.7));c=mix(c,vec3(.17,.16,.145),smoothstep(-.25,.15,d));}
 else if(k==38.){c=vec3(.5,.45,.29)*(.8+.25*noise(p*3.)+.1*sin(p.x*20.)*sin((p.y+p.z)*20.));if(x>.05)c*=1.12;}
 else if(k==39.)c=mix(vec3(1.4,1.2,.65),vec3(1.3,.55,.12),clamp((p.z-3.)*.35,0.,1.));
 else if(k==40.){c=vec3(.9,.87,.78)*(Q.z>.5?.93:Q.z<-.5?.97:1.);vec2 u=Q.xy;if(Q.z<-.5||Q.z>.5){float l=fract(u.y*.7);if(abs(u.x)<3.4&&abs(u.y)<4.6&&l<.3&&noise(vec3(u.x*2.4,floor(u.y*.7)*5.,Q.z+2.))>.33)c*=.45;}
  else{float m=fbm(vec3(u*.42,8.));if(abs(m-.42)<.018)c=vec3(.25,.4,.62);if(abs(m-.56)<.012)c=vec3(.55,.35,.2);if(length(u-vec2(1.4,1.6))<.55)c=vec3(.75,.15,.1);if(max(abs(u.x)-3.7,abs(u.y)-5.)>0.)c*=.93;}}
 else if(k==41.){c=vec3(.24,.29,.31)*(.88+.22*noise(p*2.));gloss=.4;}
 else if(k==42.){c=vec3(.64,.62,.57)*(.74+.4*fbm(p*.7))*(.93+.14*noise(p*5.));if(N.z<.5)c*=.72;}
 else if(k==43.){c=vec3(.23,.235,.24)*(.75+.4*fbm(p*.6));gloss=.35;vec2 u=abs(fract(p.xy/8.+.375)-.5);c*=1.-.35*smoothstep(.46,.49,max(u.x,u.y));}
 else if(k==44.||k==47.){vec3 q=k==44.?Q:p;float g=noise(vec3(q.x*.14,q.y*2.6,q.z*2.6))*.5+noise(vec3(q.x*.4,q.y*7.,q.z*7.))*.35;c=(k==44.?vec3(.56,.36,.18):vec3(.74,.56,.34))*(.7+.5*g);if(k==44.)c*=1.-.6*(1.-smoothstep(.1,.35,min(q.x,32.-q.x)));}
 else if(k==45.){c=vec3(.33,.22,.075);gloss=.4;}
 else if(k==46.){c=mix(vec3(.4,.27,.16),vec3(.06,.04,.03),smoothstep(0.,-11.,p.z))*(.6+.8*fbm(p*.9));}
 else if(k==27.){c=vec3(.1,.2,.55);gloss=.5;}
 if(k==29.||k==30.){vec2 u=k==29.?vec2(p.y,p.x):vec2(p.y+p.x,p.x-p.y)*.5;float d=k==29.?max(0.,abs(p.x)>99.?0.:min(abs(p.x),abs(p.y))):max(0.,front(p).y);float r=floor(p.x/2.7+400.);c=vec3(.40,.24,.12)*(.75+.3*hash(vec3(r,1.,2.))+.25*noise(vec3(p.y*.2,p.x*2.,1.)));c*=1.-.6*(1.-smoothstep(.04,.1,min(fract(p.x/2.7+400.),1.-fract(p.x/2.7+400.))));c*=exp(-d*.2);}
 return c;}
void main(){vec3 sum=vec3(0.);float al=0.;
 for(int sy=0;sy<2;sy++)for(int sx=0;sx<2;sx++){
  vec2 s=vec2(frame.x+(gl_FragCoord.x-.25+.5*float(sx))/16.,frame.y+(gl_FragCoord.y-.25+.5*float(sy))/16.);
  vec3 o=vec3(s.x*.5+s.y,s.x*.5-s.y,0.)-DIR*170.;float t=0.;bool hit=false;
  for(int i=0;i<320;i++){float d=dist(o+DIR*t);if(d<.012){hit=true;break;}t+=d*.8;if(t>330.)break;}
  if(!hit)continue;vec3 p=o+DIR*t;scene(p);float m=Mt;
  vec2 e=vec2(.03,-.03);vec3 N=normalize(e.xyy*dist(p+e.xyy/M)+e.yyx*dist(p+e.yyx/M)+e.yxy*dist(p+e.yxy/M)+e.xxx*dist(p+e.xxx/M));
  float ao=0.,w=1.;for(int i=1;i<6;i++){float h=float(i)*.75;ao+=w*max(0.,h*.72-dist(p+N*h/M));w*=.62;}ao=clamp(1.-.6*ao,.12,1.);
  vec3 K=normalize(vec3(.60,-.30,.80));float sh=1.,u=.35;for(int i=0;i<34;i++){float d=dist(p+(N*.08+K*u)/M);sh=min(sh,7.*d/u);u+=clamp(d,.12,2.);if(sh<.005||u>42.)break;}sh=clamp(sh,0.,1.);
  if(m<.5){${soft?'continue;':''}float a=(1.-ao)*.62+(1.-sh)*.12*step(.1,1.-ao);al+=clamp(a,0.,.44);continue;}
  float gl;scene(p);vec3 c=paint(m,p,N,gl);float k=floor(m+.001);
  float dif=max(dot(N,K),0.)*sh;vec3 l=vec3(1.05,.98,.88)*dif*.86+vec3(.36,.38,.42)*(.55+.45*N.z)*ao+vec3(.13,.11,.09)*ao;
  vec3 H=normalize(K-DIR*M/length(DIR*M));vec3 r=c*l+gl*pow(max(dot(N,H),0.),36.)*.5*sh;
  if(k==11.)r=c*.95;if(k==39.)r=c;if(k==22.)r=c*(.72+.35*max(0.,dot(N,-normalize(DIR*M))));if(k==21.)r=c*max(l,vec3(.55));
  if(k==14.){float f=clamp((p.z-3.)/11.,0.,1.),z=max(0.,dot(N,-normalize(DIR*M)));r=mix(mix(vec3(1.4,1.15,.55),vec3(1.3,.52,.08),smoothstep(.1,.55,f+.3*(1.-z))),vec3(.85,.16,.03),smoothstep(.55,1.,f+.35*(1.-z)));}
  sum+=clamp(r,0.,1.);al+=1.;}
 color=vec4(sum/4.,al/4.);}`;
(async()=>{
  const dir=process.argv[2],only=process.argv.slice(3);fs.mkdirSync(dir,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();
  p.on('console',m=>/GPU stall/.test(m.text())||console.log(m.text()));
  await p.setContent('<canvas id=c></canvas>');await p.evaluate(()=>{window.gl=c.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:true});gl.bindVertexArray(gl.createVertexArray());
    window.shoot=(src,w,h,frame,S,extra)=>{c.width=w*S;c.height=h*S;const q=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(u*2.-1.,0,1);}'],[gl.FRAGMENT_SHADER,src]]){const z=gl.createShader(t);gl.shaderSource(z,s);gl.compileShader(z);if(!gl.getShaderParameter(z,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(z)+'\n');gl.attachShader(q,z)}
      gl.linkProgram(q);gl.useProgram(q);gl.viewport(0,0,w*S,h*S);gl.uniform4f(gl.getUniformLocation(q,'frame'),...frame);for(const k in extra||{}){const u=gl.getUniformLocation(q,k),v=[].concat(extra[k]);if(u)gl['uniform'+v.length+'f'](u,...v)}
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST);for(let y=0;y<h*S;y+=128)for(let x=0;x<w*S;x+=256){gl.scissor(x,y,256,128);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.finish()}gl.disable(gl.SCISSOR_TEST);
      const px=new Uint8Array(w*S*h*S*4);gl.readPixels(0,0,w*S,h*S,gl.RGBA,gl.UNSIGNED_BYTE,px);let r='';for(let i=0;i<px.length;i+=32768)r+=String.fromCharCode(...px.subarray(i,i+32768));return btoa(r)}});
  const save=(name,w,h,data)=>fs.writeFileSync(path.join(dir,name+'.raw'),Buffer.concat([Buffer.from(new Int32Array([w,h]).buffer),Buffer.from(data,'base64')]));
  for(const n in MODELS){if(only.length&&!only.includes(n))continue;const[map,x,y,w,h]=MODELS[n];
    /* rows from the bottom, so the vertical axis is turned round in the shader's frame */
    const src=SCENE(map,MODELS[n][5]).replace('frame.y+(gl_FragCoord.y-.25+.5*float(sy))/16.','frame.y-(gl_FragCoord.y-.25+.5*float(sy))/16.');
    try{save(n,w*16,h*16,await p.evaluate(a=>shoot(...a),[src,w,h,[x,y+h,0,0],16]))}catch(e){console.log(n,e.message.slice(0,400))}}
  for(const n in FACES){if(only.length&&!only.includes(n))continue;try{save(n,512,512,await p.evaluate(a=>shoot(...a),[PORTRAIT(NOISE),512,512,[0,0,0,0],1,FACES[n]]))}catch(e){console.log(n,e.message.slice(0,400))}}
  await b.close();
})();
