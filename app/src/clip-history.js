// Paste Earlier Copy: each block Copy or Cut (writeClip, block-clip.js) also keeps its clip in a list of the last five in this
// browser, newest first; a copy equal to one already listed moves to the top. The block menu and the section menu name each
// in a submenu ('Text: Our story begins', 'Image: harbour.jpg', '3 blocks: Text, Image, Button'); a pick pastes it as Paste
// does there and makes it the current copy. The row is off while the list holds nothing but the current copy. Ours, not read
// on the oracle.
const KEY = 'fe-clip-history';
const MAX = 5;
let held = [];

export function clipHistory(store = globalThis.localStorage) {
  try {
    const raw = store?.getItem(KEY);
    if (raw != null) { const list = JSON.parse(raw); if (Array.isArray(list)) return list; }
  } catch {}
  return held;
}

export function rememberClip(clip, store = globalThis.localStorage) {
  if (!Array.isArray(clip) || !clip.length) return;
  const same = JSON.stringify(clip);
  const list = [clip, ...clipHistory(store).filter((c) => JSON.stringify(c) !== same)].slice(0, MAX);
  held = list;
  // Storage full (pictures held as data): the oldest copies go first until the list fits.
  for (let n = list.length; n > 0; n--) {
    try { store?.setItem(KEY, JSON.stringify(list.slice(0, n))); return; } catch {}
  }
  try { store?.removeItem(KEY); } catch {}
}

// True while the list holds a copy other than the current one (current: the clip Cmd+V would paste).
export const hasEarlier = (list, current) => list.some((c) => JSON.stringify(c) !== JSON.stringify(current));

const typeName = (b) => { const n = String((b.type === 'shape' && b.label) || b.type || 'Block'); return n[0].toUpperCase() + n.slice(1); };
const cut = (t, max = 32) => (t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, '')}…`);
function detail(b, words) {
  if (b.type === 'text' || b.textHtml != null) return cut(words(b).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  if (b.type === 'image') {
    if (b.filename || b.name) return cut(String(b.filename || b.name));
    const src = String(b.src || '');
    if (src && !src.startsWith('data:')) return cut(decodeURIComponent(src.split(/[?#]/)[0].split('/').pop() || ''));
    return cut(String(b.alt || ''));
  }
  if (b.label && b.type !== 'shape') return cut(String(b.label));
  return '';
}
// A clip's name for its row: one block as its type and first words, a group as its count and types. words(block) gives a
// block's plain words (section-layouts.js).
export function clipName(clip, words) {
  if (!clip?.length) return '';
  if (clip.length > 1) return `${clip.length} blocks: ${clip.map(typeName).join(', ')}`;
  const b = clip[0], d = detail(b, words).trim();
  return d ? `${typeName(b)}: ${d}` : typeName(b);
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export function earlierMenuHtml(list, words) {
  return list.map((c, n) => { const name = esc(clipName(c, words)); return `<button type="button" class="cm-item" role="menuitem" data-cm="pe-pick" data-n="${n}" aria-label="${name}"><span>${name}</span></button>`; }).join('');
}
