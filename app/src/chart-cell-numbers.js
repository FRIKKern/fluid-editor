// Chart Data cells read as people write numbers (ours, not read on the oracle): thousands separators ('1,200', '1 200',
// '1.200,50' in a series that writes decimals with a comma), a currency sign before or after ('$12', '12 €', '£3.5k'), a
// trailing per cent ('45%'), a k or M ('1.5k', '2M'), a minus or brackets for negative ('(30)'), spaces round it. A typed,
// pasted or imported value cell is stored as the plain number; one that still is no number keeps its text (drawn as 0).
// The first sign a series drops is offered once as the chart's Value prefix or suffix, under the grid (unitAsk).
const SIGN = '[$€£¥₹₩₽¢]|kr';
const NUMBER = new RegExp(`^([-−+])?\\s*(${SIGN})?\\s*([-−+])?\\s*(\\d[\\d.,'\\s]*\\d|\\d|[.,]\\d+)(\\s*)([kKmM])?(\\s*)(%|${SIGN})?$`);
const parts = (text) => {
  let s = String(text ?? '').trim().replace(/[  ]/g, ' '), neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1).trim(); }
  const m = NUMBER.exec(s);
  return m && !(m[1] && m[3]) && !(m[2] && m[8]) ? { m, neg: neg !== !!/[-−]/.test(m[1] || m[3] || '') } : null;
};
// The digits with one decimal point: the later of a dot and a comma is the decimal; one kind alone is thousands when every
// group after the first is 3 digits (a comma always so; a dot only when decimalComma), else a single one is the decimal.
const plain = (digits, decimalComma) => {
  const d = digits.replace(/[\s']/g, ''), dot = d.lastIndexOf('.'), comma = d.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) { const dec = dot > comma ? '.' : ','; const [a, b, ...rest] = d.split(dec); return rest.length || /[.,]/.test(b) ? null : `${a.replace(/[.,]/g, '')}.${b}`; }
  const sep = dot >= 0 ? '.' : comma >= 0 ? ',' : '';
  if (!sep) return d;
  const groups = d.split(sep), thousands = groups[0].length >= 1 && groups[0].length <= 3 && groups.slice(1).every((g) => g.length === 3);
  if (thousands && (sep === ',' ? !decimalComma || groups.length > 2 : decimalComma || groups.length > 2)) return groups.join('');
  return groups.length === 2 ? `${groups[0]}.${groups[1]}` : null;
};
// The number a cell means, or null when it is no number. decimalComma: the series writes its decimals with a comma.
export function readNumber(text, decimalComma = false) {
  const p = parts(text);
  const n = p && plain(p.m[4], decimalComma);
  if (n === null || n === undefined) return null;
  const v = Number(n) * ({ k: 1e3, K: 1e3, m: 1e6, M: 1e6 }[p.m[6]] ?? 1);
  return Number.isFinite(v) ? +(p.neg ? -v : v).toPrecision(12) : null;
}
// The sign a cell carries, as a Value prefix or suffix ({ prefix: '$' }, { suffix: '%' }, { suffix: ' €' }), or null.
export function unitOf(text) {
  const p = parts(text);
  if (!p || readNumber(text) === null) return null;
  return p.m[2] ? { prefix: p.m[2] } : p.m[8] ? { suffix: `${(p.m[5] || p.m[7]) && p.m[8] !== '%' ? ' ' : ''}${p.m[8]}` } : null;
}
const isPlain = (t) => String(t ?? '').trim() !== '' && Number.isFinite(Number(t));
// A series writes decimals with a comma when one of its values has a comma that is no thousands separator ('3,5') or a
// dot before a comma ('1.200,50').
const decimalCommaOf = (values) => values.some((v) => { const d = parts(v)?.m[4].replace(/[\s']/g, ''); return !!d && (/\.\d*,/.test(d) || /^[^.,]*,(?:\d{1,2}|\d{4,})$/.test(d)); });
// The value cells (every row but the header, every column but the labels) as plain numbers where they read as one.
export function cleanData(data) {
  const comma = (data[0] || []).map((_, k) => k > 0 && decimalCommaOf(data.slice(1).map((row) => row[k])));
  return data.map((row, r) => (r ? row.map((v, k) => { if (!k || isPlain(v)) return v; const n = readNumber(v, comma[k]); return n === null ? v : String(n); }) : row));
}
// A value cell drawn as 0 although it holds text: the grid underlines it.
export const notANumber = (t) => String(t ?? '').trim() !== '' && !isPlain(t);

// The unit offer: the first sign a write drops from a value cell, once per sign, while the chart has no prefix or suffix.
let ask = null;
const asked = new Set();
export function offerUnit(b, raw) {
  if (b.chartPrefix || b.chartSuffix) return;
  for (const row of raw.slice(1)) for (const v of row.slice(1)) {
    const u = !isPlain(v) && unitOf(v), key = u && (u.prefix ? 'chartPrefix' : 'chartSuffix'), sign = u && (u.prefix ?? u.suffix);
    if (u && !asked.has(`${key}:${sign}`)) { ask = { bid: b.id, key, sign }; return; }
  }
}
// The open offer for block b ({ key, sign }) or null; answerUnit closes it for good and gives it back.
export const unitAsk = (b) => (ask && ask.bid === b?.id && !b.chartPrefix && !b.chartSuffix ? ask : null);
export const answerUnit = () => { const a = ask; ask = null; if (a) asked.add(`${a.key}:${a.sign}`); return a; };
