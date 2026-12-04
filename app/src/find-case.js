// The canvas Find bar's Match Case and Whole Word switches (ours, not read on the oracle; find-blocks.js). Off, a match is
// any case and may stand inside a word; Match Case keeps to the same letters in the same case, Whole Word to the places
// where no letter or digit touches the match on either side; Pattern (.*) reads the box as a regular expression
// (find-pattern.js). The three choices are kept in this browser for the next bar.
import { matchSpans, fillWith } from './find-pattern.js';

const WORD = /[\p{L}\p{N}]/u;

// Every place needle starts in text, after one another: any case unless caseOn (and the same case only where
// lower-casing changes the text's length), and with wordOn only where no letter or digit stands on either side.
export function matchAt(text, needle, { caseOn = false, wordOn = false, regexOn = false } = {}) {
  if (regexOn) return matchSpans(text, needle, { caseOn, wordOn }).map((s) => s.at);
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

// Each match as { at, len, groups, text }: a pattern's own length with how.regexOn, else the needle's.
export function spansAt(text, needle, how = {}) {
  if (how.regexOn) return matchSpans(text, needle, how);
  const len = String(needle ?? '').length;
  return matchAt(text, needle, how).map((at) => ({ at, len, groups: [], text: String(text ?? '').slice(at, at + len) }));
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
