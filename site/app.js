import { $, h, show } from './dom.js';
import { t, d, lang, setLang, today, proofWords, PROOF } from './words.js';
import { claim, addDays, daysBetween, RATES_CHECKED } from './interest.js';
import { rupees, rupeesExact, showDate } from './dates.js';
import { addBill, billsFromCsv, clean, cover, emptyBook, goodUdyam, load, nextStep, owed, sampleBook, save, STEPS, upcoming, whatsappLink } from './book.js';
import { message } from './messages.js';
import { badDate, billForm, field, showAmount, toAmount } from './billform.js';

let book = load();
const dialog = $('dialog');
let toastTimer;
function toast(words) {
  $('toast').textContent = words;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 6000);
}
function keep() {
  try { save(book); } catch { toast(t('e_save')); }
  draw();
  remind();
}
/** In the Android app, asks the phone to say when each buyer's next step is due. */
function remind() {
  if (!globalThis.phone) return;
  globalThis.phone.remind(book.sample ? [] : upcoming(book, today()).map(({ buyer, on, step, covered }) => ({
    id: buyer.id, on, title: buyer.name, text: step === 'late' ? t('r_late') : t('r_next', { s: stepWords({ kind: step }, covered) }),
  })));
}
const button = (key, onclick, kind = 'button') => h('button', { type: 'button', class: kind, onclick }, t(key));

// ---------- dialogs ----------
function ask(title, body, onsave, { saveKey = 'save' } = {}) {
  const done = () => dialog.close();
  show(dialog, h('form', { noValidate: true, onsubmit: (e) => { e.preventDefault(); if (onsave() !== false) done(); } },
    h('h2', { id: 'dialog-title' }, title), body,
    h('div', { class: 'actions' }, h('button', { class: 'button' }, t(saveKey)), button('cancel', done, 'plain'))));
  dialog.showModal();
}
function tell(title, body) {
  show(dialog, h('h2', { id: 'dialog-title' }, title), body, h('div', { class: 'actions' }, button('close', () => dialog.close())));
  dialog.showModal();
}
function sure(key, then, saveKey = 'del') { ask(t(key), null, () => { then(); }, { saveKey }); }
const input = (value = '', props = {}) => h('input', { type: 'text', autocomplete: 'off', value, ...props });
const okPhone = (s) => !s || /^(\+?91|0)?[6-9]\d{9}$/.test(s.replace(/[\s-]/g, ''));

