// Text pasted from another app onto the page, with nothing being written, no field focused and no block copied, becomes
// a new Text block: in the selected block's section, else the one under the pointer, at the first free place 6 columns
// wide from the section's top, holding the text cleaned as a paste into a text is (paste.js). Ours, not read on the
// oracle (its clipboard did not reach the page in the probe, U11). A paste carrying a block Copy's mark, or no words
// with a block copied, pastes the block clip instead (block-clip.js). A picture file on the clipboard goes first, as an
// Image block at the first free place its size fits (picture-drop.js pastePicture). Text that is one web address is read
// first: a picture's address (.png .jpg .jpeg .gif .webp .svg) adds an Image block showing it, a YouTube or Vimeo link a
// Video block playing it, each at the first free place its new size fits; any other address stays a Text with the link.
// Plain text with Markdown marks ('# ', '- ', '1. ', '> ', **bold**) becomes a Text with real headings, lists, quotes
// and bold, read by the Markdown block's rules and cleaned as a paste (paste-md.js).
import { pastesClip } from './block-clip.js';
import { pastePicture } from './picture-drop.js';
import { cleanPaste } from './paste.js';
import { mdToText } from './paste-md.js';
import { safeUrl } from './markdown.js';
import { keepTint, tintOfUrl } from './image-tint.js';
import { LAST_LINE, embedVideo, escapeHtml } from './render.js';
import { playerAt } from './video-start.js';

const W = 6, H = 2;

// The first desktop area W by H, row by row from the top and left to right, that no block's area overlaps. Read in one
// sweep down the rows: each block holds a run of rows and a set of columns, so a section of many blocks is not read again
// for every place (8,000 blocks one under another took about 1.7 s, and time grew with the square). An area that is not a
// plain list of four numbers, or a size that is not a finite number, is read cell by cell as before.
export function freeArea(blocks, w = W, h = H) {
  const areas = blocks.map((b) => b.layout.desktop.area);
  const bottom = Math.max(1, ...areas.map((a) => a[2]));
  return sweepFree(areas, bottom, w, h) ?? scanFree(areas, bottom, w, h);
}

function scanFree(areas, bottom, w, h) {
  for (let r = 1; r < bottom; r++) {
    for (let c = 2; c + w <= LAST_LINE.desktop - 1; c++) {
      if (!areas.some(([r0, c0, r1, c1]) => r < r1 && r0 < r + h && c < c1 && c0 < c + w)) return [r, c, r + h, c + w];
    }
  }
  return [bottom, 2, bottom + h, 2 + w];
}

const own = (o, k) => Object.getOwnPropertyDescriptor(o, k);
const ARRAY_VALUES = own(Array.prototype, Symbol.iterator)?.value;
const ARRAY_ITERATOR = Object.getPrototypeOf([][Symbol.iterator]());
const ARRAY_NEXT = own(ARRAY_ITERATOR, 'next')?.value;
const ARRAY_SOME = own(Array.prototype, 'some')?.value;
const plainArray = (a) => Array.isArray(a) && Object.getPrototypeOf(a) === Array.prototype && !Object.getOwnPropertySymbols(a).length
  && !Object.hasOwn(a, 'some');
// The smallest whole number in [from, to] for which yes holds, yes being false and then true; to + 1 when none does.
const firstYes = (from, to, yes) => {
  let low = from, high = to + 1;
  while (low < high) { const mid = Math.floor((low + high) / 2); if (yes(mid)) high = mid; else low = mid + 1; }
  return low;
};

