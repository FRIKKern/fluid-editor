// Match Case and Whole Word for the canvas Find bar (find-blocks.js, ours): where a needle stands in a text under the two
// switches, the switches' markup, and the choice kept for the next bar in this browser.
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every place needle starts in text, left to right, never overlapping. caseOn: the same letters in the same case only, else
// any case; wordOn: only where a letter or digit stands on neither side ('art' in 'the art', not in 'start').
export function matchAt(text, needle, { caseOn = false, wordOn = false } = {}) {
  const out = [];
  if (!needle) return out;
  const body = esc(needle), re = new RegExp(wordOn ? `(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])` : body, caseOn ? 'gu' : 'giu');
  for (const m of String(text).matchAll(re)) out.push(m.index);
  return out;
}

// The two switches, after the Find box: Aa and a boxed ab, each pressed or not.
export function findOptsHtml(opts) {
  const one = (key, label, keys, face) => `<button type="button" class="find-blocks-opt" data-find-opt="${key}" aria-pressed="${!!opts[key]}" aria-label="${label}" title="${label} (${keys})">${face}</button>`;
  return one('caseOn', 'Match Case', 'Alt+C', 'Aa') + one('wordOn', 'Whole Word', 'Alt+W', '<span class="find-blocks-word">ab</span>');
}

// The switches as last left; a storage that cannot be read or written keeps them off.
const KEY = 'fluid-editor:find-opts:v1';
export function loadFindOpts(store = globalThis.localStorage) {
  try { const v = JSON.parse(store.getItem(KEY) || 'null'); return { caseOn: v?.caseOn === true, wordOn: v?.wordOn === true }; } catch { return { caseOn: false, wordOn: false }; }
}
export function saveFindOpts(opts, store = globalThis.localStorage) {
  try { store.setItem(KEY, JSON.stringify({ caseOn: !!opts.caseOn, wordOn: !!opts.wordOn })); } catch {}
}
