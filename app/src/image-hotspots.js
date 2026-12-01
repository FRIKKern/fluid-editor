// Hotspots on an Image block (ours, inferred: not read on the oracle). b.hotspots holds points on the picture, each
// { x, y } as parts of its width and height, with an optional title, text and href. The Content tab lists them under
// Hotspots (Add Hotspot, Title, Text, Link, Remove) and draws each as a numbered point on the picture's stage, where it
// drags to its place (editor.js), one undo step each. The published page, Preview and the export draw each point as a
// button over the picture; a press, Enter or Space opens a card beside it with its title, words and link, kept inside the
// block; Escape (the focus back on the point), a press away or the next point closes it, as the Map pin's card
// (map-place.js). The canvas draws the points but opens nothing. A linked or Lightbox picture keeps its press and has none.
// Their notes are also written as a list under the picture (hotspots-list.js): a Search Field match there opens the card.
//
//   .fluid-image-container > div.fe-hots
//     button.fe-hot[data-x][data-y]  aria-label <title>  aria-expanded  aria-controls    the number inside
//     div.fe-hot-card[hidden]  role dialog                                               <b>title</b> <p>text</p> <a>link</a>
export const hotspotsOf = (b) => (Array.isArray(b?.hotspots) ? b.hotspots : []);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const part = (v) => Math.min(1, Math.max(0, Number(v) || 0));

// Where the point (x, y) of the picture draws in its box, in px from the box's top left: crop is the box (bw, bh), the
// picture's own size (pw, ph) and its object-fit; Fill covers the box and Fit holds the picture, both at the focal point.
// shown: the point is inside the box, not cropped away. Runs as text on the page, so it names nothing outside itself.
export function pointOnPicture(focal, crop, x, y) {
  const [fx, fy] = focal || [0.5, 0.5], { bw, bh, pw, ph, fit } = crop;
  const k = !pw || !ph ? 0 : fit === 'contain' ? Math.min(bw / pw, bh / ph) : fit === 'cover' ? Math.max(bw / pw, bh / ph) : 0;
  const w = k ? pw * k : bw, h = k ? ph * k : bh;
  const left = (bw - w) * fx + x * w, top = (bh - h) * fy + y * h;
  return { left, top, shown: left >= -0.5 && top >= -0.5 && left <= bw + 0.5 && top <= bh + 0.5 };
}

// The points over the picture (render.js). Placed in % first, right when the picture fills its box; the page script
// moves them onto the picture as drawn.
export function hotspotsHtml(b, safe) {
  const hs = hotspotsOf(b);
  if (!hs.length || b.lightbox || safe(b.href)) return '';
  return `<div class="fe-hots">${hs.map((h, i) => {
    const x = part(h.x), y = part(h.y), name = esc(h.title || `Hotspot ${i + 1}`), id = `fe-hot-${esc(b.id)}-${i}`, href = safe(h.href);
    return `<button type="button" class="fe-hot" data-x="${x}" data-y="${y}" style="left:${x * 100}%;top:${y * 100}%" aria-label="${name}" aria-expanded="false" aria-controls="${id}"><span aria-hidden="true">${i + 1}</span></button>`
      + `<div class="fe-hot-card" id="${id}" role="dialog" aria-label="${name}" hidden>${h.title ? `<b>${esc(h.title)}</b>` : ''}${h.text ? `<p>${esc(h.text)}</p>` : ''}${href ? `<a href="${esc(href)}">Learn more</a>` : ''}</div>`;
  }).join('')}</div>`;
}

// The numbered points on the Content tab's picture stage, which shows the whole picture, so x and y are its own.
export const hotPinsHtml = (hs = []) => hs.map((h, i) => `<div class="bp-hot-pin" data-hot-pin="${i}" role="button" tabindex="0" aria-label="Hotspot ${i + 1}${h.title ? `: ${esc(h.title)}` : ''}" style="left:${part(h.x) * 100}%;top:${part(h.y) * 100}%">${i + 1}</div>`).join('');

// The Content tab's Hotspots group, under the alt text (block-panel.js).
export function hotRowsHtml(c) {
  const hs = c.hotspots || [];
  const field = (label, html) => `<div class="bp-field"><span class="bp-flabel">${label}</span>${html}</div>`;
  const row = (h, i) => {
    const n = `Hotspot ${i + 1}`;
    return `<div class="bp-hot-row" data-hot-row="${i}"><div class="bp-hot-head"><span class="bp-hot-num" aria-hidden="true">${i + 1}</span><span>${n}</span><button type="button" class="bp-hot-remove" data-hot-remove="${i}" aria-label="Remove ${n}">Remove</button></div>`
      + field('Title', `<input class="bp-text" type="text" aria-label="${n} Title" data-hot="${i}:title" value="${esc(h.title)}">`)
      + field('Text', `<textarea class="bp-text bp-hot-text" aria-label="${n} Text" data-hot="${i}:text">${esc(h.text)}</textarea>`)
      + field('Link', `<input class="bp-text" type="url" aria-label="${n} Link" placeholder="https://" data-hot="${i}:href" value="${esc(h.href)}">`)
      + '</div>';
  };
  const off = hs.length && (c.lightbox || c.href) ? '<p class="bp-help">Hotspots show on a picture without a link or Lightbox.</p>' : '';
  return `<div class="bp-thead"><span>Hotspots</span></div>${hs.map(row).join('')}${off}<button type="button" class="bp-attach bp-hot-add" data-hot-add>Add Hotspot</button>`;
}

