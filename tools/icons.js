// Redraws the app icons from site/icons/mark.svg: node tools/icons.js
import { readFileSync } from 'node:fs';
import { openChrome } from './chrome.js';
const dir = new URL('../site/icons/', import.meta.url).pathname;
const svg = readFileSync(`${dir}mark.svg`, 'utf8');
const chrome = await openChrome();
try {
  for (const [name, size, full] of [['icon-192', 192], ['icon-512', 512], ['icon-mask', 512, true]]) {
    const page = await chrome.page({ width: size, height: size });
    await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    // A maskable icon fills its square, with the drawing inside the safe middle.
    await page.run(`document.body.innerHTML = ${JSON.stringify(svg)}; document.body.style.cssText = 'margin:0;height:100vh;${full ? 'background:#1b2a7a;padding:10%;box-sizing:border-box' : ''}'; document.querySelector('svg').style.cssText = 'width:100%;height:100%;display:block';`);
    await page.shot(`${dir}${name}.png`);
  }
} finally { await chrome.close(); }
