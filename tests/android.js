// Uses the installed test app on a connected phone or emulator: node tests/android.js [folder for screenshots]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { connect } from '../tools/chrome.js';

const APP = 'io.github.swastik221.paisaaaya.test', MAIN = `${APP}/io.github.swastik221.paisaaaya.MainActivity`;
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const adb = (...args) => execFileSync('adb', args, { maxBuffer: 1 << 28, encoding: 'utf8' });
const shell = (line) => adb('shell', line);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, test, seconds = 40) {
  for (let n = 0; n < seconds * 2; n++) { try { const got = await test(); if (got) return got; } catch { /* not yet */ } await wait(500); }
  throw new Error(`Waited too long for: ${what}`);
}
const screen = () => execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 });
/** The share of dark pixels in the middle of the screen, near zero for a blank page. Also whether our yellow header is showing. */
function ink(png) {
  let at = 8, wide, high, data = [];
  while (at < png.length) {
    const size = png.readUInt32BE(at), kind = png.toString('latin1', at + 4, at + 8), body = png.subarray(at + 8, at + 8 + size);
    if (kind === 'IHDR') { wide = body.readUInt32BE(0); high = body.readUInt32BE(4); assert.deepEqual([...body.subarray(8, 13)], [8, 6, 0, 0, 0]); }
    if (kind === 'IDAT') data.push(body);
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(data)), row = wide * 4;
  let above = Buffer.alloc(row), dark = 0, seen = 0, ours = false;
  for (let y = 0; y < high; y++) {
    const how = raw[y * (row + 1)], line = Buffer.from(raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)));
    for (let x = 0; x < row; x++) {
      const a = x < 4 ? 0 : line[x - 4], b = above[x], c = x < 4 ? 0 : above[x - 4], p = a + b - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      line[x] += [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][how];
    }
    if (y > high * 0.33 && y < high * 0.75) for (let x = Math.floor(wide * 0.15) * 4; x < wide * 0.85 * 4; x += 4) { seen++; if (line[x] < 130) dark++; }
    if (y === Math.floor(high * 0.06)) ours = line[8] > 240 && line[9] > 190 && line[10] < 120;
    above = line;
  }
  return { dark: dark / seen, ours };
}
const shot = (name) => { if (shots) writeFileSync(`${shots}/${name}.png`, screen()); };
const front = () => /(?:topResumedActivity|mResumedActivity|ResumedActivity)[=:].*/.exec(shell('dumpsys activity activities'))?.[0] ?? '';
const home = () => until('the app to be in front', () => front().includes(APP));
async function open() {
  shell(`am start -W -n ${MAIN}`);
  await home();
  const pid = await until('the app to run', () => shell(`pidof ${APP}`).trim());
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const target = await until('the page', async () => (await (await fetch('http://127.0.0.1:9333/json/list')).json()).find((t) => t.url.includes('app.html')));
  const page = await connect(target.webSocketDebuggerUrl);
  await until('the page to draw', () => page.run('return !!document.querySelector("main h1")'));
  return page;
}
const HELP = `
  const $$ = (s) => [...document.querySelectorAll(s)];
  const settle = () => new Promise((r) => setTimeout(r, 250));
  const click = async (words) => { const top = document.querySelector('dialog[open]') ?? document; const el = [...top.querySelectorAll('button, a, label')].find((e) => e.textContent.trim() === words); if (!el) throw new Error('Nothing to click: ' + words); el.click(); await settle(); };
  const type = (label, value) => { const l = [...document.querySelectorAll('dialog label')].find((e) => e.textContent.trim() === label); const i = document.getElementById(l.htmlFor); i.value = value; i.dispatchEvent(new Event('input', { bubbles: true })); };
  const text = () => document.querySelector('main').innerText;
  const book = () => JSON.parse(localStorage.getItem('paisaaaya.v1'));
`;
let step = '';
const it = async (name, fn) => { step = name; await fn(); console.log(`✔ ${name}`); };
try {
  shell(`pm clear ${APP}`);
  let page = await open();
  const run = (code) => page.run(HELP + code);

  await it('it has no internet permission, and its own fonts load', async () => {
    assert.doesNotMatch(shell(`dumpsys package ${APP}`), /android\.permission\.INTERNET/);
    assert.deepEqual(await run(`await document.fonts.load('700 20px "Anek Latin"'); await document.fonts.load('700 20px "Anek Devanagari"', 'क'); return [...document.fonts].map((f) => f.status);`), ['loaded', 'loaded']);
    shot('1-start');
  });
  await it('a spoken line comes back from the phone and fills the bill', async () => {
    await run(`await click('Add a bill'); await click('Speak');`);
    await wait(2500);
    if (!front().includes('MainActivity')) { shot('2-listening'); shell('input keyevent 4'); await home(); }
    await until('listening to end', () => run(`return !document.querySelector('.mic.on')`));
    // Nobody talks to an emulator, so stand in for the phone and hand over the words the same way.
    await run(`const real = globalThis.android; globalThis.android = { listen(language) { window.asked = language; } };
      await click('Speak'); phone.heard('शर्मा ट्रेडर्स को 60 दिन पहले डेढ़ लाख का माल दिया'); globalThis.android = real; await settle();`);
    assert.equal(await run('return window.asked'), 'en-IN');
    assert.deepEqual(await run(`return $$('dialog .field input').slice(0, 2).map((i) => i.value)`), ['शर्मा ट्रेडर्स', '1,50,000']);
    shot('3-bill');
  });
  await it('the back button closes a box before it leaves', async () => {
    shell('input keyevent 4');
    await until('the box to close', () => run(`return !document.querySelector('dialog').open`), 5);
    assert.ok(front().includes(APP));
  });
  await it('a bill, the interest and the message', async () => {
    await run(`await click('My business'); $$('dialog input[value=make]')[0].click(); $$('dialog input[value=micro]')[0].click(); type('Udyam number', 'UDYAM-UP-43-0000001'); type('Business name', 'Asha Works'); await click('Save');
      await click('Add a bill'); document.querySelector('#say').value = 'Sharma Traders ko 60 din pehle dedh lakh ka maal diya'; await click('Fill the bill'); type('WhatsApp number', '9876543210'); await click('Save');`);
    if (/permission/i.test(front())) { shot('4-permission'); }
    shell(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`);
    await wait(800);
    if (!front().includes('MainActivity')) { shell('input keyevent 4'); await home(); }
    assert.match(await run('return text()'), /₹1,50,000 \+ ₹[\d,]+ interest/);
    shot('5-buyer');
  });
  await it('WhatsApp links leave the app, and back returns to it', async () => {
    adb('logcat', '-b', 'main', '-b', 'system', '-c');
    await run(`await click('Open in WhatsApp');`);
    await until('the link to be handed over', () => /START.*android\.intent\.action\.VIEW.*(wa\.me|https)/.test(adb('logcat', '-d', '-b', 'system', '-b', 'main', '-s', 'ActivityTaskManager:I')), 15);
    assert.match(await run('return location.href'), /appassets/);
    await open();
  });
  await it('a backup is saved through the phone', async () => {
    page = await open();
    await run(`await click('My business'); await click('Save a backup file');`);
    await until('the file picker', () => /documentsui/i.test(front()), 15);
    shot('6-backup');
    shell('input keyevent 4');
    await wait(500);
    if (!front().includes('MainActivity')) shell('input keyevent 4');
    await home();
    await run(`document.querySelector('dialog').close();`);
  });
  await it('the claim file opens the phone’s print screen', async () => {
    await run(`location.hash = $$('.links a').find((a) => a.textContent === 'Claim file').getAttribute('href'); await settle();`);
    shot('7-claim');
    await run(`await click('Print or save as PDF');`);
    await until('the print screen', () => /printspooler/i.test(front()), 20);
    const drawn = await until('the claim to show in the print preview', () => { const now = ink(screen()); return !now.ours && now.dark > 0.004 && now.dark; }, 25).catch((e) => { shot('8-print'); throw e; });
    console.log(`  print preview: ${(drawn * 100).toFixed(1)}% ink`);
    shot('8-print');
    shell('input keyevent 4');
    await home();
  });
  await it('the book is still there after the app is closed', async () => {
    shell(`am force-stop ${APP}`);
    page = await open();
    assert.match(await run('return text()'), /Sharma Traders/);
    await wait(1200);
    shot('9-list');
  });
  await it('a reminder arrives on the day, and opens that buyer', async () => {
    await run(`$$('.buyers a')[0].click(); await settle(); await click('I have sent it');`);
    await until('the alarm to be set', () => shell('dumpsys alarm').includes(`${APP}/io.github.swastik221.paisaaaya.Reminders`), 10);
    const id = await run(`location.hash = '#/'; await settle(); return book().buyers[0].id;`);
    shell('input keyevent 3');
    // Changing the date needs root, which also drops the link to the page.
    adb('root'); await wait(3000); adb('wait-for-device');
    shell('settings put global auto_time 0');
    shell(`date @${Math.floor(Date.now() / 1000) + 8 * 86400}`);
    const note = await until('the notification', () => /NotificationRecord\([^\n]*paisaaaya\.test[\s\S]{0,6000}/.exec(shell('dumpsys notification --noredact'))?.[0], 90);
    assert.match(note, /Sharma Traders/);
    assert.match(note, /Next step: Mention the law/);
    shell('cmd statusbar expand-notifications'); await wait(2000); shot('10-reminder'); shell('cmd statusbar collapse');
    page = await open();
    shell(`am start -n ${MAIN} --es buyer ${id}`);
    await until('the buyer to open', () => run(`return location.hash === '#/buyer/${id}'`), 10);
    shell(`am start -n ${MAIN} --es buyer "x');alert(1)"`);
    await wait(700);
    assert.equal(await run('return location.hash'), `#/buyer/${id}`);
    shot('11-due');
  });
  assert.deepEqual(page.errors, []);
  assert.doesNotMatch(adb('logcat', '-d', '-b', 'crash'), new RegExp(APP));
  assert.doesNotMatch(adb('logcat', '-d', '-b', 'events'), new RegExp(`am_anr.*${APP}`));
  console.log('✔ no errors, crashes or freezes');
  process.exit(0);
} catch (e) {
  try { shot('failed'); console.error('In front:', front()); } catch { /* the phone is gone */ }
  console.error(`✖ ${step}\n`, e);
  process.exit(1);
}
