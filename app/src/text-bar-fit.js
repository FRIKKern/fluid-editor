// The text bar on a phone (ours, not read on the oracle, which was read at 1440 and 1600): a bar wider than its stage (918 px
// of tools in a 390 px window) keeps one row of the tools written with most, Text Style, Bold, Italic, Text Color and Link,
// as many of them as fit, and a More button after them. More shows the other tools on rows under the first, inside the
// same bar, in their own order, so every tool stays a button of the bar's row: a press, Alt+F10 and the arrow keys
// (text-bar-keys.js), the menus' keys (text-menu-keys.js) and Special Characters (text-symbols.js) work as at 1440. The
// image editor's bar on a phone does the same with its own More (image-editor.js). A bar that fits its stage is left as it is.
// Enter or Space on More opens and closes it; the arrow keys and Tab go on from More into its rows. Escape in its rows, or
// on More while it is open, closes it and gives More the focus. A press outside the bar, the canvas too, closes it, and so
// does the end of writing. The disabled Squarespace AI button (docs/decisions/0005) is left off a phone's bar.
// The bar, its menus and Special Characters stay inside the stage, and so does the link editor opened from the bar.
// A bar that fits its stage but would cross its right edge (a heading at the right of the page: from the block's left
// edge the bar ran about 300 px past a 1440 window, scout 4, 2026-12-10, #2073) slides left until it ends GAP inside the
// stage, never past its left edge. It stays above the block, so the slide never covers the words being written. Its
// tools and their order are left as they are; a bar on the left of the page is not moved.

// The tools kept on the first row, in this order of need, while they fit; the row shows them in the bar's own order.
export const FIRST = ['style-menu', 'bold', 'italic', 'link', 'color-menu'];
const SEP = 9; // .tx-sep: 1 px and 4 px each side
const PAD = 12; // .tx-row: 6 px each side
const MORE = 40; // More is a .tx-btn
export const GAP = 4; // from the stage's edges

// items: [{ act, w }] for the bar's tools in order (sep: true for a separator). room: the stage's width less GAP each side.
// The acts kept on the first row, or null when the whole bar fits.
export function firstRow(items, room) {
  const tools = items.filter((i) => !i.sep);
  const natural = PAD + items.reduce((n, i) => n + (i.sep ? SEP : i.w), 0);
  if (natural <= room) return null;
  const order = [...FIRST.filter((a) => tools.some((t) => t.act === a)), ...tools.map((t) => t.act).filter((a) => !FIRST.includes(a))];
  const kept = new Set();
  const grow = plainBar(items, room) ? rowGrowth(items) : null;
  for (const act of order) {
    kept.add(act);
    if ((grow ? grow(act) : rowWidth(items, kept)) > room) { kept.delete(act); break; }
  }
  return kept;
}

