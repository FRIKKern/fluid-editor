// The image Lightbox opens and closes in motion (ours, inferred: the oracle's published lightbox was not read, 0005).
// A press grows the picture from its place on the page to its place in the lightbox over 0.3 s while the dark ground
// fades in; closing it any way shrinks it back into the picture it belongs to (the last one shown, which lightbox.js
// focuses), scrolled into view first if it is off screen. A step to another picture cross-fades. A visitor who asks
// for less motion gets it at once. It only watches: the lightbox's root coming in, its picture's src changing, and
// its remove(); focus, the Back entry and the scroll lock stay lightbox.js's. Bound once on the document, it names
// nothing outside itself (it runs as a string).
//
//   FLIP: first = the page picture's box, last = the lightbox picture's box at rest;
//   transform = translate(centre first - centre last) scale(first / last), animated to none.
export function bindLightboxMorph(d, live = () => true) {
  const T = 300, EASE = 'cubic-bezier(.2, 0, 0, 1)', PICS = '.image-lightbox .fluid-image-container, img.fe-inline-lightbox';
  const w = d.defaultView;
  let pressed = null;
  const calm = () => !w.Element.prototype.animate || !!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const picOf = (box) => box.querySelector('.cdk-image-lightbox-padder img');
  // The page picture a lightbox picture belongs to: the hinted one when it shows that src, else the first that does.
  const owner = (src, hint) => {
    const ok = (c) => !!c?.isConnected && !!c.matches?.(PICS) && (c.matches('img') ? c : c.querySelector('img'))?.src === src;
    return ok(hint) ? hint : [...d.querySelectorAll(PICS)].find(ok) || null;
  };
  const rectOf = (c) => (c.querySelector('img') || c).getBoundingClientRect();
  const flip = (a, b) => `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width || 1}, ${a.height / b.height || 1})`;
  const fadeIn = (el, to = 1) => el.animate([{ opacity: 0 }, { opacity: to }], { duration: T, easing: 'linear' });
  // Back into the page: a stand-in of the ground and the picture, as they were, over everything and deaf to presses.
  const shrink = (s) => {
    const to = owner(s.src, d.activeElement);
    if (to) {
      const r = rectOf(to);
      if (r.bottom < 0 || r.top > w.innerHeight || r.right < 0 || r.left > w.innerWidth) to.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
    const g = d.createElement('div'), o = d.createElement('div'), i = d.createElement('img'), r = s.r;
    g.setAttribute('aria-hidden', 'true');
    g.style.cssText = 'position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;';
    o.style.cssText = `position: absolute; inset: 0; background: ${s.bg}; opacity: ${s.op};`;
    i.alt = ''; i.src = s.src;
    i.style.cssText = `position: absolute; left: ${r.left}px; top: ${r.top}px; width: ${r.width}px; height: ${r.height}px; margin: 0; max-width: none;`;
    g.append(o, i);
    d.body.append(g);
    const end = o.animate([{ opacity: s.op }, { opacity: 0 }], { duration: T, easing: 'linear', fill: 'forwards' });
    if (to) i.animate([{ transform: 'none' }, { transform: flip(rectOf(to), r) }], { duration: T, easing: EASE, fill: 'forwards' });
    else i.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T, fill: 'forwards' });
    end.onfinish = end.oncancel = () => g.remove();
  };
  // A step: the old picture, in a copy of the padder over the new one, fades out while the new one fades in.
  const cross = (pic, src, style) => {
    if (!src || src === pic.src || calm()) return;
    const g = pic.parentElement.cloneNode(false), i = pic.cloneNode(false);
    i.alt = ''; i.src = src;
    if (style == null) i.removeAttribute('style'); else i.setAttribute('style', style);
    g.setAttribute('aria-hidden', 'true'); g.style.pointerEvents = 'none';
    g.append(i);
    pic.parentElement.after(g);
    fadeIn(pic);
    i.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T, easing: 'linear', fill: 'forwards' }).onfinish = () => g.remove();
  };
  const grow = (box) => {
    const pic = picOf(box), from = pic && owner(pic.src, pressed), o = box.querySelector('.sqs-lightbox-overlay');
    pressed = null;
    if (!pic) return;
    const rm = box.remove;
    box.remove = function () {
      const p = picOf(box), cs = o && w.getComputedStyle(o);
      const s = live() && p && o && !calm() && { src: p.src, r: p.getBoundingClientRect(), bg: cs.backgroundColor, op: cs.opacity };
      rm.call(box);
      if (s && s.r.width && s.r.height) queueMicrotask(() => shrink(s)); // after lightbox.js has focused and scrolled
    };
    new w.MutationObserver((recs) => {
      const src = recs.find((r) => r.attributeName === 'src'), st = recs.find((r) => r.attributeName === 'style');
      if (src) cross(pic, src.oldValue, st ? st.oldValue : pic.getAttribute('style'));
    }).observe(pic, { attributes: true, attributeFilter: ['src', 'style'], attributeOldValue: true });
    if (!from || calm()) return;
    const a = rectOf(from), b = pic.getBoundingClientRect();
    if (!a.width || !b.width || !b.height) return;
    pic.animate([{ transform: flip(a, b) }, { transform: 'none' }], { duration: T, easing: EASE });
    if (o) fadeIn(o, w.getComputedStyle(o).opacity);
    for (const k of box.children) if (k !== o && !k.contains(pic)) fadeIn(k);
  };
  // Which picture was pressed, before lightbox.js opens on it.
  d.addEventListener('click', (e) => { pressed = e.target.closest?.(PICS) || null; }, true);
  d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') pressed = e.target.closest?.(PICS) || null; }, true);
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) grow(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_MORPH_SCRIPT = `(${bindLightboxMorph})(document);`;
