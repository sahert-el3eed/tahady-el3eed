import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR='/downloads/tahady', SHOTS=DIR+'/shots-witness';
fs.mkdirSync(SHOTS,{recursive:true});
const PORT=8895;
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(800);
const c=await launch();
const info=async(tag)=>console.log(tag, JSON.stringify(await c.eval(`(()=>({ask:$('q-ask').textContent,note:$('q-note').hidden?'':$('q-note').textContent,q:$('q-panel').hidden,hints:(S.round&&S.round.hints)?S.round.hints.length:null,fin:{disabled:$('btn-finish').disabled,text:$('btn-finish').textContent}}))()`)));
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

  // timed 5 min, claim immediately -> room is asked, with the remaining time shown
  await c.eval("(()=>{S.current={type:'physical',text:'تمرين ٥ دقايق',orig:'',warning:'',parsed:{kind:'time',seconds:300},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(400);
  await c.shot(`${SHOTS}/1-timed-start.png`);
  await c.tap('#btn-finish'); await sleep(500);
  await info('timed-claim');
  await c.shot(`${SHOTS}/2-witness-timed.png`);
  await c.tap('#btn-did-no'); await sleep(500);
  console.log('no-verdict kicker:', await c.eval("$('done-kicker').textContent"), '| hints:', await c.eval("S.round.hints.length"));
  await c.shot(`${SHOTS}/3-group-said-no.png`);

  // timed claim that the room approves
  await c.eval("renderTurn()"); await sleep(300);
  await c.eval("(()=>{S.current={type:'physical',text:'تمرين ٥ دقايق',orig:'',warning:'',parsed:{kind:'time',seconds:300},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(300);
  await c.tap('#btn-finish'); await sleep(400);
  await c.tap('#btn-did-yes'); await sleep(500);
  console.log('yes-verdict kicker:', await c.eval("$('done-kicker').textContent"), '| hints:', await c.eval("S.round.hints.length"));
  await c.shot(`${SHOTS}/4-group-said-yes.png`);

  // reps
  await c.eval("renderTurn()"); await sleep(300);
  await c.eval("(()=>{S.current={type:'physical',text:'٢٠ تكرار',orig:'',warning:'',parsed:{kind:'reps',count:20,per:null},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(300);
  await c.tap('#btn-finish'); await sleep(400);
  await info('reps-claim');
  await c.shot(`${SHOTS}/5-witness-reps.png`);

  // give-up path
  await c.eval("renderTurn()"); await sleep(300);
  await c.eval("(()=>{S.current={type:'dare',text:'قول حاجة',orig:'',warning:'',parsed:{kind:'free'},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(300);
  await c.tap('#btn-give-up'); await sleep(500);
  console.log('giveup kicker:', await c.eval("$('done-kicker').textContent"));
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,6)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); server.kill(); }
