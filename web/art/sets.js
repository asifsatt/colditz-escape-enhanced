/* The sets: camera, light, people and things. See scenes.js. */
const{v,f,hand}=require('./scenes.js');
const KHAKI=[.36,.35,.2],GREY=[.34,.37,.36],DARK=[.15,.14,.13],box=(a,b,r=.2)=>`rb3(p,${v(a)},${v(b)},${f(r)})`,put=(d,m)=>`put(${d},${1000+m}.);`,cap=(a,b,r,s=r)=>`cp(p,${v(a)},${v(b)},${f(r)},${f(s)})`;
const sit={hip:9.4,lean:.42,thigh:[1.5,1.44],shin:[.06,-.05]};
const CELL=put('p.y+16.',1)+put('p.z',2)+put(box([-34,-14,6.6],[60,-3,8.2]),3)+put(box([-31,-5,0],[-29.4,-3.2,15]),3)+put(box([-31,-13.6,0],[-29.4,-12,15]),3)+put(cap([-29.6,-4,8],[60,-4,8],.7),3)+`{vec3 q=p;q.x=mod(p.x+3.,4.)-2.;}`;
const brooding={at:[8,-6,0],face:'face2',coat:KHAKI,legs:[.3,.29,.18],smile:-.9,shut:.075,pose:{...sit,lean:.62,nod:.42,arm:[.75,.95],fore:[2.75,.35],out:.05,in:.42},hands:[{curl:.6},{curl:.4}]};
const GUARD={at:[-20,24,-3],s:1.1,face:'guard',coat:GREY,style:3,hat:1,pose:{yaw:.7,arm:[.1,.75],fore:[.2,1.45],out:.25},hands:[{},{curl:1.25}]},
  ASK={at:[0,0,0],face:'guard',coat:GREY,style:3,hat:2,fat:1.08,pose:{lean:.06,arm:[.75,.35],fore:[1.62,1.45],out:.3,in:-.1},hands:[{palm:[0,.25,1],curl:.12,dir:[.1,.98,.05]},{curl:1.2}]},
  READER={at:[-16,20,-1],s:1.05,face:'officer',coat:GREY,style:0,hat:4,fat:1.1,pose:{yaw:7.35,nod:.3,arm:[.6,.5],fore:[1.7,1.65],in:.4},hands:[{curl:.9},{curl:.9}]},
  local=(o,i,k)=>`vec3 q=p-${v(hand(o,i,k))};`;
