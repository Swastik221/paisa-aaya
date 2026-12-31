// Turns one spoken or typed line into a bill. English, Hindi and Hinglish.
// It only fills in a form, which the person checks before anything is saved.
import { addDays, toDay } from './interest.js';

const NUMBERS = {
  0: 'zero shunya शून्य', 1: 'one ek एक', 2: 'two do दो', 3: 'three teen tin तीन', 4: 'four char chaar चार', 5: 'five paanch panch पांच पाँच',
  6: 'six chhe che chhah छह छः छे', 7: 'seven saat sat सात', 8: 'eight aath ath आठ', 9: 'nine nau नौ', 10: 'ten das dus दस',
  11: 'eleven gyarah gyara ग्यारह', 12: 'twelve barah bara बारह', 13: 'thirteen terah tera तेरह', 14: 'fourteen chaudah chauda चौदह',
  15: 'fifteen pandrah pandra पंद्रह पन्द्रह', 16: 'sixteen solah sola सोलह', 17: 'seventeen satrah satra सत्रह', 18: 'eighteen atharah athara अठारह',
  19: 'nineteen unnis उन्नीस', 20: 'twenty bees bis बीस', 21: 'ikkis इक्कीस', 22: 'bais बाईस बाइस', 23: 'teis तेईस तेइस', 24: 'chaubis चौबीस',
  25: 'pachees pachis पच्चीस', 26: 'chhabbis chabbis छब्बीस', 27: 'sattais सत्ताईस सत्ताइस', 28: 'atthais अट्ठाईस अट्ठाइस', 29: 'untis उनतीस उन्तीस',
  30: 'thirty tees tis तीस', 31: 'ikattis इकतीस', 32: 'battis बत्तीस', 33: 'taintis तैंतीस', 34: 'chauntis चौंतीस', 35: 'paintis पैंतीस',
  36: 'chhattis chattis छत्तीस', 37: 'saintis सैंतीस', 38: 'adtis अड़तीस', 39: 'untalis उनतालीस', 40: 'forty chalis chaalis चालीस',
  41: 'iktalis इकतालीस', 42: 'bayalis बयालीस', 43: 'taintalis तैंतालीस', 44: 'chauvalis चौवालीस चवालीस', 45: 'paintalis पैंतालीस',
  46: 'chhiyalis छियालीस', 47: 'saintalis सैंतालीस', 48: 'adtalis अड़तालीस', 49: 'unchas उनचास', 50: 'fifty pachas pachaas पचास',
  51: 'ikyavan इक्यावन', 52: 'bavan बावन', 53: 'tirpan तिरपन', 54: 'chauvan चौवन', 55: 'pachpan पचपन', 56: 'chhappan छप्पन', 57: 'sattavan सत्तावन',
  58: 'atthavan अट्ठावन', 59: 'unsath उनसठ', 60: 'sixty saath sath साठ', 61: 'iksath इकसठ', 62: 'basath बासठ', 63: 'tirsath तिरसठ', 64: 'chaunsath चौंसठ',
  65: 'painsath पैंसठ', 66: 'chhiyasath छियासठ', 67: 'sadsath सड़सठ', 68: 'adsath अड़सठ', 69: 'unhattar उनहत्तर', 70: 'seventy sattar सत्तर',
  71: 'ikhattar इकहत्तर', 72: 'bahattar बहत्तर', 73: 'tihattar तिहत्तर', 74: 'chauhattar चौहत्तर', 75: 'pachhattar pachattar पचहत्तर', 76: 'chhihattar छिहत्तर',
  77: 'satattar सतहत्तर', 78: 'athhattar अठहत्तर', 79: 'unasi उनासी', 80: 'eighty assi अस्सी', 81: 'ikyasi इक्यासी', 82: 'bayasi बयासी', 83: 'tirasi तिरासी',
  84: 'chaurasi चौरासी', 85: 'pachasi पचासी', 86: 'chhiyasi छियासी', 87: 'satasi सत्तासी सतासी', 88: 'atthasi अट्ठासी अठासी', 89: 'navasi नवासी',
  90: 'ninety nabbe नब्बे', 91: 'ikyanve इक्यानवे', 92: 'banve बानवे', 93: 'tiranve तिरानवे', 94: 'chauranve चौरानवे', 95: 'panchanve पचानवे पंचानवे',
  96: 'chhiyanve छियानवे', 97: 'sattanve सत्तानवे', 98: 'atthanve अट्ठानवे', 99: 'ninyanve निन्यानवे',
};
const MULTIPLES = { 100: 'hundred sau so सौ', 1000: 'thousand k hazaar hazar hajar hajaar हजार', 100000: 'lakh lakhs lac lacs laakh लाख', 10000000: 'crore crores cr karod करोड' };
const FRACTIONS = { 'dedh डेढ': 1.5, 'dhai ढाई': 2.5 };
const OFFSETS = { 'sawa sava सवा': 0.25, 'saadhe sadhe साढे': 0.5, 'paune पौने': -0.25 };
const MONTHS = [
  'january jan janvari जनवरी', 'february feb farvari फरवरी', 'march mar मार्च', 'april apr aprail अप्रैल', 'may mai मई', 'june jun जून',
  'july jul julai जुलाई', 'august aug agast अगस्त', 'september sep sept sitambar सितंबर सितम्बर', 'october oct aktubar अक्टूबर अक्तूबर',
  'november nov navambar नवंबर नवम्बर', 'december dec disambar दिसंबर दिसम्बर',
];

