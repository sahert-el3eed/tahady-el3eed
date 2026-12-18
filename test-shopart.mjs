import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-shop';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8813;
const BASE = process.env.BASE || '';
const server = BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;
const out = { checks: {}, errors: [] };
let c;
const WORDS = ['زززز', 'قققق', 'ثثثث', 'ضضضض'];
let wg = 0;
const wrongKeys = async (n) => {
  for (let k = 0; k < n; k++) {
    await c.type('#inp-word', WORDS[wg % WORDS.length]); wg++;
    await c.eval("document.querySelector('#btn-guess-word').click()");
    await sleep(320);
  }
};
const toGuess = async () => {
  await c.tap('#btn-draw'); await sleep(150);
  await c.tap('#btn-finish'); await sleep(150);
  await c.tap('#btn-did-yes'); await sleep(150);
  await c.tap('#btn-next'); await sleep(400);
};
const clipShot = async (path, sel, scale = 4) => {
  const r = await c.eval(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};})()`);
  const res = await c.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.width, height: r.height, scale } });
  fs.writeFileSync(path, Buffer.from(res.data, 'base64'));
  return path;
};
try {
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد', 'محمود', 'سارة']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  await c.waitFor('document.querySelectorAll("#vote-grid .vote-card").length > 0');
  await sleep(500);
  for (let i = 0; i < 3; i++) await c.tap('#vote-grid .vote-card');
  await c.tap('#btn-vote-start');
  await c.tap('#btn-section-start');
  await c.eval("S.wallet={'أحمد':2000,'محمود':2000,'سارة':2000}; saveWallet();");
  await toGuess();
  await wrongKeys(4);
  await sleep(300);

  const ids = ['st-gold', 'st-black', 'st-cap', 'st-silver', 'st-neon', 'st-crown'];
  for (const id of ids) {
    const bought = await c.eval(`(()=>{const n=currentPlayer();const r=buyItem(n,'${id}');applyStatue(document.getElementById('statue-main'),n);return r;})()`);
    out.checks['buy-' + id] = bought;
    await sleep(350);
    out.checks[id] = await c.eval("(()=>{const h=document.querySelector('#statue-main .st-head-item');const b=h.getBoundingClientRect();const s=document.querySelector('#statue-main .st-stage').getBoundingClientRect();return {show:getComputedStyle(h).display,box:Math.round(b.width)+'x'+Math.round(b.height),top:Math.round(b.top-s.top),hatBg:getComputedStyle(document.getElementById('pc-hat')).backgroundImage.slice(0,60)};})()");
    await c.shot(`${SHOTS}/full-${id}.png`);
    await clipShot(`${SHOTS}/zoom-${id}.png`, '.stage', 4);
  }
  // reveal still works with a bought hat: 0 wrongs = empty, 1 wrong = hat
  await c.eval("(()=>{const n=currentPlayer();S.shop[n]={owned:['st-gold'],statue:'st-gold',look:null};saveShop();document.querySelectorAll('#statue-main .piece').forEach(p=>p.classList.remove('on'));applyStatue(document.getElementById('statue-main'),n);return 1;})()");
  await sleep(200);
  out.checks.reveal0 = await c.eval("getComputedStyle(document.querySelector('#statue-main .st-head-item')).display");
  await c.eval("document.querySelector('#statue-main .st-p-hat').classList.add('on')");
  await sleep(200);
  out.checks.reveal1 = await c.eval("getComputedStyle(document.querySelector('#statue-main .st-head-item')).display");
  await clipShot(`${SHOTS}/zoom-reveal1.png`, '.stage', 4);
  // shop grid with the new art
  await c.eval("document.querySelector('#btn-guess-next').click()");
  await sleep(400);
  await c.tap('#btn-wallet');
  await sleep(600);
  out.checks.shopImgs = await c.eval("(()=>{const a=[...document.querySelectorAll('.shop-card .s-img')];return {n:a.length,loaded:a.filter(i=>i.complete&&i.naturalWidth>0).length};})()");
  await c.shot(`${SHOTS}/shop-grid.png`);
} catch (e) {
  out.errors.push(String(e));
  if (c) { try { await c.shot(`${SHOTS}/99-error.png`); } catch (e2) {} }
} finally {
  server.kill();
  if (c) { try { await c.close(); } catch (e) {} }
  fs.writeFileSync(`${SHOTS}/result.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}
