import { dropOldestSel } from './undo-select.js';
import { agoText, filterBox, filterSteps, placeText } from './history-filter.js';
// The top bar's Undo and Redo name the step they would take: title "Undo Moved t to 3/2/7/8", falling back to plain
// "Undo" or "Redo" when the step on top has no name (a text step's marks, a fresh page). aria-label stays "Undo" and
// "Redo": the oracle's buttons read that way and its probes find them by it (ours, the oracle's title is not read).
// Each name is kept beside its entry, by place on the stack, with the entry it was given for: a stack changed by a
// path that names nothing leaves a name whose entry no longer matches, and that one is not shown.
const names = { undo: [], redo: [] };
// How a stored name is shown: as stored until the editor gives its plain words (step-words.js stepWords).
let shown = (label) => label;
export function showStepsAs(fn) { shown = fn; }

// Each name keeps its step's time too: a step passed from the other stack (labelOf just read, then keepLabel) keeps the
// time it was made; a new one (pushStep) or one given back after a reload is stamped now.
let passing = null;
export function keepLabel(side, stack, label, at) {
  const was = passing && passing.side !== side ? passing.at : 0;
  passing = null;
  names[side][stack.length - 1] = { entry: stack.at(-1), label, at: at || was || Date.now() };
}
// When the step at place i was made, 0 when not known.
export function stepTime(stack, i, side = 'undo') {
  const kept = names[side][i];
  return kept && kept.entry === stack[i] ? kept.at || 0 : 0;
}

// The undo history keeps the newest UNDO_LIMIT steps: each is a whole copy of the page, so the oldest drop with their names.
export const UNDO_LIMIT = 500;
export function pushStep(stack, entry, label) {
  stack.push(entry); while (stack.length > UNDO_LIMIT) { stack.shift(); names.undo.shift(); dropOldestSel(); }
  keepLabel('undo', stack, label, Date.now());
}

export function labelOf(side, stack) {
  passing = { side, at: stepTime(stack, stack.length - 1, side) };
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
  const undoName = shown(typing || undoLabelAt(undoStack, undoStack.length - 1)), redoName = shown(undoLabelAt(redoStack, redoStack.length - 1, 'redo'));
  undoBtn.title = undoName ? `Undo ${undoName}` : 'Undo';
  redoBtn.title = redoName ? `Redo ${redoName}` : 'Redo';
}

