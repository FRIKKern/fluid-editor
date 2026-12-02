// A Quote's Effects > Appear (block-panel.js APPEAR). The editor plays the pick once on the canvas (CAP-T12QUOTEAPPEAR3.json,
// CAP-T12QUOTEAPPEAR4.json): the quote takes the effect's start pose at opacity 0, then eases to rest in 0.8s on
// cubic-bezier(0.4, 0, 0.2, 1). None and Site Default do not move it (Site Default is None until Site Styles' Animations
// style reaches the quote).
export const APPEAR_FROM = { 'Fade In': 'none', 'Slide Up': 'translateY(20px)', 'Focus In': 'scale(0.92)', Reveal: 'translateX(20px)' };
export const APPEAR_MS = 800;
export const APPEAR_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
// The published quote's mark: its figure carries data-appear only for an effect that moves it.
export const appearAttr = (b) => (APPEAR_FROM[b.appear] ? ` data-appear="${b.appear}"` : '');

// On the published page (page.html, exportPage; ours, inferred: the oracle's published quote was not read), a marked quote
// waits hidden in its start pose and plays the effect the first time a quarter of it is in view; after that it stays at
// rest. A visitor who asks for reduced motion sees it at rest: nothing is marked, and the style drops the wait under that
// query too. A quote drawn after this ran (a redraw on page.html) is never marked and shows at rest.
export function bindQuoteAppear(doc, from, ms, ease) {
  const win = doc.defaultView;
  if (win.__quoteAppear || !win.IntersectionObserver) return;
  win.__quoteAppear = true;
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const style = doc.createElement('style');
  style.textContent = `.fe-appear{transition:opacity ${ms}ms ${ease},transform ${ms}ms ${ease}}.fe-appear-wait{opacity:0;transform:var(--fe-appear-from)}`
    + '@media (prefers-reduced-motion: reduce){.fe-appear{transition:none!important}.fe-appear-wait{opacity:1!important;transform:none!important}}';
  doc.head.append(style);
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const fig = e.target;
      seen.unobserve(fig);
      win.getComputedStyle(fig).getPropertyValue('opacity'); // the waiting pose is in place to move from, even in view at load
      fig.classList.remove('fe-appear-wait');
    }
  }, { threshold: 0.25 });
  for (const fig of doc.querySelectorAll('figure[data-appear]')) {
    const pose = from[fig.dataset.appear];
    if (!pose) continue;
    fig.style.setProperty('--fe-appear-from', pose);
    fig.classList.add('fe-appear', 'fe-appear-wait');
    seen.observe(fig);
  }
}
export const QUOTE_APPEAR_SCRIPT = `(${bindQuoteAppear})(document, ${JSON.stringify(APPEAR_FROM)}, ${APPEAR_MS}, ${JSON.stringify(APPEAR_EASE)});`;
