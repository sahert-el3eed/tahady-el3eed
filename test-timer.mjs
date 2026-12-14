import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady';
const SHOTS = DIR + '/shots';
const PORT = 8782;
const BASE = process.env.BASE || '';
const server = BASE ? { kill(){} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;

const out = { checks: {}, errors: [] };
let c;
try {
  c = await launch();
  const url = `${ROOT}/index.html`;
  await c.navigate(url);
  await c.eval('localStorage.clear()');
  // seed a session whose next physical draw is the 60-second squat hold
  await c.eval(`localStorage.setItem('tahady-el3eed-v1', JSON.stringify({players:['أحمد','سارة'],turn:0,history:[],queues:{physical:[7],performance:[],dare:[]},lastUsed:{physical:null,performance:null,dare:null}}))`);
  await c.navigate(url);
  out.checks.resumed = await c.text('#turn-name');

  await c.eval('Math.random = () => 0.3'); // forces the physical pool
  await c.tap('#btn-draw');
  await sleep(200);
  out.checks.text = await c.text('#ch-text');
  out.checks.badge = await c.text('#ch-badge');
  out.checks.startDigits = await c.text('#timer-digits');
  out.checks.finishClsIdle = await c.eval('document.getElementById("btn-finish").className');

  await c.tap('#btn-main');
  await sleep(2200);
  const running = await c.text('#timer-digits');
  const stateRunning = await c.text('#timer-state');
  await c.tap('#btn-pause');
  await sleep(600);
  const paused1 = await c.text('#timer-digits');
  await sleep(1200);
  const paused2 = await c.text('#timer-digits');
  await c.shot(`${SHOTS}/09-timer-running.png`);
  await c.tap('#btn-main'); // resume
  await sleep(1300);
  const resumed = await c.text('#timer-digits');
  out.checks.running = running;
  out.checks.stateRunning = stateRunning;
  out.checks.pausedHeld = paused1 === paused2;
  out.checks.resumedMoved = resumed !== paused1;

  // let the countdown reach zero
  const t0 = Date.now();
  let finalDigits = '';
  while (Date.now() - t0 < 70000) {
    finalDigits = await c.text('#timer-digits');
    if (finalDigits === '0:00') break;
    await sleep(1000);
  }
  await sleep(400);
  out.checks.finalDigits = finalDigits;
  out.checks.elapsedSec = Math.round((Date.now() - t0) / 1000);
  out.checks.finishedClass = await c.eval('document.getElementById("timer-digits").classList.contains("finished")');
  out.checks.stateEnd = await c.text('#timer-state');
  out.checks.ctrlHiddenAtEnd = !(await c.visible('#ctrl-row'));
  out.checks.finishClsEnd = await c.eval('document.getElementById("btn-finish").className');
  out.checks.beepTried = await c.eval('typeof (window.AudioContext||window.webkitAudioContext) === "function"');
  await c.shot(`${SHOTS}/10-timer-ended.png`);

  // a dare with its warning
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  for (const p of ['أحمد', 'سارة']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  await c.eval('Math.random = () => 0.05'); // forces the dare pool
  await c.tap('#btn-draw');
  await sleep(200);
  out.checks.dareText = await c.text('#ch-text');
  out.checks.dareWarning = await c.text('#ch-warning');
  out.checks.dareWarningVisible = await c.visible('#ch-warning');
  out.checks.dareFinishCls = await c.eval('document.getElementById("btn-finish").className');
  out.checks.dareCtrlHidden = !(await c.visible('#ctrl-row'));
  await c.shot(`${SHOTS}/11-dare.png`);

  out.logs = c.logs.slice(0, 20);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  if (c) { try { await c.shot(`${SHOTS}/99-error-timer.png`); } catch (e2) {} }
} finally {
  if (c) await c.close();
  server.kill('SIGKILL');
}
fs.writeFileSync('/tmp/test-timer.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
