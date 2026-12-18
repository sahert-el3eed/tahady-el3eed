import { launch, sleep } from './cdp.mjs';
import fs from 'node:fs';
const SHOTS='/downloads/tahady/shots-eid-live2';
fs.mkdirSync(SHOTS,{recursive:true});
const c = await launch();
try{
  await c.navigate('https://sahert-el3eed.github.io/tahady-el3eed/index.html');
  await c.eval('localStorage.clear()');
  await c.navigate('https://sahert-el3eed.github.io/tahady-el3eed/index.html?cb='+Date.now());
  await sleep(1400);
  const m = await c.eval(`(()=>{const h=document.querySelector('#scr-entry .hero'),b=document.querySelector('#scr-entry .modes'),s=document.querySelector('#scr-entry');
    const r=x=>{const q=x.getBoundingClientRect();return {top:Math.round(q.top),bottom:Math.round(q.bottom)};};
    const g=document.querySelector('.eid-greet .g-orn');
    return {orn:!!g, ornBox:g?{w:Math.round(g.getBoundingClientRect().width),h:Math.round(g.getBoundingClientRect().height)}:null, greet:document.querySelector('.eid-greet')?document.querySelector('.eid-greet').innerText.trim():null, hero:r(h), modes:r(b), scr:r(s), vw:innerWidth, vh:innerHeight};})()`);
  console.log(JSON.stringify(m));
  await c.shot(`${SHOTS}/home.png`);
  await c.shot(`${SHOTS}/home-top.png`, {clip:{x:0,y:0,width:390,height:500}}).catch(()=>{});
} finally { await c.close(); }