function billDialog({ bill = null, draft = null, buyer = null } = {}) {
  const known = buyer ?? (bill && book.buyers.find((b) => b.id === bill.buyerId));
  const who = field('buyerName', input(known?.name ?? draft?.buyer ?? '', { maxLength: 80, readOnly: Boolean(known) }));
  who.input.setAttribute('list', 'buyers');
  const phone = field('phone', input(known?.phone, { type: 'tel', inputMode: 'tel' }), t('optional'));
  const number = field('billNo', input(bill?.number ?? draft?.number ?? '', { maxLength: 40 }), t('optional'));
  const form = billForm({ start: bill ?? draft ?? {} });
  const names = h('datalist', { id: 'buyers' }, book.buyers.map((b) => h('option', { value: b.name })));
  ask(t(bill ? 'edit' : 'addBill'), [
    !bill && form.say((got) => { if (got.buyer && !known) { who.input.value = got.buyer; who.fail(null); } if (got.number) number.input.value = got.number; }),
    who.el, names, ...form.fields, h('div', { class: 'two' }, number.el, !known && phone.el),
  ], () => {
    const good = [form.check(), who.fail(who.input.value.trim() ? null : 'e_need'), phone.fail(okPhone(phone.input.value) ? null : 'e_phone')].every(Boolean);
    if (!good) { dialog.querySelector('[aria-invalid=true]')?.focus(); return false; }
    const { amount, accepted, agreedDays } = form.read();
    const no = number.input.value.trim();
    if (bill) {
      if (no && book.bills.some((b) => b !== bill && b.buyerId === bill.buyerId && b.number === no)) return number.fail('e_dup');
      if (accepted !== bill.accepted) bill.guessed = false;
      Object.assign(bill, { amount, accepted, agreedDays, number: no });
    } else {
      const made = addBill(book, { buyer: who.input.value, phone: phone.input.value.trim(), number: no, amount, accepted, agreedDays });
      if (!made) return number.fail('e_dup');
      location.hash = `#/buyer/${made.buyerId}`;
    }
    keep();
  });
  if (!known && !who.input.value) $('say')?.focus();
}
function payDialog(bill) {
  const left = claim(bill, today());
  const amount = field('payAmount', input(left.principal ? showAmount(left.principal) : '', { inputMode: 'decimal' }));
  const on = field('payDate', input(today(), { type: 'date', max: today(), min: bill.accepted }));
  ask(t('gotMoney'), h('div', { class: 'two' }, amount.el, on.el), () => {
    const sum = toAmount(amount.input.value);
    const good = [amount.fail(sum > 0 ? null : 'e_amount'), on.fail(badDate(on.input.value, { from: bill.accepted, fromWhy: 'e_before' }))].every(Boolean);
    if (!good) return false;
    bill.payments.push({ date: on.input.value, amount: sum });
    keep();
  });
}
function buyerDialog(buyer) {
  const f = { name: field('buyerName', input(buyer.name, { maxLength: 80 })), phone: field('phone', input(buyer.phone, { type: 'tel' }), t('optional')), address: field('address', input(buyer.address), t('optional')), gstin: field('gstin', input(buyer.gstin, { maxLength: 15 }), t('optional')) };
  ask(t('editBuyer'), Object.values(f).map((x) => x.el), () => {
    const good = [f.name.fail(f.name.input.value.trim() ? null : 'e_need'), f.phone.fail(okPhone(f.phone.input.value) ? null : 'e_phone')].every(Boolean);
    if (!good) return false;
    for (const k of Object.keys(f)) buyer[k] = f[k].input.value.trim();
    keep();
  });
}
function choice(key, name, options, value) {
  return h('fieldset', {}, h('legend', {}, t(key)), options.map(([v, k]) => h('label', { class: 'pick' }, h('input', { type: 'radio', name, value: v, checked: v === value }), t(k))));
}
function profileDialog() {
  const p = book.profile;
  const udyam = field('udyam', input(p.udyam, { placeholder: 'UDYAM-UP-43-0000000', maxLength: 19 }));
  const since = field('udyamDate', input(p.udyamDate, { type: 'date', max: today() }), t('optional'));
  const name = field('myName', input(p.name, { maxLength: 80 }));
  const city = field('city', input(p.city), t('optional'));
  const upi = field('upi', input(p.upi, { placeholder: 'name@bank' }), t('optional'));
  const pick = (n) => dialog.querySelector(`input[name=${n}]:checked`)?.value ?? '';
  ask(t('settings'), [
    choice('q1', 'work', [['make', 'q1a'], ['service', 'q1b'], ['resell', 'q1c']], p.work),
    choice('q2', 'size', [['micro', 'q2a'], ['small', 'q2b'], ['medium', 'q2c']], p.size),
    h('div', { class: 'two' }, udyam.el, since.el), name.el, h('div', { class: 'two' }, city.el, upi.el),
    h('div', { class: 'files' }, button('backup', backup, 'plain'), h('label', { class: 'plain' }, t('restore'), h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: restore }))),
  ], () => {
    const no = udyam.input.value.trim().toUpperCase();
    const good = [udyam.fail(!no || goodUdyam(no) ? null : 'e_udyam'), name.fail(name.input.value.trim() ? null : 'e_need')].every(Boolean);
    if (!good) return false;
    Object.assign(p, { work: pick('work'), size: pick('size'), udyam: no, udyamDate: since.input.value, name: name.input.value.trim(), city: city.input.value.trim(), upi: upi.input.value.trim() });
    keep();
  });
}

