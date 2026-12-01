// Alt Text (ours, not read on the oracle): the developer menu's Alt Text, or Check Page's Fill all, lists every Image
// block's picture on the page in page order, the ones with no alt text first and marked. Each row: a thumbnail (a press
// selects the block), the block and its section, an alt box and a Decorative switch (alt text of a single space, as the
// Image panel's Decoration writes; the box greys). Enter or leaving the box writes its words as one undo step; Suggest
// fills the box from the picture's own title, caption, link or file name (alt-context.js) and writes nothing until Enter.
// Escape closes it and gives the focus back.
import { needsAlt } from './alt-hint.js';
import { altFromName, altSuggestions, isCameraName } from './alt-context.js';
import { sectionName } from './section-outline.js';

const PARTS = ['[data-alt-box]', '[data-alt-decor]', '[data-alt-suggest]', '[data-alt-pick]'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A section's blocks top to bottom, then left to right; a stack's blocks after it (as Check Page reads them).
const ordered = (s) => [...(s.blocks || [])].sort((a, b) => {
  const p = a.layout?.desktop?.area || [0, 0], q = b.layout?.desktop?.area || [0, 0];
  return p[0] - q[0] || p[1] - q[1];
}).flatMap((b) => [b, ...(b.children || [])]);
// The first words offered for a picture: its own title, caption or link, else its file name when not a camera's.
const suggestFor = (b, pageTitle) => {
  const own = altSuggestions(b, pageTitle)[0];
  if (own) return own;
  const file = b.filename || (/^(data|store|blob):/.test(b.src) ? '' : String(b.src).split(/[?#]/)[0]);
  const name = altFromName(file);
  return name && !isCameraName(name) && !isCameraName(file.split('/').pop()) ? name : '';
};

// The rows: { sid, bid, where, src, alt, decorative, missing, suggest }, the missing ones first, else in page order.
export function altRows(model, words, pageTitle) {
  const out = [];
  for (const s of model?.sections || []) {
    let where = null;
    for (const b of ordered(s)) {
      if (b.type !== 'image' || !b.src || b.empty) continue;
      where ??= sectionName(s, words);
      const decorative = !!b.decorative || b.alt === ' ';
      out.push({ sid: s.id, bid: b.id, where, src: b.src, alt: decorative ? '' : String(b.alt || ''), decorative, missing: needsAlt(b), suggest: suggestFor(b, pageTitle) });
    }
  }
  return [...out.filter((r) => r.missing), ...out.filter((r) => !r.missing)];
}

export const altListHtml = (rows) => rows.map((r, i) => `<li class="alt-list-row${r.missing ? ' is-missing' : ''}" data-row="${i}">`
  + `<button type="button" class="alt-list-thumb" data-alt-pick title="Select this Image"><img src="${esc(r.src)}" alt=""></button>`
  + `<span class="alt-list-body"><span class="alt-list-where">Image in ${esc(r.where)}${r.missing ? ' <b class="alt-list-missing">No alt text</b>' : ''}</span>`
  + `<input type="text" class="alt-list-box" data-alt-box aria-label="Alt text, Image in ${esc(r.where)}" value="${esc(r.alt)}" data-was="${esc(r.alt)}"${r.decorative ? ' disabled' : ''}>`
  + `<span class="alt-list-tools"><label><input type="checkbox" role="switch" data-alt-decor${r.decorative ? ' checked' : ''}> Decorative</label>`
  + `${r.suggest && !r.decorative ? `<button type="button" class="alt-list-suggest" data-alt-suggest="${esc(r.suggest)}">Suggest</button>` : ''}</span></span></li>`).join('');

// menu: #dev-pop; ed: { model(), words, busy(), change(sid, bid, alt), select(sid, bid) }. change writes one undo step.
export function bindAltList(menu, ed) {
  const toggle = document.getElementById('dev-toggle');
  const item = document.createElement('button');
  item.className = 'btn'; item.id = 'alt-list-open'; item.textContent = 'Alt Text';
  menu?.insertBefore(item, menu.querySelector('#page-check-open')?.nextSibling || null);
  const panel = document.createElement('div');
  panel.className = 'page-check alt-list'; panel.id = 'alt-list'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Alt Text');
  panel.innerHTML = '<div class="page-check-head"><h2>Alt Text</h2><button type="button" class="page-check-close" aria-label="Close Alt Text">×</button></div><p class="page-check-count" role="status" aria-live="polite"></p><ul class="page-check-list alt-list-list"></ul>';
  document.body.append(panel);
  let rows = [], opener = null;
  const list = panel.querySelector('ul');
  const rowOf = (el) => rows[Number(el?.closest('[data-row]')?.dataset.row)];
  const dirty = (el) => !!el?.matches?.('[data-alt-box]') && el.value !== el.dataset.was;
  function refresh() {
    if (panel.hidden || ed.busy() || dirty(document.activeElement)) return; // words being typed stay
    const f = document.activeElement, what = list.contains(f) && PARTS.find((q) => f.matches(q));
    const at = what ? { bid: rowOf(f)?.bid, what } : null; // the focus stays on the same part of the same picture's row
    rows = altRows(ed.model(), ed.words);
    const left = rows.filter((r) => r.missing).length;
    panel.querySelector('.page-check-count').textContent = !rows.length ? 'No pictures on this page' : left ? `${left} of ${rows.length} without alt text` : `All ${rows.length} described`;
    list.innerHTML = altListHtml(rows);
    const k = at ? rows.findIndex((r) => r.bid === at.bid) : -1;
    if (k >= 0) list.querySelector(`[data-row="${k}"] ${at.what}`)?.focus({ preventScroll: true });
  }
  function write(box) {
    const r = rowOf(box);
    if (!r || !dirty(box)) return;
    const alt = box.value.trim();
    box.dataset.was = box.value;
    setTimeout(() => ed.change(r.sid, r.bid, alt)); // after Tab has moved the focus, so the redraw keeps it where it went
  }
  function open() {
    if (menu && !menu.hidden) { menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); }
    if (panel.hidden) opener = document.activeElement;
    panel.hidden = false;
    refresh();
    (list.querySelector('[data-alt-box]:not([disabled])') || panel.querySelector('.page-check-close')).focus();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    (opener?.isConnected && opener !== document.body ? opener : toggle)?.focus({ preventScroll: true });
  }
  item.addEventListener('click', open);
  panel.querySelector('.page-check-close').addEventListener('click', close);
  list.addEventListener('change', (e) => {
    if (e.target.matches('[data-alt-box]')) { write(e.target); return; }
    const r = e.target.matches('[data-alt-decor]') && rowOf(e.target);
    if (r) ed.change(r.sid, r.bid, e.target.checked ? ' ' : '');
  });
  list.addEventListener('click', (e) => {
    const r = rowOf(e.target);
    if (!r) return;
    if (e.target.closest('[data-alt-pick]')) { ed.select(r.sid, r.bid); return; }
    const s = e.target.closest('[data-alt-suggest]');
    const box = s && s.closest('li').querySelector('[data-alt-box]');
    if (box) { box.value = s.dataset.altSuggest; box.focus(); box.select(); }
  });
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the panel's keys are its own: Delete in a box is not Delete on the canvas
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Enter' && e.target.matches('[data-alt-box]')) { e.preventDefault(); write(e.target); }
  });
  return { open, close, refresh, isOpen: () => !panel.hidden };
}
