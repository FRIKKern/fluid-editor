// Ours: a Line block's Draw in (b.lineDraw: 'start' or 'middle'; Off by default, no value). On the published page and in
// Export HTML the line grows across (down when upright) in 0.6 s the first time it comes into view, from its start or from
// its middle; a line with words draws outward from them. The stroke is uncovered, not redrawn, so Dashed and Dotted keep
// their dashes and an arrowhead or end dot shows as the stroke reaches it. Less motion, print, the editor's canvas, a line
// in view at load and a line in a section hidden on phones are drawn whole.

export const DRAW_IN = [['off', 'Off'], ['start', 'From start'], ['middle', 'From middle']];

// Where the stroke starts: 'start', 'middle', or '' (no Draw in). A line with words always draws from them.
export function drawFrom(kind, labelled) {
  if (kind !== 'start' && kind !== 'middle') return '';
  return labelled ? 'middle' : kind;
}

// The published line's mark, on its svg (or the labelled line's box); lineHtml (line-style.js) drops it on the editor's canvas.
export const drawAttr = (b, labelled) => {
  const from = drawFrom(b?.lineDraw, labelled);
  return from ? ` data-draw="${from}"` : '';
};

// The Draw in row of the Line's Design tab, under Label Position.
export function drawRowHtml(c) {
  const cur = c.lineDraw || 'off';
  const seg = ([v, l]) => `<button type="button" role="radio" class="sp-seg sp-txt${cur === v ? ' is-on' : ''}" aria-checked="${cur === v}" tabindex="${cur === v ? 0 : -1}" data-line-set="lineDraw" data-v="${v}" aria-label="${l}">${l}</button>`;
  return `<div class="sp-row"><span class="sp-label">Draw in</span><span class="sp-ctl" role="radiogroup" aria-label="Draw in">${DRAW_IN.map(seg).join('')}</span></div>`;
}

// Runs on the page as source (COUNT_UP_SCRIPT, count-up.js), so it names nothing outside itself. Each piece of a marked line
// is clipped to nothing, then uncovered from its start, its middle, or (beside words) the words' side, over 0.6 s.
export function bindLineDraw(doc) {
  const win = doc.defaultView;
  if (win.__lineDraw) return;
  win.__lineDraw = true;
  const lines = [...doc.querySelectorAll('[data-draw]')];
  if (!lines.length || !win.IntersectionObserver || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const style = doc.createElement('style');
  style.textContent = '@media print{svg[data-draw],[data-draw] svg{clip-path:none!important}}';
  doc.head.append(style);
  const H = win.innerHeight || doc.documentElement.clientHeight;
  const plays = new Map();
  for (const el of lines) {
    if (el.closest('.section-hide--mobile') || !el.getClientRects().length) continue; // hidden on phones, or not drawn at this width
    const r = el.getBoundingClientRect();
    if (r.top < H && r.bottom > 0) continue; // in view at load: whole
    const upright = el.getAttribute('aria-orientation') === 'vertical', label = el.querySelector('.fe-line-label');
    const pieces = el.tagName.toLowerCase() === 'svg' ? [el] : [...el.querySelectorAll('.fe-line-part svg')];
    const runs = pieces.map((svg) => {
      const t = Number(svg.querySelector('line')?.getAttribute('stroke-width')) || 1, m = `${Math.max(8, 3 * t) + t}px`;
      const M = `-${m}`, F = `calc(100% + ${m})`;
      // A piece before the words grows from its end, one after them from its start.
      const from = label ? (svg.compareDocumentPosition(label) & 4 ? 'end' : 'start') : el.dataset.draw;
      const hidden = upright
        ? (from === 'middle' ? `inset(50% ${M} 50% ${M})` : `inset(${M} ${M} ${F} ${M})`)
        : from === 'middle' ? `inset(${M} 50% ${M} 50%)` : from === 'end' ? `inset(${M} ${M} ${M} ${F})` : `inset(${M} ${F} ${M} ${M})`;
      svg.style.clipPath = hidden;
      return { svg, hidden, shown: `inset(${M} ${M} ${M} ${M})` };
    });
    if (runs.length) plays.set(el, runs);
  }
  if (!plays.size) return;
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      for (const { svg, hidden, shown } of plays.get(e.target) || []) {
        svg.animate?.([{ clipPath: hidden }, { clipPath: shown }], { duration: 600, easing: 'ease-out' });
        svg.style.clipPath = '';
      }
    }
  });
  for (const el of plays.keys()) seen.observe(el);
}
