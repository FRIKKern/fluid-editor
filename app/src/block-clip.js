// The block clip for Copy and Paste (U11). It lives in the browser's storage, so it outlasts leaving the page and
// is shared by every editor tab: each read takes it fresh, so the clip copied last in any tab is the one that pastes.
import { words } from './section-layouts.js';
import { escapeHtml } from './render.js';
import { rememberClip } from './clip-history.js';

const CLIP_KEY = 'fe-block-clip';
const AT_KEY = 'fe-block-clip-at'; // when the clip was copied, so a section clip copied later wins (section-clip.js)
let held = null, heldAt = 0;

export function readClip() {
  try {
    const raw = localStorage.getItem(CLIP_KEY);
    if (raw != null) return JSON.parse(raw);
  } catch {}
  return held;
}

export function clipAt() {
  try { const at = Number(localStorage.getItem(AT_KEY)); if (at) return at; } catch {}
  return heldAt;
}

export function writeClip(clip) {
  held = clip; heldAt = Date.now();
  try { localStorage.setItem(AT_KEY, String(heldAt)); } catch {}
  rememberClip(clip); // the last five copies, for Paste Earlier Copy
  try { localStorage.setItem(CLIP_KEY, JSON.stringify(clip)); } catch {
    // Storage full or blocked: drop the older stored clip so this tab's own copy is the one read back.
    try { localStorage.removeItem(CLIP_KEY); } catch {}
  }
}

// A block Copy or Cut also puts this mark on the system clipboard, through the copy event's own data, so a paste can
// tell ours from text copied later in another app (text-paste.js): the stored clip has no end, the clipboard does.
export const CLIP_MARK = 'application/x-fluid-editor-block';
// Beside the mark go the blocks' words, so a paste into a mail, a document or a chat gives them instead of nothing:
// a Text's paragraphs, a Button's label and link, an Accordion's titles and texts, an Image's picture address,
// top to bottom and left to right on the page, a group's own blocks in its order. Ours, not read on the oracle.
const PARA_END = /<\/(?:p|h[1-6]|li|blockquote|pre)>/;
const pageOrder = (blocks) => blocks.map((b, n) => ({ b, n, a: b.layout?.desktop?.area || [0, 0] }))
  .sort((x, y) => x.a[0] - y.a[0] || x.a[1] - y.a[1] || x.n - y.n).map((x) => x.b);
function readable(b, lines, html, plain) {
  if (b.children?.length) { for (const c of pageOrder(b.children)) readable(c, lines, html, plain); return; }
  const src = b.type === 'text' ? b.html : b.textHtml;
  if (src != null) {
    const paras = String(src).split(PARA_END).map((h) => plain(words({ html: h.replace(/<br\s*\/?>/g, ' ') }))).filter(Boolean);
    if (paras.length) { lines.push(paras.join('\n')); html.push(paras.map((t) => `<p>${escapeHtml(t)}</p>`).join('')); }
  } else if (b.type === 'button' && b.label) {
    lines.push(b.href ? `${b.label} ${b.href}` : b.label);
    html.push(`<p>${b.href ? `<a href="${escapeHtml(b.href)}">${escapeHtml(b.label)}</a>` : escapeHtml(b.label)}</p>`);
  } else if (b.type === 'accordion') {
    for (const it of b.items || []) {
      const t = String(it.title || '').trim(), d = String(it.description || '').trim();
      if (t || d) lines.push([t, d].filter(Boolean).join('\n'));
      if (t) html.push(`<h4>${escapeHtml(t)}</h4>`);
      if (d) html.push(`<p>${escapeHtml(d)}</p>`);
    }
  } else if (b.type === 'image' && b.src && !b.empty) {
    lines.push(b.src);
    html.push(`<img src="${escapeHtml(b.src)}" alt="${escapeHtml(b.alt || '')}">`);
  }
}
export function clipWords(blocks, doc) {
  // words() keeps entities as written (&amp;); a textarea reads them back as the characters they name.
  const box = doc?.createElement?.('textarea');
  const plain = (s) => { if (!box || !s.includes('&')) return s; box.innerHTML = s; return box.value; };
  const lines = [], html = [];
  for (const b of pageOrder(blocks || [])) readable(b, lines, html, plain);
  return { text: lines.join('\n\n'), html: html.join('') };
}

export function markClipboard(doc, blocks) {
  const { text, html } = clipWords(blocks, doc);
  const put = (e) => {
    if (!e.clipboardData) return;
    e.clipboardData.setData(CLIP_MARK, '1'); e.clipboardData.setData('text/plain', text);
    if (html) e.clipboardData.setData('text/html', html);
    e.preventDefault();
  };
  doc.addEventListener('copy', put, true);
  try { doc.execCommand('copy'); } catch {}
  doc.removeEventListener('copy', put, true);
}

// A paste is the block clip's when one is held and the paste carries the mark, or carries no words at all (no
// clipboard access); other text is the other app's.
export function pastesClip(dt) {
  if (!readClip()) return false;
  if (!dt || dt.types?.includes(CLIP_MARK)) return true;
  return !dt.getData('text/plain') && !dt.getData('text/html');
}