// null when an area, the size or the grid is not plain, for scanFree to read exactly as before.
function sweepFree(areas, bottom, w, h) {
  const last = own(LAST_LINE, 'desktop');
  if (!last || !('value' in last) || typeof last.value !== 'number' || !Number.isFinite(last.value)) return null;
  if (typeof w !== 'number' || typeof h !== 'number' || !Number.isFinite(w) || !Number.isFinite(h)) return null;
  if (typeof bottom !== 'number' || !(bottom < 2 ** 52) || !plainArray(areas)) return null;
  if (own(Array.prototype, Symbol.iterator)?.value !== ARRAY_VALUES || own(ARRAY_ITERATOR, 'next')?.value !== ARRAY_NEXT
    || own(Array.prototype, 'some')?.value !== ARRAY_SOME) return null;
  const end = last.value - 1, cols = [];
  for (let c = 2; c + w <= end; c++) { if (cols.length === 64) return null; cols.push(c); }
  const rows = Math.ceil(bottom) - 1; // the r with r < bottom: 1 to rows
  if (!cols.length || rows < 1) return [bottom, 2, bottom + h, 2 + w];
  const held = [];
  for (let i = 0; i < areas.length; i++) {
    const d = own(areas, i);
    if (!d || !('value' in d) || !plainArray(d.value) || d.value.length < 4) return null;
    const v = [];
    for (let k = 0; k < 4; k++) {
      const e = own(d.value, k);
      if (!e || !('value' in e) || typeof e.value !== 'number') return null;
      v.push(e.value);
    }
    const [r0, c0, r1, c1] = v;
    // The rows it holds, r < r1 && r0 < r + h, are one run: the second turns true once and the first false once.
    const from = firstYes(1, rows, (r) => r0 < r + h), to = firstYes(from, rows, (r) => !(r < r1)) - 1;
    if (from > to) continue;
    const at = [];
    cols.forEach((c, k) => { if (c < c1 && c0 < c + w) at.push(k); });
    if (at.length) held.push({ from, to, at });
  }
  const starts = [...held].sort((a, b) => a.from - b.from), ends = [...held].sort((a, b) => a.to - b.to), count = cols.map(() => 0);
  let s = 0, e = 0;
  for (let r = 1; r <= rows;) {
    while (s < starts.length && starts[s].from <= r) for (const k of starts[s++].at) count[k]++;
    while (e < ends.length && ends[e].to < r) for (const k of ends[e++].at) count[k]--;
    const k = count.indexOf(0);
    if (k >= 0) return [r, cols[k], r + h, cols[k] + w];
    // Every place on this row is taken until a block starts or ends.
    r = Math.min(s < starts.length ? starts[s].from : Infinity, e < ends.length ? ends[e].to + 1 : Infinity);
  }
  return [bottom, 2, bottom + h, 2 + w];
}

// The block a pasted text that is one http(s) web address makes: ['Image', fill] for a picture's address, ['Video', fill]
// for a YouTube or Vimeo link, else null. A refused scheme (javascript:, data:) is never one.
export function linkBlock(text) {
  const t = String(text || '').trim();
  if (!/^https?:\/\/\S+$/i.test(t) || !safeUrl(t)) return null;
  let u;
  try { u = new URL(t); } catch { return null; }
  if (/\.(?:png|jpe?g|gif|webp|svg)$/i.test(u.pathname)) return ['Image', (b) => { b.src = t; delete b.tint; delete b.empty; tintOfUrl(t).then((c) => { if (c && b.src === t) keepTint(b, 'tint', c); }); }];
  const player = playerAt(embedVideo(t), t);
  if (player) return ['Video', (b) => { b.videoUrl = t; b.html = `<iframe src="${escapeHtml(player)}" title="Embedded video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="display:block;width:100%;aspect-ratio:16/9;border:0"></iframe>`; }];
  return null;
}

// ed: { off() no paste onto the page now (text being written, a gesture, Preview), to() the section id or null,
// section(sid), add(sid, fill, name = 'Text') Add Block's new block of that name, selected, given to fill(block), drawn,
// one undo step,
// clip(sid) paste the block clip there, one undo step, came() a paste event came, so Cmd+V's own fallback stands down,
// picture: picture-drop.js's ed, for a pasted picture file }.
export function bindTextPaste(doc, ed) {
  doc.addEventListener('paste', (e) => {
    ed.came();
    if (e.defaultPrevented || ed.off() || e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const sid = ed.to(), s = sid && ed.section(sid), dt = e.clipboardData;
    if (!s) return;
    if (pastesClip(dt)) { e.preventDefault(); ed.clip(sid); return; }
    if (!dt) return;
    const file = dt.files?.[0];
    if (file) {
      e.preventDefault();
      pastePicture(ed.picture, sid, file, (b, sec) => {
        const [r0, c0, r1, c1] = b.layout.desktop.area, area = freeArea(sec.blocks.filter((o) => o !== b), c1 - c0, r1 - r0);
        b.layout.desktop.area = area;
        sec.rows.desktop = Math.max(sec.rows.desktop, area[2] - 1);
      });
      return;
    }
    const link = linkBlock(dt.getData('text/plain'));
    if (link) {
      e.preventDefault();
      const [name, fill] = link, rows = s.rows.desktop;
      ed.add(sid, (b) => {
        fill(b);
        const [r0, c0, r1, c1] = b.layout.desktop.area, area = freeArea(s.blocks.filter((o) => o !== b), c1 - c0, r1 - r0);
        b.layout.desktop.area = area;
        s.rows.desktop = Math.max(rows, area[2] - 1);
      }, name);
      return;
    }
    const html = cleanPaste(doc, dt.getData('text/html') || mdToText(dt.getData('text/plain')), dt.getData('text/plain')).map((n) => n.outerHTML).join('');
    if (!html) return;
    e.preventDefault();
    const rows = s.rows.desktop, area = freeArea(s.blocks);
    ed.add(sid, (b) => {
      b.html = html;
      b.layout.desktop.area = area;
      s.rows.desktop = Math.max(rows, area[2] - 1);
    });
  });
}
