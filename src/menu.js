'use strict';
const Menu=(()=>{
  const art=document.getElementById('art');
  // Hand-pixelled hangul wordmark in a 15-cell grid.
  function glyphs(plot){
    const tt=(x,y,w,h)=>plot(x,y,w,h);
    // 심
    tt(4,0,3,3);tt(3,3,3,2);tt(6,3,2,2);tt(2,5,3,2);tt(7,5,2,2);
    tt(0,7,3,2);tt(8,7,2,2);tt(11,0,3,9);
    tt(1,10,13,2);tt(1,12,3,2);tt(11,12,3,2);tt(1,14,13,2);
    // 해
    tt(19,0,3,2);tt(16,2,9,2);tt(18,5,5,2);tt(17,6,2,2);tt(22,6,2,2);
    tt(16,7,3,5);tt(22,7,3,5);tt(17,11,2,2);tt(22,11,2,2);tt(18,12,5,2);
    tt(26,0,2,16);tt(30,0,2,16);tt(28,7,2,2);
    // 우
    tt(39,0,9,2);tt(37,1,3,2);tt(47,1,3,2);tt(36,2,3,5);tt(48,2,3,5);
    tt(37,6,3,2);tt(47,6,3,2);tt(39,7,9,2);tt(35,10,17,2);tt(42,12,3,4);
    // 편
    tt(53,0,9,2);tt(54,2,2,6);tt(59,2,2,6);tt(53,8,9,2);
    tt(63,2,3,2);tt(63,6,3,2);tt(66,0,3,11);
    tt(54,11,3,5);tt(57,14,12,2);
    // 국
    tt(72,0,14,2);tt(83,2,3,4);tt(71,7,16,2);tt(77,9,3,3);tt(72,11,14,2);tt(83,13,3,3);
  }
  function logo(x,y,s){
    ctx.save();ctx.translate(x,y);
    for(const [dy,color] of [[8,'#011728'],[5,'#0a5464'],[3,'#317f87'],[0,'#fff4d8']]){
      glyphs((i,j,w,h)=>box(i*s,j*s+dy,w*s,h*s,color));
    }
    ctx.restore();
  }
  const motes=Array.from({length:110},(_,i)=>({x:Math.random()*1280,y:Math.random()*820,v:3+Math.random()*14,s:i%4===0?3:2}));
  function ocean(t){
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(art,0,0,1280,720);
    shade(0,0,620,720,'#02142650','#02142600');
    shade(0,615,1280,105,'#010c1c00','#000b19ab',true);
    glow(896,185,80,'#ff9623',.20+Math.sin(t*2)*.07);
    glow(832,45,275,'#44faed',.07+Math.sin(t*.85)*.034);
    glow(1108,278,95,'#ff840a',.12+Math.sin(t*2.8)*.08);
    ctx.globalCompositeOperation='lighter';
    for(const m of motes){
      const y=760-((m.y+t*m.v)%820),x=m.x+13*Math.sin(m.x+t*.5);
      ctx.globalAlpha=.4+.29*Math.sin(m.x+t*1.85);
      if(m.x>560&&m.v>15)circle(x,y,m.s,'#96eff8',1.1);
      else box(x,y,m.s,m.s,m.y>640?'#ffb748':'#83ecfc');
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    for(let i=0;i<29;i++){
      const x=358+(i*113)%610,y=551+i*5%126;
      const a=Math.sin(i*35+t*2.1);
      if(a>.0)box(x,y,7+12*a,2,'#8cfdff4a');
    }
    ctx.imageSmoothingEnabled=false;
  }
  function tracking(str,x,y,step,size,color){
    for(const ch of str){text(ch,x,y,size,color,'center',true,3);x+=step}
  }
  function keycap(k,x,y,w=30){
    box(x+1,y+1,w,23,'#051623bb');box(x,y,w,24,'#ceeff4af');box(x+1,y+1,w-2,21,'#092237ed');
    text(k,x+w/2,y+11,14,C.white,'center');
  }
  function row(ui,i,x,y,w,label,action,desc=''){
    const selected=i===ui.sel;
    if(selected){
      shade(x-16,y-23,w+33,46,'#146372a3','#0b4d6000');
      const px=x+13+Math.round(Math.sin(ui.time*4)*3);
      mailIcon(px,y,2,C.gold,'#102738');
      box(px-22,y-4,8,2,C.gold);box(px-25,y+1,11,2,C.gold);
    }
    text(label,x+(selected?48:42),y,24,selected?C.gold:'#e0eef0','left',true,4);
    if(desc)text(desc,x+174,y+1,16,C.aqua,'left',false,4);
    ui.buttons.push({x:x-16,y:y-23,w:w+33,h:46,action});
  }
  function footer(ui,back=false){
    const x=back?380:67;
    keycap('↑',x,652,25);keycap('↓',x+30,652,25);text('이동',x+66,664,16,'#d1e7ee','left',false,3);
    keycap('Enter',x+127,652,54);text('선택',x+192,664,16,'#d1e7ee','left',false,3);
    if(back){keycap('Esc',x+258,652,44);text('돌아가기',x+314,664,16,'#d1e7ee','left',false,3)}
  }
  function icon(x,y,f,on,hover){
    const c=hover?C.gold:'#e3f6ed';
    ctx.save();ctx.translate(x,y);
    box(-19,-18,38,36,'#0019338c');
    if(hover)glow(0,0,30,'#55ead8',.36);
    if(f){
      for(let i=0;i<4;i++){
        box(-11,-10,9,3,c);box(-11,-10,3,8,c);ctx.rotate(Math.PI/2);
      }
    }else{
      box(-12,-4,4,8,c);box(-8,-6,3,12,c);box(-5,-9,3,18,c);
      if(on){circle(-3,0,8,c,2,-.86,.86);circle(-3,0,13,c,2,-.86,.86)}
      else{line(2,-4,10,4,c,2);line(10,-4,2,4,c,2)}
    }
    ctx.restore();
  }
  function title(u){
    ocean(u.time);
    const x=77,y=177;
    logo(x,y,5);
    const ink='#82e5e6';
    const m=x+218;
    line(x,y+120,x+55,y+120,ink);diamond(x+58,y+120,4,ink);
    tracking('ABYSSAL POST',m-121,y+120,22,19,ink);
    diamond(x+365,y+120,4,ink);line(x+368,y+120,x+423,y+120,ink);
    const opts=[];
    if(u.saved)opts.push(['이어하기','resume',u.saved.i===24?'최종 발송':u.saved.pending?'도착 편지':pad(Math.floor(u.saved.i/6)+1)+' - '+pad(u.saved.i%6+1)]);
    opts.push(['새 게임','new'],['조작법','help'],['환경 설정','settings']);
    if(u.archive.length)opts.push(['배달 기록','archive']);
    const dy=opts.length>4?48:55;
    opts.forEach(([s,a,d],i)=>row(u,i,85,(opts.length>4?369:388)+dy*i,258,s,a,d));
    footer(u);
    const over=iconAt(u.mouse);
    icon(1172,47,false,!u.settings.muted,over==='mute');
    icon(1228,47,true,true,over==='full');
    if(over)text(over==='mute'?'음소거  M':'전체 화면  F',1243,86,16,C.white,'right',false,4);
    if(u.storageError)text('저장소를 사용할 수 없어 이번 실행 중에만 기록됩니다.',68,622,16,C.red,'left',false,3);
  }
  function iconAt(m){
    if(m.y>24&&m.y<69){
      if(Math.abs(m.x-1172)<24)return 'mute';
      if(Math.abs(m.x-1228)<24)return 'full';
    }
    return '';
  }
  function pane(x,y,w,h){
    box(x-4,y+5,w+8,h+3,'#000b18ab');
    box(x,y,w,h,'#061a30f8');
    ctx.strokeStyle='#366775';ctx.lineWidth=2;ctx.strokeRect(x+2,y+2,w-4,h-4);
    for(const i of [x+2,x+w-2])for(const j of [y+2,y+h-2])diamond(i,j,5,C.gold);
  }
  function subhead(a,b,y=138){
    text(a,640,y,32,C.white,'center',true);
    if(b)text(b,640,y+48,18,C.aqua,'center');
  }
  function overlay(u){
    if(u.back==='pause'||u.mode==='pause')Draw.world(u.b,u.settings,u.b.wall);
    else ocean(u.time);
    box(0,0,1280,720,'#010b1dbb');
    pane(250,72,780,556);
    const m=u.mode;
    if(m==='help'){
      subhead('조작법','마우스로 조준하며 이동할 수 있습니다.',118);
      const entries=[
        ['W A S D','이동','커서와 독립된 8방향 이동'],
        ['좌클릭','작살','길게 눌러 연사  ·  네 번째 탄은 관통'],
        ['우클릭','패링','탄이나 돌진이 닿기 직전에 눌러 편지 획득'],
        ['Space','회피','이동 방향으로 돌진  ·  저스트 회피 시 강화'],
        ['E','발송','커서에 편지 투하  ·  8초마다 한 통 충전'],
        ['Esc','일시정지','현재 임무와 장착한 우표 확인'],
        ['F  /  M','화면 · 소리','전체 화면 전환  /  음소거']
      ];
      entries.forEach(([key,s,desc],i)=>{
        const y=225+41*i;
        text(key,316,y,19,C.gold,'left',true);
        text(s,435,y,19,C.white,'left',true);
        text(desc,576,y,17,'#c5dce5');
      });
      text('회피나 패링으로 연사의 빈틈을 줄일 수 있습니다.',640,525,17,C.aqua,'center');
      row(u,0,557,577,185,'돌아가기','back');
    }else if(m==='settings'){
      subhead('환경 설정','←  →    값 조절      /      항목을 클릭해도 변경할 수 있습니다.',122);
      const a=u.settings;
      const fields=[['배경 음악','music',a.music*10+'%'],['효과음','fx',a.fx*10+'%'],['카메라 흔들림','shake',a.shake?'켜기':'끄기'],['화면 섬광','flash',a.flash?'켜기':'끄기'],['항해 보조','assist',a.assist?'켜기':'끄기'],['음소거','muted',a.muted?'켜기':'끄기']];
      fields.forEach(([str,key,v],i)=>{
        const y=229+i*46;
        row(u,i,404,y,471,str,'option:'+key);
        text('‹   '+v+'   ›',810,y,21,i===u.sel?C.gold:C.aqua,'center',true);
      });
      text('항해 보조는 다음 출항부터 체력과 공격력을 높입니다.',640,515,17,C.grey,'center');
      row(u,6,557,570,196,'돌아가기','back');
    }else if(m==='pause'){
      const b=u.b;
      subhead('일시 정지',b.name+'     /     '+Post.goals[b.mode][1]);
      const owned=Post.perks.filter(v=>u.run.perks[v[2]]).map(v=>v[0]+' ×'+u.run.perks[v[2]]);
      text(owned.slice(0,5).join('   ')||'장착한 우표 없음',640,230,16,C.gold,'center');
      text(owned.slice(5).join('   '),640,257,16,C.gold,'center');
      [['계속하기','back'],['조작법','help'],['환경 설정','settings'],['다시 도전','retry'],['제목 화면','title']].forEach(([l,a],i)=>row(u,i,500,317+i*53,265,l,a));
      text('제목 화면으로 돌아가면 이번 임무의 시작 지점에 저장됩니다.',640,584,16,C.grey,'center');
    }else if(m==='archive'){
      subhead('배달 기록','읽은 결말을 다시 펼칠 수 있습니다.');
      Post.endings.forEach(([no,s],i)=>row(u,i,396,278+i*70,514,no+'    '+(u.archive.includes(i)?s:'봉인된 편지'),u.archive.includes(i)?'read:'+i:'locked'));
      row(u,3,558,549,181,'돌아가기','back');
    }else if(m==='confirm'){
      subhead('새 게임','기존 여정을 덮어씁니다. 읽은 결말은 남아 있습니다.',215);
      row(u,0,497,350,308,'돌아가기','back');
      row(u,1,497,414,308,'처음부터 시작','start');
    }
    footer(u,true);
  }
  function presentation(u){
    const b=u.b,r=u.run,age=u.age,m=u.mode;
    if(m==='opening'){
      const t=age;
      ocean(u.time);box(0,0,1280,720,'#021225d9');
      ctx.save();ctx.globalAlpha=clamp(t*2.5,0,1);
      glow(640,258,137,C.gold,.22);
      mailIcon(640,249+Math.sin(t*2)*6,6,C.white);
      text('내일 도착할 우편이 하루 일찍 왔다.',640,367,27,C.white,'center',true);
      ctx.globalAlpha=clamp((t-1.35)*1.7,0,1);
      text('사망 신고서     /     수취인  나     /     사망자  나',640,433,22,C.gold,'center');
      ctx.restore();
      text('Enter   건너뛰기',1216,661,17,C.aqua,'right');
      return;
    }
    if(m==='twist'){
      const t=age;
      const roll=clamp((t-.85)/1.6,0,1);
      ctx.save();
      ctx.translate(640,360);ctx.rotate(Math.PI*roll*roll*(3-2*roll));ctx.translate(-640,-360);
      box(-720,-1280,2600,3200,C.ink);
      if(t<2.6)SeaWorld.draw(ctx,1,5,12+t,1);
      ctx.restore();
      if(t>2.65)SeaWorld.draw(ctx,2,0,t,0);
      box(0,0,1280,720,t<2.65?'#010719be':'#010719cc');
      for(let i=0;i<5;i++){
        ctx.globalAlpha=clamp((t-[0,.75,2.64,4.8,6.9][i])*2,0,1);
        if(i<2&&t<2.62)text(Post.twist[i],640,309+i*82,i?39:23,i?C.gold:C.white,'center',true);
        if(i>=2&&t>=2.62)text(Post.twist[i],640,253+(i-2)*83,i===3?29:22,i===3?C.gold:C.white,'center',i===3);
      }
      ctx.globalAlpha=1;
      if(t>7.5)row(u,0,472,555,390,'E   원본 배달 시작','depart');
      return;
    }
    if(m==='ending'){
      const [no,str,,a,b,c]=Post.endings[u.ending];
      ocean(u.time);box(0,0,1280,720,['#0b173e9b','#f69b4624','#27ffdf33'][u.ending]);
      shade(0,0,880,720,'#001123eb','#00112300');
      text('E N D    /    '+no,84,163,19,C.gold,'left',true);
      text(str,82,231,39,C.white,'left',true,5);
      for(const [i,s] of [a,b,c].entries()){
        ctx.globalAlpha=clamp((age-.48-i*.84)*1.65,0,1);
        text(s,84,321+52*i,19,C.white,'left',false,5);
      }
      ctx.globalAlpha=1;
      if(age>2.5)row(u,0,89,560,265,u.reading?'배달 기록':'제목 화면',u.reading?'archive':'title');
      return;
    }
    if(b)Draw.world(b,u.settings,b.wall);
    else ocean(u.time);
    box(0,0,1280,720,'#010d20b9');
    if(m==='gift'){
      subhead('기념 우표','한 장을 선택하세요. 장착한 우표는 마지막 항로까지 유지됩니다.',128);
      for(let i=0;i<u.options.length;i++){
        const [name,desc,id]=u.options[i],y=266+i*112;
        pane(239,y-45,802,94);
        row(u,i,267,y,718,name,'gift:'+id);
        text(desc,535,y,18,i===u.sel?C.white:'#a4bbc6');
      }
      footer(u);
    }else if(m==='choice'){
      pane(216,68,848,570);
      subhead('오늘의 수신인을 지정하세요','원본 배달   '+r.saved+'통     ·     패링   '+r.parries+'회     ·     항해   '+timecode(r.time));
      for(let i=0;i<3;i++){
        const locked=i===2&&r.saved<Post.secret;
        row(u,i,365,284+i*86,571,locked?'봉인됨     /     원본 배달 '+Post.secret+'통 필요':Post.endings[i][2],locked?'locked':'end:'+i);
      }
      text('수신인을 바꾸려면 제목 화면에서 이어하기를 선택하세요.',640,558,17,C.aqua,'center');
    }else{
      pane(240,76,800,560);
      const win=m==='receipt',room=Post.room(win?r.i-1:r.i);
      const title=win?room.name+'   ·   배달 완료':'잠수복 파손';
      subhead(title,'제 '+(room.zone+1)+'구역    /    '+Post.zones[room.zone],144);
      mailIcon(640,266,3.5,win?C.gold:C.red);
      text(win?room.letter:'우편물은 출발지로 돌아갔습니다.',640,338,21,C.white,'center',true);
      if(win){
        const next=r.i<24?Post.room(r.i):null;
        text(next?'다음 항로     '+next.name+'     /     '+Post.goals[next.mode][0]:'수신인 미지정   ·   마지막 편지 한 통',640,416,18,C.aqua,'center');
        const option=Post.gifts.includes(room.i)?'우표 선택':next?'다음 항로':'최종 발송';
        row(u,0,538,513,229,option,'accept');
        text(u.storageError?'기록을 저장할 수 없습니다':'항로 자동 저장 완료',640,580,16,C.grey,'center');
      }else{
        row(u,0,486,432,317,'다시 도전','retry');
        row(u,1,486,486,317,'항해 보조로 재도전','assisted');
        row(u,2,486,540,317,'제목 화면','title');
      }
    }
  }
  function draw(u){
    u.buttons.length=0;
    if(u.mode==='title')title(u);
    else if(['help','settings','pause','archive','confirm'].includes(u.mode))overlay(u);
    else presentation(u);
    if(u.mouse.active){
      const {x,y}=u.mouse;
      ctx.save();ctx.translate(Math.round(x),Math.round(y));
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(15,13);ctx.lineTo(8,13);ctx.lineTo(5,18);
      ctx.closePath();ctx.lineWidth=2;ctx.strokeStyle=C.ink;ctx.stroke();ctx.fillStyle=C.white;ctx.fill();ctx.restore();
    }
  }
  return {draw,iconAt};
})();