// Measuring the whole row again for each act took time with the square of the bar's length. On a plain bar the row's
// width grows by each act's tools and the separators it adds or splits, read from the neighbouring kept tools. Every
// width there is a whole number of 2^-20 px and the sums stay under 2^32 px, so they are exact in any order and match
// rowWidth's. Any other bar (getters, holes, an odd iterator, a non-number width or room) is measured as before.
const SCALE = 2 ** 20, LIMIT = 2 ** 32;
const ARRAY_ITER = Array.prototype[Symbol.iterator];
const ARRAY_NEXT = Object.getPrototypeOf([][Symbol.iterator]()).next;
const ITEM_KEYS = ['sep', 'act', 'w'];
const plainItem = (i) => {
  if (typeof i !== 'object' || i === null) return false;
  const proto = Object.getPrototypeOf(i);
  if (proto !== Object.prototype && proto !== null) return false;
  return ITEM_KEYS.every((k) => {
    const d = Object.getOwnPropertyDescriptor(i, k);
    return d ? 'value' in d : proto === null || !(k in Object.prototype);
  });
};
function plainBar(items, room) {
  if (typeof room !== 'number' || !Array.isArray(items) || Object.getPrototypeOf(items) !== Array.prototype) return false;
  if (items[Symbol.iterator] !== ARRAY_ITER || Object.getPrototypeOf([][Symbol.iterator]()).next !== ARRAY_NEXT) return false;
  if (![PAD, SEP, MORE].every(Number.isInteger)) return false;
  let total = PAD + SEP + MORE;
  for (let n = 0; n < items.length; n++) {
    const d = Object.getOwnPropertyDescriptor(items, n);
    if (!d || !('value' in d) || !plainItem(d.value)) return false;
    const i = d.value;
    if (i.sep) { total += SEP; continue; }
    if (typeof i.w !== 'number' || !Number.isFinite(i.w) || !Number.isInteger(i.w * SCALE)) return false;
    total += Math.abs(i.w);
    if (total >= LIMIT) return false;
  }
  return true;
}
// A function that keeps one more act and gives the row's width with it, as rowWidth(items, kept) would.
function rowGrowth(items) {
  const n = items.length, seps = new Int32Array(n + 1), byAct = new Map(), tree = new Int32Array(n + 1);
  for (let k = 0; k < n; k++) {
    const i = items[k];
    seps[k + 1] = seps[k] + (i.sep ? 1 : 0);
    if (i.sep) continue;
    const at = byAct.get(i.act);
    if (at) at.push(k); else byAct.set(i.act, [k]);
  }
  // Kept tools as a Fenwick tree of counts: how many sit before a place, and the place of the c-th.
  const before = (k) => { let c = 0; for (let x = k; x > 0; x -= x & -x) c += tree[x]; return c; };
  const place = (c) => {
    let at = 0;
    for (let step = 1 << Math.floor(Math.log2(n || 1)); step; step >>= 1) if (at + step <= n && tree[at + step] < c) { at += step; c -= tree[at]; }
    return at;
  };
  const gap = (a, b) => (seps[b] - seps[a + 1] > 0 ? SEP : 0);
  let width = PAD + SEP + MORE, count = 0;
  const done = new Set();
  return (act) => {
    if (done.has(act)) return width;
    done.add(act);
    for (const k of byAct.get(act) ?? []) {
      const c = before(k);
      const prev = c > 0 ? place(c) : -1, next = c < count ? place(c + 1) : -1;
      if (prev >= 0 && next >= 0) width -= gap(prev, next);
      if (prev >= 0) width += gap(prev, k);
      if (next >= 0) width += gap(k, next);
      width += items[k].w;
      for (let x = k + 1; x <= n; x += x & -x) tree[x]++;
      count++;
    }
    return width;
  };
}

// The first row's width with `kept`: its tools, one separator where the bar had one or more between two of them, and a
// separator and More at its end.
export function rowWidth(items, kept) {
  let w = PAD + SEP + MORE, seen = false, gap = false;
  for (const i of items) {
    if (i.sep) { gap = seen; continue; }
    if (!kept.has(i.act)) continue;
    if (gap) w += SEP;
    w += i.w; seen = true; gap = false;
  }
  return w;
}

const svg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/></svg>';
// Only a tight bar takes these: a bar that fits is drawn as before.
const CSS = `.text-bar.is-tight .tx-row { box-sizing: border-box; width: var(--tx-w); }
.text-bar.is-tight .tx-row > * { flex-shrink: 0; }
.text-bar.is-tight .tx-gone, .text-bar.is-tight .tx-sep.tx-over, .text-bar.is-tight .tx-break { display: none; }
.text-bar.is-tight:not(.is-more) .tx-over, .text-bar.is-tight:not(.is-more) .tx-count { display: none; }
.text-bar.is-more .tx-row { flex-wrap: wrap; height: auto; padding: 4px 6px; }
.text-bar.is-more .tx-break { display: block; flex: 0 0 100%; height: 1px; margin: 4px 0; background: #e7e7e7; }
.text-bar.is-more .tx-count { margin-left: 0; line-height: 36px; }
.text-bar .tx-more[aria-expanded="true"] { background: #f2f2f2; }
.text-bar.is-tight .tx-row button:focus-visible { outline: 2px solid #3e7bfa; outline-offset: -2px; }`;
// A menu that hangs from the bar, and the button it hangs from.
const POPS = { 'tx-styles': 'style-menu', 'tx-aligns': 'align-menu', 'tx-markers': 'marker-menu', 'tx-colors': 'color-menu' };

