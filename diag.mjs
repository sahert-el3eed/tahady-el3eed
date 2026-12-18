import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
const DIR='/downloads/tahady', PORT=8825;
const server = spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:DIR,stdio:'ignore'});
await sleep(700);
const c = await launch();
try{
  await c.navigate(`http://127.0.0.1:${PORT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`http://127.0.0.1:${PORT}/index.html`);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start');
  await c.waitFor('document.querySelectorAll("#vote-grid .vote-card").length > 0');
  await sleep(400);
  for (let i=0;i<2;i++) await c.tap('#vote-grid .vote-card');
  await c.tap('#btn-vote-start'); await c.tap('#btn-section-start');
  await c.eval("S.wallet={'أحمد':3000,'محمود':3000}; saveWallet(); show('scr-shop'); renderShop();");
  await sleep(700);
  await c.eval("(()=>{const p=document.querySelector('#scr-shop .pad.scroll');p.scrollTop=p.scrollHeight;return 1;})()");
  await sleep(400);
  console.log(JSON.stringify(await c.eval(`(()=>{
    const out=[];
    document.querySelectorAll('#scr-shop *').forEach(e=>{
      const r=e.getBoundingClientRect(); const cs=getComputedStyle(e);
      if (r.height<=0) return;
      const hits = Math.abs(r.bottom-97)<6 || Math.abs(r.top-97)<6;
      if (!hits) return;
      out.push({cls:e.className.toString().slice(0,40), tag:e.tagName, top:Math.round(r.top), bottom:Math.round(r.bottom),
        bb:cs.borderBottomWidth+' '+cs.borderBottomColor, bt:cs.borderTopWidth+' '+cs.borderTopColor,
        bg:cs.backgroundImage.slice(0,40)});
    });
    return out;
  })()`), null, 1));
}catch(e){ console.log('ERR', String(e)); } finally { await c.close(); server.kill(); }
