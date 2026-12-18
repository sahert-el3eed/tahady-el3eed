import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR='/downloads/tahady', SHOTS=DIR+'/shots-timer';
fs.mkdirSync(SHOTS,{recursive:true});
const PORT=8894;
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(800);
const c=await launch();
const info=async(tag)=>console.log(tag, JSON.stringify(await c.eval(`(()=>({fin:{hidden:$('btn-finish').hidden,disabled:$('btn-finish').disabled,text:$('btn-finish').textContent,cls:$('btn-finish').className},give:$('btn-give-up').hidden,q:$('q-panel').hidden,hints:(S.round&&S.round.hints)?S.round.hints.length:null,screen:[...document.querySelectorAll('.screen')].filter(s=>s.classList.contains('active')).map(s=>s.id)}))()`)));
try{
  await c.navigate(`http://127.0.0.1:${PORT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`http://127.0.0.1:${PORT}/index.html`);
  await sleep(500);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start'); await sleep(300);
  await c.tap('#vote-grid .vote-card'); await c.tap('#vote-grid .vote-card'); await sleep(200);
  await c.tap('#btn-vote-start'); await sleep(300);
  await c.tap('#btn-section-start'); await sleep(500);

  // --- timed challenge, 5 minutes ---
  await c.eval("(()=>{S.current={type:'physical',text:'تمرين ٥ دقايق',orig:'',warning:'',parsed:{kind:'time',seconds:300},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(400);
  await info('timed-fresh');
  await c.shot(`${SHOTS}/1-timed-locked.png`);
  // try to cheat: tap finish immediately (disabled -> nothing)
  await c.eval("$('btn-finish').click()"); await sleep(300);
  await info('after-cheat-tap');
  // start the clock, wait 2s, try again
  await c.tap('#btn-main'); await sleep(2200);
  await info('running-2s');
  await c.eval("$('btn-finish').click()"); await sleep(200);
  await info('after-cheat-tap2');
  await c.shot(`${SHOTS}/2-timed-running.png`);
  // give up -> no hint
  await c.tap('#btn-give-up'); await sleep(500);
  await info('after-giveup');
  console.log('giveup kicker:', await c.eval("$('done-kicker').textContent"), '| hints:', await c.eval("S.round.hints.length"));
  await c.shot(`${SHOTS}/3-giveup-done.png`);

  // --- short timed challenge: let it finish honestly ---
  await c.eval("renderTurn()"); await sleep(300);
  await c.eval("(()=>{S.current={type:'physical',text:'تمرين ٣ ثواني',orig:'',warning:'',parsed:{kind:'time',seconds:3},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(300);
  await c.tap('#btn-main'); await sleep(3600);
  await info('after-3s');
  await c.shot(`${SHOTS}/4-timed-done.png`);
  await c.tap('#btn-did-yes'); await sleep(400);
  console.log('honest hint count:', await c.eval("S.round.hints.length"), '| kicker:', await c.eval("$('done-kicker').textContent"));

  // --- reps challenge ---
  await c.eval("renderTurn()"); await sleep(300);
  await c.eval("(()=>{S.current={type:'physical',text:'٢٠ تكرار',orig:'',warning:'',parsed:{kind:'reps',count:20,per:null},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(300);
  await info('reps-fresh');
  await c.eval("$('btn-finish').click()"); await sleep(200);
  await info('reps-cheat-tap');
  await c.shot(`${SHOTS}/5-reps-locked.png`);
  await c.eval("(()=>{R.count=R.target;R.done=true;renderReps();return 1;})()"); await sleep(200);
  await info('reps-complete');

  // --- free challenge still fine ---
  await c.eval("renderTurn()"); await sleep(300);
  await c.eval("(()=>{S.current={type:'dare',text:'قول حاجة',orig:'',warning:'',parsed:{kind:'free'},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(300);
  await info('free');
  await c.tap('#btn-finish'); await sleep(400);
  await info('free-ask');
  await c.shot(`${SHOTS}/6-free.png`);
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,6)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); server.kill(); }
