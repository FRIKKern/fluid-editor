// Alt Text (ours, not read on the oracle): the developer menu's Alt Text, or Check Page's Fill all beside its 'Picture
// without alt text' rows, opens a list of every Image block's picture on the page, to describe them all in one place.
// Rows still without alt text come first, marked; then the rest in page order. Each row: a small thumbnail (a press
// selects that block on the canvas), the block and section name, an alt box, a Suggest button and a Decorative switch.
// Enter, or leaving the box (Tab), writes its words as one undo step. Suggest fills the box from the picture's own title,
// caption, link and file name (alt-context.js) without writing until Enter. Decorative marks the picture as decoration as
// the Image panel's Decoration does (alt text of a single space, alt-hint.js) and greys the box. The order a list opened
// with stays while it is open, so a row just filled does not jump away. Escape closes and gives the focus back.
import { needsAlt } from './alt-hint.js';
import { altFromName, altSuggestions, isCameraName } from './alt-context.js';
import { sectionName } from './section-outline.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A section's blocks top to bottom, then left to right; a stack's blocks after it (as Check Page reads them).
const ordered = (s) => [...(s.blocks || [])].sort((a, b) => {
  const p = a.layout?.desktop?.area || [0, 0], q = b.layout?.desktop?.area || [0, 0];
  return p[0] - q[0] || p[1] - q[1];
}).flatMap((b) => [b, ...(b.children || [])]);
export const isDecor = (b) => !!b.decorative || b.alt === ' ';
// Words for a picture's alt box: its own title, caption or link first, else its file name's words (not a camera name).
export const altSuggest = (b) => {
  const file = b.filename || (/^(?:data|blob):/.test(b.src || '') ? '' : String(b.src || '').split(/[?#]/)[0]), name = altFromName(file);
  return altSuggestions(b)[0] || (name && !isCameraName(name) && !isCameraName(file.split('/').pop()) ? name : '');
};

// The rows: { sid, bid, where, src, alt, decorative, missing, suggest }, the ones without alt text first, else page order.
export function altRows(model, words) {
  const out = [];
  for (const s of model?.sections || []) {
    let where = null;
    for (const b of ordered(s)) {
      if (b.type !== 'image' || !b.src || b.empty) continue;
      where ??= sectionName(s, words);
      const decorative = isDecor(b);
      out.push({ sid: s.id, bid: b.id, where, src: b.src, alt: decorative ? '' : String(b.alt || ''), decorative, missing: needsAlt(b), suggest: altSuggest(b) });
    }
  }
  return [...out.filter((r) => r.missing), ...out.filter((r) => !r.missing)];
}

export const altListHtml = (rows) => rows.map((r, i) => {
  const name = `picture ${i + 1} in ${r.where}`;
  return `<li class="alt-list-row${r.missing ? ' is-missing' : ''}${r.decorative ? ' is-decor' : ''}" data-row="${i}" data-bid="${esc(r.bid)}">`
    + `<button type="button" class="alt-list-thumb" data-alt-pick aria-label="Select ${esc(name)}"><img src="${esc(r.src)}" alt=""></button>`
    + `<span class="alt-list-where">Image in ${esc(r.where)}${r.missing ? ' <span class="alt-list-tag">No alt text</span>' : ''}</span>`
    + `<input type="text" class="alt-list-box" data-alt-box value="${esc(r.alt)}" aria-label="Alt text for ${esc(name)}"${r.decorative ? ' disabled' : ''}>`
    + (r.suggest && !r.decorative ? `<button type="button" class="alt-list-suggest" data-alt-suggest="${esc(r.suggest)}" title="${esc(r.suggest)}">Suggest</button>` : '')
    + `<label class="alt-list-decor"><input type="checkbox" role="switch" data-alt-decor${r.decorative ? ' checked' : ''}> Decorative</label></li>`;
}).join('');

// menu: #dev-pop; ed: { model(), words, busy(), change(sid, bid, fn, label) as one undo step, select(sid, bid) }.
export function bindAltList(menu, ed) {
  const toggle = document.getElementById('dev-toggle');
  const item = document.createElement('button');
  item.className = 'btn'; item.id = 'alt-list-open'; item.textContent = 'Alt Text';
  menu?.insertBefore(item, menu.querySelector('#page-check-open')?.nextSibling || null);
  const panel = document.createElement('div');
  panel.className = 'page-check alt-list'; panel.id = 'alt-list'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Alt Text');
  panel.innerHTML = '<div class="page-check-head"><h2>Alt Text</h2><button type="button" class="page-check-close" aria-label="Close Alt Text">×</button></div><p class="page-check-count" role="status" aria-live="polite"></p><ul class="alt-list-rows"></ul>';
  document.body.append(panel);
  let rows = [], order = null, opener = null;
  const list = panel.querySelector('ul');
  const rowOf = (el) => { const li = el?.closest('[data-row]'); return li ? rows[Number(li.dataset.row)] : null; };
  function refresh() {
    if (panel.hidden || ed.busy()) return;
    const at = document.activeElement, was = panel.contains(at) ? rowOf(at) : null;
    const kind = was && ['data-alt-box', 'data-alt-pick', 'data-alt-suggest', 'data-alt-decor'].find((k) => at.hasAttribute(k));
    const typed = kind === 'data-alt-box' && at.value !== was.alt ? at.value : null;
    const fresh = altRows(ed.model(), ed.words);
    order ??= fresh.map((r) => r.bid);
    const place = (r) => { const i = order.indexOf(r.bid); return i < 0 ? order.length : i; };
    rows = fresh.sort((a, b) => place(a) - place(b));
    const left = rows.filter((r) => r.missing).length;
    panel.querySelector('.page-check-count').textContent = !rows.length ? 'No pictures on this page' : left ? `${left} of ${rows.length} without alt text` : `All ${rows.length} described`;
    list.innerHTML = altListHtml(rows);
    const li = was && list.querySelector(`[data-bid="${CSS.escape(was.bid)}"]`), back = li && kind && li.querySelector(`[${kind}]`);
    if (back) { if (typed != null) back.value = typed; back.focus({ preventScroll: true }); }
  }
  function open() {
    if (menu && !menu.hidden) { menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); }
    if (panel.hidden) opener = document.activeElement;
    panel.hidden = false; order = null;
    refresh();
    (list.querySelector('[data-alt-box]:not(:disabled)') || panel.querySelector('.page-check-close')).focus();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true; order = null; // hidden first: the box's blur writes nothing (write)
    (opener?.isConnected && opener !== document.body ? opener : toggle)?.focus({ preventScroll: true });
  }
  // The box's words as the picture's alt text, one undo step; nothing when they are what it holds.
  function write(box) {
    const r = rowOf(box), v = box.value.trim();
    if (panel.hidden || !r || r.decorative || v === r.alt) return;
    ed.change(r.sid, r.bid, (b) => { b.alt = v; }, 'Image alt text changed');
  }
  item.addEventListener('click', open);
  panel.querySelector('.page-check-close').addEventListener('click', close);
  list.addEventListener('change', (e) => {
    if (e.target.matches('[data-alt-box]')) { write(e.target); return; }
    if (!e.target.matches('[data-alt-decor]')) return;
    const r = rowOf(e.target), on = e.target.checked;
    if (r) ed.change(r.sid, r.bid, (b) => { if (on) b.alt = ' '; else { delete b.decorative; if (b.alt === ' ') b.alt = ''; } }, on ? 'Image marked as decoration' : 'Image alt text changed');
  });
  list.addEventListener('click', (e) => {
    const r = rowOf(e.target);
    if (!r) return;
    if (e.target.closest('[data-alt-pick]')) { ed.select(r.sid, r.bid); return; }
    const s = e.target.closest('[data-alt-suggest]'), box = s && s.closest('[data-row]').querySelector('[data-alt-box]');
    if (box) { box.value = s.dataset.altSuggest; box.focus(); box.select(); }
  });
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the panel's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Enter' && e.target.matches('[data-alt-box]')) { e.preventDefault(); write(e.target); }
  });
  return { open, close, refresh, isOpen: () => !panel.hidden };
}