// Bound once on the document: on the page (IMAGE_HOTSPOTS_SCRIPT, with LIGHTBOX_SCRIPT) and on the canvas (editor.js),
// where live() is Preview. It names nothing outside itself.
export function bindImageHotspots(d, live = () => true, at = pointOnPicture) {
  const win = d.defaultView, seen = new WeakSet();
  const sized = win.ResizeObserver ? new win.ResizeObserver(() => soon()) : null;
  const cardOf = (pin) => d.getElementById(pin.getAttribute('aria-controls'));
  // Beside the point, right of it when it fits, else left; never past the block's edges.
  const cardAt = (pin) => {
    const card = cardOf(pin), layer = pin.parentElement;
    if (!card || card.hidden) return;
    const W = layer.clientWidth, H = layer.clientHeight, cw = card.offsetWidth, ch = card.offsetHeight;
    const cx = pin.offsetLeft + pin.offsetWidth / 2, cy = pin.offsetTop + pin.offsetHeight / 2, gap = pin.offsetWidth / 2 + 8;
    const left = cx + gap + cw <= W - 8 ? cx + gap : cx - gap - cw;
    card.style.left = `${Math.max(8, Math.min(left, W - 8 - cw))}px`;
    card.style.top = `${Math.max(8, Math.min(cy - ch / 2, H - 8 - ch))}px`;
  };
  const place = (layer) => {
    const img = layer.parentElement?.querySelector(':scope > img');
    if (!img || !img.clientWidth) return;
    const cs = win.getComputedStyle(img), [fx, fy] = cs.objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
    const crop = { bw: img.clientWidth, bh: img.clientHeight, pw: img.naturalWidth, ph: img.naturalHeight, fit: cs.objectFit };
    for (const pin of layer.querySelectorAll('.fe-hot')) {
      const p = at([fx, fy ?? 0.5], crop, Number(pin.dataset.x), Number(pin.dataset.y));
      pin.style.left = `${img.offsetLeft + p.left}px`;
      pin.style.top = `${img.offsetTop + p.top}px`;
      pin.hidden = !p.shown; // cropped away
      cardAt(pin);
    }
  };
  let queued = 0;
  const soon = () => {
    if (queued) return;
    queued = win.requestAnimationFrame(() => {
      queued = 0;
      for (const layer of d.querySelectorAll('.fe-hots')) {
        if (sized && !seen.has(layer)) { seen.add(layer); sized.observe(layer); }
        place(layer);
      }
    });
  };
  const show = (pin, on) => {
    const card = cardOf(pin);
    if (!card) return;
    card.hidden = !on;
    pin.setAttribute('aria-expanded', String(on));
    cardAt(pin);
  };
  const opened = () => [...d.querySelectorAll('.fe-hot[aria-expanded="true"]')];
  d.addEventListener('click', (e) => {
    if (!live()) return;
    const t = e.target, pin = t.closest?.('button.fe-hot');
    for (const o of opened()) if (o !== pin && !cardOf(o)?.contains(t)) show(o, false); // a press away, or the next point
    if (pin) show(pin, pin.getAttribute('aria-expanded') !== 'true');
  });
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !live()) return;
    for (const o of opened()) {
      const back = o === e.target || cardOf(o)?.contains(e.target);
      e.preventDefault();
      show(o, false);
      if (back) o.focus();
    }
  });
  new win.MutationObserver(soon).observe(d.documentElement, { childList: true, subtree: true });
  // The published Search Field's current match in a picture's hotspot list (hotspots-list.js) opens that point's card, as
  // a press on its point would; marks are made with their class, so only stepping between them is seen here.
  new win.MutationObserver((ms) => {
    if (!live()) return;
    for (const m of ms) {
      if (!m.target.matches?.('mark.fe-find.is-current')) continue;
      const card = d.getElementById(m.target.closest('[data-hot-card]')?.dataset.hotCard || ''), pin = card?.previousElementSibling;
      if (!pin?.matches('button.fe-hot') || pin.getAttribute('aria-expanded') === 'true') continue;
      for (const o of opened()) show(o, false);
      show(pin, true);
    }
  }).observe(d.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true });
  d.addEventListener('load', soon, true); // a picture loaded: its own size is known
  win.addEventListener('resize', soon);
  soon();
}
export const IMAGE_HOTSPOTS_SCRIPT = `(${bindImageHotspots})(document, undefined, ${pointOnPicture});`;
