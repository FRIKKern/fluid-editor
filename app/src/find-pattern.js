// The canvas Find bar's Pattern switch (.*, ours, not read on the oracle; find-case.js): the box is read as a regular
// expression, 'Mon|Tue' finding either, and Replace fills $1, $2 and $& from each match. A pattern that does not read
// finds nothing and never throws; the bar says 'Pattern not valid' under the box.

const WORD = /[\p{L}\p{N}]/u;

function patternOf(needle, caseOn) {
  try { return new RegExp(String(needle ?? ''), caseOn ? 'g' : 'gi'); } catch { return null; }
}

// 'Pattern not valid' for a pattern that does not read, else ''.
export function patternProblem(needle) {
  return needle && !patternOf(needle, true) ? 'Pattern not valid' : '';
}

// Every match of the pattern needle in text, after one another: [{ at, len, found, groups }], groups the captured parts
// ('' for one that took no part). Any case unless caseOn; with wordOn only where no letter or digit stands on either side.
// An empty match is no match, so 'a*' finds nothing in 'bbb'.
export function matchSpans(text, needle, { caseOn = false, wordOn = false } = {}) {
  const t = String(text ?? ''), out = [], re = needle ? patternOf(needle, caseOn) : null;
  if (!re) return out;
  for (const m of t.matchAll(re)) {
    const at = m.index, len = m[0].length;
    if (!len || (wordOn && (WORD.test(t[at - 1] ?? '') || WORD.test(t[at + len] ?? '')))) continue;
    out.push({ at, len, found: m[0], groups: m.slice(1).map((g) => g ?? '') });
  }
  return out;
}

// The Replace box's words for one match: $1 to $9 its captured parts, $& the whole match, $$ a dollar sign.
export function fillWith(put, span) {
  return String(put ?? '').replace(/\$(\$|&|[1-9])/g, (all, k) => k === '$' ? '$' : k === '&' ? span.found ?? '' : span.groups?.[k - 1] ?? all);
}
