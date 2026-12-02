// Site Styles > Custom CSS's Pick a block (ours): a press on the button puts the canvas in picking mode. Pointing at a
// block rings it and names it ('Image 2 in About'); a press writes '#block-<id> {\n  \n}' at the box's caret, the caret
// between the braces, and the picking ends. Alt rings and writes the section ('section[data-section-id="<id>"]');
// Escape ends it with nothing written. The id is the one the published page and the export carry (render.js), so a
// block in a stack or in the footer gives its own. The rule goes into the box as typing does: the box's undo step.
import { unfoldAll } from './code-fold.js';
import { firstWords } from './page-sections.js';

export const blockSelector = (id) => `#block-${id}`;
export const sectionSelector = (id) => `section[data-section-id="${id}"]`;

// The text with an empty rule for the selector at the caret, on lines of its own: { value, caret, at, insert }, the
// caret on the rule's empty line; at and insert are what was written where.
export function ruleAt(text = '', caret = text.length, selector = '') {
  const at = Math.max(0, Math.min(Number.isFinite(caret) ? caret : text.length, text.length));
  const before = text.slice(0, at), after = text.slice(at);
  const lead = before && !before.endsWith('\n') ? '\n' : '', tail = after && !after.startsWith('\n') ? '\n' : '';
  const head = `${lead}${selector} {\n  `, insert = `${head}\n}${tail}`;
  return { value: before + insert + after, caret: at + head.length, at, insert };
}

// The kinds a block's sqs-block-<kind> class names; a class not here reads as its own word.
const KINDS = { html: 'Text', image: 'Image', button: 'Button', shape: 'Shape', stack: 'Stack', video: 'Video', form: 'Form', accordion: 'Accordion', scrolling: 'Scrolling', horizontalrule: 'Line', map: 'Map', code: 'Code', markdown: 'Markdown', embed: 'Embed', 'socialaccountlinks-v2': 'Social Links', audio: 'Audio', quote: 'Quote', chart: 'Chart' };
const NOT_KIND = /^(content|website-component|alignment-wrapper|button-element|button-container|video-placeholder|image-link)/;
function kindOf(el) {
  for (const c of el.classList) {
    const m = /^sqs-block-(.+)$/.exec(c);
    if (m && !NOT_KIND.test(m[1])) return KINDS[m[1]] || m[1][0].toUpperCase() + m[1].slice(1).replace(/-/g, ' ');
  }
  return 'Block';
}
const BLOCK = '.sqs-block[id^="block-"]', SECTION = 'section[data-section-id]';

