// Drives the installed Google Chrome over its debugging port, with nothing to install.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
/** Drives one open page. Works for Chrome here and for the pages inside the Android test app. */
export async function connect(address) {
  const ws = new WebSocket(address);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let n = 0;
  const waiting = new Map(), errors = [], listeners = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
    listeners.get(m.method)?.splice(0).forEach((f) => f(m.params));
  };
  ws.onclose = () => { for (const w of waiting.values()) w.no(new Error('The page went away')); waiting.clear(); };
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params })); });
  const once = (method) => new Promise((ok) => listeners.set(method, [...(listeners.get(method) ?? []), ok]));
  await Promise.all(['Page', 'Runtime', 'Log', 'Network'].map((d) => send(`${d}.enable`)));
  const page = {
    send, errors,
    async run(code) {
      const r = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async go(url) { const loaded = once('Page.loadEventFired'); await send('Page.navigate', { url }); await loaded; await page.run('await document.fonts.ready; await new Promise((r) => setTimeout(r, 150));'); },
    async shot(file, { full = false } = {}) {
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, ...(full && { clip: { x: 0, y: 0, scale: 1, ...(await page.run('const r = document.documentElement; return { width: r.clientWidth, height: r.scrollHeight };')) } }) });
      if (file) writeFileSync(file, data, 'base64');
      return Buffer.from(data, 'base64');
    },
    async pdf(file) { writeFileSync(file, (await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, paperWidth: 8.27, paperHeight: 11.69 })).data, 'base64'); },
  };
  return page;
}

export async function openChrome() {
  const dir = mkdtempSync(join(tmpdir(), 'paisa-aaya-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const browserUrl = await new Promise((ok, no) => {
    let out = '';
    proc.stderr.on('data', (d) => { out += d; const m = /ws:\/\/\S+/.exec(out); if (m) ok(m[0]); });
    proc.on('exit', () => no(new Error(`Chrome did not start: ${out}`)));
  });
  const base = `http://${new URL(browserUrl).host}`;
  return {
    async page({ width = 1280, height = 860, scale = 1, mobile = false } = {}) {
      const target = await (await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })).json();
      const page = await connect(target.webSocketDebuggerUrl);
      page.size = (w, h, s = scale, m = mobile) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s, mobile: m });
      await page.size(width, height);
      return page;
    },
    async close() {
      const gone = new Promise((ok) => proc.on('exit', ok));
      proc.kill();
      await gone;
      proc.stderr.destroy(); // Chrome's helpers can hold this open and keep the script waiting
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
