import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const DIR='/downloads/tahady', SHOTS=DIR+'/shots-eid-live';
fs.mkdirSync(SHOTS,{recursive:true});
const PORT=8827;
const BASE=process.env.BASE||'https://sahert-el3eed.github.io/tahady-el3eed';
const server = BASE?{kill(){}}:spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(BASE?0:700);
const ROOT=BASE||`http://127.0.0.1:${PORT}`;
const out={checks:{},errors:[]}; let c;
const clip = async (path, sel, scale=3) => {
  const r = await c.eval(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};})()`);
  const res = await c.send('Page.captureScreenshot',{format:'png',clip:{...r,scale}});
  fs.writeFileSync(path, Buffer.from(res.data,'base64'));
};
try{
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  await sleep(600);
  await c.shot(`${SHOTS}/home.png`);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود','سارة']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.shot(`${SHOTS}/setup.png`);
  await c.tap('#btn-start');
  await c.waitFor('document.querySelectorAll("#vote-grid .vote-card").length > 0');
  await sleep(700);
  await c.shot(`${SHOTS}/vote.png`);
  for (let i=0;i<3;i++) await c.tap('#vote-grid .vote-card');
  await c.tap('#btn-vote-start');
  await c.tap('#btn-section-start');
  await c.eval("S.wallet={'أحمد':3000,'محمود':3000,'سارة':3000}; saveWallet();");
  await c.tap('#btn-draw'); await sleep(150);
  await c.tap('#btn-finish'); await sleep(150);
  await c.tap('#btn-did-yes'); await sleep(150);
  await c.tap('#btn-next'); await sleep(500);
  // cowboy at 2 wrongs
  await c.eval("(()=>{S.statues[S.turn]=2;save();renderGuess();return 1;})()");
  await sleep(350);
  await c.shot(`${SHOTS}/guess-cowboy2.png`);
  await clip(`${SHOTS}/stage-cowboy2.png`, '.stage', 3);
  // king look at 2 wrongs
  out.checks.buy = await c.eval("(()=>{const n=currentPlayer();return [buyItem(n,'lk-king'),equippedId(n,'look')];})()");
  await c.eval("(()=>{S.statues[S.turn]=2;save();renderGuess();return 1;})()");
  await sleep(400);
  await c.shot(`${SHOTS}/guess-king2.png`);
  await clip(`${SHOTS}/stage-king2.png`, '.stage', 3);
  await c.eval("(()=>{S.statues[S.turn]=4;save();renderGuess();return 1;})()");
  await sleep(350);
  await c.shot(`${SHOTS}/guess-king4.png`);
  // shop
  await c.eval("(()=>{show('scr-shop');renderShop();return 1;})()");
  await sleep(700);
  await c.shot(`${SHOTS}/shop-top.png`);
  await c.eval("(()=>{const p=document.querySelector('#scr-shop .pad.scroll');p.scrollTop=p.scrollHeight;return 1;})()");
  await sleep(400);
  await c.shot(`${SHOTS}/shop-looks.png`);
  out.logs = c.logs.slice(-5);
}catch(e){ out.errors.push(String(e)); if(c){ try{ await c.shot(`${SHOTS}/99-error.png`);}catch(e2){} } }
finally{ if(c) await c.close(); server.kill(); fs.writeFileSync(SHOTS+'/result.json', JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1)); }
