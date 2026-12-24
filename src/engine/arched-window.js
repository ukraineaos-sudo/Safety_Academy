export function createArchedWindows({make, texture, images, quad, wall, H, W}) {
  const width=2, left=.25, right=1.75, bottom=.075, spring=2.42;
  const radius=(right-left)/2, centre=(left+right)/2, depth=.22;
  const contour=[[left,bottom],[left,spring]];
  for(let j=1;j<=64;j++) {
    const a=Math.PI*(1-j/64);
    contour.push([centre+radius*Math.cos(a),spring+radius*Math.sin(a)]);
  }
  contour.push([right,bottom]);
  const tw=1024, th=Math.round(tw*H/width);
  function path(ctx) {
    ctx.beginPath();
    contour.forEach(([u,y],i)=>ctx[i?'lineTo':'moveTo'](u*tw/width,(H-y)*th/H));
    ctx.closePath();
  }
  const facade=texture(make(tw,th,(ctx,w,h)=>{
    ctx.drawImage(images.plaster,0,0,w,h*.66);
    ctx.fillStyle="#eef2f5";ctx.fillRect(0,h*.66,w,h*.34);
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'rgba(212,221,234,.68)');g.addColorStop(.12,'rgba(212,221,234,.18)');
    g.addColorStop(.35,'rgba(212,221,234,0)');g.addColorStop(1,'rgba(25,26,28,.20)');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#2d3a47';ctx.fillRect(0,h*.66,w,8*h/1024);ctx.fillStyle='#6a7b8c';ctx.fillRect(0,h-12*h/1024,w,12*h/1024);
    // A slim dark trim is painted in the wall plane, never laid over it in 3D.
    path(ctx);ctx.strokeStyle='#252930';ctx.lineWidth=24;ctx.lineJoin='round';ctx.stroke();
    ctx.globalCompositeOperation='destination-out';path(ctx);ctx.fill();
  }));
  const glazing=texture(make(tw,th,(ctx,w,h)=>{
    path(ctx);ctx.save();ctx.clip();
    const x0=left*w/width, x1=right*w/width, y0=(H-spring-radius)*h/H,y1=(H-bottom)*h/H;
    const dw=x1-x0,dh=y1-y0,iw=images.room.width,ih=images.room.height;
    const scale=Math.max(dw/iw,dh/ih);
    ctx.drawImage(images.room,x0+(dw-iw*scale)/2,y0+(dh-ih*scale)/2,iw*scale,ih*scale);
    const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba(15,15,16,.12)');g.addColorStop(.5,'rgba(227,237,251,.035)');g.addColorStop(1,'rgba(13,14,14,.12)');ctx.fillStyle=g;ctx.fillRect(x0,y0,dw,dh);
    ctx.strokeStyle='#191b1f';ctx.lineWidth=17;path(ctx);ctx.stroke();
    ctx.strokeStyle='#202225';ctx.lineWidth=8;
    ctx.beginPath();for(const x of [x0+dw/3,x0+2*dw/3]){ctx.moveTo(x,y0);ctx.lineTo(x,y1)}
    for(const y of [y0+dh*.31,y0+dh*.62,y0+dh*.81]){ctx.moveTo(x0,y);ctx.lineTo(x1,y)}ctx.stroke();
    ctx.strokeStyle='rgba(206,215,228,.23)';ctx.lineWidth=2;
    ctx.beginPath();for(const x of [x0+dw/3-4,x0+2*dw/3-4]){ctx.moveTo(x,y0);ctx.lineTo(x,y1)}ctx.stroke();
    ctx.restore();
  }));
  const lining=texture(make(256,64,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,'#babbb8');g.addColorStop(.12,'#a9aaa6');g.addColorStop(.8,'#777a77');g.addColorStop(1,'#4d504e');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }));
  const sill=texture(make(256,64,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,'#a7a9a6');g.addColorStop(.1,'#cbccc9');g.addColorStop(1,'#777a77');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }));
  return function addArchedWindow(s,z0,z1){
    const group={};
    const near=s*W/2,far=s*(W/2+depth);
    const worldZ=u=>s<0?z0+u:z1-u;
    const p=(x,[u,y])=>[x,y,worldZ(u)];
    // The back and front are masked planes, with actual connecting geometry.
    const rear=wall(s,z0,z1,0,H,glazing,undefined,depth);rear.archGroup=group;rear.archLayer=0;
    for(let j=0;j<contour.length;j++){
      const a=contour[j],b=contour[(j+1)%contour.length];
      const isSill=j===contour.length-1;
      const o=quad(p(near,a),p(far,a),p(far,b),p(near,b),isSill?sill:lining);
      o.archGroup=group;o.archLayer=1;o.archSill=isSill;
    }
    const front=wall(s,z0,z1,0,H,facade);front.archGroup=group;front.archLayer=2;
  };
}

// Approved V3.4 classroom image, board and visibility behavior.
