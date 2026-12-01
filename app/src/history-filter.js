// The Undo and Redo history's Filter box (ours): typing keeps the steps whose plain-words name holds every typed word,
// from the whole stack, each row with its place ('12 steps back'). Filtering stores nothing.

// names: the step names nearest first; gives [{ i, name }] for each name holding every word of query, any case.
export function filterSteps(names, query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const out = [];
  names.forEach((name, i) => { const low = String(name).toLowerCase(); if (words.every((w) => low.includes(w))) out.push({ i, name }); });
  return out;
}

// How long ago a step was, shown beside its name: under a minute 'now', then '2 min', '1 h', '3 d'.
export function agoText(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h` : `${Math.floor(h / 24)} d`;
}

// The place of the step a pick of row k (1 = nearest) takes the page to.
export const placeText = (k, side = 'undo') => `${k} ${k === 1 ? 'step' : 'steps'} ${side === 'redo' ? 'ahead' : 'back'}`;

// The box on top of menu. draw(query) redraws the rows below it; first() the first row; close() closes the menu with the
// focus back on its button. ArrowDown goes to the rows, Enter picks the first step row, Escape empties the box, then closes.
export function filterBox(menu, { draw, first, close }) {
  const wrap = document.createElement('div');
  wrap.className = 'undo-filter';
  wrap.style.cssText = 'padding:2px 8px 6px';
  wrap.innerHTML = '<input type="text" placeholder="Filter" aria-label="Filter steps" autocomplete="off" spellcheck="false" style="box-sizing:border-box;width:100%;height:28px;padding:0 8px;border:1px solid #d6d6d6;border-radius:3px;font:12px/1 \'Helvetica Neue\', Helvetica, Arial, sans-serif;color:#0e0e0e;outline-offset:-1px">';
  const input = wrap.firstElementChild;
  input.addEventListener('input', () => draw(input.value));
  input.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the menu's keys and the editor's shortcuts leave the typing alone
    if (e.key === 'ArrowDown') { e.preventDefault(); first(false)?.focus(); }
    else if (e.key === 'Enter') { e.preventDefault(); first(true)?.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); if (input.value) { input.value = ''; draw(''); } else close(); }
    else if (e.key === 'Tab') { e.preventDefault(); close(); }
  });
  menu.prepend(wrap);
  return { wrap, input };
}
