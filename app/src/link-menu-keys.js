// The link editor's kind menu from the keyboard: Enter, Space or ArrowDown on the pill opens it on the current kind;
// ArrowDown and ArrowUp go round the kinds that are on (File is off), Home and End to the ends, a letter to the kind
// starting with it; Enter or Space picks as a press does, and Escape closes the menu alone, the focus back on the pill.
// Ours, not read on the oracle.
const kinds = (pop) => [...pop.querySelectorAll('.lk-kind')].filter((k) => !k.disabled);

export function setLinkMenu(pop, open) {
  const menu = pop.querySelector('.lk-menu'), pill = pop.querySelector('.lk-pill');
  if (!menu || !pill) return;
  menu.hidden = !open;
  pill.setAttribute('aria-expanded', String(open));
}

// The kind's first field: Enter link, Email address or Phone number.
export const firstLinkField = (pop) => pop.querySelector('.lk-input, input[data-f]');

// Handles a key on the pill or in the menu; true when it was the menu's. open() shows the menu as a press does,
// pick(kind) switches the kind as a press on its row does.
export function onLinkMenuKey(e, pop, { open, pick }) {
  if (e.metaKey || e.ctrlKey || e.altKey) return false;
  const menu = pop.querySelector('.lk-menu');
  if (!menu) return false;
  const onPill = !!e.target.closest?.('.lk-pill'), inMenu = !!e.target.closest?.('.lk-menu');
  if (!onPill && !inMenu) return false;
  const stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Escape' && !menu.hidden) {
    stop();
    setLinkMenu(pop, false);
    pop.querySelector('.lk-pill').focus();
    return true;
  }
  if (onPill) {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowDown') return false;
    stop();
    if (!menu.hidden && e.key !== 'ArrowDown') { setLinkMenu(pop, false); return true; }
    if (menu.hidden) open();
    const all = kinds(pop);
    (all.find((k) => k.dataset.kind === pop.dataset.kind) || all[0])?.focus();
    return true;
  }
  const all = kinds(pop), at = all.indexOf(e.target.closest('.lk-kind'));
  const go = (i) => { stop(); all[(i + all.length) % all.length]?.focus(); return true; };
  if (e.key === 'ArrowDown') return go(at < 0 ? 0 : at + 1);
  if (e.key === 'ArrowUp') return go(at < 0 ? all.length - 1 : at - 1);
  if (e.key === 'Home') return go(0);
  if (e.key === 'End') return go(all.length - 1);
  if ((e.key === 'Enter' || e.key === ' ') && at >= 0) {
    stop();
    pick(all[at].dataset.kind);
    setLinkMenu(pop, false);
    firstLinkField(pop)?.focus();
    return true;
  }
  if (e.key.length === 1 && /\S/.test(e.key)) {
    const ch = e.key.toLowerCase(), n = all.length;
    for (let s = 1; s <= n; s++) {
      const k = all[((at < 0 ? -1 : at) + s + n) % n];
      if (k.textContent.trim().toLowerCase().startsWith(ch)) return go(all.indexOf(k));
    }
    stop();
    return true;
  }
  return false;
}
