// Site Styles > Custom CSS > Pick a block (ours): a press puts the canvas in picking mode. Pointing at a block rings it
// and names it ('Image 2 in About'); a press writes '#block-<id> {\n  \n}' at the box's caret, with the caret between the
// braces, and the picking ends. Alt held: the section's selector instead. Escape ends it with nothing written. The id is
// the one the published page and the export carry (render.js writes it), so a stack's child or a footer block gives its
// own. Writing goes into the box as typing does, so it is the box's own undo step; nothing on the canvas changes.

export const blockSelector = (id) => `#block-${id}`;
export const sectionSelector = (id) => `section[data-section-id="${id}"]`;

// text with an empty rule for selector written at caret, on its own lines: { value, caret } with the caret on the rule's
// empty line, after its indent.
export function ruleAt(text, caret, selector) {
  const s = String(text || ''), at = Math.max(0, Math.min(s.length, caret ?? s.length));
  const before = at > 0 && s[at - 1] !== '\n' ? '\n' : '', after = at < s.length && s[at] !== '\n' ? '\n' : '';
  const open = `${before}${selector} {\n  `;
  return { value: `${s.slice(0, at)}${open}\n}${after}${s.slice(at)}`, caret: at + open.length };
}

const KIND = { html: 'Text', 'website-component': 'Block', socialaccountlinks: 'Social Links', 'socialaccountlinks-v2': 'Social Links' };
const kindOf = (el) => {
  const m = [...el.classList].map((c) => /^sqs-block-([a-z0-9-]+)$/.exec(c)?.[1]).filter((k) => k && k !== 'content' && k !== 'website-component');
  const k = m[m.length - 1] || 'website-component';
  return KIND[k] || k.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
};
const BLOCK = '.sqs-block[id^="block-"]';

// root: the Site Styles panel (its [data-css-pick] button and [data-ss-css] box); frame: the canvas iframe.
// sectionName(sid): the section's name as the editor shows it.
export function bindCssPick(root, frame, { sectionName = () => '' } = {}) {
  const top = root.ownerDocument, topWin = top.defaultView;
  let on = null; // { win, caret, ring }

  const hit = (e) => {
    const sec = e.target.closest?.('section[data-section-id]');
    if (!sec) return null;
    const sid = sec.dataset.sectionId, secName = sectionName(sid) || 'the section';
    if (e.altKey) return { el: sec, selector: sectionSelector(sid), name: secName };
    const el = e.target.closest(BLOCK);
    if (!el || !sec.contains(el)) return null;
    const kind = kindOf(el), same = [...sec.querySelectorAll(BLOCK)].filter((x) => kindOf(x) === kind);
    return { el, selector: blockSelector(el.id.slice(6)), name: `${kind} ${same.indexOf(el) + 1} in ${secName}` };
  };
  const ring = (h) => {
    if (!on) return;
    if (!h) { on.ring.hidden = true; return; }
    const f = frame.getBoundingClientRect(), sx = frame.clientWidth ? f.width / frame.clientWidth : 1, sy = frame.clientHeight ? f.height / frame.clientHeight : 1;
    const q = h.el.getBoundingClientRect(), x = f.left + frame.clientLeft + q.left * sx, y = f.top + frame.clientTop + q.top * sy;
    on.ring.style.cssText = `left:${x}px;top:${y}px;width:${q.width * sx}px;height:${q.height * sy}px`;
    on.ring.firstChild.textContent = h.name;
    on.ring.hidden = false;
  };
  const swallow = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const onMove = (e) => ring(hit(e));
  const onPress = (e) => swallow(e);
  const onClick = (e) => {
    swallow(e);
    const h = hit(e), caret = on.caret;
    stop();
    if (h) write(h.selector, caret);
  };
  const onKey = (e) => { if (e.key === 'Escape') { swallow(e); stop(); } };
  const PRESS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'contextmenu'];

  function write(selector, caret) {
    const box = root.querySelector('[data-ss-css]');
    if (!box || root.hidden) return;
    box.focus();
    const at = Math.min(caret, box.value.length), { value, caret: to } = ruleAt(box.value, at, selector);
    const text = value.slice(at, at + value.length - box.value.length);
    box.setSelectionRange(at, at);
    // As typing does: the browser's own insert keeps the box's undo; where it cannot, the same text and an input event.
    if (!top.execCommand?.('insertText', false, text)) { box.setRangeText(text, at, at, 'end'); box.dispatchEvent(new Event('input', { bubbles: true })); }
    box.setSelectionRange(to, to);
  }
  function stop() {
    if (!on) return;
    const { win } = on;
    win?.removeEventListener('pointermove', onMove, true);
    win?.removeEventListener('click', onClick, true);
    for (const t of PRESS) win?.removeEventListener(t, onPress, true);
    for (const w of [win, topWin]) w?.removeEventListener('keydown', onKey, true);
    on.ring.remove();
    on = null;
    for (const b of root.querySelectorAll('[data-css-pick]')) b.setAttribute('aria-pressed', 'false');
  }
  function start(btn) {
    const win = frame.contentWindow, box = root.querySelector('[data-ss-css]');
    if (!win || !box) return;
    const ringEl = top.createElement('div');
    ringEl.className = 'css-pick-ring';
    ringEl.hidden = true;
    ringEl.setAttribute('aria-hidden', 'true');
    ringEl.append(top.createElement('span'));
    top.body.append(ringEl);
    on = { win, caret: box.selectionEnd ?? box.value.length, ring: ringEl };
    win.addEventListener('pointermove', onMove, true);
    win.addEventListener('click', onClick, true);
    for (const t of PRESS) win.addEventListener(t, onPress, true);
    for (const w of [win, topWin]) w.addEventListener('keydown', onKey, true);
    btn.setAttribute('aria-pressed', 'true');
  }
  root.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-css-pick]');
    if (!btn) return;
    if (on) stop(); else start(btn);
  });
  return { stop, picking: () => !!on };
}
