import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', PORT = 8795, SHOTS = DIR + '/shots-net';
fs.mkdirSync(SHOTS, { recursive: true });
const BASE = process.env.BASE || '';
const server = BASE ? { kill(){} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;

const out = { checks: {}, errors: [] };
let host = null, guest = null;
try {
  host = await launch();
  await host.navigate(`${ROOT}/index.html`);
  await host.eval('localStorage.clear()');
  await host.navigate(`${ROOT}/index.html`);
  await host.tap('#btn-mode-qr');
  await host.waitFor('typeof NET !== "undefined" && NET.lastCode && NET.lastCode.length > 20', 20000);
  const offer = await host.eval('NET.lastCode');
  out.checks.offerLen = offer.length;
  out.checks.qrSvg = await host.eval('document.querySelectorAll("#net-qr svg").length');
  await host.shot(`${SHOTS}/01-host-qr.png`);

  guest = await launch();
  await guest.navigate(`${ROOT}/index.html#join=${offer}`);
  await guest.waitFor('typeof NET !== "undefined" && NET.answerCode && NET.answerCode.length > 20', 20000);
  const answer = await guest.eval('NET.answerCode');
  out.checks.answerLen = answer.length;
  out.checks.guestQrSvg = await guest.eval('document.querySelectorAll("#net-qr svg").length');
  out.checks.guestTitle = await guest.text('#net-title');
  await guest.shot(`${SHOTS}/02-guest-answer-qr.png`);

  // host accepts the answer (this is what the scanned #ans page triggers via the storage event)
  await host.eval(`netAcceptAnswer(${JSON.stringify(answer)})`);
  await host.waitFor('NET.connected === true', 25000);
  await guest.waitFor('NET.connected === true', 25000);
  out.checks.hostConnected = await host.eval('NET.connected');
  out.checks.guestConnected = await guest.eval('NET.connected');
  out.checks.hostPeers = await host.eval('NET.peers.length');
  await host.shot(`${SHOTS}/03-host-connected.png`);
  await guest.shot(`${SHOTS}/04-guest-connected.png`);

  // host starts the vote
  await host.tap('#btn-net-start');
  await sleep(800);
  out.checks.guestOnVote = await guest.visible('#scr-vote');
  out.checks.guestVoteCards = await guest.eval('document.querySelectorAll("#vote-grid .vote-card").length');
  await guest.shot(`${SHOTS}/05-guest-vote.png`);

  // guest votes, host should see it
  await guest.eval(`document.querySelector('[data-section="veg"]').click()`);
  await sleep(900);
  out.checks.hostVotes = await host.eval('JSON.stringify(S.votes)');
  out.checks.hostTallies = await host.text('#vote-result').catch(() => '');
  await host.shot(`${SHOTS}/06-host-vote.png`);

  // host votes too and starts the section; guest should see the round
  await host.eval(`document.querySelector('[data-section="veg"]').click()`);
  await sleep(300);
  for (let i = 0; i < 3; i++) { const v = await host.eval('S.voter >= S.players.length'); if (v) break; await host.eval(`document.querySelector('[data-section="veg"]').click()`); await sleep(200); }
  out.checks.hostResult = await host.text('#vote-result');
  await host.tap('#btn-vote-start');
  await sleep(300);
  await host.tap('#btn-section-start');
  await sleep(800);
  out.checks.guestOnGuess = await guest.visible('#scr-guess');
  out.checks.guestWordSquares = await guest.eval('document.querySelectorAll("#word-squares .sq").length');
  out.checks.hostWord = await host.eval('S.round.word');
  await guest.shot(`${SHOTS}/07-guest-round.png`);

  // the #ans page path writes the code for the host tab
  await guest.navigate(`${ROOT}/index.html#ans=${answer}&s=x`);
  await sleep(400);
  out.checks.ansStored = await guest.eval('!!localStorage.getItem("tahady-ans")');
  out.checks.ansTitle = await guest.text('#net-title');
  out.logs = (host.logs || []).concat(guest.logs || []).slice(0, 12);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  try { if (host) await host.shot(`${SHOTS}/99-host-error.png`); } catch (e2) {}
  try { if (guest) await guest.shot(`${SHOTS}/99-guest-error.png`); } catch (e2) {}
} finally {
  if (host) await host.close();
  if (guest) await guest.close();
  server.kill('SIGKILL');
}
fs.writeFileSync('/tmp/test-net.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
