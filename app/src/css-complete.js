// Site Styles > Custom CSS's completion list (ours, not read on the oracle): letters typed where a property goes (after {
// or ; in a rule) open a list under the caret of the properties that start with or hold them, the closest first; after a
// property's colon it offers that property's values. ArrowUp and ArrowDown move, Tab or Enter or a press puts the pick in
// (a property gets ': ' after it), Escape or a letter that matches nothing shuts it. Never in a comment or a string. A
// pick goes in through the box's own insertText, so it is one undo step with the typing around it.

const PROPS = `display position top right bottom left z-index float clear visibility overflow overflow-x overflow-y
box-sizing width height min-width min-height max-width max-height aspect-ratio margin margin-top margin-right margin-bottom
margin-left padding padding-top padding-right padding-bottom padding-left gap row-gap column-gap color background
background-color background-image background-size background-position background-repeat background-attachment
background-clip backdrop-filter backface-visibility border border-top border-right border-bottom border-left border-width
border-style border-color border-radius border-collapse outline outline-offset box-shadow opacity filter mix-blend-mode
font font-family font-size font-weight font-style font-variant line-height letter-spacing word-spacing text-align
text-decoration text-transform text-indent text-shadow text-overflow white-space word-break overflow-wrap vertical-align
list-style list-style-type flex flex-direction flex-wrap flex-flow flex-grow flex-shrink flex-basis order justify-content
justify-items justify-self align-items align-content align-self place-items place-content grid grid-template-columns
grid-template-rows grid-template-areas grid-column grid-row grid-area grid-auto-flow object-fit object-position transform
transform-origin transition transition-property transition-duration transition-timing-function transition-delay animation
animation-name animation-duration animation-timing-function animation-delay animation-iteration-count animation-direction
animation-fill-mode cursor pointer-events user-select content quotes resize isolation clip-path scroll-behavior inset
columns column-count fill stroke caret-color accent-color will-change`.split(/\s+/);

