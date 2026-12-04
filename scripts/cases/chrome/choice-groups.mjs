// scripts/cases/chrome/choice-groups.mjs: choice groups outside the block panel (Edit Section's Background type, Gradient type
// and Pattern, Add a Section's View size, the top bar's Device) take the block panel's rule (stroke-keys.js choiceArrows): one
// Tab stop on the picked choice, the arrows go round, Home and End to the ends, a modifier does nothing.
import { choiceIndex, choiceArrows } from '../../../app/src/stroke-keys.js';

// A fake panel: one radiogroup named Pattern with five radios, enough DOM for choiceArrows.
function fakePanel(names, picked) {
  const group = { dataset: {}, getAttribute: (a) => (a === 'aria-label' ? 'Pattern' : null) };
  const panel = { listeners: {}, addEventListener(t, f) { (this.listeners[t] ||= []).push(f); } };
  let focused = null;
  const radios = names.map((n, i) => {
    const r = {
      name: n, disabled: false, isConnected: true, tabIndex: undefined, attrs: { 'aria-checked': String(i === picked) },
      getAttribute: (a) => r.attrs[a] ?? null, hasAttribute: (a) => (a === 'tabindex' ? r.tabIndex !== undefined : a in r.attrs),
      setAttribute: (a, v) => { r.attrs[a] = String(v); },
      closest: (s) => (s === '[role=radiogroup]' || s === '[data-rove="any"]' ? (s === '[data-rove="any"]' && group.dataset.rove !== 'any' ? null : group) : s === '[role=radio]' ? r : null),
      click() { for (const x of radios) x.attrs['aria-checked'] = String(x === r); },
      focus() { focused = r; },
    };
    return r;
  });
  group.querySelectorAll = (s) => (s === '[role=radio]' ? radios : []);
  panel.querySelectorAll = (s) => (s === '[role=radiogroup]' || s === '[data-rove="any"]' ? [group] : []);
  return { panel, radios, focused: () => focused };
}

export default ({ errors }) => {
  const want = [
    ['ArrowRight from the first', ['ArrowRight', 0, 5], 1], ['ArrowDown from the first', ['ArrowDown', 0, 5], 1],
    ['ArrowRight from the last goes round', ['ArrowRight', 4, 5], 0], ['ArrowLeft from the first goes round', ['ArrowLeft', 0, 5], 4],
    ['ArrowUp from the third', ['ArrowUp', 2, 5], 1], ['Home', ['Home', 3, 5], 0], ['End', ['End', 1, 5], 4],
    ['Tab', ['Tab', 1, 5], null], ['a letter', ['a', 1, 5], null], ['a choice not in the group', ['ArrowRight', -1, 5], null],
    ['an empty group', ['ArrowRight', 0, 0], null],
  ];
  for (const [what, args, w] of want) { const got = choiceIndex(...args); if (got !== w) errors.push(`choice-groups: choiceIndex, ${what}: want ${w}, got ${got}`); }
  for (const m of ['metaKey', 'ctrlKey', 'altKey', 'shiftKey']) {
    const got = choiceIndex('ArrowRight', 1, 5, { [m]: true });
    if (got !== null) errors.push(`choice-groups: choiceIndex, ArrowRight with ${m}: want null, got ${got}`);
  }

  const MO = globalThis.MutationObserver;
  globalThis.MutationObserver = class { observe() {} };
  try {
    const { panel, radios, focused } = fakePanel(['None', 'Dots', 'Grid', 'Lines', 'Waves'], 2);
    choiceArrows(panel);
    const stops = radios.map((r) => r.tabIndex).join(',');
    if (stops !== '-1,-1,0,-1,-1') errors.push(`choice-groups: Pattern's Tab stops: want only the picked Grid at 0 (-1,-1,0,-1,-1), got ${stops}`);
    let stopped = false, prevented = false;
    const e = { key: 'ArrowRight', target: radios[2], preventDefault: () => { prevented = true; }, stopPropagation: () => { stopped = true; } };
    for (const f of panel.listeners.keydown || []) f(e);
    const on = radios.find((r) => r.attrs['aria-checked'] === 'true')?.name;
    if (on !== 'Lines') errors.push(`choice-groups: ArrowRight on Grid picks Lines, got ${on}`);
    if (focused()?.name !== 'Lines') errors.push(`choice-groups: ArrowRight on Grid puts the focus on Lines, got ${focused()?.name}`);
    if (!prevented || !stopped) errors.push('choice-groups: ArrowRight on a choice stops at the panel (preventDefault and stopPropagation)');
  } finally { globalThis.MutationObserver = MO; }
};
