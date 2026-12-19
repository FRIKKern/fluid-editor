// Copy as (the block menu, ours): the chosen blocks' words, links and pictures on the clipboard, to paste into an email or
// another editor. Markdown as Export Markdown writes a block (export-markdown.js); HTML as the published page draws it
// (render.js), its addresses made whole, with a rich-text copy so mail and document apps paste it formatted. Several blocks
// go in reading order. Nothing on the page changes, so there is no undo step.
import { blockMarkdown } from './export-markdown.js';
import { tokenCtx } from './text-tokens.js';
import { looseRaw, renderBlock } from './render.js';
import { siteAddress, keptAddress } from './export-sitemap.js';

// Reading order on the page: desktop row first, then column (as Export Markdown).
const at = (b) => b.layout?.desktop?.area || [0, 0];
const inOrder = (blocks) => (blocks || []).filter(Boolean).slice().sort((x, y) => at(x)[0] - at(y)[0] || at(x)[1] - at(y)[1]);

export function copyAsMarkdown(blocks, model = {}) {
  const ctx = tokenCtx(model);
  return inOrder(blocks).map((b) => blockMarkdown(b, [], ctx, model)).filter(Boolean).join('\n\n');
}

// A relative address made whole against base; one with a scheme, a #, or no base is kept.
const whole = (u, base) => {
  if (!base || /^([a-z][a-z\d+.-]*:|#|\/\/)/i.test(u)) return u;
  try { return new URL(u, base).href; } catch { return u; }
};
export function copyAsHtml(blocks, model = {}, base = '') {
  return looseRaw(() => inOrder(blocks).map((b) => renderBlock(b, model)).join('\n')) // author HTML as written, not held for the canvas
    .replace(/(\s(?:href|src|data-src|poster)\s*=\s*)(["'])([^"']*)\2/gi, (m, pre, q, u) => `${pre}${q}${whole(u.replace(/&amp;/g, '&'), base).replace(/&/g, '&amp;')}${q}`);
}

// Nothing to copy: no words or pictures, a Line's rule alone (a Line, a Spacer). Something is left once every rule
// /^\s*-{3,}\s*$/gm finds is taken out and the rest trimmed. That regex ran its \s* to the end of the text from every
// line of a long run of blank lines (a Code block of 80,000 took about 4 s), so the same rules are found here in one
// pass: a line's leading \s* stops at the first non-space after it, so every line before one non-space ends the same way
// and is worked out once.
const SPACE = /\s/, BREAK = /[\n\r\u2028\u2029]/;
function keepsWords(s) {
  const n = s.length, solid = new Int32Array(n + 1); // solid[i]: the first non-space at or after i, n if none
  solid[n] = n;
  for (let i = n - 1; i >= 0; i--) solid[i] = SPACE.test(s[i]) ? solid[i + 1] : i;
  let lastQ = -1, lastEnd = -1;
  // Where a rule ends whose leading \s* stops at q, or -1: at least 3 dashes, then \s* backs off to the last line break
  // before the next non-space, or runs to the end of the text.
  const ruleEnd = (q) => {
    if (q === lastQ) return lastEnd;
    lastQ = q, lastEnd = -1;
    let r = q;
    while (r < n && s[r] === '-') r++;
    if (r - q < 3) return lastEnd;
    const w = solid[r];
    if (w === n) return (lastEnd = n);
    for (let k = w - 1; k >= r; k--) if (BREAK.test(s[k])) return (lastEnd = k);
    return lastEnd;
  };
  let from = 0;
  for (let p = 0; p <= n;) {
    if (p === 0 || BREAK.test(s[p - 1])) {
      const k = ruleEnd(solid[p]);
      if (k >= 0) {
        if (solid[from] < p) return true;
        from = p = k;
        continue;
      }
    }
    p++;
  }
  return solid[from] < n;
}
export const hasCopy = (blocks, model = {}) => keepsWords(copyAsMarkdown(blocks, model));

// The Copy as submenu's entries, grey when the blocks hold nothing to copy.
export function copyAsRows(blocks, model = {}) {
  const off = hasCopy(blocks, model) ? '' : ' disabled';
  return [['copyas-markdown', 'Markdown'], ['copyas-html', 'HTML']].map(([act, label]) => `<button type="button" class="cm-item" role="menuitem" data-cm="${act}" aria-label="${label}" data-ours${off}><span>${label}</span></button>`).join('');
}

// The base Copy as HTML makes addresses whole against: the site address Export Site keeps, never the editor's own; ''
// (links kept relative) when none is kept or it is not http or https.
export const copyBase = (kept) => { const a = siteAddress(kept); return a ? `${a}/` : ''; };

// The submenu's click, caught before the menu's own: the clipboard gets the copy, the menus close, the editor says so.
// get() gives { blocks, model }; done(words) closes the menus and notes the copy; address() the kept site address.
export function bindCopyAs(menu, get, done, win = window, address = keptAddress) {
  menu.addEventListener('click', (e) => {
    const it = e.target.closest('[data-cm^="copyas-"]');
    if (!it) return;
    e.stopPropagation();
    if (it.disabled) return;
    const { blocks, model } = get(), md = copyAsMarkdown(blocks, model), cb = win.navigator.clipboard;
    if (it.dataset.cm === 'copyas-markdown') cb?.writeText(md).catch(() => {});
    else {
      const html = copyAsHtml(blocks, model, copyBase(address()));
      const item = win.ClipboardItem && new win.ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([html], { type: 'text/plain' }) });
      (item && cb?.write ? cb.write([item]) : cb?.writeText(html))?.catch(() => {});
    }
    done(it.dataset.cm === 'copyas-markdown' ? 'Copied as Markdown' : 'Copied as HTML');
  }, true);
}
