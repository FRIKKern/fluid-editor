// The canvas Find bar's Pattern switch (.*; ours, not read on the oracle; find-case.js): the box is read as a regular
// expression. 'Mon|Tue' finds either, '\d+ min' any minutes; Replace fills $1, $2 and $& from each match. A pattern that
// does not read finds nothing and the bar says so; an empty match is never a match.

const WORD = /[\p{L}\p{N}]/u;
const NOT_VALID = 'Pattern not valid';

// 'Pattern not valid' for a needle that is not a regular expression, else ''.
export function patternProblem(needle) {
  try { new RegExp(String(needle ?? '')); return ''; } catch { return NOT_VALID; }
}

// Every match of the pattern needle in text, after one another: [{ at, len, groups, text }], groups the captures ('' for
// one that took no part), text the whole match. Any case unless how.caseOn; with how.wordOn only where no letter or digit
// stands on either side. A pattern that does not read gives [].
export function matchSpans(text, needle, { caseOn = false, wordOn = false } = {}) {
  const t = String(text ?? ''), q = String(needle ?? ''), out = [];
  if (!q || patternProblem(q)) return out;
  for (const m of t.matchAll(new RegExp(q, caseOn ? 'g' : 'gi'))) {
    const at = m.index, len = m[0].length;
    if (!len) continue;
    if (wordOn && (WORD.test(t[at - 1] ?? '') || WORD.test(t[at + len] ?? ''))) continue;
    out.push({ at, len, groups: m.slice(1).map((g) => g ?? ''), text: m[0] });
  }
  return out;
}

// put with $1 to $9 filled from span's groups, $& with the whole match and $$ as one $; a $n past the groups stays as typed.
export function fillWith(put, span) {
  return String(put ?? '').replace(/\$([$&]|\d)/g, (all, k) => (k === '$' ? '$' : k === '&' ? span.text ?? '' : span.groups?.[+k - 1] ?? all));
}
