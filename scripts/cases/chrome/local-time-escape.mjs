// scripts/cases/chrome/local-time-escape.mjs: Escape hides the local time note of a time the visitor focused or points
// at, not only one opened by a tap (local-times.js); leaving the time lets the note show again.
import { localTimeKeys, LOCAL_TIMES_SCRIPT } from '../../../app/src/local-times.js';

const fakeTime = (open) => {
  const set = new Set(['fe-local-time', ...(open ? ['fe-lt-open'] : [])]), kids = [];
  const el = {
    classList: { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c), toggle: (c) => (set.has(c) ? set.delete(c) : set.add(c)) },
    closest: (sel) => (sel === '.fe-local-time' ? el : null),
    contains: (n) => n === el || kids.includes(n),
    kids,
  };
  return el;
};

export default ({ errors }) => {
  const focused = fakeTime(false), tapped = fakeTime(true), other = fakeTime(false);
  const child = { closest: (sel) => (sel === '.fe-local-time' ? focused : null) };
  focused.kids.push(child);
  const all = [focused, tapped, other];
  const doc = {
    activeElement: focused,
    querySelectorAll: (sel) => (sel === '.fe-local-time.fe-lt-open' ? all.filter((t) => t.classList.contains('fe-lt-open')) : []),
  };
  const has = (t, c) => t.classList.contains(c);

  localTimeKeys(doc, { type: 'keydown', key: 'a' });
  if (all.some((t) => has(t, 'fe-lt-hide'))) errors.push('local time: a key other than Escape hid a note');

  localTimeKeys(doc, { type: 'keydown', key: 'Escape' });
  if (!has(focused, 'fe-lt-hide')) errors.push('local time: Escape did not hide the note of the focused time');
  if (!has(tapped, 'fe-lt-hide') || has(tapped, 'fe-lt-open')) errors.push('local time: Escape did not close and hide a tapped note');
  if (has(other, 'fe-lt-hide')) errors.push('local time: Escape hid a time that showed no note');

  localTimeKeys(doc, { type: 'mouseout', target: focused, relatedTarget: child });
  if (!has(focused, 'fe-lt-hide')) errors.push('local time: moving within the time let its note show again');
  localTimeKeys(doc, { type: 'focusout', target: focused, relatedTarget: null });
  if (has(focused, 'fe-lt-hide')) errors.push('local time: focusout did not clear the Escape hide');
  localTimeKeys(doc, { type: 'mouseout', target: tapped, relatedTarget: null });
  if (has(tapped, 'fe-lt-hide')) errors.push('local time: the pointer leaving did not clear the Escape hide');

  if (!LOCAL_TIMES_SCRIPT.includes('.fe-local-time.fe-lt-hide .fe-lt-tip{display:none}')) errors.push('local time: the page CSS does not hide .fe-lt-tip under fe-lt-hide');
  const show = LOCAL_TIMES_SCRIPT.indexOf('.fe-lt-open .fe-lt-tip{display:block}'), hide = LOCAL_TIMES_SCRIPT.indexOf('.fe-lt-hide .fe-lt-tip{display:none}');
  if (!(show >= 0 && hide > show)) errors.push('local time: the hide rule must come after the show rule, so it wins over :hover and :focus-visible');
  if (!LOCAL_TIMES_SCRIPT.includes('const localTimeKeys = ')) errors.push('local time: the page script does not carry localTimeKeys');
};
