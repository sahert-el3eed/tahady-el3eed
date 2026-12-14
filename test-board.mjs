import { launch, sleep } from '/downloads/tahady/cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const PORT = 8797, DIR = '/downloads/tahady', SHOTS = DIR + '/shots-board';
fs.mkdirSync(SHOTS, { recursive: true });
const BASE = process.env.BASE || '';
const server = BASE ? { kill(){} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 600);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;
const out = { checks: {}, errors: [] };
let c;
try {
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد', 'محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  for (const id of ['veg', 'veg']) { await c.eval(`document.querySelector('[data-section="${id}"]').click()`); await sleep(120); }
  await c.tap('#btn-vote-start'); await sleep(200);
  await c.tap('#btn-section-start'); await sleep(200);
  await c.tap('#btn-draw'); await sleep(200);
  await c.tap('#btn-finish'); await sleep(200);
  await c.tap('#btn-did-yes');
  await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
  await c.tap('#btn-next');
  await c.waitFor('document.getElementById("scr-guess").classList.contains("active")');
  const w = await c.eval('S.round.word');
  await c.type('#inp-word', w);
  await c.tap('#btn-guess-word');
  await sleep(300);
  out.checks.winner = await c.text('#round-banner');
  out.checks.wallet = await c.eval('JSON.stringify(S.wallet)');
  await c.tap('#btn-guess-next');
  await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');
  await c.eval('S.statues=[2,4]; save();');
  await c.tap('#btn-board');
  await c.waitFor('document.getElementById("scr-board").classList.contains("active")');
  out.checks.rows = await c.eval('document.querySelectorAll("#board-list li").length');
  out.checks.rowText = await c.eval('[...document.querySelectorAll("#board-list li")].map(l=>l.innerText.split("\\n").join(" ")).join(" | ")');
  out.checks.dotsOn = await c.eval('document.querySelectorAll("#board-list .b-dot.on").length');
  await c.shot(`${SHOTS}/01-board.png`);
  await c.navigate(`${ROOT}/index.html`);
  out.checks.walletAfterReload = await c.eval('JSON.stringify(S.wallet)');
  out.checks.boardAfterReload = await c.eval('(renderBoard(), document.querySelectorAll("#board-list li").length)');
  out.checks.moneyShown = await c.eval('document.querySelector("#board-list .b-money").textContent');
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  try { if (c) await c.shot(`${SHOTS}/99.png`); } catch (e2) {}
} finally {
  if (c) await c.close();
  server.kill('SIGKILL');
}
console.log(JSON.stringify(out, null, 2));
