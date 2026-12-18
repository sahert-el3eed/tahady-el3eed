import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR='/downloads/tahady', SHOTS=DIR+'/shots-rounds';
fs.mkdirSync(SHOTS,{recursive:true});
const PORT=8892;
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(800);
const ROOT=`http://127.0.0.1:${PORT}`;
const c=await launch();
const st=async(tag)=>console.log(tag, JSON.stringify(await c.eval(`(()=>{const r=S.round;return {turn:S.turn,player:currentPlayer(),statues:S.statues,lapSeen:S.lapSeen,hist:S.history.length,round:r?{word:r.word,done:r.done,result:r.result,reason:r.reason}:null};})()`)));
const fin = "(()=>{ if(!$('mod-free').hidden){ $('btn-finish').click(); } else if(!$('mod-timer').hidden){ T.total=1; T.elapsed=1; T.done=true; askDid(); } else { R.count=R.target; R.done=true; askDid(); } return 1; })()";
try{
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  await sleep(500);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start'); await sleep(400);
  for (let i=0;i<2;i++){ await c.tap('#vote-grid .vote-card'); await sleep(120); }
  await c.tap('#btn-vote-start'); await sleep(400);
  await c.tap('#btn-section-start'); await sleep(600);
  // A skips the challenge entirely -> straight to guess
  await c.tap('#btn-skip'); await sleep(500);
  await st('after-skip');
  // A guesses right
  const w = await c.eval("S.round.word");
  await c.type('#inp-word', w); await c.tap('#btn-guess-word'); await sleep(500);
  await st('after-win');
  await c.shot(`${SHOTS}/8-win.png`);
  console.log('banner:', await c.eval("$('round-banner').innerText.replace(/\\n/g,' / ')"));
  await c.tap('#btn-guess-next'); await sleep(600);
  await st('next-round');
  console.log('turn-screen player:', await c.eval("$('turn-name').textContent"), '| hints:', await c.eval("$('turn-hints').innerText.replace(/\\n/g,' / ')"));
  // history + board render without errors
  await c.tap('#btn-history'); await sleep(400); await c.shot(`${SHOTS}/9-history.png`);
  await c.tap('#btn-board'); await sleep(400); await c.shot(`${SHOTS}/10-board.png`);
  await c.eval("renderTurn()"); await sleep(300);
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error|Error/i.test(l)).slice(0,6)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); server.kill(); }
