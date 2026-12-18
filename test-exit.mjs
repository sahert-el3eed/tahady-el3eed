import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR='/downloads/tahady', SHOTS=DIR+'/shots-exit';
fs.mkdirSync(SHOTS,{recursive:true});
const PORT=8897;
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(800);
const c=await launch();
const scr=async()=>c.eval("[...document.querySelectorAll('.screen')].filter(s=>s.classList.contains('active')).map(s=>s.id).join(',')");
const fin = "(()=>{ if(!$('mod-free').hidden){ $('btn-finish').click(); } else if(!$('mod-timer').hidden){ T.total=1; T.elapsed=1; T.done=true; askDid(); } else { R.count=R.target; R.done=true; askDid(); } return 1; })()";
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

  // run a full lap so the round closes
  for (let i=0;i<2;i++){
    await c.tap('#btn-draw'); await sleep(350);
    await c.eval(fin); await sleep(250);
    await c.tap('#btn-did-yes'); await sleep(350);
    await c.tap('#btn-next'); await sleep(400);
    await c.type('#inp-word','غلط'+i); await c.tap('#btn-guess-word'); await sleep(350);
    await c.tap('#btn-guess-next'); await sleep(500);
  }
  console.log('round over:', await c.eval("S.round.done"), '| screen:', await scr(), '| exit visible:', await c.eval("!$('btn-exit-round').hidden"));
  await c.shot(`${SHOTS}/1-round-end.png`);
  // first tap arms, second tap leaves
  await c.tap('#btn-exit-round'); await sleep(300);
  console.log('armed text:', await c.eval("$('btn-exit-round').textContent"), '| still in game:', await scr());
  await c.shot(`${SHOTS}/2-armed.png`);
  await c.tap('#btn-exit-round'); await sleep(600);
  console.log('after exit -> screen:', await scr(), '| round:', await c.eval("S.round===null"), '| history:', await c.eval("S.history.length"), '| phase:', await c.eval("S.phase"), '| players kept:', await c.eval("JSON.stringify(S.players)"));
  await c.shot(`${SHOTS}/3-exited.png`);

  // start a new game right after: must be a clean round
  await c.tap('#btn-mode-local'); await sleep(400);
  console.log('setup players listed:', await c.eval("document.querySelectorAll('#list-players li').length"), '| start enabled:', await c.eval("!$('btn-start').disabled"));
  await c.shot(`${SHOTS}/4-new-setup.png`);
  await c.tap('#btn-start'); await sleep(400);
  await c.tap('#vote-grid .vote-card'); await c.tap('#vote-grid .vote-card'); await sleep(200);
  await c.tap('#btn-vote-start'); await sleep(300);
  await c.tap('#btn-section-start'); await sleep(500);
  console.log('fresh game:', JSON.stringify(await c.eval("({phase:S.phase, hist:S.history.length, statues:S.statues, lap:S.lapSeen, round:!!S.round, turn:S.turn, hints:S.round?S.round.hints.length:null})")));
  await c.shot(`${SHOTS}/5-fresh.png`);

  // host exit tells the guests
  await c.eval("(()=>{window.__msgs=[];NET.role='host';NET.peers=[{readyState:'open',send:function(d){window.__msgs.push(JSON.parse(d));}}];return 1;})()");
  await c.eval("(()=>{S.round.done=true;renderGuess();return 1;})()");
  await sleep(300);
  await c.tap('#btn-exit-round'); await sleep(200); await c.tap('#btn-exit-round'); await sleep(500);
  console.log('host msgs:', await c.eval("JSON.stringify(window.__msgs)"), '| screen:', await scr());

  // guest side: host closed -> back to entry
  await c.eval("(()=>{NET.role='guest';guestOnMessage({t:'end'});return 1;})()");
  await sleep(400);
  console.log('guest after end:', await scr(), '| phase:', await c.eval("S.phase"));
  await c.shot(`${SHOTS}/6-guest-ended.png`);
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,5)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); server.kill(); }
