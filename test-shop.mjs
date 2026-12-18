import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady';
const SHOTS = DIR + '/shots-shop';
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 8793;
const BASE = process.env.BASE || '';
const server = BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;

const out = { checks: {}, errors: [] };
let c;
const click = (sel) => c.eval(`document.querySelector(${JSON.stringify(sel)}).click()`);
const tapIn = async (sel) => { await c.eval(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center'})`); await sleep(120); await c.tap(sel); };
try {
  c = await launch();
  await c.navigate(`${ROOT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`${ROOT}/index.html`);

  out.checks.startsAtZero = await c.eval("moneyOf('أحمد')");
  out.checks.entryShown = await c.visible('#scr-entry');
  await c.tap('#btn-mode-local');
  out.checks.setupShown = await c.visible('#scr-setup');

  // ---- setup
  for (const p of ['أحمد', 'محمود', 'سارة']) {
    await c.type('#inp-name', p);
    await c.tap('#btn-add');
  }
  await c.tap('#btn-start');
  out.checks.voteShown = await c.visible('#scr-vote');
  for (let i = 0; i < 3; i++) await c.tap('#vote-grid .vote-card');
  await c.tap('#btn-vote-start');
  await c.tap('#btn-section-start');
  out.checks.turnShown = await c.visible('#scr-turn');
  out.checks.turnMoneyChip = await c.text('#turn-money');
  await c.shot(`${SHOTS}/01-turn-wallet.png`);

  // ---- play 12 rounds, each round the current player wins it
  const rounds = [];
  for (let r = 0; r < 12; r++) {
    const who = await c.text('#turn-name');
    await click('#btn-draw');
    await sleep(120);
    await click('#btn-finish');
    await sleep(80);
    await click('#btn-did-yes');
    await sleep(80);
    await click('#btn-next');
    await sleep(150);
    const word = await c.eval('S.round.word');
    const moneyBefore = await c.eval(`moneyOf(${JSON.stringify(who)})`);
    await c.type('#inp-word', word);
    await c.tap('#btn-guess-word');
    const moneyAfter = await c.eval(`moneyOf(${JSON.stringify(who)})`);
    const banner = await c.text('#round-banner');
    rounds.push({ who, word, moneyBefore, moneyAfter, banner });
    if (r === 0) await c.shot(`${SHOTS}/02-win-banner.png`);
    await click('#btn-guess-next');
    await sleep(150);
  }
  out.rounds = rounds;
  out.checks.firstWinPays = rounds[0].moneyAfter - rounds[0].moneyBefore;
  out.checks.everyWinPays = rounds.every(r => r.moneyAfter - r.moneyBefore === 25);
  out.checks.wallets = await c.eval('JSON.stringify(S.wallet)');

  // ---- open shop from the turn screen
  const shopper = await c.text('#turn-name');
  out.shopper = shopper;
  await c.tap('#btn-wallet');
  out.checks.shopShown = await c.visible('#scr-shop');
  out.checks.shopName = await c.text('#shop-name');
  out.checks.shopMoney = await c.text('#shop-money');
  out.checks.itemCount = await c.eval('document.querySelectorAll(".shop-card").length');
  out.checks.priceList = await c.eval('JSON.stringify(SHOP_ITEMS.map(i=>[i.name,i.price]))');
  await c.shot(`${SHOTS}/03-shop.png`);

  // ---- try to buy something too expensive
  const before = await c.eval(`moneyOf(${JSON.stringify(shopper)})`);
  await tapIn('.shop-card[data-item="st-neon"]');
  out.checks.poorBlocked = await c.eval(`moneyOf(${JSON.stringify(shopper)})`) === before
    && !(await c.eval(`owns(${JSON.stringify(shopper)},'st-neon')`));

  // ---- buy the gold hat
  await tapIn('.shop-card[data-item="st-gold"]');
  await sleep(150);
  out.checks.afterHatMoney = await c.eval(`moneyOf(${JSON.stringify(shopper)})`);
  out.checks.hatOwned = await c.eval(`owns(${JSON.stringify(shopper)},'st-gold')`);
  out.checks.hatEquipped = await c.eval(`equippedId(${JSON.stringify(shopper)},'statue')`);
  await c.shot(`${SHOTS}/04-shop-after-buy.png`);

  // ---- buy a look
  await tapIn('.shop-card[data-item="lk-cowboy"]');
  await sleep(150);
  out.checks.afterLookMoney = await c.eval(`moneyOf(${JSON.stringify(shopper)})`);
  out.checks.lookEquipped = await c.eval(`equippedId(${JSON.stringify(shopper)},'look')`);
  await c.shot(`${SHOTS}/05-shop-two-items.png`);

  // ---- back to the turn screen: wallet + avatar
  await c.tap('#btn-shop-close');
  await sleep(150);
  out.checks.backToTurn = await c.visible('#scr-turn');
  out.checks.turnMoneyAfter = await c.text('#turn-money');
  out.checks.turnAvatar = await c.text('#turn-avatar');
  await c.shot(`${SHOTS}/06-turn-look.png`);

  // ---- leaderboard
  await c.tap('#btn-board');
  await sleep(150);
  out.checks.boardMoney = await c.text('#board-list li .b-money');
  out.checks.boardHasShopBtn = await c.visible('#btn-board-shop');
  await c.shot(`${SHOTS}/07-board.png`);
  await c.tap('#btn-board-close');
  await sleep(120);

  // ---- statue on the guess screen, with a wrong guess so the hat shows
  await click('#btn-draw');
  await sleep(120);
  await click('#btn-finish');
  await sleep(80);
  await click('#btn-did-yes');
  await sleep(80);
  await click('#btn-next');
  await sleep(150);
  const statueClassBefore = await c.eval("document.getElementById('statue-main').className");
  await c.type('#inp-word', 'كلمة غلط خالص');
  await c.tap('#btn-guess-word');
  await sleep(200);
  out.checks.statueClass = await c.eval("document.getElementById('statue-main').className");
  out.checks.hatVisible = await c.eval("document.getElementById('pc-hat').classList.contains('on')");
  out.checks.guessPlayer = await c.text('#guess-player');
  await c.shot(`${SHOTS}/08-statue-hat.png`);

  // ---- reload: money + purchases survive
  await c.navigate(`${ROOT}/index.html`);
  await sleep(300);
  out.checks.afterReload = await c.eval(`JSON.stringify({money:moneyOf(${JSON.stringify(shopper)}),shop:shopOf(${JSON.stringify(shopper)}),wallet:S.wallet})`);
  out.checks.reloadTurnMoney = await c.text('#turn-money');
  out.checks.reloadAvatar = await c.text('#turn-avatar');
  await click('#btn-draw');
  await sleep(120);
  await click('#btn-finish');
  await sleep(80);
  await click('#btn-did-yes');
  await sleep(80);
  await click('#btn-next');
  await sleep(200);
  out.checks.reloadStatueClass = await c.eval("document.getElementById('statue-main').className");
  out.checks.reloadGuessPlayer = await c.text('#guess-player');
  await c.shot(`${SHOTS}/09-after-reload.png`);

  out.logs = c.logs.slice(-12);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  if (c) { try { await c.shot(`${SHOTS}/99-error.png`); } catch (e2) {} }
} finally {
  if (c) await c.close();
  server.kill();
}
console.log(JSON.stringify(out, null, 1));
