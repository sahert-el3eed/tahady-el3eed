import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady';
const SHOTS = DIR + '/shots';
const PORT = 8781;

const BASE = process.env.BASE || '';
const server = BASE ? { kill(){} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;

const out = { checks: {}, turns: [], errors: [] };
let c;
try {
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);

  await c.shot(`${SHOTS}/00-setup.png`);
  out.checks.setupVisible = await c.visible('#scr-setup');
  out.checks.startDisabledInitially = await c.eval('document.getElementById("btn-start").disabled');

  const players = ['أحمد', 'محمود', 'سارة', 'كريم'];
  for (const p of players) {
    await c.type('#inp-name', p);
    await c.tap('#btn-add');
  }
  out.checks.chipCount = await c.eval('document.querySelectorAll("#list-players .chip").length');
  out.checks.startEnabled = !(await c.eval('document.getElementById("btn-start").disabled'));
  await c.shot(`${SHOTS}/01-setup-filled.png`);

  await c.tap('#btn-start');
  out.checks.turn1Name = await c.text('#turn-name');
  out.checks.turn1Next = await c.text('#turn-next');
  await c.shot(`${SHOTS}/02-turn.png`);

  const seen = { physical: 0, performance: 0, dare: 0, kinds: {} };
  let shotPhysical = false, shotPerformance = false, shotReps = false;

  for (let i = 0; i < 8; i++) {
    const expectPlayer = players[i % 4];
    const player = await c.text('#turn-name');
    await c.tap('#btn-draw');
    await c.waitFor('document.getElementById("scr-challenge").classList.contains("active")');

    const badge = await c.text('#ch-badge');
    const type = await c.eval('document.getElementById("ch-badge").className.replace("badge ","").trim()');
    const text = await c.text('#ch-text');
    const hasTimer = await c.visible('#mod-timer');
    const hasReps = await c.visible('#mod-reps');
    const kind = hasReps ? 'reps' : (hasTimer ? 'timer' : 'free');
    seen[type] = (seen[type] || 0) + 1;
    seen.kinds[kind] = (seen.kinds[kind] || 0) + 1;

    if (type === 'physical' && !shotPhysical) { await c.shot(`${SHOTS}/03-physical.png`); shotPhysical = true; }
    if (type === 'performance' && !shotPerformance) { await c.shot(`${SHOTS}/04-performance.png`); shotPerformance = true; }

    let interaction = {};
    if (kind === 'timer') {
      const d0 = await c.text('#timer-digits');
      await c.tap('#btn-main');
      await sleep(1600);
      const d1 = await c.text('#timer-digits');
      await c.tap('#btn-pause');
      await sleep(600);
      const d2 = await c.text('#timer-digits');
      await sleep(500);
      const d3 = await c.text('#timer-digits');
      interaction = { d0, d1, d2, d3, digitsMoved: d0 !== d1, pausedHeld: d2 === d3 };
      await c.shot(`${SHOTS}/05-timer-running.png`);
    } else if (kind === 'reps') {
      const target = parseInt(await c.text('#reps-target').then(t => t.replace(/[^0-9]/g, '')), 10);
      const r = await c.rect('#btn-tap');
      for (let k = 0; k < target + 3; k++) {
        await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
        await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
      }
      await sleep(300);
      const count = await c.text('#reps-count');
      interaction = { target, count, tapLabel: await c.text('#btn-tap'), stoppedAtTarget: String(target) === String(count) };
      if (!shotReps) { await c.shot(`${SHOTS}/06-reps-done.png`); shotReps = true; }
    }

    interaction.tapBtnHidden = !(await c.visible('#btn-tap'));
    interaction.ctrlRowHidden = !(await c.visible('#ctrl-row'));
    interaction.finishCls = await c.eval('document.getElementById("btn-finish").className');
    out.turns.push({ i: i + 1, expectPlayer, player, type, kind, text: text.slice(0, 60), interaction });

    await c.tap('#btn-finish');
    await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
    const nextName = await c.text('#done-next');
    if (i === 0) await c.shot(`${SHOTS}/07-done.png`);
    await c.tap('#btn-next');
    await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');
    const afterName = await c.text('#turn-name');
    out.turns[out.turns.length - 1].nextName = nextName;
    out.turns[out.turns.length - 1].afterName = afterName;
    out.turns[out.turns.length - 1].rotationOK = nextName === afterName;
  }

  out.checks.rotationAllOK = out.turns.every(t => t.rotationOK);
  out.checks.playerOrder = out.turns.map(t => t.player).join(' > ');
  out.checks.expectedOrder = Array.from({ length: 8 }, (_, i) => players[i % 4]).join(' > ');
  out.checks.sawPhysical = seen.physical > 0;
  out.checks.sawPerformance = seen.performance > 0;
  out.checks.timerMoved = out.turns.some(t => t.interaction.digitsMoved);
  out.checks.timerPausedHeld = out.turns.filter(t => t.interaction.d2 !== undefined).every(t => t.interaction.pausedHeld);
  out.checks.repsStopped = out.turns.filter(t => t.interaction.target !== undefined).every(t => t.interaction.stoppedAtTarget);
  out.checks.tapHiddenOnTimer = out.turns.filter(t => t.kind === 'timer').every(t => t.interaction.tapBtnHidden);
  out.checks.ctrlHiddenOnReps = out.turns.filter(t => t.kind === 'reps').every(t => t.interaction.ctrlRowHidden);
  out.seen = seen;

  await c.tap('#btn-history');
  await c.waitFor('document.getElementById("scr-history").classList.contains("active")');
  out.checks.historyRows = await c.eval('document.querySelectorAll("#history-list li").length');
  await c.shot(`${SHOTS}/08-history.png`);

  // reload persistence
  await c.navigate(`${ROOT}/index.html`);
  out.checks.resumeAfterReload = await c.visible('#scr-turn');
  out.checks.resumePlayer = await c.text('#turn-name');
  out.logs = c.logs.slice(0, 20);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  if (c) { try { await c.shot(`${SHOTS}/99-error.png`); } catch (e2) {} }
} finally {
  if (c) await c.close();
  server.kill('SIGKILL');
}
fs.writeFileSync('/tmp/test-local.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
