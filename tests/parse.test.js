import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, readNumber, parseDate } from '../site/parse.js';

const TODAY = '2027-01-01';
const hear = (s) => { const r = parseLine(s, TODAY); return [r.buyer, r.amount && r.amount / 100, r.accepted, r.agreedDays]; };
const number = (s) => readNumber(s.split(' '), 0)?.value;

test('Indian numbers, said the way people say them', () => {
  for (const [said, value] of [
    ['pachaas hazaar', 50000], ['dedh lakh', 150000], ['dhai lakh', 250000], ['sawa lakh', 125000], ['sawa do lakh', 225000],
    ['saadhe teen lakh', 350000], ['paune do lakh', 175000], ['do lakh pachas hazaar', 250000], ['ek lakh bees hazaar paanch sau', 120500],
    ['twenty five thousand', 25000], ['two hundred', 200], ['1.5 lakh', 150000], ['ek crore das lakh', 11000000], ['saadhe saat hazaar', 7500],
    ['पचास हजार', 50000], ['डेढ लाख', 150000], ['dedh sau', 150],
  ]) assert.equal(number(said), value, said);
});

test('Hinglish', () => {
  assert.deepEqual(hear('Sharma Traders ko 3 November ko dedh lakh ka maal diya'), ['Sharma Traders', 150000, '2026-11-03', null]);
  assert.deepEqual(hear('Maine Gupta Stores ko 12 October ko 50 hazaar ka maal diya, 30 din ka udhaar'), ['Gupta Stores', 50000, '2026-10-12', 30]);
  assert.deepEqual(hear('3 November ko Sharma Traders ko do lakh ka maal diya'), ['Sharma Traders', 200000, '2026-11-03', null]);
  assert.deepEqual(hear('Verma Engineering se 85000 rupaye lene hain, 2 mahine pehle'), ['Verma Engineering', 85000, '2026-11-02', null]);
});

test('Hindi script, with or without the dot', () => {
  assert.deepEqual(hear('शर्मा ट्रेडर्स को 3 नवंबर को पचास हज़ार का माल दिया'), ['शर्मा ट्रेडर्स', 50000, '2026-11-03', null]);
  assert.deepEqual(hear('गुप्ता स्टोर्स को ३ नवंबर को डेढ़ लाख रुपये का माल दिया'), ['गुप्ता स्टोर्स', 150000, '2026-11-03', null]);
});

test('English', () => {
  assert.deepEqual(hear('Sold goods worth 2.5 lakh to Gupta Stores on 12 October, 30 days credit'), ['Gupta Stores', 250000, '2026-10-12', 30]);
  assert.deepEqual(hear('Mehta Textiles owes me ₹1,20,000 since 5th August 2026'), ['Mehta Textiles', 120000, '2026-08-05', null]);
  assert.deepEqual(hear('Delivered to Apex Tools on Oct 9, 2026 for Rs. 45000'), ['Apex Tools', 45000, '2026-10-09', null]);
  assert.deepEqual(hear('Rs 75000 to Apex Tools 20 days ago'), ['Apex Tools', 75000, '2026-12-12', null]);
});

test('other ways people put it', () => {
  assert.deepEqual(hear('Sharma Traders ke paas mera 80 hazaar baaki hai 10 October se'), ['Sharma Traders', 80000, '2026-10-10', null]);
  assert.deepEqual(hear('Sharma Traders par 80 hazaar baaki hai'), ['Sharma Traders', 80000, null, null]);
  assert.deepEqual(hear('Sharma Traders ne 3 November ka 50 hazaar nahi diya'), ['Sharma Traders', 50000, '2026-11-03', null]);
  assert.deepEqual(hear('maine kal Sharma ji ko 40000 ka maal diya'), ['Sharma ji', 40000, '2026-12-31', null]);
  assert.deepEqual(hear('I delivered 2 lakh worth of cartons to Saath Foods on 3rd of November'), ['Saath Foods', 200000, '2026-11-03', null]);
  assert.deepEqual(hear('I sold 200 boxes to Gupta Stores for 45,000 rupees on 5 November'), ['Gupta Stores', 45000, '2026-11-05', null]);
  assert.deepEqual(hear('Rajesh Kumar 50000 5 nov'), ['Rajesh Kumar', 50000, '2026-11-05', null]);
  assert.deepEqual(hear('May Traders ko 3 October ko 1 lakh 20 hazaar ka maal diya'), ['May Traders', 120000, '2026-10-03', null]);
  assert.deepEqual(hear('last month I gave Suresh goods worth fifty thousand'), [null, 50000, null, null]);
});

test('a bill number is not mistaken for money or a name', () => {
  assert.deepEqual(hear('Bill no 452 Mehta Textiles ko 12/10/2026 ko 1,25,000 ka'), ['Mehta Textiles', 125000, '2026-10-12', null]);
  assert.equal(parseLine('Bill no NP/452 Mehta Textiles ko 500 ka', TODAY).number, 'NP/452');
});

test('it leaves out what it did not hear', () => {
  assert.deepEqual(hear('hello'), [null, null, null, null]);
  assert.deepEqual(hear(''), [null, null, null, null]);
  assert.deepEqual(hear('50 hazaar'), [null, 50000, null, null]);
});

test('dates from files', () => {
  assert.equal(parseDate('03/11/2026', TODAY), '2026-11-03');
  assert.equal(parseDate('3-Nov-26', TODAY), '2026-11-03');
  assert.equal(parseDate('2026-11-03', TODAY), '2026-11-03');
  assert.equal(parseDate('31/02/2026', TODAY), null);
  assert.equal(parseDate('soon', TODAY), null);
});
