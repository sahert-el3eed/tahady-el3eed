import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', SHOTS = DIR + '/shots-live';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8821;
const BASE = process.env.BASE || 'https://sahert-el3eed.github.io/tahady-el3eed';
const server = BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;
const out = { base: ROOT, checks: {}, errors: [] };
const LOOKS = ['lk-ninja', 'lk-fire', 'lk-star', 'lk-king', 'lk-alien'];
let c;

const clip = async (path, sel, scale = 3) => {
  const r = await c.eval(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};})()`);
  const res = await c.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.width, height: r.height, scale } });
  fs.writeFileSync(path, Buffer.from(res.data, 'base64'));
  return path;
};
const setStatue = (n) => c.eval(`(()=>{S.statues[S.turn]=${n};save();renderGuess();return S.statues[S.turn];})()`);
const stageState = () => c.eval(`(()=>{
  const st=document.querySelector('#statue-main .st-stage');
  const f=document.querySelector('#statue-main .look-fill');
  const cs=getComputedStyle(f);
  const sr=st.getBoundingClientRect(), fr=f.getBoundingClientRect();
  return {statueClass:document.querySelector('#statue-main').className,
    fillDisplay:cs.display, mask:(cs.maskImage||'').slice(0,90),
    stage:Math.round(sr.width)+'x'+Math.round(sr.height),
    fillBox:Math.round(fr.width)+'x'+Math.round(fr.height),
    img:cs.backgroundImage.replace(/^url\\("?/,'').replace(/"?\\)$/,'').split('/').pop(),
    piecesOn:document.querySelectorAll('#statue-main .piece.on').length,
    pieceDisplay:getComputedStyle(document.querySelector('#statue-main .piece')).display,
    caption:(document.querySelector('#statue-caption')||{}).textContent};})()`);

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

  out.checks.player = await c.eval('currentPlayer()');

  for (const id of LOOKS) {
    const bought = await c.eval(`(()=>{const n=currentPlayer();const r=buyItem(n,'${id}');renderGuess();return {res:r,equipped:equippedId(n,'look'),money:moneyOf(n)};})()`);
    out.checks['buy-' + id] = bought;
    await sleep(220);
    for (let n = 0; n <= 4; n++) {
      await setStatue(n);
      await sleep(160);
      out.checks[`${id}-${n}`] = await stageState();
      await clip(`${SHOTS}/${id}-${n}.png`, '.stage', 3);
      if (n === 1 || n === 4) await c.shot(`${SHOTS}/full-${id}-${n}.png`);
    }
    // what the losing player is told
    out.checks[`${id}-msg`] = await c.text('#guess-msg');
  }

  // one real wrong guess on a look player, through the input box
  await c.eval("(()=>{const i=S.turn;S.statues[i]=0;S.guessMade=false;save();renderGuess();return 1;})()");
  await c.type('#inp-word', 'قققق');
  await c.eval("document.querySelector('#btn-guess-word').click()");
  await sleep(400);
  out.checks.realGuess = await c.eval("(()=>({statues:S.statues.slice(),msg:document.querySelector('#guess-msg').textContent,st:document.querySelector('#statue-main').className}))()");
  await clip(`${SHOTS}/real-guess-1.png`, '.stage', 3);

  // cowboy path: switch the look back to the base cowboy, with a bought hat on top
  await c.eval("(()=>{const n=currentPlayer();buyItem(n,'lk-cowboy');const b=buyItem(n,'st-gold');const t=toggleEquip(n,'lk-cowboy');const t2=toggleEquip(n,'st-gold');return {b,t,t2,look:equippedId(n,'look'),statue:equippedId(n,'statue')};})()");
  out.checks.cowboySwitch = await c.eval("(()=>({look:equippedId(currentPlayer(),'look'),statue:equippedId(currentPlayer(),'statue')}))()");
  for (const n of [0, 1, 4]) {
    await setStatue(n); await sleep(180);
    out.checks['cowboy-' + n] = await stageState();
    await clip(`${SHOTS}/cowboy-${n}.png`, '.stage', 3);
  }

  // shop grid + avatars
  await c.eval("show('scr-shop'); renderShop();");
  await sleep(600);
  await c.eval(`(()=>{const p=document.querySelector('#scr-shop .pad.scroll')||document.querySelector('#scr-shop .scroll');p.scrollTop=p.scrollHeight;return 1;})()`);
  await sleep(400);
  await sleep(700);
  out.checks.shopImgs = await c.eval(`(()=>{const a=[...document.querySelectorAll('.shop-card')].map(card=>({id:card.dataset.item,img:(()=>{const i=card.querySelector('.s-img');return i?(i.complete&&i.naturalWidth>0?i.naturalWidth+'x'+i.naturalHeight:'missing'):'none';})()}));return a;})()`);
  await c.shot(`${SHOTS}/shop-grid.png`);
  out.checks.chipAvatars = await c.eval(`(()=>{const i=[...document.querySelectorAll('.shop-chip .chip-av img')];return i.map(x=>x.complete&&x.naturalWidth>0?x.naturalWidth+'x'+x.naturalHeight:'missing');})()`);
  await c.eval("(()=>{S.statues[S.turn]=1;save();renderTurn();return 1;})()"); await sleep(400);
  out.checks.turnAvatar = await c.eval(`(()=>{const i=document.querySelector('#turn-avatar img');return i?(i.complete&&i.naturalWidth>0?i.naturalWidth+'x'+i.naturalHeight:'missing'):'none';})()`);
  await c.shot(`${SHOTS}/turn-avatar.png`);
  await c.eval("show('scr-guess'); renderGuess();"); await sleep(300);
  out.logs = c.logs.slice(-8);
} catch (e) {
  out.errors.push(String(e));
  if (c) { try { await c.shot(`${SHOTS}/99-error.png`); } catch (e2) {} }
} finally {
  if (c) await c.close();
  server.kill();
  fs.writeFileSync(SHOTS + '/result.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}
