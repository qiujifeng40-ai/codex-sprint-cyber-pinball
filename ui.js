'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('en-US');
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const img=(name,alt='')=>'<img src="assets/'+name+'.webp" alt="'+alt+'" draggable="false">';
const root=$('game'),view=document.querySelector('.viewport');
function resize(){
  const w=view.clientWidth,h=view.clientHeight,k=Math.min(w/390,h/844);
  const sx=Math.min(k*1.115,w/390),sy=Math.min(k*1.08,h/844);
  root.style.transform='scale('+sx+','+sy+')';
}
resize();window.addEventListener('resize',resize);
new ResizeObserver(resize).observe(view);
let save={high:0,best:0,muted:false};
try{
  let stored=JSON.parse(localStorage.getItem('neon-night-v1'));
  if(stored){save.high=Number(stored.high)||0;save.best=Number(stored.best)||0;save.muted=!!stored.muted}
}catch{}
function persist(){
  try{localStorage.setItem('neon-night-v1',JSON.stringify(save))}catch{}
}
function soundButton(){
  Music.mute(save.muted);
  $('volume').innerHTML=icon(save.muted?'quiet':'loud');
  $('volume').setAttribute('aria-label',save.muted?'开启声音':'静音');
  $('volume').setAttribute('aria-pressed',save.muted);
}
soundButton();
document.addEventListener('pointerdown',Music.unlock,{capture:true});
$('volume').onclick=()=>{save.muted=!save.muted;soundButton();persist();if(!save.muted)Music.play('pick')};
const game=new Game(Music.play,showMode);
let paused=false,drag=null,controls=new Map(),previousFocus=null,dialogType='',keyHold=new Set();
function stopInputs(){
  drag=null;game.dragging=false;controls.clear();keyHold.clear();
  if(game.bats)game.bats.forEach((f,j)=>{game.held[j]=false;f.tap=0});
}
function saveProgress(){
  if(game.total>save.high){save.high=game.total;persist()}
}
function showMode(mode){
  root.dataset.mode=mode;
  let board=mode==='aim'||mode==='play';
  $('table').hidden=!board;$('title').hidden=mode!=='title';$('shop').hidden=mode!=='shop';$('summary').hidden=!['won','lost'].includes(mode);
  if($('summary').hidden&&$('summary').firstChild)$('summary').replaceChildren();
  if(!board)stopInputs();
  if(mode==='title'){
    $('record').textContent=fmt(save.high);
    $('best').textContent=save.best?'最佳通关  '+fmt(save.best):'';
  }else if(mode==='aim'){
    saveProgress();
    let i=game.index;
    $('stage').textContent=game.level<=5?'第 '+game.level+' 关':'无尽 '+(game.level-5);
    $('steps').innerHTML=levels.map((_,j)=>'<i class="'+(j<=i?'on':'')+'"></i>').join('');
    $('held').innerHTML=game.relics.slice(0,7).map(id=>'<button aria-label="'+relics[id][0]+'" data-info="'+id+'">'+img('r'+id)+'</button>').join('')+(game.relics.length>7?'<button data-open="owned">+'+(game.relics.length-7)+'</button>':'');
    $('hint').hidden=false;$('hint').lastElementChild.textContent='拖动瞄准，松手发射';
    sync();draw(game);
  }else if(mode==='play')$('hint').hidden=true;
  else if(mode==='shop'){
    saveProgress();
    $('cleared').textContent='第 '+game.level+' 关通过  ·  '+fmt(game.score)+' 分';
    $('shop-sub').textContent=['','带走这件遗物','二选一 · 带走一件遗物','三选一 · 带走一件遗物'][game.options.length];
    $('options').innerHTML=game.options.map(id=>{
      let [title,tag,desc,color]=relics[id];
      return '<button class="pick" data-pick="'+id+'" style="--accent:'+C[color]+'"><span class="ill">'+img('r'+id)+'</span><span class="desc"><strong>'+title+'</strong><span class="tag">'+tag+'</span><span class="copy">'+desc+'</span></span>'+icon('arrow')+'</button>';
    }).join('');
    let j=game.level%5;
    $('next').innerHTML=img('b'+j)+'<span><small>下一站 · '+levels[j][1]+'</small>第 '+(game.level+1)+' 关　'+levels[j][0]+'</span>'+icon('arrow');
  }else{
    let won=mode==='won';if(won&&game.total>save.best){save.best=game.total;persist()}
    saveProgress();
    let stats=game.stats;
    $('summary').classList.toggle('won',won);
    $('summary').innerHTML=img(won?'r14':'b'+game.index)+'<h2>'+(won?'夜市制霸！':game.endless?'无尽结算':'弹珠耗尽')+'</h2>'+
    '<div class="stats"><strong>'+(won?'五关总分':'本局总分')+'</strong><b>'+fmt(game.total)+'</b>'+
    '<p>通过关卡<b>'+(won?5:game.level-1)+'</b></p><p>最高连击<b>'+stats.max+'</b></p><p>狂热次数<b>'+stats.fevers+'</b></p><p>挡板与弹网救球<b>'+stats.saves+'</b></p><p>历史最高<b>'+fmt(save.high)+'</b></p>'+
    '<div class="collection">'+game.relics.slice(0,7).map(id=>img('r'+id)).join('')+'</div></div>'+
    (won?'<button class="primary" id="forever">无尽挑战</button>':'')+
    '<button class="'+(won?'textbtn':'primary')+'" data-open="restart">再来一局</button><button class="textbtn" data-open="home">返回标题</button>';
    if(won)$('forever').onclick=()=>{game.endless=true;Music.play('pick');game.shop()};
  }
}
const compact=n=>n>=1e7?(n/1e6).toFixed(1)+'M':n>=1000000?(n/1000).toFixed(0)+'K':fmt(n);
let stamp='';
function sync(){
  let g=game;
  let id=[g.mode,g.score,g.goal,g.combo,g.lives,g.mult,!!g.fever].join('/');
  if(stamp!==id){
    stamp=id;
    let n=compact(g.score),goal=compact(g.goal);
    $('score').textContent=n;$('score').style.fontSize=(n.length>=7?17:n.length>=5?20:25)+'px';
    $('target').textContent='/ '+goal;
    $('target').style.fontSize=goal.length>=7?'11px':'13px';
    $('progress').style.transform='scaleX('+Math.min(1,g.score/g.goal)+')';
    $('stock').textContent='×'+g.lives;
    $('count').textContent=g.combo;$('mult').textContent='×'+g.mult.toFixed(1);
    $('table').classList.toggle('frenzy',!!g.fever);
  }
  $('energy').style.transform='scaleX('+(g.fever?g.fever/(g.has(13)?10:5):g.charge/100)+')';
  for(let j=0;j<2;j++)$(j?'right':'left').classList.toggle('active',g.bats[j].up>.12);
}
function closeModal(){
  if(!paused)return;
  paused=false;$('modal').hidden=true;dialogType='';Music.enable(!document.hidden);
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  $('content').replaceChildren();
}
function modal(which,id){
  if(!paused)previousFocus=document.activeElement;
  stopInputs();paused=true;dialogType=which;Music.enable(false);
  $('modal').hidden=false;
  let content='',title='';
  const entry=(src,h,p)=>'<article>'+img(src)+'<div><h3>'+h+'</h3><p>'+p+'</p></div></article>';
  const item=i=>entry('r'+i,relics[i][0],relics[i][2]);
  if(which==='guide'){
    title='玩法指南';
    content=entry('b5','拖动瞄准，松手发射','在上半屏拖动，看虚线预判反弹。也可直接点目标，或按空格发射。')+
      entry('r4','左右挡板救球','点按或长按底部两侧，键盘用 A / D 或左右键。所有分身漏掉才扣一球。')+
      entry('r7','点亮灯珠，叠加倍率','金珠加分又加倍率。爆竹炸开一片，时空环成对传送。瞄准首领核心打出暴击！')+
      entry('r13','狂热翻倍','集满狂热槽或清空金珠，触发慢动作和双倍得分。')+
      entry('r8','五关闯夜市','每关有 5 颗弹珠。达到目标分即可过关，在黑市选择遗物，效果持续整局。');
  }else if(which==='album'||which==='owned'){
    title=which==='album'?'遗物图鉴':'本局遗物';
    content=(which==='album'?relics.map((_,j)=>j):game.relics).map(item).join('');
  }else if(which==='info'){
    title=relics[id][0];content=img('r'+id).replace('<img','<img class="large"')+'<p>'+relics[id][2]+'</p><button class="primary" data-open="resume">继续游戏</button>';
  }else{
    title='游戏暂停';
    let [boss,street]=levels[game.index];
    content=entry('b'+game.index,street+' · '+boss,'第 '+game.level+' 关　目标 '+fmt(game.goal)+' 分')+
      '<button class="primary" data-open="resume">继续游戏</button><button class="textbtn" data-open="guide">玩法指南</button>'+
      (game.relics.length?'<button class="textbtn" data-open="owned">本局遗物</button>':'')+
      '<button class="textbtn" data-open="restart">重新开始</button><button class="textbtn" data-open="home">返回标题</button>';
  }
  $('modal-title').textContent=title;$('content').innerHTML=content;$('content').scrollTop=0;
  $('close').focus({preventScroll:true});
}
function start(){
  closeModal();stopInputs();saveProgress();Music.unlock();Music.play('start');game.reset();
}
$('start').onclick=start;
$('pause').onclick=()=>modal('pause');
$('close').onclick=closeModal;
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal()});
root.addEventListener('click',e=>{
  let button=e.target.closest('button');if(!button)return;
  let d=button.dataset;
  if('pick' in d){game.choose(Number(d.pick));return}
  if('info' in d){modal('info',Number(d.info));return}
  if(!d.open)return;
  if(d.open==='home'){saveProgress();closeModal();game.enter('title')}
  else if(d.open==='resume')closeModal();
  else if(d.open==='restart')start();
  else modal(d.open);
});
function position(e){
  let r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*390/r.width,y:(e.clientY-r.top)*844/r.height};
}
function aim(e){
  let p=position(e);game.angle=clamp(Math.atan2(p.x-LX,Math.max(25,p.y-LY)),-1.23,1.23);
}
function control(id,side){
  controls.set(id,side);game.press(side,true);
}
function release(id){
  let j=controls.get(id);
  if(j!==undefined){
    controls.delete(id);
    if(![...controls.values()].includes(j))game.press(j,false);
  }
}
canvas.addEventListener('pointerdown',e=>{
  if(paused||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  let p=position(e);
  if(p.y>565||game.mode==='play')control(e.pointerId,p.x<195?0:1);
  else if(drag===null&&game.mode==='aim'){
    drag=e.pointerId;game.dragging=true;aim(e);$('hint').lastElementChild.textContent='松手发射';
  }
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===drag||(e.pointerType==='mouse'&&!paused&&game.mode==='aim'&&position(e).y<564&&!e.buttons))aim(e);
});
for(let [j,id] of ['left','right'].entries()){
  $(id).addEventListener('pointerdown',e=>{
    if(paused||e.button!==0)return;
    e.preventDefault();$(id).setPointerCapture(e.pointerId);control(e.pointerId,j);
  });
}
for(let type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{
  if(e.pointerId===drag){
    drag=null;game.dragging=false;
    if(type==='pointerup'&&!paused){aim(e);game.launch()}
    else $('hint').lastElementChild.textContent='拖动瞄准，松手发射';
  }
  release(e.pointerId);
});
const sides={ArrowLeft:0,ArrowRight:1,KeyA:0,KeyD:1};
window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  Music.unlock();
  if(e.code==='Escape'||e.code==='KeyP'){
    if(paused)closeModal();else if(['play','aim'].includes(game.mode))modal('pause');return;
  }
  if(paused)return;
  if(e.code==='Space'){
    e.preventDefault();
    if(game.mode==='title')start();else if(game.mode==='aim')game.launch();
    else if(game.mode==='play'){control('spaceL',0);control('spaceR',1)}
  }else if(e.code in sides&&['play','aim'].includes(game.mode)){
    e.preventDefault();keyHold.add(e.code);control(e.code,sides[e.code]);
  }
});
window.addEventListener('keyup',e=>{
  keyHold.delete(e.code);release(e.code);
  if(e.code==='Space'){release('spaceL');release('spaceR')}
});
window.addEventListener('blur',stopInputs);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    saveProgress();
    if(game.mode==='play'&&!paused)modal('pause');
  }
  Music.enable(!document.hidden&&!paused);
});
let last=0,frames=0,fps=0,sample=0;
function frame(now){
  let dt=Math.min(.05,(now-last)/1000);last=now;
  if(now-sample>1000){fps=Math.round(frames*1000/(now-sample));sample=now;frames=0}
  frames++;
  if(!paused&&!document.hidden){
    let board=game.mode==='aim'||game.mode==='play';
    if(board){
      if(game.mode==='aim')for(let k of keyHold)game.angle=clamp(game.angle+dt*(sides[k]?1:-1)*1.6,-1.23,1.23);
      game.update(dt);
      if(game.mode==='aim'||game.mode==='play'){draw(game);sync()}
    }
    Music.tick(board&&game.fever>0);
  }
  requestAnimationFrame(frame);
}
showMode('title');requestAnimationFrame(frame);
// Read-only snapshots let input tests inspect the live game without manipulating it.
Object.defineProperty(window,'__PINBALL_TEST__',{value:Object.freeze({snapshot(){
  let g=game;
  return {mode:g.mode,paused,level:g.level,score:g.score,goal:g.goal,combo:g.combo,mult:g.mult,lives:g.lives,
    fever:g.fever,charge:g.charge,angle:g.angle,aiming:g.dragging,balls:g.balls?.map(({x,y,vx,vy})=>({x,y,vx,vy})),
    bats:g.bats?.map(b=>b.up),particles:g.particles?.length,labels:g.labels?.length,relics:g.relics?.slice(),
    clear:g.clear,stats:{...g.stats},fps,muted:save.muted};
}})});
if('serviceWorker' in navigator&&location.protocol!=='file:'&&window.isSecureContext){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{ /* Local gameplay also works without storage permission. */ });
  });
}
