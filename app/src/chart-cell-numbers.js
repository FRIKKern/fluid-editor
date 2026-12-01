// Chart Data cells read the way people write numbers (ours, not read on the oracle): thousands separators ('1,200', '1 200',
// '1.200,50' when the series writes decimals with a comma), a currency sign before or after ('$12', '12 €', '£3.5k'), a
// trailing per cent ('45%'), a k or M ('1.5k', '2M'), a minus or brackets for negative ('(30)') and spaces round it. A typed,
// pasted or imported value is stored as the plain number; text that is no number is kept. The first sign a series loses
// is offered once as the Chart's Value prefix or suffix, under the grid (offerUnit). No imports: dialogs and editor read it.
const MONEY = '[$€£¥₹₩₽₺₪฿₫¢]|[A-Z]{1,2}\\$|[A-Z]{3}';
const BEFORE = new RegExp(`^(?:${MONEY})\\s*`), AFTER = new RegExp(`\\s*(?:${MONEY})$`);
const PLAIN = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;

// The text's number, or null. decimalComma: the series writes decimals with a comma ('3,5'), so '.' groups thousands.
export function readNumber(text, decimalComma = false) {
  let s = String(text ?? '').trim(), neg = false, scale = 1;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1).trim(); }
  const minus = () => { if (/^[-−–]/.test(s)) { neg = !neg; s = s.slice(1).trim(); } };
  minus(); s = s.replace(BEFORE, ''); minus();
  s = s.replace(/\s*%$/, '').replace(AFTER, '');
  const big = /^(.*\d)\s*([kKM])$/.exec(s);
  if (big) { s = big[1]; scale = big[2] === 'M' ? 1e6 : 1e3; }
  s = s.replace(/(\d)[\s  '](?=\d{3}(?!\d))/g, '$1');
  const comma = decimalComma || /^\d{1,3}(?:\.\d{3})+,\d+$/.test(s);
  const [th, dec] = comma ? ['\\.', ','] : [',', '\\.'];
  if (!new RegExp(`^(?:\\d{1,3}(?:${th}\\d{3})+|\\d+)(?:${dec}\\d+)?$|^${dec}\\d+$`).test(s)) return null;
  const n = Number(s.replace(new RegExp(th, 'g'), '').replace(',', '.')) * scale;
  return Number.isFinite(n) ? Number((neg ? -n : n).toPrecision(15)) : null;
}

// The sign a number is written with, as a Chart unit: { prefix: '$' } or { suffix: '%' }, or null.
export function unitOf(text) {
  const s = String(text ?? '').trim().replace(/^\((.*)\)$/, '$1').replace(/^[-−–]\s*/, '');
  if (readNumber(s) === null && readNumber(s, true) === null) return null;
  const pre = BEFORE.exec(s)?.[0].trim(), post = /\s*%$/.exec(s)?.[0] ?? AFTER.exec(s)?.[0];
  return pre ? { prefix: pre } : post ? { suffix: post } : null;
}

// Does the series write decimals with a comma? A value like '3,5' or '1.200,50' says so; '1,200.50' says not.
export const decimalCommaOf = (values) => !values.some((v) => /\d,\d{3}\.\d/.test(v)) && values.some((v) => /\d\.\d{3},\d|(?:^|[^\d.,])\d+,\d{1,2}(?![\d.,])/.test(String(v ?? '')));

// A value cell as stored: its plain number, or its text when it is no number (or already plain).
export function cleanCell(text, decimalComma = false) {
  if (PLAIN.test(String(text ?? '').trim())) return text;
  const n = readNumber(text, decimalComma);
  return n === null ? text : String(n);
}

// The Chart's data with every value cell cleaned, each series read with its own decimal mark; the header row and labels kept.
export function cleanData(data) {
  const commas = (data[0] ?? []).map((_, k) => k >= 1 && decimalCommaOf(data.slice(1).map((row) => row[k] ?? '')));
  return data.map((row, r) => (r ? row.map((v, k) => (k ? cleanCell(v, commas[k]) : v)) : [...row]));
}

// The cell at [r, k] cleaned, the series' other values telling its decimal mark.
export const cleanCellAt = (data, r, k, text) => (r >= 1 && k >= 1 ? cleanCell(text, decimalCommaOf(data.slice(1).filter((_, i) => i + 1 !== r).map((row) => row[k] ?? ''))) : text);

// The first sign the raw data's value cells are written with, series by series, or null.
export function firstUnit(data) {
  for (let k = 1; k < (data[0]?.length ?? 0); k++) for (let r = 1; r < data.length; r++) { const u = unitOf(data[r][k]); if (u) return u; }
  return null;
}

// 'Use $ as the unit?' with Use and No, under the Chart Data grid; use(unit) stores it. A Chart is asked once (key).
const asked = new Set();
export function offerUnit(dialogEl, key, unit, use) {
  const grid = dialogEl.querySelector('.dl-grid'), sign = unit && (unit.prefix ?? unit.suffix).trim();
  if (!grid || !sign || asked.has(key)) return;
  asked.add(key);
  queueMicrotask(() => { // after the totals line has grown the grid (bindChartGridStats)
    const box = document.createElement('div'), esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    box.className = 'dl-unit';
    box.setAttribute('role', 'group');
    box.style.top = `${grid.offsetTop + grid.offsetHeight + 4}px`;
    box.innerHTML = `<span>Use ${esc(sign)} as the unit?</span><button type="button" data-dl-unit="use">Use</button><button type="button" data-dl-unit="no">No</button>`;
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-dl-unit]'); if (!b) return; box.remove(); if (b.dataset.dlUnit === 'use') use(unit); });
    dialogEl.appendChild(box);
  });
}
