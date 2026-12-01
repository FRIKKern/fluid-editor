// The canvas Find bar's Match Case and Whole Word switches (ours, not read on the oracle; find-blocks.js). Off, a match is
// any case and may stand inside a word; Match Case keeps to the same letters in the same case, Whole Word to the places
// where no letter or digit touches the match on either side. The two choices are kept in this browser for the next bar.

const WORD = /[\p{L}\p{N}]/u;

// Every place needle starts in text, after one another: any case unless caseOn (and the same case only where
// lower-casing changes the text's length), and with wordOn only where no letter or digit stands on either side.
export function matchAt(text, needle, { caseOn = false, wordOn = false } = {}) {
  const t = String(text ?? ''), q = String(needle ?? ''), out = [];
  if (!q) return out;
  const fold = !caseOn && t.toLowerCase().length === t.length, hay = fold ? t.toLowerCase() : t, n = fold ? q.toLowerCase() : q;
  for (let i = hay.indexOf(n); i >= 0;) {
    const ok = !wordOn || (!WORD.test(t[i - 1] ?? '') && !WORD.test(t[i + n.length] ?? ''));
    if (ok) out.push(i);
    i = hay.indexOf(n, i + (ok ? n.length : 1));
  }
  return out;
}

// The two toggle buttons, for the bar's markup after its box.
export function caseHtml({ caseOn = false, wordOn = false } = {}) {
  return `<button type="button" class="find-case" data-find-case="caseOn" aria-pressed="${!!caseOn}" aria-label="Match Case" title="Match Case (Alt+C)">Aa</button>`
    + `<button type="button" class="find-case" data-find-case="wordOn" aria-pressed="${!!wordOn}" aria-label="Whole Word" title="Whole Word (Alt+W)"><span class="find-case-ab">ab</span></button>`;
}

// The kept choices; a storage that is missing or throws gives both off, and a write it refuses is let go.
const KEY = 'fluid-editor:find-case:v1';
export function loadCase(store) {
  try {
    const v = JSON.parse((store ?? globalThis.localStorage)?.getItem(KEY) || 'null');
    return { caseOn: v?.caseOn === true, wordOn: v?.wordOn === true };
  } catch { return { caseOn: false, wordOn: false }; }
}
export function saveCase(how, store) {
  try { (store ?? globalThis.localStorage)?.setItem(KEY, JSON.stringify({ caseOn: !!how.caseOn, wordOn: !!how.wordOn })); } catch {}
}
