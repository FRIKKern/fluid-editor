// Chart Data cells read the way people write numbers (ours, not read on the oracle): thousands separators ('1,200',
// '1 200', '1.200,50' in a series whose values take a comma for decimals), a currency sign before or after ('$12', '12 €'),
// a trailing per cent ('45%'), a k or M ('1.5k', '2M'), a minus sign or brackets for negative ('(30)'), and spaces round it.
// A typed, pasted or imported value cell is stored as the plain number ('1200'); one that still is no number keeps its text,
// drawn as 0 and marked in the grid. The first sign cleaned in a series is offered once as the chart's unit under the grid.
// No imports: dialogs.js, chart-grid.js and editor.js all read it.
const SIGN = '[$€£¥₹₩₽¢]';
const SHAPE = new RegExp(`^([-−+]?)\\s*(${SIGN}?)\\s*([-−+]?)\\s*(\\d(?:[\\d.,' ]*\\d)?|[.,]\\d+)\\s*([kKM]?)\\s*(${SIGN}?)\\s*(%?)$`);
const PLAIN = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;

// The parts of a written number, or null: { neg, before, body, scale, after, pct }.
function partsOf(text) {
  let s = String(text ?? '').replace(/[  ]/g, ' ').trim(), neg = false;
  const brackets = /^\((.*)\)$/.exec(s);
  if (brackets) { neg = true; s = brackets[1].trim(); }
  const m = SHAPE.exec(s);
  if (!m) return null;
  const [, sign1, before, sign2, body, scale, after, pct] = m;
  if ((sign1 && sign2) || (brackets && (sign1 || sign2)) || (before && after) || ((before || after) && pct)) return null;
  return { neg: neg || /[-−]/.test(sign1 + sign2), before, body, scale, after, pct };
}

// '1,200' and '1.200' as thousands, '1,5' or '1.200,50' with a comma for decimals; the last of two different marks is the
// decimal one. decimalComma says the series writes its decimals with a comma.
function bodyValue(body, decimalComma) {
  const s = body.replace(/[' ]/g, ''), dot = s.includes('.'), comma = s.includes(',');
  let dec = '';
  if (dot && comma) dec = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
  else if (dot || comma) {
    const mark = dot ? '.' : ',', many = s.split(mark).length > 2, grouped = new RegExp(`^\\d{1,3}(?:\\${mark}\\d{3})+$`).test(s);
    dec = grouped && (many || (mark === ',') !== !!decimalComma) ? '' : mark;
  }
  const i = dec ? s.lastIndexOf(dec) : s.length, whole = s.slice(0, i), frac = s.slice(i + 1);
  const group = dec ? (dec === ',' ? '.' : ',') : dot ? '.' : ',';
  if (!/^\d*$/.test(frac) || !(/^\d*$/.test(whole) || new RegExp(`^\\d{1,3}(?:\\${group}\\d{3})+$`).test(whole))) return null;
  return Number(`${whole.replaceAll(group, '') || '0'}.${frac || '0'}`);
}

// The number a cell's text writes, or null when it writes none.
export function readNumber(text, decimalComma = false) {
  const t = String(text ?? '').trim();
  if (PLAIN.test(t)) return Number(t);
  const p = partsOf(t), v = p && bodyValue(p.body, decimalComma);
  if (v == null || !Number.isFinite(v)) return null;
  const n = v * ({ k: 1e3, K: 1e3, M: 1e6 }[p.scale] ?? 1) * (p.neg ? -1 : 1);
  return Number.parseFloat(n.toPrecision(15)) || 0;
}

// The unit a cell's text writes: { prefix: '$' } before the number, { suffix: '%' } or { suffix: ' €' } after it, or null.
export function unitOf(text) {
  const p = partsOf(String(text ?? '').trim());
  if (!p) return null;
  if (p.before) return { prefix: p.before };
  if (p.after) return { suffix: new RegExp(`\\s${SIGN}\\s*\\)?$`).test(String(text).trim()) ? ` ${p.after}` : p.after };
  if (p.pct) return { suffix: '%' };
  return null;
}

// A series writes its decimals with a comma when one of its values does: '3,5', or '1.200,50'.
export const decimalCommaOf = (values) => values.some((v) => { const s = String(v ?? '').replace(/\s/g, ''); return /\d\.\d{3},\d/.test(s) || /^[^.,]*\d,(?:\d{1,2}|\d{4,})(?!\d)[^.,]*$/.test(s); });

// The text the chart cannot read: not empty and no plain number, so drawn as 0.
export const isNotNumber = (text) => { const t = String(text ?? '').trim(); return t !== '' && !Number.isFinite(Number(t)); };

// One value cell as it is stored: its plain number when it writes one, else its text as it is.
export const cleanCell = (text, decimalComma) => {
  if (!isNotNumber(text)) return text;
  const n = readNumber(text, decimalComma);
  return n == null ? text : String(n);
};

// The data with every value cell (not the header row, not the label column) stored as its plain number.
export const cleanData = (data) => {
  const comma = (data[0] ?? []).map((_, c) => c >= 1 && decimalCommaOf(data.slice(1).map((row) => row[c])));
  return data.map((row, r) => (r === 0 ? [...row] : row.map((v, c) => (c >= 1 ? cleanCell(v, comma[c]) : v))));
};

// The first sign cleaned in a series, offered once per chart and series under the grid: 'Use $ as the unit?' with Use and
// No. use(unit) sets the Design tab's prefix or suffix. The totals line (chart-grid.js) keeps room for it.
const offered = new Set();
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function offerUnit(dialogEl, key, unit, use) {
  const grid = dialogEl.querySelector('.dl-grid');
  if (!grid || !unit || offered.has(key)) return false;
  offered.add(key);
  grid.querySelector('.dl-unit-offer')?.remove();
  const sign = (unit.prefix ?? unit.suffix).trim(), top = parseFloat(grid.style.height) || 0;
  grid.insertAdjacentHTML('beforeend', `<div class="dl-unit-offer" role="group" aria-label="Unit" style="top:${top}px;left:33px"><span>Use ${esc(sign)} as the unit?</span> <button type="button" data-dl-unit="use">Use</button> <button type="button" data-dl-unit="no">No</button></div>`);
  grid.style.height = `${top + 44}px`;
  const box = grid.querySelector('.dl-unit-offer');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dl-unit]');
    if (!b) return;
    box.remove();
    grid.style.height = `${top}px`;
    if (b.dataset.dlUnit === 'use') use(unit);
  });
  return true;
}
