// A Text block's Read more (ours, not read on the oracle; it follows the accordion item: closed text that a press or a link
// opens). The Design tab's switch, with Lines shown from 2 to 20 (6 to start) and a Button text (Read more to start). On the
// published page, in Preview and in the export, a block longer than that shows its first lines, the last one fading, and the
// button under them; a press opens the rest in place, sliding (at once for a visitor who asks for less motion), and the
// button reads Show less. A link to an id in the hidden part opens it. A block that fits shows no button. The canvas shows
// the whole text, so it can be edited, with a dashed line where the cut falls. Kept in the block's desktop design.
import { PAGE_STATE_SCRIPT } from './page-state.js';

export const MORE_LINES = { min: 2, max: 20, start: 6 };
export const MORE_TEXT = 'Read more', LESS_TEXT = 'Show less';
const clampLines = (n) => Math.min(MORE_LINES.max, Math.max(MORE_LINES.min, Math.round(n)));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const readMoreOf = (d) => {
  if (!d?.readMore) return null;
  const n = Number(d.moreLines), t = String(d.moreText ?? '').trim();
  return { lines: Number.isFinite(n) ? clampLines(n) : MORE_LINES.start, text: t || MORE_TEXT };
};
// A typed Lines shown or Button text as stored: undefined keeps what was (words in Lines), null drops it (the start value).
export function readMoreValue(k, typed) {
  if (k === 'moreText') { const t = String(typed).trim().slice(0, 40); return t && t !== MORE_TEXT ? t : null; }
  const n = parseFloat(typed);
  if (!Number.isFinite(n)) return undefined;
  const c = clampLines(n);
  return c === MORE_LINES.start ? null : c;
}

