import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-cowboy';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8812;
const BASE = process.env.BASE || '';
const server = BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;
const out = { checks: {}, shots: [], errors: [] };
let c;
const clipShot = async (path) => {
  const b = await c.eval("(()=>{const s=document.querySelector('#statue-main .st-stage').getBoundingClientRect();return JSON.stringify({x:s.x-16,y:s.y-16,w:s.width+32,h:s.height+32});})()");
  const o = JSON.parse(b);
  const r = await c.send('Page.captureScreenshot', { format: 'png', clip: { x: o.x, y: o.y, width: o.w, height: o.h, scale: 3 } });
  fs.writeFileSync(path, Buffer.from(r.data, 'base64'));
  out.shots.push(path);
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
  await c.tap('#btn-draw'); await sleep(150);
  await c.tap('#btn-finish'); await sleep(150);
  await c.tap('#btn-did-yes'); await sleep(150);
  await c.tap('#btn-next'); await sleep(400);
  out.checks.guessShown = await c.visible('#scr-guess');
  await c.eval("document.querySelectorAll('#statue-main .piece').forEach(p=>p.classList.add('on'))");
  const who = await c.eval("S.players[S.turn]");
  out.who = who;
  const list = [null, 'st-gold', 'st-black', 'st-cap', 'st-crown', 'st-silver', 'st-neon'];
  for (const id of list) {
    await c.eval(`(()=>{S.shop[${JSON.stringify(who)}]={owned:${id ? `[${JSON.stringify(id)}]` : '[]'},statue:${id ? JSON.stringify(id) : 'null'},look:null};applyStatue(document.getElementById('statue-main'),${JSON.stringify(who)});return 1;})()`);
    await sleep(250);
    await clipShot(`${SHOTS}/cos-${id || 'plain'}.png`);
  }
  out.logs = c.logs.slice(-6);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
} finally { if (c) await c.close(); server.kill(); }
console.log(JSON.stringify(out, null, 1));
