import { translate } from "../i18n/index.js";
export function createMaterials({texture, make, solid, images, T}) {
function titleTexture(title,number){return texture(make(1024,1934,(x,w,h)=>{
  x.drawImage(images.wood,0,0,w,h);
  x.save();x.globalCompositeOperation="multiply";x.fillStyle="#45678c";x.fillRect(0,0,w,h);x.restore();
  // subtle premium wood-door shading so the slab stays realistic even at sharp perspective
  let woodGlow=x.createLinearGradient(0,0,w,0);
  woodGlow.addColorStop(0,'rgba(25,26,27,.18)');
  woodGlow.addColorStop(.10,'rgba(230,239,253,.05)');
  woodGlow.addColorStop(.48,'rgba(236,245,255,.02)');
  woodGlow.addColorStop(.82,'rgba(49,51,54,.10)');
  woodGlow.addColorStop(1,'rgba(16,17,18,.22)');
  x.fillStyle=woodGlow; x.fillRect(0,0,w,h);
  x.fillStyle='rgba(255,255,255,.06)'; x.fillRect(0,0,8,h);
  x.fillStyle='rgba(0,0,0,.10)'; x.fillRect(w-10,0,10,h);

  // rebuilt vision panel: straight geometry, no double-applied perspective from the source render
  const p1=[154,405], p2=[298,405], p3=[286,1538], p4=[142,1538];
  function poly(pts){x.beginPath();x.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)x.lineTo(pts[i][0],pts[i][1]);x.closePath()}
  // soft shadow around the metal frame
  x.save(); poly([[132,388],[314,388],[303,1555],[121,1555]]); x.shadowColor='rgba(0,0,0,.35)'; x.shadowBlur=24; x.fillStyle='rgba(0,0,0,.24)'; x.fill(); x.restore();
  // outer metal frame
  poly([[137,392],[309,392],[298,1550],[126,1550]]);
  let metal=x.createLinearGradient(126,0,309,0);
  metal.addColorStop(0,'#0e1012'); metal.addColorStop(.16,'#1f2227'); metal.addColorStop(.45,'#070809'); metal.addColorStop(.78,'#1f2227'); metal.addColorStop(1,'#0e0f11');
  x.fillStyle=metal; x.fill();
  // inner aperture
  poly([p1,p2,p3,p4]);
  x.save(); x.clip();
  {const iw=images.room.width,ih=images.room.height,sc=Math.max(156/iw,1140/ih);x.drawImage(images.room,220-iw*sc/2,970-ih*sc/2,iw*sc,ih*sc);}
  let glass=x.createLinearGradient(0,380,0,1560);
  glass.addColorStop(0,'rgba(16,17,18,.16)');
  glass.addColorStop(.18,'rgba(255,255,255,.08)');
  glass.addColorStop(.58,'rgba(0,0,0,.04)');
  glass.addColorStop(1,'rgba(13,14,14,.22)');
  x.fillStyle=glass; x.fillRect(100,390,240,1165);
  // reflective streaks
  let rg=x.createLinearGradient(150,390,250,390); rg.addColorStop(0,'rgba(255,255,255,0)'); rg.addColorStop(.5,'rgba(255,255,255,.24)'); rg.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=rg; x.fillRect(174,430,34,1040);
  let rg2=x.createLinearGradient(0,0,0,1); x.fillStyle='rgba(236,246,255,.08)'; x.fillRect(215,450,14,990);
  x.restore();
  // slim inner bevel
  poly([[154,405],[298,405],[286,1538],[142,1538]]); x.lineWidth=3; x.strokeStyle='rgba(229,239,253,.35)'; x.stroke();
  poly([[167,425],[285,425],[274,1517],[156,1517]]); x.lineWidth=2; x.strokeStyle='rgba(0,0,0,.34)'; x.stroke();

  // placard
  let a=356,b=382,ww=598,hh=470;
  x.fillStyle='#F8F8F5'; x.fillRect(a,b,ww,hh);
  const scale=ww/400;
  x.save(); x.translate(a,b); x.scale(scale,scale);
  x.fillStyle='#253747';
  x.font='600 30px "Cormorant Door", Georgia, serif';
  const label=`${translate('corridor.classroomDoor')} ${String(number).padStart(2,'0')}`;
  const letters=Array.from(label), spacing=2;
  const widths=letters.map(letter=>x.measureText(letter).width);
  let cursor=200-(widths.reduce((sum,width)=>sum+width,0)+spacing*(letters.length-1))/2;
  x.textAlign='left';
  letters.forEach((letter,i)=>{x.fillText(letter,cursor,58);cursor+=widths[i]+spacing});
  x.strokeStyle='#8E9DAA'; x.lineWidth=1; x.beginPath(); x.moveTo(130,91); x.lineTo(270,91); x.stroke();
  x.textAlign='center'; x.font='600 50px "Cormorant Door", Georgia, serif';
  x.fillText(`${translate('corridor.doorProtocol')} №${number}`,200,159,370);
  x.font='italic 600 38px "Cormorant Door", Georgia, serif';
  const words=title.trim().split(/\s+/);
  let lines=[title];
  if(words.length>1){let best=1,balance=Infinity;for(let i=1;i<words.length;i++){const left=words.slice(0,i).join(' '),right=words.slice(i).join(' ');const score=Math.max(x.measureText(left).width,x.measureText(right).width);if(score<balance){balance=score;best=i}}lines=[words.slice(0,best).join(' '),words.slice(best).join(' ')]}
  lines.forEach((line,i)=>x.fillText(line,200,lines.length===1?249:(i===0?225:277),370));
  x.restore();

  // lever handle
  x.save(); x.translate(798,1170);
  let hm=x.createLinearGradient(-80,0,70,0); hm.addColorStop(0,'#8d8c88'); hm.addColorStop(.22,'#eceef0'); hm.addColorStop(.45,'#77746f'); hm.addColorStop(.8,'#d3d5d7'); hm.addColorStop(1,'#706d69');
  x.fillStyle=hm; x.beginPath(); x.arc(0,0,22,0,Math.PI*2); x.fill();
  x.fillStyle='rgba(0,0,0,.18)'; x.beginPath(); x.arc(0,0,15,0,Math.PI*2); x.fill();
  x.fillStyle=hm; x.beginPath(); x.roundRect(8,-8,128,16,8); x.fill();
  x.restore();
}));}
function makeTextures(){T.wood=texture(images.wood);T.plaster=texture(images.plaster);T.room=texture(images.room);T.black=solid('#1d1f21');T.dark=solid('#2f353f');T.glow=solid('#fffdf8');T.lamp=solid('#ffffff');T.floor=texture(make(1024,1024,(x,w,h)=>{x.filter='grayscale(1) brightness(1.12)';x.drawImage(images.floor,0,0,w,h);x.filter='none';x.fillStyle='rgba(255,254,250,.55)';x.fillRect(0,0,w,h);x.strokeStyle='rgba(135,135,130,.17)';x.lineWidth=2;x.strokeRect(1,1,w-2,h-2)}));T.ceiling=texture(make(1024,256,(x,w,h)=>{let g=x.createLinearGradient(0,0,w,0);for(const [p,c] of [[0,'#fffdfa'],[.028,'#f8f5ef'],[.065,'#d9d8d3'],[.10,'#ededea'],[.17,'#f7f7f4'],[.5,'#fdfdfb'],[.83,'#f7f7f4'],[.90,'#ededea'],[.935,'#d9d8d3'],[.972,'#f8f5ef'],[1,'#fffdfa']])g.addColorStop(p,c);x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#b6b7b4';for(const q of [.105,.895]){x.fillRect(w*q-3,0,6,h);x.fillStyle='#fcfcfa';x.fillRect(w*q-1,0,2,h);x.fillStyle='#b6b7b4'}x.strokeStyle='rgba(130,130,125,.11)';x.beginPath();x.moveTo(0,h-1);x.lineTo(w,h-1);x.stroke()}));T.fixture=texture(make(512,96,(x,w,h)=>{x.fillStyle='#c2c4c4';x.fillRect(0,0,w,h);x.fillStyle='#5b6063';x.fillRect(3,3,w-6,h-6);x.fillStyle='#e2e3e0';x.fillRect(7,8,w-14,h-16);x.fillStyle='#fffefa';x.fillRect(10,17,w-20,h-34)}));T.vent=texture(make(256,128,(x,w,h)=>{x.fillStyle='#dadbd9';x.fillRect(0,0,w,h);x.fillStyle='#a8aaa8';x.fillRect(3,3,w-6,h-6);x.fillStyle='#5d6263';for(let i=9;i<h-6;i+=12)x.fillRect(9,i,w-18,4)}));T.plant=texture(images.plant);T.wall=texture(make(512,1024,(x,w,h)=>{x.drawImage(images.plaster,0,0,w,h*.66);x.fillStyle='#eef2f5';x.fillRect(0,h*.66,w,h*.34);let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.18,'rgba(219,228,237,.14)');g.addColorStop(.35,'rgba(212,221,234,0)');g.addColorStop(1,'rgba(18,26,34,.12)');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#2d3a47';x.fillRect(0,h*.66,w,8);x.fillStyle='#6a7b8c';x.fillRect(0,h-12,w,12)}));
T.window=texture(make(640,1280,(x,w,h)=>{x.drawImage(images.plaster,0,0,w,h*.66);x.drawImage(images.wood,0,h*.66,w,h*.34);let glow=x.createLinearGradient(0,0,0,h*.38);glow.addColorStop(0,'rgba(211,220,233,.68)');glow.addColorStop(.20,'rgba(211,220,233,.18)');glow.addColorStop(.55,'rgba(211,220,233,0)');x.fillStyle=glow;x.fillRect(0,0,w,h*.46);x.fillStyle='#24282d';x.fillRect(0,h*.66,w,9);x.fillRect(0,h-14,w,14);
  const cx=w/2,left=84,right=w-84,top=88,spring=340,bottom=h-30,outerR=(right-left)/2,innerInset=19;
  function archPath(l,r,t,s,b){const c=(l+r)/2, rr=(r-l)/2; x.beginPath(); x.moveTo(l,b); x.lineTo(l,s); x.arc(c,s,rr,Math.PI,0,false); x.lineTo(r,b); x.closePath();}
  x.save(); x.shadowColor='rgba(0,0,0,.28)'; x.shadowBlur=20; x.shadowOffsetY=10; archPath(left,right,top,spring,bottom); x.fillStyle='rgba(0,0,0,.18)'; x.fill(); x.restore();
  archPath(left,right,top,spring,bottom); let metal=x.createLinearGradient(left,0,right,0); metal.addColorStop(0,'#0f1114'); metal.addColorStop(.22,'#1f2227'); metal.addColorStop(.5,'#0b0b0c'); metal.addColorStop(.78,'#1f2227'); metal.addColorStop(1,'#0f1114'); x.fillStyle=metal; x.fill();
  archPath(left+innerInset,right-innerInset,top+innerInset,spring+10,bottom-innerInset); x.save(); x.clip(); x.drawImage(images.room,40,120,w*0.90,h*0.86); let glass=x.createLinearGradient(0,top,0,bottom); glass.addColorStop(0,'rgba(15,15,16,.18)'); glass.addColorStop(.15,'rgba(255,255,255,.08)'); glass.addColorStop(.50,'rgba(0,0,0,.03)'); glass.addColorStop(1,'rgba(13,14,14,.15)'); x.fillStyle=glass; x.fillRect(left+innerInset,top+innerInset,right-left-innerInset*2,bottom-top); let streak=x.createLinearGradient(0,0,w,0); streak.addColorStop(.18,'rgba(255,255,255,0)'); streak.addColorStop(.30,'rgba(255,255,255,.18)'); streak.addColorStop(.36,'rgba(255,255,255,0)'); streak.addColorStop(.66,'rgba(255,255,255,0)'); streak.addColorStop(.74,'rgba(255,255,255,.10)'); streak.addColorStop(.80,'rgba(255,255,255,0)'); x.fillStyle=streak; x.fillRect(left,top,right-left,bottom-top); x.restore();
  // mullions, symmetric and flat so the far right frame does not bulge in oblique corridor views
  x.strokeStyle='rgba(10,9,8,.86)'; x.lineWidth=8; x.beginPath(); x.moveTo(cx,bottom-innerInset); x.lineTo(cx,top+innerInset); x.moveTo(left+78,bottom-innerInset); x.lineTo(left+78,spring+30); x.moveTo(right-78,bottom-innerInset); x.lineTo(right-78,spring+30); x.moveTo(left+innerInset+22,spring+94); x.lineTo(right-innerInset-22,spring+94); x.moveTo(left+innerInset+22,spring+270); x.lineTo(right-innerInset-22,spring+270); x.stroke();
  x.beginPath(); x.arc(cx,spring+8,(right-left)/2-innerInset-8,Math.PI,0,false); x.strokeStyle='rgba(12,10,8,.70)'; x.lineWidth=7; x.stroke();
  // subtle bevel only; importantly, no deep visible right jamb baked into the texture
  archPath(left+innerInset,right-innerInset,top+innerInset,spring+10,bottom-innerInset); x.strokeStyle='rgba(229,238,252,.18)'; x.lineWidth=2; x.stroke();
}));
T.end=texture(make(1024,768,(x,w,h)=>{x.drawImage(images.plaster,0,0,w,h);x.fillStyle='#24282e';x.fillRect(w*.33,h*.18,w*.34,h*.82);x.drawImage(images.wood,w*.345,h*.20,w*.31,h*.80);x.fillStyle='#21252c';x.fillRect(w*.495,h*.20,5,h*.80);x.fillStyle='#343a44';x.fillRect(w*.46,h*.56,12,4);x.fillRect(w*.52,h*.56,12,4);x.textAlign='center';x.fillStyle='#3b434f';x.font='20px Arial';x.fillText('SAFETY  /  ACADEMY',w/2,h*.12)}));}
return {titleTexture, makeTextures};
}

// A recessed opening, not a perspective baked into a photo.
// Local dimensions in metres; the same contour is used for both masks and reveals.
