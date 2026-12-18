import { launch, sleep } from './cdp.mjs';
import fs from 'node:fs';
const ROOT = 'https://sahert-el3eed.github.io/tahady-el3eed/index.html';
const OUT = '/downloads/tahady/shots-live/art-mismatch.png';
const c = await launch({ width: 1500, height: 700, dpr: 2 });
try {
  await c.navigate(ROOT);
  await sleep(800);
  const box = await c.eval(`(async()=>{
    const ids=['lk-cowboy','lk-fire','lk-star','lk-king','lk-ninja','lk-alien'];
    const bodyBg=getComputedStyle(document.body).backgroundColor;
    const wrap=document.createElement('div');
    wrap.className='stage';
    wrap.style.cssText='position:fixed;left:0;top:0;z-index:99999;margin:0;border-radius:0;padding:26px 22px 14px;gap:16px;align-items:flex-end;justify-content:center;background:'+bodyBg;
    const proto=document.getElementById('statue-main');
    for (const id of ids){
      const cell=document.createElement('div');
      cell.style.cssText='display:flex;flex-direction:column;align-items:center;gap:10px';
      const el=proto.cloneNode(true); el.removeAttribute('id');
      el.querySelectorAll('.piece').forEach(p=>p.classList.add('on'));
      S.shop['__art']={owned:[id],look:id}; saveShop();
      applyStatue(el,'__art',4);
      cell.appendChild(el);
      const cap=document.createElement('div');
      cap.className='tiny';
      cap.style.cssText='font-weight:800;font-size:15px;white-space:nowrap;color:var(--ink)';
      cap.textContent=SHOP_BY_ID[id].name;
      cell.appendChild(cap);
      wrap.appendChild(cell);
    }
    document.body.appendChild(wrap);
    await new Promise(r=>setTimeout(r,900));
    const b=wrap.getBoundingClientRect();
    return {x:b.x,y:b.y,width:b.width,height:b.height};
  })()`, true);
  console.log('box', JSON.stringify(box));
  const res = await c.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 2 } });
  fs.writeFileSync(OUT, Buffer.from(res.data, 'base64'));
  console.log('saved', OUT, fs.statSync(OUT).size);
} catch (e) {
  console.error('ERR', String(e));
} finally {
  await c.close();
}
