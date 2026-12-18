import { launch, sleep } from './cdp.mjs';
import fs from 'node:fs';
const SHOTS='/downloads/tahady/shots-rounds-live';
fs.mkdirSync(SHOTS,{recursive:true});
const BASE='https://sahert-el3eed.github.io/tahady-el3eed';
const c=await launch();
const st=async(tag)=>console.log(tag, JSON.stringify(await c.eval(`(()=>{const r=S.round;return {turn:S.turn,player:currentPlayer(),statues:S.statues,lapSeen:S.lapSeen,round:r?{done:r.done,result:r.result,reason:r.reason,hints:r.hints.length}:null};})()`)));
const fin = "(()=>{ if(!$('mod-free').hidden){ $('btn-finish').click(); } else if(!$('mod-timer').hidden){ T.total=1; T.elapsed=1; T.done=true; askDid(); } else { R.count=R.target; R.done=true; askDid(); } return 1; })()";
try{
  await c.navigate(`${BASE}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${BASE}/index.html?cb=`+Date.now());
  await sleep(1200);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود','سارة']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start'); await sleep(500);
  for (let i=0;i<3;i++){ await c.tap('#vote-grid .vote-card'); await sleep(150); }
  await c.tap('#btn-vote-start'); await sleep(500);
  await c.tap('#btn-section-start'); await sleep(700);
  await c.shot(`${SHOTS}/1-turn.png`);
  // A: challenge -> hint -> done screen (two choices)
  await c.tap('#btn-draw'); await sleep(400);
  await c.eval(fin); await sleep(300);
  await c.tap('#btn-did-yes'); await sleep(500);
  await c.shot(`${SHOTS}/2-done.png`);
  // guess screen with helps + pass
  await c.tap('#btn-next'); await sleep(600);
  await c.shot(`${SHOTS}/3-guess.png`);
  // pass -> next player's turn screen with the helps panel
  await c.tap('#btn-pass-guess'); await sleep(600);
  await st('after-pass');
  await c.shot(`${SHOTS}/4-turn-helps.png`);
  // B wrong guess, C wrong guess -> lap closes
  for (const n of [2,3]){
    await c.tap('#btn-draw'); await sleep(400);
    await c.eval(fin); await sleep(300);
    await c.tap('#btn-did-yes'); await sleep(400);
    await c.tap('#btn-next'); await sleep(500);
    await c.type('#inp-word','غلط'+n); await c.tap('#btn-guess-word'); await sleep(400);
    await c.tap('#btn-guess-next'); await sleep(700);
  }
  await st('lap-end');
  await c.shot(`${SHOTS}/5-lap-end.png`);
  console.log('banner:', await c.eval("$('round-banner').innerText.replace(/\\n/g,' / ')"));
  await c.tap('#btn-guess-next'); await sleep(700);
  await st('new-round');
  console.log('players-state:', await c.eval("$('players-state').textContent"));
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,6)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); }
