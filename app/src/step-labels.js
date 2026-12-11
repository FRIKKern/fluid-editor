import { dropOldestSel, selsOf } from './undo-select.js'; import { stepsWith, blockSwitchHtml } from './history-block.js'; import { filterSteps, agoText, placeText, filterStyle, FILTER_BOX, NO_STEPS } from './history-filter.js';
// The top bar's Undo and Redo name the step they would take: title "Undo Moved t to 3/2/7/8", falling back to plain
// "Undo" or "Redo" when the step on top has no name (a text step's marks, a fresh page). aria-label stays "Undo" and
// "Redo": the oracle's buttons read that way and its probes find them by it (ours, the oracle's title is not read).
// Each name is kept beside its entry, by place on the stack, with the entry it was given for: a stack changed by a
// path that names nothing leaves a name whose entry no longer matches, and that one is not shown.
const names = { undo: [], redo: [] };
// How a stored name is shown: as stored until the editor gives its plain words (step-words.js stepWords).
let shown = (label) => label;
export function showStepsAs(fn) { shown = fn; }

// at: when the step was made; a step moved to the other stack keeps its own (editor.js undo and redo pass it).
export function keepLabel(side, stack, label, at = Date.now()) {
  names[side][stack.length - 1] = { entry: stack.at(-1), label, at };
}
// When the step at place i was made, 0 when not known.
export function stepTimeAt(stack, i, side = 'undo') {
  const kept = names[side][i];
  return kept && kept.entry === stack[i] ? kept.at || 0 : 0;
}

// The undo history keeps the newest UNDO_LIMIT steps: each is a whole copy of the page, so the oldest drop with their names.
export const UNDO_LIMIT = 500;
// Each named step gets the next id: stepId() tells one step from another that left the same text (stroke-keys.js thickKeys).
let made = 0;
export const stepId = () => made;
export function pushStep(stack, entry, label) {
  made++; stack.push(entry); while (stack.length > UNDO_LIMIT) { stack.shift(); names.undo.shift(); dropOldestSel(); }
  keepLabel('undo', stack, label);
}

export function labelOf(side, stack) {
  return undoLabelAt(stack, stack.length - 1, side);
}
// The name of the step at place i on the stack, '' when it has none (undo-keep.js keeps each with its name).
export function undoLabelAt(stack, i, side = 'undo') {
  const kept = names[side][i];
  return kept && kept.entry === stack[i] ? kept.label : '';
}

// typing: the name of the text step an open text edit would undo first, else nothing.
export function nameSteps(undoBtn, redoBtn, undoStack, redoStack, typing) {
  redoBtn.disabled = !redoStack.length;
  const undoName = shown(typing || labelOf('undo', undoStack)), redoName = shown(labelOf('redo', redoStack));
  undoBtn.title = undoName ? `Undo ${undoName}` : 'Undo';
  redoBtn.title = redoName ? `Redo ${redoName}` : 'Redo';
}

