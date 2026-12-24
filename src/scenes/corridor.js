import { getLanguage, translate } from "../i18n/index.js";
import { createCorridorControls } from "./corridor-controls.js";
import { ASSETS } from "../assets.js";
import { protocols, isProtocolAvailable } from '../data/protocol-registry.js';
import { consumeOpenProtocol, protocolIndexFromId } from "../data/protocol-id.js";
import { vs, fs } from "../engine/shaders.js";
import { createMaterials } from "../engine/materials.js";
import { loadDoorFonts } from "../engine/door-fonts.js";
import { createArchedWindows } from "../engine/arched-window.js";
import { createClassroom } from "./classroom.js";

const PROTOCOLS = protocols;
const protocolTitle = i => PROTOCOLS[i]?.title[getLanguage()] ?? translate('Матеріал готується');
// RU: Берёт короткое название двери из реестра или статус пустого кабинета.
// EN: Gets a short door title from the registry or the empty classroom status.
const doorTitle = i => PROTOCOLS[i]?.doorTitle?.[getLanguage()] ?? translate('Матеріал готується');
// RU: Берёт номер кабинета из реестра, сохраняя номера демонстрационных дверей.
// EN: Gets the classroom number from the registry while retaining demo door numbers.
const doorNumber = i => PROTOCOLS[i]?.order ?? i+1;
const catalogLabel = i => protocolTitle(i) + (PROTOCOLS[i] && !isProtocolAvailable(PROTOCOLS[i]) ? ` · ${translate('Матеріал готується')}` : '');

