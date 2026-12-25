/* What lies on the castle's floors: ways out, duckboards, steps, and holes with their covers. Part of models.js: see there for the coordinates.
   Copyright (C) 2026 contributors. GNU GPL, version 3 or later. */
const FLOORLIB=`
/* Distance to a triangle on the floor, whose corners are given as they are seen: right and down */
float tri(vec3 p,vec2 a,vec2 b,vec2 c){vec2 g=vec2(p.x+p.y,p.x-p.y);a.y*=2.;b.y*=2.;c.y*=2.;vec2 e0=b-a,e1=c-b,e2=a-c,v0=g-a,v1=g-b,v2=g-c;
 vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
 float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y)*.7071;}
`;
const v=(x,y)=>`vec2(${x.toFixed(2)},${y.toFixed(2)})`;
/* A brass plate that points to the way out */
const arrow=(...c)=>{const t=c.map(([x,y])=>v(x,y)).join(),mx=(c[0][0]+c[1][0]+c[2][0])/3,my=(c[0][1]+c[1][1]+c[2][1])/3,k=c.map(([x,y])=>v(mx+(x-mx)*.5,my+(y-my)*.5)).join();
  return[`{float d=tri(p,${t})+.45,h=p.z*M.z;vec2 q=vec2(max(d,0.),max(h-1.,0.));put(max(length(q)+min(max(d,h-1.),0.)-.4,-h-.4),8.);put(max(tri(p,${k}),abs(h-1.35)-.3)-.1,45.);put(max(abs(tri(p,${t})+1.35)-.16,abs(h-1.3)-.25),45.);}`,0,-3,32,22]};
/* Boards that go on from tile to tile: everything comes back after 32 */
const DUCK=(from,to)=>`{put(max(max(-7.-p.y,p.y-11.),max(max(21.-p.x,p.x-85.),abs(p.z+1.)-1.))*1.,43.);Q=vec3(mod(p.x-21.,32.),p.y,p.z);
 float e=max(${from}.-p.x,p.x-${to}.)*1.4142;for(int i=0;i<4;i++){float b=-3.6+3.7*float(i);put(max(length(max(abs(vec2(p.y-b,p.z-3.1)*M.yz)-vec2(1.5,.45),0.))-.2,e),44.);}
 vec3 q=p;q.x=mod(p.x-25.,8.)-4.;put(max(max(rb(q,vec3(-1.2,-5.4,.2),vec3(1.2,9.2,2.6),.2),e),max(-p.z*M.z,0.)),2.4);}`;
/* A hole: earth walls that go down into the dark. What is around it stays as it is */
const pit=(shape,rim)=>`{${shape}float z=p.z*M.z;put(max(max(z,-z-14.),-hole),z>-.06?0.:${rim});put(z+13.,10.);}`;
const FLOORS={
  outSW:arrow([4,8],[4,15.6],[16.4,15.6]),outSE:arrow([28,8],[28,15.6],[15.6,15.6]),outNW:arrow([4,1.4],[16.4,1.4],[4,8.6]),
  outW:arrow([18,3],[18,12.4],[5.4,8]),outE:arrow([14,3],[14,12.4],[26.6,8]),outS:arrow([7,7],[26,7],[16.5,13.4]),outTower:arrow([32.6,9],[32.6,15.4],[20,15.4]),
  duck:[DUCK(-999,999),0,0,96,50,1],duckA:[DUCK(24,999),0,0,96,50,1],duckZ:[DUCK(-999,82),0,0,96,50,1],
  /* seen from the front, a step for every 4 */
  steps:[`{vec3 f=front(p);float n=floor((f.y+f.z)/4.);for(int i=-1;i<2;i++){float k=n+float(i);put(box_(f,vec3(3.,k*2.,k*2.-6.),vec3(29.,k*2.+9.,k*2.+1.),MF,.15),k*.0+1.3);put(box_(f,vec3(2.6,k*2.-.6,k*2.+1.),vec3(29.4,k*2.+4.,k*2.+2.),MF,.3),1.1);}
   for(int i=0;i<2;i++){float s=i==0?.2:29.2;put(max(max(abs((f.x-s-1.3))-1.25,(f.z-f.y-3.6)*.8),-(f.z-f.y+6.)*.8)-.1,2.3);}}`,0,-32,32,64],
  pit:[pit('vec2 g=vec2(p.x+p.y,(p.x-p.y));float t=atan(g.y,g.x),hole=(length(g*vec2(.86,1.15))-10.2-1.5*sin(t*3.+1.)-1.2*sin(t*5.)-1.8*noise(vec3(g*.5,3.)))*.6;','46.')+
    'for(int i=0;i<16;i++){float t=float(i)*.41+.3,r=12.6+3.*hash(vec3(float(i),1.,2.)),s=.5+1.1*hash(vec3(float(i),4.,2.));vec2 g=vec2(cos(t)*r*1.12,sin(t)*r*.86);vec3 c=vec3((g.x+g.y)*.5,(g.x-g.y)*.5,.2);put((length((p-c)*M)-s+.3*noise(p*2.))*.8,46.);}',-17,-11,34,24],
  pitW:[pit('float r=floor(p.y/2.7+100.),c=(r-100.+.5)*2.7,l=7.5+4.5*hash(vec3(r,2.,7.))-abs(c)*.35,k=7.5+4.5*hash(vec3(r,5.,1.))-abs(c)*.35;float hole=max(max(-l-p.x,p.x-k),abs(p.y)-6.75)*1.2;','max(max(z,-z-1.),-hole)<max(-hole,0.)+.01&&z>-1.?2.:46.')+
    'for(int i=0;i<3;i++){float b=-4.+3.8*float(i);put(rb(p,vec3(-14.,b,-1.2),vec3(-3.6+1.5*float(i),b+2.2,-.1),.15),2.);}',-17,-11,34,24],
  hatch:['put(p.z*M.z+.02,0.);'+[[-6.6,-9,8.5,.02],[-4,-11.6,10.4,-.03],[-1.3,-10.4,11.8,.015],[1.4,-12,10,-.02],[4.1,-9.6,8.8,.04]].map(([b,l,r,t],i)=>`{vec3 q=p-vec3(0.,${b.toFixed(2)},${(.1+.5*(i%2)).toFixed(2)});q.xy=vec2(q.x+(${t.toFixed(3)})*q.y,q.y-(${t.toFixed(3)})*q.x);put(rb(q,vec3(${l.toFixed(2)},0.,0.),vec3(${r.toFixed(2)},2.45,1.1),.18),47.);put(min(length((q-vec3(${(l+1).toFixed(2)},1.2,1.1))*M),length((q-vec3(${(r-1).toFixed(2)},1.2,1.1))*M))-.3,7.);}`).join(''),-17,-10,34,20],
};
module.exports={FLOORLIB,FLOORS};
