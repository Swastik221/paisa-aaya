// Uses the real app in Chrome. Three parts that don't share anything run side by side: npm run test:browser
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { openChrome } from '../tools/chrome.js';
import { addDays } from '../site/interest.js';
import { todayIso } from '../site/dates.js';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const site = new URL('../site/', import.meta.url);
const HELP = `
  const $$ = (s) => [...document.querySelectorAll(s)];
  const settle = () => new Promise((r) => setTimeout(r, 120));
  const click = async (words) => { const top = document.querySelector('dialog[open]') ?? document; const el = [...top.querySelectorAll('button, a, label')].find((e) => e.textContent.trim() === words); if (!el) throw new Error('Nothing to click: ' + words); el.click(); await settle(); };
  const type = (label, value) => { const top = document.querySelector('dialog[open]') ?? document; const l = [...top.querySelectorAll('label')].find((e) => e.textContent.trim() === label); if (!l) throw new Error('No field: ' + label); const i = document.getElementById(l.htmlFor); i.value = value; i.dispatchEvent(new Event('input', { bubbles: true })); return i; };
  const text = () => document.querySelector('main').innerText;
  const book = () => JSON.parse(localStorage.getItem('paisaaaya.v1'));
`;

/** Runs one part with its own server and its own Chrome, so parts can't disturb each other. */
async function part(work) {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html').slice(1);
    try { const body = await readFile(new URL(path, site)); res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/plain' }).end(body); } catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const chrome = await openChrome();
  let step = 'starting';
  try {
    const page = await chrome.page({ width: 390, height: 844, mobile: true });
    const run = (code) => page.run(HELP + code);
    const it = async (name, fn) => { step = name; await fn(); console.log(`✔ ${name}`); };
    await work({ page, run, it, url, chrome, server });
    step = 'no errors in the console';
    assert.deepEqual(page.errors.filter((e) => !/ERR_(INTERNET_DISCONNECTED|CONNECTION_REFUSED)/.test(e)), []);
  } catch (e) {
    console.error(`✖ ${step}\n`, e);
    process.exitCode = 1;
  } finally { await chrome.close(); server.close(); }
}
const today = todayIso();
/** A saved book with one covered supplier and one late bill, for the parts that don't start from nothing. */
const SAVED = JSON.stringify({
  profile: { name: 'Asha Works', work: 'make', size: 'micro', udyam: 'UDYAM-UP-43-0000001' },
  buyers: [{ id: 'first', name: 'Sharma Traders', phone: '9876543210', log: [{ date: today, step: 'reminder' }] }],
  bills: [{ id: 'a', buyerId: 'first', number: 'A-1', amount: 15000000, accepted: addDays(today, -75), payments: [{ date: today, amount: 5000000 }] }],
});
async function open(page, url, saved = SAVED) {
  await page.go(`${url}app.html`);
  await page.run(`localStorage.setItem('paisaaaya.v1', ${JSON.stringify('SAVED')});`.replace('"SAVED"', JSON.stringify(saved)));
}

const journey = part(async ({ page, run, it, url }) => {
  await it('one spoken line fills the bill and the slip', async () => {
    await page.go(url);
    assert.match(await run('return document.querySelector("#slip").innerText'), /Example/);
    await run(`document.querySelector('#say').value = 'Sharma Traders ko 75 din pehle dedh lakh ka maal diya'; await click('Fill the bill');`);
    const slip = await run('return document.querySelector("#slip").innerText');
    assert.match(slip, /₹1,50,000/); assert.match(slip, /60 days late/); assert.doesNotMatch(slip, /Example/);
  });
  await it('saving it carries the buyer, amount and date into the book', async () => {
    await run(`setTimeout(() => click('Save this bill and ask for payment'), 10);`);
    await new Promise((r) => setTimeout(r, 1200));
    assert.equal(await run(`return type('Buyer', 'Sharma Traders').value`), 'Sharma Traders');
    await run(`type('WhatsApp number', '12'); await click('Save');`);
    assert.match(await run('return document.querySelector("dialog").innerText'), /10-digit/);
    await run(`type('WhatsApp number', '98765 43210'); type('Bill number', 'A-1'); await click('Save');`);
    const { bills, buyers } = await run('return book()');
    assert.deepEqual([bills.length, bills[0].amount, bills[0].accepted, buyers[0].name], [1, 15000000, addDays(today, -75), 'Sharma Traders']);
    const page1 = await run('return text()');
    assert.match(page1, /Send a reminder/); assert.match(page1, /Three quick questions/); assert.doesNotMatch(page1, /interest\b.*every day/);
  });
  await it('interest appears once the supplier says they are covered', async () => {
    await run(`await click('Answer them'); $$('dialog input[value=make]')[0].click(); $$('dialog input[value=micro]')[0].click(); type('Udyam number', 'wrong'); type('Business name', 'Asha Works'); await click('Save');`);
    assert.match(await run('return document.querySelector("dialog").innerText'), /looks like/);
    await run(`type('Udyam number', 'udyam-up-43-0000001'); await click('Save');`);
    assert.match(await run('return text()'), /₹1,50,000 \+ ₹[\d,]+ interest/);
  });
  await it('messages switch language, open WhatsApp and move a week at a time', async () => {
    assert.match(await run(`$$('input[name=mlang]')[1].click(); return document.querySelector('#msg').value`), /नमस्ते Sharma Traders जी/);
    assert.match(await run(`$$('input[name=mlang]')[0].click(); const m = document.querySelector('#msg'); m.value += ' edited'; m.dispatchEvent(new Event('input')); return $$('.step a.button')[0].href`), /wa\.me\/919876543210\?text=Hello.*edited$/);
    await run(`await click('I have sent it');`);
    assert.match(await run('return text()'), /Next step on/);
    await run(`await click('Do it now anyway');`);
    const firm = await run(`return document.querySelector('#msg').value`);
    assert.match(firm, /section 16/); assert.doesNotMatch(firm, /will not ask/);
    assert.match(await run(`$$('.step input[type=checkbox]')[0].click(); return document.querySelector('#msg').value`), /will not ask for the interest/);
    await run(`await click('I have sent it');`);
    assert.equal((await run('return book()')).buyers[0].log.length, 2);
  });
  await it('a part payment lowers the total', async () => {
    await run(`await click('Record a payment'); type('Amount received', '50,000'); type('Received on', '${addDays(today, -200)}'); await click('Save');`);
    assert.match(await run('return document.querySelector("dialog").innerText'), /before the goods/);
    await run(`type('Received on', '${today}'); await click('Save');`);
    assert.match(await run('return text()'), /₹1,00,000 \+ ₹/);
  });
  await it('the claim file adds up and prints', async () => {
    await run(`await click('Claim file');`);
    const sums = await run(`const n = (s) => Math.round(Number(s.replace(/[₹,]/g, '')) * 100); const [main, work] = $$('.paper table'); const last = [...main.tFoot.rows[0].cells].slice(1).map((c) => n(c.textContent)); return { last, rows: [...work.tBodies[0].rows].map((r) => n(r.cells[5].textContent)) };`);
    assert.equal(sums.last[0] + sums.last[1], sums.last[2]);
    assert.equal(sums.rows.reduce((a, b) => a + b), sums.last[1]);
    await run(`$$('.tools input')[1].click(); await settle();`);
    assert.match(await run(`return document.querySelector('.paper').innerText`), /Papers attached\s+Copies of every bill/);
    if (process.env.SHOTS) await page.pdf(`${process.env.SHOTS}/claim.pdf`);
  });
});

const files = part(async ({ page, run, it, url }) => {
  await open(page, url);
  await it('a CSV file adds bills, and markup in a name stays text', async () => {
    await page.go(`${url}app.html`);
    const csv = `Date,Ref. No.,Party's Name,Pending Amount\n${addDays(today, -40)},Z1,<img src=x onerror=alert(1)>,"10,000.00 Dr"\nsoon,Z2,Late Ltd,5\n`;
    await run(`const f = new File([${JSON.stringify(csv)}], 'a.csv'); const dt = new DataTransfer(); dt.items.add(f); const i = $$('input[type=file]')[0]; i.files = dt.files; i.dispatchEvent(new Event('change')); await settle();`);
    const said = await run('return document.querySelector("dialog").innerText');
    assert.match(said, /Bills added: 1/); assert.match(said, /Row 3, Late Ltd: date not understood/);
    await run(`await click('Close');`);
    assert.equal(await run(`return $$('main img').length`), 0);
    assert.match(await run('return text()'), /<img src=x/);
  });
  await it('a backup restores, and a stray file is refused', async () => {
    await page.go(`${url}app.html`);
    const load = (body) => run(`await click('My business'); const f = new File([${JSON.stringify(body)}], 'b.json'); const dt = new DataTransfer(); dt.items.add(f); const i = $$('dialog input[type=file]')[0]; i.files = dt.files; i.dispatchEvent(new Event('change')); await settle(); await settle();`);
    const before = await run('return book()');
    await load('{"hello":1}');
    assert.match(await run(`return document.querySelector('#toast').textContent`), /not a Paisa Aaya backup/);
    assert.deepEqual(await run('return book()'), before);
    const saved = { app: 'paisa-aaya', ...before, buyers: before.buyers.map((b, i) => (i ? b : { ...b, name: 'Restored Ltd' })) };
    await load(JSON.stringify(saved));
    await run(`await click('Restore from a backup');`);
    assert.equal((await run('return book()')).buyers[0].name, 'Restored Ltd');
    assert.equal((await run('return book()')).bills.length, before.bills.length);
  });
  await it('a paid bill can have its interest let go', async () => {
    await run(`$$('.buyers a').find((a) => a.textContent.includes('Restored Ltd')).click(); await settle(); await click('Record a payment'); await click('Save');`);
    assert.match(await run('return text()'), /Ask for the interest, or let it go/);
    await run(`await click('Let the interest go');`);
    assert.match(await run('return text()'), /owes you nothing/);
  });
  await it('a trader never sees the law or a claim file', async () => {
    await run(`await click('My business'); $$('dialog input[value=resell]')[0].click(); await click('Save'); location.hash = '#/'; await settle();`);
    assert.match(await run('return text()'), /You buy and resell/);
    await run(`$$('.buyers a').find((a) => a.textContent.includes('<img')).click(); await settle();`);
    const id = (await run('return location.hash')).split('/')[2];
    assert.doesNotMatch(await run(`return text() + document.querySelector('#msg').value`), /MSMED|interest\b(?! rule)|Claim file/);
    await run(`location.hash = '#/claim/${id}'; await settle(); await settle();`);
    assert.equal(await run('return location.hash'), `#/buyer/${id}`);
  });
});

const phone = part(async ({ page, run, it, url, chrome, server }) => {
  await it('speaking fills the bill, and silence is handled', async () => {
    const mic = await chrome.page({ width: 390, height: 844, mobile: true });
    await mic.send('Page.addScriptToEvaluateOnNewDocument', { source: `globalThis.webkitSpeechRecognition = globalThis.SpeechRecognition = class { start() { window.heardLang = this.lang; setTimeout(() => { if (window.sound) this.onresult({ results: [[{ transcript: window.sound }]] }); this.onend(); }, 20); } stop() {} };` });
    await mic.go(url);
    const talk = (sound) => mic.run(`${HELP} window.sound = ${JSON.stringify(sound)}; await click('Speak'); await settle(); return [document.querySelector('.said').textContent, document.querySelector('.field input').value, window.heardLang];`);
    assert.deepEqual(await talk(''), ['I couldn’t hear that. Try again, or type it.', '1,50,000', 'en-IN']);
    assert.deepEqual(await talk('Gupta Stores ko 20 din pehle dhai lakh ka maal diya'), ['Check these details before you use them.', '2,50,000', 'en-IN']);
    assert.match((await talk('Gupta Stores ko maal diya'))[0], /Please fill in: bill amount, goods or work delivered on/);
    assert.deepEqual(mic.errors, []);
  });
  await it('the download page offers the app, in both languages', async () => {
    await page.go(`${url}download/`);
    assert.match(await run(`return document.querySelector('#get').href`), /^https:\/\/github\.com\/Swastik221\/paisa-aaya\/releases\/download\/v[\d.]+\/paisa-aaya\.apk$/);
    for (const words of [/Download for Android/, /डाउनलोड करें/]) {
      assert.match(await run('return text()'), words);
      assert.equal(await run('return $$("[data-t]").filter((e) => !e.textContent.trim()).length + $$("img").filter((i) => !i.naturalWidth).length'), 0);
      assert.equal(await run('return document.documentElement.scrollWidth - innerWidth'), 0);
      await run(`document.querySelector('#lang').click();`);
    }
  });
  await it('it survives a reload, speaks Hindi, fits the phone, and works offline', async () => {
    await open(page, url, SAVED.replace('Sharma Traders', 'A very long buyer name, Sharma and Sons Traders and Distributors Private Limited'));
    await page.go(`${url}app.html`);
    await run(`document.querySelector('#lang').click();`);
    await page.run('await navigator.serviceWorker.ready;');
    await page.go(`${url}app.html`);
    await new Promise((ok) => { server.close(ok); server.closeAllConnections(); });
    await page.go(`${url}app.html`);
    assert.match(await run('return text()'), /आपका बकाया/);
    for (const hash of await run(`return ['#/', ...$$('.buyers a').map((a) => a.getAttribute('href'))]`)) {
      const wide = await run(`location.hash = '${hash}'; await settle(); return document.documentElement.scrollWidth - innerWidth;`);
      assert.equal(wide, 0, `${hash} is wider than the phone`);
    }
  });
});

await Promise.all([journey, files, phone]);
