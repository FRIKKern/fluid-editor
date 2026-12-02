// Ours: a Line block's Draw in (b.lineDraw: 'start' or 'middle'; Off by default). Published and exported, the line grows across
// (or down, upright) in 0.6 s the first time it comes into view, from its start or from its middle; a line with words in it grows
// outward from its words. The stroke is uncovered, not redrawn, so Dashed and Dotted keep their pattern, and the arrowheads and end
// dots show as the stroke reaches them. Less motion, print, the editor canvas, a line in view at load and a hidden line draw whole.
export const LINE_DRAWS = [['off', 'Off'], ['start', 'From start'], ['middle', 'From middle']];

// Where the stroke starts: '' when off; a line with words always draws from them ('middle').
export function drawFrom(kind, labelled) {
  if (kind !== 'start' && kind !== 'middle') return '';
  return labelled ? 'middle' : kind;
}
export const drawAttr = (from) => (from ? ` data-draw="${from}"` : '');

// The Draw in row of the Line's Design tab, under Label Position; a pick goes through bindLineStyle's data-line-set.
export function drawRowHtml(c) {
  const cur = c.lineDraw || 'off';
  const seg = ([v, l]) => `<button type="button" role="radio" class="sp-seg sp-txt${cur === v ? ' is-on' : ''}" aria-checked="${cur === v}" tabindex="${cur === v ? 0 : -1}" data-line-set="lineDraw" data-v="${v}" aria-label="${l}">${l}</button>`;
  return `<div class="sp-row"><span class="sp-label">Draw in</span><span class="sp-ctl" role="radiogroup" aria-label="Draw in">${LINE_DRAWS.map(seg).join('')}</span></div>`;
}

// Runs on the page as source (COUNT_UP_SCRIPT), so it names nothing outside itself.
export function bindLineDraw(doc) {
  const win = doc.defaultView;
  if (win.__lineDraw || !win.IntersectionObserver) return;
  win.__lineDraw = true;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const style = doc.createElement('style');
  style.textContent = '@media print{svg[data-draw]{clip-path:none!important;transition:none!important}}';
  doc.head.append(style);
  const P = '-60px', whole = `inset(${P})`, lines = [];
  for (const svg of doc.querySelectorAll('svg[data-draw]')) {
    if (!svg.getClientRects().length) continue; // hidden here (Hide on mobile, the other width's line): left alone
    const r = svg.getBoundingClientRect();
    if (r.top < win.innerHeight && r.bottom > 0) continue; // in view at load: drawn whole
    const up = svg.getAttribute('aria-orientation') === 'vertical', part = svg.closest('.fe-line-part');
    let from = svg.dataset.draw;
    if (part) from = part.nextElementSibling?.classList.contains('fe-line-label') ? 'end' : 'start'; // outward from the words
    svg.style.clipPath = up
      ? (from === 'middle' ? `inset(50% ${P} 50% ${P})` : `inset(${P} ${P} 100% ${P})`)
      : from === 'middle' ? `inset(${P} 50% ${P} 50%)` : from === 'end' ? `inset(${P} ${P} ${P} 100%)` : `inset(${P} 100% ${P} ${P})`;
    lines.push(svg);
  }
  if (!lines.length) return;
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const svg = e.target;
      seen.unobserve(svg);
      void win.getComputedStyle(svg).clipPath; // the waiting state, so the browser has it to move from
      svg.style.transition = 'clip-path 0.6s cubic-bezier(0.25, 0.8, 0.4, 1)';
      svg.style.clipPath = whole;
      win.setTimeout(() => { svg.style.removeProperty('clip-path'); svg.style.removeProperty('transition'); }, 700);
    }
  }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
  for (const svg of lines) seen.observe(svg);
}
export const LINE_DRAW_SCRIPT = `(${bindLineDraw})(document);`;
