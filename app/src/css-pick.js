// Custom CSS's Pick a block (ours): a press on the view's button puts the canvas in picking mode. Pointing at a block rings
// it and names it ('Image 2 in About'); a press writes '#block-<id> {\n  \n}' at the box's caret with the caret between the
// braces and the picking ends. Alt rings and writes the section instead. Escape ends it with nothing written. The ids are
// the ones the published page and the export carry, so the rule reaches them; a block in a stack gives its own id.
// The writing goes into the box as typing does, so it is the box's own undo step; nothing on the canvas changes.
import { unfoldAll } from './code-fold.js';

const cssId = (id) => String(id).replace(/[^\w-]/g, (c) => `\\${c}`);
export const blockSelector = (id) => `#block-${cssId(id)}`;
export const sectionSelector = (id) => `section[data-section-id="${String(id).replace(/["\\]/g, (c) => `\\${c}`)}"]`;

// The text with an empty rule for the selector at the caret, on lines of its own, and the caret on the rule's empty line.
export function ruleAt(text, caret, selector) {
  const t = String(text || ''), at = Math.max(0, Math.min(Number(caret) || 0, t.length));
  const before = at > 0 && t[at - 1] !== '\n' ? '\n' : '', after = at < t.length && t[at] !== '\n' ? '\n' : '';
  const head = `${before}${selector} {\n  `;
  return { value: `${t.slice(0, at)}${head}\n}${after}${t.slice(at)}`, caret: at + head.length };
}

const BLOCK = '.sqs-block[id^="block-"]';
const KIND_WORDS = { html: 'Text', 'socialaccountlinks-v2': 'Social Links', code: 'Code' };
function kindOf(el) {
  const m = [...el.classList].map((c) => /^sqs-block-([\w-]+)$/.exec(c)?.[1]).find((k) => k && k !== 'website-component' && k !== 'content');
  if (!m) return 'Block';
  return KIND_WORDS[m] || m.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
}
function sectionWords(sec) {
  if (!sec) return 'the page';
  if (sec.closest('#footer-sections')) return 'the footer';
  const text = (sec.querySelector('h1, h2, h3, h4, .sqs-html-content')?.textContent || '').replace(/\s+/g, ' ').trim();
  if (text) return text.split(' ').slice(0, 5).join(' ');
  const all = [...sec.ownerDocument.querySelectorAll('section[data-section-id]')];
  return `Section ${all.indexOf(sec) + 1}`;
}
function blockWords(el) {
  const sec = el.closest('section[data-section-id]'), kind = kindOf(el);
  const same = [...(sec || el.ownerDocument).querySelectorAll(BLOCK)].filter((b) => kindOf(b) === kind);
  return `${kind} ${same.indexOf(el) + 1} in ${sectionWords(sec)}`;
}

// root: the Site Styles panel (the button and box may be drawn again; both are looked up when needed). frame: the canvas.
export function bindCssPick(root, frame) {
  let on = null; // while picking: { at: the box's caret, doc: the canvas document }
  const box = () => root.querySelector('[data-ss-css]');
  const mark = (v) => root.querySelector('[data-css-pick]')?.setAttribute('aria-pressed', String(v));
  const target = (e) => {
    const el = e.target?.closest?.(BLOCK);
    if (!el) return null;
    const sec = el.closest('section[data-section-id]');
    return e.altKey && sec ? { el: sec, sel: sectionSelector(sec.dataset.sectionId), words: `Section ${sectionWords(sec)}` }
      : { el, sel: blockSelector(el.id.slice(6)), words: blockWords(el) };
  };
  const ring = document.createElement('div');
  ring.className = 'css-pick-ring';
  ring.style.cssText = 'position:fixed;z-index:2147483646;pointer-events:none;border:2px solid #2072ff;box-sizing:border-box;display:none';
  ring.innerHTML = '<span style="position:absolute;left:-2px;bottom:100%;background:#2072ff;color:#fff;font:500 12px/20px -apple-system,BlinkMacSystemFont,sans-serif;padding:0 6px;white-space:nowrap"></span>';
  const show = (t) => {
    if (!t) { ring.style.display = 'none'; return; }
    const f = frame.getBoundingClientRect(), k = f.width / (frame.offsetWidth || f.width || 1), r = t.el.getBoundingClientRect();
    Object.assign(ring.style, { display: 'block', left: `${f.left + r.left * k}px`, top: `${f.top + r.top * k}px`, width: `${r.width * k}px`, height: `${r.height * k}px` });
    ring.firstChild.textContent = t.words;
  };
  let last = null;
  const move = (e) => { last = e; show(target(e)); };
  const redo = () => { if (last) show(target(last)); };
  const swallow = (e) => { if (!after && !(on && e.target?.closest?.(BLOCK))) return; e.preventDefault(); e.stopImmediatePropagation(); };
  const press = (e) => {
    const t = target(e);
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const at = on.at;
    end(true);
    write(t.sel, at);
  };
  const key = (e) => { if (e.key === 'Escape' && on) { e.preventDefault(); e.stopPropagation(); end(); } };
  const kinds = ['mousedown', 'mouseup', 'click', 'dblclick', 'pointerup'];
  let after = null; // the last pick's swallow, still on
  function start() {
    const d = frame?.contentDocument, b = box();
    if (!d || !b) return;
    after?.();
    unfoldAll(b); // the caret counts in the whole text
    on = { at: document.activeElement === b ? b.selectionStart : b.value.length, doc: d };
    d.addEventListener('pointermove', move, true);
    d.addEventListener('pointerdown', press, true);
    for (const k of kinds) d.addEventListener(k, swallow, true);
    d.addEventListener('keydown', key, true);
    d.addEventListener('scroll', redo, true);
    document.addEventListener('keydown', key, true);
    document.body.append(ring);
    mark(true);
  }
  // After a pick the press's own mouseup and click still go to the canvas; they are kept from it a moment longer.
  function end(picked = false) {
    if (!on) return;
    const d = on.doc;
    d.removeEventListener('pointermove', move, true);
    d.removeEventListener('pointerdown', press, true);
    d.removeEventListener('keydown', key, true);
    d.removeEventListener('scroll', redo, true);
    document.removeEventListener('keydown', key, true);
    const off = () => { for (const k of kinds) d.removeEventListener(k, swallow, true); };
    on = null;
    if (!picked) { off(); return clear(); }
    const timer = setTimeout(() => { off(); after = null; }, 400);
    after = () => { clearTimeout(timer); off(); after = null; };
    clear();
  }
  function clear() {
    ring.remove(); ring.style.display = 'none'; last = null;
    mark(false);
  }
  function write(sel, at) {
    const b = box();
    if (!b) return;
    unfoldAll(b);
    const text = b.value, { value, caret } = ruleAt(text, Math.min(at, text.length), sel);
    const from = Math.min(at, text.length), add = value.slice(from, from + value.length - text.length);
    b.focus(); b.setSelectionRange(from, from);
    // insertText is the box's own typing: one native undo step and the box's input event (custom CSS, its lint).
    if (!document.execCommand?.('insertText', false, add)) {
      b.value = value;
      b.dispatchEvent(new Event('input', { bubbles: true }));
    }
    b.setSelectionRange(caret, caret);
  }
  // The box keeps the focus and its caret through the button's press.
  root.addEventListener('mousedown', (e) => { if (e.target.closest?.('[data-css-pick]')) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-css-pick]')) return;
    if (on) end(); else start();
  });
}
