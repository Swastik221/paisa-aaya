// Interest on late payments under sections 15 and 16 of the MSMED Act, 2006.
// Money is in whole paise. Dates are 'YYYY-MM-DD' strings.

// RBI Bank Rate, per cent a year, from the day each circular took effect.
// Add a row when RBI changes the rate, and update RATES_CHECKED.
export const BANK_RATES = [
  ['2023-02-08', 6.75], // rbi.org.in NotificationUser.aspx?Id=12450
  ['2025-02-07', 6.50], // Id=12776
  ['2025-04-09', 6.25], // Id=12832
  ['2025-06-06', 5.75], // Id=12857
  ['2025-12-05', 5.50], // Id=13208
  ['2026-10-07', 5.75], // Id=13728
  ['2026-12-04', 6.25], // Id=13777
];
export const RATES_CHECKED = '2027-01-01';
export const OLDEST = BANK_RATES[0][0];

const DAY = 86400000;
export const toDay = (iso) => {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? Date.parse(`${iso}T00:00:00Z`) : NaN;
  // Date.parse rolls 31 February over in some engines, so check it survives the round trip.
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== iso) throw new RangeError(`Not a date: ${iso}`);
  return time / DAY;
};
export const toIso = (day) => new Date(day * DAY).toISOString().slice(0, 10);
export const addDays = (iso, n) => toIso(toDay(iso) + n);
export const daysBetween = (a, b) => toDay(b) - toDay(a);

/** The last day the buyer can pay on time: 15 days with nothing in writing, else what was agreed, never over 45. */
export function lastDayToPay(accepted, agreedDays = null) {
  return addDays(accepted, agreedDays === null ? 15 : Math.min(agreedDays, 45));
}

function bankRateOn(day) {
  let found = null;
  for (const [from, rate] of BANK_RATES) if (toDay(from) <= day) found = rate;
  if (found === null) throw new RangeError(`No bank rate before ${OLDEST}`);
  return found;
}

function monthsAfter(startDay, n) {
  const d = new Date(startDay * DAY);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last)) / DAY;
}

/**
 * What a buyer owes on one bill at the end of `asOf`.
 * Where the law leaves room, this takes the reading that gives the smaller claim:
 * payments reduce the bill before the interest, and interest stops once the bill itself is paid.
 */
export function claim({ accepted, agreedDays = null, amount, payments = [] }, asOf) {
  const lastDay = lastDayToPay(accepted, agreedDays);
  const start = toDay(lastDay) + 1;
  const end = toDay(asOf);
  const paid = payments
    .map((p) => ({ day: toDay(p.date), amount: p.amount }))
    .filter((p) => p.day <= end)
    .sort((a, b) => a.day - b.day);

  let principal = amount, compounded = 0, accrued = 0;
  const pay = (sum) => {
    const a = Math.min(sum, principal); principal -= a; sum -= a;
    const b = Math.min(sum, compounded); compounded -= b; sum -= b;
    accrued -= Math.min(sum, accrued);
  };
  for (const p of paid) if (p.day < start) pay(p.amount);

  // Cut the delay into stretches with one balance and one rate.
  const rests = new Set();
  for (let n = 1, day; (day = monthsAfter(start, n)) <= end; n++) rests.add(day);
  const cuts = new Set([start, end + 1, ...rests]);
  for (const [from] of BANK_RATES) cuts.add(toDay(from));
  for (const p of paid) cuts.add(p.day + 1);
  const edges = [...cuts].filter((d) => d >= start && d <= end + 1).sort((a, b) => a - b);

  const rows = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const from = edges[i], to = edges[i + 1];
    if (rests.has(from)) { compounded += accrued; accrued = 0; }
    if (principal > 0) {
      const rate = bankRateOn(from) * 3;
      const balance = principal + compounded;
      const interest = Math.round(balance * rate / 100 * (to - from) / 365);
      accrued += interest;
      rows.push({ from: toIso(from), to: toIso(to - 1), days: to - from, balance, rate, interest });
    }
    for (const p of paid) if (p.day === to - 1) pay(p.amount);
  }

  const interest = compounded + accrued;
  return { lastDay, daysLate: principal > 0 ? Math.max(0, end - start + 1) : 0, principal, interest, total: principal + interest, rows };
}
