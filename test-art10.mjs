import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-art';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8810;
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
  await sleep(900);
  out.checks.cardCount = await c.eval('document.querySelectorAll("#vote-grid .vote-card").length');
  out.checks.artCards = await c.eval('document.querySelectorAll("#vote-grid .vote-card.has-art").length');
  out.checks.cyberHasArt = await c.eval('document.querySelector(\'[data-section="cyber"]\').classList.contains("has-art")');
  out.checks.cyberImg = await c.eval(`(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('ERR');i.src='art/cyber.jpg';}))()`, true);
  out.checks.cardBox = await c.eval("(()=>{const b=document.querySelector('[data-section=\"cyber\"]').getBoundingClientRect();return Math.round(b.width)+'x'+Math.round(b.height);})()");
  out.checks.crop = await c.eval(`(()=>{
    const el=document.querySelector('[data-section="cyber"]');
    const b=el.getBoundingClientRect();
    const imgW=900,imgH=506;
    const scale=Math.max(b.width/imgW,b.height/imgH);
    const drawW=imgW*scale, drawH=imgH*scale;
    const x0=(drawW-b.width)/2, y0=(drawH-b.height)/2;
    return {keepX:[+(x0/drawW*100).toFixed(1),+((x0+b.width)/drawW*100).toFixed(1)],keepY:[+(y0/drawH*100).toFixed(1),+((y0+b.height)/drawH*100).toFixed(1)]};
  })()`);

  // one tall frame with every tile together
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1180, deviceScaleFactor: 2, mobile: true });
  await sleep(500);
  await c.shot(`${SHOTS}/31-vote-all.png`);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(400);

  await c.eval("document.querySelector('[data-section=\"cyber\"]').scrollIntoView({block:'center'})");
  await sleep(300);
  await c.shot(`${SHOTS}/29-vote-cyber-crop.png`);

  await c.eval("document.querySelector('[data-section=\"cyber\"]').scrollIntoView({block:'center'})");
  await sleep(300);
  for (let i = 0; i < 3; i++) { await c.tap('[data-section="cyber"]'); await sleep(250); }
  out.checks.result = await c.text('#vote-result');
  await c.tap('#btn-vote-start');
  await sleep(700);
  out.checks.onSection = await c.visible('#scr-section');
  out.checks.nameHidden = await c.eval("document.getElementById('section-name').hidden");
  out.checks.hint = await c.text('#section-hint');
  await c.shot(`${SHOTS}/30-section-cyber.png`);
  out.logs = c.logs.slice(-6);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  if (c) { try { await c.shot(`${SHOTS}/99-error10.png`); } catch (e2) {} }
} finally { if (c) await c.close(); server.kill(); }
console.log(JSON.stringify(out, null, 1));
