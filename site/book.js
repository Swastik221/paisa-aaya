// The supplier's book: who owes what, and what to do next. No page code in here.
import { claim, addDays, toDay, OLDEST } from './interest.js';
import { parseDate } from './parse.js';

const KEY = 'paisaaaya.v1';
export const emptyBook = () => ({ profile: {}, buyers: [], bills: [] });
const id = () => crypto.randomUUID();
const text = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const paise = (v) => (Number.isSafeInteger(v) && v > 0 ? v : null);
const date = (v) => { try { toDay(v); return v; } catch { return null; } };

/** Rebuilds a book from saved or restored data, dropping anything malformed. */
export function clean(data) {
  const book = emptyBook();
  const p = data?.profile ?? {};
  for (const k of ['name', 'city', 'phone', 'upi', 'udyam', 'size', 'work']) book.profile[k] = text(p[k]);
  book.profile.udyamDate = date(p.udyamDate) ?? '';
  book.sample = data?.sample === true;
  for (const b of Array.isArray(data?.buyers) ? data.buyers : []) {
    if (!text(b?.id) || !text(b?.name)) continue;
    book.buyers.push({
      id: text(b.id), name: text(b.name), phone: text(b.phone, 20), address: text(b.address, 400), gstin: text(b.gstin, 20),
      log: (Array.isArray(b.log) ? b.log : []).filter((l) => date(l?.date) && STEPS.includes(l.step)).map(({ date, step }) => ({ date, step })),
      proof: (Array.isArray(b.proof) ? b.proof : []).filter((x) => typeof x === 'string').slice(0, 20),
    });
  }
  for (const b of Array.isArray(data?.bills) ? data.bills : []) {
    if (!book.buyers.some((x) => x.id === b?.buyerId) || !paise(b.amount) || !date(b.accepted) || b.accepted < OLDEST) continue;
    book.bills.push({
      id: text(b.id) || id(), buyerId: b.buyerId, number: text(b.number, 40), accepted: b.accepted, amount: b.amount,
      agreedDays: Number.isInteger(b.agreedDays) && b.agreedDays >= 0 ? b.agreedDays : null,
      guessed: b.guessed === true, waived: b.waived === true,
      payments: (Array.isArray(b.payments) ? b.payments : []).filter((x) => paise(x?.amount) && date(x.date)).map(({ date, amount }) => ({ date, amount })),
    });
  }
  return book;
}
export function load(storage = localStorage) {
  try { return clean(JSON.parse(storage.getItem(KEY))); } catch { return emptyBook(); }
}
export const save = (book, storage = localStorage) => storage.setItem(KEY, JSON.stringify(book));

const same = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, '');
/** Adds a bill, creating the buyer if the name is new. Returns null if the same bill is already there. */
export function addBill(book, { buyer, phone = '', ...bill }) {
  let who = book.buyers.find((b) => same(b.name) === same(buyer));
  if (!who) { who = { id: id(), name: buyer.trim(), phone, address: '', gstin: '', log: [], proof: [] }; book.buyers.push(who); }
  if (!who.phone && phone) who.phone = phone;
  if (bill.number && book.bills.some((b) => b.buyerId === who.id && b.number === bill.number)) return null;
  const made = { id: id(), buyerId: who.id, number: '', agreedDays: null, payments: [], guessed: false, waived: false, ...bill };
  book.bills.push(made);
  return made;
}

/** Whether the interest rule covers this supplier: 'yes', 'ask', or the reason it does not. */
export function cover({ work, size, udyam } = {}) {
  if (work === 'resell') return 'resell';
  if (size === 'medium') return 'medium';
  if (!work || !size) return 'ask';
  return udyam ? 'yes' : 'udyam';
}
export const goodUdyam = (s) => /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/.test(s);

/** Everything one buyer owes. Interest is counted only when the rule covers the supplier. */
export function owed(book, buyer, today) {
  const covered = cover(book.profile) === 'yes';
  const bills = book.bills.filter((b) => b.buyerId === buyer.id).map((bill) => {
    const c = claim(bill, today);
    const interest = covered && !(bill.waived && !c.principal) ? c.interest : 0;
    const contested = Boolean(covered && book.profile.udyamDate && bill.accepted < book.profile.udyamDate);
    return { bill, ...c, interest, total: c.principal + interest, contested };
  });
  const open = bills.filter((b) => b.total > 0).sort((a, b) => (a.lastDay < b.lastDay ? -1 : 1));
  const late = open.filter((b) => b.principal > 0 && b.daysLate > 0);
  const sum = (list, k) => list.reduce((n, b) => n + b[k], 0);
  return {
    bills, open, late, covered,
    principal: sum(open, 'principal'), interest: sum(open, 'interest'), total: sum(open, 'total'),
    latePrincipal: sum(late, 'principal'),
    daysLate: Math.max(0, ...late.map((b) => b.daysLate)),
  };
}

export const STEPS = ['reminder', 'firm', 'notice'];
export const GAP = 7;
/** The next thing to do about a buyer. Each step waits a week after the one before. */
export function nextStep(sums, log, today) {
  if (!sums.late.length) {
    if (sums.interest) return { kind: 'interest' };
    const next = sums.open[0];
    return next ? { kind: 'wait', until: next.lastDay } : { kind: 'done' };
  }
  const since = sums.late[0].lastDay;
  const sent = log.filter((l) => l.date > since);
  if (!sent.length) return { kind: 'reminder' };
  const last = sent.reduce((a, b) => (STEPS.indexOf(b.step) >= STEPS.indexOf(a.step) ? b : a));
  const ready = addDays(last.date, GAP);
  const after = STEPS[STEPS.indexOf(last.step) + 1] ?? (sums.covered ? 'claim' : 'lawyer');
  return today < ready ? { kind: 'pause', until: ready, after } : { kind: after };
}