// Some Hindi letters can be typed with or without the dot below; drop it so both match.
const plain = (s) => s.normalize('NFD').replace(/\u093c/g, '').normalize('NFC');
const table = (entries) => new Map(entries.flatMap(([words, value]) => plain(words).split(' ').map((w) => [w, value])));
const NUMBER = table(Object.entries(NUMBERS).map(([n, words]) => [words, Number(n)]));
const MULTIPLE = table(Object.entries(MULTIPLES).map(([n, words]) => [words, Number(n)]));
const FRACTION = table(Object.entries(FRACTIONS));
const OFFSET = table(Object.entries(OFFSETS));
const MONTH = table(MONTHS.map((words, i) => [words, i + 1]));
const set = (words) => new Set(plain(words).split(' '));

const DAYS = set('day days din दिन दिनों');
const WEEKS = set('week weeks hafte hafta हफ्ते हफ्ता');
const MONTHS_LONG = set('month months mahine mahina maheene महीने महीना');
const AGO = set('ago pehle pahle पहले');
const RUPEES = set('rs rs. inr rupees rupee rupaye rupay rupaiye rupya रुपये रुपए रूपये रुपया');
const KO = set('ko को');
const SE = set('se से');
const KE = set('ke के');
const PAAS = set('paas pas पास');
const PAR = set('par pe पर');
const NE = set('ne ने');
const FILLER = set('maine humne hamne hum ham main मैंने हमने हम मैं i we have');
const BILL = set('bill invoice inv challan बिल चालान');
const NO = set('no no. number num # नंबर नं');
const BEFORE_TODAY = table([['today aaj आज', 0], ['yesterday kal कल', 1], ['parso parson परसों', 2]]); // kal can mean tomorrow, but goods were already given

const digits = (w) => (/^\d+(\.\d+)?$/.test(w) ? Number(w) : null);

