import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-art';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8809;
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
  await sleep(700);
  out.checks.fruitHasArt = await c.eval('document.querySelector(\'[data-section="school"]\').classList.contains("has-art")');
  out.checks.fruitImg = await c.eval(`(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('ERR');i.src='art/school.jpg';}))()`, true);
  out.checks.cardBox = await c.eval("(()=>{const b=document.querySelector('[data-section=\"school\"]').getBoundingClientRect();return Math.round(b.width)+'x'+Math.round(b.height);})()");
  // visible source rect of the card background, as a fraction of the image
  out.checks.crop = await c.eval(`(()=>{
    const el=document.querySelector('[data-section="school"]');
    const b=el.getBoundingClientRect();
    const imgW=900,imgH=507;
    const scale=Math.max(b.width/imgW,b.height/imgH);
    const drawW=imgW*scale, drawH=imgH*scale;
    const x0=(drawW-b.width)/2, y0=(drawH-b.height)/2;
    return {keepX:[+(x0/drawW*100).toFixed(1),+((x0+b.width)/drawW*100).toFixed(1)],keepY:[+(y0/drawH*100).toFixed(1),+((y0+b.height)/drawH*100).toFixed(1)]};
  })()`);
  await c.shot(`${SHOTS}/27-vote-school.png`);
  await c.eval("document.querySelector('[data-section=\"school\"]').scrollIntoView({block:'center'})");
  await sleep(300);
  await c.shot(`${SHOTS}/26-vote-school-crop.png`);

  await c.eval("document.querySelector('[data-section=\"school\"]').scrollIntoView({block:'center'})");
  await sleep(300);
  for (let i = 0; i < 3; i++) { await c.tap('[data-section="school"]'); await sleep(250); }
  out.checks.result = await c.text('#vote-result');
  await c.tap('#btn-vote-start');
  await sleep(700);
  out.checks.onSection = await c.visible('#scr-section');
  out.checks.sectionName = await c.text('#section-name');
  out.checks.nameHidden = await c.eval("document.getElementById('section-name').hidden");
  out.checks.hint = await c.text('#section-hint');
  await c.shot(`${SHOTS}/28-section-school.png`);
  out.logs = c.logs.slice(-6);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  if (c) { try { await c.shot(`${SHOTS}/99-error9.png`); } catch (e2) {} }
} finally { if (c) await c.close(); server.kill(); }
console.log(JSON.stringify(out, null, 1));
