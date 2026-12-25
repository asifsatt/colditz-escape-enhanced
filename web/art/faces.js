/* The portraits of the four prisoners. Used by make.js. */
const PORTRAIT=(NOISE)=>`#version 300 es
precision highp float;uniform vec3 hair,skin,jaw,beret;uniform float curl,tache,beard,pipe,part,brow,smile,turn;out vec4 color;${NOISE}
float D,Mt;void put(float d,float m){if(d<D){D=d;Mt=m;}}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float el(vec3 p,vec3 c,vec3 r){vec3 q=(p-c)/r;float a=length(q),b=length(q/r);return a*(a-1.)/max(b,1e-4);}
float cp(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);return length(q-e*h)-mix(r,s,h);}
/* x to the right, y up, z to us. The head is about 2 high */
vec3 rot(vec3 p){float c=cos(turn),s=sin(turn);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
float face(vec3 p){vec3 a=vec3(abs(p.x),p.yz);
 float d=el(p,vec3(0.,.22,-.1),vec3(.74,.84,.86));                                    /* skull */
 d=sm(d,el(p,vec3(0.,-.38,.12),vec3(.56*jaw.x,.6*jaw.y,.58)),.22);                         /* jaw */
 d=sm(d,el(p,vec3(0.,-.78*jaw.y,.44),vec3(.2*jaw.z,.15,.17)),.18);                          /* chin */
 d=sm(d,el(a,vec3(.36,-.14,.44),vec3(.2,.17,.2)),.16);                                  /* cheeks */
 d=sm(d,cp(a,vec3(.1,.19,.72),vec3(.46,.17,.54),.075,.06),.12);                           /* brow */
 d=-sm(-d,el(a,vec3(.27,.03,.74),vec3(.17,.1,.13)),.1);                                /* eye sockets */
 d=sm(d,cp(p,vec3(0.,.12,.72),vec3(0.,-.2,.94),.06,.1),.09);d=sm(d,el(a,vec3(.1,-.23,.82),vec3(.075,.06,.09)),.05);   /* nose */
 d=sm(d,el(p,vec3(0.,-.47,.62),vec3(.24,.14,.16)),.1);
 float c=smile*a.x*a.x*1.4;d=sm(d,el(p,vec3(0.,-.43+c,.74),vec3(.2,.032,.06)),.04);d=sm(d,el(p,vec3(0.,-.52+c,.735),vec3(.16,.045,.06)),.04);d=-sm(-d,cp(a,vec3(0.,-.47,.815),vec3(.2,-.47+c*1.0+.05*smile,.73),.012,.01),.03);
 float ear=el(a,vec3(.76,-.02,-.08),vec3(.09,.23,.15));ear=-sm(-ear,el(a,vec3(.83,-.01,-.03),vec3(.05,.13,.08)),.04);d=sm(d,ear,.05);
 d=sm(d,cp(p,vec3(0.,-.5,-.12),vec3(0.,-1.5,-.2),.42,.46),.12);                             /* neck */
 return d;}
void scene(vec3 w){D=1e3;Mt=0.;vec3 p=rot(w);vec3 a=vec3(abs(p.x),p.yz);
 put(face(p),1.);
 vec3 ey=a-vec3(.27,.035,.6);put(length(ey)-.135,2.);{vec3 q=ey;float lid=length(q)-.155;float up=(q.y-.045+q.x*q.x*1.6),lo=(-q.y-.06+q.x*q.x*1.2);put(max(lid,-up),1.);put(max(lid,-lo),1.);}
 float n=fbm(p*vec3(5.,2.5,5.))*.09+(curl>.5?.09*sin(p.x*15.+3.*p.y)*sin(p.y*13.+2.*p.z)*sin(p.z*14.):.025*sin(p.x*48.+6.*noise(p*5.)));
 float h=el(p,vec3(0.,.33,-.14),vec3(.83,.86,.9))-n;float line=.52+.12*cos(p.x*4.+part)-.35*smoothstep(.4,.75,abs(p.x));
 h=max(h,min(p.z*1.-.12+(line-p.y)*1.4,-.02+max(p.z+.0,(line-p.y)*.9)));h=max(h,-(p.y+.62+.5*smoothstep(-.2,.3,p.z)));
 float quiff=el(p,vec3(.22*part,.86,.38),vec3(.52,.2,.36))-n;h=sm(h,quiff,.12);if(beret.x<0.)put(h*.7,3.);else put(max(h,p.y-.62)*.7,3.);
 put(cp(a,vec3(.13,.235,.765),vec3(.44,.225+.0*brow,.62),.036*brow,.022*brow)-.012*noise(p*30.),4.);
 if(tache>.05){float t=cp(a,vec3(.04,-.345,.86),vec3(.2+.1*tache,-.40,.72),.055,.028);put((t-.018*noise(p*vec3(40.,14.,30.)))*.8,4.);}
 if(beard>.05){}
 if(beret.x>=0.){vec3 q=p-vec3(.1,.74,-.1);q.xy=mat2(.97,.24,-.24,.97)*q.xy;put(el(q,vec3(.08,.1,0.),vec3(1.02,.27,1.))-.012*noise(p*7.),5.);put(max(abs(length((q.xz)/vec2(.8,.88))-1.)-.05,abs(q.y+.08)-.09)*.7,6.);put(length(q-vec3(.52,.02,.78))-.09,7.);}
 if(pipe>.5){put(cp(p,vec3(.12,-.47,.8),vec3(.36,-.62,1.2),.03,.035),8.);put(max(cp(p,vec3(.38,-.68,1.22),vec3(.39,-.42,1.22),.1,.12),-cp(p,vec3(.39,-.45,1.22),vec3(.39,-.2,1.22),.075,.08)),9.);}
 /* shirt and battledress */
 vec3 q=w;vec3 s=vec3(abs(q.x),q.yz);float body=sm(cp(s,vec3(0.,-1.75,-.25),vec3(1.05,-1.78,-.3),.5,.42),el(q,vec3(0.,-2.3,-.15),vec3(1.3,.95,.75)),.25);body-=.025*noise(q*vec3(3.,2.,3.));put(body,10.);
 float col=cp(s,vec3(.12,-1.42,.42),vec3(.5,-1.02,-.12),.1,.09);put(max(col,-(length(q-vec3(0.,-1.2,.45))-.16)),11.);put(cp(q,vec3(0.,-1.36,.44),vec3(0.,-2.2,.62),.085,.12),12.);
}
float dist(vec3 p){scene(p);return D;}
void main(){vec3 sum=vec3(0.);
 for(int sy=0;sy<2;sy++)for(int sx=0;sx<2;sx++){vec2 u=(gl_FragCoord.xy-.25+.5*vec2(sx,sy))/512.*2.-1.;
  vec3 ro=vec3(0.,-.12,7.),rd=normalize(vec3(u*1.36,-7.)),p=ro;float t=0.;bool hit=false;for(int i=0;i<150;i++){p=ro+rd*t;float d=dist(p);if(d<.0015){hit=true;break;}t+=d*.75;if(t>10.)break;}
  vec3 bg=mix(vec3(.2,.21,.22),vec3(.4,.39,.36),smoothstep(1.5,.1,length(u-vec2(-.35,.35))))*(.9+.15*fbm(vec3(u*3.,1.)));
  if(!hit){sum+=bg;continue;}scene(p);int m=int(Mt+.5);vec2 e=vec2(.0025,-.0025);vec3 N=normalize(e.xyy*dist(p+e.xyy)+e.yyx*dist(p+e.yyx)+e.yxy*dist(p+e.yxy)+e.xxx*dist(p+e.xxx));
  vec3 q=rot(p),a=vec3(abs(q.x),q.yz);vec3 c=skin;float g=.12,pw=22.;
  if(m==1){float n=fbm(q*7.);c*=.93+.13*n;c=mix(c,skin*vec3(1.08,.72,.64),.5*(1.-smoothstep(.05,.28,length(a.xy-vec2(.4,-.2))))+.45*(1.-smoothstep(.03,.16,length(q-vec3(0.,-.22,.93)))));
   float lip=1.-smoothstep(.75,1.05,length((q.xy-vec2(0.,-.475+smile*q.x*q.x*1.4))/vec2(.215,.08)));c=mix(c,vec3(.62,.31,.27),lip*.75*step(.5,q.z));
   float st=smoothstep(-.3,-.42,q.y)*smoothstep(-.2,.3,q.z)*smoothstep(-1.02,-.8,q.y);c=mix(c,hair*.6+skin*.22,st*beard*(.55+.45*noise(q*60.)));c*=1.-.22*(1.-smoothstep(.1,.24,length((a.xy-vec2(.27,.02))/vec2(1.3,.8))));}
  else if(m==2){vec3 y=a-vec3(.27,.035,.6);vec3 o=vec3(q.x>0.?.27:-.27,.035,.6);vec2 z=(q-o).xy-vec2(-.012,0.);float r=length(z);c=vec3(.86,.83,.79);c=mix(c,mix(vec3(.28,.4,.48),hair*.8+vec3(.05),step(hair.r,.3)),1.-smoothstep(.052,.06,r));c=mix(c,vec3(.02),1.-smoothstep(.024,.03,r));c*=.62+.38*smoothstep(.06,-.01,z.y);if(length(z-vec2(-.022,.024))<.014)c=vec3(1.4);g=.5;pw=80.;}
  else if(m==3||m==4){c=hair*(.55+.75*noise(q*vec3(26.,5.,20.)));g=.35;pw=14.;}
  else if(m==5||m==6){c=beret*(m==6?.45:1.)*(.8+.3*noise(q*9.));g=.03;}else if(m==7){c=vec3(.75,.6,.28);g=.8;}
  else if(m==8){c=vec3(.05);g=.7;}else if(m==9){c=vec3(.33,.15,.07)*(.8+.4*noise(q*vec3(9.,30.,9.)));g=.6;}
  else if(m==10){c=vec3(.33,.35,.17)*(.78+.3*fbm(p*4.)+.1*sin(p.x*170.)*sin(p.y*170.));vec2 l=vec2(abs(p.x)-(.3+(p.y+2.4)*-.12),p.y);float lap=smoothstep(.02,.0,abs(abs(p.x)-(-.95-p.y)*.55-.02));c*=1.-.45*lap*step(-2.2,p.y);g=.03;}
  else if(m==11){c=vec3(.52,.5,.36)*(.88+.2*fbm(p*5.));g=.04;}else if(m==12){c=vec3(.2,.19,.12)*(.85+.3*noise(p*vec3(40.,40.,40.)));g=.06;}
  vec3 K=normalize(vec3(-.55,.55,.72)),F=normalize(vec3(.8,.1,.5)),R=normalize(vec3(.7,.5,-.6));float sh=1.,k=.03;for(int i=0;i<30;i++){float d=dist(p+N*.01+K*k);sh=min(sh,9.*d/k);k+=clamp(d,.02,.2);if(sh<.01||k>3.)break;}sh=clamp(sh,0.,1.);
  float ao=0.,w=1.;for(int i=1;i<6;i++){float h=float(i)*.05;ao+=w*max(0.,h-dist(p+N*h));w*=.7;}ao=clamp(1.-4.*ao,.0,1.);float wrap=m==1?.25:0.;float dl=max((dot(N,K)+wrap)/(1.+wrap),0.)*mix(sh,1.,wrap*.5);
  vec3 r=c*(vec3(1.2,1.08,.95)*dl+vec3(.22,.25,.3)*max(dot(N,F),0.)*ao+vec3(.27,.27,.29)*(.6+.4*N.y)*ao)+c*vec3(.5,.55,.6)*pow(max(dot(N,R),0.),2.)*.5+g*pow(max(dot(N,normalize(K-rd)),0.),pw)*sh*.8;
  if(m==1)r+=skin*vec3(.16,.03,.01)*(1.-ao)*dl;sum+=pow(clamp(r,0.,1.),vec3(.88));}
 color=vec4(sum/4.,1.);}`;
/* hair, skin, jaw: width, length, chin */
const FACES={
  face0:{hair:[.5,.2,.075],skin:[.9,.66,.53],jaw:[1.02,1,1],beret:[-1,0,0],curl:0,tache:0,beard:.1,pipe:1,part:-1,brow:1,smile:.5,turn:.3},
  face1:{hair:[.075,.055,.045],skin:[.82,.59,.44],jaw:[.92,1.05,.85],beret:[-1,0,0],curl:0,tache:0,beard:.5,pipe:0,part:1,brow:1.15,smile:.1,turn:-.3},
  face2:{hair:[.2,.12,.06],skin:[.86,.62,.47],jaw:[1.1,1,1.25],beret:[-1,0,0],curl:0,tache:0,beard:.2,pipe:0,part:1.2,brow:1,smile:1,turn:.35},
  face3:{hair:[.11,.08,.065],skin:[.84,.6,.46],jaw:[1.06,.98,1.1],beret:[-1,0,0],curl:1,tache:1.6,beard:.25,pipe:0,part:0,brow:1.3,smile:0,turn:-.22},
};
module.exports={PORTRAIT,FACES};
