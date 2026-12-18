import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-art';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8799;
const BASE = process.env.BASE || '';
const server = BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;
const out = { checks: {}, errors: [] };
let c;
try {
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد', 'محمود', 'سارة']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  await c.waitFor('document.querySelectorAll("#vote-grid .vote-card").length > 0');
  await sleep(600);
  out.checks.cards = await c.eval('document.querySelectorAll("#vote-grid .vote-card").length');
  out.checks.vegHasArt = await c.eval('document.querySelector(\'[data-section="veg"]\').classList.contains("has-art")');
  out.checks.vegBg = await c.eval('getComputedStyle(document.querySelector(\'[data-section="veg"]\')).backgroundImage.slice(0,90)');
  out.checks.vegName = await c.text('[data-section="veg"]');
  out.checks.imgLoaded = await c.eval(`(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('ERR');i.src='art/veg.jpg';}))()`, true);
  await c.shot(`${SHOTS}/01-vote.png`);

  // vote: everyone picks the veg shop
  for (let i = 0; i < 3; i++) { await c.tap('[data-section="veg"]'); await sleep(250); }
  out.checks.result = await c.text('#vote-result');
  await c.shot(`${SHOTS}/02-vote-result.png`);
  await c.tap('#btn-vote-start');
  await sleep(700);
  out.checks.onSection = await c.visible('#scr-section');
  out.checks.sectionArtClass = await c.eval("document.getElementById('section-art').className");
  out.checks.nameHidden = await c.eval("document.getElementById('section-name').hidden");
  out.checks.hint = await c.text('#section-hint');
  out.checks.artBox = await c.eval("(()=>{const b=document.getElementById('section-art').getBoundingClientRect();return b.width+'x'+b.height;})()");
  await c.shot(`${SHOTS}/03-section.png`);

  // a section with no art yet must still show its name
  await c.eval("S.place='street';renderSection();");
  await sleep(400);
  out.checks.plainNameShown = !(await c.eval("document.getElementById('section-name').hidden"));
  out.checks.plainName = await c.text('#section-name');
  out.checks.plainArtClass = await c.eval("document.getElementById('section-art').className");
  await c.shot(`${SHOTS}/04-section-noart.png`);
  out.logs = c.logs.slice(-8);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  if (c) { try { await c.shot(`${SHOTS}/99-error.png`); } catch (e2) {} }
} finally { if (c) await c.close(); server.kill(); }
console.log(JSON.stringify(out, null, 1));