const PAPER=hand(READER,1,2).map((x,i)=>x+[.9,-.5,1.9][i]);
const SETS={
  solitary:{size:[148,83],eye:[-2,62,25],to:[-4,0,17.5],fov:.6,light:[-32,-2,46],sky:.16,people:[brooding],things:CELL,wall:'window'},
  release:{size:[148,83],eye:[-2,62,25],to:[-4,0,17.5],fov:.6,light:[-32,-2,46],sky:.16,people:[{...brooding,face:'face2',shut:0,pose:{...brooding.pose,nod:.02,lean:.5}},
    GUARD],
    things:CELL+`{${local(GUARD,1,1.4)}put(max(abs(length(q.xz-vec2(0.,-1.4))-1.5)-.14,abs(q.y)-.14),1004.);for(int i=0;i<3;i++){float t=-.35+.35*float(i);vec3 k=q-vec3(0.,.1*float(i),-2.9);k.xz=vec2(cos(t)*k.x+sin(t)*k.z,-sin(t)*k.x+cos(t)*k.z);put(max(abs(length(k.xz-vec2(0.,-.7))-.6)-.18,abs(k.y)-.12),1004.);put(cp(k,vec3(0.,0.,-1.3),vec3(0.,0.,-4.6),.15,.15),1004.);put(rb3(k,vec3(0.,-.1,-4.6),vec3(.8,.1,-3.7),.03),1004.);}}`,wall:'window'},
  appell:{size:[148,83],eye:[2,74,35],to:[2,0,29],fov:.42,light:[-40,60,80],sky:.34,things:put('p.z',5)+put('p.y+75.-6.*step(18.,mod(p.x,60.))',6),people:[
    {at:[-9,8,-1],s:1.06,face:'officer',coat:GREY,style:3,hat:1,fat:1.16,pose:{arm:[-.25,-.25],fore:[-.5,-.5],in:.6}},
    {at:[-28,-20,0],face:'guard',coat:GREY,style:3,hat:2,pose:{yaw:1.1,gun:2,arm:[.5,.15],fore:[1.5,1.2],in:.5}},
    {at:[6,-6,0],face:'face1',coat:KHAKI,pose:{yaw:3.9}},{at:[9,9,0],face:'face0',coat:KHAKI,pose:{yaw:3.95}},{at:[13,24,0],face:'face2',coat:KHAKI,smile:0,pose:{yaw:4}},{at:[17,38,.2],face:'face3',coat:KHAKI,pose:{yaw:4.05}}]},
  shot:{size:[148,95],eye:[2,0,40],to:[2,.4,0],fov:.42,up:[0,-1,0],light:[-26,16,26],sky:.24,things:put('p.z+2.6-.5*noise(p*.5)',7),people:[
    {at:[17,6,-1.2],face:'pole',coat:KHAKI,smile:-.4,shut:.075,look:.3,pose:{yaw:.45,hip:0,lean:-1.35,nod:-.25,arm:[-1.2,-1.2],fore:[-1.3,-1.3],thigh:[1.5,1.5],shin:[1.5,1.5]}}]},
  reunion:{size:[148,83],eye:[0,58,33],to:[0,0,31],fov:.36,light:[-34,-16,52],sky:.13,rim:1,things:put('p.z',5),back:1,people:[
    {at:[-3.9,0,-.6],s:.95,face:'woman',coat:[.74,.68,.56],hat:3,smile:1,pose:{yaw:.15,lean:.1,nod:-.12,arm:[1.35,1.3],fore:[2.5,2.45],in:.5,out:.45},hands:[{curl:.5,dir:[.6,.6,.35],palm:[0,1,0]},{curl:.5,dir:[.75,-.45,.3],palm:[-.3,-1,-.2]}]},
    {at:[4,0,0],face:'face2',coat:KHAKI,smile:1,pose:{yaw:3.9,lean:.08,nod:.14,arm:[.62,.5],fore:[1.15,1.05],in:.5,out:.6},hands:[{curl:.45,dir:[-.75,-.6,.15],palm:[.3,-1,0]},{curl:.45,dir:[-.6,.6,.1],palm:[0,1,0]}]}]},
  curfew:{size:[148,83],eye:[0,200,16],to:[3,0,29],fov:.42,castle:1,light:[-60,90,-14],sky:.06,people:[],things:''},
  exercise:{size:[148,98],eye:[0,96,20],to:[0,0,25],fov:.56,light:[-60,70,90],sky:.34,things:put('p.z',5)+put('p.y+62.',6)+put(cap([-9,4,0],[-9,4,46],.8),3)+put(cap([4,-26,0],[4,-26,42],.7),3)+put('length(p-vec3(-3.,3.,50.))-3.',8)+`{vec3 a=vec3(-9.,4.,0.),d=vec3(13.,-30.,0.);float t=clamp(dot(p.xy-a.xy,d.xy)/dot(d.xy,d.xy),0.,1.);vec2 e=p.xy-a.xy-d.xy*t;float h=t*32.7;vec2 g=abs(vec2(fract(h/2.2)-.5,fract(p.z/2.2)-.5))*2.2;put(max(max(length(e)-.09,abs(p.z-36.)-7.),min(g.x,g.y)-.1)*.6,1003.);}`,people:[
    {at:[-33,2,0],face:'face1',style:1,coat:[.8,.6,.46],legs:[.26,.24,.17],pose:{yaw:.4,hip:17,lean:.25,nod:-.4,thigh:[.7,-.5],shin:[.1,-1],arm:[.9,.7],fore:[2,1.9]}},
    {at:[-17,8,0],face:'face3',style:1,coat:[.8,.6,.46],legs:[.26,.24,.17],pose:{yaw:.7,hip:14,lean:.35,nod:-.65,thigh:[1.1,.5],shin:[-.5,-.75],arm:[.7,.9],fore:[1.3,1.5],out:.6}},
    {at:[7,2,11],face:'face0',style:1,coat:[.85,.64,.5],legs:[.26,.24,.17],pose:{yaw:3.5,hip:19,lean:-.08,nod:-.35,thigh:[.5,-.1],shin:[-.7,-1.3],arm:[1.4,2.8],fore:[1.7,2.95],out:.1},hands:[{},{curl:.15}]},
    {at:[29,4,0],face:'face2',style:1,coat:[.8,.6,.46],legs:[.26,.24,.17],pose:{yaw:3.3,hip:15.5,lean:.25,nod:-.5,thigh:[.95,-.35],shin:[-.2,-.85],arm:[.7,.4],fore:[1.6,1.3],out:.65}}]},
  confined:{size:[148,83],eye:[-6,82,42],to:[-3,0,32],fov:.5,light:[-32,40,58],sky:.3,wall:'bunks',things:put('p.y+17.',1)+put('p.z',2)+put('p.x+38.',9)+[2,24].map(z=>put(box([-16,-14,z],[33,6,z+3]),3)+put(`(${box([-15,-13,z+2.4],[32,5,z+5.6],1.2)}-.3*noise(p*.5))*.8`,10)+put(`el(p,vec3(-9.5,-4.,${f(z+7)}),vec3(5.,7.6,2.3))`,10)).join('')+[[-16,6],[33,6],[-16,-14],[33,-14]].map(([x,y])=>put(box([x-1,y-1,0],[x+1,y+1,36]),3)).join(''),people:[
    {at:[10,-1,22.6],face:'face3',coat:KHAKI,pose:{hip:8.4,lean:-.12,nod:.18,thigh:[1.45,1.4],shin:[.05,.2],arm:[-.3,.25],fore:[.35,1],in:.35}}]},
  pass:{size:[107,124],eye:[3,62,36],to:[0,0,28.5],fov:.26,light:[-34,50,64],sky:.2,things:put('p.y+22.',6)+`{${local(ASK,1,1.7)}q.yz=mat2(.97,.24,-.24,.97)*q.yz;put(cp(q,vec3(0.,-1.,.9),vec3(0.,8.,.9),.42,.36),1011.);put(rb3(q,vec3(-.55,-3.,-.1),vec3(.55,2.4,1.5),.2),1011.);put(cp(q,vec3(0.,-1.8,0.),vec3(0.,-2.8,-2.6),.62,.6),1003.);put(max(length(q.xz-vec2(0.,.9))-.62,abs(q.y-7.7)-.35),1011.);put(max(length(q.xz-vec2(0.,.9))-.24,abs(q.y-7.95)-.3),1012.);}`,people:[
    ASK]},
  papers:{size:[140,92],eye:[0,66,32],to:[0,0,28.5],fov:.44,light:[-6,60,62],sky:.17,station:1,things:put('p.z',5)+`{vec3 q=p-${v(PAPER)};q.xy=mat2(.8,.6,-.6,.8)*q.xy;put(rb3(q,vec3(-3.,-.1,-2.2),vec3(3.,.1,2.4),.05),1013.);}`,people:[
    READER,
    {at:[6,0,0],face:'pole',coat:DARK,style:2,smile:-.6,fat:1.08,pose:{yaw:2.4,arm:[.1,.1],fore:[.4,.35]}},
    {at:[18,-5,0],face:'guard',coat:GREY,style:3,hat:1,pose:{yaw:2.7,arm:[.1,.4],fore:[.3,1.3],in:.3}}]},
  bar:{size:[290,178],eye:[0,78,38],to:[0,0,25],fov:.45,light:[-10,34,72],sky:.24,wall:'bar',things:put('p.y+22.',1)+put('p.z',2)+put(box([-21,-21.6,33],[9,-20.6,52],.2),3)+put(box([-19.8,-21,34.2],[7.8,-20.2,50.8],.1),14)+put('max(length((p.xy-vec2(0.,14.))/vec2(1.5,1.))-15.,abs(p.z-14.8)-.8)*.7',15)+[[-6,14,0],[13,9,1],[4.5,20,0],[-13,19,1]].map(([x,y,e])=>`{vec3 q=p-vec3(${f(x)},${f(y)},15.6);float r=1.35+.07*q.z,h=${e?'3.1':'4.7'};put(max(abs(length(q.xy)-r)-.08,abs(q.z-h-.25)-.25)*.8,1016.);put(max(length(q.xy)-r-.06,abs(q.z-h*.5)-h*.5)*.8,1017.);put(max(length(q.xy)-r-.09,abs(q.z-h+.1)-.62)*.8,1021.);}`).join(''),people:[
    {at:[-8.5,-4,-.6],face:'face3',coat:KHAKI,smile:1.3,look:-.2,pose:{...sit,yaw:1.9,lean:.2,arm:[.75,.8],fore:[1.65,1.7],in:.45}},
    {at:[8.5,-4,-.6],face:'face0',coat:KHAKI,smile:1.3,look:.25,pose:{...sit,yaw:2.15,lean:.2,arm:[.8,.7],fore:[1.7,1.6],in:.45}},
    {at:[-25.5,27,-2],s:1.05,face:'face1',coat:[.45,.42,.3],smile:.9,pose:{...sit,yaw:7.3,lean:.15,arm:[.6,.7],fore:[1.5,1.6]}},
    {at:[25.5,27,-2],s:1.05,face:'face2',coat:DARK,style:2,smile:1.1,pose:{...sit,yaw:4.75,lean:.15,arm:[.6,.7],fore:[1.5,1.6]}}]},
};
module.exports={SETS,PAPER};
