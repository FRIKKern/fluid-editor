// Chart Data cells read as people write numbers (ours, not read on the oracle): thousands separators ('1,200', '1 200',
// '1.200,50' where the series' values use a comma for decimals), a currency sign before or after ('$12', '12 €'), a
// trailing per cent ('45%'), a k or M ('1.5k', '2M'), a minus or brackets for negative ('(30)'). A typed cell, a paste and
// an Import are stored as the plain number ('1200'); a cell that still is no number keeps its text and is marked.
const SIGNS = '$€£¥₹₩₽₺₪₫฿₦₴₱¢';
const AT_START = new RegExp(`^[${SIGNS}]`), AT_END = new RegExp(`[${SIGNS}]$`);
const MINUS = /^[-−]\s*/;
// A plain number is digits with at most one decimal mark and a digit last. Written \d*\.?\d+, the digits of a long run
// that is no number split between \d* and \d+ every way, so time grew with the square of the run; \d*(?:\.\d+|\d) reads
// the same texts in one pass.
const DOT = [/^\d{1,3}([, ])\d{3}(?:\1\d{3})*(?:\.\d+)?$/, /^\d*(?:\.\d+|\d)$/];
const COMMA = [/^\d{1,3}([. ])\d{3}(?:\1\d{3})*(?:,\d+)?$/, /^\d*(?:,\d+|\d)$/];
const bodyOf = (t, comma) => (comma ? COMMA : DOT).some((re) => re.test(t)) ? (comma ? t.replace(/[. ]/g, '').replace(',', '.') : t.replace(/[, ]/g, '')) : null;

// The number a cell's text stands for, or null. decimalComma: the series writes decimals with a comma ('1.200,50').
export function readNumber(text, decimalComma = false) {
  let t = String(text ?? '').replace(/[\s  ]+/g, ' ').trim(), neg = false, exponent = 0;
  const paren = /^\((.*)\)$/.exec(t);
  if (paren) { neg = true; t = paren[1].trim(); }
  if (MINUS.test(t)) { if (neg) return null; neg = true; t = t.replace(MINUS, ''); }
  const pre = AT_START.exec(t)?.[0];
  if (pre) t = t.slice(pre.length).trim();
  if (pre && MINUS.test(t)) { if (neg) return null; neg = true; t = t.replace(MINUS, ''); } // $-12
  if (t.endsWith('%')) t = t.slice(0, -1).trim();
  else if (!pre && AT_END.test(t)) t = t.slice(0, -1).trim();
  if (/\d\s?[kK]$/.test(t)) { exponent = 3; t = t.slice(0, -1).trim(); } else if (/\d\s?M$/.test(t)) { exponent = 6; t = t.slice(0, -1).trim(); }
  if (!t) return null;
  const body = bodyOf(t, decimalComma) ?? bodyOf(t, !decimalComma);
  if (body === null) return null;
  const v = Number(`${body}e${exponent}`);
  if (!Number.isFinite(v)) return null;
  return neg && v ? -v : v;
}

// Brackets come off as /^\(\s*|\s*\)$/g took them, without its retry of \s*\)$ at every space of a long run (trimStart and
// trimEnd remove the same characters as \s).
const unbracket = (t) => {
  const open = t.startsWith('(') ? t.slice(1).trimStart() : t;
  return open.endsWith(')') ? open.slice(0, -1).trimEnd() : open;
};
// The sign a cell's text carries, as a Chart unit: { prefix: '$' }, { suffix: '%' }, { suffix: '€' }; null for none.
export function unitOf(text) {
  const t = unbracket(String(text ?? '').trim()).replace(MINUS, '');
  const pre = AT_START.exec(t)?.[0];
  if (pre) return { prefix: pre };
  if (t.endsWith('%')) return { suffix: '%' };
  const post = AT_END.exec(t)?.[0];
  return post ? { suffix: post } : null;
}

// A series writes decimals with a comma when a value has a grouped integer part ('1.200,5', '1 200,125') or reads '3,25'.
export const decimalCommaOf = (values) => values.some((v) => { const t = String(v ?? '').trim(); return /\d[.\s]\d{3},\d/.test(t) || /^[^.,]*\d,\d{1,2}(?!\d)[^.,\d]*$/.test(t); });

