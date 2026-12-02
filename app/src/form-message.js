// A form's Message box (T9, FORMFIELDS.json, postSubmit.messageBox): rich text on a short text bar,
// with the Text block's marks, styles and link menu. Bold and Italic at a caret act on all the text.
// Underline at a caret waits for the next letters, as Strike does in a Text block.
import * as fmt from './text-format.js';
import { messageBarHtml } from './text-bar.js';
import { setToggles } from './text-toggles.js';
import { cleanPaste, insertPaste } from './paste.js';
import { safeUrl } from './markdown.js';
import { typeMark, markUndo, typePlain } from './text-inlinemark.js';
import { smartPunctOn } from './text-smartpunct.js';

const KEEP = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'PRE', 'CODE', 'STRONG', 'EM', 'U', 'A', 'BR', 'MARK']);
const STYLE_KEYS = { Digit6: 'h1', Digit5: 'h2', Digit4: 'h3', Digit3: 'h4', Digit2: 'p.sqsrte-large', Digit1: 'p', Digit0: 'p.sqsrte-small', KeyM: 'pre' };
const MARK_KEYS = { KeyB: 'bold', KeyI: 'italic', KeyU: 'underline' };
const MARK_TAGS = { bold: 'STRONG', italic: 'EM', underline: 'U' };

// What the box holds, as the model keeps it: only the tags the bar can make, and '' when it has no text.
// A link keeps its href only when safeUrl takes it: http, https, mailto, tel, relative or #anchor.
export function cleanMessage(box) {
  if (!box.textContent.trim()) return '';
  const copy = box.cloneNode(true);
  const walk = (n) => {
    for (const c of [...n.children]) {
      walk(c);
      // A link whose href would run on a press (javascript: and the like) keeps only its text.
      if (!KEEP.has(c.tagName) || (c.tagName === 'A' && c.hasAttribute('href') && !safeUrl(c.getAttribute('href')))) { c.replaceWith(...c.childNodes); continue; }
      for (const a of [...c.attributes]) if (!(c.tagName === 'A' && (a.name === 'href' || a.name === 'target')) && !(c.tagName === 'MARK' && a.name === 'style') && !(c.tagName === 'P' && a.name === 'class' && /^sqsrte-(large|small)$/.test(a.value))) c.removeAttribute(a.name);
    }
  };
  walk(copy);
  return copy.innerHTML;
}

// A paste takes the Text block's cleanup, but this box has no lists, quotes or strike: a list item or a quote
// comes in as paragraphs and a strike as its letters. An empty paragraph stays and can hold a caret (messageBox.paste).
function pasted(doc, html, text) {
  const out = [];
  const flat = (n) => { if (n.matches('ul, ol, li, blockquote')) [...n.children].forEach(flat); else out.push(n); };
  cleanPaste(doc, html, text).forEach(flat);
  for (const n of out) {
    for (const s of n.querySelectorAll('span')) s.replaceWith(...s.childNodes);
    if (!n.firstChild) n.append(doc.createElement('br'));
  }
  return out;
}

// Letters in the selection all carry the mark; at a caret, the letters beside it.
function markOn(box, sel, name) {
  if (!sel.rangeCount) return false;
  if (sel.isCollapsed) return fmt.caretInMark(box, sel, name);
  const range = sel.getRangeAt(0);
  const walker = box.ownerDocument.createTreeWalker(box, 4);
  let any = false;
  while (walker.nextNode()) {
    const t = walker.currentNode;
    if (!t.length || !range.intersectsNode(t)) continue;
    any = true;
    if (!t.parentElement.closest(MARK_TAGS[name])) return false;
  }
  return any;
}

