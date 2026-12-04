// scripts/cases/chrome/notes-list-keys.mjs: the Notes list's keys (notes-list-keys.js). Opened by a key the first control
// takes the focus, by a press nothing moves; Tab on the last goes to the first, Shift+Tab on the first to the last, a Tab in
// the middle is the browser's own; Escape closes the list and focuses the Notes button.
import { opened, listKey, controlsOf } from '../../../app/src/notes-list-keys.js';

export default ({ errors }) => {
  let focused = null;
  const node = (name, extra = {}) => ({ name, focus() { focused = this; }, getAttribute: () => null, ...extra });
  const add = node('Add'), showDone = node('Show done'), copy = node('Copy as text'), off = node('Copy off', { disabled: true }), go = node("a row's go button");
  const list = { querySelectorAll: () => [add, showDone, off, copy, go] };
  const button = node('Notes');
  const key = (key, target, shiftKey = false) => { const e = { key, shiftKey, target, stopped: 0, prevented: 0, preventDefault() { this.prevented++; }, stopPropagation() { this.stopped++; } }; return e; };

  const names = controlsOf(list).map((c) => c.name).join(', ');
  if (names !== "Add, Show done, Copy as text, a row's go button") errors.push(`notes list controls: want Add, Show done, Copy as text, a row's go button, got ${names}`);

  focused = null;
  if (!opened(list, true) || focused !== add) errors.push(`notes list opened by a key: want the focus on Add, got ${focused?.name ?? 'nothing'}`);
  focused = null;
  if (opened(list, false) || focused) errors.push(`notes list opened by a press: want the focus left alone, got ${focused?.name}`);
  focused = null;
  if (opened({ querySelectorAll: () => [] }, true) || focused) errors.push('an empty notes list opened by a key: want nothing focused');

  const tab = (what, target, shift, want) => {
    focused = null;
    const e = key('Tab', target, shift), took = listKey(e, { list, showList: () => errors.push(`notes list ${what}: Tab closed the list`), button });
    if (want ? !(took && focused === want && e.prevented) : (took || focused || e.prevented)) errors.push(`notes list ${what}: want ${want ? `the focus on ${want.name}` : "the browser's own Tab"}, got ${focused?.name ?? 'nothing'} (taken ${took})`);
  };
  tab('Tab on the last', go, false, add);
  tab('Shift+Tab on the first', add, true, go);
  tab('Tab in the middle', showDone, false, null);
  tab('Shift+Tab in the middle', copy, true, null);

  focused = null;
  const shown = [], e = key('Escape', copy), took = listKey(e, { list, showList: (on) => shown.push(on), button });
  if (!took || shown.join() !== 'false' || focused !== button || !e.stopped) errors.push(`notes list Escape: want showList(false) and the focus on Notes, got ${JSON.stringify(shown)}, ${focused?.name ?? 'nothing'}`);
  const other = key('a', copy);
  if (listKey(other, { list, showList: () => errors.push('notes list: a letter closed the list'), button }) || other.prevented) errors.push('notes list: a letter is not the list\'s key');
};
