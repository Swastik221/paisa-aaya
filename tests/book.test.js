import test from 'node:test';
import assert from 'node:assert/strict';
import { addBill, billsFromCsv, clean, cover, emptyBook, goodUdyam, load, nextStep, owed, sampleBook, save, toPaise, upcoming, whatsappLink } from '../site/book.js';
import { message } from '../site/messages.js';

const TODAY = '2027-01-01';
const covered = { name: 'Asha Works', work: 'make', size: 'micro', udyam: 'UDYAM-UP-43-0000001' };
const withBill = (over = {}, profile = covered) => {
  const book = { ...emptyBook(), profile };
  addBill(book, { buyer: 'Sharma Traders', amount: 100_000_00, accepted: '2026-11-01', ...over });
  return book;
};
const sums = (book) => owed(book, book.buyers[0], TODAY);

test('who the interest rule covers', () => {
  assert.equal(cover(covered), 'yes');
  assert.equal(cover({ ...covered, work: 'resell' }), 'resell');
  assert.equal(cover({ ...covered, size: 'medium' }), 'medium');
  assert.equal(cover({ ...covered, udyam: '' }), 'udyam');
  assert.equal(cover({}), 'ask');
  assert.ok(goodUdyam('UDYAM-UP-43-0000001'));
  assert.ok(!goodUdyam('UDYAM-1'));
});

test('interest is counted only for suppliers the rule covers', () => {
  assert.ok(sums(withBill()).interest > 0);
  assert.equal(sums(withBill({}, { ...covered, work: 'resell' })).interest, 0);
  assert.equal(sums(withBill({}, {})).interest, 0);
});

test('bills from before Udyam registration are marked', () => {
  assert.equal(sums(withBill({}, { ...covered, udyamDate: '2026-12-01' })).bills[0].contested, true);
  assert.equal(sums(withBill({}, { ...covered, udyamDate: '2024-12-01' })).bills[0].contested, false);
});

test('steps go one at a time, a week apart', () => {
  const s = sums(withBill());
  const next = (...log) => nextStep(s, log.map(([date, step]) => ({ date, step })), TODAY);
  assert.deepEqual(next(), { kind: 'reminder' });
  assert.deepEqual(next(['2026-12-30', 'reminder']), { kind: 'pause', until: '2027-01-06', after: 'firm' });
  assert.deepEqual(next(['2026-12-20', 'reminder']), { kind: 'firm' });
  assert.deepEqual(next(['2026-12-10', 'reminder'], ['2026-12-18', 'firm']), { kind: 'notice' });
  assert.deepEqual(next(['2026-12-02', 'reminder'], ['2026-12-10', 'firm'], ['2026-12-18', 'notice']), { kind: 'claim' });
  assert.deepEqual(next(['2026-06-01', 'notice']), { kind: 'reminder' }); // about an older bill
  const trader = sums(withBill({}, { ...covered, work: 'resell' }));
  assert.equal(nextStep(trader, [{ date: '2026-12-10', step: 'notice' }], TODAY).kind, 'lawyer');
});

test('nothing to chase', () => {
  assert.deepEqual(nextStep(sums(withBill({ accepted: '2026-12-28' })), [], TODAY), { kind: 'wait', until: '2027-01-12' });
  const paid = { payments: [{ date: '2026-12-31', amount: 100_000_00 }] };
  assert.equal(nextStep(sums(withBill(paid)), [], TODAY).kind, 'interest');
  assert.equal(nextStep(sums(withBill({ ...paid, waived: true })), [], TODAY).kind, 'done');
});

test('the same bill is not added twice, and buyer names match loosely', () => {
  const book = withBill({ number: 'A1' });
  assert.equal(addBill(book, { buyer: 'SHARMA  traders.', number: 'A1', amount: 1, accepted: '2026-11-01' }), null);
  assert.ok(addBill(book, { buyer: 'SHARMA  traders.', number: 'A2', amount: 1, accepted: '2026-11-01' }));
  addBill(book, { buyer: 'शर्मा', amount: 1, accepted: '2026-11-01' });
  addBill(book, { buyer: 'शर्मी', amount: 1, accepted: '2026-11-01' });
  assert.deepEqual(book.buyers.map((b) => b.name), ['Sharma Traders', 'शर्मा', 'शर्मी']);
});

