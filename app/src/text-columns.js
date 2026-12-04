import { MORE_COLS, NARROW, fillCss } from './text-columns-more.js';

// A Text block's Columns (ours, not read on the oracle): 1, 2, 3 or 4 (text-columns-more.js), with a Gap from 8 to 96 px (32 to start) and a Rule,
// a thin line in the text's colour between them. Kept in the block's desktop design; the phone layout, and a published
// page under 640 px, is one column, so the rows are not on the phone's Design tab. The words flow from one column into
// the next; a heading keeps to the line after it, and a picture or a list item is not cut across columns.
export const COL_GAP = { min: 8, max: 96, start: 32 };
const clampGap = (v) => Math.min(COL_GAP.max, Math.max(COL_GAP.min, Math.round(v)));
export const textCols = (d) => {
  const n = Number(d?.cols);
  if (n !== 2 && n !== 3 && !MORE_COLS.includes(n)) return null;
  const gap = Number(d.colGap);
  return { n, gap: Number.isFinite(gap) ? clampGap(gap) : COL_GAP.start, rule: !!d.colRule, balance: d.colBalance !== false };
};
// A typed Gap, held in its range; null for words.
export const colGapOf = (v) => (Number.isFinite(v) ? clampGap(v) : null);

// The block's <style>: view is the editor's layout (setLiveView), null for Preview, the published page and the export.
export function columnsCss(b, view) {
  const c = b.type === 'text' && view !== 'mobile' ? textCols(b.design) : null;
  if (!c) return '';
  const at = `.fe-block-${b.id} .sqs-html-content`;
  return `<style class="fe-text-cols">${at} { column-count: ${c.n}; column-gap: ${c.gap}px; ${fillCss(c.balance)}${c.rule ? ' column-rule: 1px solid currentColor;' : ''} }`
    + ` ${at} :is(h1, h2, h3, h4, h5, h6) { break-after: avoid-column; break-inside: avoid-column; }`
    + ` ${at} :is(img, picture, figure, li) { break-inside: avoid-column; }`
    + `${c.n > 3 ? ` @media (max-width: ${NARROW - 1}px) { ${at} { column-count: 2; } }` : ''}`
    + `${view ? '' : ` @media (max-width: 639px) { ${at} { column-count: 1; } }`}</style>`;
}

// The Design tab's rows: Columns as a segment row, then Gap, Rule and Balance with 2 or more.
export function columnsRows(d) {
  const c = textCols(d), n = c?.n || 1;
  const seg = (v) => `<button type="button" role="radio" class="sp-seg sp-txt${n === v ? ' is-on' : ''}" aria-checked="${n === v}" data-dset="cols" data-v="${v === 1 ? '' : v}" aria-label="${v === 1 ? '1 column' : `${v} columns`}">${v}</button>`;
  const head = `<div class="bp-thead fe-cols-head"><span>Columns</span></div><div class="bp-seg2" style="grid-template-columns: repeat(4, 1fr)" role="radiogroup" aria-label="Columns">${[1, 2, 3, ...MORE_COLS].map(seg).join('')}</div>`;
  if (!c) return head;
  const gap = `<div class="bp-range"><div class="bp-range-head"><span class="sp-label">Gap</span><input type="text" aria-label="Gap" data-design="colGap" value="${c.gap}px"></div><input type="range" aria-label="Gap" data-design="colGap" min="${COL_GAP.min}" max="${COL_GAP.max}" step="1" value="${c.gap}"></div>`;
  const rule = `<div class="sp-row"><span class="sp-label">Rule</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-design="colRule" aria-label="Rule" ${c.rule ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  const balance = `<div class="sp-row"><span class="sp-label">Balance</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-design="colBalance" aria-label="Balance" ${c.balance ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  return head + gap + rule + balance;
}
