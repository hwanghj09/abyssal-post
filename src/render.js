'use strict';
const screenCanvas=document.getElementById('screen'), ctx=screenCanvas.getContext('2d',{alpha:false});
const C={white:'#fff7de',ink:'#011226',gold:'#ffd076',red:'#ff654e',mint:'#70ffea',aqua:'#9cdbe3',grey:'#86a6b9',navy:'#061e33'};
const TAU=Math.PI*2;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const pad=n=>String(n).padStart(2,'0');
const timecode=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60));
function box(x,y,w,h,color){
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function line(x,y,X,Y,color,width=2){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function text(str,x,y,size=20,fill=C.white,align='left',bold=false,edge=0){
  ctx.font=(bold?'bold ':'')+size+'px Post, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
  if(edge){ctx.lineJoin='round';ctx.strokeStyle='#051327df';ctx.lineWidth=edge;ctx.strokeText(str,Math.round(x),Math.round(y))}
  ctx.fillStyle=fill;ctx.fillText(str,Math.round(x),Math.round(y));
}
function shade(x,y,w,h,a,b,vertical=false){
  const g=ctx.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
  g.addColorStop(0,a);g.addColorStop(1,b);box(x,y,w,h,g);
}
function strip(y,h,w=800,opacity=.8){
  shade(640-w/2-90,y,90,h,'transparent','rgba(1,13,29,'+opacity+')');
  box(640-w/2,y,w,h,'rgba(1,13,29,'+opacity+')');
  shade(640+w/2,y,90,h,'rgba(1,13,29,'+opacity+')','transparent');
}
function circle(x,y,r,color,width=0,start=0,end=TAU){
  ctx.beginPath();ctx.arc(x,y,r,start,end);
  if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
  else{ctx.fillStyle=color;ctx.fill()}
}
function diamond(x,y,r,c,w=0){
  ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
  if(w){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
}
function mailIcon(x,y,s,c=C.gold,border=C.ink){
  x=Math.round(x);y=Math.round(y);
  box(x-7*s,y-5*s,14*s,10*s,border);
  box(x-6*s,y-4*s,12*s,8*s,c);
  for(let i=0;i<4;i++){
    box(x+(-6+i*1.5)*s,y+(i-3)*s,2*s,s,border);box(x+(4-i*1.5)*s,y+(i-3)*s,2*s,s,border)
  }
  box(x-s,y,2*s,2*s,'#ed5134');
}
function sparkStar(x,y,r,c){
  box(x-1,y-r,2,2*r,c);box(x-r,y-1,2*r,2,c);if(r>5)box(x-2,y-2,4,4,c)
}
const glowMaps={};
function glow(x,y,r,c,opacity=1){
  if(!glowMaps[c]){
    let cv=document.createElement('canvas');cv.width=cv.height=108;
    let g=cv.getContext('2d'),f=g.createRadialGradient(54,54,0,54,54,54);
    f.addColorStop(0,c);f.addColorStop(.37,c+'68');f.addColorStop(1,c+'00');
    g.fillStyle=f;g.fillRect(0,0,108,108);glowMaps[c]=cv;
  }
  const a=ctx.globalAlpha;
  ctx.globalAlpha=a*opacity;ctx.globalCompositeOperation='lighter';
  ctx.drawImage(glowMaps[c],x-r,y-r,2*r,2*r);ctx.globalAlpha=a;ctx.globalCompositeOperation='source-over';
}
function cross(x,y,t,active=false){
  const c=active?C.gold:C.white;
  for(let i=0;i<4;i++){
    const a=Math.PI*i/2,dx=Math.cos(a),dy=Math.sin(a);
    line(x+7*dx,y+7*dy,x+15*dx,y+15*dy,C.ink,5);
    line(x+7*dx,y+7*dy,x+14*dx,y+14*dy,c,3);
  }
  circle(x,y,2,c);
  if(active)circle(x,y,20,C.gold,2,t*3,t*3+4.6);
}
const Draw=(()=>{
  function zoneFx(f){
    const k=1-f.t/f.total,c=f.style==='well'?C.mint:C.red;
    if(f.style==='beam'){
      const [x,y,w,h]=f.vertical?[f.x-f.r,0,2*f.r,720]:[0,f.y-f.r,1280,f.r*2];
      box(x,y,w,h,f.spent?'#ffdaafaa':'#ff5d452a');
      if(f.vertical){
        line(x,0,x,720,c);line(x+w,0,x+w,720,c);
        box(f.x-3,0,6,720,'#ffe3869a');
      }else{
        line(0,y,1280,y,c);line(0,y+h,1280,y+h,c);box(0,f.y-3,1280,6,'#ffe3869a');
      }
    }else{
      circle(f.x,f.y,f.r,c+'1c');circle(f.x,f.y,f.r,c+'bb',2);
      if(f.spent)circle(f.x,f.y,f.r,'#ff9c6288');
      if(f.style==='well')for(let i=0;i<5;i++){
        const a=TAU*(k*1.7+i*.2);
        for(let j=0;j<4;j++)circle(f.x,f.y,24+43*j,c+'75',2,a-j*.4,a-j*.4+.79);
      }
      else text('!',f.x,f.y,28,C.gold,'center',true,5);
    }
    if(!f.spent)circle(f.x,f.y,f.r*k,c,4);
  }
  function marker(b,m,t){
    let x=m.x,y=m.y,r=m.r,c=m.near?C.mint:C.gold;
    const a=Math.atan2(y-b.p.y,x-b.p.x);
    if(b.dist(b.p,m)>r+60){
      ctx.save();ctx.translate(b.p.x,b.p.y);ctx.rotate(a);
      line(66,-6,74,0,C.gold,3);line(66,6,74,0,C.gold,3);ctx.restore();
    }
    glow(x,y,r*1.45,c,.3);
    circle(x,y,r,c+'1f');circle(x,y,r,c+'aa',2);
    for(let i=0;i<4;i++){
      let u=t*1.4+Math.PI*i/2;
      circle(x,y,r-4,c,3,u,u+.53);
      diamond(x+Math.cos(u)*r,y+Math.sin(u)*r,4,C.white);
    }
    const up=Math.sin(t*3)*4;
    if(b.mode==='pick'){
      mailIcon(x,y+up,2.6);sparkStar(x+20,y-19-up,5,C.white);
    }else if(b.mode==='gate'){
      diamond(x,y,23,c,2);diamond(x,y,6,C.white)
    }else if(b.mode==='dock'){
      for(let i=0;i<3;i++)circle(x,y,18+i*7,C.gold,2);
      circle(x,y,32,C.mint,5,-TAU/4,-TAU/4+TAU*m.charge/3);
      sparkStar(x,y,10,C.white);
    }else{
      for(let i=0;i<8;i++){
        let a=i*Math.PI/4+.2*t;diamond(x+13*Math.cos(a),y+up+13*Math.sin(a),10,i%2?C.gold:C.white);
      }
      circle(x,y+up,10,'#ff9855');circle(x,y+up,5,C.white);
    }
  }
  function seals(b,t){
    for(let i=0;i<3;i++){
      const m=b.seals[i],prev=b.seals[i-1];
      const c=i===b.ink?C.white:C.aqua;
      if(prev){
        ctx.setLineDash([5,10]);ctx.lineDashOffset=-t*16;
        line(prev.x,prev.y,m.x,m.y,i<b.ink?C.mint:'#8dbde784',2);
        ctx.setLineDash([]);ctx.lineDashOffset=0;
      }
      if(i<b.ink){sparkStar(m.x,m.y,9,C.mint);continue}
      if(i===b.ink){
        glow(m.x,m.y,55,C.mint,.35);
        circle(m.x,m.y,38,'#78efe5ad',2);
        circle(m.x,m.y,34,C.white,3,t*2,t*2+3.3);
      }
      diamond(m.x,m.y,21,'#00152bdc');diamond(m.x,m.y,21,c,2);
      text(String(i+1),m.x,m.y+1,17,c,'center',true);
    }
  }
  function bullet(o){
    if(o.friendly){
      const c=o.r>=8?C.gold:C.mint;
      line(o.x,o.y,o.x-o.vx*.034,o.y-o.vy*.034,c+'77',o.r+2);
      line(o.x,o.y,o.x-o.vx*.022,o.y-o.vy*.022,C.white,4);
      glow(o.x,o.y,24,c,.68);diamond(o.x,o.y,o.r,C.white);
    }else{
      glow(o.x,o.y,28,'#ff4118',.55);
      line(o.x,o.y,o.x-o.vx*.062,o.y-o.vy*.062,'#fd483e91',5);
      circle(o.x,o.y,o.r+2,'#68132c'); circle(o.x,o.y,o.r,'#ff5138');
      circle(o.x,o.y,o.r*.58,'#fff7ad');
    }
  }
  function aimLine(e){
    const rush=e.pattern==='rush'||['skate','moth','crab'].includes(e.kind);
    const len=e.kind==='eel'?1430:rush?(e.kind==='boss'?540:e.kind==='crab'?340:160):70;
    const w=rush?e.r*1.55:e.kind==='eel'?11:5;
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);
    box(0,-w/2,len,w,'#ff594033');
    box(0,-1,len,2,'#ff6b55af');box(0,-2,len*e.wind,4,'#ffe0a4cf');
    ctx.restore();
    circle(e.x,e.y,e.r+15,'#ff7151',3,-Math.PI/2,-Math.PI/2+e.wind*TAU);
  }
  function actor(b,e,t){
    if(e===b.p){
      if(e.ifr>0&&e.dash<=0&&Math.floor(t*15)%2)ctx.globalAlpha=.48;
      Sprites.hero(ctx,e,t);ctx.globalAlpha=1;
      if(e.boost>0||e.guard>0){
        glow(e.x,e.y,56,C.aqua,.3);
        if(e.guard>0){
          circle(e.x,e.y,55,'#9bffff36');circle(e.x,e.y,55,C.white,3);
          circle(e.x,e.y,51,C.mint,5,0,TAU*e.guard/b.guardWindow);
        }
      }
      for(let i=0;i<e.bag;i++){
        let a=t*1.7+i*TAU/e.bag;
        const x=e.x+44*Math.cos(a),y=e.y+31*Math.sin(a)-6;
        if(i<e.mail)mailIcon(x,y,1);else diamond(x,y,3,'#b1e8ff9c',1);
      }
      // Cooldowns and segmented air cylinders follow the diver.
      const start=e.x-e.max*3.5;
      box(start-2,e.y+35,7*e.max+3,9,C.ink);
      for(let i=0;i<e.max;i++)box(start+7*i,e.y+37,6,5,i>=e.hp?'#3c455b':e.hp<4?C.red:C.mint);
      const w=e.max*3.5;
      box(start,e.y+45,w-1,2,'#192639');box(start,e.y+45,(w-1)*(1-e.dashCD/b.dashDelay),2,'#77e4ff');
      box(e.x+1,e.y+45,w-1,2,'#192639');box(e.x+1,e.y+45,(w-1)*(1-e.guardCD/.58),2,C.gold);
      return;
    }
    if(e.entry>0){
      circle(e.x,e.y,20+e.entry*40,'#ff7654b4',2);
      ctx.globalAlpha=Math.max(.1,1-e.entry*1.55);
    }
    Sprites.enemy(ctx,e,t);ctx.globalAlpha=1;
    if(e.hp<e.max&&e!==b.boss){
      box(e.x-17,e.y+e.r+12,34,6,C.ink);box(e.x-15,e.y+e.r+14,30*e.hp/e.max,2,C.red)
    }
    if(e.mark&&!b.complete){
      diamond(e.x,e.y-e.r-26,12,C.ink);diamond(e.x,e.y-e.r-26,10,C.red,3);diamond(e.x,e.y-e.r-26,4,C.white)
    }
    if(e.seal>0){
      circle(e.x,e.y,e.r+28,'#ffbb6229');circle(e.x,e.y,e.r+28,C.gold,4,t,t+5.7);
      mailIcon(e.x,e.y-46,2);text('E',e.x+23,e.y-46,23,C.gold,'left',true,4)
    }
  }
  function effect(f){
    const k=f.t/f.life;
    ctx.globalAlpha=Math.min(k*1.45,1);
    if(f.type==='spark'){
      const s=f.size*(.5+k);
      box(f.x-s/2,f.y-s/2,s,s,f.color);
      if(s>3)line(f.x,f.y,f.x-f.vx*.035,f.y-f.vy*.035,f.color,2);
    }
    if(f.type==='ring')circle(f.x,f.y,Math.max(1,f.r*(1-k*k)),f.color,1+k*4);
    if(f.type==='letter'){
      const u=Math.pow(k,6);
      line(f.x,f.y,f.tx,f.ty,'#ffce6f77',6*k);line(f.x,f.y,f.tx,f.ty,C.white,2*k);
      mailIcon(f.tx+(f.x-f.tx)*u,f.ty+(f.y-f.ty)*u,2.7);
    }
    if(f.type==='soul'){
      const y=f.y-106*(1-k);
      glow(f.x,y,55,C.mint,.46);
      circle(f.x,y-12,7,C.white);box(f.x-6,y-4,12,18,C.mint);
      sparkStar(f.x+21,y-5,5,C.white);
    }
    ctx.globalAlpha=1;
  }
  function hud(b,run,t,k){
    const boss=b.boss, p=b.p, mode=b.mode;
    shade(0,0,1280,102,'#010e1de1','#010d1c00',true);
    // Postal route and manifest.
    const code='0'+(b.zone+1)+' - 0'+(b.room+1);
    text(code,36,36,20,C.gold,'left',true,4);
    text(Post.zones[b.zone],138,36,20,C.white,'left',true,4);
    for(let i=0;i<6;i++){
      box(37+i*39,58,34,4,i>b.room?'#8dc3d65e':i===b.room?C.gold:C.aqua)
    }
    if(boss){
      text(b.name,640,34,21,C.white,'center',true,5);
      for(let j=0;j<3;j++){
        box(416+j*151,54,148,10,'#061627');
        box(418+j*151,56,144*clamp(3*boss.hp/boss.max-j,0,1),6,boss.seal>0?C.gold:'#ff684c');
      }
      text('PHASE  0'+boss.phase,1240,37,20,C.red,'right',true,4);
    } else {
      const col=b.complete?C.mint:C.gold,secs=['escort','dock'].includes(mode);
      const info=Post.goals[mode][0]+'   '+Math.floor(b.score)+' / '+b.goal+(secs?'초':'');
      text(info,1111,36,20,col,'right',true,4);
      text(b.remaining>0?timecode(Math.ceil(b.remaining)):'연장',1242,35,25,C.white,'right',true,4);
      box(935,58,306,4,'#8dc3d654');box(935,58,306*(1-b.remaining/Post.duration),4,C.white)
    }
    if(b.notice>0){
      text(b.ribbon,640,97,18,C.gold,'center',true,5)
    }
    let hint='',stamp=false;
    if(b.t<4.3){hint=Post.goals[mode][1];stamp=true}
    if(b.i===0){
      if(b.t<6)hint='WASD  이동      ·      금빛 봉투에 다가가 수거';
      else if(b.t<12)hint='마우스  조준      ·      좌클릭을 눌러 작살 연사';
      else if(b.t<18)hint='우클릭  패링      ·      붉은 탄이 닿기 직전에 누르세요';
      else if(b.t<25)hint='E  발송      ·      적을 겨냥하고 편지로 폭발을 일으키세요';
      else if(b.t<31)hint='Space  회피      ·      아슬아슬하게 피하면 다음 공격 강화';
      else if(b.t<39)hint='봉투를 모두 모으고 도착할 때까지 살아남으세요';
      if(b.t<39)stamp=true;
    }
    if(!hint){
      if(b.t>4.3&&b.t<11.7)hint=b.a;
      else if(b.t>51&&b.t<58&&!boss)hint=b.b;
      else if(!boss&&b.t>90){hint='연장 운송    /    '+Post.goals[mode][1];stamp=true}
    }
    if(b.seals&&b.t<=82){
      hint='선택 특송    /    마우스 커서로  1 → 2 → 3  순서대로 서명    '+Math.ceil(82-b.t)+'초';
      stamp=true;
    }
    if(b.signed&&b.t-b.signed<6.6)hint=Post.margins[b.i];
    if(hint){
      strip(651,44,Math.max(410,hint.length*17));
      text(hint,640,673,19,stamp?C.white:C.gold,'center',false);
    }
    if(!hint&&b.zone>=2)text('원본 배달   '+(b.saved+run.saved),1243,675,17,C.gold,'right',false,4);
    if(!hint){
      text('SPACE  회피     RMB  패링     E  발송',35,675,16,'#dae4f2','left',false,4);
    }
    cross(k.x,k.y,t,b.enemies.some(e=>b.dist(k,e)<e.r+24));
  }
  function world(b,settings,t){
    const p=b.p;
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(settings.shake&&(Math.abs(b.shakeX)+Math.abs(b.shakeY)>.4)){
      box(0,0,1280,720,C.ink);
      const d=Math.cos(b.wall*135);
      ctx.translate(Math.round(b.shakeX*d),Math.round(b.shakeY*d));
    }
    SeaWorld.draw(ctx,b.zone,b.room,t,Math.min(1,b.t/Post.duration));
    for(const f of b.areas)zoneFx(f);
    if(b.point&&!b.complete)marker(b,b.point,t);
    if(b.seals&&b.t<=82)seals(b,t);
    for(const it of b.loot){
      const x=it.x,y=it.y+Math.sin(t*5)*4;
      if(it.life<2&&Math.floor(t*8)%2)continue;
      glow(x,y,34,it.kind==='heal'?C.mint:C.gold,.65);
      if(it.kind==='heal'){
        diamond(x,y,16,C.ink);diamond(x,y,16,C.mint,2);box(x-2,y-8,4,16,C.mint);box(x-8,y-2,16,4,C.mint);
      }else mailIcon(x,y,1.55);
    }
    for(const e of b.enemies)if(e.wind>0)aimLine(e);
    for(const tr of b.trails){ctx.globalAlpha=tr.t*2.3;Sprites.hero(ctx,tr,t)}
    ctx.globalAlpha=1;
    for(const e of b.enemies)actor(b,e,t);
    actor(b,p,t);
    for(const f of b.effects)effect(f);
    for(const o of b.bullets)if(!o.friendly||Math.hypot(o.x-p.x,o.y-p.y)>38)bullet(o);
    ctx.restore();
    if(settings.flash&&b.flash>0){ctx.globalAlpha=b.flash*.47;box(0,0,1280,720,'#fff6e4');ctx.globalAlpha=1}
    if(b.trauma>0||p.hp<=2||b.slow>0){
      const red=b.trauma>0||p.hp<=2;
      const g=ctx.createRadialGradient(640,360,200,640,360,727);
      g.addColorStop(0,'transparent');g.addColorStop(1,red?'#fb3921':'#23cde8');
      ctx.globalAlpha=red?Math.max(b.trauma,.29+Math.sin(t*5)*.1):.46;
      box(0,0,1280,720,g);ctx.globalAlpha=1;
    }
  }
  return {world,hud};
})();