const BOX = 'none hidden solid dashed dotted double groove ridge inset outset';
const EASE = 'ease ease-in ease-out ease-in-out linear step-start step-end';
const VALUES = {
  display: 'block inline inline-block flex inline-flex grid inline-grid none contents table list-item',
  position: 'static relative absolute fixed sticky', float: 'left right none', clear: 'left right both none',
  visibility: 'visible hidden collapse', overflow: 'visible hidden scroll auto clip', 'box-sizing': 'border-box content-box',
  'text-align': 'left right center justify start end', 'text-transform': 'none uppercase lowercase capitalize',
  'text-decoration': 'none underline overline line-through', 'text-overflow': 'clip ellipsis',
  'font-weight': 'normal bold lighter bolder 100 200 300 400 500 600 700 800 900', 'font-style': 'normal italic oblique',
  'white-space': 'normal nowrap pre pre-wrap pre-line break-spaces', 'word-break': 'normal break-all keep-all break-word',
  'vertical-align': 'baseline top middle bottom text-top text-bottom sub super',
  'list-style-type': 'none disc circle square decimal', 'flex-direction': 'row row-reverse column column-reverse',
  'flex-wrap': 'nowrap wrap wrap-reverse', 'justify-content': 'flex-start flex-end center space-between space-around space-evenly start end',
  'align-items': 'stretch flex-start flex-end center baseline start end', 'object-fit': 'fill contain cover none scale-down',
  'background-repeat': 'repeat no-repeat repeat-x repeat-y space round', 'background-size': 'auto cover contain',
  'background-position': 'center top bottom left right', 'background-attachment': 'scroll fixed local',
  cursor: 'auto default pointer text move grab grabbing not-allowed wait help crosshair', 'pointer-events': 'auto none',
  'user-select': 'auto none text all', resize: 'none both horizontal vertical', 'border-collapse': 'collapse separate',
  'border-style': BOX, border: BOX, 'border-top': BOX, 'border-right': BOX, 'border-bottom': BOX, 'border-left': BOX, outline: BOX,
  'mix-blend-mode': 'normal multiply screen overlay darken lighten difference', isolation: 'auto isolate',
  'scroll-behavior': 'auto smooth', 'grid-auto-flow': 'row column dense', 'backface-visibility': 'visible hidden',
  'transition-timing-function': EASE, 'animation-timing-function': EASE, 'animation-direction': 'normal reverse alternate alternate-reverse',
  'animation-fill-mode': 'none forwards backwards both', 'animation-iteration-count': 'infinite',
};
for (const k of ['overflow-x', 'overflow-y']) VALUES[k] = VALUES.overflow;
for (const k of ['align-content', 'align-self', 'justify-items', 'justify-self']) VALUES[k] = VALUES['align-items'];
const COLOURED = /(^|-)(color|background|border|outline|fill|stroke|shadow)$/;
const COLOURS = 'currentColor transparent black white red green blue gray orange yellow purple pink';
const GLOBAL = 'inherit initial unset revert';
// Rules whose block holds what its parent holds (as css-lint.js reads them).
const GROUP = /^@(?:-[a-z]+-)?(?:media|supports|container|layer|document|scope|starting-style|keyframes)\b/i;
// A text with each /* … */ comment as one space, in one pass: /\/\*[\s\S]*?\*\//g, which from every /* with no */ after it
// read to the end (50,000 [x="/*"] before a { took about 2 s). A /* with no */ after it ends the reading, as no later
// one has a */ either. Anything not a string is handed to the regex as before, under the name its error message gives
// (text.slice(...).replace is not a function).
// A fresh regex each time, as before, so a replace that reads or moves its lastIndex sees what it saw.
const uncomment = (s) => {
  if (typeof s !== 'string') { const text = { slice: () => s }; return text.slice().replace(/\/\*[\s\S]*?\*\//g, ' '); }
  let out = '', from = 0;
  for (let i = s.indexOf('/*'); i >= 0; i = s.indexOf('/*', from)) {
    const e = s.indexOf('*/', i + 2);
    if (e < 0) break;
    out += `${s.slice(from, i)} `;
    from = e + 2;
  }
  return from ? out + s.slice(from) : s;
};
// A rule's head before its {, comments dropped and trimmed; anything not a string is trimmed under the name as before
// (text.slice(...).replace(...).trim is not a function).
const headOf = (s) => {
  if (typeof s !== 'string') { const text = { slice: () => s }; return text.slice().replace(/\/\*[\s\S]*?\*\//g, ' ').trim(); }
  return uncomment(s).trim();
};
// The letters, digits, _ and - that end a text, read back from its end: /[\w-]*$/, which from every such letter read to
// the end of its run (a word of 80,000 letters before a space took about 2.5 s). Anything not a string is made one first
// as exec made it (an object by its toString, a Symbol a TypeError), and read the same way.
const isWord = (c) => (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 || c === 45;
const trailingWord = (s) => {
  if (typeof s !== 'string') s = `${s}`;
  let i = s.length;
  while (i > 0 && isWord(s.charCodeAt(i - 1))) i--;
  return s.slice(i);
};

// Where the caret is: { kind: 'property', typed } where a property goes, { kind: 'value', property, typed } after a
// property's colon, or null (in a comment or a string, outside a rule's block, or anywhere else).
export function cssContext(text = '', at = text.length) {
  const stack = [];
  const holds = () => stack.at(-1) ?? false;
  let seg = 0;
  for (let i = 0; i < at; i++) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2);
      if (e < 0 || e + 2 > at) return null;
      i = e + 1;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < at && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      if (j >= at) return null;
      i = j;
    } else if (c === '{') { stack.push(GROUP.test(headOf(text.slice(seg, i))) ? holds() : true); seg = i + 1; }
    else if (c === '}') { stack.pop(); seg = i + 1; }
    else if (c === ';') seg = i + 1;
  }
  if (!holds()) return null;
  const s = uncomment(text.slice(seg, at)), typed = trailingWord(s), head = s.slice(0, s.length - typed.length);
  if (!head.trim()) return { kind: 'property', typed };
  const m = /^\s*(-{0,2}[a-z][\w-]*)\s*:([^:]*)$/i.exec(head);
  if (m && /[:\s,(]$/.test(head)) return { kind: 'value', property: m[1].toLowerCase(), typed };
  return null;
}

// Up to eight words for a context: those that start with what was typed (the shortest first; in list order when nothing
// was typed), then those that hold it.
// palette: more words a colour value may take (none by default).
export function cssSuggest(context, typed = context?.typed ?? '', palette = []) {
  if (!context) return [];
  let words = PROPS;
  if (context.kind === 'value') {
    const p = context.property;
    words = [...(VALUES[p] || '').split(' '), ...(COLOURED.test(p) ? [...palette, ...COLOURS.split(' ')] : []), ...GLOBAL.split(' ')].filter(Boolean);
  }
  const q = String(typed).toLowerCase(), list = [...new Set(words)];
  // Each word made lower case once, not again in every comparison of the sort; a list with anything not a string reads as before.
  if (!list.every((w) => typeof w === 'string')) {
    const starts = list.filter((w) => w.toLowerCase().startsWith(q)).sort((a, b) => (q ? a.length - b.length : 0));
    const holds = q ? list.filter((w) => !w.toLowerCase().startsWith(q) && w.toLowerCase().includes(q)).sort((a, b) => a.toLowerCase().indexOf(q) - b.toLowerCase().indexOf(q) || a.length - b.length) : [];
    return [...starts, ...holds].slice(0, 8);
  }
  const low = new Map(list.map((w) => [w, w.toLowerCase()]));
  const starts = list.filter((w) => low.get(w).startsWith(q)).sort((a, b) => (q ? a.length - b.length : 0));
  const holds = q ? list.filter((w) => !low.get(w).startsWith(q) && low.get(w).includes(q)).sort((a, b) => low.get(a).indexOf(q) - low.get(b).indexOf(q) || a.length - b.length) : [];
  return [...starts, ...holds].slice(0, 8);
}

// The word at the caret given way to the pick: { text, caret, from, to, insert }. A property gets ': ' after it unless a
// colon already follows; the caret goes after what was put in.
export function completeAt(text, at, pick) {
  const ctx = cssContext(text, at), from = at - trailingWord(text.slice(0, at)).length, to = at + /^[\w-]*/.exec(text.slice(at))[0].length;
  const insert = ctx?.kind === 'property' && !/^\s*:/.test(text.slice(to)) ? `${pick}: ` : pick;
  return { text: text.slice(0, from) + insert + text.slice(to), caret: from + insert.length, from, to, insert };
}

// Where the caret is on the screen: a copy of the box's text up to it, laid out like the box.
function caretXY(f, at) {
  const cs = getComputedStyle(f), r = f.getBoundingClientRect(), m = document.createElement('div');
  for (const p of ['font', 'letterSpacing', 'lineHeight', 'padding', 'border', 'boxSizing', 'whiteSpace', 'wordWrap', 'overflowWrap', 'tabSize', 'textIndent']) m.style[p] = cs[p];
  Object.assign(m.style, { position: 'fixed', visibility: 'hidden', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, overflow: 'hidden' });
  m.textContent = f.value.slice(0, at);
  const s = m.appendChild(document.createElement('span'));
  s.textContent = '\u200b';
  document.body.append(m);
  const b = s.getBoundingClientRect();
  m.remove();
  return { x: b.left - f.scrollLeft, y: b.bottom - f.scrollTop };
}

// The panel's wiring: the list follows the box's typing; its keys are heard on the way down, before the box's own.
export function bindCssComplete(panel) {
  let open = null, putting = false; // open: { f, rows, sel, box }
  const shut = () => { open?.box.remove(); open = null; };
  const paint = () => { open.box.innerHTML = open.rows.map((w, k) => `<div class="css-complete-row${k === open.sel ? ' is-on' : ''}" role="option" aria-selected="${k === open.sel}" data-css-complete="${k}">${w}</div>`).join(''); };
  const pick = (k) => {
    const { f, rows } = open, w = rows[k];
    shut();
    if (!w) return;
    const r = completeAt(f.value, f.selectionStart, w);
    f.focus();
    f.setSelectionRange(r.from, r.to);
    putting = true;
    if (!document.execCommand?.('insertText', false, r.insert)) {
      f.setRangeText(r.insert, r.from, r.to, 'end');
      f.dispatchEvent(new Event('input', { bubbles: true }));
    }
    putting = false;
    f.setSelectionRange(r.caret, r.caret);
  };
  panel.addEventListener('input', (e) => {
    const f = e.target;
    if (!f.matches?.('[data-ss-css]') || putting) return;
    if (f.selectionStart !== f.selectionEnd) { shut(); return; }
    const ctx = cssContext(f.value, f.selectionStart);
    // Typed letters ask (a deletion only while the list is open); a colon or space after a property's colon asks too.
    const typing = e.inputType === 'insertText' || (open && e.inputType?.startsWith('delete'));
    const ask = typing && ctx && (ctx.typed || (ctx.kind === 'value' && /^[:\s]$/.test(e.data || '')));
    const rows = ask ? cssSuggest(ctx) : [];
    if (!rows.length) { shut(); return; }
    if (!open || open.f !== f) {
      shut();
      const box = document.createElement('div');
      box.className = 'css-complete'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'CSS');
      // A press on a row picks it; the box keeps the focus.
      box.addEventListener('pointerdown', (ev) => { const row = ev.target.closest?.('[data-css-complete]'); ev.preventDefault(); if (row && open) pick(Number(row.dataset.cssComplete)); });
      document.body.append(box);
      open = { f, box };
    }
    Object.assign(open, { rows, sel: 0 });
    paint();
    const { x, y } = caretXY(f, f.selectionStart);
    Object.assign(open.box.style, { left: `${Math.min(x, innerWidth - 240)}px`, top: `${y + 4}px` });
  });
  panel.addEventListener('keydown', (e) => {
    if (!open || e.target !== open.f || e.isComposing) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    const n = open.rows.length, plain = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && plain) { stop(); open.sel = (open.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; paint(); }
    else if ((e.key === 'Enter' || e.key === 'Tab') && plain) { stop(); pick(open.sel); }
    else if (e.key === 'Escape') { stop(); shut(); }
    else if (/^(ArrowLeft|ArrowRight|Home|End|PageUp|PageDown|ArrowUp|ArrowDown)$/.test(e.key) || e.key === ';' || e.key === '{' || e.key === '}') shut();
  }, true);
  panel.addEventListener('focusout', (e) => { if (open && e.target === open.f) setTimeout(() => { if (open && document.activeElement !== open.f) shut(); }); });
  panel.ownerDocument.addEventListener('pointerdown', (e) => { if (open && e.target !== open.f && !open.box.contains(e.target)) shut(); }, true);
}
