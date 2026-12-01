// Chart Data cells read the way people write numbers (ours, not read on the oracle). A value typed into a cell, pasted
// into the grid or opened from a .csv may carry thousands separators (1,200, 1 200, 1.200,50 in a series that writes
// decimals with a comma), a currency sign before or after ($12, 12 €, £3.5k), a trailing per cent (45%), a k or M (1.5k,
// 2M), a minus sign or brackets for negative ((30)) and spaces round it. Such a cell is stored as the plain number; one
// that still is no number keeps its text and draws as 0, marked in the grid. The first sign typed into a chart with no
// unit is offered once as its Value prefix or suffix under the grid.
const NUMBER = /^([-+−]?)\s*(\p{Sc}?)\s*([-+−]?)\s*(\d[\d.,\s]*|[.,]\d+)\s*([kKM]?)\s*(\p{Sc}?)\s*(%?)$/u;
const SCALE = { k: 1e3, K: 1e3, M: 1e6 };

// The number a cell's text stands for, or null when it is none. decimalComma reads 1.200,50 as 1200.5 and 3,5 as 3.5;
// without it a comma groups thousands, unless a dot comes before the last comma (1.200,50 still reads 1200.5).
export function readNumber(text, decimalComma = false) {
  let s = String(text ?? '').trim();
  if (!s) return null;
  if (!decimalComma && Number.isFinite(Number(s))) return Number(s);
  const paren = /^\((.*)\)$/.exec(s);
  if (paren) s = paren[1].trim();
  const m = NUMBER.exec(s);
  if (!m || (m[1] && m[3]) || (paren && (m[1] || m[3])) || (m[2] && m[6])) return null;
  let digits = m[4].replace(/(\d)\s+(?=\d)/g, '$1').trim();
  // In a decimal-comma series a lone dot that groups no thousands (2.75) is still a decimal point.
  const comma = decimalComma ? digits.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(digits) : digits.includes('.') && digits.lastIndexOf(',') > digits.lastIndexOf('.');
  digits = comma ? digits.replaceAll('.', '').replace(',', '.') : digits.replaceAll(',', '');
  if (!/^\d*\.?\d+$/.test(digits)) return null;
  const n = Number((Number(digits) * (SCALE[m[5]] || 1)).toPrecision(15));
  return paren || /[-−]/.test(m[1] + m[3]) ? -n : n;
}

// The unit a cell's text carries: { prefix: '$' } for $12, { suffix: '%' } for 45%, { suffix: '€' } for 12 €; null for none.
export function unitOf(text) {
  const s = String(text ?? '').trim().replace(/^\((.*)\)$/, '$1').trim();
  const m = readNumber(s) !== null && NUMBER.exec(s);
  if (!m) return null;
  return m[2] ? { prefix: m[2] } : m[7] ? { suffix: '%' } : m[6] ? { suffix: m[6] } : null;
}

// A series writes decimals with a comma when one of its cells ends in a comma and one or two digits (3,5 or 1.200,50).
const usesDecimalComma = (data, c) => data.slice(1).some((row) => /\d,\d{1,2}\D*$/.test(String(row[c] ?? '').trim()));

// The data with every value cell that reads as a number written as the plain number; the header row, the label column
// and cells that are no number stay as they are. Nothing to clean gives the data back as it was.
export function cleanData(data) {
  let changed = false;
  const commas = (data[0] ?? []).map((_, c) => c >= 1 && usesDecimalComma(data, c));
  const out = data.map((row, r) => row.map((v, c) => {
    if (!r || !c) return v;
    const n = readNumber(v, commas[c]);
    if (n === null || String(n) === v) return v;
    changed = true;
    return String(n);
  }));
  return changed ? out : data;
}

// A value cell the chart draws as 0 because it is no number: its text is kept and the grid underlines it.
export const notANumber = (v) => String(v ?? '').trim() !== '' && readNumber(v, /\d,\d{1,2}\D*$/.test(String(v).trim())) === null;

// The unit offer under the grid: one block's sign at a time, each sign offered once per block.
let pending = null;
const offered = new Set();
export function offerUnit(bid, unit) {
  const key = `${bid}\0${unit.prefix ?? ''}\0${unit.suffix ?? ''}`;
  if (offered.has(key)) return;
  offered.add(key);
  pending = { bid, unit };
}
export const unitOffer = (bid) => (pending?.bid === bid ? pending.unit : null);
export const closeUnitOffer = () => { pending = null; };
