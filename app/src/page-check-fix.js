// Check Page's heading Fix (ours, not read on the oracle): a 'Skipped heading level (H2 then H4)' row's Fix makes that
// heading one level below the one before it (the H4 an H3), a 'More than one H1' row's Fix makes that H1 an H2. Only the
// tag changes, as picking Heading 3 in the text bar would: the words, links, marks and attributes inside stay, and Site
// Styles draws the new level. Only a Text's own words are fixed; a heading elsewhere (a Markdown block, a Scrolling
// block's words) is only opened. Each Fix, and Fix all, is one undo step (page-check.js, editor.js).

const SKIPPED = /^Skipped heading level \(H([1-6]) then H([1-6])\)$/;

// The level a heading row's heading has and the level it should have, as { from, to }; any other row null.
export function headingFixOf(row) {
  const what = String(row?.what ?? '');
  if (what === 'More than one H1') return { from: 1, to: 2 };
  const m = SKIPPED.exec(what);
  return m && +m[2] > +m[1] + 1 ? { from: +m[2], to: +m[1] + 1 } : null;
}

// html with its index-th heading (h1-h6, in document order, counted from 0) made an h<to>, everything inside and its
// attributes kept. With from, only a heading that is still an h<from> changes. Anything else gives html back as it is.
export function fixHeadingHtml(html, index, to, from = null) {
  const s = String(html ?? '');
  const tag = /<(\/?)h([1-6])(?=[\s/>])/gi;
  let seen = -1, depth = 0, level = 0, start = -1;
  for (let m = tag.exec(s); m; m = tag.exec(s)) {
    if (start < 0) {
      if (m[1] || ++seen !== index) continue;
      if (from != null && +m[2] !== from) return s;
      start = m.index; level = +m[2]; depth = 1;
      continue;
    }
    if (+m[2] !== level) continue;
    depth += m[1] ? -1 : 1;
    if (depth) continue;
    const head = s.slice(start).replace(/^<h[1-6]/i, `<h${to}`);
    const close = m.index - start;
    return s.slice(0, start) + head.slice(0, close) + `</h${to}` + head.slice(close + 4);
  }
  return s;
}

// Every fixable heading row as { sid, bid, index, to }, in page order: what Fix all changes as one step.
export function fixAllPlan(rows) {
  const out = [];
  for (const r of rows || []) {
    const f = r?.bid && r.heading != null && headingFixOf(r);
    if (f) out.push({ sid: r.sid, bid: r.bid, index: r.heading, from: f.from, to: f.to });
  }
  return out;
}

// Applies a plan to the model's Text blocks (a stack's blocks too). Gives the ids of the sections it changed.
export function applyHeadingFixes(model, plan) {
  const changed = new Set();
  for (const p of plan || []) {
    const s = (model?.sections || []).find((x) => x.id === p.sid);
    const b = (s?.blocks || []).flatMap((x) => [x, ...(x.children || [])]).find((x) => x.id === p.bid);
    if (!b || b.type !== 'text' || b.textHtml != null || typeof b.html !== 'string') continue;
    const next = fixHeadingHtml(b.html, p.index, p.to, p.from);
    if (next !== b.html) { b.html = next; changed.add(s.id); }
  }
  return [...changed];
}
