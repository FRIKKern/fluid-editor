// scripts/cases/chrome/form-errors-linear.mjs: a published form's check on Send (bindFormErrors, form-errors.js) lists its
// fields in linear time. Each control looked for its field in the list of fields kept so far, so a form of 40,000 fields
// took about 0.3 s before any field was read and 200,000 about 4 s, growing with the square of the count, on every Send
// and every Next of a stepped form. The fields are now kept in a Set; each is still shown once, in the order of its first
// control, and the first control held back is still the one the focus goes to. The page here is a small stand-in DOM: a
// box of controls, each in its own field (or sharing one), with only the calls the check makes.
import { bindFormErrors } from '../../../app/src/form-errors.js';
import { wordsFor } from '../../../app/src/form-words.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`form errors linear: ${what}`);
  const FORM = { matches: () => true, classList: { contains: () => false } };
  const OTHER = { matches: () => false, classList: { contains: () => false } };

  // The check as the page binds it, and the fields it shows in order (show reads each field's controls first).
  const bind = () => {
    const win = { MutationObserver: class { observe() {} } };
    const doc = { defaultView: win, documentElement: { lang: 'en' }, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ append() {} }) };
    bindFormErrors(doc, wordsFor, () => true);
    if (typeof win.__feCheckFields !== 'function') { say('bindFormErrors set no __feCheckFields'); return null; }
    return win.__feCheckFields;
  };
  const shown = [];
  const field = (name) => {
    const f = { name, controls: [], querySelector: () => null, append() {} };
    f.querySelectorAll = (s) => { if (s === 'input, select, textarea') { shown.push(name); return f.controls; } return []; };
    return f;
  };
  const control = (f, { form = FORM, valid = true } = {}) => {
    const c = { form, willValidate: true, validity: { valid }, closest: () => f, getAttribute: () => null, setAttribute() {}, dataset: {} };
    f.controls.push(c);
    return c;
  };

  const check = bind();
  if (!check) return;

  // Short forms read as before: each field once, in the order of its first control; a control of no checked form is
  // passed over; the first control held back comes back, or null.
  {
    const a = field('a'), b = field('b'), c = field('c'), d = field('d');
    const a1 = control(a), b1 = control(b, { valid: false }), a2 = control(a), skip = control(d, { form: OTHER }), c1 = control(c, { valid: false }), b2 = control(b);
    shown.length = 0;
    const got = check({ querySelectorAll: () => [a1, b1, a2, skip, c1, b2] });
    if (shown.join(' ') !== 'a b c') say(`fields shown ${JSON.stringify(shown.join(' '))}, want "a b c"`);
    if (got !== b1) say('the first control held back did not come back');
    shown.length = 0;
    if (check({ querySelectorAll: () => [a1, a2] }) !== null) say('a form with nothing held back gave a control');
    if (shown.join(' ') !== 'a') say(`one field of two controls shown ${JSON.stringify(shown.join(' '))}, want "a"`);
    shown.length = 0;
    if (check({ querySelectorAll: () => [] }) !== null || shown.length) say('an empty box showed a field or gave a control');
  }

  // 200,000 fields of one control each, then 100,000 fields of two controls each: under 600 ms each.
  for (const [what, n, per] of [['200,000 fields', 200000, 1], ['100,000 fields of two controls', 100000, 2]]) {
    const cs = [];
    for (let i = 0; i < n; i++) { const f = field(i); for (let k = 0; k < per; k++) cs.push(control(f)); }
    shown.length = 0;
    const t = performance.now();
    const got = check({ querySelectorAll: () => cs });
    const ms = performance.now() - t;
    if (got !== null) say(`${what}: a control came back with nothing held back`);
    if (shown.length !== n || shown[0] !== 0 || shown[n - 1] !== n - 1) say(`${what}: ${shown.length} fields shown, want ${n} in order`);
    if (ms > 600) say(`${what}: the check took ${Math.round(ms)} ms (want under 600)`);
  }
};
