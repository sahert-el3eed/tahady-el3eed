import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const DIR = '/downloads/tahady', PORT = 8797, SHOTS = DIR + '/shots-net-shop';
fs.mkdirSync(SHOTS, { recursive: true });
const BASE = process.env.BASE || '';
const server = BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: DIR, stdio: 'ignore' });
await sleep(BASE ? 0 : 700);
const ROOT = BASE || `http://127.0.0.1:${PORT}`;

const out = { checks: {}, errors: [] };
let host = null, guest = null;
try {
  host = await launch();
  await host.navigate(`${ROOT}/index.html`);
  await host.eval('localStorage.clear()');
  await host.navigate(`${ROOT}/index.html`);
  await host.tap('#btn-mode-qr');
  await host.waitFor('typeof NET !== "undefined" && NET.lastCode && NET.lastCode.length > 20', 20000);
  const offer = await host.eval('NET.lastCode');

  guest = await launch();
  await guest.navigate(`${ROOT}/index.html#join=${offer}`);
  await guest.waitFor('typeof NET !== "undefined" && NET.answerCode && NET.answerCode.length > 20', 20000);
  const answer = await guest.eval('NET.answerCode');
  await host.eval(`netAcceptAnswer(${JSON.stringify(answer)})`);
  await host.waitFor('NET.connected === true', 25000);
  await guest.waitFor('NET.connected === true', 25000);
  out.checks.connected = await host.eval('NET.peers.length');

  // host adds a second team slot so there are two players, then starts
  await host.tap('#btn-net-start');
  await sleep(900);
  out.checks.hostPlayers = await host.eval('JSON.stringify(S.players)');
  // host votes for everyone left, then starts the round
  for (let i = 0; i < 4; i++) {
    const done = await host.eval('S.voter >= S.players.length');
    if (done) break;
    await host.eval(`document.querySelector('[data-section="veg"]').click()`);
    await sleep(250);
  }
  await host.tap('#btn-vote-start');
  await sleep(300);
  await host.tap('#btn-section-start');
  await sleep(900);
  out.checks.guestOnGuess = await guest.visible('#scr-guess');
  out.checks.guestPlayerName = await guest.text('#guess-player');

  // guest guesses the word; the host must pay the team
  const word = await host.eval('S.round.word');
  const teamName = await guest.eval('S.players[NET.slot]');
  out.teamName = teamName;
  out.checks.moneyBefore = await host.eval(`moneyOf(${JSON.stringify(teamName)})`);
  await guest.type('#inp-word', word);
  await guest.tap('#btn-guess-word');
  await sleep(1200);
  out.checks.hostMoneyAfter = await host.eval(`moneyOf(${JSON.stringify(teamName)})`);
  out.checks.hostWallet = await host.eval('JSON.stringify(S.wallet)');
  out.checks.guestBanner = await guest.text('#round-banner');
  out.checks.guestRoundDone = await guest.eval('S.round && S.round.done');
  await guest.shot(`${SHOTS}/01-guest-win.png`);
  await host.shot(`${SHOTS}/02-host-win.png`);

  // host opens the shop from the turn screen and buys a hat for the team
  await host.eval(`document.getElementById('btn-guess-next').click()`);
  await sleep(300);
  await host.tap('#btn-wallet');
  await sleep(300);
  out.checks.shopShown = await host.visible('#scr-shop');
  out.checks.shopName = await host.text('#shop-name');
  out.checks.shopMoney = await host.text('#shop-money');
  await host.shot(`${SHOTS}/03-host-shop.png`);
  // top up so there is enough for the hat, using a real second win instead of a shortcut
  const bal = await host.eval(`moneyOf(${JSON.stringify(teamName)})`);
  out.balanceAtShop = bal;
  if (bal < 40) {
    // play one more round and let the same team win it, so money comes from a real win
    await host.eval("closeShop()");
    await sleep(200);
    await host.eval("document.getElementById('btn-draw').click()");
    await sleep(150);
    await host.eval("document.getElementById('btn-finish').click()");
    await sleep(100);
    await host.eval("document.getElementById('btn-did-yes').click()");
    await sleep(100);
    await host.eval("document.getElementById('btn-next').click()");
    await sleep(600);
    const w2 = await host.eval('S.round.word');
    // whoever's turn it is now: make the guest guess so the guest's team earns it
    if (await guest.eval('!!(S.round && !S.round.done)')) {
      await guest.type('#inp-word', w2);
      await guest.eval("document.getElementById('inp-word').value=" + JSON.stringify(w2));
      await guest.eval("guessWhole()");
      await sleep(1200);
    }
    out.checks.moneyAfterSecond = await host.eval(`moneyOf(${JSON.stringify(teamName)})`);
    out.checks.hostWallet2 = await host.eval('JSON.stringify(S.wallet)');
    await host.eval(`document.getElementById('btn-guess-next').click()`);
    await sleep(300);
    await host.tap('#btn-wallet');
    await sleep(300);
    out.checks.shopMoney2 = await host.text('#shop-money');
    out.checks.shopName2 = await host.text('#shop-name');
  }
  await host.shot(`${SHOTS}/04-host-shop-ready.png`);
  const richTeam = await host.text('#shop-name');
  out.richTeam = richTeam;
  const richMoney = await host.eval(`moneyOf(${JSON.stringify(richTeam)})`);
  out.checks.richMoney = richMoney;
  await host.eval(`document.querySelector('.shop-card[data-item="st-gold"]').scrollIntoView({block:'center'})`);
  await sleep(150);
  await host.tap('.shop-card[data-item="st-gold"]');
  await sleep(400);
  out.checks.afterBuyMoney = await host.eval(`moneyOf(${JSON.stringify(richTeam)})`);
  out.checks.equipped = await host.eval(`equippedId(${JSON.stringify(richTeam)},'statue')`);
  await host.shot(`${SHOTS}/05-host-shop-bought.png`);

  // the guest phone must show the bought statue for its own team
  await host.eval(`document.getElementById('btn-shop-close').click()`);
  await sleep(300);
  await host.eval("document.getElementById('btn-draw').click()");
  await sleep(150);
  await host.eval("document.getElementById('btn-finish').click()");
  await sleep(100);
  await host.eval("document.getElementById('btn-did-yes').click()");
  await sleep(100);
  await host.eval("document.getElementById('btn-next').click()");
  await sleep(900);
  out.checks.guestStatueClass = await guest.eval("document.getElementById('statue-main').className");
  out.checks.guestSlotName = await guest.eval('S.players[NET.slot]');
  // a wrong guess from the guest so the statue builds and the bought hat shows
  await guest.type('#inp-word', 'كلمة غلط');
  await guest.eval("guessWhole()");
  await sleep(1200);
  out.checks.guestHatOn = await guest.eval("document.getElementById('pc-hat').classList.contains('on')");
  out.checks.guestStatueClass2 = await guest.eval("document.getElementById('statue-main').className");
  await guest.shot(`${SHOTS}/06-guest-statue.png`);
  out.checks.guestShopUnknown = await guest.eval("typeof S.shop === 'object'");

  out.logs = (host.logs || []).concat(guest.logs || []).slice(0, 10);
} catch (e) {
  out.errors.push(String(e && e.stack || e));
  try { if (host) await host.shot(`${SHOTS}/99-host-error.png`); } catch (e2) {}
  try { if (guest) await guest.shot(`${SHOTS}/99-guest-error.png`); } catch (e2) {}
} finally {
  if (host) await host.close();
  if (guest) await guest.close();
  server.kill('SIGKILL');
}
console.log(JSON.stringify(out, null, 1));