// The Undo and Redo history menus (ours): a right press on Undo (side 'undo') or Redo (side 'redo'), or Shift+F10 or the
// menu key on it, lists up to the last HISTORY_ROWS steps that button would take by name, nearest first, an unnamed one as
// 'Edit'. Picking row k takes k steps, each onto the other stack as one press would, so the other button walks back again.
// ArrowUp and ArrowDown go round the rows, Enter picks, Escape closes and gives the focus back to the button; a press
// elsewhere closes it. off(): no menu (Preview, a text edit open, a drag); nothing to take: none.
// peek (step-preview.js): a row pointed at or reached with the keys draws the page as that pick would leave it, until a
// pick, the pointer leaves the menu or it closes.
// Each row shows its time beside its name ('2 min'; a step kept from before a reload shows none). A Filter box on top
// (history-filter.js) lists, while it holds words, every step on the stack whose name holds them all, each with its place
// ('12 steps back'); the rows' keys are the same, ArrowUp from the first row or a typed letter goes to the box.
export const HISTORY_ROWS = 15;
export function stepNames(stack, n = HISTORY_ROWS, side = 'undo') {
  const out = [];
  for (let i = stack.length - 1; i >= 0 && out.length < n; i--) {
    const kept = names[side][i];
    out.push((kept && kept.entry === stack[i] && kept.label && shown(kept.label)) || 'Edit');
  }
  return out;
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// kept(): how many steps at the foot of the stack came from before a reload (undo-keep.js keptBelow); a thin 'Before reload'
// divider sits above the first of them when it is listed.
const BEFORE_RELOAD = '<div role="separator" class="undo-kept" style="margin:4px 0 2px;padding:3px 12px 0;border-top:1px solid #e7e7e7;font-size:11px;color:#8a8a8a;cursor:default">Before reload</div>';
// marks(): { at(i) the mark on the step at place i of the stack, list [name, steps] } (history-marks.js markRows): each mark
// a 'Mark: <name>' divider above its step, and a Marks row on top whose submenu undoes back to one in one pick.
const MARK = (name) => `<div role="separator" class="undo-mark" style="margin:4px 0 2px;padding:3px 12px 0;border-top:1px solid #c9c9c9;font-size:11px;color:#444;cursor:default;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Mark: ${esc(name)}</div>`;
const NONE = '<div class="undo-none" style="padding:8px 12px;font-size:12px;color:#8a8a8a;cursor:default">No steps match</div>';
const marksRows = (list) => !list.length ? '' : `<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-marks aria-haspopup="menu" aria-expanded="false"><span>Marks</span><span aria-hidden="true" style="margin-left:auto">\u203a</span></button>`
  + `<div role="menu" aria-label="Marks" class="undo-marks" hidden style="padding-left:12px;border-bottom:1px solid #e7e7e7">${list.map(([name, n]) => `<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-mark data-steps="${n}" title="${esc(name)}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</span></button>`).join('')}</div>`;
export function undoHistoryMenu({ button, stack, off, undoSteps, side = 'undo', kept = () => 0, marks = null, peek = null }) {
  const menu = document.createElement('div');
  Object.assign(menu, { className: 'cm-menu', id: `${side}-history`, hidden: true });
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', side === 'redo' ? 'Redo history' : 'Undo history');
  menu.style.cssText = 'position:fixed;width:auto;min-width:174px;max-width:320px;max-height:calc(100vh - 96px);overflow-y:auto;z-index:30';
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
  const close = (back) => { if (menu.hidden) return; peek?.hide(); menu.hidden = true; if (back) button.focus(); };
  // Row k (0 = nearest) is the step at place stack.length - 1 - k; its note (data-ago, drawn after its name) is its time,
  // and with words in the box its place first.
  const draw = (q) => {
    const from = kept() > 0 ? stack.length - kept() : -1; // the row of the newest kept step
    const m = marks?.(), markAt = (k) => (m ? m.at(stack.length - 1 - k) : '');
    const words = q.trim(), now = Date.now();
    const list = words ? filterSteps(stepNames(stack, stack.length, side), words) : stepNames(stack, HISTORY_ROWS, side).map((name, i) => ({ i, name }));
    let divided = from < 0;
    const html = list.map(({ i: k, name }) => {
      const divider = !divided && k >= from ? ((divided = true), BEFORE_RELOAD) : '';
      const t = from < 0 || k < from ? stepTime(stack, stack.length - 1 - k, side) : 0;
      const note = [words ? placeText(k + 1, side) : '', t ? agoText(now - t) : ''].filter(Boolean).join(' \u00b7 ');
      return `${divider}${markAt(k) ? MARK(markAt(k)) : ''}<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-steps="${k + 1}" title="${esc(name)}"${note ? ` data-ago="${esc(note)}"` : ''}><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</span></button>`;
    }).join('');
    while (box.wrap.nextSibling) box.wrap.nextSibling.remove();
    box.wrap.insertAdjacentHTML('afterend', (m ? marksRows(m.list) : '') + (html || NONE));
  };
  const box = filterBox(menu, { draw, close: () => close(true), first: (step) => rows().find((r) => !step || r.matches('[data-steps]:not([data-mark])')) });
  const open = () => {
    if (off() || button.disabled || !stack.length) return;
    box.input.value = ''; draw('');
    const r = button.getBoundingClientRect();
    menu.style.left = `${Math.round(r.left)}px`; menu.style.top = `${Math.round(r.bottom + 4)}px`;
    menu.hidden = false;
    rows()[0].focus();
  };
  const pick = (row) => { if (row.matches('[data-marks]')) { showMarks(sub().hidden); return; } const n = Number(row.dataset.steps); close(true); undoSteps(n); };
  button.addEventListener('contextmenu', (e) => { e.preventDefault(); open(); });
  button.addEventListener('keydown', (e) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey)) return;
    e.preventDefault(); e.stopPropagation(); open();
  });
  menu.addEventListener('mousedown', (e) => { if (e.target !== box.input) e.preventDefault(); }); // the focus stays on the row, so the menu stays open
  menu.addEventListener('click', (e) => { const row = e.target.closest('[role="menuitem"]'); if (row) pick(row); });
  menu.addEventListener('keydown', (e) => {
    const list = rows(), at = list.indexOf(document.activeElement);
    if (e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) { peek?.hide(); box.input.focus(); e.stopPropagation(); return; } // the letter lands in the box
    if (e.key === 'ArrowUp' && at === 0) box.input.focus();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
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
