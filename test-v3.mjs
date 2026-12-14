import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR='/downloads/tahady', SHOTS=DIR+'/shots-v3', PORT=8792;
fs.mkdirSync(SHOTS,{recursive:true});
const BASE=process.env.BASE||'';
const server = BASE ? {kill(){}} : spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(BASE?0:700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;
const out={checks:{},errors:[]};
let c;
const turnToGuess = async () => {
  await c.tap('#btn-draw'); await sleep(200);
  await c.tap('#btn-finish'); await sleep(200);
};
try{
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  for (const p of ['أحمد','محمود','سارة']) { await c.tap('#btn-mode-local'); break; }
  for (const p of ['أحمد','محمود','سارة']) { await c.type('#inp-name',p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  for (const id of ['veg','veg','fruit']) { await c.eval(`document.querySelector('[data-section="${id}"]').click()`); await sleep(120); }
  await c.tap('#btn-vote-start'); await sleep(200);
  await c.tap('#btn-section-start'); await sleep(200);
  out.checks.word = await c.eval('S.round.word');
  out.checks.hintsAtStart = await c.eval('S.round.hints.length');

  // challenge 1: yes -> hint
  await turnToGuess();
  out.checks.questionVisible = await c.visible('#q-panel');
  await c.shot(`${SHOTS}/01-did-question.png`);
  await c.tap('#btn-did-yes');
  await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
  out.checks.doneKicker = await c.text('#done-kicker');
  out.checks.hintsAfterYes = await c.eval('S.round.hints.length');
  await c.tap('#btn-next');
  await c.waitFor('document.getElementById("scr-guess").classList.contains("active")');
  out.checks.hintShown = await c.text('#hints .hint-item');
  out.checks.squares = await c.eval('document.querySelectorAll("#word-squares .sq").length');
  await c.shot(`${SHOTS}/02-guess-hint.png`);

  // wrong word -> statue 1
  await c.type('#inp-word','كلمةغلط');
  await c.tap('#btn-guess-word'); await sleep(250);
  out.checks.statue1 = await c.eval('S.statues[0]');
  out.checks.hatOn = await c.eval('document.getElementById("pc-hat").classList.contains("on")');
  await c.shot(`${SHOTS}/03-guess-wrong.png`);
  await c.tap('#btn-guess-next');
  await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');

  // challenge 2 on player 2: "no" -> no hint, no penalty
  out.checks.player2 = await c.text('#turn-name');
  await turnToGuess();
  await c.tap('#btn-did-no');
  await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
  out.checks.doneKickerNo = await c.text('#done-kicker');
  out.checks.hintsAfterNo = await c.eval('S.round.hints.length');
  out.checks.statue2AfterNo = await c.eval('S.statues[1]');
  await c.shot(`${SHOTS}/04-no-hint.png`);
  await c.tap('#btn-next');
  await c.waitFor('document.getElementById("scr-guess").classList.contains("active")');
  out.checks.canStillGuess = !(await c.eval('document.getElementById("inp-word").disabled'));

  // correct word -> round win
  const w = await c.eval('S.round.word');
  await c.type('#inp-word', w);
  await c.tap('#btn-guess-word'); await sleep(300);
  out.checks.roundDone = await c.eval('S.round.done');
  out.checks.banner = await c.text('#round-banner');
  await c.shot(`${SHOTS}/05-round-win.png`);

  // fourth wrong guess puts a player out
  await c.tap('#btn-guess-next');
  await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');
  await c.eval('S.statues[S.turn]=3; save();');
  const who = await c.text('#turn-name');
  await turnToGuess();
  await c.tap('#btn-did-yes');
  await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
  await c.tap('#btn-next');
  await c.waitFor('document.getElementById("scr-guess").classList.contains("active")');
  await c.type('#inp-word','غلطخالص');
  await c.tap('#btn-guess-word'); await sleep(300);
  out.checks.outPlayer = who;
  out.checks.outNow = await c.eval('isOut(S.turn)');
  out.checks.outMsg = await c.text('#guess-msg');
  out.checks.legsOn = await c.eval('document.getElementById("pc-legs").classList.contains("on")');
  await c.shot(`${SHOTS}/06-player-out.png`);
  await c.tap('#btn-guess-next');
  await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');
  out.checks.nextAfterOut = await c.text('#turn-name');

  // sound toggle
  out.checks.soundLabel1 = await c.text('#btn-sound');
  await c.tap('#btn-sound');
  out.checks.soundLabel2 = await c.text('#btn-sound');
  out.checks.soundOff = await c.eval('SND_ON');
  await c.tap('#btn-sound');
  out.checks.soundBack = await c.eval('SND_ON');
  out.checks.audioCtx = await c.eval('typeof (window.AudioContext||window.webkitAudioContext) === "function"');
  out.logs = c.logs.slice(0,10);
}catch(e){
  out.errors.push(String(e && e.stack || e));
  if (c){ try{ await c.shot(`${SHOTS}/99-error.png`); }catch(e2){} }
}finally{ if (c) await c.close(); server.kill('SIGKILL'); }
fs.writeFileSync('/tmp/test-v3.json', JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));