// The Undo and Redo history menus (ours): a right press on Undo (side 'undo') or Redo (side 'redo'), or Shift+F10 or the
// menu key on it, lists up to the last HISTORY_ROWS steps that button would take by name, nearest first, an unnamed one as
// 'Edit'. Picking row k takes k steps, each onto the other stack as one press would, so the other button walks back again.
// ArrowUp and ArrowDown go round the rows, Enter picks, Escape closes and gives the focus back to the button; a press
// elsewhere closes it. A Filter box over the rows (history-filter.js) lists, from the whole stack, the steps whose name holds
// every typed word, each with its place; a letter typed on a row goes to it, ArrowDown from it to the rows, ArrowUp from
// the first row back to it, and Escape in it empties it, then closes. Each row shows how long ago its step was made.
// off(): no menu (Preview, a text edit open, a drag); nothing to take: none.
// peek (step-preview.js): a row pointed at or reached with the keys draws the page as that pick would leave it, until a
// pick, the pointer leaves the menu or it closes.
// block(): { bid, name } while one block is selected, else null: a This block switch beside the box then keeps the rows to
// the steps made while it was selected (history-block.js), from the whole stack, each with its place; kept for the visit.
export const HISTORY_ROWS = 15;
export function stepNames(stack, n = HISTORY_ROWS, side = 'undo') {
  const out = [];
  for (let i = stack.length - 1; i >= 0 && out.length < n; i--) {
    const kept = names[side][i];
    out.push((kept && kept.entry === stack[i] && kept.label && shown(kept.label)) || 'Edit');
  }
  return out;
}
// The menu's left edge: under the button's left, moved left just as far as keeps its right edge MENU_EDGE inside the window
// (at 390 the box and its This block switch ran past the right edge), never past MENU_EDGE on the left. A menu that fits
// stays where it was.
export const MENU_EDGE = 16;
export function menuLeft(left, width, view) {
  const room = view - MENU_EDGE - width;
  return Math.round(left <= room ? left : Math.max(MENU_EDGE, room));
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// kept(): how many steps at the foot of the stack came from before a reload (undo-keep.js keptBelow); a thin 'Before reload'
// divider sits above the first of them when it is listed.
const BEFORE_RELOAD = '<div role="separator" class="undo-kept" style="margin:4px 0 2px;padding:3px 12px 0;border-top:1px solid #e7e7e7;font-size:11px;color:#8a8a8a;cursor:default">Before reload</div>';
// marks(): { at(i) the mark on the step at place i of the stack, list [name, steps] } (history-marks.js markRows): each mark
// a 'Mark: <name>' divider above its step, and a Marks row on top whose submenu undoes back to one in one pick.
const MARK = (name) => `<div role="separator" class="undo-mark" style="margin:4px 0 2px;padding:3px 12px 0;border-top:1px solid #c9c9c9;font-size:11px;color:#444;cursor:default;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Mark: ${esc(name)}</div>`;
const marksRows = (list) => !list.length ? '' : `<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-marks aria-haspopup="menu" aria-expanded="false"><span>Marks</span><span aria-hidden="true" style="margin-left:auto">\u203a</span></button>`
  + `<div role="menu" aria-label="Marks" class="undo-marks" hidden style="padding-left:12px;border-bottom:1px solid #e7e7e7">${list.map(([name, n]) => `<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-mark data-steps="${n}" title="${esc(name)}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</span></button>`).join('')}</div>`;
export function undoHistoryMenu({ button, stack, off, undoSteps, side = 'undo', kept = () => 0, marks = null, peek = null, block = () => null }) {
  const menu = document.createElement('div');
  Object.assign(menu, { className: 'cm-menu', id: `${side}-history`, hidden: true });
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', side === 'redo' ? 'Redo history' : 'Undo history');
  menu.style.cssText = 'position:fixed;width:auto;min-width:174px;max-width:320px;z-index:30';
  document.body.append(menu);
  const rows = () => [...menu.querySelectorAll('[role="menuitem"]')].filter((r) => !r.parentElement.hidden);
  const sub = () => menu.querySelector('.undo-marks'), head = () => menu.querySelector('[data-marks]');
  const showMarks = (on) => { // the focus moves before its row hides, so the menu does not see it leave
    if (!sub()) return;
    if (on) { sub().hidden = false; sub().querySelector('[role="menuitem"]').focus(); } else { head().focus(); sub().hidden = true; }
    head().setAttribute('aria-expanded', String(on));
  };
  // The step a row would take last, by name: a mark's row names its step too.
  const peekAt = (row) => {
    const n = Number(row?.dataset.steps);
    if (!peek) return;
    if (!n || n > stack.length) { peek.hide(); return; }
    peek.show(side, stack, n, shown(undoLabelAt(stack, stack.length - n, side)) || 'Edit');
  };
  filterStyle();
  const box = () => menu.querySelector('.undo-filter input');
  let thisBlock = false; // the switch, for the visit only
  // The rows under the box: the newest HISTORY_ROWS, or with words in the box every step that holds them, with its place.
  // A 'Before reload' divider sits above the first listed kept step, a mark's above its step.
  const draw = () => {
    const q = box().value.trim(), now = Date.now();
    const from = kept() > 0 ? stack.length - kept() : -1; // the row of the newest kept step
    const m = marks?.(), markAt = (k) => (m ? m.at(stack.length - 1 - k) : '');
    const b = thisBlock && menu.querySelector('[data-this-block]') ? block() : null, wide = !!(q || b);
    const only = b && new Set(stepsWith(selsOf(side, stack), b.bid).map((i) => stack.length - 1 - i));
    const all = stepNames(stack, wide ? stack.length : HISTORY_ROWS, side), list = (q ? filterSteps(all, q) : all.map((name, i) => ({ i, name }))).filter(({ i }) => !only || only.has(i));
    let reload = from >= 0;
    const rowsHtml = list.map(({ i: k, name }) => {
      const at = stepTimeAt(stack, stack.length - 1 - k, side), ago = [wide ? placeText(k + 1, side) : '', at ? agoText(now - at) : ''].filter(Boolean).join(' \u00b7 ');
      const divider = reload && k >= from ? (reload = false, BEFORE_RELOAD) : '';
      return `${divider}${markAt(k) ? MARK(markAt(k)) : ''}<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-steps="${k + 1}"${ago ? ` data-ago="${esc(ago)}"` : ''} title="${esc(name)}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</span></button>`;
    }).join('');
    for (const c of [...menu.children]) if (!c.matches('.undo-filter')) c.remove(); // the box stays, and keeps the focus
    menu.insertAdjacentHTML('beforeend', (m ? marksRows(m.list) : '') + (rowsHtml || NO_STEPS));
  };
  // Keys in the Filter box: typing stays in it and redraws the rows.
  const boxKey = (e) => {
    if (e.key === 'ArrowDown') { rows()[0]?.focus(); peekAt(document.activeElement); }
    else if (e.key === 'Escape') { if (box().value) { box().value = ''; draw(); } else close(true); }
    else if (e.key === 'Enter') { const row = rows().find((x) => x.matches('[data-steps]:not([data-mark])')); if (row) pick(row); }
    else if (e.key === 'Tab') close(true);
    else { e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation();
  };
  const close = (back) => { if (menu.hidden) return; peek?.hide(); menu.hidden = true; if (back) button.focus(); };
  const open = () => {
    if (off() || button.disabled || !stack.length) return;
    menu.innerHTML = FILTER_BOX;
    const b = block(), f = menu.querySelector('.undo-filter');
    if (b) { f.style.cssText += ';display:flex;gap:6px;align-items:center'; f.insertAdjacentHTML('beforeend', blockSwitchHtml(thisBlock, b.name)); }
    draw();
    const r = button.getBoundingClientRect();
    menu.style.left = '0px'; menu.style.top = `${Math.round(r.bottom + 4)}px`; // measured at its full width, then placed
    menu.hidden = false;
    menu.style.left = `${menuLeft(r.left, menu.getBoundingClientRect().width, document.documentElement.clientWidth)}px`;
    (rows()[0] || box()).focus();
  };
  const pick = (row) => { if (row.matches('[data-marks]')) { showMarks(sub().hidden); return; } const n = Number(row.dataset.steps); close(true); undoSteps(n); };
  button.addEventListener('contextmenu', (e) => { e.preventDefault(); open(); });
  button.addEventListener('keydown', (e) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey)) return;
    e.preventDefault(); e.stopPropagation(); open();
  });
  menu.addEventListener('mousedown', (e) => { if (!e.target.closest('.undo-filter')) e.preventDefault(); }); // the focus stays on the row, so the menu stays open
  menu.addEventListener('input', (e) => { if (e.target === box()) { peek?.hide(); draw(); } });
  const flip = (sw) => { // changed in place, so the focus stays on it and the menu open
    thisBlock = !thisBlock;
    const t = document.createElement('div'); t.innerHTML = blockSwitchHtml(thisBlock, block()?.name);
    for (const a of ['aria-checked', 'style']) sw.setAttribute(a, t.firstChild.getAttribute(a));
    peek?.hide(); draw();
  };
  menu.addEventListener('click', (e) => { const sw = e.target.closest('[data-this-block]'); if (sw) { flip(sw); return; } const row = e.target.closest('[role="menuitem"]'); if (row) pick(row); });
  menu.addEventListener('keydown', (e) => {
    if (e.target === box()) { boxKey(e); return; }
    if (e.target.matches('[data-this-block]') && (e.key === 'Enter' || e.key === ' ')) { e.stopPropagation(); return; } // its own press flips it
    const list = rows(), at = list.indexOf(document.activeElement);
    if (e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) { const b = box(); b.focus(); b.value += e.key; peek?.hide(); draw(); e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === 'ArrowUp' && at === 0) { box().focus(); peek?.hide(); e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
    else if (e.key === 'ArrowRight' && document.activeElement?.matches('[data-marks]')) showMarks(true);
    else if (e.key === 'ArrowLeft' && document.activeElement?.matches('[data-mark]')) showMarks(false);
    else if (e.key === 'Home' || e.key === 'End') (e.key === 'Home' ? list[0] : list.at(-1))?.focus();
    else if (e.key === 'Enter' || e.key === ' ') { if (list[at]) pick(list[at]); }
    else if (e.key === 'Escape') close(true);
    else if (e.key === 'Tab') close(true);
    else return;
    if (!menu.hidden && e.key !== 'Enter' && e.key !== ' ') peekAt(document.activeElement);
    e.preventDefault(); e.stopPropagation();
  });
  menu.addEventListener('mouseover', (e) => { const row = e.target.closest('[role="menuitem"]'); if (row) peekAt(row); });
  menu.addEventListener('mouseout', (e) => { if (!menu.contains(e.relatedTarget)) peek?.hide(); });
  menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget)) close(false); });
  return { menu, close: () => close(false) };
}
