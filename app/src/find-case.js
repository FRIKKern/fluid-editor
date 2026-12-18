// The canvas Find bar's Match Case and Whole Word switches (ours, not read on the oracle; find-blocks.js). Off, a match is
// any case and may stand inside a word; Match Case keeps to the same letters in the same case, Whole Word to the places
// where no letter or digit touches the match on either side; Pattern (.*) reads the box as a regular expression
// (find-pattern.js). The three choices are kept in this browser for the next bar.
import { matchSpans, fillWith } from './find-pattern.js';

const WORD = /[\p{L}\p{N}]/u;

// Every place needle starts in text, after one another: any case unless caseOn (and the same case only where
// lower-casing changes the text's length), and with wordOn only where no letter or digit stands on either side.
// One walk over the text (Knuth-Morris-Pratt) yields every place the needle starts, overlapping ones too, and the next
// one taken is the first at or after the last one's end (or, past a place Whole Word turned down, the next one). The old
// search began again one place on after each place turned down, so 40,000 'a' searched for half their length with
// Whole Word took about 0.1 s, and time grew with the square of the length.
export function matchAt(text, needle, { caseOn = false, wordOn = false, regexOn = false } = {}) {
  if (regexOn) return matchSpans(text, needle, { caseOn, wordOn }).map((s) => s.at);
  const t = String(text ?? ''), q = String(needle ?? ''), out = [];
  if (!q) return out;
  const fold = !caseOn && t.toLowerCase().length === t.length, hay = fold ? t.toLowerCase() : t, n = fold ? q.toLowerCase() : q;
  const m = n.length;
  if (m > hay.length) return out;
  // back[k]: the length of the longest proper border of n's first k + 1 code units.
  const back = new Int32Array(m);
  for (let k = 1, b = 0; k < m; k++) {
    while (b > 0 && n.charCodeAt(k) !== n.charCodeAt(b)) b = back[b - 1];
    if (n.charCodeAt(k) === n.charCodeAt(b)) b++;
    back[k] = b;
  }
  let from = 0;
  for (let j = 0, k = 0; j < hay.length; j++) {
    const c = hay.charCodeAt(j);
    while (k > 0 && c !== n.charCodeAt(k)) k = back[k - 1];
    if (c === n.charCodeAt(k)) k++;
    if (k < m) continue;
    k = back[m - 1];
    const i = j - m + 1;
    if (i < from) continue;
    const ok = !wordOn || (!WORD.test(t[i - 1] ?? '') && !WORD.test(t[i + m] ?? ''));
    if (ok) out.push(i);
    from = i + (ok ? m : 1);
  }
  return out;
}

// Each match as { at, len, groups, text }: a pattern's own length with how.regexOn, else the needle's.
export function spansAt(text, needle, how = {}) {
  if (how.regexOn) return matchSpans(text, needle, how);
  const len = String(needle ?? '').length, places = matchAt(text, needle, how);
  if (!places.length) return [];
  // The text read once for all its matches (not once per match, which made a long array of words quadratic).
  const t = String(text ?? '');
  return places.map((at) => ({ at, len, groups: [], text: t.slice(at, at + len) }));
}
// The words a match is swapped for: with how.regexOn, $1, $2 and $& filled from it; else put as typed.
export const putFor = (put, span, how = {}) => (how.regexOn ? fillWith(put, span) : put);

// The three toggle buttons, for the bar's markup after its box.
export function caseHtml({ caseOn = false, wordOn = false, regexOn = false } = {}) {
  return `<button type="button" class="find-case" data-find-case="caseOn" aria-pressed="${!!caseOn}" aria-label="Match Case" title="Match Case (Alt+C)">Aa</button>`
    + `<button type="button" class="find-case" data-find-case="wordOn" aria-pressed="${!!wordOn}" aria-label="Whole Word" title="Whole Word (Alt+W)"><span class="find-case-ab">ab</span></button>`
    + `<button type="button" class="find-case" data-find-case="regexOn" aria-pressed="${!!regexOn}" aria-label="Pattern" title="Pattern (Alt+R)">.*</button>`;
}

// The kept choices; a storage that is missing or throws gives all off, and a write it refuses is let go.
const KEY = 'fluid-editor:find-case:v1';
export function loadCase(store) {
  try {
    const v = JSON.parse((store ?? globalThis.localStorage)?.getItem(KEY) || 'null');
    return { caseOn: v?.caseOn === true, wordOn: v?.wordOn === true, regexOn: v?.regexOn === true };
  } catch { return { caseOn: false, wordOn: false, regexOn: false }; }
}
export function saveCase(how, store) {
  try { (store ?? globalThis.localStorage)?.setItem(KEY, JSON.stringify({ caseOn: !!how.caseOn, wordOn: !!how.wordOn, regexOn: !!how.regexOn })); } catch {}
}
