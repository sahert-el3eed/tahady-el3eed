import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR='/downloads/tahady', SHOTS=DIR+'/shots-netwitness';
fs.mkdirSync(SHOTS,{recursive:true});
const PORT=8896;
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(800);
const c=await launch();
const scr=async()=>c.eval("[...document.querySelectorAll('.screen')].filter(s=>s.classList.contains('active')).map(s=>s.id).join(',')");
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

  // ---- HOST side with a fake peer
  await c.eval("(()=>{window.__msgs=[];NET.role='host';NET.peers=[{readyState:'open',send:function(d){window.__msgs.push(JSON.parse(d));}}];return 1;})()");
  await c.eval("(()=>{S.current={type:'physical',text:'بلانك — دقيقة ونص',orig:'',warning:'',parsed:{kind:'time',seconds:90},player:currentPlayer()};renderChallenge();return 1;})()");
  await sleep(400);
  await c.shot(`${SHOTS}/1-challenge.png`);
  await c.tap('#btn-finish'); await sleep(500);
  console.log('host msgs after claim:', await c.eval("JSON.stringify(window.__msgs)"));
  console.log('WITNESS.on:', await c.eval("WITNESS.on"), '| screen:', await scr());
  await c.shot(`${SHOTS}/2-host-witness.png`);
  // a guest answers first
  await c.eval("hostOnMessage({t:'verdict', slot:1, yes:true}, NET.peers[0])"); await sleep(500);
  console.log('after guest yes -> screen:', await scr(), '| kicker:', await c.eval("$('done-kicker').textContent"), '| hist:', await c.eval("S.history.length"));
  console.log('msgs:', await c.eval("JSON.stringify(window.__msgs)"));
  // a second verdict must not double count
  const before = await c.eval("S.history.length + '|' + S.round.hints.length");
  await c.eval("hostOnMessage({t:'verdict', slot:2, yes:false}, NET.peers[0])"); await sleep(300);
  console.log('double answer ignored:', (await c.eval("S.history.length + '|' + S.round.hints.length")) === before);
  await c.shot(`${SHOTS}/3-host-done.png`);

  // ---- GUEST side
  await c.eval("(()=>{NET.role='guest';NET.slot=1;window.__sent=[];NET.dc={readyState:'open',send:function(d){window.__sent.push(JSON.parse(d));}};return 1;})()");
  await c.eval("guestOnMessage({t:'witness', on:true, ask:'أحمد عمل التحدي؟', note:'الوقت لسه فاضل 0:45'})");
  await sleep(400);
  console.log('guest screen:', await scr(), '| ask:', await c.eval("$('witness-ask').textContent"), '| note:', await c.eval("$('witness-note').textContent"));
  await c.shot(`${SHOTS}/4-guest-witness.png`);
  await c.tap('#btn-witness-no'); await sleep(300);
  console.log('guest sent:', await c.eval("JSON.stringify(window.__sent)"), '| state:', await c.eval("$('witness-state').textContent"));
  await c.shot(`${SHOTS}/5-guest-sent.png`);
  await c.eval("guestOnMessage({t:'witness', on:false, yes:false})"); await sleep(400);
  console.log('guest after resolve:', await scr());
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,5)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); server.kill(); }
