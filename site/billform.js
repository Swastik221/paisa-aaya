// The "say it or type it" box and the bill fields under it. Used on the front page and in the book.
import { h } from './dom.js';
import { t, lang, today } from './words.js';
import { parseLine } from './parse.js';
import { toDay, OLDEST } from './interest.js';

export function toAmount(value) {
  const s = value.replace(/[₹,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : 0;
}
export const showAmount = (paise) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(paise / 100);

/** A labelled input with room for one error under it. */
export function field(key, input, hint) {
  const id = `f-${key}-${Math.random().toString(36).slice(2, 7)}`;
  const error = h('small', { class: 'error', id: `${id}-e` });
  input.id = id;
  input.setAttribute('aria-describedby', `${id}-e`);
  const el = h('div', { class: 'field' }, h('label', { htmlFor: id }, t(key)), input, hint && h('small', {}, hint), error);
  return { el, input, fail(why) { error.textContent = why ? t(why) : ''; input.setAttribute('aria-invalid', why ? 'true' : 'false'); return !why; } };
}
export function badDate(value, { from, fromWhy = 'e_old' } = {}) {
  try { toDay(value); } catch { return 'e_date'; }
  if (value > today()) return 'e_future';
  return from && value < from ? fromWhy : null;
}

const Listen = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;

function sayBox(onHeard) {
  const input = h('input', { type: 'text', autocomplete: 'off', placeholder: t('sayHint'), id: 'say', enterKeyHint: 'done' });
  const status = h('p', { class: 'said', role: 'status' });
  const understand = () => {
    if (!input.value.trim()) { input.focus(); return; }
    const got = parseLine(input.value, today());
    onHeard(got);
    const missing = [['buyer', 'buyerName'], ['amount', 'amount'], ['accepted', 'accepted']].filter(([k]) => !got[k]).map(([, key]) => t(key).toLowerCase());
    status.textContent = missing.length === 3 ? t('heardNone') : missing.length ? t('heardSome') + missing.join(', ') : t('heardAll');
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); understand(); } });

  let live = null;
  const mic = h('button', { type: 'button', class: 'mic', onclick: () => {
    if (!Listen) { status.textContent = t('micNo'); input.focus(); return; }
    if (live) { live.stop(); return; }
    live = new Listen();
    live.lang = lang() === 'hi' ? 'hi-IN' : 'en-IN';
    live.interimResults = true;
    let heard = false;
    live.onresult = (e) => { heard = true; input.value = [...e.results].map((r) => r[0].transcript).join(' '); };
    live.onend = () => { live = null; mic.classList.remove('on'); if (heard) understand(); else status.textContent = t('micFail'); };
    mic.classList.add('on');
    status.textContent = t('listening');
    try { live.start(); } catch { live = null; mic.classList.remove('on'); status.textContent = t('micFail'); }
  } }, t('speak'));

  return h('div', { class: 'say' },
    h('label', { htmlFor: 'say' }, t('sayLabel')),
    h('div', { class: 'sayrow' }, input, mic, h('button', { type: 'button', class: 'button', onclick: understand }, t('fill'))),
    status, Listen && h('small', {}, t('micNote')));
}

export function billForm({ onchange = () => {}, start = {} } = {}) {
  let buyer = null, number = null; // heard, but shown only in the book
  const amount = field('amount', h('input', { type: 'text', inputMode: 'decimal', autocomplete: 'off', placeholder: '1,50,000' }));
  const accepted = field('accepted', h('input', { type: 'date', min: OLDEST, max: today() }));
  const terms = field('terms', h('select', {}, h('option', { value: '' }, t('termsNone')), [7, 15, 30, 45, 60, 90].map((n) => h('option', { value: n }, t('nDays', { n })))), t('termsHint'));
  const setTerms = (n) => {
    const s = terms.input;
    if (n !== null && ![...s.options].some((o) => o.value === String(n))) s.append(h('option', { value: n }, t('nDays', { n })));
    s.value = n === null ? '' : String(n);
  };
  const fill = (b) => {
    if (b.buyer) buyer = b.buyer;
    if (b.number) number = b.number;
    if (b.amount) amount.input.value = showAmount(b.amount);
    if (b.accepted) accepted.input.value = b.accepted;
    if (b.agreedDays !== undefined) setTerms(b.agreedDays);
  };
  fill(start);
  const read = () => ({ buyer, number, amount: toAmount(amount.input.value), accepted: accepted.input.value, agreedDays: terms.input.value === '' ? null : Number(terms.input.value) });
  const problems = () => ({ amount: read().amount > 0 ? null : 'e_amount', accepted: badDate(accepted.input.value, { from: OLDEST }) });
  const check = () => { const p = problems(); const a = amount.fail(p.amount), b = accepted.fail(p.accepted); return a && b; };
  amount.input.addEventListener('blur', () => { const v = toAmount(amount.input.value); if (v) amount.input.value = showAmount(v); });
  for (const f of [amount, accepted, terms]) f.input.addEventListener('input', () => {
    f.fail(null);
    if (f === accepted && accepted.input.value && problems().accepted) accepted.fail(problems().accepted);
    onchange();
  });
  return {
    read, fill, check, valid: () => !Object.values(problems()).some(Boolean),
    say: (then) => sayBox((got) => { fill(got.agreedDays === null ? { ...got, agreedDays: undefined } : got); for (const f of [amount, accepted]) f.fail(null); if (got.accepted) accepted.fail(problems().accepted); then?.(got); onchange(); }),
    fields: [h('div', { class: 'two' }, amount.el, accepted.el), terms.el],
  };
}
