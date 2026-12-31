import test from 'node:test';
import assert from 'node:assert/strict';
import { claim, lastDayToPay, toDay, addDays } from '../site/interest.js';

const LAKH = 1_00_000_00; // paise
const bill = (over = {}) => ({ accepted: '2026-01-01', amount: LAKH, ...over });

test('the last day to pay is 15 days, or what was agreed, up to 45', () => {
  assert.equal(lastDayToPay('2026-01-01'), '2026-01-16');
  assert.equal(lastDayToPay('2026-01-01', 7), '2026-01-08');
  assert.equal(lastDayToPay('2026-01-01', 45), '2026-02-15');
  assert.equal(lastDayToPay('2026-01-01', 90), '2026-02-15');
  assert.equal(lastDayToPay('2026-01-01', 0), '2026-01-01');
});

test('nothing is added until the day after the last day', () => {
  assert.equal(claim(bill(), '2026-01-16').interest, 0);
  const first = claim(bill(), '2026-01-17');
  assert.equal(first.daysLate, 1);
  assert.equal(first.interest, 4521); // 1,00,000 x 16.5% / 365 = 45.21
});

test('one month is simple interest, then it compounds', () => {
  // 31 days: 17 Jan to 16 Feb. 1,00,000 x 16.5% x 31/365 = 1,401.37
  assert.equal(claim(bill(), '2026-02-16').interest, 140137);
  // Next 28 days run on 1,01,401.37: 1,283.49
  const two = claim(bill(), '2026-03-16');
  assert.equal(two.rows[1].balance, LAKH + 140137);
  assert.equal(two.interest, 140137 + 128349);
});

test('a change in bank rate applies from its own day', () => {
  const rows = claim(bill({ accepted: '2026-09-15' }), '2026-10-10').rows;
  assert.deepEqual(rows.map((r) => [r.from, r.to, r.rate]), [
    ['2026-10-01', '2026-10-06', 16.5],
    ['2026-10-07', '2026-10-10', 17.25],
  ]);
});

test('the same total comes from adding it up one day at a time', () => {
  const rateOn = (d) => (d >= '2026-12-04' ? 18.75 : d >= '2026-10-07' ? 17.25 : 16.5);
  let balance = LAKH, accrued = 0;
  for (let d = '2026-01-17'; d <= '2026-12-31'; d = addDays(d, 1)) {
    if (d.endsWith('-17') && d !== '2026-01-17') { balance += accrued; accrued = 0; }
    accrued += balance * rateOn(d) / 100 / 365;
  }
  const got = claim(bill(), '2026-12-31').total;
  assert.ok(Math.abs(got - (balance + accrued)) < 20, `${got} against ${balance + accrued}`);
});

test('month ends do not drift', () => {
  const rows = claim(bill({ accepted: '2026-01-15' }), '2026-04-30').rows; // starts 31 Jan
  assert.deepEqual(rows.map((r) => r.from), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
});

test('part payments come off the bill first', () => {
  const early = claim(bill({ payments: [{ date: '2026-01-10', amount: LAKH / 2 }] }), '2026-02-16');
  assert.equal(early.principal, LAKH / 2);
  assert.equal(early.interest, 70068);
  const late = claim(bill({ payments: [{ date: '2026-01-17', amount: LAKH / 2 }] }), '2026-01-18');
  assert.equal(late.interest, 4521 + 2260);
});

test('paying the bill stops the interest but does not erase it', () => {
  const paid = bill({ payments: [{ date: '2026-02-16', amount: LAKH }] });
  assert.equal(claim(paid, '2026-02-16').total, 140137);
  assert.equal(claim(paid, '2026-12-31').total, 140137);
  assert.equal(claim(paid, '2026-12-31').daysLate, 0);
  const all = bill({ payments: [{ date: '2026-02-16', amount: LAKH + 140137 }] });
  assert.equal(claim(all, '2026-12-31').total, 0);
});

test('payments after the date asked about are ignored', () => {
  assert.equal(claim(bill({ payments: [{ date: '2026-03-01', amount: LAKH }] }), '2026-02-16').total, LAKH + 140137);
});

test('dates that do not exist, or have no known rate, are refused', () => {
  assert.throws(() => toDay('2026-02-31'), RangeError);
  assert.throws(() => toDay('01/02/2026'), RangeError);
  assert.throws(() => claim(bill({ accepted: '2022-01-01' }), '2023-01-01'), /No bank rate/);
});
