import { launch, sleep } from './cdp.mjs';
const ROOT='https://sahert-el3eed.github.io/tahady-el3eed/index.html';
const out={checks:{},errors:[]}; let c;
try{
  c = await launch();
  await c.navigate(ROOT);
  await c.eval('localStorage.clear()');
  await c.navigate(ROOT);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  await c.waitFor('document.querySelectorAll("#vote-grid .vote-card").length > 0');
  await sleep(500);
  for (let i=0;i<2;i++) await c.tap('#vote-grid .vote-card');
  await c.tap('#btn-vote-start');
  await c.tap('#btn-section-start');
  await c.eval("S.wallet={'أحمد':3000,'محمود':3000}; saveWallet();");
  await c.tap('#btn-draw'); await sleep(150);
  await c.tap('#btn-finish'); await sleep(150);
  await c.tap('#btn-did-yes'); await sleep(150);
  await c.tap('#btn-next'); await sleep(400);
  // real wrong guess through the input and the button
  await c.type('#inp-word','قققق');
  await c.tap('#btn-guess-word');
  await sleep(500);
  out.checks.guess = await c.eval("(()=>({statues:S.statues.slice(),msg:document.querySelector('#guess-msg').textContent,cls:document.querySelector('#statue-main').className}))()");
  // real shop tap: open the shop the way the UI does and buy a look
  await c.eval("(()=>{S.shopSel=currentPlayer();show('scr-shop');renderShop();return 1;})()");
  await sleep(600);
  const before = await c.eval("moneyOf(S.shopSel)");
  await c.eval("document.querySelector('.shop-card[data-item=\"lk-star\"]').scrollIntoView({block:'center'})");
  await sleep(400);
  await c.tap('.shop-card[data-item="lk-star"]');
  await sleep(500);
  out.checks.shopTap = await c.eval("(()=>({money:moneyOf(S.shopSel),look:equippedId(S.shopSel,'look'),owned:shopOf(S.shopSel).owned.slice()}))()");
  out.checks.moneyBefore = before;
  await c.tap('#btn-shop-close');
  await sleep(400);
  out.checks.afterClose = await c.eval("(()=>({active:document.querySelector('.screen.active').id}))()");
  // and the look shows on the guess stage
  await c.eval("(()=>{show('scr-guess');renderGuess();return 1;})()");
  await sleep(300);
  out.checks.stage = await c.eval("(()=>({cls:document.querySelector('#statue-main').className,img:getComputedStyle(document.querySelector('#statue-main .look-fill')).backgroundImage.split('/').pop()}))()");
  out.logs = c.logs.slice(-6);
}catch(e){ out.errors.push(String(e)); } finally { if(c) await c.close(); console.log(JSON.stringify(out,null,1)); }
