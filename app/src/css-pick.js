// Site Styles > Custom CSS's Pick a block (ours): the button over the box puts the canvas in picking mode. Pointing at a
// block rings it and names it ('Image 2 in About'); a press writes '#block-<id> {\n  \n}' at the box's caret with the
// caret between the braces, and the picking ends. Alt rings and writes the section ('section[data-section-id="<id>"]').
// Escape ends it with nothing written. The id is the one render.js gives the canvas, the published page and the export,
// so the rule reaches them; a block in a stack or in the footer gives its own. The text goes in as typing does, so it is
// the box's own undo step and the editor's input wiring saves it; the canvas only shows the ring while picking.
import { unfoldAll } from './code-fold.js';

export const blockSelector = (id) => `#block-${id}`;
export const sectionSelector = (id) => `section[data-section-id="${id}"]`;

// The text with an empty rule for the selector at the caret, on a line of its own, and the caret on its empty line.
export function ruleAt(text = '', caret = text.length, selector = '') {
  const at = Math.max(0, Math.min(caret, text.length));
  const before = text.slice(0, at), after = text.slice(at);
  const lead = before && !before.endsWith('\n') ? '\n' : '';
  const head = `${lead}${selector} {\n  `, insert = `${head}\n}${after && !after.startsWith('\n') ? '\n' : ''}`;
  return { value: before + insert + after, caret: at + head.length, at, insert };
}

const TYPE_NAMES = { html: 'Text', horizontalrule: 'Line', 'socialaccountlinks-v2': 'Social links', scrolling: 'Marquee' };
const typeOf = (el) => {
  const c = [...el.classList].find((k) => /^sqs-block-./.test(k) && k !== 'sqs-block-website-component' && k !== 'sqs-block-content');
  const t = c ? c.slice(10) : 'block';
  return TYPE_NAMES[t] || t.charAt(0).toUpperCase() + t.slice(1).replace(/-/g, ' ');
};
const sectionLabel = (sec) => {
  if (!sec) return 'the page';
  if (sec.closest('footer')) return 'the footer';
  const h = sec.querySelector('h1,h2,h3,h4')?.textContent.replace(/\s+/g, ' ').trim();
  if (h) return h.split(' ').slice(0, 4).join(' ');
  const all = [...sec.ownerDocument.querySelectorAll('section[data-section-id]')];
  return `Section ${all.indexOf(sec) + 1}`;
};
// 'Image 2 in About': the block's kind, its place among that kind in its section, and the section's first words.
export function pickName(el, whole) {
  const sec = el.closest('section[data-section-id]');
  if (whole) return sectionLabel(sec).replace(/^the /, 'The ');
  const kind = typeOf(el), same = [...(sec || el.ownerDocument).querySelectorAll('.sqs-block[id^="block-"]')].filter((b) => typeOf(b) === kind);
  return `${kind}${same.length > 1 ? ` ${same.indexOf(el) + 1}` : ''} in ${sectionLabel(sec)}`;
}

// The panel holds the button ([data-ss-css-pick]) and the box ([data-ss-css]); frame is the canvas iframe.
export function bindCssPick(root, frame) {
  let on = null;
  const button = () => root.querySelector('[data-ss-css-pick]');
  const targetOf = (e, whole) => {
    const t = e.target?.nodeType === 1 ? e.target : e.target?.parentElement;
    return whole ? t?.closest?.('section[data-section-id]') : t?.closest?.('.sqs-block[id^="block-"]');
  };
  function ring(el, whole) {
    const r = on.ring;
    if (!el) { r.style.display = 'none'; return; }
    const b = el.getBoundingClientRect();
    Object.assign(r.style, { display: 'block', left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
    r.firstChild.textContent = pickName(el, whole);
  }
  function end() {
    if (!on) return;
    const { win, handlers } = on;
    for (const [type, fn] of handlers) win.removeEventListener(type, fn, true);
    frame.removeEventListener('load', end);
    on.ring.remove();
    on = null;
    button()?.setAttribute('aria-pressed', 'false');
  }
  function write(selector) {
    const box = root.querySelector('[data-ss-css]');
    if (!box) return;
    unfoldAll(box);
    const r = ruleAt(box.value, box.selectionStart ?? box.value.length, selector);
    box.focus();
    box.setSelectionRange(r.at, r.at);
    // Typing's path: the browser keeps it as one undo step in the box and sends the input event the editor listens to.
    if (!box.ownerDocument.execCommand?.('insertText', false, r.insert) || box.value !== r.value) {
      box.value = r.value;
      box.dispatchEvent(new Event('input', { bubbles: true }));
    }
    box.setSelectionRange(r.caret, r.caret);
  }
  function start() {
    const win = frame?.contentWindow, doc = frame?.contentDocument;
    if (!win || !doc?.body) return;
    const ringEl = doc.createElement('div');
    ringEl.setAttribute('data-fe-css-pick', '');
    ringEl.style.cssText = 'position:fixed;display:none;pointer-events:none;z-index:2147483647;box-sizing:border-box;outline:2px solid #2f6fed;outline-offset:-2px;background:rgba(47,111,237,.08)';
    ringEl.innerHTML = '<span style="position:absolute;left:0;top:0;transform:translateY(-100%);background:#2f6fed;color:#fff;font:500 12px/20px sans-serif;padding:0 6px;white-space:nowrap"></span>';
    doc.body.append(ringEl);
    const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
    const handlers = new Map([
      ['pointermove', (e) => ring(targetOf(e, e.altKey), e.altKey)],
      ['pointerdown', stop], ['mousedown', stop], ['mouseup', stop], ['pointerup', stop], ['dblclick', stop],
      ['click', (e) => {
        stop(e);
        const whole = e.altKey, el = targetOf(e, whole);
        if (!el) return;
        const id = whole ? el.getAttribute('data-section-id') : el.id.slice(6);
        end();
        write(whole ? sectionSelector(id) : blockSelector(id));
      }],
      ['keydown', (e) => { if (e.key === 'Escape') { stop(e); end(); } }],
    ]);
    on = { win, ring: ringEl, handlers };
    for (const [type, fn] of handlers) win.addEventListener(type, fn, true);
    frame.addEventListener('load', end);
    button()?.setAttribute('aria-pressed', 'true');
  }
  root.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-ss-css-pick]')) return;
    if (on) end(); else start();
  });
  // Escape in the editor itself ends the picking too, before anything else takes it.
  document.addEventListener('keydown', (e) => { if (on && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } }, true);
  return { end, picking: () => !!on };
}
