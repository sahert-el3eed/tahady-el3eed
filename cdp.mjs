// Minimal CDP driver: launch headless Chrome, emulate a phone, tap real coordinates.
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export async function launch({ width = 390, height = 844, dpr = 2, port } = {}) {
  port = port || 9333 + Math.floor(Math.random() * 400);
  const profile = `/tmp/cdp-prof-${port}-${Date.now()}`;
  const args = [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--autoplay-policy=no-user-gesture-required',
    '--disable-features=WebRtcHideLocalIpsWithMdns',
    `--window-size=${width},${height}`, 'about:blank'
  ];
  const proc = spawn('/usr/bin/google-chrome', args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let target = null;
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      target = list.find(t => t.type === 'page');
      if (target) break;
    } catch (e) {}
    await sleep(150);
  }
  if (!target) throw new Error('chrome did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const conn = new Conn(ws);
  await conn.send('Page.enable');
  await conn.send('Runtime.enable');
  await conn.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: true });
  await conn.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  conn.close = async () => { try { ws.close(); } catch (e) {} try { proc.kill('SIGKILL'); } catch (e) {} };
  conn.port = port;
  return conn;
}

class Conn {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.logs = [];
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
      } else if (m.method === 'Runtime.consoleAPICalled') {
        this.logs.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
      } else if (m.method === 'Runtime.exceptionThrown') {
        this.logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise, userGesture: true });
    if (r.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
  async navigate(url) {
    await this.send('Page.navigate', { url });
    await this.waitFor('document.readyState === "complete"', 20000);
    await sleep(250);
  }
  async waitFor(expr, timeout = 8000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try { if (await this.eval(expr)) return true; } catch (e) {}
      await sleep(100);
    }
    throw new Error('timeout waiting for: ' + expr);
  }
  async rect(sel) {
    const r = await this.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height,visible:b.width>0&&b.height>0};})()`);
    if (!r || !r.visible) throw new Error('not tappable: ' + sel + ' ' + JSON.stringify(r));
    return r;
  }
  async tap(sel) {
    const r = await this.rect(sel);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await sleep(30);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await sleep(120);
  }
  async type(sel, text) {
    await this.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.value=${JSON.stringify(text)};e.dispatchEvent(new Event('input',{bubbles:true}));return e.value;})()`);
  }
  async shot(path) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path, Buffer.from(r.data, 'base64'));
    return path;
  }
  text(sel) {
    return this.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return e?e.innerText.trim():null;})()`);
  }
  visible(sel) {
    return this.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;const s=getComputedStyle(e);const b=e.getBoundingClientRect();return s.display!=='none'&&!e.hidden&&b.width>0&&b.height>0;})()`);
  }
}
export { sleep };
