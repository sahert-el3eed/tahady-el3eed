import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-look';
const PORT = 8817;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(700);
const ROOT = `http://127.0.0.1:${PORT}`;
const out = { checks: {}, errors: [] };
let c;
const clip = async (path, sel, scale = 3) => {
  const r = await c.eval(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};})()`);
  const res = await c.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.width, height: r.height, scale } });
  fs.writeFileSync(path, Buffer.from(res.data, 'base64'));
};
try {
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد', 'محمود', 'سارة']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  await c.waitFor('document.querySelectorAll("#vote-grid .vote-card").length > 0');
  await sleep(500);
  for (let i = 0; i < 3; i++) await c.tap('#vote-grid .vote-card');
  await c.tap('#btn-vote-start');
  await c.tap('#btn-section-start');
  await c.eval("S.wallet={'أحمد':3000,'محمود':3000,'سارة':3000}; saveWallet();");
  await c.tap('#btn-draw'); await sleep(150);
  await c.tap('#btn-finish'); await sleep(150);
  await c.tap('#btn-did-yes'); await sleep(150);
  await c.tap('#btn-next'); await sleep(400);

  out.checks.buy = await c.eval("(()=>{const n=currentPlayer();return [buyItem(n,'lk-ninja'),equippedId(n,'look')];})()");
  await c.eval("(()=>{S.statues[S.turn]=3;save();renderGuess();return 1;})()");
  await c.type('#inp-word', 'قققق');
  await c.eval("document.querySelector('#btn-guess-word').click()");
  await sleep(400);
  out.checks.outMsg = await c.eval("(()=>({msg:document.querySelector('#guess-msg').textContent,cls:document.querySelector('#statue-main').className,statues:S.statues.slice()}))()");
  await clip(`${SHOTS}/real-out-ninja.png`, '.stage', 3);

  await c.eval("(()=>{const n=currentPlayer();const a=buyItem(n,'lk-cowboy');const b=buyItem(n,'st-gold');return {a,b};})()");
  out.checks.cowboyEquip = await c.eval("(()=>({look:equippedId(currentPlayer(),'look'),statue:equippedId(currentPlayer(),'statue')}))()");
  for (const n of [0, 1, 4]) {
    await c.eval(`(()=>{S.statues[S.turn]=${n};save();renderGuess();return 1;})()`);
    await sleep(200);
    out.checks['cowboy-' + n] = await c.eval(`(()=>{const st=document.querySelector('#statue-main');const h=st.querySelector('.st-head-item');return {cls:st.className,stage:Math.round(st.querySelector('.st-stage').getBoundingClientRect().width),piecesOn:st.querySelectorAll('.piece.on').length,headDisplay:getComputedStyle(h).display,headBg:getComputedStyle(h).backgroundImage.split('/').pop(),caption:document.querySelector('#statue-caption').textContent};})()`);
    await clip(`${SHOTS}/cowboy2-${n}.png`, '.stage', 3);
  }

  await c.eval("(()=>{S.statues[S.turn]=1;save();renderTurn();return 1;})()");
  await sleep(300);
  out.checks.turnAvatar = await c.eval(`(()=>{const i=document.querySelector('#turn-avatar img');return {found:!!i,size:i?i.naturalWidth+'x'+i.naturalHeight:null,box:i?Math.round(i.getBoundingClientRect().width)+'x'+Math.round(i.getBoundingClientRect().height):null};})()`);
  await c.shot(`${SHOTS}/turn-avatar.png`);
  await clip(`${SHOTS}/turn-avatar-zoom.png`, '#turn-avatar', 4);
  await c.eval("(()=>{show('scr-guess');return 1;})()");
  await sleep(200);
  await c.tap('#btn-wallet');
  await sleep(700);
  out.checks.chips = await c.eval(`(()=>{const a=[...document.querySelectorAll('.shop-chip')];return a.map(x=>({t:x.innerText.trim(),img:(()=>{const i=x.querySelector('img');return i?(i.complete&&i.naturalWidth>0?'ok':'missing'):'none';})()}));})()`);
  await c.shot(`${SHOTS}/shop-grid2.png`);
  out.logs = c.logs.slice(-6);
} catch (e) {
  out.errors.push(String(e));
  if (c) { try { await c.shot(`${SHOTS}/99-error2.png`); } catch (e2) {} }
} finally {
  if (c) await c.close();
  server.kill();
  fs.writeFileSync(SHOTS + '/result2.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}