// bindCssPick(root, frame, getModel): root holds the button ([data-css-pick]) and the box ([data-ss-css]); frame is the canvas.
export function bindCssPick(root, frame, getModel = () => null) {
  let picking = false, ring = null;
  const win = () => frame?.contentWindow || null;
  const box = () => root.querySelector('[data-ss-css]');
  const sectionName = (sid) => {
    const m = getModel() || {}, s = [...(m.sections || []), ...(m.footer || [])].find((x) => x.id === sid);
    return s ? firstWords(s) : '';
  };
  // What a point picks: { el, selector, name }, or null off a block (or off a section with Alt).
  function target(e) {
    const t = e.target?.closest ? e.target : e.target?.parentElement;
    const sec = t?.closest?.(SECTION);
    if (e.altKey) return sec ? { el: sec, selector: sectionSelector(sec.dataset.sectionId), name: sectionName(sec.dataset.sectionId) || 'Section' } : null;
    const el = t?.closest?.(BLOCK);
    if (!el) return null;
    const kind = kindOf(el), same = sec ? [...sec.querySelectorAll(BLOCK)].filter((b) => kindOf(b) === kind) : [el];
    const where = sec && sectionName(sec.dataset.sectionId);
    return { el, selector: blockSelector(el.id.slice(6)), name: `${kind} ${same.indexOf(el) + 1}${where ? ` in ${where}` : ''}` };
  }
  function hideRing() { if (ring) ring.hidden = true; }
  function showRing(p) {
    if (!p) { hideRing(); return; }
    if (!ring) {
      ring = document.createElement('div');
      ring.className = 'css-pick-ring';
      ring.setAttribute('aria-hidden', 'true');
      ring.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;box-sizing:border-box;border:2px solid #1a73e8;border-radius:2px';
      ring.innerHTML = '<span style="position:absolute;left:-2px;bottom:100%;padding:2px 6px;background:#1a73e8;color:#fff;font:500 12px/16px sans-serif;white-space:nowrap;border-radius:2px 2px 0 0"></span>';
      document.body.appendChild(ring);
    }
    const f = frame.getBoundingClientRect(), k = frame.clientWidth ? f.width / (frame.offsetWidth || f.width) : 1, r = p.el.getBoundingClientRect();
    const x = f.left + frame.clientLeft + r.left * k, y = f.top + frame.clientTop + r.top * k;
    Object.assign(ring.style, { left: `${x}px`, top: `${y}px`, width: `${r.width * k}px`, height: `${r.height * k}px` });
    ring.firstChild.textContent = p.name;
    ring.firstChild.style.top = y < f.top + 20 ? '0' : '';
    ring.firstChild.style.bottom = y < f.top + 20 ? '' : '100%';
    ring.hidden = false;
  }
  function setPicking(on) {
    picking = on;
    root.querySelector('[data-css-pick]')?.setAttribute('aria-pressed', String(on));
    if (on) bindWin(); else hideRing();
  }
  function write(selector) {
    const b = box();
    if (!b) return;
    unfoldAll(b);
    const { caret, at, insert } = ruleAt(b.value, b.selectionStart ?? b.value.length, selector);
    b.focus();
    b.setSelectionRange(at, at);
    // As typed: the browser's own undo holds it and the box's input listeners (custom-css, css-lint) follow it.
    if (!document.execCommand?.('insertText', false, insert)) {
      b.setRangeText(insert, at, at, 'end');
      b.dispatchEvent(new Event('input', { bubbles: true }));
    }
    b.setSelectionRange(caret, caret);
  }
  const live = () => picking && (box() || (setPicking(false), false));
  const swallow = (e) => { if (!live()) return; e.preventDefault(); e.stopImmediatePropagation(); };
  let last = null; // the element last pointed at, so Alt down or up rings the block or its section without a move
  function onMove(e) { if (!live()) return; last = e.target; showRing(target(e)); }
  function onClick(e) {
    if (!live()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const p = target(e);
    if (!p) return;
    setPicking(false);
    write(p.selector);
  }
  function onKey(e) {
    if (!picking) return;
    if (e.key === 'Escape' && e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); setPicking(false); return; }
    if (e.key === 'Alt' && last) showRing(target({ target: last, altKey: e.type === 'keydown' }));
  }
  const bound = new WeakSet(); // by document: the frame's window object outlives a reload, its listeners do not
  function bindWin() {
    const w = win(), d = w?.document;
    if (!d || bound.has(d)) return;
    bound.add(d);
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'contextmenu']) w.addEventListener(t, swallow, true);
    w.addEventListener('click', onClick, true);
    w.addEventListener('pointermove', onMove, true);
    w.addEventListener('keydown', onKey, true);
    w.addEventListener('keyup', onKey, true);
    w.addEventListener('scroll', hideRing, true);
  }
  frame?.addEventListener('load', () => { if (picking) bindWin(); });
  addEventListener('keydown', onKey, true); // the window's own capture runs before the editor's Escape handlers
  addEventListener('keyup', onKey, true);
  // The button keeps the box's caret: a mouse press on it does not take the focus.
  root.addEventListener('mousedown', (e) => { if (e.target.closest?.('[data-css-pick]')) e.preventDefault(); });
  root.addEventListener('click', (e) => { if (e.target.closest?.('[data-css-pick]')) setPicking(!picking); });
}