/** Reads a number starting at word i. Returns { value, next, sure } or null. */
export function readNumber(words, i) {
  let total = 0, part = null, offset = 0, sawMultiple = false, sawDigits = false;
  const start = i;
  for (; i < words.length; i++) {
    const w = words[i];
    if (FRACTION.has(w) && part === null) { part = FRACTION.get(w); continue; }
    if (OFFSET.has(w) && part === null && !offset) { offset = OFFSET.get(w); continue; }
    const n = digits(w) ?? NUMBER.get(w);
    if (n !== undefined && n !== null) {
      const isDigit = digits(w) !== null;
      if (part === null) part = n;
      else if (!isDigit && part >= 20 && part % 10 === 0 && n < 10) part += n; // twenty five
      else if (!isDigit && part >= 100 && n < 100) part += n; // two hundred five
      else break;
      sawDigits ||= isDigit;
      continue;
    }
    if (MULTIPLE.has(w) && (part !== null || offset || i > start)) {
      const m = MULTIPLE.get(w);
      const base = (part ?? (offset ? 1 : 0)) + offset;
      if (!base) break;
      offset = 0;
      sawMultiple = true;
      if (m === 100) part = base * 100;
      else { total += base * m; part = null; }
      continue;
    }
    break;
  }
  if (i === start || (part === null && !total)) return null;
  const value = Math.round((total + (part ?? 0) + (offset && part !== null ? offset : 0)) * 100) / 100;
  return { value, next: i, sure: sawMultiple, digits: sawDigits };
}

function split(text) {
  return plain(text)
    .replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d))
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/₹/g, ' rs ')
    .replace(/\brs\.?(?=\s*\d)/gi, ' rs ')
    .replace(/(\d)(st|nd|rd|th)\b/gi, '$1')
    .replace(/(\d)(k|lakhs?|lacs?|cr|crores?)\b/gi, '$1 $2')
    .replace(/([,;।!?])/g, ' $1 ')
    .replace(/\.(?=\s|$)/g, ' . ')
    .split(/\s+/).filter(Boolean);
}

const iso = (y, m, d) => {
  const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  try { toDay(s); return s; } catch { return null; }
};
/** A date with no year is the most recent one that has already happened. */
function pastDate(d, m, y, today) {
  if (y) return iso(y < 100 ? 2000 + y : y, m, d);
  const thisYear = Number(today.slice(0, 4));
  const s = iso(thisYear, m, d);
  return s && s <= today ? s : iso(thisYear - 1, m, d);
}

export function parseDate(text, today) {
  const t = text.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(t);
  if (m) return pastDate(+m[1], +m[2], +m[3], today);
  m = /^(\d{1,2})[\s/.-]([^\s\d/.-]+)[\s/.,-]*(\d{4}|\d{2})?$/.exec(plain(t).toLowerCase());
  if (m && MONTH.has(m[2])) return pastDate(+m[1], MONTH.get(m[2]), m[3] ? +m[3] : 0, today);
  return null;
}