// A selection as letters from the box's start, to find it again after a style moves the text.
const textsOf = (box) => { const w = box.ownerDocument.createTreeWalker(box, 4), out = []; while (w.nextNode()) out.push(w.currentNode); return out; };
function lettersOf(box, sel) {
  const r = sel.getRangeAt(0), before = (node, off) => { const q = r.cloneRange(); q.selectNodeContents(box); q.setEnd(node, off); return q.toString().length; };
  return [before(r.startContainer, r.startOffset), before(r.endContainer, r.endOffset)];
}
function putLetters(box, sel, [from, to]) {
  const find = (n) => { let left = n; const l = textsOf(box); for (const t of l) { if (left <= t.length) return [t, left]; left -= t.length; } return l.length ? [l.at(-1), l.at(-1).length] : [box, 0]; };
  const r = box.ownerDocument.createRange();
  r.setStart(...find(from));
  r.setEnd(...find(to));
  sel.removeAllRanges();
  sel.addRange(r);
}

// Other panels' rich text boxes (.bp-rt) take the same bar, cut to what CAP-T12READS-I.json read: data-rt="short"
// (Newsletter's Description and Disclaimer) has no Text Style; "notes" (Podcast's Episode notes) has no Underline either,
// and no line before Clear Formatting. The bar sits 54 above the box around the text (.bp-rt-wrap), as on the Message box.
const RT = '.bp-ffp-msg, .bp-rt';
function cutBar(bar, kind) {
  if (!kind) return;
  const style = bar.querySelector('.tx-style');
  style?.nextElementSibling?.remove(); style?.remove();
  if (kind === 'notes') { bar.querySelector('[data-fmt="underline"]')?.remove(); [...bar.querySelectorAll('.tx-sep')].at(-1)?.remove(); }
}

