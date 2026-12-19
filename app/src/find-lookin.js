// The canvas Find bar's Look in menu (ours, not read on the oracle; find-blocks.js): besides a block's words, Find can look
// in link addresses (every href in a Text, a Button's link, a linked Image's), Image alt text and Button labels, any mix.
// Replace changes what was found where it was found, so an old domain swaps in every link at once. The pick is kept in this
// browser with the bar's other switches (find-case.js).
import { quoteOf } from './render.js';
import { matchAt, spansAt, putFor } from './find-case.js';

export const LOOK_IN = [
  { key: 'words', label: 'Words', said: '' },
  { key: 'links', label: 'Link addresses', said: 'in a link address' },
  { key: 'alt', label: 'Alt text', said: 'in alt text' },
  { key: 'labels', label: 'Button labels', said: 'in a button label' },
];

// The words a block holds for Find; a stack's children are blocks of their own.
export function findText(b, words) {
  if (b.type === 'text' || b.textHtml != null) return words(b);
  if (b.type === 'button') return b.label || '';
  if (b.type === 'accordion') return (b.items || []).map((it) => it.title || '').join(' ');
  if (b.standin === 'quote') { const q = quoteOf(b); return `${q.quote} ${q.source || ''}`; }
  if (b.type === 'markdown') return b.text || '';
  if (b.type === 'code') return b.html || '';
  return '';
}

// An href attribute in a Text's HTML, its value read as text and written back escaped.
const HREF = /(\bhref\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi;
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hrefsIn = (html) => [...String(html || '').matchAll(HREF)].map((m) => unescape(m[2] ?? m[3] ?? ''));

// Each place's text in block b, one place per line so a match never runs from one into the next.
function placeText(b, words, key) {
  if (key === 'words') return findText(b, words);
  if (key === 'links') {
    if (b.type === 'text') return hrefsIn(b.html).join('\n');
    return b.type === 'button' || b.type === 'image' ? b.href || '' : '';
  }
  if (key === 'alt') return b.type === 'image' ? b.alt || '' : '';
  if (key === 'labels') return b.type === 'button' ? b.label || '' : '';
  return '';
}
export function lookText(b, words, places = ['words']) {
  return places.map((k) => placeText(b, words, k)).filter(Boolean).join('\n');
}

// What to say under the box for a match in b: '' when its words hold it, else where it was found ('in a link address').
export function foundWhere(b, words, places, needle, how = {}) {
  if (places.includes('words') && matchAt(findText(b, words), needle, how).length) return '';
  for (const p of LOOK_IN) if (p.key !== 'words' && places.includes(p.key) && matchAt(placeText(b, words, p.key), needle, how).length) return p.said;
  return '';
}

// Text with every span swapped, built in one pass: re-slicing the whole text for each span grew with the square of the
// matches (200,000 in one alt text took about 6 s). The spans come in order and never overlap, so the pieces
// join as the old last-to-first slicing left them; each put is still read last to first, as before.
function swap(text, needle, put, how) {
  const at = spansAt(text, needle, how);
  if (!at.length || typeof text !== 'string') {
    let out = text;
    for (const s of [...at].reverse()) out = out.slice(0, s.at) + putFor(put, s, how) + out.slice(s.at + s.len);
    return [out, at.length];
  }
  const puts = new Array(at.length);
  for (let i = at.length - 1; i >= 0; i--) puts[i] = '' + putFor(put, at[i], how);
  let out = '', from = 0;
  for (let i = 0; i < at.length; i++) {
    out += text.slice(from, at[i].at) + puts[i];
    from = at[i].at + at[i].len;
  }
  return [out + text.slice(from), at.length];
}
// Swaps needle for put in block b's link addresses, alt text and button label, as places picks (its words go through
// find-blocks.js replaceIn); a label is left to the words when both are on, so it is not swapped twice. The count swapped.
export function replaceInPlaces(b, needle, put, places, how = {}) {
  if (!needle) return 0;
  let done = 0;
  const field = (k) => { const [v, n] = swap(b[k] || '', needle, put, how); if (n) { b[k] = v; done += n; } };
  if (places.includes('links')) {
    if (b.type === 'text' && b.html) {
      b.html = b.html.replace(HREF, (all, pre, dq, sq) => {
        const [v, n] = swap(unescape(dq ?? sq ?? ''), needle, put, how);
        if (!n) return all;
        done += n;
        return `${pre}"${escape(v)}"`;
      });
    } else if (b.type === 'button' || b.type === 'image') field('href');
  }
  if (places.includes('alt') && b.type === 'image') field('alt');
  if (places.includes('labels') && !places.includes('words') && b.type === 'button') field('label');
  return done;
}

// The kept pick; a storage that is missing or throws, or a pick with nothing on, gives Words alone.
const KEY = 'fluid-editor:find-lookin:v1';
export function loadLookIn(store) {
  try {
    const v = JSON.parse((store ?? globalThis.localStorage)?.getItem(KEY) || 'null');
    const out = Array.isArray(v) ? LOOK_IN.map((p) => p.key).filter((k) => v.includes(k)) : [];
    return out.length ? out : ['words'];
  } catch { return ['words']; }
}
export function saveLookIn(places, store) {
  try { (store ?? globalThis.localStorage)?.setItem(KEY, JSON.stringify(places)); } catch {}
}

// The Look in button and its menu, for the bar's markup after its switches.
export function lookInHtml(places) {
  return '<span class="find-lookin"><button type="button" class="find-lookin-btn" aria-haspopup="menu" aria-expanded="false">Look in</button>'
    + '<span class="find-lookin-menu" role="menu" aria-label="Look in" hidden>'
    + LOOK_IN.map((p) => `<button type="button" role="menuitemcheckbox" data-find-look="${p.key}" aria-checked="${places.includes(p.key)}">${p.label}</button>`).join('')
    + '</span></span>';
}

// The Look in menu from the keyboard, as the editor's other menus: ArrowDown on Look in opens it on its first row; in it
// the arrows go round, Home and End go to the ends, Space and Enter flip a row as a press does and keep the focus, and Tab
// closes it (the focus moves on as Tab moves it). True when the key was the menu's; Escape stays with the bar.
export function lookInKey(e, menu, btn) {
  if (!menu || !btn || e.metaKey || e.ctrlKey || e.altKey) return false;
  const rows = [...menu.querySelectorAll('[data-find-look]')], i = rows.indexOf(e.target);
  if (e.target === btn && e.key === 'ArrowDown' && rows.length) {
    e.preventDefault();
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    rows[0].focus();
    return true;
  }
  if (menu.hidden) return false;
  if (e.key === 'Tab' && (i >= 0 || e.target === btn)) {
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    return true;
  }
  if (i < 0) return false;
  const to = { ArrowDown: (i + 1) % rows.length, ArrowUp: (i - 1 + rows.length) % rows.length, Home: 0, End: rows.length - 1 }[e.key];
  if (to != null) { e.preventDefault(); rows[to].focus(); return true; }
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.target.click(); return true; }
  return false;
}
