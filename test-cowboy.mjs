import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-cowboy';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8811;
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
  await c.eval("S.wallet={'أحمد':500,'محمود':500,'سارة':500}; saveWallet();");

  // ---- phase 1: nothing bought
  await toGuess();
  out.checks.guessShown = await c.visible('#scr-guess');
  out.checks.sprite = await c.eval(`(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('ERR');i.src='art/cowboy.png';}))()`, true);
  out.checks.stageBox = await c.eval("(()=>{const b=document.querySelector('#statue-main .st-stage').getBoundingClientRect();return Math.round(b.width)+'x'+Math.round(b.height);})()");
  out.checks.piecesOn = await c.eval("document.querySelectorAll('#statue-main .piece.on').length");
  out.checks.inputOnScreen = await c.eval("(()=>{const b=document.getElementById('inp-word').getBoundingClientRect();return b.top>=0 && b.bottom<=innerHeight;})()");
  out.checks.pageScrolls = await c.eval("document.querySelector('#scr-guess .scroll').scrollHeight > document.querySelector('#scr-guess .scroll').clientHeight");
  await c.shot(`${SHOTS}/40-statue-empty.png`);
  await wrongKeys(2);
  out.checks.after2 = await c.eval("document.querySelectorAll('#statue-main .piece.on').length");
  await c.shot(`${SHOTS}/41-statue-half.png`);
  await wrongKeys(2);
  out.checks.after4 = await c.eval("document.querySelectorAll('#statue-main .piece.on').length");
  await sleep(300);
  await c.shot(`${SHOTS}/42-statue-plain.png`);

  // ---- shop: buy the gold hat
  await c.eval("document.querySelector('#btn-guess-next').click()");
  await sleep(400);
  out.checks.onTurn = await c.visible('#scr-turn');
  await c.tap('#btn-wallet');
  await sleep(400);
  out.checks.shopShown = await c.visible('#scr-shop');
  out.checks.shopCards = await c.eval('document.querySelectorAll(".shop-card").length');
  out.checks.shopMiniBox = await c.eval("(()=>{const b=document.querySelector('.shop-card .st-stage').getBoundingClientRect();return Math.round(b.width)+'x'+Math.round(b.height);})()");
  await c.shot(`${SHOTS}/43-shop.png`);
  await c.eval("document.querySelector('[data-item=\"st-gold\"]').click()");
  await sleep(400);
  out.checks.equipped = await c.eval("JSON.stringify(S.shop[S.shopSel])");
  await c.shot(`${SHOTS}/44-shop-gold.png`);
  await c.eval("document.querySelector('#btn-shop-back').click()");
  await sleep(400);
  // same hat on every player, so whichever turn is up wears it
  await c.eval("S.players.forEach(function(n){S.shop[n]={owned:['st-gold'],statue:'st-gold',look:null};}); saveShop();");

  // ---- phase 2: with the bought hat
  await toGuess();
  await wrongKeys(4);
  out.checks.after4gold = await c.eval("document.querySelectorAll('#statue-main .piece.on').length");
  out.checks.hasHead = await c.eval("document.getElementById('statue-main').classList.contains('has-head')");
  out.checks.headItemBg = await c.eval("document.querySelector('#statue-main .st-head-item').style.backgroundImage");
  await sleep(300);
  await c.shot(`${SHOTS}/45-statue-gold.png`);
  out.logs = c.logs.slice(-8);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  if (c) { try { await c.shot(`${SHOTS}/99-error.png`); } catch (e2) {} }
} finally { if (c) await c.close(); server.kill(); }
console.log(JSON.stringify(out, null, 1));
