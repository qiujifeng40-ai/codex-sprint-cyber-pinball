'use strict';
const canvas=document.getElementById('arena');
let ctx=canvas.getContext('2d',{alpha:true});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const bitmaps={};
for(let name of ['b0','b1','b2','b3','b4','b5','r9','r14']){
  let img=new Image();img.src='assets/'+name+'.webp';bitmaps[name]=img;
}
function disc(x,y,r,fill,stroke,width=1){
  ctx.beginPath();ctx.arc(x,y,Math.max(.01,r),0,TAU);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function stroke(points,color,width=1){
  ctx.beginPath();ctx.moveTo(points[0],points[1]);
  for(let j=2;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function arc(x,y,r,start,end,color,width){
  ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function stops(grad,colors){colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad}
function vertical(top,bottom,...colors){return stops(ctx.createLinearGradient(0,top,0,bottom),colors)}
function halo(x,y,r,color,alpha='94'){
  let g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+alpha);g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function star(x,y,r,color,points=4,depth=.26){
  ctx.beginPath();
  for(let j=0;j<points*2;j++){
    let a=j*Math.PI/points,d=j%2?depth*r:r;
    ctx.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function textAt(str,x,y,size,color,width=3,font='Russo, sans-serif',max=360){
  ctx.font=size+'px '+font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=width;ctx.strokeStyle='#160832';
  if(width)ctx.strokeText(str,x,y,max);
  ctx.fillStyle=color;ctx.fillText(str,x,y,max);
}
function sprite(name,x,y,w,h=w){
  let im=bitmaps[name];if(im&&im.naturalWidth)ctx.drawImage(im,x-w/2,y-h/2,w,h);
}
function makeSurface(w,h,draw){
  let orig=ctx,cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;
  ctx=cv.getContext('2d');ctx.scale(2,2);ctx.lineCap='round';ctx.lineJoin='round';
  draw();ctx=orig;return cv;
}
function buildPeg(t){
  return makeSurface(68,68,()=>{
    ctx.translate(34,34);
    let c=C[t],base=['#005aa8','#a10b65','#5114ba','#ff770d','#ab1428'][t],
        hot=['#9ffeff','#ffbbd9','#e2adff','#fff889','#ffcb53'][t],r=t<3?10:13;
    halo(0,0,r*2.35,c,'bc');
    disc(0,1,r+1.7,'#090722');
    if(t<3){
      // Bright stamped caps, curved ribs and a glass specular on each lantern.
      let g=stops(ctx.createRadialGradient(-2,-4,.3,0,0,11),[hot,c,base,'#160946']);
      disc(0,0,r,g,c,1.45);
      disc(0,0,r-2.25,null,hot+'ad',.75);
      ctx.beginPath();ctx.ellipse(0,0,5,8,0,0,TAU);ctx.strokeStyle=hot+'7f';ctx.lineWidth=.85;ctx.stroke();
      ctx.beginPath();ctx.ellipse(-2.8,-4.1,4,2.1,-.38,0,TAU);ctx.fillStyle='#ffffffc9';ctx.fill();
      arc(0,0,8,.69,2.18,c,1.5);
      stroke([-2.4,-10,2.4,-10],hot,1.5);
      stroke([-2,10,2,10],c,1.5);
      disc(4,3,1,hot);
    }else if(t===3){
      disc(0,0,r,vertical(-13,13,'#fffbb5','#ffb919','#fb6909','#ffd338'),'#ffe76b',1.5);
      disc(0,0,10,vertical(-10,10,'#d9620d','#ffae08'),'#9a3308',1);
      star(0,1,8.7,'#b94b13',5,.55);star(0,-.3,8.4,'#fff488',5,.54);
      arc(0,0,11.7,3.71,5.07,'#fff',1.4);star(9,-9,4,'#fff');
    }else{
      ctx.save();ctx.rotate(.48);
      stroke([0,-13,1,-18,5,-19],'#ffb821',2);star(6,-19,5,'#ff711d',7,.44);star(6,-19,4,'#fff67d');
      stroke([-3.8,-12.8,3.8,-12.8],'#481335',5);stroke([-3.5,-12,3.5,-12],'#ffe66b',2);ctx.restore();
      disc(0,0,r,vertical(-13,13,'#ff7e47','#ff283d','#8a1131'),'#ffb448',1.6);
      disc(0,0,10,'#44102f','#ce1028',1.3);
      star(0,0,9.5,'#ff3e22',8,.5);star(0,0,7,'#ffd438',6,.42);star(0,0,4,'#fff');
      arc(0,0,11,3.37,4.34,'#fff4c2',1.5);
    }
  });
}
const gems=Array.from({length:5},(_,i)=>buildPeg(i));
const steel=makeSurface(38,38,()=>{
  ctx.translate(19,19);
  disc(0,0,9.1,'#09062d','#efffff',1.2);
  disc(0,0,8,vertical(-8,8,'#ffffff','#ccdfff','#789ae9','#202056','#111032','#ee8ac0','#ffffff'));
  disc(0,-1,7.7,null,'#77e8ff',1.1);
  arc(0,-.5,6.7,2.4,4.6,'#fff',1.8);star(3,-5,5,'#fff');
});
function rail(points,c,w){
  stroke(points,'#0c0828',w+7);
  stroke(points,'#473579',w+4);stroke(points,'#160930',w+2);
  stroke(points,c,w);stroke(points,'#ffe8ff',w*.28);
}
const cabinet=makeSurface(390,844,()=>{
  for(let j=0;j<2;j++){
    ctx.save();if(j){ctx.translate(390,0);ctx.scale(-1,1)}
    let c=C[j];
    ctx.fillStyle=vertical(100,730,'#181043','#281047','#0e0b2c');ctx.fillRect(0,104,10,648);
    stroke([2,105,2,745],'#594584',2);
    rail([8,107,8,614,68,684],c,3);
    rail([10,616,72,685],c,6);
    // Bezel accents are cached with the rails. No per-frame shadowBlur on pegs.
    for(let y of [164,300,476,560]){
      for(let k=0;k<4;k++)stroke([8,y+9*k,8,y+9*k+4],'#180733',5);
      stroke([3,y-8,3,y+38],c,2);
    }
    stroke([3,636,55,695,55,704,16,750,0,750],'#0a0823',8);
    ctx.fillStyle='#0e0a2bdd';ctx.fill();
    stroke([2,643,47,696,47,704,12,744],c+'9f',2);
    for(let k=0;k<4;k++){
      let x=9+9*k,y=667+10*k;
      stroke([x-3,y,x+3,y+7],c+'a5',3);
    }
    for(let y=709;y<745;y+=9)disc(8,y,1.8,c);
    for(let k=0;k<3;k++){
      let x=89+k*16,y=724+k*5;
      stroke([x+6,y-3,x,y,x+3,y+6],c+'a1',2.5);
    }
    ctx.restore();
  }
});
function drawPeg(p,t){
  if(p.lit){
    let q=Math.max(0,p.pop/.36),c=C[p.t];
    if(q>0){
      ctx.globalAlpha=q;halo(p.x,p.y,p.r*2,c,'ff');disc(p.x,p.y,p.r*q,'#fffcd1');ctx.globalAlpha=1;
    }
    disc(p.x,p.y,5,'#fffedc3d',c+'8a',1);star(p.x,p.y,3,'#ffffe2');
    return;
  }
  ctx.drawImage(gems[p.t],p.x-34,p.y-34,68,68);
  if(p.t===3)star(p.x+9,p.y-9,3.5+2.7*Math.sin(t*4+p.x),'#fff');
  if(p.t===4)star(p.x+14,p.y-14,2.6+2*Math.sin(t*23+p.x),'#fff');
}
function drawPortal(p,j,t){
  ctx.save();ctx.translate(p.x,p.y);let c=j?C[1]:C[0];
  halo(0,0,42,c);
  ctx.rotate((j?1:-1)*t*2);
  disc(0,0,22,'#130537',c,1.5);sprite('r9',0,0,45);
  for(let k=0;k<3;k++){
    ctx.rotate(TAU/3);
    arc(0,0,25,0,1.26,c,2.1);star(25,0,3,'#fff');
    arc(0,0,10,0,1,c,1.8);
  }
  ctx.restore();
}
function drawBoss(g){
  let b=g.boss,c=['#ff5656','#fde051','#ffad40','#be73ff','#00ffce'][g.index],t=g.time;
  ctx.save();ctx.translate(b.x,b.y);
  halo(0,0,80,c,'a0');
  disc(0,0,43,'#120424',c,2);
  disc(0,0,40,'#330e35','#ffd785',1.3);
  for(let i=0;i<28;i++){
    let a=i*TAU/28+t*.22;
    disc(Math.cos(a)*46,Math.sin(a)*46,i%2?1:1.65,i%2?c:'#ffeaaa');
  }
  for(let p of b.parts){
    if(p.hp<=0)continue;
    let a=Math.atan2(p.y-b.y,p.x-b.x);
    arc(0,0,50,a-.39,a+.39,'#0beafa36',8);
    arc(0,0,51,a-.4,a+.4,C[0],2);
    arc(0,0,54,a-.38,a+.38,'#d8ffff',1);
  }
  let d=85+Math.sin(t*3)*2+6*b.flash/.24;
  sprite('b'+g.index,0,-2,d);
  if(b.flash>0)disc(0,0,42,'rgba(255,251,215,'+b.flash*2.9+')');
  ctx.restore();
  for(let p of b.parts){
    if(p.hp<=0)continue;
    ctx.save();ctx.translate(p.x,p.y);
    halo(0,0,23,'#28efff');
    const path=[0,-12,11,-8,10,3,6,9,0,13,-6,9,-10,3,-11,-8,0,-12];
    stroke(path,'#03113f',5);ctx.fillStyle=vertical(-12,13,'#65fbff','#2354e6','#0c1555');ctx.fill();
    stroke(path,'#6cffff',2.1);
    stroke([-6,-5,0,-7,6,-5,5,3,0,8,-5,3,-6,-5],'#dcffff',1.25);
    if(p.hp>1)star(0,0,5,'#fff79e');
    ctx.restore();
  }
}
function drawCannon(g){
  let t=g.time;
  ctx.save();ctx.translate(LX,LY);
  halo(0,0,52,'#ff4a27','c9');
  stroke([0,-42,0,-18],'#570827',5);stroke([0,-42,0,-18],'#ffbd31',1.6);
  ctx.save();ctx.rotate(-g.angle);
  let y=34-Math.max(0,g.spawn)*24;
  stroke([0,7,0,y-4],'#120828',23);
  stroke([0,7,0,y-4],'#d44322',19);
  stroke([-5,6,-5,y-3],'#ffca2f',5);
  stroke([5,6,5,y-3],'#812337',5);
  stroke([-10,y-7,10,y-7],'#250926',8);
  stroke([-10,y-7,10,y-7],'#ffbd29',5);
  stroke([-10,y-8,10,y-8],'#fffb93',1.5);ctx.restore();
  sprite('b5',0,-2,57,58);
  if(g.mode==='aim'){
    let b=shoot(g.angle);halo(b.x-LX,b.y-LY,20,'#45f9ff');
    ctx.drawImage(steel,b.x-LX-19,b.y-LY-19,38,38);
  }
  ctx.restore();
}
function drawAim(g){
  let {path,impact}=g.preview();
  let off=(g.time*29)%12;
  ctx.save();
  for(let k=1;k<path.length;k++){
    let a=path[k-1],b=path[k],len=distance(a,b);
    if(len>80)continue;
    let reflected=k>impact&&impact>0;
    while(off<len){
      let f=off/len,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
      disc(x,y,reflected?2.15:2.85,reflected?'#ffea72':'#ffffff',reflected?'#fb9939':'#39ebff',1);
      off+=12;
    }
    off-=len;
  }
  if(impact>=0){
    let p=path[impact];disc(p.x,p.y,8.5,'#fafcff44','#fff',1.7);
    let a=g.time*1.6;
    for(let j=0;j<4;j++)arc(p.x,p.y,12,a+j*TAU/4,a+j*TAU/4+.72,C[3],2.2);
  }
  ctx.restore();
}
function drawBat(f,j){
  ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
  ctx.rotate(Math.atan2(f.ey-f.y,Math.abs(f.ex-f.x)));
  let len=Math.hypot(f.ex-f.x,f.ey-f.y),c=C[j],dark=j?'#af0c57':'#046589',mid=j?'#ff1b77':'#08d7fc';
  if(f.up>0){
    ctx.globalAlpha=f.up*.25;
    for(let i=1;i<=4;i++){ctx.rotate(.06);stroke([0,0,len,0],c,17)}
    ctx.rotate(-.24);ctx.globalAlpha=1;
  }
  function shape(y,fill,strokeColor,sw){
    ctx.beginPath();ctx.arc(0,y,13,Math.PI/2,Math.PI*1.5);
    ctx.lineTo(len,y-8);ctx.arc(len,y,8,-Math.PI/2,Math.PI/2);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=sw;ctx.strokeStyle=strokeColor;ctx.stroke();
  }
  shape(6,vertical(-8,20,dark,'#30114e',dark),'#090623',4);
  for(let i=12;i<len-8;i+=8)stroke([i,7,i,16-4*i/len],c,1.5);
  shape(1,'#17082d',c,2);
  shape(-1,vertical(-13,10,'#fff',mid,dark,mid),'#fcf3ff',1.7);
  stroke([14,-7,len-1,-4],'#fff8ff',2.7);
  stroke([17,5,len-2,3],c,1.5);
  for(let i=0;i<3;i++)stroke([len-16-9*i,3,len-12-9*i,-.4,len-16-9*i,-4],'#ffffffba',1.8);
  disc(0,0,10,'#10082a',c,1.2);disc(0,0,6.6,vertical(-6,7,'#ffffff','#a7abfb','#261154','#ddccff'),'#fff',1);
  stroke([-2.4,2,2.4,-2],'#270853',2.3);
  if(f.up>.02){halo(len,0,32,c);star(len,-2,8*f.up,'#fff')}
  ctx.restore();
}
function drawBall(g,b){
  let col=b.ghost?C[1]:g.has(3)?C[4]:g.fever?C[3]:C[0];
  ctx.save();
  let last=null;
  for(let p of b.trail){
    let fade=1-p.t/.22;
    if(last){
      let pts=[last.x,last.y,p.x,p.y];
      ctx.globalAlpha=fade*.28;stroke(pts,col,fade*(b.r*2+Math.min(14,g.combo)));
      ctx.globalAlpha=fade*.95;stroke(pts,col,fade*b.r*1.6);
      ctx.globalAlpha=fade;stroke(pts,'#fffde1',fade*b.r*.62);
    }
    last=p;
  }
  ctx.globalAlpha=1;
  halo(b.x,b.y,29,col,'fa');
  disc(b.x,b.y,b.r+2,null,col,2);
  let s=38*b.r/8;ctx.drawImage(steel,b.x-s/2,b.y-s/2,s,s);
  if(g.combo>=8)star(b.x+4,b.y-5,7,'#fff');
  ctx.restore();
}
function drawEffects(g){
  for(let w of g.waves){
    let d=(.38-w.t)*187;
    ctx.globalAlpha=w.t/.38;
    stroke(w.side===2?[14,110+d,376,110+d]:w.side?[376-d,110,376-d,670]:[14+d,110,14+d,670],C[0],3);
  }
  ctx.globalAlpha=1;
  if(g.net>0){
    for(let j=0;j<6;j++)stroke([20,733+j*3,370,733+(5-j)*3],j%2?C[3]:C[0],1);
  }
  for(let a of g.arcs){
    let pts=a.path.flatMap(p=>[p.x,p.y]);ctx.globalAlpha=Math.min(1,a.t*7);
    stroke(pts,'#3566ff88',9);stroke(pts,'#23f8ff',4);stroke(pts,'#fff',1.6);
  }
  for(let p of g.rings){
    let progress=p.t/.37;
    ctx.globalAlpha=(1-progress)*.92;
    disc(p.x,p.y,5+p.r*Math.sqrt(progress),null,p.color,3.5-3*progress);
  }
  for(let p of g.particles){
    let f=1-p.t/p.life;
    if(p.y>756||p.y<106)continue;
    ctx.globalAlpha=Math.min(1,f*2);
    if(p.star)star(p.x,p.y,p.s*3*f,p.color);
    else stroke([p.x,p.y,p.x-p.vx*.028,p.y-p.vy*.028],p.color,p.s*f+.35);
  }
  ctx.globalAlpha=1;
  const occupied=[];
  for(let j=g.labels.length-1;j>=0;j--){
    let p=g.labels[j],y=Math.max(124,p.y-58*Math.sqrt(p.t)),half=p.big?54:25;
    if(g.banner&&Math.abs(y-g.banner.y)<42&&Math.abs(p.x-195)<107+half)continue;
    if(g.balls.some(b=>Math.abs(b.y-y)<23&&Math.abs(b.x-p.x)<half+12))continue;
    if(occupied.some(q=>Math.abs(q.y-y)<20&&Math.abs(q.x-p.x)<q.half+half))continue;
    occupied.push({x:p.x,y,half});
    ctx.save();
    ctx.globalAlpha=clamp((.87-p.t)*4,0,1);
    ctx.translate(p.x,y);
    ctx.transform(1,-.055,-.14,1,0,0);
    let s=1+Math.sin(Math.min(Math.PI,p.t*18))*.3;
    textAt(p.text,0,0,(p.big?19:15)*s,p.color,3.6,'Russo, sans-serif',p.big?113:60);
    ctx.restore();
  }
}
function draw(g){
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,390,844);
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.save();ctx.beginPath();ctx.rect(0,104,390,654);ctx.clip();
  let t=g.time;
  if(!reduced&&g.shake)ctx.translate(rand(-1,1)*g.shake*.67,rand(-1,1)*g.shake*.67);
  if(g.fever){
    let grad=stops(ctx.createLinearGradient(0,0,390,0),['#ff116466','#ff2b8812','#ff116466']);
    ctx.fillStyle=grad;ctx.fillRect(0,104,390,650);
  }
  if(!reduced&&g.slowmo>0&&g.balls.length){
    let f=Math.sin(Math.PI*g.slowmo/.56),scale=1+.055*f;
    let bx=clamp(g.balls[0].x,94,296),by=clamp(g.balls[0].y,310,510);
    ctx.translate(bx,by);ctx.scale(scale,scale);ctx.translate(-bx,-by);
  }
  ctx.drawImage(cabinet,0,0,390,844);
  for(let h of g.holes){
    ctx.save();ctx.translate(h.x,h.y);ctx.rotate(-t*4);halo(0,0,110,C[2]);disc(0,0,20,'#0a011e');
    for(let j=0;j<4;j++){ctx.rotate(1.57);arc(4,0,26+7*j,.2,2.5,C[2],3)}
    ctx.restore();
  }
  g.portals.forEach((p,j)=>drawPortal(p,j,t));
  for(let p of g.pegs)drawPeg(p,t);
  drawBoss(g);
  if(g.mode==='aim')drawAim(g);
  drawCannon(g);g.bats.forEach(drawBat);
  if(g.mode==='play'&&g.combo>=3){
    ctx.save();ctx.translate(195,639);ctx.transform(1,-.05,-.15,1,0,0);
    let color=vertical(-16,13,'#ffffff',g.fever?'#ffdb4e':'#61feff',g.fever?'#ff783f':'#21c3ef');
    textAt(g.combo+' COMBO',0,0,25,color,5);
    ctx.restore();
  }
  drawEffects(g);
  if(!reduced&&g.flash>0){
    ctx.fillStyle='rgba(255,231,170,'+g.flash*1.2+')';ctx.fillRect(0,0,390,800);
  }
  if(g.banner||g.clear>0){
    let fever=g.banner&&g.banner.t>.1;
    let str=fever?g.banner.text:'过关！';
    let y=fever?g.banner.y:344;
    ctx.save();ctx.translate(195,y);ctx.transform(1,-.08,-.13,1,0,0);
    let cn=str!=='FEVER!';
    let font=cn?'"Noto Sans CJK SC","PingFang SC",sans-serif':'Russo';
    let sz=cn?38:50;
    ctx.globalAlpha=clamp((fever?g.banner.t:g.clear)*3,0,1);
    halo(0,0,118,'#ff205a');
    textAt(str,0,4,sz,'#ff3071',10,font);
    textAt(str,0,0,sz,vertical(-24,20,'#fff','#ffef61','#ff9b26'),cn?1.3:2,font);
    ctx.restore();
  }
  for(let b of g.balls)drawBall(g,b);
  ctx.restore();
}