/** Returns { buyer, number, amount (paise), accepted, agreedDays }, with null for anything it did not hear. */
export function parseLine(text, today) {
  const raw = split(text);
  const words = raw.map((w) => w.toLowerCase());
  const used = new Array(words.length).fill(false);
  const use = (a, b) => used.fill(true, a, b);
  const free = (i) => i >= 0 && i < words.length && !used[i];
  const out = { buyer: null, number: null, amount: null, accepted: null, agreedDays: null };

  // "bill no 452"
  for (let i = 0; i < words.length - 2; i++) {
    if (BILL.has(words[i]) && NO.has(words[i + 1]) && /\d/.test(words[i + 2])) { out.number = raw[i + 2]; use(i, i + 3); break; }
  }
  // Dates with a month name, either way round.
  for (let i = 0; i < words.length && !out.accepted; i++) {
    if (!MONTH.has(words[i])) continue;
    const day = words[i - 1] === 'of' ? i - 2 : i - 1; // "3rd of November"
    const before = day >= 0 ? digits(words[day]) ?? NUMBER.get(words[day]) : null;
    const after = i + 1 < words.length ? digits(words[i + 1]) : null;
    const yearAt = (k) => (/^20\d\d$/.test(words[k] ?? '') ? +words[k] : 0);
    if (before >= 1 && before <= 31) {
      out.accepted = pastDate(before, MONTH.get(words[i]), yearAt(i + 1), today);
      if (out.accepted) use(day, i + (yearAt(i + 1) ? 2 : 1));
    } else if (after >= 1 && after <= 31) {
      const k = words[i + 2] === ',' ? i + 3 : i + 2;
      out.accepted = pastDate(after, MONTH.get(words[i]), yearAt(k), today);
      if (out.accepted) use(i, yearAt(k) ? k + 1 : i + 2);
    }
  }
  // 03/11/2026
  for (let i = 0; i < words.length && !out.accepted; i++) {
    if (!/^\d{1,4}[/-]\d{1,2}[/-]\d{1,4}$/.test(words[i])) continue;
    out.accepted = parseDate(words[i], today);
    if (out.accepted) use(i, i + 1);
  }
  // "20 days ago", or "30 days" of credit
  for (let i = 0; i < words.length; i++) {
    if (used[i]) continue;
    const n = readNumber(words, i);
    if (!n || n.next >= words.length) continue;
    const unit = words[n.next];
    const size = DAYS.has(unit) ? 1 : WEEKS.has(unit) ? 7 : MONTHS_LONG.has(unit) ? 30 : 0;
    if (!size || n.value > 1000) { i = n.next - 1; continue; }
    if (AGO.has(words[n.next + 1])) { out.accepted ??= addDays(today, -Math.round(n.value * size)); use(i, n.next + 2); }
    else if (out.agreedDays === null) { out.agreedDays = Math.round(n.value * size); use(i, n.next + 1); }
    i = n.next;
  }
  if (!out.accepted) {
    const at = words.findIndex((w) => BEFORE_TODAY.has(w));
    if (at >= 0) { out.accepted = addDays(today, -BEFORE_TODAY.get(words[at])); use(at, at + 1); }
  }
  // The amount: a number with lakh/hazaar or a rupee word, else the largest plain number.
  let best = null;
  for (let i = 0; i < words.length; i++) {
    if (used[i]) continue;
    const n = readNumber(words, i);
    if (!n) continue;
    if (used.slice(i, n.next).some(Boolean)) continue;
    const money = RUPEES.has(words[i - 1]) || RUPEES.has(words[n.next]);
    const score = (money ? 4 : 0) + (n.sure ? 2 : 0) + (n.digits && n.value >= 100 ? 1 : 0);
    if (score && (!best || score > best.score || (score === best.score && n.value > best.value))) best = { ...n, from: i, score };
    i = n.next - 1;
  }
  if (best) {
    out.amount = Math.round(best.value * 100);
    use(RUPEES.has(words[best.from - 1]) ? best.from - 1 : best.from, RUPEES.has(words[best.next]) ? best.next + 1 : best.next);
  }

  // The buyer: "X ko", "X se", "to X", or "X owes".
  const back = (end) => {
    let a = end;
    while (free(a - 1) && !/^[,;.।!?]$/.test(words[a - 1]) && !KO.has(words[a - 1]) && !FILLER.has(words[a - 1])) a--;
    return raw.slice(a, end).join(' ');
  };
  const STOP = set('on for worth of at with dated and invoice bill goods in , . ; owes owe has have rs');
  const forward = (from) => {
    let b = from;
    while (free(b) && !STOP.has(words[b])) b++;
    return raw.slice(from, b).join(' ');
  };
  const markers = [
    [(w) => KO.has(w), back], [(w) => SE.has(w), back], [(w, i) => KE.has(w) && PAAS.has(words[i + 1]), back], [(w) => PAR.has(w), back], [(w) => NE.has(w), back], [(w) => w === 'owes' || w === 'owe', back],
    [(w) => w === 'to' || w === 'from', (i) => forward(i + 1)],
  ];
  for (const [is, take] of markers) {
    for (let i = 0; i < words.length && !out.buyer; i++) if (!used[i] && is(words[i], i)) out.buyer = take(i).trim() || null;
    if (out.buyer) break;
  }
  // "Rajesh Kumar 50000 5 nov": a short name before the first thing understood.
  const first = used.indexOf(true);
  if (!out.buyer && out.amount && first > 0 && first <= 3 && !words.slice(0, first).some((w) => STOP.has(w) || FILLER.has(w) || NUMBER.has(w))) out.buyer = back(first) || null;
  if (out.buyer) out.buyer = out.buyer.replace(/^(the|m\/s\.?)\s+/i, '').slice(0, 80);
  return out;
}
