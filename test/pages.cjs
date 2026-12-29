// Run after "node tools/pages.mjs". With no URL, use a disposable local
// server mounted at the same subpath as the public Pages site.
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const http = require('node:http');
const {once} = require('node:events');
const root = path.resolve(__dirname, '../dist/pages');
const files = ['index.html', ...['src','assets'].flatMap(dir =>
  fs.readdirSync(path.join(root,dir)).map(name => dir+'/'+name))];
const types = {html:'text/html', js:'text/javascript', png:'image/png',
  woff2:'font/woff2', mp3:'audio/mpeg', txt:'text/plain'};
async function verify(base) {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME||undefined});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    const errors = [], loaded = new Set();
    page.on('pageerror',e => errors.push(e.message));
    page.on('response',res => {
      if (!res.url().startsWith(base)) return;
      if (res.status()>=400) errors.push(res.status()+' '+res.url());
      if (res.ok()) loaded.add(res.url().slice(base.length));
    });
    const response = await page.goto(base, {waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);
    assert.equal(page.url(),base);
    const scene = name => page.waitForSelector('canvas[data-scene="'+name+'"]',{timeout:30000});
    await scene('title');
    await page.keyboard.press('Enter');
    await scene('opening');
    await page.keyboard.press('Enter');
    await scene('play');
    await page.mouse.move(960,310);
    await page.mouse.down();
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyD');
    await page.mouse.up();
    await page.keyboard.press('Space');
    await page.waitForTimeout(320);
    await page.keyboard.press('Escape');
    await scene('pause');
    await page.keyboard.press('Enter');
    await scene('play');
    const info = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        art: document.getElementById('art').naturalWidth,
        fonts: Array.from(document.fonts, font=>font.status),
        saved: JSON.parse(localStorage.getItem('abyssal.post.1')).saved.i
      };
    });
    assert(info.art>0);
    assert.deepEqual(info.fonts,['loaded','loaded']);
    assert.equal(info.saved,0);
    for (const file of files) {
      if (file.startsWith('src/') || /\.(woff2|png)$/.test(file)) assert(loaded.has(file),file);
      // Fetch inside Chromium so the same DNS and proxy settings apply as in play.
      const local = fs.readFileSync(path.join(root,file));
      const digest = await page.evaluate(async file => {
        const response = await fetch(file);
        if (!response.ok) throw new Error(file+' HTTP '+response.status);
        const bytes = await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
        return Array.from(new Uint8Array(bytes), b=>b.toString(16).padStart(2,'0')).join('');
      },file);
      assert.equal(digest,createHash('sha256').update(local).digest('hex'),file+' bytes');
      if (file.endsWith('.mp3')) {
        const duration = await page.evaluate(async file => {
          const audio = new Audio();
          await new Promise((resolve,reject) => {
            audio.onloadeddata=resolve;
            audio.onerror=()=>reject(new Error(file+' audio decode failed'));
            audio.src=file;
          });
          return audio.duration;
        },file);
        assert(Math.abs(duration-48)<.2,file);
      }
    }
    assert.deepEqual(errors,[]);
    console.log(base,info,files.length+' matching files, 3 playable tracks, title → play → pause → play OK');
  } finally { await browser.close(); }
}
(async()=>{
  if (process.argv[2]) return verify(process.argv[2]);
  const server = http.createServer((req,res)=>{
    const file = req.url.slice('/abyssal-post/'.length)||'index.html';
    if (!req.url.startsWith('/abyssal-post/')||!files.includes(file)) return res.writeHead(404).end();
    res.setHeader('Content-Type', types[file.split('.').pop()]);
    fs.createReadStream(path.join(root,file)).pipe(res);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  try { await verify('http://127.0.0.1:'+server.address().port+'/abyssal-post/'); }
  finally { server.close(); }
})().catch(err=>{console.error(err); process.exitCode=1;});