export function mountCorridor() {
const $=id=>document.getElementById(id),controls=createCorridorControls($('corridorControls')),canvas=$('world'),overlay=$('outline'),ctx=overlay.getContext('2d');
const gl=canvas.getContext('webgl',{antialias:true,alpha:false}), soft=gl?null:canvas.getContext('2d');if(!gl&&!soft)throw Error('No rendering context');
let U={},buf; if(gl){function shader(t,s){let a=gl.createShader(t);gl.shaderSource(a,s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a}let program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);let ap=gl.getAttribLocation(program,'p'),au=gl.getAttribLocation(program,'uv');for(const k of ['eye','turn','scale','mirror','tex','tint','haze'])U[k]=gl.getUniformLocation(program,k);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(au);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(au,2,gl.FLOAT,false,20,12);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(U.tex,0);}
const images={}, sceneTextures=new Set();let buildingScene=false;function imageLoad(k){return new Promise((ok,no)=>{let i=new Image();i.onload=()=>{images[k]=i;ok()};i.onerror=no;i.src=ASSETS[k]})}function texture(src){if(!gl)return src;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(buildingScene)sceneTextures.add(t);return t}function make(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}function solid(color){return texture(make(2,2,x=>{x.fillStyle=color;x.fillRect(0,0,2,2)}))}
let T={},objects=[],floors=[],doors=[],count=8,end=20;const W=4.7,H=3.45,BAY=4.7,START=1.15;let target=0,pos=0,yaw=-.12,yawTarget=-.12,cameraX=0,active=null,entryTime=0,returning=false,savedPos=0,savedTarget=0,savedYaw=-.12,savedYawTarget=-.12,phase='corridor',hover=-1,pointer=null,last=0,viewW=1,viewH=1,F=1.55,sw=1;
function quad(a,b,c,d,t,tint=[1,1,1,1],list=objects){let o={p:[a,b,c,d],t,tint};list.push(o);return o}function wall(s,z0,z1,y0,y1,t,tint=[1,1,1,1],offset=0,list=objects){let x=s*(W/2+offset);let a=s<0?z0:z1,b=s<0?z1:z0;return quad([x,y1,a],[x,y1,b],[x,y0,b],[x,y0,a],t,tint,list)}function cross(z,x0,x1,y0,y1,t,tint=[1,1,1,1]){return quad([x0,y1,z],[x1,y1,z],[x1,y0,z],[x0,y0,z],t,tint)}function flat(y,x0,x1,z0,z1,t,tint=[1,1,1,1],list=objects){return quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],t,tint,list)}
const {titleTexture, makeTextures}=createMaterials({texture,make,solid,images,T});
let addArchedWindow;
function rebuild(n){if(gl)for(const tex of sceneTextures)gl.deleteTexture(tex);sceneTextures.clear();buildingScene=true;objects=[];floors=[];doors=[];count=n;let rows=Math.ceil(n/2);end=START+rows*BAY+1.8;for(let s of [-1,1]){wall(s,-2,START,0,H,T.wall);wall(s,START+rows*BAY,end,0,H,T.wall);for(let r=0;r<rows;r++){let i=r*2+(s===1?1:0),z=START+r*BAY;let win0=z+.15,win1=z+2.15,a=z+2.36,b=z+4.22;wall(s,z,win0,0,H,T.wall);addArchedWindow(s,win0,win1);wall(s,win1,a,0,H,T.wall);wall(s,b,z+BAY,0,H,T.wall);if(i>=n){wall(s,a,b,0,H,T.wall);continue}let top=3.08;wall(s,a,b,top,H,T.plaster);wall(s,a,a+.055,0,top,T.black,undefined,-.012);wall(s,b-.055,b,0,top,T.black,undefined,-.012);wall(s,a,b,top-.07,top,T.black,undefined,-.012);let aa=a+.052,bb=b-.052;let hinge=s<0?aa:bb,dir=s<0?1:-1;let d={i,s,a:aa,b:bb,hinge,dir,width:bb-aa,z:(aa+bb)/2,angle:0,tex:titleTexture(doorTitle(i),doorNumber(i))};doors.push(d); // classroom backdrop sits behind an independently moving door
let roomStart=objects.length;wall(s,a,b,0,top-.065,T.room,[.87,.83,.78,1],2.35);let near=s*W/2,far=s*(W/2+2.35),x0=Math.min(near,far),x1=Math.max(near,far);flat(0,x0,x1,a,b,T.floor,[.75,.72,.66,1]);flat(top,x0,x1,a,b,T.ceiling,[.8,.8,.8,1]);cross(a,x0,x1,0,top,T.wall);cross(b,x0,x1,0,top,T.wall);for(let j=roomStart;j<objects.length;j++)objects[j].room=i;
} // warm continuous light cove with trim
let x=s*(W/2-.025);quad([x,H-.025,-2],[x,H-.025,end],[x,H-.055,end],[x,H-.055,-2],T.glow);let xx=s*(W/2-.07);quad([xx,.055,-2],[xx,.055,end],[xx,0,end],[xx,0,-2],T.black);}
let roof=flat(H,-W/2,W/2,-2,end,T.ceiling);roof.flatColor='#f7f7f4';roof.roof=true;
for(const side of [-1,1]){for(const [a,b,color] of [[.04,.15,'#e1e0dc'],[.15,.21,'#d0d1ce'],[.21,.25,'#fffefa'],[.25,.32,'#eaeae6']]){let x0=side*(W/2-a),x1=side*(W/2-b);let o=flat(H-.009,Math.min(x0,x1),Math.max(x0,x1),-2,end,T.ceiling);o.flatColor=color;o.t=solid(color);}}
for(let z=-2;z<end;z+=BAY){let zz=z+2.2;if(zz+.17<end){flat(H-.014,-W/2+.64,W/2-.64,zz,zz+.17,T.fixture);flat(H-.017,-W/2+.70,W/2-.70,zz+.045,zz+.125,T.lamp).lamp=true;}if(z+.93<end)for(const x of [-1.55,1.25])flat(H-.012,x,x+.30,z+.40,z+.93,T.vent);}
for(let z=-2;z<end;z+=1.45){let z1=Math.min(end,z+1.45);for(let x=-W/2;x<W/2-.01;x+=W/3){flat(0,x,Math.min(W/2,x+W/3),z,z1,T.floor,[1,1,1,.94],floors)}}cross(end,-W/2,W/2,0,H,T.end);cross(-2,-W/2,W/2,0,H,T.wall);for(const [x,z] of [[-1.92,Math.min(5.65,end-.65)],[1.92,Math.min(10.35,end-.65)]]){let p=quad([x-.32,1.32,z],[x+.32,1.32,z],[x+.32,0,z],[x-.32,0,z],T.plant);p.plant={x,z};}buildingScene=false;target=pos=Math.min(pos,maxWalk());updateStatus();}
function maxWalk(){return end-1.8}function updateStatus(){$('status').textContent=String(count).padStart(2,'0')+' '+translate('corridor.classrooms')+'  /  '+Math.round(maxWalk())+' '+translate('corridor.walkway')}
function doorQuad(d){let x=d.s*(W/2-.018),u=d.width,angle=d.angle;let xx=x+d.s*Math.sin(angle)*u,zz=d.hinge+d.dir*Math.cos(angle)*u;return {p:[[x,3.01,d.hinge],[xx,3.01,zz],[xx,.04,zz],[x,.04,d.hinge]],t:d.tex,tint:[1,1,1,1]}}
function draw(o){let a=o.p,v=[...a[0],0,0,...a[1],1,0,...a[2],1,1,...a[0],0,0,...a[2],1,1,...a[3],0,1];gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.bindTexture(gl.TEXTURE_2D,o.t);gl.uniform4fv(U.tint,o.tint);gl.drawArrays(gl.TRIANGLES,0,6)}
function resize(){let d=Math.min(devicePixelRatio||1,1.7);viewW=canvas.clientWidth;viewH=canvas.clientHeight;canvas.width=overlay.width=Math.round(viewW*d);canvas.height=overlay.height=Math.round(viewH*d);ctx.setTransform(d,0,0,d,0,0);if(gl)gl.viewport(0,0,canvas.width,canvas.height);F=1/Math.tan((viewW/viewH<.85?80:66)*Math.PI/360);sw=F/(viewW/viewH)}addEventListener('resize',resize);resize();
const MAX_LOOK=78*Math.PI/180, BASE_LOOK=-.12;
function lookAtPointer(x){const n=clamp(2*x/viewW-1,-1,1);const amount=Math.pow(clamp((Math.abs(n)-.04)/.94,0,1),1.65);return BASE_LOOK+(Math.sign(n)*MAX_LOOK-BASE_LOOK)*amount;}
function project(p){let dx=p[0]-cameraX,dz=p[2]-pos,c=Math.cos(yaw),s=Math.sin(yaw),z=s*dx+c*dz;if(z<.08)return null;let x=c*dx-s*dz;return [viewW*(.5+.5*x*sw/z),viewH*(.5-.5*(p[1]-1.64)*F/z)]}function inside(p,a){let c=false;for(let i=0,j=a.length-1;i<a.length;j=i++)if((a[i][1]>p[1])!==(a[j][1]>p[1])&&p[0]<(a[j][0]-a[i][0])*(p[1]-a[i][1])/(a[j][1]-a[i][1])+a[i][0])c=!c;return c}
function hit(){hover=-1;ctx.clearRect(0,0,viewW,viewH);if(!pointer||phase!=='corridor'||$('panel').classList.contains('open')){$('tip').style.display='none';return}// Intersect the pointer ray with the corridor walls, including visible doors beside or behind the forward axis.
let c=Math.cos(yaw),s=Math.sin(yaw),rx=(2*pointer[0]/viewW-1)/sw,ry=(1-2*pointer[1]/viewH)/F,dx=c*rx+s,dz=-s*rx+c;
let candidates=doors.map(d=>{let t=(d.s*(W/2-.018)-cameraX)/dx;return {d,t,z:pos+t*dz,y:1.64+t*ry}}).filter(v=>Number.isFinite(v.t)&&v.t>=.08&&v.z>=v.d.a&&v.z<=v.d.b&&v.y>=.04&&v.y<=3.01).sort((a,b)=>a.t-b.t);
for(let {d} of candidates){let a=doorQuad(d).p.map(p=>{let x=p[0]-cameraX,z=p[2]-pos;return [c*x-s*z,p[1]-1.64,s*x+c*z]});
for(let f of [p=>p[2]-.08,p=>p[2]/sw+p[0],p=>p[2]/sw-p[0],p=>p[2]/F+p[1],p=>p[2]/F-p[1]]){let out=[];for(let i=0;i<a.length;i++){let p=a[i],q=a[(i+1)%a.length],m=f(p),n=f(q);if(m>=0)out.push(p);if((m>=0)!==(n>=0))out.push(p.map((v,k)=>v+(q[k]-v)*m/(m-n)))}a=out;if(a.length<3)break}if(a.length<3)continue;a=a.map(p=>[viewW*(.5+.5*p[0]*sw/p[2]),viewH*(.5-.5*p[1]*F/p[2])]);if(inside(pointer,a)){hover=d.i;ctx.beginPath();a.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.strokeStyle='#b8c8df';ctx.lineWidth=2;ctx.shadowColor='#b1c2dc';ctx.shadowBlur=9;ctx.stroke();ctx.shadowBlur=0;break}}let tip=$('tip');if(hover>=0){tip.textContent=(isProtocolAvailable(PROTOCOLS[hover])?translate('corridor.enter'):translate('Матеріал готується'))+' · '+protocolTitle(hover);tip.style.display='block';tip.style.left=Math.min(pointer[0]+16,viewW-tip.offsetWidth-12)+'px';tip.style.top=Math.min(pointer[1]+14,viewH-65)+'px'}else tip.style.display='none';canvas.style.cursor=hover>=0&&isProtocolAvailable(PROTOCOLS[hover])?'pointer':'default'}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}function move(d){if(phase!=='corridor')return;target=clamp(target+d,0,maxWalk())}function smooth(a,b,k,dt){return a+(b-a)*(1-Math.exp(-k*dt))}function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function roofObject(){return objects.find(o=>o.roof)}
function softRender(){let c=Math.cos(yaw),s=Math.sin(yaw),w=canvas.width,h=canvas.height;soft.setTransform(1,0,0,1,0,0);soft.globalAlpha=1;soft.fillStyle='#4e5765';soft.fillRect(0,0,w,h);let near=.08;
function cam(p,u,v,mir){let dx=p[0]-cameraX,dz=p[2]-pos;return [c*dx-s*dz,p[1]*mir-1.64,s*dx+c*dz,u,v]}
function lerp(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function clip(a,fn){let o=[];for(let i=0;i<a.length;i++){let p=a[i],q=a[(i+1)%a.length],m=fn(p),n=fn(q);if(m>=0)o.push(p);if((m>=0)!=(n>=0))o.push(lerp(p,q,m/(m-n)))}return o}
function screen(p){return [w*(.5+.5*p[0]*sw/p[2]),h*(.5-.5*p[1]*F/p[2]),p[3],p[4]]}
function triangle(a,b,c,img){let pts=[a,b,c].map(screen),[p,q,r]=pts;let iw=img.width,ih=img.height;let u0=p[2]*iw,v0=p[3]*ih,u1=q[2]*iw,v1=q[3]*ih,u2=r[2]*iw,v2=r[3]*ih;let d=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);if(Math.abs(d)<.0001)return;let A=((q[0]-p[0])*(v2-v0)-(r[0]-p[0])*(v1-v0))/d,B=((q[1]-p[1])*(v2-v0)-(r[1]-p[1])*(v1-v0))/d,C=((u1-u0)*(r[0]-p[0])-(u2-u0)*(q[0]-p[0]))/d,D=((u1-u0)*(r[1]-p[1])-(u2-u0)*(q[1]-p[1]))/d;soft.save();soft.beginPath();let cx=(p[0]+q[0]+r[0])/3,cy=(p[1]+q[1]+r[1])/3;pts.forEach((t,i)=>{let dx=t[0]-cx,dy=t[1]-cy,l=Math.hypot(dx,dy)||1;let x=t[0]+dx/l*.65,y=t[1]+dy/l*.65;i?soft.lineTo(x,y):soft.moveTo(x,y)});soft.closePath();soft.clip();soft.setTransform(A,B,C,D,p[0]-A*u0-C*v0,p[1]-B*u0-D*v0);soft.drawImage(img,0,0);soft.restore()}
function tess(a,b,c,img,level){let min=Math.min(a[2],b[2],c[2]),max=Math.max(a[2],b[2],c[2]);if(level>0&&max/min>1.12){let ab=lerp(a,b,.5),bc=lerp(b,c,.5),ca=lerp(c,a,.5);tess(a,ab,ca,img,level-1);tess(ab,b,bc,img,level-1);tess(ca,bc,c,img,level-1);tess(ab,bc,ca,img,level-1)}else triangle(a,b,c,img)}
function prepare(o,mir){let a=o.p.map((p,i)=>cam(p,[0,1,1,0][i],[0,0,1,1][i],mir));for(let f of [p=>p[2]-near,p=>p[2]*1.03/sw+p[0],p=>p[2]*1.03/sw-p[0],p=>p[2]*1.03/F+p[1],p=>p[2]*1.03/F-p[1]]){a=clip(a,f);if(a.length<3)return null}let z=a.reduce((s,p)=>s+p[2],0)/a.length;return {a,z,o}}
function pass(list,mir,alpha){let items=list.map(o=>prepare(o,mir)).filter(Boolean);const groups=new Map();for(const item of items){if(item.o.archGroup){let g=groups.get(item.o.archGroup);if(!g){g=[];groups.set(item.o.archGroup,g)}g.push(item)}}for(const g of groups.values()){const z=(g.find(item=>item.o.archLayer===2)||g.find(item=>item.o.archLayer===0)||g[0]).z;for(const item of g)item.sortZ=z}const roofRef=roofObject();items.sort((a,b)=>(a.o===roofRef&&b.o!==roofRef?-1:b.o===roofRef&&a.o!==roofRef?1:0)|| (a.o.archGroup&&a.o.archGroup===b.o.archGroup?(a.o.archLayer-b.o.archLayer||b.z-a.z):(b.sortZ??b.z)-(a.sortZ??a.z)));for(let {a,o} of items){soft.globalAlpha=alpha*(o.tint[3]||1);if(o.flatColor){const pts=a.map(screen);soft.beginPath();pts.forEach((p,i)=>i?soft.lineTo(p[0],p[1]):soft.moveTo(p[0],p[1]));soft.closePath();soft.fillStyle=o.flatColor;soft.fill();}else if(o.archLayer===1){
  // Draw each solid reveal as a single polygon, rather than a mesh of textured triangles.
  const pts=a.map(screen);const mid=(p,q)=>p.map((v,i)=>(v+q[i])/2);const m0=cam(mid(o.p[0],o.p[3]),0,.5,mir),m1=cam(mid(o.p[1],o.p[2]),1,.5,mir);let u0=m0[2]>near?screen(m0):pts.reduce((p,q)=>q[2]<p[2]?q:p),u1=m1[2]>near?screen(m1):pts.reduce((p,q)=>q[2]>p[2]?q:p);
  const g=soft.createLinearGradient(u0[0],u0[1],u1[0],u1[1]);g.addColorStop(0,o.archSill?'#cbccc9':'#babbb8');g.addColorStop(.8,o.archSill?'#999b98':'#777a77');g.addColorStop(1,o.archSill?'#777a77':'#4d504e');
  soft.beginPath();pts.forEach((p,i)=>i?soft.lineTo(p[0],p[1]):soft.moveTo(p[0],p[1]));soft.closePath();soft.fillStyle=g;soft.fill();soft.strokeStyle=g;soft.lineWidth=1.1;soft.stroke();
}else for(let j=1;j<a.length-1;j++)tess(a[0],a[j],a[j+1],o.t,4)}}
let dq=doors.map(doorQuad),vis=objects.filter(o=>o.room===undefined||active?.i===o.room);if(phase==='corridor'||phase==='return')pass([...vis,...dq],-1,1);pass(floors,1,1);pass([...vis.filter(o=>!o.lamp),...dq],1,1);pass(vis.filter(o=>o.lamp),1,1);soft.globalAlpha=1;}
function updatePlants(){for(const o of objects){if(!o.plant)continue;const {x,z}=o.plant;let dx=cameraX-x,dz=pos-z,L=Math.hypot(dx,dz)||1;let ux=-dz/L*.33,uz=dx/L*.33;o.p=[[x-ux,1.33,z-uz],[x+ux,1.33,z+uz],[x+ux,0,z+uz],[x-ux,0,z-uz]];}}
function render(now){if(phase==='room')return;let dt=Math.min(.1,(now-last)/1000||.016);last=now;if(phase==='corridor'){pos=smooth(pos,target,7,dt);yaw=smooth(yaw,yawTarget,5,dt);cameraX=smooth(cameraX,0,7,dt)}else if(active){let t=(now-entryTime)/1000;if(phase==='return'){cameraX=smooth(cameraX,0,5,dt);yaw=smooth(yaw,savedYaw,4,dt);pos=smooth(pos,savedPos,5,dt);active.angle=smooth(active.angle,0,5,dt);if(t>1.45){active.angle=0;active=null;phase='corridor';pos=savedPos;target=savedTarget;yaw=savedYaw;yawTarget=savedYawTarget}}}updatePlants();if(gl){gl.clearColor(.76,.76,.75,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(U.eye,cameraX,1.64,pos);gl.uniform2f(U.turn,Math.cos(yaw),Math.sin(yaw));gl.uniform2f(U.scale,sw,F);gl.uniform1f(U.haze,.006);let dq=doors.map(doorQuad); // reflected geometry under the floor, then opaque room/corridor and a polished stone surface
if(phase==='corridor'||phase==='return'){gl.uniform1f(U.mirror,-1);for(let o of objects)if(o.room===undefined||active?.i===o.room)draw(o);for(let o of dq)draw(o)}gl.uniform1f(U.mirror,1);for(let o of objects)if(o.room===undefined||active?.i===o.room)draw(o);for(let o of dq)draw(o);for(let o of floors)draw(o);}else softRender();$('progress').value=Math.round(pos/maxWalk()*1000);$('intro').style.opacity=phase==='corridor'?Math.max(0,1-pos/2.8):0;hit();requestAnimationFrame(render)}
function roomAddress(id) {
  const url=new URL(location.href);
  if(id) url.searchParams.set('protocol',id); else url.searchParams.delete('protocol');
  history.replaceState(history.state,'',url);
}
function enter(i){if(phase!=='corridor'||!isProtocolAvailable(PROTOCOLS[i]))return;active=doors.find(d=>d.i===i);if(!active)return;savedPos=pos;savedTarget=target;savedYaw=yaw;savedYawTarget=yawTarget;target=pos;phase='room';$('tip').style.display='none';$('panel').classList.remove('open');pointer=null;controls.hide();roomAddress(PROTOCOLS[active.i].id);showCourse(PROTOCOLS[active.i].id);window.dispatchEvent(new CustomEvent('academy:scene',{detail:{title:protocolTitle(active.i)}}))}
function back(){if(!active||phase==='return')return;roomAddress(null);hideClassroom();window.dispatchEvent(new CustomEvent('academy:scene',{detail:{title:null}}));phase='return';entryTime=performance.now();$('panel').classList.remove('open');controls.show();requestAnimationFrame(render)}
function openProtocolById(protocolId){const i=protocolIndexFromId(protocolId);if(i<0||!isProtocolAvailable(PROTOCOLS[i]))return false;if(i>=count)rebuild((i%2===0?i+2:i+1));if(!doors.find(d=>d.i===i))return false;enter(i);return true}

const {showCourse, hideClassroom}=createClassroom($);
$('classBack').onclick=back;

function catalog(){if(phase==='room'){back();return}if(phase!=='corridor')return;let p=$('panel');if(p.classList.contains('open')){p.classList.remove('open');return}p.innerHTML='<button class="close" id="closeList">×</button><div class="eyebrow" id="catalogCampus" style="color:#606d80"></div><h2 id="catalogTitle"></h2><p id="catalogDescription"></p><div id="list"></div><label><span id="catalogPublished"></span> <select id="quantity">'+[...new Set([2,4,6,8,12,16,count,Math.ceil(PROTOCOLS.length/2)*2])].sort((a,b)=>a-b).map(n=>`<option ${n===count?'selected':''}>${n}</option>`).join('')+'</select></label>';p.classList.add('open');renderCatalogText();$('closeList').onclick=()=>p.classList.remove('open');$('list').replaceChildren(...Array.from({length:count},(_,i)=>{
  const item=document.createElement('button'); item.className='listbtn'; item.dataset.i=String(i);
  const label=document.createElement('span'), number=document.createElement('span'), arrow=document.createElement('span');
  number.className='number'; number.textContent=String(i+1).padStart(2,'0');
  label.append(number,document.createTextNode('  '+catalogLabel(i)));
  arrow.textContent=isProtocolAvailable(PROTOCOLS[i])?'↗':'';
  item.append(label,arrow); return item;
}));p.querySelectorAll('[data-i]').forEach(b=>{b.disabled=!isProtocolAvailable(PROTOCOLS[+b.dataset.i]);b.onclick=()=>enter(+b.dataset.i)});$('quantity').onchange=e=>{rebuild(+e.target.value);p.classList.remove('open');catalog()}}
$('catalog').onclick=catalog;$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})};$('prev').onclick=()=>move(-1.5);$('next').onclick=()=>move(1.5);$('reset').onclick=()=>{if(phase==='corridor'){target=0;yawTarget=BASE_LOOK;yaw=BASE_LOOK}};$('progress').oninput=e=>{if(phase==='corridor')target=+e.target.value/1000*maxWalk()};canvas.addEventListener('wheel',e=>{if(phase!=='corridor')return;e.preventDefault();move(e.deltaY*(e.deltaMode===1?.08:e.deltaMode===2?1:.009))},{passive:false});
// RU: После touch браузер шлёт mouse/pointer — не сбрасывать yaw и не перехватывать взгляд.
// EN: After touch the browser emits mouse/pointer — do not reset yaw or steal look control.
let suppressPointerLookUntil=0;
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||performance.now()<suppressPointerLookUntil)return;pointer=[e.clientX-canvas.getBoundingClientRect().left,e.clientY-canvas.getBoundingClientRect().top];if(phase==='corridor')yawTarget=lookAtPointer(pointer[0])});
canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='touch'||performance.now()<suppressPointerLookUntil)return;pointer=null;yawTarget=BASE_LOOK});
canvas.addEventListener('click',e=>{if(e.pointerType==='touch'||performance.now()<suppressPointerLookUntil)return;if(hover>=0)enter(hover)});
// RU: Сенсор: вертикаль — ходьба, горизонталь — относительный взгляд (сохраняется), тап — дверь.
// EN: Touch: vertical walks, horizontal relative look (persists), tap opens a door.
const TOUCH_AXIS=12, TOUCH_TAP=10, TOUCH_YAW=0.0045; let touch=null;
canvas.addEventListener('touchstart',e=>{if(phase!=='corridor'||e.touches.length!==1){touch=null;return;}const rect=canvas.getBoundingClientRect();const t=e.touches[0];touch={x0:t.clientX-rect.left,y0:t.clientY-rect.top,x:t.clientX-rect.left,y:t.clientY-rect.top,axis:null,moved:0};},{passive:true});
canvas.addEventListener('touchmove',e=>{if(!touch||phase!=='corridor')return;e.preventDefault();const rect=canvas.getBoundingClientRect();const t=e.touches[0];const x=t.clientX-rect.left,y=t.clientY-rect.top;const dx=x-touch.x,dy=y-touch.y;touch.x=x;touch.y=y;touch.moved=Math.hypot(x-touch.x0,y-touch.y0);if(!touch.axis){if(Math.abs(x-touch.x0)<TOUCH_AXIS&&Math.abs(y-touch.y0)<TOUCH_AXIS)return;touch.axis=Math.abs(x-touch.x0)>Math.abs(y-touch.y0)?'x':'y';}if(touch.axis==='y')move((-dy)*0.028);else if(touch.axis==='x')yawTarget=clamp(yawTarget+dx*TOUCH_YAW,-MAX_LOOK,MAX_LOOK);},{passive:false});
canvas.addEventListener('touchend',()=>{if(!touch)return;suppressPointerLookUntil=performance.now()+800;if(touch.axis===null&&touch.moved<TOUCH_TAP&&phase==='corridor'){pointer=[touch.x0,touch.y0];hit();if(hover>=0)enter(hover);}touch=null;pointer=null;hover=-1;hit();});
canvas.addEventListener('touchcancel',()=>{suppressPointerLookUntil=performance.now()+800;touch=null;pointer=null;});
addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(document.querySelector('dialog[open]'))return;
    if(phase==='room'){back();return;}
    if(active)back();else $('panel').classList.remove('open');
    return;
  }
  if(e.target.matches('input,select,button'))return;
  if(e.key==='ArrowDown'||e.key==='w'){e.preventDefault();move(1.5)}
  if(e.key==='ArrowUp'||e.key==='s'){e.preventDefault();move(-1.5)}
});
// RU: Обновляет подписи коридора без изменения его состояния.
// EN: Updates corridor labels without changing scene state.
function renderCorridorText() {
  const text = {'toLobby':'corridor.home','catalog':'corridor.catalog'};
  for (const [id,key] of Object.entries(text)) $(id).textContent=translate(key);
  const attributes = {'full':'corridor.fullscreen','prev':'corridor.back','next':'corridor.forward','reset':'corridor.reset','progress':'corridor.position'};
  for (const [id,key] of Object.entries(attributes)) $(id).setAttribute('aria-label',translate(key));
  document.querySelector('.corridor-header .brand').textContent=translate('Протоколи безпеки');
  document.querySelector('.corridor-header small').textContent=translate('corridor.campus')+' / 03';
  $('toFooter').textContent=translate('site.infoLabel')+' ↓';
  $('toScene').textContent='↑ '+translate('corridor.campus');
  const intro = $('intro');
  intro.querySelector('.eyebrow').textContent=translate('corridor.eyebrow');
  intro.querySelector('h1').replaceChildren(document.createTextNode(translate('corridor.intro1')),document.createElement('br'),document.createTextNode(translate('corridor.intro2')));
  intro.querySelector('p').textContent=translate('corridor.intro');
  const touchUi=matchMedia('(hover:none), (pointer:coarse), (max-width:700px)').matches || navigator.maxTouchPoints>0;
  controlsElement.querySelector('.hint').textContent=translate(touchUi?'corridor.hintTouch':'corridor.hint');
  const labels=controlsElement.querySelectorAll('.progressLabel'); labels[0].textContent=translate('corridor.start'); labels[1].textContent=translate('corridor.end');
  if (!$('loading').hidden && !loadError) $('loading').textContent=translate('corridor.loading');
  if (loadError) $('loading').textContent=translate('corridor.error')+': '+loadError;
  document.title=translate('Протоколи безпеки')+' — '+translate('corridor.protocols');
  if (doors.length) updateStatus();
}
// RU: Обновляет открытый каталог, сохраняя выбор и прокрутку.
// EN: Updates the open catalog while preserving selection and scroll.
function renderCatalogText() {
  if (!$('catalogTitle')) return;
  $('catalogCampus').textContent=translate('corridor.campus'); $('catalogTitle').textContent=translate('corridor.catalog');
  $('catalogDescription').textContent=translate('corridor.catalogDescription'); $('catalogPublished').textContent=translate('corridor.published');
  $('closeList').setAttribute('aria-label',translate('corridor.close'));
  $('list').querySelectorAll('[data-i]').forEach(button => { const label=button.querySelector('span'); const number=label.querySelector('.number'); label.replaceChildren(number, document.createTextNode('  '+catalogLabel(+button.dataset.i))); });
}
const controlsElement=$('corridorControls');
let loadError=null;
renderCorridorText();
// RU: Обновляет текстуры дверей без изменения положения и состояния сцены.
// EN: Updates door textures without changing scene position or state.
window.addEventListener('academy:language', () => {
  renderCorridorText(); renderCatalogText();
  for (const door of doors) { const old = door.tex; door.tex = titleTexture(doorTitle(door.i), doorNumber(door.i)); if (gl) { gl.deleteTexture(old); sceneTextures.delete(old); sceneTextures.add(door.tex); } }
  if (active && phase === 'room') { window.dispatchEvent(new CustomEvent('academy:scene',{detail:{title:protocolTitle(active.i)}})); }
});
Promise.all([...Object.keys(ASSETS).map(imageLoad), loadDoorFonts()]).then(()=>{
  makeTextures();
  addArchedWindow=createArchedWindows({make,texture,images,quad,wall,H,W});
  const requested=new URLSearchParams(location.search).get('protocol');
  const stored=consumeOpenProtocol();
  const pending=requested ? {protocolId:requested,scene:'classroom'} : stored;
  const pendingIndex=pending?protocolIndexFromId(pending.protocolId):-1;
  rebuild(Math.max(8,PROTOCOLS.length,pendingIndex>=0?pendingIndex+1:0));
  $('loading').hidden=true;
  requestAnimationFrame(render);
  if(pending&&pending.scene==='classroom') queueMicrotask(()=>openProtocolById(pending.protocolId));
}).catch(e=>{loadError=e.message;renderCorridorText();console.error(e)});
matchMedia('(hover:none), (pointer:coarse), (max-width:700px)').addEventListener('change',renderCorridorText);
}