/** What each buyer needs next and on which day, for days still to come. */
export function upcoming(book, today) {
  return book.buyers.flatMap((buyer) => {
    const sums = owed(book, buyer, today), step = nextStep(sums, buyer.log, today);
    if (step.kind === 'wait') return [{ buyer, on: addDays(step.until, 1), step: 'late', covered: sums.covered }];
    return step.kind === 'pause' ? [{ buyer, on: step.until, step: step.after, covered: sums.covered }] : [];
  });
}

// Reading a CSV exported from Tally, Excel or similar.
export function readCsv(source) {
  const s = source.replace(/^\ufeff/, '');
  const head = s.slice(0, s.search(/\r?\n|$/));
  const mark = ['\t', ';', ','].reduce((a, b) => (head.split(b).length > head.split(a).length ? b : a), ',');
  const rows = [[]];
  let cell = '', quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === mark) { rows.at(-1).push(cell.trim()); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell.trim()); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell.trim());
  return rows.filter((r) => r.some(Boolean));
}
const COLUMNS = {
  delivered: /deliver|accept|received on|challan date/i,
  date: /^(?!.*due).*date/i,
  phone: /phone|mobile|whatsapp|contact/i,
  days: /credit|terms/i,
  number: /(invoice|bill|voucher|ref|vch).*(no|num|#)|^(invoice|bill|voucher|ref\.?)$|^no\.?$/i,
  amount: /pending|balance|outstanding|closing/i,
  value: /amount|total|value|due/i,
  buyer: /party|customer|buyer|client|debtor|particulars|name/i,
};
export function toPaise(value) {
  const m = /^(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)\s*(dr|cr)?\.?$/i.exec(value.trim());
  if (!m || m[2]?.toLowerCase() === 'cr') return null; // Cr means the supplier owes the buyer.
  return Math.round(Number(m[1].replaceAll(',', '')) * 100) || null;
}
/** Returns { bills, skipped: [{ line, why }] }. */
export function billsFromCsv(source, today) {
  const rows = readCsv(source);
  let top = -1, col = {};
  for (let i = 0; i < Math.min(rows.length, 15) && top < 0; i++) {
    col = {};
    rows[i].forEach((name, c) => { const k = Object.keys(COLUMNS).find((k) => col[k] === undefined && COLUMNS[k].test(name)); if (k) col[k] = c; });
    if (col.buyer !== undefined && (col.amount ?? col.value) !== undefined && (col.delivered ?? col.date) !== undefined) top = i;
  }
  if (top < 0) return { bills: [], skipped: [], why: 'columns' };
  const bills = [], skipped = [];
  rows.slice(top + 1).forEach((row, i) => {
    const at = (k) => (col[k] === undefined ? '' : row[col[k]] ?? '');
    const line = top + i + 2;
    const buyer = at('buyer');
    if (!buyer || /^(grand )?total/i.test(buyer)) return;
    const amount = toPaise(at('amount') || at('value'));
    const given = at('delivered') && parseDate(at('delivered'), today);
    const accepted = given || parseDate(at('date'), today);
    const why = !amount ? 'amount' : !accepted ? 'date' : accepted > today ? 'future' : accepted < OLDEST ? 'old' : null;
    if (why) { skipped.push({ line, buyer, why }); return; }
    const days = /\d+/.exec(at('days'));
    bills.push({ buyer: buyer.slice(0, 200), number: at('number').slice(0, 40), phone: at('phone').slice(0, 20), amount, accepted, agreedDays: days ? Number(days[0]) : null, guessed: !given });
  });
  return { bills, skipped };
}

export function whatsappLink(phone, message) {
  let n = phone.replace(/\D/g, '').replace(/^0+/, '');
  if (n.length === 10) n = `91${n}`;
  return `https://wa.me/${n.length >= 11 ? n : ''}?text=${encodeURIComponent(message)}`;
}

export function sampleBook(today) {
  const book = emptyBook();
  book.sample = true;
  book.profile = { name: 'Neelam Packaging Works', city: 'Kanpur', phone: '', upi: '', udyam: 'UDYAM-UP-43-0000000', udyamDate: '2023-04-10', size: 'micro', work: 'make' };
  const ago = (n) => addDays(today, -n);
  addBill(book, { buyer: 'Sample Traders', number: 'NP-118', amount: 18_500_000, accepted: ago(142), agreedDays: 30, payments: [{ date: ago(60), amount: 4_000_000 }] });
  addBill(book, { buyer: 'Sample Traders', number: 'NP-131', amount: 9_240_000, accepted: ago(75), agreedDays: 30 });
  addBill(book, { buyer: 'Example Foods', number: 'NP-140', amount: 6_600_000, accepted: ago(38), agreedDays: null });
  addBill(book, { buyer: 'Demo Pharma', number: 'NP-125', amount: 32_000_000, accepted: ago(118), agreedDays: 60 });
  addBill(book, { buyer: 'Test Garments', number: 'NP-152', amount: 4_750_000, accepted: ago(9), agreedDays: 30 });
  book.buyers[0].log.push({ date: ago(30), step: 'reminder' }, { date: ago(18), step: 'firm' });
  book.buyers[2].log.push({ date: ago(3), step: 'reminder' });
  return book;
}
