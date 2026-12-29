'use strict';

// Headless balance check. Run with "node test/campaign.cjs [seed] [--assist] [--slow]".
// Play the real fixed-step simulation, including hit stops and slow motion.
// The pilot can only send a keyboard direction, a cursor position and buttons.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const args = process.argv.slice(2);
const assist = args.includes('--assist');
const inputTicks = args.includes('--slow') ? 24 : 12;
const seed = Number(args.find(x=>!x.startsWith('--')) || 4286);
assert(Number.isSafeInteger(seed), 'Expected an integer seed');
let state = seed >>> 0;
const rng = Object.create(Math);
rng.random = () => {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0;
  return state / 2**32;
};
const script = ['story','battle'].map(name =>
  readFileSync(join(__dirname,'..','src',name+'.js'),'utf8')
).join('\n');
const {Post,Battle} = vm.runInNewContext(script+'\n;({Post,Battle})',{Math:rng});

function distance(a,b) {
  return Math.hypot(b.x-a.x, b.y-a.y);
}
function nearest(p, list) {
  return list.reduce((best, item) =>
    !best || distance(p,item) < distance(p,best) ? item : best, null);
}

// React at 10 Hz, or 5 Hz with --slow. An imminent attack takes precedence over
// staying in a capture circle. Predicting enemy motion keeps long shots viable.
function pilot(b) {
  const p = b.p;
  const foes = b.enemies.filter(e => !e.dead && e.entry<=0);
  const target = nearest(p,foes);
  const needsGuard = b.mode==='guard' && !b.complete;
  const heal = p.hp<p.max && nearest(p,b.loot.filter(it=>it.kind==='heal'));
  const mail = p.mail<p.bag && nearest(p,b.loot.filter(it=>it.kind==='mail'));
  const waypoint = !b.complete && b.point;
  const patrol = {x:640+400*Math.cos(b.t*.55), y:370+202*Math.sin(b.t*.55)};
  const dest = heal || waypoint || (needsGuard && target) || mail || patrol;
  const dir = v => Math.abs(v)<14?0:Math.sign(v);
  const dx = dir(dest.x-p.x), dy = dir(dest.y-p.y);
  const threat = b.bullets.some(q=>!q.friendly && distance(q,p)<69+q.r)
    || foes.some(e=>distance(e,p)<e.r+(e.charge>0?77:44))
    || b.areas.some(a=>a.style!=='well'&&a.t>0&&a.t<.15&&
      (a.style==='beam'?Math.abs(a.vertical?p.x-a.x:p.y-a.y):distance(a,p))<a.r+14);
  const guard = !!(threat && p.guardCD<=0 && p.dash<=0);
  const dash = !guard && threat && p.ifr<=0 && p.guard<=0 && p.dashCD<=0;
  const post = !!(target && !needsGuard && p.postCD<=0 && p.mail>0 && p.dash<=0 && !dash);
  const lead = !target || post || target.wind>0 ? 0 : distance(p,target)/920;
  const x = target ? Math.max(0,Math.min(1280,target.x+lead*target.vx)) : 640;
  const y = target ? Math.max(0,Math.min(720,target.y+lead*target.vy)) : 360;
  const fire = !!target && !needsGuard;
  return {x,y,dx,dy,fire,post,guard,dash,tap:false};
}

function upgrade(run) {
  const pool = Post.perks.filter(([, ,id,limit])=>(run.perks[id]||0)<limit);
  const options = [];
  while(pool.length && options.length<3) {
    const slot=Math.floor(rng.random()*pool.length);
    options.push(pool.splice(slot,1)[0][2]);
  }
  const order = ['medic','fan','hp','bag','speed','power','move','radius','guard','dash'];
  const key = order.find(name=>options.includes(name));
  assert(key,'No available gift');
  run.perks[key]=(run.perks[key]||0)+1;
  return key;
}

assert.equal(Post.scenes.length,24);
assert.equal(Battle.STEP,1/120);
const run=Post.fresh();
let sim=0;
const attacks = [];
console.log('Seed',seed,assist?'assisted':'standard',120/inputTicks+'Hz decisions');
console.log('Room · objective · clear time · quota met · min HP · kills · rescues · parries · gift');
for (;run.i<Post.scenes.length;run.i++) {
  const b = new Battle(run,assist);
  const phases = new Set(), moves = new Set();
  let input, quota, low=b.p.max;
  for(let tick=0; !b.end && tick<180/Battle.STEP; tick++) {
    if(tick%inputTicks===0)input=pilot(b);
    b.step(input);
    // Release one-shot buttons on the very next tick; movement and fire hold.
    input.guard=input.post=input.dash=false;
    if(b.boss){
      phases.add(b.boss.phase);
      if(b.boss.wind>0)moves.add(b.boss.phase+'/'+b.boss.pattern);
    }
    else if(b.complete && quota===undefined)quota=b.wall;
    low=Math.min(low,b.p.hp);
  }
  const label=String(run.i+1).padStart(2,'0')+' '+b.name;
  const reason=b.end || 'timeout at '+b.score+'/'+b.goal;
  assert.equal(b.end,'clear',label+' '+reason);
  if(b.boss){
    assert.deepEqual([...phases],[1,2,3],label);
    assert(b.boss.dead,label);
    attacks.push(label+' · '+[...moves].join(' '));
  }
  else {
    assert(b.complete && b.t>=Post.duration,label);
    assert(b.wall>=b.t,label);
  }
  sim+=b.t;
  run.time+=b.wall;
  run.kills+=b.kills;
  run.saved+=b.saved;
  run.parries+=b.parries;
  const gift=Post.gifts.includes(run.i)?upgrade(run):'-';
  console.log(label,b.mode,b.wall.toFixed(1),quota?.toFixed(1)||'-',
    low+'/'+b.p.max,b.kills,b.saved,b.parries,gift);
}
assert(sim>=1800,'Campaign under 30 minutes');
assert(run.time>=sim);
assert.equal(attacks.length,4);
assert(run.saved>=Post.secret,'Secret ending not reached by delivery-focused play');
console.log('Telegraphed attacks by phase:\n'+attacks.join('\n'));
console.log('24/24 clears, simulated seconds',sim.toFixed(1),
  'elapsed seconds',run.time.toFixed(1),'kills',run.kills,'rescues',run.saved,'parries',run.parries);
