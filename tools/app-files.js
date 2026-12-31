// Packs the site into the Android app: node tools/app-files.js
// The app has no internet permission, so its fonts are packed in too.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), out = new URL('android/app/src/main/assets/site/', root), cache = new URL('android/.fonts/', root);
const SKIP = /\/(sw\.js|share\.png|manifest\.webmanifest|download\/?)$/;
// Anek by Ek Type, under the SIL Open Font License, fixed to one version by its git hashes.
const COMMIT = '4317955edd773926becc93ea9557c7e4bd51e532';
const FONTS = [
  ['anek-latin.ttf', 'aneklatin/AnekLatin[wdth,wght].ttf', '50e2d9da453022dd15ab728caf8cedc14556035a'],
  ['anek-devanagari.ttf', 'anekdevanagari/AnekDevanagari[wdth,wght].ttf', 'a40c71aa064fbc91a7f4ad86d801b5bb14d42979'],
  ['OFL.txt', 'aneklatin/OFL.txt', '6e46064f855d1d252f1f7d61e7dd1d5a07d409bf'],
];
const gitHash = (data) => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');

rmSync(out, { recursive: true, force: true });
cpSync(new URL('site/', root), out, { recursive: true, filter: (from) => !SKIP.test(from) });
mkdirSync(new URL('fonts/', out), { recursive: true });
mkdirSync(cache, { recursive: true });
for (const [name, path, hash] of FONTS) {
  const kept = new URL(name, cache);
  if (!existsSync(kept) || gitHash(readFileSync(kept)) !== hash) {
    const res = await fetch(`https://raw.githubusercontent.com/google/fonts/${COMMIT}/ofl/${path.split('/').map(encodeURIComponent).join('/')}`);
    const data = Buffer.from(await res.arrayBuffer());
    if (!res.ok || gitHash(data) !== hash) throw new Error(`${name} is not the expected file (${res.status})`);
    writeFileSync(kept, data);
  }
  cpSync(kept, new URL(`fonts/${name}`, out));
}
writeFileSync(new URL('fonts.css', out), [['Anek Latin', 'anek-latin'], ['Anek Devanagari', 'anek-devanagari']]
  .map(([family, file]) => `@font-face { font-family: '${family}'; src: url('fonts/${file}.ttf'); font-weight: 100 800; font-stretch: 75% 125%; font-display: block; }\n`).join(''));
cpSync(new URL('android/native.js', root), new URL('native.js', out));

for (const file of ['index.html', 'app.html']) {
  const at = new URL(file, out);
  let html = readFileSync(at, 'utf8');
  const change = (from, to) => { if (!html.match(from)) throw new Error(`${file}: nothing matches ${from}`); html = html.replace(from, to); };
  change(/<link rel="preconnect".*\n/, '');
  change(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/, '<link rel="stylesheet" href="fonts.css">');
  change(' https://fonts.googleapis.com', '');
  change('https://fonts.gstatic.com', "'self'");
  change(/<link rel="manifest".*\n/, '');
  change('<script type="module"', '<script src="native.js"></script>\n<script type="module"');
  html = html.replace(/<a class="web".*?<\/a>/g, ''); // links to the download page
  html = html.replace(/<(link rel="canonical"|meta property="og:|meta name="twitter:).*\n/g, '');
  if (/https?:/.test(html)) throw new Error(`${file} still points at the internet`);
  writeFileSync(at, html);
}
console.log('Packed the site into the Android app.');
