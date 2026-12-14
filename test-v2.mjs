import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR='/downloads/tahady', SHOTS=DIR+'/shots-v2', PORT=8791;
fs.mkdirSync(SHOTS,{recursive:true});
const BASE=process.env.BASE||'';
const server = BASE ? {kill(){}} : spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(BASE?0:700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;

const out={checks:{},errors:[]};
let c;
try{
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  out.checks.entryVisible = await c.visible('#scr-entry');
  out.checks.modeButtons = await c.eval('!!document.getElementById("btn-mode-qr") && !!document.getElementById("btn-mode-local")');
  await c.shot(`${SHOTS}/01-entry.png`);

  await c.tap('#btn-mode-local');
  out.checks.setupVisible = await c.visible('#scr-setup');
  for (const p of ['أحمد','محمود','سارة','كريم']) { await c.type('#inp-name',p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  out.checks.voteVisible = await c.visible('#scr-vote');
  out.checks.voter1 = await c.text('#vote-turn');
  await c.shot(`${SHOTS}/02-vote.png`);

  // four votes: two for الخضري, one محل الحلويات, one البيت
  const picks=['greengrocer','greengrocer','sweets','home'];
  for (const id of picks){
    await c.eval(`document.querySelector('[data-section="${id}"]').click()`);
    await sleep(150);
  }
  out.checks.voteDone = await c.text('#vote-progress');
  out.checks.resultText = await c.text('#vote-result');
  await c.shot(`${SHOTS}/03-vote-result.png`);
  out.checks.winner = await c.eval('S.place');
  await c.tap('#btn-vote-start');
  out.checks.sectionVisible = await c.visible('#scr-section');
  out.checks.sectionName = await c.text('#section-name');
  await c.shot(`${SHOTS}/04-section.png`);
  await c.tap('#btn-section-start');
  out.checks.turnPlayer = await c.text('#turn-name');
  out.checks.word = await c.eval('S.round.word');

  // turn 1: challenge then guess
  await c.tap('#btn-draw');
  await sleep(200);
  out.checks.challengeType = await c.text('#ch-badge');
  await c.tap('#btn-finish');
  await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
  out.checks.doneBtn = await c.text('#btn-next');
  await c.tap('#btn-next');
  await c.waitFor('document.getElementById("scr-guess").classList.contains("active")');
  out.checks.squares = await c.eval('document.querySelectorAll("#word-squares .sq:not(.gap)").length');
  out.checks.keys = await c.eval('document.querySelectorAll("#keyboard .key").length');
  await c.shot(`${SHOTS}/05-guess.png`);

  // wrong letter: pick a letter not in the word
  const wrongLetter = await c.eval(`(()=>{const w=normWord(S.round.word);for(const L of KEY_LETTERS){if(w.indexOf(normLetter(L))<0)return L;}return null;})()`);
  await c.eval(`[...document.querySelectorAll('#keyboard .key')].find(k=>k.textContent===${JSON.stringify(wrongLetter)}).click()`);
  await sleep(250);
  out.checks.statueAfterWrong = await c.eval('S.statues[0]');
  out.checks.hatOn = await c.eval('document.getElementById("pc-hat").classList.contains("on")');
  out.checks.playersState = await c.text('#players-state');
  out.checks.keysLocked = await c.eval('document.querySelectorAll("#keyboard .key.used").length');
  out.checks.nextBtn = await c.text('#btn-guess-next');
  await c.shot(`${SHOTS}/06-guess-wrong.png`);
  await c.tap('#btn-guess-next');
  await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');
  out.checks.turnAfterGuess = await c.text('#turn-name');

  // eliminate player 1 by seeding 3 wrongs then a wrong guess
  await c.eval('S.statues[1]=3; save();');
  await c.tap('#btn-draw'); await sleep(200); await c.tap('#btn-finish');
  await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
  await c.tap('#btn-next');
  await c.waitFor('document.getElementById("scr-guess").classList.contains("active")');
  const wrong2 = await c.eval(`(()=>{const w=normWord(S.round.word);for(const L of KEY_LETTERS){if(w.indexOf(normLetter(L))<0&&!S.round.guessed[normLetter(L)])return L;}return null;})()`);
  await c.eval(`[...document.querySelectorAll('#keyboard .key')].find(k=>k.textContent===${JSON.stringify(wrong2)}).click()`);
  await sleep(250);
  out.checks.eliminated = await c.eval('isOut(1)');
  out.checks.outMsg = await c.text('#guess-msg');
  out.checks.stateLine = await c.text('#players-state');
  await c.shot(`${SHOTS}/07-eliminated.png`);
  await c.tap('#btn-guess-next');
  await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');
  out.checks.skippedTo = await c.text('#turn-name');

  // whole word win
  const word = await c.eval('S.round.word');
  await c.tap('#btn-draw'); await sleep(200); await c.tap('#btn-finish');
  await c.waitFor('document.getElementById("scr-done").classList.contains("active")');
  await c.tap('#btn-next');
  await c.waitFor('document.getElementById("scr-guess").classList.contains("active")');
  await c.type('#inp-word', word);
  await c.tap('#btn-guess-word');
  await sleep(300);
  out.checks.roundDone = await c.eval('S.round.done');
  out.checks.banner = await c.text('#round-banner');
  out.checks.bannerVisible = await c.visible('#round-banner');
  await c.shot(`${SHOTS}/08-round-win.png`);
  await c.tap('#btn-guess-next');
  await c.waitFor('document.getElementById("scr-turn").classList.contains("active")');
  out.checks.newRoundWord = await c.eval('S.round.word');
  out.checks.newRoundDone = await c.eval('S.round.done');
  out.checks.statuesReset = await c.eval('JSON.stringify(S.statues)');
  out.logs = c.logs.slice(0,15);
}catch(e){
  out.errors.push(String(e && e.stack || e));
  if (c){ try{ await c.shot(`${SHOTS}/99-error.png`); }catch(e2){} }
}finally{
  if (c) await c.close();
  server.kill('SIGKILL');
}
fs.writeFileSync('/tmp/test-v2.json', JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));