// ---------- files ----------
function backup() {
  const name = `paisa-aaya-${today()}.json`, text = JSON.stringify({ app: 'paisa-aaya', ...book }, null, 2);
  if (globalThis.phone) { globalThis.phone.save(name, text); return; }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function restore(e) {
  let data;
  try { data = JSON.parse(await e.target.files[0].text()); } catch { data = null; }
  dialog.close();
  if (data?.app !== 'paisa-aaya') { toast(t('restoreBad')); return; }
  sure('restoreSure', () => { book = clean(data); location.hash = ''; keep(); }, 'restore');
}
async function importCsv(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const found = billsFromCsv(await file.text(), today());
  if (found.why) { tell(t('importFile'), [h('p', {}, t('impColumns')), h('p', {}, t('impHint'))]); return; }
  if (book.sample) book = emptyBook();
  const added = found.bills.filter((b) => addBill(book, b)).length;
  keep();
  tell(t('importFile'), [
    h('p', {}, t('impDone', { n: added })), added < found.bills.length && h('p', {}, t('impDup', { n: found.bills.length - added })),
    found.skipped.length > 0 && [h('p', {}, t('impSkip')), h('ul', {}, found.skipped.slice(0, 30).map((s) => h('li', {}, t('impRow', { n: s.line, b: s.buyer, w: t(`w_${s.why}`) }))))],
  ]);
}
const importButton = (kind) => h('label', { class: kind }, t('importFile'), h('input', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', class: 'hidden', onchange: importCsv }));

// ---------- the list ----------
const stepWords = (step, covered) => {
  if (step.kind === 'wait' || step.kind === 'pause') return t(`s_${step.kind}`, { d: d(step.until) });
  return t(step.kind === 'firm' && !covered ? 's_firmPlain' : `s_${step.kind}`);
};
const lateWords = (s) => {
  if (s.daysLate) return t(s.daysLate === 1 ? 'lateBy1' : 'lateBy', { n: s.daysLate });
  if (s.principal) return t('dueBy', { d: d(s.open.find((b) => b.principal).lastDay) });
  return t(s.interest ? 'onlyInterest' : 'paidUp');
};
function notes() {
  const why = cover(book.profile);
  return [
    book.sample && h('p', { class: 'note' }, t('sampleNote'), ' ', button('clearSample', () => { book = emptyBook(); location.hash = ''; keep(); }, 'link')),
    why === 'ask' && book.bills.length > 0 && h('p', { class: 'note' }, t('needProfile'), ' ', button('answer', profileDialog, 'link')),
    why === 'udyam' && h('p', { class: 'note' }, t('cUdyam'), ' ', button('settings', profileDialog, 'link')),
    why === 'resell' && h('p', { class: 'note' }, t('cResell')), why === 'medium' && h('p', { class: 'note' }, t('cMedium')),
    daysBetween(RATES_CHECKED, today()) > 75 && h('p', { class: 'note' }, t('stale', { d: d(RATES_CHECKED) })),
  ];
}
function listPage() {
  if (!book.bills.length && !book.buyers.length) {
    return h('div', { class: 'empty' }, h('h1', {}, t('emptyTitle')), h('p', {}, t('emptyP')),
      h('div', { class: 'actions' }, button('addBill', () => billDialog()), importButton('button second'), button('trySample', () => { book = sampleBook(today()); keep(); }, 'button second')),
      h('small', {}, t('impHint')));
  }
  const now = today();
  const rows = book.buyers.map((buyer) => { const s = owed(book, buyer, now); return { buyer, s, step: nextStep(s, buyer.log, now) }; })
    .sort((a, b) => b.s.daysLate - a.s.daysLate || b.s.total - a.s.total);
  const sum = (k) => rows.reduce((n, r) => n + r.s[k], 0);
  return [
    h('div', { class: 'top' },
      h('div', {}, h('h1', {}, t('owedAll')), h('p', { class: 'big' }, rupees(sum('total'))),
        h('p', {}, sum('latePrincipal') ? t(sum('interest') ? 'ofWhich' : 'ofLate', { l: rupees(sum('latePrincipal')), i: rupees(sum('interest')) }) : t('noneLate'))),
      h('div', { class: 'actions' }, button('addBill', () => billDialog()), importButton('button second'))),
    notes(),
    h('ul', { class: 'buyers' }, rows.map(({ buyer, s, step }) => h('li', {}, h('a', { href: `#/buyer/${buyer.id}` },
      h('span', { class: 'name' }, buyer.name), h('span', { class: 'sum' }, rupees(s.total)),
      h('span', { class: s.daysLate ? 'late' : 'soft' }, lateWords(s)), h('span', { class: 'todo' }, stepWords(step, s.covered)))))),
  ];
}

// ---------- one buyer ----------
let early = null; // a buyer whose waiting week the person chose to skip
let msgLang = null;
function stepPanel(buyer, s, step) {
  const now = today();
  if (step.kind === 'pause' && early === buyer.id) step = { kind: step.after };
  const title = h('h2', {}, stepWords(step, s.covered));
  if (!STEPS.includes(step.kind)) {
    const file = h('a', { class: 'button', href: `#/claim/${buyer.id}` }, t('makeFile'));
    return h('section', { class: 'step' }, title, {
      wait: () => h('p', {}, t('waitP', { d: d(step.until) })),
      pause: () => [h('p', {}, t('pauseP', { d: d(step.until), s: stepWords({ kind: step.after }, s.covered).toLowerCase() })), button('early', () => { early = buyer.id; draw(); }, 'link')],
      claim: () => [h('p', {}, t('claimP')), file],
      lawyer: () => h('p', {}, t('lawyerP')),
      interest: () => [h('p', {}, t('interestP', { x: rupees(s.interest) })), h('div', { class: 'actions' }, button('waive', () => { for (const b of s.open) if (!b.principal) b.bill.waived = true; keep(); }), h('a', { class: 'button second', href: `#/claim/${buyer.id}` }, t('makeFile')))],
      done: () => h('p', {}, t('doneP')),
    }[step.kind]());
  }
  msgLang ??= lang() === 'hi' ? 'hi' : 'en';
  const area = h('textarea', { id: 'msg', rows: 14 });
  const letGo = h('input', { type: 'checkbox' });
  const wa = h('a', { class: 'button', target: '_blank', rel: 'noopener' }, t('openWa'));
  const link = () => { wa.href = whatsappLink(buyer.phone, area.value); };
  const write = () => { area.value = message(step.kind, msgLang, { buyer, sums: s, profile: book.profile, today: now, letGo: letGo.checked }); area.lang = msgLang === 'hi' ? 'hi' : 'en'; link(); };
  area.addEventListener('input', link);
  letGo.addEventListener('change', write);
  write();
  const copy = button('copy', async () => {
    try { await navigator.clipboard.writeText(area.value); toast(t('copied')); } catch { area.select(); }
  }, 'button second');
  return h('section', { class: 'step' }, title,
    h('fieldset', { class: 'langs' }, h('legend', {}, t('msgLang')), [['en', 'English'], ['hi', 'हिन्दी'], ['mix', 'Hinglish']].map(([v, name]) => h('label', { class: 'pick' }, h('input', { type: 'radio', name: 'mlang', checked: v === msgLang, onchange: () => { msgLang = v; write(); } }), name))),
    step.kind === 'firm' && s.covered && h('label', { class: 'pick' }, letGo, t('letGo')),
    h('label', { htmlFor: 'msg' }, t('msgLabel')), area,
    !buyer.phone && h('small', {}, t('noPhone')),
    h('div', { class: 'actions' }, wa, copy, button('sentIt', () => { buyer.log.push({ date: now, step: step.kind }); early = null; keep(); }, 'button second')));
}
function billRow(x) {
  const { bill } = x;
  return h('li', {},
    h('div', { class: 'billtop' }, h('b', {}, bill.number || t('noNumber')), h('span', { class: 'sum' }, rupees(x.total))),
    h('p', {}, t('delivered', { d: d(bill.accepted) }), ', ', t('lastDay', { d: d(x.lastDay) }), '. ', h('span', { class: x.daysLate ? 'late' : 'soft' }, x.daysLate ? t(x.daysLate === 1 ? 'lateBy1' : 'lateBy', { n: x.daysLate }) : x.principal ? '' : t(x.interest ? 'onlyInterest' : 'paidUp'))),
    x.interest > 0 && h('p', { class: 'soft' }, t('plusInterest', { p: rupees(x.principal), i: rupees(x.interest) })),
    bill.guessed && h('p', { class: 'warn' }, t('guessed')), x.contested && h('p', { class: 'warn' }, t('contested')),
    bill.agreedDays > 45 && h('p', { class: 'soft' }, t('capped', { n: bill.agreedDays })),
    bill.payments.map((p) => h('p', { class: 'soft' }, t('paidOn', { x: rupees(p.amount), d: d(p.date) }), ' ', button('undo', () => { bill.payments.splice(bill.payments.indexOf(p), 1); keep(); }, 'link'))),
    h('div', { class: 'links' }, x.total > 0 && button('gotMoney', () => payDialog(bill), 'link'), button('edit', () => billDialog({ bill }), 'link'), button('del', () => sure('delSure', () => { book.bills.splice(book.bills.indexOf(bill), 1); keep(); }), 'link')));
}
function buyerPage(buyer) {
  const now = today();
  const s = owed(book, buyer, now);
  const stop = lang() === 'hi' ? '।' : '.';
  const tomorrow = owed(book, buyer, addDays(now, 1)).interest - s.interest;
  return [
    h('p', {}, h('a', { href: '#/' }, `← ${t('back')}`)),
    h('div', { class: 'top' }, h('div', {}, h('h1', {}, buyer.name), h('p', { class: 'big' }, rupees(s.total)),
      s.interest > 0 && h('p', {}, t('plusInterest', { p: rupees(s.principal), i: rupees(s.interest) }), stop, tomorrow > 0 && ` ${t('perDay', { x: rupees(tomorrow) })}${stop}`))),
    notes(),
    h('div', { class: 'cols' },
      stepPanel(buyer, s, nextStep(s, buyer.log, now)),
      h('section', {}, h('h2', {}, t('bills')), h('ul', { class: 'bills' }, s.bills.map(billRow)),
        h('div', { class: 'links' }, button('addBill', () => billDialog({ buyer }), 'link'), button('editBuyer', () => buyerDialog(buyer), 'link'),
          button('delBuyerB', () => sure('delBuyer', () => { book.buyers.splice(book.buyers.indexOf(buyer), 1); book.bills = book.bills.filter((b) => b.buyerId !== buyer.id); location.hash = ''; keep(); }), 'link'),
          s.covered && s.interest > 0 && h('a', { href: `#/claim/${buyer.id}` }, t('claimFile'))),
        buyer.log.length > 0 && [h('h3', {}, t('history')), h('ul', { class: 'log' }, buyer.log.map((l) => h('li', {}, `${d(l.date)}: ${t(`l_${l.step}`)} `, button('undo', () => { buyer.log.splice(buyer.log.indexOf(l), 1); keep(); }, 'link'))))])),
  ];
}

// ---------- the claim file (in English, as filed) ----------
function claimPage(buyer) {
  const now = today(), p = book.profile, s = owed(book, buyer, now);
  if (!s.covered) { location.hash = `#/buyer/${buyer.id}`; return null; }
  const day = (iso) => showDate(iso, 'en');
  const missing = Object.keys(PROOF).filter((k) => !buyer.proof.includes(k));
  const cell = (v, num) => h('td', { class: num ? 'num' : null }, v);
  const table = (heads, rows, foot) => h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, heads.map(([x, num]) => h('th', { class: num ? 'num' : null, scope: 'col' }, x)))), h('tbody', {}, rows), foot && h('tfoot', {}, foot)));
  return [
    h('div', { class: 'tools' }, h('p', {}, h('a', { href: `#/buyer/${buyer.id}` }, `← ${buyer.name}`)),
      h('fieldset', {}, h('legend', {}, t('proof')), h('p', { class: 'soft' }, t('proofP')), Object.keys(PROOF).map((k) => h('label', { class: 'pick' }, h('input', { type: 'checkbox', checked: buyer.proof.includes(k), onchange: (e) => { buyer.proof = e.target.checked ? [...buyer.proof, k] : buyer.proof.filter((x) => x !== k); keep(); } }), proofWords(k)))),
      h('div', { class: 'actions' }, button('print', () => window.print()), h('a', { class: 'button second', href: 'https://odr.msme.gov.in', target: '_blank', rel: 'noopener noreferrer' }, t('openOdr')))),
    h('article', { class: 'paper', lang: 'en' },
      book.sample && h('p', { class: 'warn' }, 'Made-up example. Do not file.'),
      h('h1', {}, 'Statement of claim for delayed payment'),
      h('p', {}, `Under sections 15 to 18 of the Micro, Small and Medium Enterprises Development Act, 2006. Worked out up to ${day(now)}.`),
      h('div', { class: 'two' },
        h('div', {}, h('h2', {}, 'Supplier'), h('p', {}, h('b', {}, p.name)), p.city && h('p', {}, p.city), h('p', {}, `Udyam: ${p.udyam}`), p.udyamDate && h('p', {}, `Registered on ${day(p.udyamDate)}`), h('p', {}, `${p.size === 'micro' ? 'Micro' : 'Small'} enterprise, ${p.work === 'make' ? 'manufacturer' : 'service provider'}`)),
        h('div', {}, h('h2', {}, 'Buyer'), h('p', {}, h('b', {}, buyer.name)), h('p', {}, buyer.address || 'Address: to be added'), h('p', {}, `GSTIN: ${buyer.gstin || 'to be added'}`), buyer.phone && h('p', {}, `Phone: ${buyer.phone}`))),
      h('h2', {}, 'Amount claimed'),
      table([['Bill'], ['Delivered'], ['Last day to pay'], ['Days late', 1], ['Unpaid', 1], ['Interest', 1], ['Total', 1]],
        s.open.filter((b) => b.interest > 0).map((b) => h('tr', {}, cell(b.bill.number || 'No number'), cell(day(b.bill.accepted)), cell(day(b.lastDay)), cell(b.daysLate || 'Paid late', 1), cell(rupeesExact(b.principal), 1), cell(rupeesExact(b.interest), 1), cell(rupeesExact(b.total), 1))),
        (() => { const due = s.open.filter((b) => b.interest > 0), add = (k) => rupeesExact(due.reduce((n, b) => n + b[k], 0)); return h('tr', {}, h('th', { colSpan: 4, scope: 'row' }, 'Total'), cell(add('principal'), 1), cell(add('interest'), 1), cell(add('total'), 1)); })()),
      h('h2', {}, 'How the interest was worked out'),
      h('p', {}, 'Section 16: compound interest with monthly rests at three times the Bank Rate notified by the Reserve Bank of India, from the day after the last day to pay. Each day uses the Bank Rate in force on that day and a 365-day year. Payments received are taken off the bill amount first.'),
      s.open.filter((b) => b.interest > 0).map((b) => [
        h('h3', {}, `Bill ${b.bill.number || `delivered ${day(b.bill.accepted)}`}: ${rupeesExact(b.bill.amount)}`),
        h('p', {}, b.bill.agreedDays === null ? 'No payment date agreed in writing: 15 days from delivery.' : b.bill.agreedDays > 45 ? `${b.bill.agreedDays} days agreed in writing, limited to 45 by section 15.` : `${b.bill.agreedDays} days agreed in writing.`),
        b.bill.payments.length > 0 && h('p', {}, `Received: ${b.bill.payments.map((x) => `${rupeesExact(x.amount)} on ${day(x.date)}`).join('; ')}.`),
        b.contested && h('p', { class: 'warn' }, 'Delivered before Udyam registration. Whether the Act covers such supplies is before a larger bench of the Supreme Court.'),
        table([['From'], ['To'], ['Days', 1], ['Balance', 1], ['Rate a year', 1], ['Interest', 1]], b.rows.map((r) => h('tr', {}, cell(day(r.from)), cell(day(r.to)), cell(r.days, 1), cell(rupeesExact(r.balance), 1), cell(`${r.rate.toFixed(2)}%`, 1), cell(rupeesExact(r.interest), 1)))),
      ]),
      buyer.log.length > 0 && [h('h2', {}, 'Requests for payment sent'), h('ul', {}, buyer.log.map((l) => h('li', {}, `${day(l.date)}: ${{ reminder: 'reminder', firm: 'second request', notice: 'final notice' }[l.step]}`)))],
      h('h2', {}, 'Papers attached'), h('ul', {}, buyer.proof.length ? Object.keys(PROOF).filter((k) => buyer.proof.includes(k)).map((k) => h('li', {}, PROOF[k][0])) : h('li', {}, 'None ticked yet')),
      missing.length > 0 && [h('h2', {}, 'Still to collect'), h('ul', {}, missing.map((k) => h('li', {}, PROOF[k][0])))],
      h('p', { class: 'soft' }, 'Draft prepared with Paisa Aaya from details entered by the supplier. Check every line against the original papers, and have a CA or lawyer review it before filing.')),
  ];
}

