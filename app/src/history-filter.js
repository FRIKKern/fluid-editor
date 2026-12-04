// The Undo and Redo history's Filter box and step times (ours; step-labels.js undoHistoryMenu draws them). Typing keeps
// the steps whose plain-words name holds every typed word, from the whole stack; each row shows how long ago its step was.
// Filtering stores nothing. No page needed to load: node scripts/check-search.mjs reads filterSteps and agoText.

// names: step names nearest first; gives [{ i, name }] for each name holding every word of query, any case.
export function filterSteps(names, query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const out = [];
  names.forEach((name, i) => { const n = String(name).toLowerCase(); if (words.every((w) => n.includes(w))) out.push({ i, name }); });
  return out;
}

// How long ago, in ms: 'now' under a minute, then '2 min', '1 h', '3 d', each rounded down.
export function agoText(ms) {
  const s = Math.max(0, Number(ms) || 0) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  return `${Math.floor(s / 86400)} d`;
}

// A filtered row's place: the pick takes n steps.
export const placeText = (n, side = 'undo') => `${n} ${n === 1 ? 'step' : 'steps'} ${side === 'redo' ? 'ahead' : 'back'}`;

export const FILTER_BOX = '<div class="undo-filter" style="padding:4px 8px 6px;border-bottom:1px solid #e7e7e7"><input type="search" placeholder="Filter" aria-label="Filter steps" autocomplete="off" spellcheck="false" style="box-sizing:border-box;width:100%;font:inherit;font-size:12px;padding:3px 6px;border:1px solid #c9c9c9;border-radius:3px"></div>';
export const NO_STEPS = '<div role="separator" class="undo-none" style="padding:6px 12px;font-size:12px;color:#8a8a8a;cursor:default">No steps</div>';

// A row's time (and place) sits beside its name as drawn text only, so the row's own text stays its name.
export function filterStyle(doc = document) {
  if (doc.getElementById('undo-filter-css')) return;
  const s = doc.createElement('style');
  s.id = 'undo-filter-css';
  s.textContent = '[data-ago]::after{content:attr(data-ago);margin-left:auto;padding-left:12px;flex:none;font-size:11px;color:#8a8a8a;white-space:nowrap}';
  doc.head.append(s);
}