export function messageBox({ panel, bar, stage, linkPop, openLink }) {
  const doc = panel.ownerDocument;
  const win = doc.defaultView;
  let box = null, menu = null, under = null, lit = -1, inline = null;
  const current = () => (box?.isConnected ? box : null);
  const fire = (type) => box.dispatchEvent(new Event(type, { bubbles: true }));
  const place = () => {
    if (bar.hidden || !current()) return;
    const r = (box.closest('.bp-rt-wrap') || box).getBoundingClientRect(), st = stage.getBoundingClientRect();
    bar.style.left = `${r.left - st.left}px`;
    bar.style.top = `${r.top - st.top - 54}px`;
  };
  // What the bar shows at the selection.
  const state = () => {
    const sel = win.getSelection(), inside = sel.rangeCount && box.contains(sel.anchorNode);
    const on = inside ? { bold: markOn(box, sel, 'bold'), italic: markOn(box, sel, 'italic'), underline: markOn(box, sel, 'underline') } : {};
    if (under) on.underline = under.on;
    on.link = !linkPop.hidden || (inside && !sel.isCollapsed && !!fmt.linkAt(box, sel.getRangeAt(0)));
    // Link fades in an empty box and at a caret with no selection, in a box with text too (CAP-T12READS-J.json, three reads).
    // It still takes a press; with a selection it shows dark (inferred: a selection was not read).
    const linkOff = !box.textContent.trim() || (!on.link && !(inside && !sel.isCollapsed));
    return { sel, inside, on, linkOff };
  };
  const draw = () => {
    if (!current()) { hide(); return; }
    const { sel, inside, on, linkOff } = state();
    bar.innerHTML = messageBarHtml(inside ? fmt.currentStyle(box, sel) : 'p', menu, on, linkOff);
    cutBar(bar, box.dataset.rt);
    bar.hidden = false;
    box.classList.toggle('is-empty', !box.textContent.trim());
    place();
  };
  // With the Text Style menu open the bar is not redrawn, so the menu stays as it is: the toggles and Link follow in place.
  const light = () => {
    const { on, linkOff } = state(), link = bar.querySelector('[data-fmt="link"]');
    setToggles(bar, on, true);
    link?.classList.toggle('is-on', !!on.link);
    link?.classList.toggle('is-faded', linkOff);
    if (linkOff) link?.setAttribute('aria-disabled', 'true'); else link?.removeAttribute('aria-disabled');
  };
  function hide() { bar.hidden = true; menu = null; lit = -1; under = null; box = null; }
  // A press is one undo step. What was typed before it is its own.
  const change = (act) => {
    fire('change');
    act();
    fire('input');
    fire('change');
    draw();
  };
  const press = (act, value) => {
    const sel = win.getSelection();
    if (!sel.rangeCount || !box.contains(sel.anchorNode)) return;
    if (act === 'style') change(() => { const at = lettersOf(box, sel); fmt.setStyle(doc, box, sel, value); putLetters(box, sel, at); });
    else if (act === 'underline' && sel.isCollapsed) { under = under ? null : { on: !fmt.caretInMark(box, sel, 'underline'), at: String(fmt.caretPlace(box, sel)) }; draw(); }
    else if (act === 'bold' || act === 'italic' || act === 'underline') { under = null; change(() => fmt.toggleMark(box, sel, act)); }
    else if (act === 'clear') change(() => fmt.clearFormatting(box, sel));
    else if (act === 'link') {
      const range = sel.getRangeAt(0).cloneRange(), texts = textsOf(box).filter((t) => t.length && range.intersectsNode(t)), ed = box;
      // Held by its letters, so the link goes inside the paragraph.
      if (!range.collapsed && texts.length) {
        if (range.startContainer.nodeType !== 3) range.setStart(texts[0], 0);
        if (range.endContainer.nodeType !== 3) range.setEnd(texts.at(-1), texts.at(-1).length);
      }
      const a = fmt.linkAt(box, range);
      const back = () => { if (!ed.isConnected) return; box = ed; ed.focus(); sel.removeAllRanges(); sel.addRange(range); };
      openLink(bar.querySelector('[data-fmt="link"]'), {
        href: a ? a.getAttribute('href') : '',
        newTab: !!a && a.getAttribute('target') === '_blank',
        atClose: true,
        apply: (href) => { back(); change(() => fmt.setLink(doc, ed, sel, range, href)); },
        setNewTab: (on) => { if (fmt.setLinkTarget(ed, range, on)) { back(); change(() => {}); } },
        // A press away closes the menu and the box takes the focus back after that press.
        after: () => setTimeout(() => { back(); draw(); }),
      });
      draw();
    }
  };
  bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fmt]');
    if (!b || !current()) return;
    const act = b.dataset.fmt;
    lit = -1;
    if (act === 'style-menu') { menu = menu ? null : 'style'; draw(); return; }
    if (act === 'style') { menu = null; press('style', b.dataset.v); return; }
    menu = null;
    press(act);
  });
  panel.addEventListener('focusin', (e) => {
    if (!e.target.matches?.(RT)) return;
    box = e.target;
    doc.execCommand('defaultParagraphSeparator', false, 'p');
    draw();
  });
  panel.addEventListener('focusout', (e) => {
    if (!e.target.matches?.(RT)) return;
    fire('change');
    if (bar.contains(e.relatedTarget) || linkPop.contains(e.relatedTarget) || !linkPop.hidden) return;
    hide();
  });
  // With the Text Style menu open and the caret in the box, Escape shuts just the menu, Up and Down walk its styles
  // and Enter takes the lit one, as a press does (inferred: not read on the oracle). The next Escape is the panel's.
  const menuKey = (e) => {
    const items = [...bar.querySelectorAll('.tx-styles [data-fmt="style"]')], n = items.length, step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === 'Escape') { menu = null; lit = -1; draw(); }
    else if (step && n) {
      lit = lit < 0 ? (step > 0 ? 0 : n - 1) : (lit + step + n) % n;
      items.forEach((b, i) => b.classList.toggle('is-key', i === lit));
    } else if (e.key === 'Enter' && items[lit]) { const v = items[lit].dataset.v; menu = null; lit = -1; press('style', v); }
    else return false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  };
  panel.addEventListener('keydown', (e) => {
    if (!current() || e.target !== box) return;
    if (menu === 'style' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && menuKey(e)) return;
    if (!(e.metaKey || e.ctrlKey)) return;
    const kind = box.dataset.rt;
    if (e.altKey && STYLE_KEYS[e.code]) { e.preventDefault(); if (!kind) press('style', STYLE_KEYS[e.code]); }
    else if (!e.altKey && !e.shiftKey && MARK_KEYS[e.code]) { e.preventDefault(); if (!(kind === 'notes' && e.code === 'KeyU')) press(MARK_KEYS[e.code]); }
    // Cmd+K opens the Link menu, as a press on the bar's Link does: on the selected words, or as the faded Link at a caret.
    else if (!e.altKey && !e.shiftKey && e.code === 'KeyK') { e.preventDefault(); menu = null; lit = -1; press('link'); }
  });
  panel.addEventListener('paste', (e) => {
    if (!current() || !box.contains(e.target)) return;
    e.preventDefault();
    const sel = win.getSelection(), text = e.clipboardData.getData('text/plain');
    const nodes = pasted(doc, e.clipboardData.getData('text/html'), text);
    if (nodes.length && sel.rangeCount && box.contains(sel.anchorNode)) change(() => insertPaste(doc, box, sel, nodes, text));
  });
  panel.addEventListener('input', (e) => {
    if (e.target !== box) return;
    // Text always sits in a text block.
    if ([...box.childNodes].some((n) => n.nodeType === 3 || n.tagName === 'BR') || !box.firstChild) {
      const p = doc.createElement('p');
      p.append(...box.childNodes);
      if (!p.firstChild) p.append(doc.createElement('br'));
      box.append(p);
      win.getSelection().selectAllChildren(p);
      win.getSelection().collapseToEnd();
    }
    box.classList.toggle('is-empty', !box.textContent.trim());
    if (under) {
      if (e.inputType === 'insertParagraph') under.at = String(fmt.caretPlace(box, win.getSelection()));
      else if (e.inputType) {
        if (e.inputType === 'insertText' && e.data) fmt.markTyped(box, win.getSelection(), e.data.length, 'underline', under.on);
        under = null;
      }
    }
    // **words**, *words* or _words_ typed: Bold or Italic as in a Text block (text-inlinemark.js; the box keeps no Strike).
    const last = inline;
    inline = null;
    if (e.inputType === 'insertText' && !e.isComposing) {
      typePlain(box, win.getSelection(), last, e.data);
      if (smartPunctOn()) inline = typeMark(doc, box, win.getSelection(), e.data, ['bold', 'italic']);
    }
  }, true);
  // Backspace right after puts the typed marks back.
  panel.addEventListener('beforeinput', (e) => {
    if (e.target !== box || e.inputType !== 'deleteContentBackward' || !markUndo(box, win.getSelection(), inline)) return;
    e.preventDefault();
    fire('input');
  }, true);
  doc.addEventListener('selectionchange', () => {
    if (!current() || bar.hidden) return;
    const sel = win.getSelection();
    if (under && String(fmt.caretPlace(box, sel)) !== under.at) under = null;
    if (doc.activeElement === box) { if (menu) light(); else draw(); }
  });
  panel.addEventListener('scroll', place);
  // A press on a box's margin, around its text, puts the caret at the end of the text.
  panel.addEventListener('mousedown', (e) => {
    const wrap = e.target.closest?.('.bp-rt-wrap'), rt = wrap?.querySelector('.bp-rt');
    if (!rt || rt.contains(e.target)) return;
    e.preventDefault();
    rt.focus();
    win.getSelection().selectAllChildren(rt);
    win.getSelection().collapseToEnd();
  });
  return { place, sync: () => { if (!bar.hidden && !current()) hide(); else place(); } };
}
