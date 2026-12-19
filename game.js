'use strict';
// Coordinates use one 390 × 844 playfield, independent of the screen pixel density.
const TAU = Math.PI * 2, clamp = (x,a,b) => Math.max(a,Math.min(b,x)), rand = (a,b) => a+(b-a)*Math.random();
const C = ['#29faff','#ff408d','#b67aff','#ffda4b','#ff6a33','#fff5c6'];
const levels = [
  ['章鱼烧大王','灯火食街',18000,1,0.8],
  ['霓虹招财猫','招财横巷',95000,2,-1.25],
  ['机甲糖画师','琉璃糖坊',190000,3,1.38],
  ['雷电烤串王','雷火夜摊',340000,3,-1.65],
  ['灯海巨龙','龙灯盛会',550000,4,1.92]
];
const relics = [
  ['双生灯魂','分裂','发射时与每撞击 5 次，分裂出一颗分身球。最多同时 4 球。',1],
  ['九霄雷链','连锁','撞击有 60% 概率放出闪电，连锁击中附近 3 颗灯珠。',0],
  ['黑洞汤锅','引力','金珠和爆竹会形成引力漩涡，吸入弹珠和附近灯珠。',2],
  ['烈焰铁板','穿透','弹珠径直穿过普通灯珠，点燃它们并引发小范围爆炸。',4],
  ['巨型霓虹翼','救球','双挡板加长，末端磁力自动把即将漏掉的球吸回来。',0],
  ['暴击筹码','倍率','连击倍率成长翻倍，狂热期间得分额外再翻倍。',1],
  ['弹射加农','弹射','挡板回击时爆发超高球速，并使这颗球得分翻倍 4 秒。',1],
  ['爆竹连锁','爆破','每关额外生成 5 颗爆竹，爆炸半径扩大 50%，可连环引爆。',4],
  ['聚宝盆','增益','金珠得分变为 2.5 倍，每颗金珠有 40% 概率补充一颗弹珠。',3],
  ['时空折跃','传送','穿过传送门后弹珠变大，且得分翻倍，持续 4 秒。',2],
  ['护盾粉碎机','破甲','击碎护盾释放冲击波，击中护盾和首领核心得分变为 3 倍。',4],
  ['幸运招财铃','救球','每关首次漏球时，激光弹网自动将弹珠弹回场内。',3],
  ['霓虹余震','震波','撞墙时激发整面墙壁，震亮沿墙 72 范围内的所有灯珠。',0],
  ['狂热永动机','狂热','狂热积攒加快 60%，持续时间翻倍。爆发时额外掉落分身球。',4]
];
const STEP=1/240, LEFT=14, RIGHT=376, TOP=110, PX=73, PY=684, LX=195, LY=148;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const length = b => Math.hypot(b.vx,b.vy);
function setSpeed(b,v){
  let s=length(b);
  if(s<.01){b.vy=v;return}
  b.vx*=v/s;b.vy*=v/s;
}
function ball(x,y,vx,vy){
  return {x,y,vx,vy,r:8,age:0,warp:0,boost:0,portalCD:0,saveCD:0,trail:[],flat:0,slow:0,trackY:y,flight:0,ghost:false};
}
function shoot(angle){
  let x=Math.sin(angle),y=Math.cos(angle);
  return ball(LX+x*34,LY+y*34,680*x,680*y);
}
// Resolve penetration along the true contact normal. Relative speed includes the
// surface velocity on moving shields and rotating bats.
function hitCircle(b,x,y,r,k=0.92,ux=0,uy=0){
  let dx=b.x-x,dy=b.y-y,dd=dx*dx+dy*dy,rr=b.r+r;
  if(dd>=rr*rr)return false;
  let d=Math.sqrt(dd)||.001,nx=dx/d,ny=dy/d;
  if(!dd)ny=-1;
  b.x=x+nx*(rr+.02);b.y=y+ny*(rr+.02);
  let vn=(b.vx-ux)*nx+(b.vy-uy)*ny;
  if(vn>=0)return false;
  b.vx-=(1+k)*vn*nx;b.vy-=(1+k)*vn*ny;
  return true;
}
function segment(b,x,y,ex,ey,r,k,omega=0){
  let dx=ex-x,dy=ey-y,t=clamp(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy),0,1);
  return hitCircle(b,x+dx*t,y+dy*t,r,k,-omega*dy*t,omega*dx*t);
}
function makeLayout(index,extra){
  let pegs=[];
  function add(x,y,t){
    pegs.push({x,y,t,r:t===3?12.5:t===4?12:9.5,lit:false,pop:0});
  }
  function mirror(dx,y,t){add(195-dx,y,t);if(dx)add(195+dx,y,t)}
  function row(y,n,space,curve,colors){
    for(let i=0;i<n;i++){
      let a=i-(n-1)/2;
      add(195+space*a,y+curve*(a*2/(n-1))**2,colors[Math.min(i,n-1-i)]??index%3);
    }
  }
  if(index===0){
    row(260,9,37,-46,[0,0,1,1,3]);
    row(305,8,39,-45,[1,3,2,0]);
    mirror(149,308,0);mirror(108,330,4);mirror(76,355,1);
    mirror(107,382,0);mirror(110,431,2);mirror(77,459,0);
    mirror(148,475,1);mirror(112,488,3);mirror(74,508,2);
    row(549,9,37,-28,[0,2,1,0,4]);
    row(596,7,38,-28,[1,0,2,3]);
  }else if(index===1){
    row(218,8,39,38,[3,1,0,2]);row(267,7,42,37,[0,2,4,3]);
    for(let j=0;j<5;j++)mirror([151,118,108,108,134][j],308+40*j,[1,0,3,0,1][j]);
    row(500,9,37,28,[4,0,2,1,3]);row(544,8,37,32,[1,3,1,0]);row(588,5,38,13,[0,2,4]);
  }else if(index===2){
    for(let j=0;j<3;j++){
      row(225+j*44,9-j*2,35,j%2?10:-8,[[2,0,4,0,3],[1,3,1,2],[0,2,4]][j]);
      row(504+j*44,5+j*2,35,j%2?-10:8,[[0,1,3],[4,0,2,1],[2,3,1,0,4]][j])
    }
    for(let j=0;j<5;j++)mirror([145,108,99,108,145][j],321+j*37,[0,3,1,2,0][j]);
  }else if(index===3){
    for(let j=0;j<9;j++){
      let x=j*36+51;
      add(x,215+(j%3)*13,[0,3,1][j%3]);add(x,266+(j%3)*14,[1,2,4][j%3]);
      add(390-x,501+(j%3)*14,[4,0,2][j%3]);add(390-x,553+(j%3)*15,[2,3,0][j%3]);
    }
    for(let j=0;j<4;j++)mirror([142,100,101,113][j],332+j*44,[1,3,1,0][j]);
  }else{
    for(let j=0;j<10;j++){
      let x=42+34*j,s=Math.sin(j*.82);
      add(x,236+s*23,[0,2,3,1,4][j%5]);add(x,285+s*23,[2,1,0,3,0][j%5]);
      add(x,526-s*23,[4,0,1,2,3][j%5]);add(x,573-s*23,[0,1,2,3,4][j%5]);
    }
    for(let j=0;j<4;j++)mirror([123,99,104,136][j],344+j*41,[3,1,4,0][j]);
  }
  if(extra){
    let pool=pegs.filter(p=>p.t<3);
    for(let j=0;j<5;j++)Object.assign(pool.splice(Math.floor(Math.random()*pool.length),1)[0],{t:4,r:12});
  }
  return pegs;
}
class Game{
  constructor(sound=()=>{},change=()=>{}){
    this.sound=sound;this.change=change;this.mode='title';this.time=0;this.acc=0;this.held=[false,false];
  }
  reset(){
    this.relics=[];this.total=0;this.stats={max:0,hits:0,shots:0,fevers:0,saves:0,cores:0};
    this.endless=false;this.startLevel(1);
  }
  has(i){return this.relics.includes(i)}
  enter(mode){this.mode=mode;this.change(mode)}
  startLevel(level){
    this.level=level;let i=this.index=(level-1)%5;
    this.goal=level<=5?levels[i][2]:Math.round(660000*Math.pow(1.23,level-6));
    this.score=0;this.lives=5;this.combo=0;this.mult=1;this.golds=0;this.charge=0;this.fever=0;
    this.usedNet=false;this.pegs=makeLayout(i,this.has(7));this.balls=[];this.particles=[];this.labels=[];
    this.rings=[];this.arcs=[];this.holes=[];this.waves=[];
    this.boss={x:195,y:405,r:39,flash:0,cd:0,parts:Array.from({length:levels[i][3]},()=>({hp:level>=4?2:1,x:0,y:0,r:12,cd:0}))};
    this.portals=[{x:44,y:400},{x:346,y:400}];
    this.bats=[0,1].map(j=>({x:j?390-PX:PX,y:PY,dir:j?-1:1,up:0,ex:0,ey:0,tap:0,cd:0}));
    this.held=[false,false];this.angle=-.245;this.clock=0;this.stop=0;this.shake=0;this.flash=0;this.slowmo=0;
    this.clear=0;this.net=0;this.spawn=0;this.roundHits=0;this.banner=null;this.acc=0;this.dragging=false;
    this.moveBoss(0);this.moveBats(0);this.enter('aim');
  }
  launch(){
    if(this.mode!=='aim')return;
    this.roundHits=0;this.shotAge=0;this.stats.shots++;
    let b=shoot(this.angle);this.balls.push(b);
    this.sound('fire');this.burst(b,C[0],15,32);this.spawn=.2;this.dragging=false;
    if(this.has(0))this.split(b);
    this.enter('play');
  }
  split(b){
    if(this.balls.length>=4||this.shotAge>19)return;
    let a=Math.atan2(b.vy,b.vx)+(Math.random()<.5?-.48:.48);
    let clone=ball(b.x,b.y,Math.cos(a)*580,Math.sin(a)*580);clone.ghost=true;
    this.balls.push(clone);this.burst(b,C[1],12,38);
  }
  choose(id){
    if(this.mode!=='shop'||!this.options.includes(id))return;
    if(id>=0)this.relics.push(id);
    this.sound('pick');this.startLevel(this.level+1);
  }
  shop(){
    let pool=relics.map((_,i)=>i).filter(i=>!this.has(i));
    if(!pool.length){this.startLevel(this.level+1);return}
    this.options=[];
    // At the first stall offer an immediately visible way to change the ball.
    if(this.level===1)this.options.push(pool.splice(Math.floor(Math.random()*3),1)[0]);
    while(this.options.length<3&&pool.length){
      let distinct=pool.filter(id=>!this.options.some(i=>relics[id][3]===relics[i][3]));
      let remaining=distinct.length?distinct:pool;
      let next=remaining[Math.floor(Math.random()*remaining.length)];
      this.options.push(next);pool.splice(pool.indexOf(next),1);
    }
    this.enter('shop');
  }
  press(j,down){
    this.held[j]=down;
    if(down){
      this.bats[j].tap=.13;this.sound('bat');
    }
  }
  moveBats(dt){
    for(let j=0;j<2;j++){
      let f=this.bats[j],len=this.has(4)?108:89;
      let old=f.up;
      f.tap-=dt;f.cd-=dt;
      f.up=clamp(f.up+dt*((this.held[j]||f.tap>0)?14:-8.3),0,1);
      let a=.39-f.up*.91;
      f.omega=dt?-(f.up-old)*.91*f.dir/dt:0;
      f.ex=f.x+Math.cos(a)*len*f.dir;f.ey=f.y+Math.sin(a)*len;
    }
  }
  moveBoss(dt){
    let m=this.boss,t=this.clock,i=this.index;
    // Each proprietor patrols on a distinct path and guards a different arc.
    let x=195+[11*Math.sin(t),21*Math.sin(t*1.8),13*Math.sin(t*1.4),18*Math.sin(t*2.5),15*Math.sin(1.9*t)][i];
    let y=405+[0,3*Math.sin(t*3.6),8*Math.cos(t*2),8*Math.sin(4*t),13*Math.cos(t*1.9)][i];
    m.ux=dt?(x-m.x)/dt:0;m.uy=dt?(y-m.y)/dt:0;m.x=x;m.y=y;
    m.flash=Math.max(0,m.flash-dt);m.cd-=dt;
    m.parts.forEach((p,j)=>{
      let a=t*levels[i][4]+TAU*j/m.parts.length-.6;
      if(i===2)a+=Math.sin(2*t)*1.4;
      if(i===3)a+=Math.sin(4*t)*.6;
      let radius=i===4?56+5*Math.sin(t*3+j):i===3?55:57;
      let X=x+radius*Math.cos(a),Y=y+radius*Math.sin(a);
      p.ux=dt?(X-p.x)/dt:0;p.uy=dt?(Y-p.y)/dt:0;
      p.x=X;p.y=Y;p.cd-=dt;
    });
  }
  burst(p,color,n=8,r=24){
    this.rings.push({x:p.x,y:p.y,r,color,t:0});
    for(let j=0;j<n&&this.particles.length<320;j++){
      let a=rand(0,TAU),v=rand(55,r*3+100);
      this.particles.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color:j%4?color:'#fff',life:rand(.18,.55),s:rand(1,3),t:0,star:j%5===0});
    }
  }
  label(p,text,color,big=false){
    let x=clamp(p.x,big?58:28,big?332:362),y=clamp(p.y-12,164,716);
    // Lay out simultaneous bomb awards in separate lanes, clear of the ball.
    let half=big?52:28;
    const busy=(u,v)=>this.labels.some(l=>l.t<.56&&Math.abs(u-l.x)<half+(l.big?52:28)&&Math.abs(v-(l.y-58*Math.sqrt(l.t)))<24);
    for(let [dx,dy] of [[0,-19],[46,-42],[-46,-42],[0,19],[72,-18],[-72,-18],[0,-68],[0,47]]){
      let tx=clamp(x+dx,half+10,380-half),ty=clamp(y+dy,160,695);
      if(!busy(tx,ty)){x=tx;y=ty;break}
    }
    if(this.labels.length>=9)this.labels.shift();
    this.labels.push({text,x,y,color,big,t:0});
  }
  impact(strength){
    this.shake=Math.max(this.shake,strength);this.stop=Math.max(this.stop,.02+.003*strength);
  }
  triggerFever(full){
    if(!this.fever){
      this.fever=this.has(13)?10:5;this.charge=0;this.stats.fevers++;
      this.slowmo=.56;this.flash=.29;this.impact(6);
      this.sound('fever');
      if(this.has(13)&&this.balls.length<4&&this.shotAge<19)this.balls.push(shoot(rand(-.8,.8)));
    }else if(full)this.fever=Math.max(this.fever,5);
    this.banner={y:this.balls.some(b=>b.y<390)?494:327,text:full?'清场狂热!':'FEVER!',t:1.22};
    for(let j=0;j<85;j++)this.rain(true);
  }
  rain(full=false){
    if(this.particles.length<340)this.particles.push({x:rand(8,382),y:full?rand(105,700):105,vx:rand(-40,40),vy:rand(110,260),color:C[Math.floor(rand(0,5))],life:2.5,s:rand(1,3),t:0,rain:true,star:Math.random()<.32});
  }
  points(p,base,b,kind,color){
    this.combo++;this.stats.hits++;this.stats.max=Math.max(this.stats.max,this.combo);
    let gold=kind==='gold',boss=kind==='boss'||kind==='shield';
    if(gold)this.golds++;
    this.mult=1+(.1*(this.combo-1)+.5*this.golds)*(this.has(5)?2:1);
    let crit=kind==='boss'||this.combo%7===0;
    let boost=(b.boost>0?2:1)*(b.warp>0?2:1)*(this.fever?(this.has(5)?4:2):1);
    let value=Math.round(base*this.mult*boost*(crit?2:1)*(boss&&this.has(10)?3:1)*(gold&&this.has(8)?2.5:1));
    this.score+=value;this.total+=value;
    let big=crit||gold||boss||kind==='bomb';
    this.label(p,(crit?'CRIT! ':'')+'+'+value,big?C[3]:color,big);
    if(big)this.impact(crit?5:3);
    this.sound('note',this.combo);
    if(!this.fever){
      this.charge+=(gold?21:boss?16:9)*(this.has(13)?1.6:1);
      if(this.charge>=100)this.triggerFever(false);
    }
    if(gold&&!this.pegs.some(a=>a.t===3&&!a.lit))this.triggerFever(true);
  }
  contact(b,p){
    if(++this.roundHits%5===0&&this.has(0))this.split(b);
    if(this.has(1)&&Math.random()<.6){
      let start=p;
      for(let j=0;j<3;j++){
        let target=this.pegs.filter(q=>!q.lit&&distance(q,start)<152).sort((a,c)=>distance(a,start)-distance(c,start))[0];
        if(!target)break;
        let path=[{x:start.x,y:start.y}];
        for(let n=1;n<7;n++)path.push({x:start.x+(target.x-start.x)*n/7+rand(-9,9),y:start.y+(target.y-start.y)*n/7+rand(-9,9)});
        path.push({x:target.x,y:target.y});
        this.arcs.push({path,t:.33});this.light(target,b);start=target;
      }
      if(start!==p)this.sound('zap');
    }
  }
  blast(p,r,b){
    this.burst(p,C[4],26,r);
    for(let q of this.pegs)if(!q.lit&&distance(p,q)<r)this.light(q,b);
  }
  light(p,b,direct=false){
    if(p.lit)return;
    p.lit=true;p.pop=.36;
    let t=p.t;
    this.points(p,t===4?240:t===3?520:110,b,t===3?'gold':t===4?'bomb':'peg',C[t]);
    this.burst(p,C[t],t>=3?20:9,t>=3?46:28);
    if(t>=3&&this.has(2)&&this.holes.length<3)this.holes.push({x:p.x,y:p.y,life:2.4});
    if(t===3&&this.has(8)&&Math.random()<.4){this.lives++;this.label({x:p.x,y:p.y+35},'弹珠 +1',C[0],true)}
    if(t===4){
      this.sound('boom');this.impact(8);this.blast(p,this.has(7)?114:76,b);
    }else if(direct&&t<3&&this.has(3))this.blast(p,44,b);
    if(direct)this.contact(b,p);
  }
  wall(b,side){
    this.burst(b,C[side===1?1:0],5,22);this.sound('wall');
    if(!this.has(12))return;
    this.waves.push({side,t:.38});
    for(let p of this.pegs)if(!p.lit&&[p.x-LEFT,RIGHT-p.x,p.y-TOP][side]<=72)this.light(p,b);
  }
  collide(b,preview=false){
    let side=-1;
    if(b.x-b.r<=LEFT&&b.vx<0){b.x=LEFT+b.r;b.vx*=-.96;side=0}
    if(b.x+b.r>=RIGHT&&b.vx>0){b.x=RIGHT-b.r;b.vx*=-.96;side=1}
    if(b.y-b.r<=TOP&&b.vy<0){b.y=TOP+b.r;b.vy*=-.94;side=2}
    if(side!==-1){if(!preview)this.wall(b,side);return true}
    for(let p of this.pegs){
      if(p.lit||Math.abs(b.x-p.x)>b.r+p.r||Math.abs(b.y-p.y)>b.r+p.r)continue;
      let fire=this.has(3)&&p.t<3;
      if(fire?distance(b,p)<b.r+p.r:hitCircle(b,p.x,p.y,p.r)){
        if(!fire)setSpeed(b,clamp(length(b),325,960));
        if(!preview)this.light(p,b,true);
        if(!fire)return true;
      }
    }
    let m=this.boss;
    for(let p of m.parts){
      if(p.hp>0&&hitCircle(b,p.x,p.y,p.r,1,p.ux,p.uy)){
        if(!preview&&p.cd<=0){
          p.cd=.2;p.hp-=this.has(10)?2:1;
          this.points(p,360,b,'shield',C[0]);this.burst(p,C[0],30,60);this.sound('zap');this.impact(6);
          if(this.has(10))this.blast(p,128,b);
          this.contact(b,p);
        }
        return true;
      }
    }
    if(hitCircle(b,m.x,m.y,m.r,1.08,m.ux,m.uy)){
      setSpeed(b,clamp(length(b),480,920));
      if(!preview&&m.cd<=0){
        m.cd=.27;m.flash=.24;this.stats.cores++;
        this.points(m,650,b,'boss',C[3]);this.sound('boom');this.burst(m,C[3],36,83);this.contact(b,m);
      }
      return true;
    }
    for(let j=0;j<2;j++){
      let a=this.portals[j];
      if(b.portalCD<=0&&distance(a,b)<20){
        let exit=this.portals[1-j];
        b.x=exit.x;b.y=exit.y;b.vx=(j?-1:1)*-640;b.vy=-440;b.portalCD=.6;b.trail=[];
        if(this.has(9)){b.warp=4;b.r=13}
        if(!preview){this.sound('warp');this.burst(a,C[2],24,52);this.burst(exit,C[0],24,52);this.points(exit,210,b,'gate',C[2])}
        return true;
      }
    }
    if(b.y>565){
      for(let f of this.bats){
        if(segment(b,f.dir===1?13:377,615,f.x,f.y,6,.68))return true;
        if(segment(b,f.x,f.y,f.ex,f.ey,10,.34,f.omega)){
          if(!preview&&f.cd<=0){
            let active=f.up>.04||f.tap>0;
            f.cd=.15;
            if(active||this.has(6)){
              b.vy=-Math.max(520,Math.abs(b.vy));
              b.vx=f.dir*rand(110,330);
              let timed=f.tap>0||f.omega*f.dir<0;
              setSpeed(b,this.has(6)?1120:timed?820:590);
              if(timed){this.shotAge=0;b.age=0;b.flight=0}
              if(this.has(6))b.boost=4;
              this.stats.saves++;this.points(b,170,b,'save',C[0]);
            }
            this.sound('flip');this.burst(b,f.dir===1?C[0]:C[1],18,50);
          }
          return true;
        }
      }
    }
    return false;
  }
  preview(){
    let b=shoot(this.angle),path=[{x:b.x,y:b.y}],impact=-1;
    for(let j=0;j<260;j++){
      b.vy+=STEP*660;b.x+=STEP*b.vx;b.y+=STEP*b.vy;
      b.portalCD-=STEP;
      let hit=this.collide(b,true);
      if(hit||j%4===3)path.push({x:b.x,y:b.y});
      if(hit){if(impact!==-1)break;impact=path.length-1}
      if((impact>=0&&path.length-impact>14)||b.y>740)break;
    }
    return {path,impact};
  }
  physics(b,dt){
    b.age+=dt;b.portalCD-=dt;b.saveCD-=dt;b.boost-=dt;b.warp-=dt;b.r=b.warp>0?13:8;
    b.vy+=dt*(b.age>13?1250:660);
    for(let h of this.holes){
      let d=distance(h,b);
      if(d>1&&d<145){b.vx+=(h.x-b.x)/d*dt*1350;b.vy+=(h.y-b.y)/d*dt*1350}
    }
    if(length(b)>1120)setSpeed(b,1120);
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    this.collide(b);
    if(this.has(4)&&b.saveCD<0&&b.y>676&&b.y<733&&b.vy>0&&Math.abs(b.x-195)<26){
      b.saveCD=1.8;b.vy=-615;b.vx=b.x>195?185:-185;this.burst(b,C[0],18,48);this.stats.saves++;
    }
    if(b.y>742&&this.has(11)&&!this.usedNet){
      this.usedNet=true;this.net=.75;b.vy=-815;b.vx=(195-b.x)*1.2;this.burst(b,C[3],32,80);this.sound('pick');this.stats.saves++;
    }
    // Escape horizontal cycles, wedged contacts, and shots that stop progressing.
    if(Math.abs(b.trackY-b.y)<18)b.flat+=dt;else{b.flat=0;b.trackY=b.y}
    b.slow=length(b)<95?b.slow+dt:0;
    if(b.flat>1.2||b.slow>.55){b.vx=rand(-260,260);b.vy=b.y>640?-460:320;b.flat=b.slow=0}
    if(b.age>19||this.shotAge>23){
      // Gently hurry stale volleys towards the drain. A well-timed save
      // restarts the clock, even at the end of a very long multiball.
      b.vy+=320*dt;
      if(b.y>625){b.vx+=(195-b.x)*dt*8;b.vy=Math.max(b.vy,95)}
    }
    if(b.age>24||this.shotAge>28){
      b.flight+=dt;b.vy=650;b.vx=(195-b.x)*3;
      if(b.flight>1.5)b.y=780;
    }
  }
  step(dt){
    this.clock+=dt;this.moveBoss(dt);this.moveBats(dt);this.spawn-=dt;
    if(this.mode!=='play')return;
    this.shotAge+=dt;
    for(let h of this.holes){
      h.life-=dt;
      for(let p of this.pegs)if(!p.lit&&distance(h,p)<134){
        p.x+=(h.x-p.x)*dt*1.7;p.y+=(h.y-p.y)*dt*1.7;
        if(distance(h,p)<18&&this.balls[0])this.light(p,this.balls[0]);
      }
    }
    if(this.holes.length)this.holes=this.holes.filter(h=>h.life>0);
    for(let b of this.balls)this.physics(b,dt);
    for(let j=this.balls.length-1;j>=0;j--)if(this.balls[j].y>765)this.balls.splice(j,1);
    if(this.score>=this.goal&&!this.clear){
      this.clear=1.35;this.sound('win');this.flash=.22;
    }
    if(!this.balls.length&&!this.clear){
      this.pegs=this.pegs.filter(p=>!p.lit);
      if(this.pegs.length<11)this.pegs=makeLayout(this.index,this.has(7));
      this.sound('lost');this.lives--;
      if(!this.lives)this.enter('lost');
      else{
        this.combo=0;this.golds=0;this.mult=1;this.holes=[];this.banner=null;
        this.enter('aim');
      }
    }
  }
  update(dt){
    if(this.mode!=='aim'&&this.mode!=='play')return;
    this.time+=dt;
    this.flash=Math.max(0,this.flash-dt);this.net-=dt;this.shake=Math.max(0,this.shake-dt*27);
    if(this.banner&&(this.banner.t-=dt)<=0)this.banner=null;
    if(this.clear>0&&(this.clear-=dt)<=0){
      if(this.level===5)this.enter('won');
      else this.shop();
      return;
    }
    if(this.fever>0&&this.mode==='play'){
      this.fever=Math.max(0,this.fever-dt);if(Math.random()<dt*42)this.rain();
    }
    for(let b of this.balls){
      b.trail.push({x:b.x,y:b.y,t:0});
      b.trail=b.trail.filter(p=>(p.t+=dt)<.22);
    }
    for(let p of this.pegs)if(p.pop>0)p.pop-=dt;
    this.particles=this.particles.filter(p=>{
      p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*(p.rain?15:370);
      return p.t<p.life;
    });
    this.rings=this.rings.filter(p=>(p.t+=dt)<.37);
    this.labels=this.labels.filter(p=>(p.t+=dt)<.87);
    this.arcs=this.arcs.filter(p=>(p.t-=dt)>0);
    this.waves=this.waves.filter(p=>(p.t-=dt)>0);
    let usable=Math.max(0,dt-this.stop);
    this.stop=Math.max(0,this.stop-dt);this.slowmo-=dt;
    this.acc+=usable*(this.slowmo>0?.36:this.clear?.65:1);
    while(this.acc>=STEP&&['play','aim'].includes(this.mode)){
      this.acc-=STEP;this.step(STEP);
      if(this.stop>0){this.acc=0;break}
    }
  }
}