// A value cell's text as stored: a plain number stays as typed (in a comma series one holding a dot is read again), one
// written another way becomes its plain number, one that is no number keeps its text.
const cleanText = (v, comma) => {
  const t = String(v ?? '').trim();
  if (t === '' || (Number.isFinite(Number(t)) && !(comma && t.includes('.')))) return v;
  const n = readNumber(t, comma);
  return n === null ? v : String(n);
};
const columnOf = (data, k) => data.slice(1).map((row) => row?.[k] ?? '');

// One cell of data[r][k] as stored on leaving it; the header row and the label column are kept as typed.
export const cleanCell = (data, r, k) => (r >= 1 && k >= 1 ? cleanText(data[r][k], decimalCommaOf(columnOf(data, k))) : data[r][k]);

// Every value cell of the data (rows after the header, columns after the labels), as a paste or an Import stores them.
export function cleanData(data) {
  const commas = new Map(), comma = (k) => { if (!commas.has(k)) commas.set(k, decimalCommaOf(columnOf(data, k))); return commas.get(k); };
  return data.map((row, r) => (r ? row.map((v, k) => (k ? cleanText(v, comma(k)) : v)) : [...row]));
}

export const NOT_A_NUMBER = 'Not a number: drawn as 0';
const notNumber = (v) => { const t = String(v ?? '').trim(); return t !== '' && !Number.isFinite(Number(t)); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The grid's marks and its unit offer. read() gives [block id, chart (as chartOf)] for the open Chart or null; useUnit(unit)
// makes { prefix } or { suffix } the Chart's Value prefix or suffix (one undo step). A value cell that is no number gets a red
// underline and the tip NOT_A_NUMBER. The first typed cell in a series whose sign was cleaned ('$1,200') offers that sign as
// the unit under the grid ('Use $ as the unit?', Use and No), once per series, while the Chart has no unit.
export function bindChartCellNumbers(dialogEl, read, useUnit) {
  const offered = new Set();
  let offer = null;
  const draw = () => {
    const grid = dialogEl.querySelector('.dl-grid');
    if (!grid) return;
    for (const c of grid.querySelectorAll('[data-dl-cell]')) {
      const [r, k] = c.dataset.dlCell.split(',').map(Number), bad = r >= 1 && k >= 1 && notNumber(c.value);
      c.classList.toggle('is-nan', bad);
      if (bad) c.title = NOT_A_NUMBER; else if (c.title === NOT_A_NUMBER) c.removeAttribute('title');
    }
    const had = grid.querySelector('.dl-unit-offer');
    if (had) { had.remove(); if (parseFloat(grid.style.height) === Number(grid.dataset.dlOffer)) grid.style.height = `${Number(grid.dataset.dlOffer) - 36}px`; }
    const on = read();
    if (!offer || !on || on[0] !== offer.id || on[1].prefix || on[1].suffix) return;
    const top = parseFloat(grid.style.height) || 0;
    grid.insertAdjacentHTML('beforeend', `<div class="dl-unit-offer" role="group" aria-label="Chart unit" style="top:${top}px"><span>Use ${esc(offer.unit.prefix ?? offer.unit.suffix)} as the unit?</span><button type="button" data-dl-unit="use">Use</button><button type="button" data-dl-unit="no">No</button></div>`);
    grid.style.height = `${top + 36}px`;
    grid.dataset.dlOffer = String(top + 36);
  };
  dialogEl.addEventListener('change', (e) => {
    const cell = e.target.closest?.('[data-dl-cell]'), on = cell && read();
    if (!on) return;
    const [r, k] = cell.dataset.dlCell.split(',').map(Number), unit = r >= 1 && k >= 1 && unitOf(cell.value), key = `${on[0]}:${k}`;
    if (!unit || readNumber(cell.value) === null || offered.has(key)) return;
    offered.add(key);
    if (!on[1].prefix && !on[1].suffix) { offer = { id: on[0], unit }; draw(); }
  });
  dialogEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-dl-unit]');
    if (!b || !offer) return;
    const { unit } = offer;
    offer = null;
    if (b.dataset.dlUnit === 'use') useUnit(unit);
    draw();
  });
  dialogEl.addEventListener('input', (e) => { if (e.target.closest?.('[data-dl-cell]')) draw(); });
  new MutationObserver(draw).observe(dialogEl, { childList: true }); // the dialog drawn again
  draw();
}
