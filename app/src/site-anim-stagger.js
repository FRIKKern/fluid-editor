// Site Styles > Animations > Stagger (siteStyles.anim.stagger, ours, not read on the oracle): blocks of one section that
// first scroll into view together come in one after another in reading order, top to bottom and then left to right,
// each later one waiting the step more, capped so the last starts within 1.2s. Off (or a block on its own) plays
// at once. The page, the export and Preview read the step from body[data-site-anim-stagger]; the view's sample shows
// three small cards arriving with it while pointed at.
export const STAGGERS = { Off: 0, '0.1s': 0.1, '0.2s': 0.2, '0.3s': 0.3 };

// The picked step in seconds, 0 for Off, no pick or no style.
export const staggerStep = (styles) => STAGGERS[styles?.anim?.stagger] || 0;
export const staggerAttr = (styles) => (staggerStep(styles) ? ` data-site-anim-stagger="${staggerStep(styles)}"` : '');

// boxes: [{ top, left }] as they come; the delay of each, in the same order. Tops within 10px are one row. Run as text in
// the page script too (site-anim.js SITE_ANIM_SCRIPT), so it uses nothing from outside.
export function staggerDelays(boxes, step) {
  const order = boxes.map((b, i) => i).sort((a, b) => boxes[a].top - boxes[b].top);
  const rows = [];
  for (const i of order) {
    const row = rows[rows.length - 1];
    if (row && boxes[i].top - boxes[row[0]].top <= 10) row.push(i); else rows.push([i]);
  }
  const out = boxes.map(() => 0);
  rows.flatMap((row) => row.sort((a, b) => boxes[a].left - boxes[b].left)).forEach((i, n) => { out[i] = Math.min(Math.round(n * (+step || 0) * 1000) / 1000, 1.2); });
  return out;
}

// The Stagger row and its three-card sample, under Speed in the Animations view; '' while no style is picked.
export function staggerRowHtml(styles) {
  const s = String(styles?.anim?.style || '');
  if (!s || s === 'None') return '';
  const now = STAGGERS[styles.anim.stagger] !== undefined ? styles.anim.stagger : 'Off', step = STAGGERS[now];
  return `<div class="ss-stg"><div class="ss-group ss-group-stagger">Stagger</div><div class="ss-stgs" role="radiogroup" aria-label="Stagger">${Object.keys(STAGGERS).map((n) => `<button type="button" role="radio" class="ss-stg-b${n === now ? ' is-on' : ''}" aria-checked="${n === now}" data-ss-set="anim.stagger" data-v="${n}">${n}</button>`).join('')}</div>`
    + `<div class="ss-stg-demo" aria-hidden="true">${[0, 1, 2].map((i) => `<i style="animation-delay:${staggerDelays([{ top: 0, left: 0 }, { top: 0, left: 1 }, { top: 0, left: 2 }], step)[i]}s"></i>`).join('')}</div></div>`;
}
