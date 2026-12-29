'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {Battle,Post}=vm.runInNewContext(['story','battle'].map(m=>
  readFileSync(join(__dirname,'..','src',m+'.js'),'utf8')).join('\n')+'\n;({Battle,Post})');
const tick=(b,input={})=>b.step({x:1000,y:375,dx:0,dy:0,...input});
const testRoom=i=>new Battle({...Post.fresh(),i});
for(const [button,label] of [['guard','parries'],['dash','perfect'],['none','hurt']]){
  const b=testRoom(0),p=b.p;
  b.shoot(p.x+15,p.y,Math.PI,175);
  tick(b,{[button]:true});
  if(button==='guard'){
    assert.equal(b.parries,1);
    assert.equal(p.mail,2);
    assert(b.stop>0&&b.slow>0&&p.hp===p.max);
  }else if(button==='dash'){
    assert(p.perfect&&p.boost>0&&p.dashCD<.15&&p.hp===p.max);
  }else assert(p.hp<p.max);
  assert(!b.bullets.length,label);
}
{
  const b=testRoom(0);
  for(let i=0;i<65;i++)tick(b,{fire:true});
  assert.equal(b.p.streak,4);
  assert(b.bullets.some(a=>a.pierce===2));
  assert(b.p.shotCD>.15);
  tick(b,{guard:true});assert.equal(b.p.shotCD,0);
}
for(const i of [4,12]){
  const b=testRoom(i),e=b.spawn('s',850,370);
  e.entry=0;
  tick(b,{post:true,x:e.x,y:e.y});
  assert.equal(b.p.mail,0);
  assert.equal(b.score,1);
  assert.equal(b.saved,i===12?1:0);
  assert.equal(b.kills,1-b.saved);
  assert(e.dead);
}
{
  const b=testRoom(23),e=b.boss;
  e.entry=0;e.hp=.5*e.max;
  tick(b);
  assert.equal(e.phase,2);assert(e.seal>0);
  while(b.stop>0)tick(b);
  tick(b,{x:e.x,y:e.y,post:true});
  assert.equal(e.seal,0);
}
{
  const b=testRoom(13);
  b.t=62;b.p.hp=3;tick(b);
  for(const {x,y} of b.seals)tick(b,{x,y});
  assert(b.signed&&b.p.hp===5&&b.p.boost>6&&b.p.mail===b.p.bag);
}
{
  const b=testRoom(0);
  b.t=90;tick(b);assert(!b.end);
  b.score=b.goal;tick(b);assert.equal(b.end,'clear');
}
console.log('Parry, perfect dodge, damage, four-shot combo cancel, redirection, seals and overtime OK');
