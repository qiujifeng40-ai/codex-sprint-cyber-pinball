'use strict';
// One locally synthesized voice bank for the arcade effects and the night-market tune.
const Music=(()=>{
  let ac,master,noise,muted=false,beat=0,next=0,enabled=true,notesAt=0;
  const scale=[0,2,4,7,9];
  const note=i=>261.626*Math.pow(2,Math.floor(i/5)+scale[(i%5+5)%5]/12);
  function volume(){
    if(master)master.gain.setTargetAtTime(muted||!enabled?0:.46,ac.currentTime,.015);
  }
  function unlock(){
    if(!ac){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      ac=new Context();
      let compressor=ac.createDynamicsCompressor();compressor.connect(ac.destination);
      master=ac.createGain();master.connect(compressor);
      noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
      let data=noise.getChannelData(0);
      for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
      next=ac.currentTime+.05;volume();
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
  }
  function tone(freq,duration,level,type='sine',delay=0,end=0){
    let start=ac.currentTime+delay;
    let o=ac.createOscillator(),gain=ac.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,start);
    if(end)o.frequency.exponentialRampToValueAtTime(end,start+duration);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+.005);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    o.connect(gain);gain.connect(master);o.start(start);o.stop(start+duration+.01);
  }
  function hiss(time,level,hz,delay=0){
    let start=ac.currentTime+delay;
    let n=ac.createBufferSource(),gain=ac.createGain(),f=ac.createBiquadFilter();
    n.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=.65;
    gain.gain.setValueAtTime(level,start);gain.gain.exponentialRampToValueAtTime(.001,start+time);
    n.connect(f);f.connect(gain);gain.connect(master);n.start(start);n.stop(start+time);
  }
  function chime(i,delay=0,level=.21){
    let f=note(i);tone(f,.43,level,'sine',delay);tone(f*2.005,.16,level*.35,'sine',delay);
    tone(f,.08,level*.35,'triangle',delay);
  }
  function play(name,count=0){
    if(!ac||muted||!enabled)return;
    let t=ac.currentTime;
    switch(name){
      case 'note':{
        if(notesAt<t)notesAt=t;
        if(notesAt-t>.24)return;
        chime(Math.min(11,1+Math.floor(count*.65))+(count>16?count%3:0),notesAt-t);
        notesAt+=.038;break;
      }
      case 'wall':tone(360,.075,.08,'triangle',0,157);break;
      case 'bat':tone(145,.074,.18,'triangle',0,380);hiss(.05,.07,2200);break;
      case 'flip':tone(220,.24,.29,'triangle',0,880);hiss(.09,.17,1200);break;
      case 'fire':tone(230,.22,.25,'sine',0,1100);hiss(.25,.15,3900);break;
      case 'zap':hiss(.13,.25,5700);hiss(.09,.21,3200,.07);tone(1300,.12,.07,'sawtooth',0,120);break;
      case 'boom':hiss(.42,.58,420);tone(141,.54,.66,'sine',0,33);break;
      case 'warp':tone(170,.36,.24,'triangle',0,1500);tone(800,.3,.15,'sine',.1,260);break;
      case 'win':[2,4,5,7,8,10,12,13].forEach((n,j)=>chime(n,j*.096));hiss(.65,.12,5400,.45);break;
      case 'fever':for(let j=0;j<12;j++)chime(j+2,j*.058,.18);tone(120,.7,.2,'triangle',0,760);break;
      case 'lost':[3,2,0,-3].forEach((n,j)=>chime(n,j*.13,.14));break;
      case 'pick':[3,5,7,10].forEach((n,j)=>chime(n,j*.063));break;
      case 'start':[0,2,3,5,8].forEach((n,j)=>chime(n,j*.074));break;
    }
  }
  const melody=[5,7,8,7,5,3,2,3,4,5,4,2,0,2,3,5,8,9,8,7,5,7,5,3,4,2,3,5,2,0,2,3];
  function tick(fever){
    if(!ac||muted||!enabled||ac.state!=='running')return;
    if(next<ac.currentTime)next=ac.currentTime;
    while(next<ac.currentTime+.12){
      let d=next-ac.currentTime,j=beat%16,n=melody[Math.floor(beat/2)%32];
      if(j%4===0)tone(122,.23,.2,'sine',d,41);
      if(j%4===2)hiss(.09,.038,7100,d);
      if(j===4||j===12)hiss(.15,.055,1700,d);
      if(j%4===0||j%8===3)tone(note([0,-2,-3,-1][Math.floor(beat/16)%4])/2,.28,.104,'triangle',d);
      if(beat%2===0&&j!==6)tone(note(n),.24,.046,'triangle',d);
      if(beat%4===3)tone(note(n-5),.32,.035,'sine',d);
      if(fever&&j%2)tone(note(n+5),.12,.054,'sine',d);
      next+=fever?.096:.125;beat++;
    }
  }
  return {unlock,play,tick,mute(v){muted=v;volume()},enable(v){enabled=v;volume()}};
})();
