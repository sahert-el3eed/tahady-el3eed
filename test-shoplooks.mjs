import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-look';
const PORT = 8819;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(700);
const ROOT = `http://127.0.0.1:${PORT}`;
let c; const out = {};
try {
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد', 'محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  await c.waitFor('document.querySelectorAll("#vote-grid .vote-card").length > 0');
  await sleep(400);
  for (let i = 0; i < 2; i++) await c.tap('#vote-grid .vote-card');
  await c.tap('#btn-vote-start'); await c.tap('#btn-section-start');
  await c.eval("S.wallet={'أحمد':3000,'محمود':3000}; saveWallet(); show('scr-shop'); renderShop();");
  await sleep(800);
  // scroll the shop list to the look section
  out.scroll = await c.eval(`(()=>{const p=document.querySelector('#scr-shop .pad.scroll')||document.querySelector('#scr-shop .scroll');if(!p)return 'nopad';const g=[...document.querySelectorAll('#scr-shop h2, #scr-shop .shop-group')];p.scrollTop=p.scrollHeight;return {h:p.scrollHeight,top:p.scrollTop};})()`);
  await sleep(400);
  out.cards = await c.eval(`(()=>[...document.querySelectorAll('.shop-card')].filter(x=>x.dataset.item.startsWith('lk-')).map(x=>{const i=x.querySelector('.s-img');return {id:x.dataset.item,img:i?(i.complete&&i.naturalWidth>0?i.naturalWidth+'x'+i.naturalHeight:'missing'):'none',art:x.querySelector('.s-art').className};}))()`);
  await c.shot(`${SHOTS}/shop-looks.png`);
  await c.eval(`(()=>{const p=document.querySelector('#scr-shop .pad.scroll')||document.querySelector('#scr-shop .scroll');p.scrollTop=Math.max(0,p.scrollHeight-900);return p.scrollTop;})()`);
  await sleep(300);
  await c.shot(`${SHOTS}/shop-looks2.png`);
  out.chips = await c.eval(`(()=>[...document.querySelectorAll('.shop-chip')].map(x=>{const i=x.querySelector('img');return {t:x.innerText.trim(),img:i?(i.complete&&i.naturalWidth>0?'ok':'missing'):'none'};}))()`);
  out.logs = c.logs.slice(-5);
} catch (e) { out.errors = [String(e)]; if (c) { try { await c.shot(`${SHOTS}/99-error3.png`); } catch (e2) {} } }
finally { if (c) await c.close(); server.kill(); fs.writeFileSync(SHOTS + '/result3.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); }
