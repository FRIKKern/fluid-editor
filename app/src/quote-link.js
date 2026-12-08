// Copy link to highlight on the published page (page.html, exportPage). Ours. A visitor who selects words inside one
// block gets a small button above the selection; a press puts this page's address ending #:~:text=<start>,<end> (the
// browser's text fragment form) on the clipboard and the button reads Copied. Alt+C presses it from the keyboard, after a
// Shift+arrow selection. Selections in form fields, the site header and code get no button. Opened with such an address
// in a browser without text fragments, the page finds the words itself and marks them with <mark class="fe-find">, as
// the Search Field does (search-find.js), and scrolls to the first. Runs as page source: it imports nothing. The script
// also carries the text autolinks (text-autolink.js) and the code line numbers (code-lines.js), so page.html and Export
// HTML run all three from this one line.
import { autoLinks, bindTextAutolink } from './text-autolink.js';
import { NEW_TAB_WORDS } from './new-tab-links.js';
import { CODE_LINES_SCRIPT } from './code-lines.js';

// The fragment for a selection's text: up to ten words whole, longer ones as their first and last three words.
export function textFragment(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const enc = (w) => encodeURIComponent(w.join(' ').toWellFormed()).replace(/-/g, '%2D');
  if (!words.length) return '';
  return words.length <= 10 ? enc(words) : `${enc(words.slice(0, 3))},${enc(words.slice(-3))}`;
}

export function bindQuoteLink(doc, fragmentOf) {
  const win = doc.defaultView;
  if (win.__quoteLink) return;
  win.__quoteLink = true;
  const NO = 'input, textarea, select, [contenteditable], #header, .site-header, pre, code, .sqs-code-container, .fe-quote-link';
  const style = doc.createElement('style');
  style.textContent = '.fe-quote-link{position:absolute;z-index:1000;padding:3px 10px;border:1px solid rgba(0,0,0,.2);border-radius:4px;'
    + 'background:#fff;color:#000;font:12px/1.4 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.15);white-space:nowrap}'
    + '.fe-quote-link:focus-visible{outline:2px solid currentColor;outline-offset:2px}';
  doc.head.append(style);
  const elOf = (n) => (n && n.nodeType === 1 ? n : n?.parentElement) || null;
  // The one block the selection lies in, or null: across blocks, outside one, or inside a field, the header or code.
  const blockOf = (sel) => {
    if (!sel || sel.isCollapsed || !sel.rangeCount || !sel.toString().trim()) return null;
    if (doc.activeElement?.matches?.('input, textarea, select, [contenteditable]')) return null;
    const range = sel.getRangeAt(0), a = elOf(range.startContainer), b = elOf(range.endContainer);
    const block = a?.closest('.fe-block');
    if (!block || block !== b?.closest('.fe-block')) return null;
    if (a.closest(NO) || b.closest(NO) || elOf(range.commonAncestorContainer)?.closest(NO)) return null;
    return block;
  };
  let btn = null, link = '', timer = 0;
  const hide = () => { win.clearTimeout(timer); btn?.remove(); btn = null; };
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    const ok = doc.execCommand('copy');
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const press = () => {
    if (!btn) return;
    const b = btn;
    put(link).then(() => {
      b.textContent = 'Copied';
      win.clearTimeout(timer);
      timer = win.setTimeout(() => { if (b === btn) b.textContent = 'Copy link to highlight'; }, 2000);
    }, () => {});
  };
  const show = () => {
    const sel = doc.getSelection();
    if (!blockOf(sel)) { hide(); return; }
    const frag = fragmentOf(sel.toString());
    if (!frag) { hide(); return; }
    link = `${win.location.href.replace(/#.*$/, '')}#:~:text=${frag}`;
    if (!btn) {
      btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'fe-quote-link';
      btn.setAttribute('aria-label', 'Copy link to highlight (Alt+C)');
      btn.addEventListener('mousedown', (e) => e.preventDefault()); // the press keeps the selection
      btn.addEventListener('click', press);
      doc.body.append(btn);
    }
    win.clearTimeout(timer);
    btn.textContent = 'Copy link to highlight';
    const r = sel.getRangeAt(0).getBoundingClientRect();
    const w = btn.offsetWidth, h = btn.offsetHeight;
    const left = Math.max(4, Math.min(r.left + r.width / 2 - w / 2, doc.documentElement.clientWidth - w - 4));
    const top = r.top - h - 8 < 0 ? r.bottom + 8 : r.top - h - 8;
    btn.style.left = `${left + win.scrollX}px`;
    btn.style.top = `${top + win.scrollY}px`;
  };
  let queued = false;
  doc.addEventListener('selectionchange', () => {
    if (queued) return;
    queued = true;
    win.requestAnimationFrame(() => { queued = false; show(); });
  });
  doc.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyC' && btn) { e.preventDefault(); press(); }
    else if (e.key === 'Escape' && btn) hide();
  });

  // The fallback: an address carrying #:~:text= in a browser that does not read it (no document.fragmentDirective).
  if ('fragmentDirective' in doc) return;
  const m = /:~:text=([^&]*)/.exec(win.location.hash);
  if (!m) return;
  let start = '', end = '';
  try { [start, end = ''] = m[1].split(',').map((s) => decodeURIComponent(s).trim()); } catch { return; }
  if (!start) return;
  // Both lowercase sigmas share a fold. Folding one code point at a time keeps the original node offsets available.
  const fold = (c) => c === 'ς' ? 'σ' : c.toLowerCase();
  const norm = (s) => Array.from(s.replace(/\s+/g, ' '), fold).join('');
  const startText = norm(start), endText = norm(end);
  const root = doc.querySelector('main') || doc.body;
  for (const block of root.querySelectorAll('.fe-block')) {
    // The block's text with each whitespace run as one space; at[k] is the text node and offset of character k.
    let text = '', space = true;
    const at = [];
    const walk = doc.createTreeWalker(block, 4);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n.parentElement?.closest('script, style, ' + NO)) continue;
      let offset = 0;
      for (const c of n.nodeValue) {
        const ws = /\s/.test(c), from = offset;
        offset += c.length;
        if (ws && space) continue;
        space = ws;
        const folded = ws ? ' ' : fold(c), part = [n, from, offset];
        text += folded;
        for (let i = 0; i < folded.length; i++) at.push(part);
      }
    }
    const s = text.indexOf(startText);
    if (s < 0) continue;
    let e = s + startText.length;
    if (endText) { const k = text.indexOf(endText, e); if (k < 0) continue; e = k + endText.length; }
    // Wrap each text node's part of [s, e) in a mark, last first so earlier offsets stay true.
    const parts = [];
    for (let k = s; k < e; k++) {
      const [n, from, to] = at[k], last = parts[parts.length - 1];
      if (last && last.n === n) last.to = to; else parts.push({ n, from, to });
    }
    let firstMark;
    for (const { n, from, to } of parts.reverse()) {
      const r = doc.createRange();
      r.setStart(n, from); r.setEnd(n, to);
      const mark = doc.createElement('mark');
      mark.className = 'fe-find';
      r.surroundContents(mark);
      firstMark = mark;
    }
    firstMark?.scrollIntoView({ block: 'center' });
    return;
  }
}

export const QUOTE_LINK_SCRIPT = `(${bindQuoteLink})(document, ${textFragment});
(${bindTextAutolink})(document, ${autoLinks}, ${JSON.stringify(NEW_TAB_WORDS)});
${CODE_LINES_SCRIPT}`;
