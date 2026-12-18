import { launch, sleep } from './cdp.mjs';
import { spawn } from 'node:child_process';
const PORT=8893;
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:'/downloads/tahady',stdio:'ignore'});
await sleep(800);
const c=await launch();
try{
  await c.navigate(`http://127.0.0.1:${PORT}/index.html`);
  await c.eval('localStorage.clear()');
  await c.navigate(`http://127.0.0.1:${PORT}/index.html`);
  await sleep(400);
  await c.tap('#btn-mode-local');
  for (const p of ['أحمد','محمود']) { await c.type('#inp-name', p); await c.tap('#btn-add'); }
  await c.tap('#btn-start'); await sleep(300);
  await c.tap('#vote-grid .vote-card'); await c.tap('#vote-grid .vote-card'); await sleep(200);
  await c.tap('#btn-vote-start'); await sleep(300);
  await c.tap('#btn-section-start'); await sleep(500);
  await c.eval("renderBoard()"); await sleep(400);
  console.log('board ok, rows:', await c.eval("document.querySelectorAll('#board-list li, .board li').length"));
  await c.eval("renderHistory(); show('scr-history')"); await sleep(300);
  console.log('history ok:', await c.eval("$('history-list').children.length"));
  console.log('errors:', JSON.stringify(c.logs.filter(l=>/error/i.test(l)).slice(0,6)));
} catch(e){ console.log('ERR', e.message); }
finally { await c.close(); server.kill(); }
