// Edit Palette's Contrast tab (ours): how each pair of the five colours reads, text down the side and background across
// the top, by the WCAG formula Edit Color Theme's Low contrast marks use. A press on a failing pair offers Fix, which moves
// the text colour's lightness the least amount that reaches 4.5, keeping its hue and saturation.
import { contrast } from './color-math.js';

const FIVE = [['Light', 'white'], ['Light accent', 'lightAccent'], ['Accent', 'accent'], ['Dark accent', 'darkAccent'], ['Dark', 'black']];
export const markOf = (r) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'Large' : 'Fail');
// Shown to one decimal, never more than it reads: 4.47 shows 4.4, not 4.5.
const shown = (r) => (Math.floor(r * 10) / 10).toFixed(1);

// Every pair: rows of text colours, each a row of backgrounds. v maps a role to its 'h,s%,l%'.
export const pairGrid = (v) => FIVE.map(([textName, text]) => FIVE.map(([backName, back]) => {
  const ratio = contrast(v[text], v[back]);
  return { text, back, textName, backName, ratio, mark: markOf(ratio) };
}));

// The text colour moved by the least lightness, in tenths, that reads 4.5 on back; the text itself when it already does,
// null when nothing does.
export function fixFor(text, back, line = 4.5) {
  if (contrast(text, back) >= line) return text;
  const [h, s, l] = String(text).split(',').map(parseFloat);
  const at = (x) => `${h},${s}%,${Number(x.toFixed(1))}%`;
  for (let d = 0.1; d <= 100; d += 0.1) {
    for (const x of [l - d, l + d]) if (x >= 0 && x <= 100 && contrast(at(x), back) >= line) return at(x);
  }
  return null;
}

// The tab's body: the 5 by 5 grid, and under it the picked pair with Fix when it fails.
export function contrastHtml(v, pair) {
  const grid = pairGrid(v), dot = (k, n) => `<span class="ss-pc-dot" style="background:hsl(${v[k]})" title="${n}" aria-hidden="true"></span>`;
  const head = `<span></span>${FIVE.map(([n, k]) => dot(k, n)).join('')}`;
  const rows = grid.map((row, i) => dot(FIVE[i][1], FIVE[i][0]) + row.map((c) => {
    const id = `${c.text}|${c.back}`, on = id === pair;
    return `<button type="button" class="ss-pc-cell is-${c.mark.toLowerCase()}${on ? ' is-on' : ''}" data-pal-pair="${id}" aria-pressed="${on}" aria-label="${c.textName} on ${c.backName}: ${shown(c.ratio)}, ${c.mark}" style="background:hsl(${v[c.back]});color:hsl(${v[c.text]})"><span class="ss-pc-aa">Aa</span><span class="ss-pc-r">${shown(c.ratio)}</span><span class="ss-pc-m">${c.mark}</span></button>`;
  }).join('')).join('');
  const c = grid.flat().find((x) => `${x.text}|${x.back}` === pair);
  let note = '';
  if (c) {
    const fix = c.ratio < 4.5 && c.text !== c.back && fixFor(v[c.text], v[c.back]);
    note = `<div class="ss-pc-note">${c.textName} on ${c.backName} reads ${shown(c.ratio)}, ${c.mark}.${fix ? ` <button type="button" class="ss-pc-fix" data-pal-fix="${c.text}|${c.back}">Fix</button>` : ''}</div>`;
  }
  return `<div class="ss-pc-grid" role="group" aria-label="Contrast of each pair, text down the side, background across the top">${head}${rows}</div>${note}`;
}
