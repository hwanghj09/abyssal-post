'use strict';
// Pure 120 Hz simulation. The clock for the crossing only advances as the world moves.
class Battle {
  static STEP = 1/120;
  static roster = {
    // species, contact radius, health, cruise speed, preferred distance, attack interval
    s:['skate',16,33,118,0,1.6], e:['eye',19,51,68,310,2.35],
    c:['crab',23,84,65,180,2.75], j:['jelly',21,63,53,260,3.45],
    l:['eel',18,55,86,450,3.1], m:['moth',13,22,148,0,1.7], h:['shell',24,100,28,0,3.6],
    b:['boss',56,1,61,320,2]
  };
  constructor(run, assist=false, sound=()=>{}) {
    Object.assign(this,Post.room(run.i));
    this.sound=sound;
    this.t=0; this.wall=0; this.stop=0; this.slow=0; this.flash=0; this.trauma=0;
    this.shakeX=0; this.shakeY=0; this.lastId=0;
    this.perks=run.perks; this.assist=assist;
    const max=8+this.perk('hp')*2+(assist?4:0);
    this.p={x:this.mode==='boss'?345:640,y:370,vx:0,vy:0,angle:0,r:16,hp:max,max,
      guard:0,guardCD:0,dash:0,dashCD:0,ifr:0,hit:0,fire:0,shotCD:0,streak:0,combo:0,
      mail:1+this.perk('bag'),bag:3+this.perk('bag'),postCD:0,refill:0,boost:0};
    this.kills=0; this.saved=0; this.parries=0; this.score=0;
    this.enemies=[]; this.bullets=[]; this.loot=[]; this.areas=[]; this.effects=[]; this.trails=[];
    this.arenaTime=5; this.wave=0; this.nextSpawn=1.5; this.end=null;
    this.point=null; this.target=null; this.ribbon=''; this.notice=0; this.inputQueue={};
    if(['pick','dock','gate','escort'].includes(this.mode)) this.movePoint();
    if(this.mode==='boss'){
      const boss=this.boss=this.spawn('b',908,358);
      boss.hp=boss.max=[4250,5700,7900,10500][this.zone];
      boss.turn=0; boss.cool=2; boss.entry=.8;
    }
  }
  perk(k){return this.perks[k]||0}
  get remaining(){return Math.max(0,Post.duration-this.t)}
  get complete(){return this.score>=this.goal}
  get ready(){return this.t>=Post.duration&&this.complete}
  get nextShot(){return .16*(1-.10*this.perk('speed'))}
  get guardWindow(){return .215+.05*this.perk('guard')+(this.assist?.075:0)}
  get dashDelay(){return .85-.13*this.perk('dash')}
  get radius(){return 124+37*this.perk('radius')}
  say(msg,dur=1.2){this.ribbon=msg;this.notice=dur}
  shake(angle,amplitude,time=0){
    this.shakeX=Math.cos(angle)*amplitude; this.shakeY=Math.sin(angle)*amplitude;
    this.stop=Math.max(this.stop,time);
  }
  ring(x,y,r,color,duration=.35){
    this.effects.push({type:'ring',x,y,r,color,t:duration,life:duration});
  }
  bits(x,y,color,n,s=180,a=0,arc=6.28){
    for(let i=0;i<n && this.effects.length<340;i++){
      const u=a+(Math.random()-.5)*arc,v=s*(.26+Math.random()),life=.16+Math.random()*.34;
      this.effects.push({type:'spark',x,y,vx:v*Math.cos(u),vy:v*Math.sin(u),size:1+3*Math.random(),
        color:i%4?color:'#fff7df',life,t:life});
    }
  }
  fx(dt){
    this.shakeX*=Math.exp(-18*dt);this.shakeY*=Math.exp(-18*dt);
    this.trauma=Math.max(0,this.trauma-dt*2.6);this.flash=Math.max(0,this.flash-dt*3);
    for(const f of this.effects){
      f.t-=dt;
      if(f.type==='spark'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=1-4*dt;f.vy*=1-4*dt;}
    }
    if(this.effects.length)this.effects=this.effects.filter(f=>f.t>0);
    if(this.trails.length){for(const f of this.trails)f.t-=dt;this.trails=this.trails.filter(f=>f.t>0)}
  }
  addGoal(q=1){this.score=Math.min(this.goal,this.score+q)}
  movePoint(){
    const last=this.point||this.p;
    let x,y;
    for(let i=0;i<10;i++){
      x=170+Math.random()*940; y=157+Math.random()*406;
      if(Math.hypot(x-last.x,y-last.y)>350)break;
    }
    this.point={x,y,r:({dock:90,gate:54,pick:38,escort:100})[this.mode],charge:0};
  }
  objective(dt){
    const m=this.point, p=this.p;
    if(!m||this.complete)return;
    if(this.mode==='escort'){
      m.x=640+368*Math.sin(this.t*.48);m.y=370+175*Math.sin(this.t*.77+.65);
    }
    m.near=Math.hypot(p.x-m.x,p.y-m.y)<m.r;
    if(!m.near)return;
    const incremental=this.mode==='dock'||this.mode==='escort';
    this.addGoal(incremental?dt:1);
    m.charge+=dt;
    if(!incremental||this.complete||(this.mode==='dock'&&m.charge>=3)){
      this.sound('deliver',m.x); this.ring(m.x,m.y,103,'#ffcf68');
      this.bits(m.x,m.y,'#ffd967',12);
      if(this.mode==='pick')p.mail=Math.min(p.bag,p.mail+1);
      if(!this.complete)this.movePoint();
    }
  }
  express(dt,k){
    // Each seal is touched with the actual cursor, independent of the diver.
    // The right hand signs, the left hand still steers through enemy fire.
    if(this.t<61||this.t>82||this.signed)return;
    if(!this.seals){
      const points=[[249,233],[636,495],[1020,253],[947,493],[355,510],[711,205]];
      const i=(this.i*5)%6;
      this.seals=Array.from({length:3},(_,j)=>{
        const [x,y]=points[(i+j)%6];
        return {x,y};
      });
      this.ink=0;
      this.sound('page');
    }
    const m=this.seals[this.ink];
    if(this.dist(k,m)>38||this.t<61.7)return;
    this.ink++;
    this.sound('deliver',m.x);
    this.bits(m.x,m.y,'#85f7ff',18);
    this.ring(m.x,m.y,74,'#8bfff0');
    if(this.ink===3){
      this.signed=this.t;
      this.p.mail=this.p.bag;
      this.heal(2);
      this.p.boost=7;
      this.slow=.43;
      this.say('특송 완료   /   편지 충전 · 7초 강화',2.6);
      this.seals=null;
    }
  }
  spawn(key,x,y){
    const [kind,r,hp,speed,range,reload]=Battle.roster[key];
    if(x===undefined){
      for(let tries=0;tries<8;tries++){
        const side=Math.floor(4*Math.random());
        x=side<2?(side===0?108:1172):146+Math.random()*985;
        y=side>=2?(side===2?130:603):150+Math.random()*420;
        if(Math.hypot(x-this.p.x,y-this.p.y)>360)break;
      }
    }
    const max=hp*(1+.105*this.zone);
    const e={x,y,id:++this.lastId,kind,r,hp:max,max,speed,range,reload,angle:Math.atan2(this.p.y-y,this.p.x-x),
      vx:0,vy:0,hit:0,entry:.67,cool:.48+Math.random()*1.1,phase:1,zone:this.zone,wind:0,charge:0,stun:0,
      mark:this.mode==='mark'&&!this.complete&&(!this.enemies.some(u=>u.mark)||Math.random()<.35)};
    this.enemies.push(e);
    return e;
  }
  waveControl(dt){
    const z=this.zone;
    this.nextSpawn-=dt;
    if(this.nextSpawn<=0){
      const cap=5+z+Math.floor(this.room/3);
      const phase=Math.min(4,Math.floor(this.t/18));
      const pattern=this.pattern[phase];
      if(this.enemies.length<cap){
        const keys=this.wave%3===0?pattern:pattern[Math.floor(Math.random()*pattern.length)];
        for(const key of keys)if(this.enemies.length<cap)this.spawn(key);
        if(this.wave%4===3 && this.enemies.length<cap)this.spawn(this.pattern[(this.wave+1)%5][0]);
        this.wave++;
      }
      this.nextSpawn=(this.i===0&&this.t<18?4.8:3.0)-.18*z-.18*phase;
    } else if(this.t>7&&!this.enemies.length)this.nextSpawn=Math.min(this.nextSpawn,.8);
  }
  aim(a,b){return Math.atan2(b.y-a.y,b.x-a.x)}
  dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
  clamp(o,m=0){
    o.x=Math.min(1204-m,Math.max(76+m,o.x));
    o.y=Math.min(636-m,Math.max(102+m,o.y));
  }
  area(x,y,r,time,style='bloom',other={}){
    this.areas.push({x,y,r,t:time,total:time,style,...other});
  }
  field(dt){
    this.arenaTime-=dt;
    const p=this.p,z=this.zone;
    if(this.arenaTime<=0){
      this.arenaTime=[11,7,9,8][z]-.35*this.room;
      if(z===0){
        // A supply float rides the canal, first aid or a letter.
        this.loot.push({x:100,y:160+Math.random()*394,life:11,vx:105,kind:p.hp<p.max?'heal':'mail'});
      } else if(z===1){
        for(let i=0;i<2+Math.floor(this.room/3);i++)
          this.area(p.x+(i?Math.random()*610-305:0),p.y+(i?Math.random()*370-185:0),91,1.6+.28*i);
      } else if(z===2){
        this.area(190+Math.random()*900,190+Math.random()*330,196,5.8,'well');
      } else {
        const vertical=Math.random()<.5;
        this.area(p.x,p.y,57,1.45,'beam',{vertical});
        if(this.room>1)this.area(p.x,p.y,42,2.1,'beam',{vertical:!vertical});
      }
    }
    for(const f of this.areas){
      f.t-=dt;
      if(f.style==='well'){
        if(this.dist(p,f)<f.r){p.vx+=(f.x-p.x)*dt*6;p.vy+=(f.y-p.y)*dt*6}
        for(const b of this.bullets)if(!b.friendly&&this.dist(f,b)<f.r){
          b.vx+=(f.x-b.x)*dt*1.45;b.vy+=(f.y-b.y)*dt*1.45;
        }
        continue;
      }
      if(f.t<=0&&!f.spent){
        f.spent=true;
        const beam=f.style==='beam';
        if((beam?Math.abs(f.vertical?p.x-f.x:p.y-f.y):this.dist(p,f))<f.r+4)this.hurt(f,1);
        this.ring(f.x,f.y,f.r,'#ff6749'); this.sound('slam',f.x);
        if(f.style==='bloom')this.volley(f,7,114,this.t);
      }
    }
    this.areas=this.areas.filter(a=>a.t>(a.style==='well'?0:-.23));
  }
  shoot(x,y,a,speed,friendly=false,dmg=1,r=7,pierce=0){
    this.bullets.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r,friendly,dmg,pierce,life:6});
  }
  volley(e,n,v,a,arc=2*Math.PI,r=7){
    const spacing=arc>=Math.PI*2?arc/n:arc/Math.max(1,n-1);
    for(let i=0;i<n;i++)this.shoot(e.x,e.y,a+(i-(n-1)/2)*spacing,v,false,1,r);
  }
  strike(e){
    const z=this.zone;
    const a=e.angle;
    if(e.kind==='boss')return this.bossAttack(e);
    switch(e.kind){
      case 'skate':case 'moth':case 'crab':
        e.charge=e.kind==='crab'?.51:.33;e.force=e.kind==='crab'?634:444;break;
      case 'eye':this.volley(e,3,181+z*13,a,.5);break;
      case 'eel':this.volley(e,1,506,a,0,10);break;
      case 'shell':this.volley(e,12,146,a);this.volley(e,3,265,a,.34);break;
      case 'jelly':
        this.volley(e,8,113,a);
        if(this.enemies.length<7)this.spawn('m',e.x+25,e.y+15);break;
    }
    this.sound('enemy',e.x);
  }
  bossAttack(e){
    const a=e.angle,z=this.zone,h=e.phase,p=this.p;
    e.turn++;
    switch(e.pattern){
      case 'rush':
        e.charge=.67;e.force=710+35*h;
        if(z===2)this.area(e.x,e.y,85,1.6);
        break;
      case 'fan':
        for(let i=0;i<h;i++)this.volley(e,4+z+h,210+i*56,a+.1*i,1.62);
        break;
      case 'wheel':
        for(let i=0;i<1+Number(h>1);i++)this.volley(e,10+3*h,141+i*74,a+i*.2);
        e.spray=1.6;e.drip=0;break;
      case 'stamp':
        for(let i=0;i<2+h;i++){
          const dx=i?Math.cos(i*2.4)*180:0,dy=i?Math.sin(i*2.4)*180:0;
          this.area(p.x+dx,p.y+dy,90+i*4,1.1+i*.28,z===1?'bloom':'stamp');
        }break;
      case 'summon':
        for(let i=0;i<Math.min(3,h);i++)if(this.enemies.length<5)this.spawn(['s','m','e','l'][z]);
        this.volley(e,12,180,a);break;
      case 'grid':
        for(let i=-1;i<=1;i++)
          this.area(p.x+i*330,p.y,41,1.35,'beam',{vertical:true});
        this.area(p.x,p.y,48,1.95,'beam',{vertical:false});break;
    }
    this.sound('slam',e.x);this.shake(a,5);
  }
  bossLogic(e,dt){
    const z=e.zone;
    if(e.seal>0)e.seal-=dt;
    if(e.spray>0){
      e.spray-=dt;e.drip-=dt;
      if(e.drip<=0){
        e.drip=.145;
        const a=e.spray*4;
        this.shoot(e.x,e.y,a,215);this.shoot(e.x,e.y,a+Math.PI,215);
      }
    }
    const newPhase=e.hp<=e.max/3?3:e.hp<=e.max*2/3?2:1;
    if(newPhase>e.phase){
      e.phase=newPhase; e.stun=1.8;e.cool=.3;e.wind=0;e.spray=0;e.charge=0;e.turn=0;
      this.areas.length=0;this.bullets.length=0;
      this.flash=.55;this.slow=.35;this.shake(e.angle,13,.09);
      this.sound('phase',e.x); this.ring(e.x,e.y,360,'#ffbb79',.7);
      this.bits(e.x,e.y,'#ff7549',60,520);this.heal(1);
      this.p.mail=Math.max(this.p.mail,1);
      if(z===3)e.seal=15;
      this.say(z===3?'봉인  /  국장을 겨냥해 E':this.b,3.5);
    }
    if(!e.wind&&!e.charge){
      const lists=[
        [['fan','rush','stamp'],['rush','wheel','rush','summon'],['stamp','rush','wheel','rush','fan']],
        [['wheel','stamp','fan'],['summon','stamp','wheel'],['stamp','wheel','summon','fan']],
        [['rush','grid','fan'],['rush','summon','grid','rush'],['grid','rush','wheel','summon']],
        [['fan','grid','wheel'],['stamp','summon','wheel','grid'],['grid','wheel','rush','summon','stamp']]
      ];
      const list=lists[z][e.phase-1];e.pattern=list[e.turn%list.length];
    }
  }
  ai(e,dt){
    if(e.dead)return;
    e.hit-=dt;e.entry-=dt;
    const boss=e.kind==='boss',p=this.p;
    if(e.entry>0)return;
    if(boss)this.bossLogic(e,dt);
    if(e.stun>0){e.stun-=dt;e.vx=e.vy=0;return}
    const a=this.aim(e,p),dist=this.dist(e,p);
    if(e.charge>0){
      e.charge-=dt;
      e.vx=Math.cos(e.angle)*e.force;e.vy=Math.sin(e.angle)*e.force;
      if(boss&&e.zone===2&&Math.floor(this.t*7)!==Math.floor((this.t-dt)*7))this.area(e.x,e.y,66,1.16,'stamp');
      if(e.charge<=0){
        e.stun=boss?.67:.23;
        if(boss)this.volley(e,8,147,a);
      }
    }else if(e.wind>0){
      e.vx=e.vy=0;
      e.wind+=dt/e.windTime;
      if(e.wind>=1){
        this.strike(e); e.wind=0;
        e.cool=boss?1.43-e.phase*.25:e.reload*(1-this.zone*.04);
      }
    }else{
      e.angle=a; e.cool-=dt;
      const contact=['moth','skate','crab'].includes(e.kind);
      const dir=Math.max(-1,Math.min(1,(dist-e.range)/58));
      const side=contact?.25:boss?.79:.65;
      const s=side*Math.sin(this.t*1.6+e.id*16);
      e.vx=e.speed*(Math.cos(a)*dir-Math.sin(a)*s);
      e.vy=e.speed*(Math.sin(a)*dir+Math.cos(a)*s);
      if(e.cool<=0&&(!contact||dist<(e.kind==='crab'?400:220))){
        e.wind=.001; e.windTime=boss?.86-.08*e.phase:e.kind==='eel'?.94:contact?.43:.58;
        if(e.kind==='eel'||boss)this.sound('warn',e.x);
      }
    }
    e.x+=e.vx*dt;e.y+=e.vy*dt;
    for(const other of this.enemies){
      if(e===other||other.dead||boss||e.charge>0)continue;
      const d=this.dist(e,other),min=e.r+other.r+9;
      if(d<min&&d>0){
        const q=(min-d)*dt*6/d;
        e.x+=(e.x-other.x)*q;e.y+=(e.y-other.y)*q;
      }
    }
    this.clamp(e,boss?36:0);
    if(this.dist(e,p)<p.r+e.r+2)this.hurt(e,boss?2:1);
  }
  heal(n){
    const p=this.p;
    if(p.hp<p.max){p.hp=Math.min(p.max,p.hp+n);this.sound('heal',p.x);this.bits(p.x,p.y,'#5affcd',16)}
  }
  remove(e,rescue=false){
    if(e.dead)return;
    e.dead=true;
    if(this.mode==='mark'&&e.mark)this.addGoal();
    if(rescue){
      this.saved++;
      if(this.mode==='rescue')this.addGoal();
      this.sound('deliver',e.x);this.ring(e.x,e.y,82,'#fff9ce',.56);
      this.effects.push({x:e.x,y:e.y,type:'soul',t:1,life:1});
      if(this.saved%4===0)this.heal(1);
    }else{
      this.kills++;this.sound('kill',e.x);
      this.ring(e.x,e.y,50,'#ffbc82');
      if(this.kills%6===0)this.loot.push({x:e.x,y:e.y,life:12,kind:'heal'});
      else if(this.kills%3===0)this.loot.push({x:e.x,y:e.y,life:10,kind:'mail'});
    }
    this.bits(e.x,e.y,rescue?'#99ffed':'#fc794e',24,317);
    this.shake(this.aim(this.p,e),4,.035);
    if(e===this.boss){
      this.stop=.13;this.flash=.8;this.slow=.8;this.trauma=0;
      this.bullets.length=0;this.areas.length=0;
      this.bits(e.x,e.y,'#ffca6d',145,830);this.ring(e.x,e.y,590,'#ffba5c',.9);
      this.victory=1.25;this.sound('phase',e.x);
    }
  }
  damage(e,dmg,a,mail=false){
    if(e.dead)return;
    e.hit=.066;
    if(e.seal>0){
      if(mail){e.seal=0;this.say('개봉',.75);this.sound('phase',e.x);e.stun=1.2}
      else dmg*=.1;
    }
    e.hp-=dmg*(this.assist?1.32:1);
    if(e.hp<=0)this.remove(e);
    else{
      if(!mail)this.sound('hit',e.x);
      if(e.kind!=='boss'&&e.charge<=0){e.x+=Math.cos(a)*5;e.y+=Math.sin(a)*5}
    }
  }
  perfect(source){
    const p=this.p;
    if(p.dash<=0||p.perfect)return;
    p.perfect=true;p.dashCD=.1;p.boost=2.25;p.streak=3;p.combo=2.25;
    this.slow=.38;this.flash=.26;this.sound('perfect',p.x);this.say('저스트 회피',.75);
    this.ring(p.x,p.y,112,'#aefbff');this.bits(source.x,source.y,'#84fcff',13);
  }
  parry(source){
    const p=this.p;
    p.guard=0;p.guardCD=.075;p.ifr=.45;p.boost=2;p.shotCD=0;p.streak=3;p.combo=2;
    this.parries++;
    if(this.mode==='guard')this.addGoal();
    if(this.perk('medic')&&this.parries%3===0)this.heal(1);
    p.mail=Math.min(p.bag,p.mail+1);
    this.say('패링  + 1',.8);this.sound('parry',p.x);
    this.ring(p.x,p.y,152,'#fffcd2',.38);
    this.bits(p.x,p.y,'#ffdf76',36,520);
    this.shake(this.aim(p,source),9,.075);this.slow=.25;this.flash=.31;
    for(const b of this.bullets)if(!b.friendly&&this.dist(p,b)<137)b.dead=true;
    for(const e of this.enemies)if(!e.dead&&this.dist(e,p)<e.r+92){
      e.charge=0;e.wind=0;e.stun=.92;e.cool=1;
      this.damage(e,24,this.aim(p,e));
    }
  }
  hurt(source,dmg){
    const p=this.p;
    if(p.dash>0){this.perfect(source);return}
    if(p.guard>0){this.parry(source);return}
    if(p.ifr>0||this.victory)return;
    p.hp-=this.assist?1:dmg;p.ifr=this.assist?1.8:1.13;p.hit=.11;p.streak=0;
    this.shake(this.aim(source,p),13,.067);this.trauma=.96;
    this.sound('hurt',p.x);this.bits(p.x,p.y,'#ff6147',29,370);
    if(p.hp<=0)this.end='loss';
  }
  post(x,y){
    const p=this.p;
    if(p.postCD>0)return;
    if(!p.mail){this.say('편지 없음  /  패링으로 충전');return}
    // Cursor magnetism is local. A letter can also be sent directly to a patch of water.
    let snap;
    for(const e of this.enemies){
      const d=this.dist({x,y},e);
      if(!e.dead&&e.entry<=0&&d<e.r+65&&(!snap||d<this.dist({x,y},snap)))snap=e;
    }
    if(snap){x=snap.x;y=snap.y}
    p.mail--;p.postCD=.44;p.refill=0;p.shotCD=0;
    const a=Math.atan2(y-p.y,x-p.x);
    this.sound('post',x);this.shake(a,8,.04);this.flash=.18;
    this.effects.push({type:'letter',x:p.x,y:p.y,tx:x,ty:y,t:.37,life:.37});
    this.ring(x,y,this.radius,'#ffdc65',.42);
    this.bits(x,y,'#ffe393',33,415);
    this.bullets.forEach(b=>{if(!b.friendly&&this.dist(b,{x,y})<=this.radius)b.dead=true});
    let hit=false;
    for(const e of this.enemies){
      if(e.dead||e.entry>0||this.dist(e,{x,y})>this.radius+e.r*.45)continue;
      hit=true;
      if(this.zone>=2&&e!==this.boss)this.remove(e,true);
      else this.damage(e,115+this.perk('power')*12,a,true);
    }
    if(hit&&this.mode==='post')this.addGoal();
  }
  controls(dt,k){
    const p=this.p;
    for(const key of ['guard','guardCD','dash','dashCD','hit','ifr','shotCD','combo','fire','boost','postCD'])
      p[key]=Math.max(0,p[key]-dt);
    if(p.combo<=0)p.streak=0;
    p.angle=this.aim(p,k);
    const d=Math.hypot(k.dx,k.dy);
    const a=d?Math.atan2(k.dy,k.dx):p.angle;
    if(k.dash&&p.dashCD<=0){
      p.dash=.158;p.dashCD=this.dashDelay;p.perfect=false;p.ifr=Math.max(p.ifr,.245);
      p.guard=0;p.shotCD=0;p.vx=Math.cos(a)*872;p.vy=Math.sin(a)*872;
      p.trail=0;this.sound('dash',p.x);this.bits(p.x,p.y,'#81fcff',17,324,a+Math.PI,1.25);
      this.ring(p.x,p.y,49,'#87f8ff');
    }
    if(p.dash>0){
      p.trail-=dt;
      if(p.trail<=0){this.trails.push({...p,t:.19});p.trail=.023}
    }else{
      const speed=252*(1+this.perk('move')*.10)*(p.guard>0?.68:1);
      const accel=1-Math.exp(-23*dt);
      p.vx+=((d?speed*k.dx/d:0)-p.vx)*accel;p.vy+=((d?speed*k.dy/d:0)-p.vy)*accel;
      if(k.guard&&p.guardCD<=0){
        p.guard=this.guardWindow;p.guardCD=.58;p.shotCD=0;
        this.sound('guard',p.x);this.ring(p.x,p.y,66,'#49efff',p.guard);
      }
      if(k.post)this.post(k.x,k.y);
      if((k.fire||k.tap)&&p.shotCD<=0&&p.guard<=0){
        p.streak++;p.combo=.87;
        const big=p.streak%4===0;
        const damage=(big?30:15)*(1+this.perk('power')*.15)*(p.boost>0?1.36:1);
        p.shotCD=this.nextShot*(big?1.8:1);p.fire=.07;
        const a=p.angle;
        const ux=Math.cos(a),uy=Math.sin(a);
        this.shoot(p.x+ux*14,p.y+uy*14,a,906,true,damage,big?9:5,big?2:0);
        if(this.perk('fan')&&big)for(const dir of [-.18,.18])
          this.shoot(p.x,p.y,a+dir,838,true,damage*.66,6);
        this.bits(p.x+40*ux,p.y+40*uy+4,'#ffdd94',big?9:3,192,a,1.7);
        this.sound(big?'finisher':'shoot',p.x);this.shake(a,big?3.8:1.3);
      }
    }
    p.x+=p.vx*dt;p.y+=p.vy*dt;this.clamp(p);
    if(p.mail<p.bag){
      p.refill+=dt;
      if(p.refill>=8){p.mail++;p.refill=0}
    }
    if(p.guard>0){
      const e=this.enemies.find(e=>!e.dead&&e.entry<=0&&e.charge>0&&this.dist(e,p)<e.r+51);
      if(e)this.parry(e);
    }
  }
  projectiles(dt){
    const p=this.p;
    for(const b of this.bullets){
      if(b.dead)continue;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
      if(b.x<-30||b.x>1310||b.y<-30||b.y>750||b.life<=0)b.dead=true;
      else if(b.friendly){
        for(const e of this.enemies){
          if(e.dead||e.entry>0||b.hit?.includes(e.id)||this.dist(b,e)>e.r+b.r+4)continue;
          const a=Math.atan2(b.vy,b.vx);
          this.damage(e,b.dmg,a);
          this.bits(b.x,b.y,b.r>=8?'#ffda7d':'#72faff',7,270,a,2.5);
          if(b.r>=8)this.shake(a,3.6,.021);
          if(!b.pierce){b.dead=true;break}
          b.pierce--; (b.hit??=[]).push(e.id);
        }
      }else{
        const d=this.dist(p,b);
        if(p.guard>0&&d<58+b.r){this.parry(b);b.dead=true}
        else if(p.dash>0&&d<34+b.r){this.perfect(b);b.dead=true}
        else if(d<p.r+b.r-3){this.hurt(b,b.dmg);b.dead=true}
      }
    }
    this.bullets=this.bullets.filter(b=>!b.dead);
    this.enemies=this.enemies.filter(e=>!e.dead);
    for(const it of this.loot){
      it.life-=dt;it.x+=(it.vx||0)*dt;
      const d=this.dist(p,it);
      if(d<122){
        it.x+=(p.x-it.x)*dt*9;it.y+=(p.y-it.y)*dt*9;
        if(d<32){
          if(it.kind==='heal')this.heal(1);
          else{p.mail=Math.min(p.bag,p.mail+1);this.sound('page',it.x)}
          it.life=0;
        }
      }
    }
    this.loot=this.loot.filter(it=>it.life>0);
  }
  step(k){
    if(this.end)return;
    const real=Battle.STEP;
    this.wall+=real;this.fx(real);
    for(const name of ['guard','post','dash','tap'])if(k[name])this.inputQueue[name]=.145;
    if(this.stop>0){this.stop-=real;return}
    if(this.victory>0){this.victory-=real;if(this.victory<=0)this.end='clear';return}
    const dt=real*(this.slow>0?.39:1);
    this.slow-=real;this.t+=dt;this.notice-=dt;
    const before=this.complete;
    const action={...k},p=this.p;
    for(const name in this.inputQueue){
      action[name]=true;
      const wait={dash:p.dashCD,post:Math.max(p.dash,p.postCD),guard:Math.max(p.dash,p.guardCD),tap:Math.max(p.guard,p.dash,p.shotCD)};
      this.inputQueue[name]-=dt;
      if(wait[name]<=dt||this.inputQueue[name]<=0)delete this.inputQueue[name];
    }
    this.controls(dt,action);
    if(!this.boss){this.waveControl(dt);this.express(dt,k)}
    this.field(dt);
    this.objective(dt);
    for(const e of this.enemies)this.ai(e,dt);
    this.projectiles(dt);
    if(!before&&this.complete){this.say('목표 달성  /  도착까지 생존',2.3);this.sound('deliver')}
    if(!this.boss&&this.ready&&!this.end)this.end='clear';
  }
}