// ---------- pages ----------
let shown = null;
function draw() {
  document.documentElement.lang = lang();
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  $('lang').textContent = t('other');
  $('lang').lang = lang() === 'hi' ? 'en' : 'hi';
  document.title = `${t('book')}: ${t('brand')}`;
  const [, page, id] = location.hash.split('/');
  const buyer = book.buyers.find((b) => b.id === id);
  const body = page === 'claim' && buyer ? claimPage(buyer) : page === 'buyer' && buyer ? buyerPage(buyer) : listPage();
  if (body === null) return; // sent somewhere else
  show($('main'), body);
  if (shown !== null && shown !== location.hash) { scrollTo(0, 0); $('main').focus({ preventScroll: true }); }
  shown = location.hash;
}
function addFromHome() {
  if (location.hash !== '#/add') return;
  let draft = null;
  try { draft = JSON.parse(sessionStorage.getItem('paisaaaya.draft')); sessionStorage.removeItem('paisaaaya.draft'); } catch { /* start blank */ }
  history.replaceState(null, '', location.pathname);
  if (book.sample) book = emptyBook();
  draw();
  billDialog({ draft });
}
$('lang').onclick = () => { setLang(lang() === 'hi' ? 'en' : 'hi'); msgLang = null; draw(); remind(); };
$('settings').onclick = profileDialog;
addEventListener('hashchange', draw);
// Another tab may have changed the book, and the day may have changed while this one was asleep.
addEventListener('storage', (e) => { if (e.key?.startsWith('paisaaaya.v')) { book = load(); draw(); } });
let day = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== day && !dialog.open) { day = today(); draw(); } });
draw();
addFromHome();
remind();
if (!globalThis.phone && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
