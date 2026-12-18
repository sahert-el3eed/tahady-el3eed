import { launch, sleep } from './cdp.mjs';
import fs from 'node:fs';
const SHOTS='/downloads/tahady/shots-witness-live';
fs.mkdirSync(SHOTS,{recursive:true});
const BASE='https://sahert-el3eed.github.io/tahady-el3eed';
const c=await launch();
try{
  await c.navigate(`${BASE}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${BASE}/index.html?cb=`+Date.now());
  await sleep(1200);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start'); await sleep(400);
  await c.tap('#vote-grid .vote-card'); await c.tap('#vote-grid .vote-card'); await sleep(250);
  await c.tap('#btn-vote-start'); await sleep(400);
  await c.tap('#btn-section-start'); await sleep(600);

  // a real timed challenge from the deck
  await c.eval("(()=>{S.current={type:'physical',text:'تمرين ٥ دقايق',orig:'',warning:'',parsed:{kind:'time',seconds:300},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(500);
  await c.shot(`${SHOTS}/1-timed.png`);
  await c.tap('#btn-finish'); await sleep(600);
  await c.shot(`${SHOTS}/2-witness.png`);
  console.log('ask:', await c.eval("$('q-ask').textContent"), '| note:', await c.eval("$('q-note').textContent"));
  await c.tap('#btn-did-no'); await sleep(600);
  await c.shot(`${SHOTS}/3-denied.png`);
  console.log('kicker:', await c.eval("$('done-kicker').textContent"), '| hints:', await c.eval("S.round.hints.length"));

  // a reps challenge, approved by the room
  await c.eval("renderTurn()"); await sleep(400);
  await c.eval("(()=>{S.current={type:'physical',text:'٢٠ تكرار',orig:'',warning:'',parsed:{kind:'reps',count:20,per:null},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(400);
  await c.tap('#btn-finish'); await sleep(500);
  await c.shot(`${SHOTS}/4-witness-reps.png`);
  await c.tap('#btn-did-yes'); await sleep(600);
  console.log('approved kicker:', await c.eval("$('done-kicker').textContent"), '| hints:', await c.eval("S.round.hints.length"));
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,5)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); }
