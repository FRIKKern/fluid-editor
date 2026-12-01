// Custom CSS's Pick a block (ours): a press on [data-css-pick] puts the canvas in picking mode. Pointing at a block rings
// it and names it ('Image 2 in About'); a press writes its rule at the box's caret, the caret between the braces, and the
// picking ends. Alt+press writes its section's rule instead; Escape ends it with nothing written. The ids are the ones the
// published page and the export carry (id="block-…", data-section-id), so the rule reaches them. The rule goes into the
// box as typing does, so it is the box's own undo step; the ring sits over the frame and the canvas stays as it is.
import { fullOf, unfoldAll } from './code-fold.js';

export const blockSelector = (id) => `#block-${id}`;
export const sectionSelector = (id) => `section[data-section-id="${id}"]`;

// The text with '<selector> {\n  \n}' at the caret, on lines of its own; the caret lands on the rule's empty line.
export function ruleAt(text, caret, selector) {
  const t = String(text || ''), at = Math.max(0, Math.min(Number(caret) || 0, t.length));
  const before = t.slice(0, at), after = t.slice(at);
  const head = `${before && !before.endsWith('\n') ? '\n' : ''}${selector} {\n  `;
  const tail = `\n}${after && !after.startsWith('\n') ? '\n' : ''}`;
  return { value: before + head + tail + after, caret: at + head.length };
}

const KINDS = { html: 'Text', image: 'Image', button: 'Button', shape: 'Shape', stack: 'Stack', code: 'Code', form: 'Form', horizontalrule: 'Line', scrolling: 'Scrolling', 'socialaccountlinks-v2': 'Social Links', map: 'Map', video: 'Video', audio: 'Audio', quote: 'Quote', accordion: 'Accordion', markdown: 'Markdown', embed: 'Embed', gallery: 'Gallery' };
const kindOf = (el) => {
  const k = [...el.classList].map((c) => /^sqs-block-(.+)$/.exec(c)?.[1]).filter((c) => c && c !== 'content' && c !== 'website-component');
  const hit = k.find((c) => KINDS[c]) || k[0];
  return KINDS[hit] || (hit ? hit[0].toUpperCase() + hit.slice(1).replace(/-/g, ' ') : 'Block');
};
// 'Image 2 in About': its kind, its place among the section's blocks of that kind, the section's name.
function nameOf(el, sec, sectionName) {
  const kind = kindOf(el), same = sec ? [...sec.querySelectorAll('.sqs-block[id^="block-"]')].filter((b) => kindOf(b) === kind) : [el];
  const where = sec ? sectionName?.(sec.dataset.sectionId) || (sec.closest('footer') ? 'the footer' : 'this section') : 'this page';
  return `${kind} ${same.indexOf(el) + 1} in ${where}`;
}

// root: the Site Styles panel; frame: the canvas iframe; sectionName(id): a section's name, when the editor has one.
export function bindCssPick(root, frame, { sectionName } = {}) {
  let picking = null, ring = null;
  const box = () => root.querySelector('[data-ss-css]');
  const button = () => root.querySelector('[data-css-pick]');
  const target = (e) => {
    const el = e.target?.closest?.('.sqs-block[id^="block-"]'), sec = e.target?.closest?.('section[data-section-id]');
    if (e.altKey ? !sec : !el) return null;
    return e.altKey ? { el: sec, selector: sectionSelector(sec.dataset.sectionId), name: `Section: ${sectionName?.(sec.dataset.sectionId) || (sec.closest('footer') ? 'the footer' : 'this section')}` }
      : { el, selector: blockSelector(el.id.slice(6)), name: nameOf(el, sec, sectionName) };
  };
  const unring = () => { if (ring) ring.hidden = true; };
  const ringOn = (hit) => {
    if (!hit) { unring(); return; }
    if (!ring) {
      ring = document.createElement('div');
      ring.className = 'css-pick-ring';
      ring.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;box-shadow:0 0 0 2px #2f6fed;border-radius:2px';
      ring.innerHTML = '<span style="position:absolute;left:-2px;bottom:100%;margin-bottom:2px;padding:2px 6px;background:#2f6fed;color:#fff;font:12px/16px sans-serif;white-space:nowrap;border-radius:2px"></span>';
      document.body.append(ring);
    }
    const f = frame.getBoundingClientRect(), r = hit.el.getBoundingClientRect();
    Object.assign(ring.style, { left: `${f.left + r.left}px`, top: `${f.top + r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    ring.firstChild.textContent = hit.name;
    ring.hidden = false;
  };
  const stop = () => {
    if (!picking) return;
    const { doc } = picking;
    doc?.removeEventListener('pointermove', move, true); doc?.removeEventListener('pointerdown', swallow, true);
    doc?.removeEventListener('pointerup', swallow, true); doc?.removeEventListener('click', press, true); doc?.removeEventListener('keydown', key, true);
    document.removeEventListener('keydown', key, true);
    frame.removeEventListener('load', rebind);
    picking = null; unring();
    const b = button(); if (b) b.setAttribute('aria-pressed', 'false');
  };
  // Into the box as typing does: insertText keeps the box's undo and sends the input the panel listens for.
  const write = (selector, [s, e]) => {
    const t = box(); if (!t) return;
    unfoldAll(t);
    const text = fullOf(t), from = Math.min(s, text.length), to = Math.min(Math.max(e, from), text.length);
    const rest = text.slice(0, from) + text.slice(to), r = ruleAt(rest, from, selector);
    const piece = r.value.slice(from, r.value.length - (rest.length - from));
    t.focus(); t.setSelectionRange(from, to);
    if (!document.execCommand?.('insertText', false, piece)) { t.setRangeText(piece, from, to, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); }
    t.setSelectionRange(r.caret, r.caret);
  };
  function move(e) { ringOn(target(e)); }
  function swallow(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  // The press itself goes no further (no block is picked or dragged); its click writes the rule.
  function press(e) {
    swallow(e);
    const hit = target(e), caret = picking.caret;
    stop();
    if (hit) write(hit.selector, caret);
  }
  function key(e) {
    if (e.key !== 'Escape') return;
    swallow(e);
    const t = box(), caret = picking.caret;
    stop(); t?.focus(); t?.setSelectionRange(...caret);
  }
  function bind() {
    const doc = frame.contentWindow; picking.doc = doc; // its window: the presses reach it before any of the canvas's own listeners
    doc?.addEventListener('pointermove', move, true); doc?.addEventListener('pointerdown', swallow, true);
    doc?.addEventListener('pointerup', swallow, true); doc?.addEventListener('click', press, true); doc?.addEventListener('keydown', key, true);
  }
  function rebind() { if (picking) bind(); }
  const start = () => {
    const t = box(); if (!t || !frame) return;
    unfoldAll(t);
    picking = { caret: [t.selectionStart, t.selectionEnd], doc: null };
    bind();
    document.addEventListener('keydown', key, true);
    frame.addEventListener('load', rebind);
    button()?.setAttribute('aria-pressed', 'true');
  };
  // The box keeps the focus through the press, so its caret and its own step stay as they are.
  root.addEventListener('mousedown', (e) => { if (e.target.closest?.('[data-css-pick]')) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-css-pick]')) return;
    if (picking) stop(); else start();
  });
  return { stop, picking: () => !!picking };
}
