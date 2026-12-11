// Case files: the plain-Node checks whose cases were one long list that every feature appended to (check-chrome,
// check-search, check-anim, check-chart, mid-check, marks-check) also run one file per feature, so two PRs that add cases never edit the same lines and
// never conflict. A case file is scripts/cases/<check>/<feature>.mjs; its default export takes the helpers its check
// hands it and checks one feature:
//   chrome  ({ errors })        push a message for each problem
//   search  ({ errors, query }) query(ok, what) counts one query, and pushes what when ok is false
//   anim    ({ is })            is(what, ok), as in check-anim
//   chart   ({ is })            is(what, ok), as in check-chart
//   mid     ({ S, evalJs, pause, mouse, viewport, browser, groupCases })  push { name, diffs } to groupCases, as in mid-check
//   marks   ({ S, evalJs, goto, viewport, pause, mouse, browser, add, BASE })  add(what, ok, detail), as in marks-check
//   chrome-check ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, PORT, add })  add(what, ok, detail), after its inline rows
//   anim-check ({ add, knownMiss })  add(what, ok, detail) and knownMiss(what, why, detail), among its Follow rows
//   site-styles-check ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add })  add(what, ok, detail), after its inline rows
// They run in file-name order (a plain code-unit sort, the same on every machine), before the cases still written
// inline (mid-check's among its R2 cases). A .mjs file without a default function stops the check: a case file is never skipped.
// pick(name), when given, is asked for each file in that order, and a file it answers false for is loaded but not run: a
// shard of chrome-check (--shard k-of-N) runs only its share of the files, each file one of its parts.
import { existsSync, readdirSync } from 'node:fs';

export async function runCaseFiles(check, helpers, pick = () => true) {
  const dir = new URL(`../cases/${check}/`, import.meta.url);
  const names = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.mjs')).sort() : [];
  for (const name of names) {
    const mod = await import(new URL(name, dir).href);
    if (typeof mod.default !== 'function') throw new Error(`scripts/cases/${check}/${name}: its default export is not a function`);
    if (pick(name)) await mod.default(helpers);
  }
  return names.length;
}
