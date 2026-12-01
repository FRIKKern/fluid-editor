// Site Styles > Custom CSS (ours): Pick a block. A press on the button puts the canvas in picking mode: the block under
// the pointer is ringed and named ('Image 2 in About'); a press writes its rule, '#block-<id> {\n  \n}', at the box's
// caret with the caret between the braces, and the picking ends. Alt+press writes its section's rule instead; Escape
// ends it with nothing written. The id is the one the canvas, the published page and the export all carry (a block in a
// stack and a footer block too), so the rule reaches them. The text goes in as typing does: the box's own undo step.
import { fullOf, unfoldAll } from './code-fold.js';

export const blockSelector = (id) => `#block-${id}`;
export const sectionSelector = (id) => `section[data-section-id="${id}"]`;

// The text with the rule written at the caret, on lines of its own, and the caret on the rule's empty line.
export function ruleAt(text, caret, selector) {
  const s = String(text || ''), at = Math.max(0, Math.min(Number.isFinite(caret) ? caret : s.length, s.length));
  const head = s.slice(0, at), tail = s.slice(at);
  const lead = head && !head.endsWith('\n') ? '\n' : '', open = `${lead}${selector} {\n  `;
  const rule = `${open}\n}${tail && !tail.startsWith('\n') ? '\n' : ''}`;
  return { value: head + rule + tail, caret: at + open.length };
}

const KINDS = { html: 'Text', button: 'Button', shape: 'Shape', image: 'Image', video: 'Video', form: 'Form', accordion: 'Accordion', map: 'Map', code: 'Code', markdown: 'Markdown', embed: 'Embed', socialaccountlinks: 'Social Links', 'socialaccountlinks-v2': 'Social Links', stack: 'Stack', audio: 'Audio', quote: 'Quote', line: 'Line', spacer: 'Spacer' };
const kindOf = (el) => {
  const m = [...el.classList].map((c) => /^sqs-block-(.+)$/.exec(c)?.[1]).filter((k) => k && k !== 'content' && k !== 'website-component');
  const k = m.find((x) => KINDS[x]) || m[0];
  return KINDS[k] || (k ? k[0].toUpperCase() + k.slice(1).replace(/-/g, ' ') : 'Block');
};
const blockOf = (t) => t?.closest?.('.sqs-block[id^="block-"]') || null;
const sectionOf = (t) => t?.closest?.('section[data-section-id]') || null;

// bindCssPick(root, frame, { sectionName }): root holds the button ([data-css-pick]) and the box ([data-ss-css]);
// frame is the canvas iframe; sectionName(id) gives a section's name (else 'Section n', counted on the canvas).
export function bindCssPick(root, frame, { sectionName } = {}) {
  let on = null;
  const nameOf = (sec, el) => {
    const d = sec.ownerDocument, all = [...d.querySelectorAll('section[data-section-id]')];
    const sName = sectionName?.(sec.dataset.sectionId) || `Section ${all.indexOf(sec) + 1}`;
    if (!el) return sName;
    const kind = kindOf(el), same = [...sec.querySelectorAll('.sqs-block[id^="block-"]')].filter((b) => kindOf(b) === kind);
    return `${kind}${same.length > 1 ? ` ${same.indexOf(el) + 1}` : ''} in ${sName}`;
  };
  const end = () => {
    if (!on) return;
    const { d, ring, caret } = on; on = null;
    ring.remove();
    d.removeEventListener('pointermove', move, true);
    d.removeEventListener('pointerdown', stop, true); d.removeEventListener('mousedown', stop, true);
    d.removeEventListener('click', press, true);
    d.removeEventListener('keydown', key, true); document.removeEventListener('keydown', key, true);
    frame.removeEventListener('load', end);
    root.querySelector('[data-css-pick]')?.setAttribute('aria-pressed', 'false');
    return caret;
  };
  const target = (e) => {
    const sec = sectionOf(e.target);
    if (!sec) return null;
    const el = e.altKey ? null : blockOf(e.target);
    return { sec, el, box: el || sec };
  };
  function move(e) {
    const t = target(e), { ring } = on;
    if (!t) { ring.hidden = true; return; }
    const r = t.box.getBoundingClientRect();
    Object.assign(ring.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    ring.firstChild.textContent = nameOf(t.sec, t.el);
    ring.hidden = false;
  }
  function stop(e) { e.preventDefault(); e.stopPropagation(); }
  function press(e) {
    stop(e);
    const t = target(e);
    if (!t) return;
    const sel = t.el ? blockSelector(t.el.id.slice('block-'.length)) : sectionSelector(t.sec.dataset.sectionId);
    write(sel, end());
  }
  function key(e) { if (e.key === 'Escape') { stop(e); end(); } }
  function write(sel, caret) {
    const box = root.querySelector('[data-ss-css]');
    if (!box) return;
    unfoldAll(box);
    const text = fullOf(box), at = Math.min(caret ?? text.length, text.length), { value, caret: to } = ruleAt(text, at, sel);
    const insert = value.slice(at, at + value.length - text.length);
    box.focus(); box.setSelectionRange(at, at);
    // As typing does: the box's own undo step; a browser without insertText gets the text and the input it would send.
    if (!document.execCommand?.('insertText', false, insert) || fullOf(box) !== value) {
      box.value = value; box.dispatchEvent(new Event('input', { bubbles: true }));
    }
    box.setSelectionRange(to, to);
  }
  function start() {
    const d = frame?.contentDocument, box = root.querySelector('[data-ss-css]');
    if (!d?.body || !box) return;
    unfoldAll(box);
    const ring = d.createElement('div');
    ring.className = 'fe-css-pick-ring'; ring.hidden = true; ring.setAttribute('aria-hidden', 'true');
    ring.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;outline:2px solid #1d6ef2;outline-offset:-2px;background:rgba(29,110,242,.08)';
    const tag = d.createElement('span');
    tag.style.cssText = 'position:absolute;left:0;top:0;transform:translateY(-100%);background:#1d6ef2;color:#fff;font:12px/20px system-ui,sans-serif;padding:0 6px;white-space:nowrap';
    ring.append(tag); d.body.append(ring);
    on = { d, ring, caret: box.selectionStart };
    d.addEventListener('pointermove', move, true);
    d.addEventListener('pointerdown', stop, true); d.addEventListener('mousedown', stop, true);
    d.addEventListener('click', press, true);
    d.addEventListener('keydown', key, true); document.addEventListener('keydown', key, true);
    frame.addEventListener('load', end);
    root.querySelector('[data-css-pick]')?.setAttribute('aria-pressed', 'true');
  }
  // The box keeps its caret (and the focus) through a press on the button.
  root.addEventListener('mousedown', (e) => { if (e.target.closest?.('[data-css-pick]')) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-css-pick]')) return;
    if (on) end(); else start();
  });
}
