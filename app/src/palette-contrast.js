// Edit Palette's Contrast tab (ours): how each pair of the five colours reads, text down the side and background across
// the top, by the WCAG formula Edit Color Theme's Low contrast marks use. A press on a failing pair offers Fix, which moves
// the text colour's lightness the least amount that reaches 4.5, keeping its hue and saturation.
import { contrast } from './color-math.js';
import { SEE_AS, seeAs, hardPairs } from './palette-cvd.js';
import { formatPaletteHsl, paletteHslParts } from './palette-colors.js';

const FIVE = [['Light', 'white'], ['Light accent', 'lightAccent'], ['Accent', 'accent'], ['Dark accent', 'darkAccent'], ['Dark', 'black']];
export const markOf = (r) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'Large' : 'Fail');
// Shown to one decimal, never more than it reads: 4.47 shows 4.4, not 4.5.
const shown = (r) => (Math.floor(r * 10) / 10).toFixed(1);
const paletteContrast = (a, b) => {
  const text = paletteHslParts(a), back = paletteHslParts(b);
  return text && back ? contrast(formatPaletteHsl(text), formatPaletteHsl(back)) : NaN;
};

// Every pair: rows of text colours, each a row of backgrounds. v maps a role to its 'h,s%,l%'.
export const pairGrid = (v) => FIVE.map(([textName, text]) => FIVE.map(([backName, back]) => {
  const ratio = paletteContrast(v[text], v[back]);
  return { text, back, textName, backName, ratio, mark: markOf(ratio) };
}));

// The text colour moved by the least lightness, in tenths, that reads 4.5 on back; the text itself when it already does,
// null when nothing does.
export function fixFor(text, back, line = 4.5) {
  const fg = paletteHslParts(text), bg = paletteHslParts(back);
  if (!fg || !bg || !Number.isFinite(line) || line > 21) return null;
  const against = formatPaletteHsl(bg);
  if (contrast(formatPaletteHsl(fg), against) >= line) return text;
  const [h, s, l] = fg, start = l * 10;
  let low = Math.floor(start), high = low + 1;
  while (low >= 0 || high <= 1000) {
    const tenth = low >= 0 && (high > 1000 || start - low <= high - start) ? low-- : high++;
    const next = formatPaletteHsl([h, s, tenth / 10]);
    if (contrast(next, against) >= line) return next;
  }
  return null;
}

// The tab's body: See as, the 5 by 5 grid, and under it the picked pair with Fix when it fails. See as other than Typical
// draws and scores the grid in the colours that eye sees, and marks the pairs it cannot tell apart; Fix still moves the
// real colour, so it shows when the real pair fails.
export function contrastHtml(real, pair, see = 'typical') {
  const v = seeAs(real, see), hard = hardPairs(real, see), isHard = (a, b) => hard.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const grid = pairGrid(v), dot = (k, n) => `<span class="ss-pc-dot" style="background:hsl(${v[k]})" title="${n}" aria-hidden="true"></span>`;
  const choice = `<label class="ss-pc-see">See as <select data-pal-see aria-label="See as">${SEE_AS.map(([k, n]) => `<option value="${k}"${k === see ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const head = `<span></span>${FIVE.map(([n, k]) => dot(k, n)).join('')}`;
  const rows = grid.map((row, i) => dot(FIVE[i][1], FIVE[i][0]) + row.map((c) => {
    const id = `${c.text}|${c.back}`, on = id === pair, h = isHard(c.text, c.back);
    return `<button type="button" class="ss-pc-cell is-${c.mark.toLowerCase()}${h ? ' is-hard' : ''}${on ? ' is-on' : ''}" data-pal-pair="${id}" aria-pressed="${on}" aria-label="${c.textName} on ${c.backName}: ${shown(c.ratio)}, ${c.mark}${h ? ', hard to tell apart' : ''}"${h ? ' title="Hard to tell apart"' : ''} style="background:hsl(${v[c.back]});color:hsl(${v[c.text]})"><span class="ss-pc-aa">Aa</span><span class="ss-pc-r">${shown(c.ratio)}</span><span class="ss-pc-m">${c.mark}</span></button>`;
  }).join('')).join('');
  const c = grid.flat().find((x) => `${x.text}|${x.back}` === pair);
  let note = '';
  if (c) {
    const fix = c.text !== c.back && paletteContrast(real[c.text], real[c.back]) < 4.5 && fixFor(real[c.text], real[c.back]);
    note = `<div class="ss-pc-note">${c.textName} on ${c.backName} reads ${shown(c.ratio)}, ${c.mark}${isHard(c.text, c.back) ? ', and is hard to tell apart' : ''}.${fix ? ` <button type="button" class="ss-pc-fix" data-pal-fix="${c.text}|${c.back}">Fix</button>` : ''}</div>`;
  }
  const hardNote = hard.length ? `<p class="ss-pc-hard">Hard to tell apart: ${hard.map(([, , n]) => n).join(', ')}</p>` : '';
  return `${choice}<div class="ss-pc-grid" role="group" aria-label="Contrast of each pair, text down the side, background across the top">${head}${rows}</div>${hardNote}${note}`;
}
