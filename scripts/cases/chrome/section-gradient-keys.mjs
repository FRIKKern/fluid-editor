// scripts/cases/chrome/section-gradient-keys.mjs: a section background gradient's third colour from the keyboard
// (section-bg-gradient.js). With two colours the rows hold an Add color button, with three they do not; on a fake host
// the button gives three stops, the middle defaultStop(2), one save; Delete on a focused pin of three removes it, one
// save; Delete with two changes nothing and never reaches the canvas.
import { gradientRowsHtml, wireBgGradient, defaultStop, newSectionGradient } from '../../../app/src/section-bg-gradient.js';

export default ({ errors }) => {
  const want = (what, ok) => { if (!ok) errors.push(`section-gradient-keys: ${what}`); };
  const two = { bgGradient: newSectionGradient() };
  const three = { bgGradient: { ...newSectionGradient(), stops: ['#111111', '#222222', '#333333'] } };
  const addBtn = /<button [^>]*data-sgrad-add[^>]*>Add color<\/button>/;
  want('with 2 colours the rows hold a button named Add color', addBtn.test(gradientRowsHtml(two)));
  want('with 3 colours the rows hold no Add color', !/data-sgrad-add|Add color/.test(gradientRowsHtml(three)));

  const run = (s) => {
    const on = {}, saves = [], focused = [];
    const host = {
      addEventListener: (type, fn) => { (on[type] ||= []).push(fn); },
      querySelector: (q) => ({ focus: () => focused.push(q) }),
    };
    wireBgGradient(host, { section: () => s, snap: () => JSON.stringify(s), save: (before, what) => saves.push(what) });
    const fire = (type, target, more = {}) => {
      const e = { type, target, button: 0, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...more };
      for (const fn of on[type] || []) fn(e);
      return e;
    };
    return { saves, focused, fire };
  };
  const el = (sel, attrs = {}) => ({ dataset: attrs, closest: (q) => (sel.some((x) => q.includes(x)) ? el(sel, attrs) : null) });
  const addEl = el(['[data-sgrad-add]']);
  const pin = (k) => el(['.sp-gstop'], { spColor: `grad:${k}` });

  const a = { bgGradient: newSectionGradient() }, ra = run(a), [c0, c1] = a.bgGradient.stops;
  ra.fire('click', addEl);
  want(`Add color gives 3 stops with defaultStop(2) in the middle, got ${JSON.stringify(a.bgGradient.stops)}`, a.bgGradient.stops.join() === [c0, defaultStop(2), c1].join());
  want(`Add color saves once, got ${JSON.stringify(ra.saves)}`, ra.saves.join() === 'gradient color added');
  want('the focus goes to the new middle pin', ra.focused.at(-1) === '[data-sp-color="grad:1"]');

  const b = { bgGradient: { ...newSectionGradient(), stops: ['#111111', '#222222', '#333333'] } }, rb = run(b);
  const del = rb.fire('keydown', pin(1), { key: 'Delete' });
  want(`Delete on pin grad:1 of 3 leaves the outer 2, got ${JSON.stringify(b.bgGradient.stops)}`, b.bgGradient.stops.join() === '#111111,#333333');
  want(`Delete saves once, got ${JSON.stringify(rb.saves)}`, rb.saves.join() === 'gradient color removed');
  want('Delete is kept from the canvas', del.prevented && del.stopped);
  want('the focus goes to Add color', rb.focused.at(-1) === '[data-sgrad-add]');

  const c = { bgGradient: newSectionGradient() }, rc = run(c), was = JSON.stringify(c);
  const del2 = rc.fire('keydown', pin(0), { key: 'Backspace' });
  want('Delete with 2 stops changes nothing', JSON.stringify(c) === was && rc.saves.length === 0);
  want('Delete with 2 stops never reaches the canvas, where it would remove the picked block', del2.prevented && del2.stopped);

  const d = { bgGradient: { ...newSectionGradient(), stops: ['#111111', '#222222', '#333333'] } }, rd = run(d);
  rd.fire('keydown', pin(1), { key: 'Delete', metaKey: true });
  rd.fire('keydown', pin(1), { key: 'x' });
  want('Cmd+Delete and other keys on a pin leave the stops alone', d.bgGradient.stops.length === 3 && rd.saves.length === 0);
};
