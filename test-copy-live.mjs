import { launch, sleep } from './cdp.mjs';
import fs from 'node:fs';
const SHOTS='/downloads/tahady/shots-copy-live';
fs.mkdirSync(SHOTS,{recursive:true});
const BASE='https://sahert-el3eed.github.io/tahady-el3eed';
const c=await launch();
try{
  await c.navigate(`${BASE}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${BASE}/index.html?cb=`+Date.now());
  await sleep(1400);
  await c.shot(`${SHOTS}/1-entry.png`);

  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود','سارة']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start'); await sleep(400);
  for (let i=0;i<3;i++){ await c.tap('#vote-grid .vote-card'); await sleep(150); }
  await c.tap('#btn-vote-start'); await sleep(400);
  await c.shot(`${SHOTS}/2-section.png`);
  await c.tap('#btn-section-start'); await sleep(600);

  // real draw until a physical (timed/reps) challenge shows up
  for (let i=0;i<12;i++){
    const t = await c.eval("(()=>{drawChallenge();return S.current?S.current.type:null;})()");
    await sleep(250);
    if (t === 'physical') break;
    await c.eval("(()=>{ if(!$('mod-free').hidden){ $('btn-finish').click(); $('btn-did-no').click(); } else if(!$('mod-timer').hidden){ T.total=1;T.elapsed=1;T.done=true;askDid();$('btn-did-no').click(); } else { R.count=R.target;R.done=true;askDid();$('btn-did-no').click(); } return 1;})()");
    await sleep(300);
    await c.eval("(()=>{ if($('btn-next')) $('btn-next').click(); return 1;})()");
    await sleep(200);
    await c.eval("renderTurn()");
    await sleep(200);
  }
  console.log('card text:', await c.eval("$('ch-text').textContent"), '| badge:', await c.eval("$('ch-badge').textContent"), '| timer:', await c.eval("$('timer-digits').textContent"));
  await c.shot(`${SHOTS}/3-challenge.png`);

  // the room decides
  await c.tap('#btn-finish'); await sleep(500);
  await c.shot(`${SHOTS}/4-host-witness.png`);
  await c.tap('#btn-did-yes'); await sleep(500);
  await c.shot(`${SHOTS}/5-done.png`);

  // shop
  await c.eval("(()=>{S.wallet={'أحمد':3000,'محمود':3000,'سارة':3000};saveWallet();openShop('turn');return 1;})()");
  await sleep(700);
  await c.shot(`${SHOTS}/6-shop.png`);

  // guest phone witness screen, rendered by the live code from a host message
  await c.eval("(()=>{NET.role='guest';NET.slot=1;guestOnMessage({t:'witness',on:true,ask:'أحمد عمل التحدي؟',note:'الوقت لسه فاضل 1:12'});return 1;})()");
  await sleep(500);
  await c.shot(`${SHOTS}/7-guest-witness.png`);
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,5)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); }
