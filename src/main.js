'use strict';
(()=>{
  const storeKey='abyssal.post.1';
  let db={},storageError=false;
  try{db=JSON.parse(localStorage.getItem(storeKey))||{}}catch{storageError=true}
  const settings={music:5,fx:7,shake:true,flash:true,assist:false,muted:false,...db.settings};
  const mouse={x:640,y:360,active:false};
  const u={mode:'title',back:'title',time:0,age:0,sel:0,buttons:[],mouse,settings,storageError,
    run:null,b:null,saved:db.saved||null,archive:db.archive||[]};
  const keys=new Set();
  const taps={};
  const songs=['assets/tide0.mp3','assets/tide1.mp3','assets/tide2.mp3'].map(src=>{
    const track=new Audio(src);track.loop=true;track.preload='auto';return track;
  });
  let track,unlocked=false,firing=false;
  function audio(){
    const m=u.mode,paused=m==='pause'||(u.back==='pause'&&['settings','help'].includes(m));
    const silent=(m==='twist'&&u.age<2.7)||document.hidden;
    Sfx.setVolume(settings.muted?0:settings.fx/10);
    Sfx.silence(silent);
    const play=m==='play';
    const tone=play?(u.b.boss?2:u.b.zone>=2?1:0):m==='title'||m==='opening'?0:1;
    const next=songs[tone];
    if(track!==next&&!paused&&m!=='twist'){if(track)track.pause();track=next}
    if(!track)return;
    track.volume=settings.muted?0:settings.music/10*(play?.78:.48);
    if(silent||paused||m==='loss'||m==='twist'){track.pause();return}
    if(unlocked&&track.paused)track.play().catch(()=>{});
  }
  function unlock(){
    if(unlocked)return;
    Sfx.init();unlocked=true;audio();
  }
  function save(){
    try{
      localStorage.setItem(storeKey,JSON.stringify({saved:u.saved,settings,archive:u.archive}));
      u.storageError=false;
    }catch{u.storageError=true}
  }
  function checkpoint(pending=''){
    u.run.pending=pending;
    u.saved=JSON.parse(JSON.stringify(u.run));
    save();
  }
  function resetInput(){
    keys.clear();firing=false;
    for(const cmd in taps)delete taps[cmd];
  }
  function show(mode,sel=0){
    u.mode=mode;u.sel=sel;u.age=0;u.buttons.length=0;resetInput();
    screenCanvas.dataset.scene=mode;
    audio();
  }
  function title(){
    u.b=null;u.run=null;u.back='title';u.reading=false;
    Sfx.setZone(-1);show('title');
  }
  function depart(){
    if(u.run.i>=24){checkpoint('choice');show('choice');return}
    checkpoint();u.back='title';
    u.b=new Battle(u.run,settings.assist,Sfx.play);
    const b=u.b;
    SeaWorld.prepare(b.zone,b.room);
    Sfx.setZone(b.zone);
    show('play');
    Sfx.play(b.boss?'appear':'start');
    acc=0;
    last=performance.now();
  }
  function next(){
    if(u.run.i===12){
      SeaWorld.prepare(1,5);show('twist');return;
    }
    depart();
  }
  function gift(){
    let choices=u.run.choices;
    if(!choices){
      const pool=Post.perks.filter(([, ,id,limit])=>(u.run.perks[id]||0)<limit);
      choices=[];
      while(pool.length&&choices.length<3)
        choices.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0][2]);
      u.run.choices=choices;
    }
    u.options=choices.map(id=>Post.perks.find(e=>e[2]===id));
    checkpoint('gift');show('gift');
  }
  function accept(){
    if(Post.gifts.includes(u.run.i-1))gift();
    else next();
  }
  function resume(){
    u.run=JSON.parse(JSON.stringify(u.saved));
    if(u.run.pending==='choice')show('choice');
    else if(u.run.pending==='receipt')show('receipt');
    else if(u.run.pending==='gift')gift();
    else if(u.run.pending==='twist')next();
    else depart();
  }
  function resolve(){
    const b=u.b,r=u.run;
    if(b.end==='loss'){show('loss');Sfx.play('loss');return}
    r.kills+=b.kills;r.saved+=b.saved;r.parries+=b.parries;r.time+=b.wall;r.i++;
    checkpoint('receipt');
    show('receipt');Sfx.play('clear');
  }
  function pause(){
    u.back='play';show('pause');
  }
  function back(){
    Sfx.play('page');
    if(u.mode==='play')pause();
    else if(u.mode==='pause')show('play');
    else if(['confirm','settings','help'].includes(u.mode))show(u.back,u.prev||0);
    else if(['receipt','choice','gift','loss','archive','ending'].includes(u.mode))title();
    else if(u.mode==='opening')depart();
  }
  function toggleScreen(){
    try{
      const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
      if(p)p.catch(()=>{});
    }catch{}
  }
  function change(key,dir=1){
    if(['music','fx'].includes(key))settings[key]=(settings[key]+dir+11)%11;
    else settings[key]=!settings[key];
    audio();save();
  }
  function doAction(a,dir=1){
    if(!a)return;
    if(a==='locked'){Sfx.play('warn');return}
    Sfx.play('select');
    if(a.startsWith('option:'))change(a.slice(7),dir);
    else if(a.startsWith('gift:')){
      const id=a.slice(5);
      u.run.perks[id]=(u.run.perks[id]||0)+1;
      delete u.run.choices;
      if(u.run.i===12)checkpoint('twist');
      next();
    }
    else if(a.startsWith('end:')||a.startsWith('read:')){
      u.reading=a.startsWith('read:');
      u.ending=Number(a.split(':')[1]);
      if(!u.reading&&!u.archive.includes(u.ending)){u.archive.push(u.ending);save()}
      show('ending');Sfx.play('end');
    }else switch(a){
      case 'resume':resume();break;
      case 'new':
        if(u.saved){u.prev=u.sel;u.back='title';show('confirm');break}
        // First launch goes directly to the undelivered letter.
      case 'start':
        u.run=Post.fresh();checkpoint();show('opening');Sfx.play('page');break;
      case 'help':case 'settings':case 'archive':
        u.prev=u.sel;u.back=u.mode==='pause'?'pause':'title';show(a);break;
      case 'back':back();break;
      case 'title':title();break;
      case 'accept':accept();break;
      case 'assisted':settings.assist=true;depart();break;
      case 'depart':case 'retry':depart();break;
      case 'mute':change('muted');break;
      case 'full':toggleScreen();break;
    }
  }
  function choose(dir){
    if(!u.buttons.length)return;
    u.sel=(u.sel+dir+u.buttons.length)%u.buttons.length;
    Sfx.play('hover');mouse.active=false;
  }
  function point(e){
    const r=screenCanvas.getBoundingClientRect();
    mouse.x=clamp((e.clientX-r.x)*1280/r.width,0,1280);
    mouse.y=clamp((e.clientY-r.y)*720/r.height,0,720);
    mouse.active=true;
    const index=u.buttons.findIndex(b=>mouse.x>=b.x&&mouse.x<=b.x+b.w&&mouse.y>=b.y&&mouse.y<b.y+b.h);
    if(index>=0&&index!==u.sel){u.sel=index;Sfx.play('hover')}
    return index;
  }
  screenCanvas.addEventListener('pointermove',point);
  screenCanvas.addEventListener('pointerleave',()=>mouse.active=false);
  screenCanvas.addEventListener('contextmenu',e=>e.preventDefault());
  screenCanvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')return;
    e.preventDefault();unlock();
    const i=point(e);
    if(u.mode==='play'){
      if(e.button===0){firing=true;taps.tap=true}
      if(e.button===2)taps.guard=true;
    }else if(e.button===0){
      if(u.mode==='opening'){depart();return}
      if(u.mode==='title'&&Menu.iconAt(mouse)){doAction(Menu.iconAt(mouse));return}
      if(i>=0)doAction(u.buttons[i].action,u.mode==='settings'&&mouse.x>745&&mouse.x<810?-1:1);
    }
  });
  window.addEventListener('pointerup',e=>{if(e.button===0)firing=false});
  window.addEventListener('pointercancel',()=>firing=false);
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('keydown',e=>{
    const c=e.code;
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','Escape','Tab'].includes(c))e.preventDefault();
    if(e.repeat)return;
    unlock();keys.add(c);
    if(c==='KeyF'){toggleScreen();return}
    if(c==='KeyM'){change('muted');return}
    if(c==='Escape'){back();return}
    if(u.mode==='play'){
      if(c==='Space')taps.dash=true;
      if(c==='KeyE')taps.post=true;
      return;
    }
    if(c==='ArrowUp'||c==='KeyW')choose(-1);
    if(c==='ArrowDown'||c==='KeyS'||c==='Tab')choose(1);
    if(u.mode==='settings'&&u.sel!==6&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(c))
      doAction(u.buttons[u.sel]?.action,c==='ArrowLeft'||c==='KeyA'?-1:1);
    if(c==='Enter'||c==='Space'||(c==='KeyE'&&u.mode==='twist')){
      if(u.mode==='opening')depart();else doAction(u.buttons[u.sel]?.action);
    }
  });
  window.addEventListener('blur',()=>{resetInput();if(u.mode==='play')pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&u.mode==='play')pause();audio()});
  function poll(){
    const k={x:mouse.x,y:mouse.y,dx:keys.has('KeyD')-keys.has('KeyA'),dy:keys.has('KeyS')-keys.has('KeyW'),
      fire:firing,...taps};
    for(const cmd in taps)delete taps[cmd];
    return k;
  }
  let acc=0,last=0;
  function frame(now){
    const delta=clamp((now-last)/1000,0,.1);
    last=now;
    u.time+=delta;u.age+=delta;
    if(u.mode==='play'){
      acc+=delta;
      while(acc>=Battle.STEP&&!u.b.end){u.b.step(poll());acc-=Battle.STEP}
      Draw.world(u.b,settings,u.b.wall);Draw.hud(u.b,u.run,u.b.wall,mouse);
      if(u.b.end)resolve();
    }else{
      if(u.mode==='twist'&&u.age>=2.7&&u.age-delta<2.7){
        Sfx.setZone(2);audio();Sfx.play('twist');
      }
      Menu.draw(u);
      if(u.mode==='opening'&&u.age>5)depart();
    }
    requestAnimationFrame(frame);
  }
  Promise.allSettled([document.fonts.load('20px Post'),document.fonts.load('bold 24px Post'),document.getElementById('art').decode()])
    .then(()=>{
      document.getElementById('loading').remove();
      title();last=performance.now();requestAnimationFrame(frame);
    });
})();
