// The open image Lightbox's caption (ours, inferred: the oracle's lightbox was not read beyond its buttons, 0005).
// The shown picture's alt text sits under it as one line, following every step (Previous, Next, the arrow keys, a
// swipe, the strip and Play all change the lightbox picture's alt, lightbox.js); a picture without alt shows none.
// It is aria-hidden: the dialog is already named by the same alt. When any Lightbox picture on the page has alt text,
// a CC button sits left of Zoom and hides or shows the captions (aria-pressed); the choice is kept in this browser.
// While the picture is zoomed (the box's is-zoomed, lightbox-zoom.js) the caption fades out (site.css).
// Bound once on the document, it names nothing outside itself (it runs as a string after LIGHTBOX_GALLERY_SCRIPT).
export function bindLightboxCaption(d) {
  const KEY = 'fe-lightbox-captions';
  const w = () => d.defaultView;
  const isOn = () => { try { return w().localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
  const keep = (on) => { try { if (on) w().localStorage.removeItem(KEY); else w().localStorage.setItem(KEY, 'off'); } catch {} };
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container img, .fe-inline-lightbox img')];
  const draw = (box) => {
    const cap = box.querySelector('.fe-lightbox-caption'), pic = box.querySelector('.cdk-image-lightbox-padder img');
    if (!cap || !pic) return;
    const text = (pic.alt || '').trim(), on = isOn(), shown = on && !!text;
    cap.textContent = shown ? text : '';
    cap.hidden = !shown;
    box.classList.toggle('has-caption', shown);
    box.querySelector('.fe-lightbox-cc')?.setAttribute('aria-pressed', String(on));
  };
  const build = (box) => {
    if (box.querySelector('.fe-lightbox-caption')) return;
    const pic = box.querySelector('.cdk-image-lightbox-padder img');
    if (!pic) return;
    const cap = d.createElement('div');
    cap.className = 'fe-lightbox-caption';
    cap.setAttribute('aria-hidden', 'true');
    box.querySelector('.cdk-image-lightbox-padder').after(cap);
    if (pics().some((i) => i.alt.trim())) {
      const b = d.createElement('button');
      b.type = 'button'; b.className = 'fe-lightbox-cc'; b.setAttribute('aria-label', 'Captions');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M11 10.2a2 2 0 1 0 0 3.6M17 10.2a2 2 0 1 0 0 3.6"/></svg>';
      (box.querySelector('.cdk-lightbox-zoom') || box.querySelector('.sqs-lightbox-close')).before(b);
      box.classList.add('has-cc');
      // Ours alone: lightbox.js would close on a press that is not on the picture.
      b.addEventListener('click', (e) => { e.stopPropagation(); keep(!isOn()); draw(box); });
    }
    draw(box);
    new (w().MutationObserver)(() => draw(box)).observe(pic, { attributes: true, attributeFilter: ['alt', 'src'] });
  };
  const watch = () => new (w().MutationObserver)((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_CAPTION_SCRIPT = `(${bindLightboxCaption})(document);`;