export function bindTextBarFit(bar) {
  if (!bar) return { fit() {} };
  const doc = bar.ownerDocument, win = doc.defaultView;
  const row = () => bar.querySelector(':scope > .tx-row');
  const more = () => bar.querySelector(':scope > .tx-row > .tx-more');
  const tight = () => bar.classList.contains('is-tight');
  const roomOf = () => (bar.offsetParent?.clientWidth || win.innerWidth) - 2 * GAP;

  // Shutting closes a menu by its button's press, which may draw the bar anew and call fit, and so setOpen, again: once at a time.
  let busy = false;
  const setOpen = (open, focus = false) => {
    if (busy) return;
    busy = true;
    try { toggle(open, focus); } finally { busy = false; }
  };
  const toggle = (open, focus) => {
    const had = bar.querySelector('.tx-over:focus');
    // A menu that hangs from a tool in More's rows closes with them: its button's own press closes it (and may draw the
    // bar anew, which is split here at once).
    if (!open) for (const [cls, act] of [...Object.entries(POPS), ['tx-symbols', 'symbols']]) {
      const b = bar.querySelector(`:scope > .tx-row > .tx-over[data-fmt="${act}"]`);
      if (b && (bar.querySelector(`:scope > .${cls}`) || bar.parentElement?.querySelector(`:scope > .${cls}`))) { b.click(); fit(); }
    }
    const m = more();
    bar.classList.toggle('is-more', open);
    if (m) m.setAttribute('aria-expanded', String(open));
    if (!open && (focus || had)) m?.focus({ preventScroll: true });
    place();
  };

  // Each new row (the editor draws the bar anew on most changes): split it when it is wider than the stage.
  let styled = false;
  const style = () => { if (styled) return; const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st); styled = true; };
  const done = new WeakSet();
  const split = (r) => {
    done.add(r);
    const kids = [...r.children].filter((e) => !e.matches('.tx-count'));
    const items = kids.map((e) => (e.matches('.tx-sep') ? { e, sep: true } : { e, act: e.dataset.fmt, w: e.getBoundingClientRect().width, off: e.disabled && e.hasAttribute('data-unbuilt') }));
    const usable = items.filter((i) => !i.off);
    const kept = firstRow(usable, roomOf());
    if (!kept) { bar.classList.remove('is-tight', 'is-more'); return; }
    style();
    bar.classList.add('is-tight');
    const a = doc.activeElement;
    const first = [], rest = [];
    let seen = false, gap = false;
    for (const i of items) {
      if (i.off) { i.e.classList.add('tx-gone'); continue; }
      if (i.sep) { i.e.classList.add('tx-over'); gap = seen; continue; }
      if (kept.has(i.act)) {
        if (gap) { const s = doc.createElement('span'); s.className = 'tx-sep'; s.setAttribute('aria-hidden', 'true'); first.push(s); }
        first.push(i.e); seen = true; gap = false;
      } else { i.e.classList.add('tx-over'); rest.push(i.e); }
    }
    const sep = doc.createElement('span'); sep.className = 'tx-sep'; sep.setAttribute('aria-hidden', 'true');
    const m = doc.createElement('button');
    m.type = 'button'; m.className = 'tx-btn tx-more'; m.dataset.fmt = 'more';
    m.setAttribute('aria-label', 'More text tools'); m.title = 'More text tools';
    m.setAttribute('aria-expanded', String(bar.classList.contains('is-more')));
    m.innerHTML = svg;
    const brk = doc.createElement('span'); brk.className = 'tx-break'; brk.setAttribute('aria-hidden', 'true');
    r.prepend(...first, sep, m, brk, ...rest, ...items.filter((i) => i.sep || i.off).map((i) => i.e));
    if (a && a !== doc.activeElement && a.isConnected) a.focus({ preventScroll: true });
    // The first row's width, open or shut, so opening More never moves the bar. The tools' widths are
    // read unrounded (Text Style is 124.2 px at 1440): rounded down, the row came out short and More wrapped under it.
    bar.style.setProperty('--tx-w', `${Math.ceil(rowWidth(usable, kept))}px`);
  };

  // Inside the stage, GAP from its edges: the bar (a bar that fits too: slid left), then a tight bar's menus, by their buttons.
  const place = () => {
    if (bar.hidden) return;
    const W = bar.offsetParent?.clientWidth || win.innerWidth, w = bar.offsetWidth;
    const left = parseFloat(bar.style.left) || 0;
    if (left + w > W - GAP) { const to = `${Math.max(GAP, W - GAP - w)}px`; if (bar.style.left !== to) bar.style.left = to; }
    if (!tight()) return;
    const bl = bar.offsetLeft;
    for (const [cls, act] of Object.entries(POPS)) {
      const p = bar.querySelector(`:scope > .${cls}`), b = bar.querySelector(`:scope > .tx-row button[data-fmt="${act}"]`);
      if (!p || !b) continue;
      const pw = p.offsetWidth, x = act === 'color-menu' ? b.offsetLeft + b.offsetWidth / 2 - pw / 2 : b.offsetLeft;
      const l = `${Math.round(Math.max(GAP - bl, Math.min(x, W - GAP - bl - pw)))}px`, t = `${b.offsetTop + b.offsetHeight + 6}px`;
      if (p.style.left !== l) p.style.left = l;
      if (p.style.top !== t) p.style.top = t;
    }
    keepIn(bar.parentElement?.querySelector(':scope > .tx-symbols'), W);
  };
  const keepIn = (p, W) => {
    if (!p || p.hidden) return;
    const l = parseFloat(p.style.left) || 0, to = Math.max(GAP, Math.min(l, W - GAP - p.offsetWidth));
    if (Math.round(to) !== Math.round(l)) p.style.left = `${Math.round(to)}px`;
  };

  const fit = () => {
    const r = row();
    if (bar.hidden || !r) { if (bar.classList.contains('is-more')) setOpen(false); return; }
    if (!done.has(r)) split(r);
    place();
    hookFrame();
  };

  // More: open and close it here, before the editor's own press, which would take it for a format.
  bar.addEventListener('click', (e) => {
    if (!e.target.closest?.('.tx-more')) return;
    e.stopPropagation();
    setOpen(!bar.classList.contains('is-more'));
  }, true);
  bar.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !tight() || !bar.classList.contains('is-more') || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target.closest?.('.tx-row button');
    // A menu or popover open from the bar keeps its own Escape.
    if (!t || bar.querySelector(':scope > .tx-pop') || bar.parentElement?.querySelector(':scope > .tx-symbols')) return;
    if (!t.matches('.tx-more, .tx-over')) return;
    e.preventDefault(); e.stopPropagation();
    setOpen(false, true);
  }, true);
  doc.addEventListener('pointerdown', (e) => { if (bar.classList.contains('is-more') && !bar.contains(e.target) && !e.target.closest?.('.tx-symbols, .link-popover')) setOpen(false); }, true);
  const frames = new WeakSet();
  const hookFrame = () => {
    const d = doc.getElementById('site-frame')?.contentDocument;
    if (!d || frames.has(d)) return;
    frames.add(d);
    d.addEventListener('pointerdown', () => { if (bar.classList.contains('is-more')) setOpen(false); }, true);
  };

  new win.MutationObserver(fit).observe(bar, { childList: true, attributes: true, attributeFilter: ['hidden', 'style'] });
  // Special Characters hangs after the bar; the link editor opened from the bar is the stage's own.
  if (bar.parentElement) new win.MutationObserver(() => { if (tight() && !bar.hidden) place(); }).observe(bar.parentElement, { childList: true });
  const link = doc.getElementById('link-popover');
  if (link) new win.MutationObserver(() => { if (tight() && !bar.hidden && !link.hidden) keepIn(link, link.offsetParent?.clientWidth || win.innerWidth); }).observe(link, { attributes: true, attributeFilter: ['style', 'hidden'] });
  fit();
  return { fit };
}

if (typeof document !== 'undefined' && document.getElementById?.('text-bar')) bindTextBarFit(document.getElementById('text-bar'));
