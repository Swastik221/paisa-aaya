import { $, h, show } from './dom.js';
import { t, d, lang, setLang, today } from './words.js';
import { claim, addDays, RATES_CHECKED } from './interest.js';
import { rupees } from './dates.js';
import { billForm } from './billform.js';

let form;
let touched = false; // until then the slip shows an example
function sayAll() {
  document.documentElement.lang = lang();
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  $('lang').textContent = t('other');
  $('lang').lang = lang() === 'hi' ? 'en' : 'hi';
}

function slip() {
  const title = h('h2', {}, t('slipTitle'));
  if (!form.valid()) { show($('slip'), h('div', {}, title, h('p', { class: 'blank' }, t('slipEmpty')))); return; }
  const bill = form.read(), now = today();
  const c = claim(bill, now);
  const grows = claim(bill, addDays(now, 1)).total - c.total;
  show($('slip'), h('div', {}, title, !touched && h('p', { class: 'eg' }, t('slipSample')),
    h('p', { class: 'big' }, rupees(c.total)),
    h('dl', { class: 'lines' },
      h('div', {}, h('dt', {}, t('billLine')), h('dd', {}, rupees(c.principal))),
      h('div', {}, h('dt', {}, t('interestLine')), h('dd', {}, rupees(c.interest)))),
    h('p', {}, c.daysLate ? t(c.daysLate === 1 ? 'slipLate1' : 'slipLate', { n: c.daysLate, x: rupees(grows) }) : t('slipWait', { d: d(c.lastDay) })),
    h('button', { type: 'button', class: 'button', onclick: keep }, t('keep')),
    h('small', {}, t('slipOnly'))));
}
function keep() {
  try { if (touched) sessionStorage.setItem('paisaaaya.draft', JSON.stringify(form.read())); } catch { /* the book opens empty instead */ }
  location.href = 'app.html#/add';
}
function draw() {
  const start = form ? { ...form.read(), amount: form.read().amount || null } : { amount: 1_50_000_00, accepted: addDays(today(), -75), agreedDays: null };
  sayAll();
  $('math2').textContent = t('mathP2', { d: d(RATES_CHECKED) });
  form = billForm({ onchange: () => { touched = true; slip(); }, start });
  show($('form'), form.say(), ...form.fields);
  slip();
}
$('lang').onclick = () => { setLang(lang() === 'hi' ? 'en' : 'hi'); draw(); };
draw();
if (!globalThis.phone && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