// The Design tab's rows: the switch, and with it on, Lines shown and Button text.
export function readMoreRows(d) {
  const m = readMoreOf(d);
  const row = `<div class="sp-row"><span class="sp-label">Read more</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-design="readMore" aria-label="Read more" ${m ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  if (!m) return row;
  return row + `<div class="bp-range"><div class="bp-range-head"><span class="sp-label">Lines shown</span><input type="text" aria-label="Lines shown" data-design="moreLines" value="${m.lines}"></div><input type="range" aria-label="Lines shown" data-design="moreLines" min="${MORE_LINES.min}" max="${MORE_LINES.max}" step="1" value="${m.lines}"></div>`
    + `<div class="bp-field"><span class="bp-flabel">Button text</span><input class="bp-text" type="text" aria-label="Button text" placeholder="${MORE_TEXT}" maxlength="40" data-design="moreText" value="${esc(m.text)}"></div>`;
}

// The canvas (edit) keeps the whole text and draws the cut; Preview, on the same canvas, cuts as published.
const EDIT = 'body:not(.is-preview) .fe-more[data-more-edit].is-cut';
const FADE = 'linear-gradient(to bottom, #000 calc(100% - var(--fe-more-fade, 1.5em)), rgba(0, 0, 0, .12))';
const MORE_CSS = '<style class="fe-more-css">.fe-more.is-cut .fe-more-box { overflow: hidden; }'
  + ` .fe-more.is-cut:not(.is-open) .fe-more-box { max-height: var(--fe-more-h); -webkit-mask-image: ${FADE}; mask-image: ${FADE}; }`
  + ' .fe-more-btn { display: none; margin-top: .6em; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; text-underline-offset: .2em; cursor: pointer; }'
  + ' .fe-more.is-cut .fe-more-btn { display: inline-block; }'
  + ` ${EDIT} .fe-more-box { position: relative; max-height: none; overflow: visible; -webkit-mask-image: none; mask-image: none; }`
  + ` ${EDIT} .fe-more-box::after { content: ""; position: absolute; left: 0; right: 0; top: var(--fe-more-h); border-top: 1px dashed currentColor; opacity: .5; pointer-events: none; }`
  + ` ${EDIT} .fe-more-btn { display: none; }</style>`;

// The text case's content: inner is the block's .sqs-html-content; edit is true on the canvas.
export function readMoreHtml(b, inner, edit) {
  const m = b.type === 'text' ? readMoreOf(b.design) : null;
  if (!m) return inner;
  const id = `fe-more-${esc(b.id)}`;
  return `<div class="fe-more" data-lines="${m.lines}"${edit ? ' data-more-edit' : ''}><div class="fe-more-box" id="${id}">${inner}</div><button type="button" class="fe-more-btn" aria-expanded="false" aria-controls="${id}" data-more="${esc(m.text)}" data-less="${LESS_TEXT}">${esc(m.text)}</button></div>${MORE_CSS}`;
}

// The page's script: measures each block's lines (again when its width or the fonts change), cuts the longer ones, and
// opens and shuts them. On the canvas it only measures, for the dashed line; a press works in Preview.
export function bindReadMore(doc) {
  const win = doc.defaultView;
  if (win.__readMore) return;
  win.__readMore = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const boxOf = (w) => w.querySelector(':scope > .fe-more-box');
  // The box's lines of text, top and bottom in its own pixels; side by side columns count as one line.
  const linesOf = (box) => {
    const r = box.getBoundingClientRect(), k = box.offsetHeight ? r.height / box.offsetHeight || 1 : 1;
    const walk = doc.createTreeWalker(box, 4), range = doc.createRange(), rects = [];
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      if (!t.data.trim()) continue;
      range.selectNodeContents(t);
      for (const q of range.getClientRects()) if (q.height) rects.push({ top: (q.top - r.top) / k, bottom: (q.bottom - r.top) / k });
    }
    rects.sort((a, b) => a.top - b.top);
    const out = [];
    for (const q of rects) {
      const last = out[out.length - 1];
      if (last && q.top < last.bottom - 1) last.bottom = Math.max(last.bottom, q.bottom); else out.push({ ...q });
    }
    return out;
  };
  const measure = (w) => {
    const box = boxOf(w);
    if (!box) return;
    const n = Number(w.dataset.lines) || 6, ls = linesOf(box), cut = ls.length > n;
    w.classList.toggle('is-cut', cut);
    if (!cut) return;
    const a = ls[n - 1], lead = Math.max(0, (a.top - ls[n - 2].bottom) / 2);
    const h = Math.ceil(Math.min((a.bottom + ls[n].top) / 2, a.bottom + lead));
    w.style.setProperty('--fe-more-h', `${h}px`);
    w.style.setProperty('--fe-more-fade', `${Math.round(h - a.top + lead)}px`);
  };
  const seen = new WeakSet();
  const ro = win.ResizeObserver ? new win.ResizeObserver((es) => { for (const e of es) { const w = e.target.parentElement; if (w) measure(w); } }) : null;
  const scan = () => {
    for (const w of doc.querySelectorAll('.fe-more')) {
      const box = boxOf(w);
      if (!box || seen.has(box)) continue;
      seen.add(box);
      measure(w);
      ro?.observe(box);
    }
  };
  const open = (w, on, slide) => {
    const box = boxOf(w), btn = w.querySelector(':scope > .fe-more-btn');
    if (!box || !btn) return;
    const from = box.offsetHeight;
    w.classList.toggle('is-open', on);
    btn.setAttribute('aria-expanded', String(on));
    btn.textContent = on ? btn.dataset.less : btn.dataset.more;
    if (slide && box.animate && !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) box.animate({ maxHeight: [`${from}px`, `${box.offsetHeight}px`] }, { duration: 300, easing: 'ease' });
    if (!on && w.getBoundingClientRect().top < 0) w.scrollIntoView({ block: 'start' }); // Show less from far below: back to the text's start
  };
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.fe-more-btn');
    if (!btn || !live()) return;
    const w = btn.closest('.fe-more');
    if (w?.classList.contains('is-cut')) open(w, !w.classList.contains('is-open'), true);
  });
  // A link to an id in the hidden part opens it at once and shows it, on load and on a later hashchange.
  const fromHash = () => {
    let id = '';
    try { id = decodeURIComponent(win.location.hash.slice(1)); } catch { return; }
    const el = id && doc.getElementById(id), w = el?.closest?.('.fe-more.is-cut:not(.is-open)');
    if (!w || !live() || el === boxOf(w)) return;
    open(w, true, false);
    el.scrollIntoView({ block: 'start' });
  };
  new win.MutationObserver(scan).observe(doc.documentElement, { childList: true, subtree: true });
  scan();
  fromHash();
  win.addEventListener('hashchange', fromHash);
  doc.fonts?.ready?.then(() => { for (const w of doc.querySelectorAll('.fe-more')) measure(w); fromHash(); });
}
// Back, Forward and a reload bring back the open accordion items, Menu tabs and Read more parts (page-state.js).
export const READ_MORE_SCRIPT = `(${bindReadMore})(document);\n${PAGE_STATE_SCRIPT}`;
