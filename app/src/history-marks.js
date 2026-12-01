// Marks in the Undo history (ours, not read on the oracle). Cmd+Alt+S (Ctrl+Alt+S off a Mac) on the canvas opens a small
// box beside Undo asking for a name, filled with the time ('14:32'); Enter keeps it on the newest undo step, Escape or a
// press away keeps nothing. A mark names the page that step led to, so it rides with the step: Undo past it and Redo bring
// it back, a step that falls off the undo limit takes it along, and a reload keeps it with the steps (undo-keep.js). The
// Undo history shows it as a 'Mark: <name>' divider above its step, and its Marks submenu undoes back to one in one pick.
const marks = new Map(); // the page a marked step led to (as the undo stack keeps it) -> the mark's name

export const markOf = (page) => (typeof page === 'string' && marks.get(page)) || '';
export function setMark(page, name) { if (typeof page === 'string' && typeof name === 'string' && name) marks.set(page, name); }

// For the Undo history: at(i) the mark on the step at place i of the stack (the page it led to is the next entry, or the
// page shown for the newest), '' when none; list [name, steps] nearest first, steps the Undos that go back to it. The step at
// the foot of the stack fell off the limit or is the page as opened: its page has no step left to undo back to.
export function markRows(stack, modelJson) {
  const after = (i) => (i + 1 < stack.length ? stack[i + 1] : modelJson);
  const list = [], seen = new Set();
  for (let j = stack.length; j >= 1; j--) {
    const page = j === stack.length ? modelJson : stack[j], name = markOf(page);
    if (name && !seen.has(page)) { seen.add(page); list.push([name, stack.length - j]); }
  }
  return { at: (i) => (i >= 0 && i < stack.length ? markOf(after(i)) : ''), list };
}

export const clockNow = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const isMarkKey = (e) => (e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey && e.code === 'KeyS';

// o: { frame the canvas iframe, button Undo, off() no marking now (Preview, a text edit, a drag), has() an undo step to
// mark, page() the page shown as JSON, live() every page still on Undo or Redo, kept() after a mark (keep the steps) }.
export function bindMarks(o) {
  const box = document.createElement('div');
  box.id = 'history-mark'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Mark this step');
  box.style.cssText = 'position:fixed;z-index:31;background:#fff;border:1px solid #d8d8d8;border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,.15);padding:6px 8px;font-size:12px;display:flex;align-items:center;gap:6px';
  box.innerHTML = '<label for="history-mark-name" style="color:#555;white-space:nowrap">Mark</label><input id="history-mark-name" type="text" maxlength="60" style="width:140px;font:inherit;padding:2px 4px">';
  document.body.append(box);
  const input = box.querySelector('input');
  let back = null;
  const close = () => { if (box.hidden) return; box.hidden = true; const to = back; back = null; to?.focus?.(); };
  const open = () => {
    back = o.frame.contentDocument?.hasFocus() ? o.frame.contentDocument.activeElement : document.activeElement;
    const r = o.button.getBoundingClientRect();
    box.style.left = `${Math.round(r.left)}px`; box.style.top = `${Math.round(r.bottom + 4)}px`;
    input.value = clockNow();
    box.hidden = false;
    input.focus(); input.select();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const name = input.value.trim() || clockNow(), page = o.page();
      const live = new Set([...o.live(), page]);
      for (const k of marks.keys()) if (!live.has(k)) marks.delete(k); // marks whose step is gone from both sides
      setMark(page, name); close(); o.kept();
    } else if (e.key === 'Escape') close();
    e.stopPropagation(); // typing a name is not a canvas key
    if (e.key === 'Enter' || e.key === 'Escape') e.preventDefault();
  });
  input.addEventListener('blur', () => { back = null; box.hidden = true; });
  const onKey = (e) => {
    if (!isMarkKey(e) || o.off() || !o.has()) return;
    e.preventDefault(); e.stopPropagation(); open();
  };
  document.addEventListener('keydown', onKey);
  o.frame.addEventListener('load', () => o.frame.contentDocument?.addEventListener('keydown', onKey));
  o.frame.contentDocument?.addEventListener('keydown', onKey);
}