test('messages name the law only when it applies', () => {
  for (const lang of ['en', 'hi', 'mix']) for (const step of ['reminder', 'firm', 'notice']) {
    for (const profile of [covered, { ...covered, work: 'resell' }]) {
      const book = withBill({ number: 'A1' }, profile);
      const m = message(step, lang, { buyer: book.buyers[0], sums: sums(book), profile, today: TODAY, letGo: true });
      assert.doesNotMatch(m, /undefined|NaN|null/);
      assert.match(m, /Asha Works$/);
      assert.match(m, /₹1,00,000/);
      const legal = /MSMED|एमएसएमईडी|Facilitation|interest|ब्याज/.test(m);
      assert.equal(legal, step !== 'reminder' && profile === covered, `${lang} ${step}`);
    }
  }
});

test('a Tally style export', () => {
  const csv = 'Neelam Works\nBills Receivable\nDate,Ref. No.,Party\'s Name,Pending Amount,Due on\n1-Nov-26,NP-1,"Sharma, Sons & Co","1,20,000.00 Dr",1-Dec-26\n5-Nov-26,NP-2,Gupta Stores,"5,000.00 Cr",\n2-Feb-29,NP-3,Later Ltd,100,\nsoon,NP-4,Odd Ltd,100,\n,,Grand Total,"1,25,000.00",\n';
  const { bills, skipped } = billsFromCsv(csv, TODAY);
  assert.equal(bills.length, 1);
  assert.deepEqual([bills[0].buyer, bills[0].number, bills[0].amount, bills[0].accepted, bills[0].guessed], ['Sharma, Sons & Co', 'NP-1', 120_000_00, '2026-11-01', true]);
  assert.deepEqual(skipped.map((s) => [s.line, s.why]), [[5, 'amount'], [6, 'future'], [7, 'date']]);
  assert.equal(billsFromCsv('a,b\n1,2', TODAY).why, 'columns');
});

test('a sheet with a delivery date, credit days and a phone', () => {
  const { bills } = billsFromCsv('Customer;Invoice No;Invoice Date;Delivery Date;Amount;Credit days;Mobile\nA;1;01/11/2026;04/11/2026;₹500;30 days;98765 43210', TODAY);
  assert.deepEqual([bills[0].accepted, bills[0].guessed, bills[0].agreedDays, bills[0].phone, bills[0].amount], ['2026-11-04', false, 30, '98765 43210', 500_00]);
});

test('amounts', () => {
  assert.equal(toPaise('Rs. 1,20,000.50'), 12000050);
  assert.equal(toPaise('₹ 99'), 9900);
  assert.equal(toPaise('-5'), null);
  assert.equal(toPaise('abc'), null);
});

test('saved books survive, and broken ones do not break the app', () => {
  const box = { getItem() { return this.v; }, setItem(_, v) { this.v = v; } };
  const book = sampleBook(TODAY);
  save(book, box);
  assert.deepEqual(load(box).bills, book.bills);
  box.v = '{oops';
  assert.deepEqual(load(box), emptyBook());
  const bad = clean({ buyers: [{ id: 'x', name: 'A' }, { name: 'no id' }], bills: [{ buyerId: 'x', amount: 1.5, accepted: '2026-01-01' }, { buyerId: 'x', amount: 5, accepted: 'nope' }, { buyerId: 'zz', amount: 5, accepted: '2026-01-01' }] });
  assert.equal(bad.buyers.length, 1);
  assert.equal(bad.bills.length, 0);
});

test('WhatsApp links', () => {
  assert.match(whatsappLink('98765 43210', 'a&b'), /^https:\/\/wa\.me\/919876543210\?text=a%26b$/);
  assert.match(whatsappLink('+91 98765-43210', ''), /\/919876543210\?/);
  assert.match(whatsappLink('', 'x'), /wa\.me\/\?text=x/);
});

test('days to be reminded about', () => {
  const days = (book) => upcoming(book, TODAY).map((u) => [u.on, u.step]);
  assert.deepEqual(days(withBill({ accepted: '2026-12-28' })), [['2027-01-13', 'late']]); // the day after the last day
  const sent = withBill();
  assert.deepEqual(days(sent), []); // already due, so the app shows it instead
  sent.buyers[0].log.push({ date: TODAY, step: 'reminder' });
  assert.deepEqual(days(sent), [['2027-01-08', 'firm']]);
});
