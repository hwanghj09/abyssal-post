'use strict';
// Offline browser smoke test. Network routing serves the built artifact in
// memory and records ANY attempt to load an external asset.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'dist','AbyssalPost.html'),'utf8');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||undefined});
  const errors=[],outbound=[];
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}});
    p.setDefaultTimeout(10000);
    p.on('pageerror',e=>{errors.push(e);console.error(e)});
    await p.route('**/*',r=>{
      const url=r.request().url();
      if(url==='http://localhost:3210/game')return r.fulfill({contentType:'text/html',body:html});
      outbound.push(url.slice(0,64));return r.abort();
    });
    const shot=async n=>{
      if(process.env.CAPTURES)await p.screenshot({path:path.join(process.env.CAPTURES,n+'.png')});
    };
    const scene=async name=>{
      await p.waitForSelector('[data-scene="'+name+'"]');
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
    };
    const key=k=>p.keyboard.press(k);
    const storage=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('abyssal.post.1')));
    async function load(i,pending='',saved=90){
      await p.evaluate(({i,pending,saved})=>localStorage.setItem('abyssal.post.1',JSON.stringify({
        archive:[],saved:{i,perks:{},kills:15,parries:19,saved,time:1918.5,pending}
      })),{i,pending,saved});
      await p.reload();await scene('title');await key('Enter');
    }
    await p.goto('http://localhost:3210/game');
    await scene('title');await shot('mainmenu');
    assert(await p.evaluate(()=>document.fonts.check('bold 24px Post')&&document.getElementById('art').naturalWidth>0));
    await p.setViewportSize({width:1100,height:780});
    const rect=await p.locator('canvas').boundingBox();
    assert(Math.abs(rect.width/rect.height-16/9)<.001);
    await p.mouse.click(rect.x+rect.width*.13,rect.y+rect.height*444/720);
    await scene('help');await key('Escape');await scene('title');await key('ArrowDown');await key('Enter');
    await scene('settings');await key('ArrowLeft');assert.equal((await storage()).settings.music,4);
    await key('Escape');await scene('title');await p.setViewportSize({width:1280,height:720});
    await key('ArrowDown');await key('Enter');await scene('opening');await key('Enter');await scene('play');
    await p.mouse.move(965,279);await p.mouse.down();await p.keyboard.down('KeyD');await p.waitForTimeout(380);
    await key('Space');await p.keyboard.up('KeyD');await p.mouse.up();await p.waitForTimeout(280);
    await p.mouse.click(845,430,{button:'right'});await key('KeyE');await p.waitForTimeout(235);
    await key('Escape');await scene('pause');await key('Enter');await scene('play');
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await scene('pause');
    await key('ArrowUp');await key('Enter');await scene('title');await shot('resume');
    assert.equal((await storage()).saved.i,0);
    await key('ArrowDown');await key('Enter');await scene('confirm');await key('Escape');await scene('title');
    await key('ArrowUp');await key('Enter');await scene('play');
    console.log('Menu, 16:9 scaling, gameplay, autosave, pause, resume OK');
    await load(12,'receipt');await scene('receipt');await shot('receipt');await key('Enter');
    await scene('gift');await shot('gift');
    const offers=(await storage()).saved.choices;
    assert.equal(offers.length,3);
    await p.reload();await scene('title');await key('Enter');await scene('gift');
    assert.deepEqual((await storage()).saved.choices,offers);
    await key('Enter');await scene('twist');await p.waitForTimeout(8060);await shot('twist');await key('KeyE');await scene('play');
    assert.equal((await storage()).saved.perks[offers[0]],1);
    console.log('Gift persistence and midpoint reversal OK');
    await load(24,'choice',12);await scene('choice');await key('ArrowUp');await key('Enter');await scene('choice');
    assert.deepEqual((await storage()).archive,[]);
    await load(24,'choice');await scene('choice');await shot('choice');
    for(let i=0;i<3;i++){
      if(i>0){await key('Enter');await scene('choice')}
      for(let j=0;j<i;j++)await key('ArrowDown');
      await key('Enter');await scene('ending');await key('Escape');await scene('title');
    }
    assert.deepEqual((await storage()).archive,[0,1,2]);
    await key('ArrowUp');await key('Enter');await scene('archive');await shot('archive');
    await key('Enter');await scene('ending');await p.waitForTimeout(2730);await shot('letter');await key('Enter');await scene('archive');
    assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
    console.log('Locked branch, 3 endings, archive and offline asset audit OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
