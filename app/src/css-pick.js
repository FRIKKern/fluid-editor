// Custom CSS > Pick a block (ours, not read on the oracle): a press on the button over the box puts the canvas in
// picking mode. Pointing at a block rings it and names it ('Image 2 in About'); a press writes '#block-<id> {}' at the
// box's caret, the caret between the braces, and the picking ends. Alt+press writes the section's selector instead;
// Escape ends it with nothing written. The id is the one the published page and the export carry (a stack's block,
// or a footer block, gives its own). The rule goes in as typing does, so it is the box's own undo step; the canvas
// is only read.
import { unfoldAll } from './code-fold.js';

export const blockSelector = (id) => `#block-${id}`;
export const sectionSelector = (id) => `section[data-section-id="${id}"]`;

// The text with an empty rule for the selector at the caret, on lines of its own, and the caret on its empty line.
export function ruleAt(text, caret, selector) {
  const at = Math.max(0, Math.min(caret, text.length)), before = text.slice(0, at), after = text.slice(at);
  const lead = !before || before.endsWith('\n') ? '' : '\n', tail = !after || after.startsWith('\n') ? '' : '\n';
  const insert = `${lead}${selector} {\n  \n}${tail}`;
  return { value: before + insert + after, caret: at + lead.length + selector.length + 5, insert, at };
}

const BLOCK = '.sqs-block[id^="block-"]';
const KIND = { html: 'Text', horizontalrule: 'Line', 'socialaccountlinks-v2': 'Social Links', 'page-link': 'Content Link' };
const kindOf = (el) => {
  const c = [...el.classList].map((n) => /^sqs-block-(.+)$/.exec(n)?.[1]).find((n) => n && n !== 'website-component' && n !== 'content');
  return KIND[c] || (c ? c.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') : 'Block');
};
// A section's name as the canvas shows it: the footer, its first heading's first words, else its place on the page.
const sectionLabel = (sec) => {
  if (sec.closest('#footer-sections')) return 'the footer';
  const words = sec.querySelector('h1, h2, h3, h4')?.textContent.replace(/\s+/g, ' ').trim();
  if (words) return words.split(' ').slice(0, 5).join(' ');
  return `Section ${[...sec.ownerDocument.querySelectorAll('section[data-section-id]')].indexOf(sec) + 1}`;
};
const blockLabel = (el, sec) => {
  const kind = kindOf(el);
  const n = sec ? [...sec.querySelectorAll(BLOCK)].filter((b) => kindOf(b) === kind).indexOf(el) + 1 : 0;
  return `${kind}${n ? ` ${n}` : ''}${sec ? ` in ${sectionLabel(sec)}` : ''}`;
};

// root: the Site Styles panel, which holds the button and the box and is drawn again often; frame: the canvas iframe.
export function bindCssPick(root, frame) {
  const host = root.ownerDocument;
  let on = null; // while picking: { box, caret, ring, off }
  const target = (d, x, y, alt) => {
    for (const el of d.elementsFromPoint(x, y)) {
      const sec = el.closest('section[data-section-id]'), b = alt ? null : el.closest(BLOCK);
      if (b) return { el: b, sel: blockSelector(b.id.slice(6)), name: blockLabel(b, sec) };
      if (alt && sec) return { el: sec, sel: sectionSelector(sec.dataset.sectionId), name: sectionLabel(sec) };
    }
    return null;
  };
  const ringOn = (t) => {
    if (!t) { on.ring.hidden = true; return; }
    const f = frame.getBoundingClientRect(), r = t.el.getBoundingClientRect();
    Object.assign(on.ring.style, { left: `${f.left + r.left}px`, top: `${f.top + r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    on.ring.firstChild.textContent = t.name;
    on.ring.hidden = false;
  };
  const end = () => {
    if (!on) return;
    on.off(); on.ring.remove(); on = null;
    root.querySelector('[data-ss-css-pick]')?.setAttribute('aria-pressed', 'false');
  };
  // Into the box as typing goes, so the box's own undo takes it back; input tells the editor as a key would.
  const write = (sel) => {
    const box = root.querySelector('[data-ss-css]');
    if (!box) return;
    unfoldAll(box);
    const r = ruleAt(box.value, box === on.box ? box.selectionStart : on.caret, sel); // a box drawn again lost its caret
    box.focus(); box.setSelectionRange(r.at, r.at);
    if (!host.execCommand?.('insertText', false, r.insert)) { box.setRangeText(r.insert, r.at, r.at, 'end'); box.dispatchEvent(new Event('input', { bubbles: true })); }
    box.setSelectionRange(r.caret, r.caret);
  };
  const start = () => {
    const win = frame.contentWindow, d = frame.contentDocument, box = root.querySelector('[data-ss-css]');
    if (!win || !d || !box) return;
    unfoldAll(box);
    const ring = host.createElement('div');
    ring.className = 'ss-css-pick-ring'; ring.hidden = true; ring.setAttribute('aria-live', 'polite');
    ring.style.cssText = 'position:fixed;z-index:2147483646;pointer-events:none;box-sizing:border-box;border:2px solid #1a73e8;border-radius:2px';
    ring.innerHTML = '<span style="position:absolute;left:-2px;bottom:100%;padding:2px 6px;background:#1a73e8;color:#fff;font:12px/1.4 system-ui,sans-serif;white-space:nowrap"></span>';
    host.body.append(ring);
    const move = (e) => ringOn(target(d, e.clientX, e.clientY, e.altKey));
    const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
    const press = (e) => {
      stop(e);
      if (e.button) return;
      const t = target(d, e.clientX, e.clientY, e.altKey);
      if (!t) return;
      write(t.sel); end();
    };
    const key = (e) => { if (e.key === 'Escape') { stop(e); end(); } };
    const hide = () => { ring.hidden = true; };
    const quiet = ['mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'contextmenu'];
    win.addEventListener('pointermove', move, true);
    win.addEventListener('pointerdown', press, true);
    for (const t of quiet) win.addEventListener(t, stop, true);
    win.addEventListener('keydown', key, true);
    win.addEventListener('scroll', hide, true);
    host.defaultView.addEventListener('keydown', key, true);
    frame.addEventListener('load', end);
    on = { box, caret: box.selectionStart, ring, off: () => {
      win.removeEventListener('pointermove', move, true);
      win.removeEventListener('pointerdown', press, true);
      for (const t of quiet) win.removeEventListener(t, stop, true);
      win.removeEventListener('keydown', key, true);
      win.removeEventListener('scroll', hide, true);
      host.defaultView.removeEventListener('keydown', key, true);
      frame.removeEventListener('load', end);
    } };
    root.querySelector('[data-ss-css-pick]')?.setAttribute('aria-pressed', 'true');
  };
  // The box keeps the focus through a press on the button, so the panel is not drawn again under it.
  root.addEventListener('mousedown', (e) => { if (e.target.closest?.('[data-ss-css-pick]')) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-ss-css-pick]')) return;
    if (on) end(); else start();
  });
}
