// The rows a browser check says it runs: a line `const CASES = <n>;` in the script its npm script runs, or
// `const <NAME>_CASES = <n>;` (the check's name without -check, in capitals, - as _). Plain CASES counts only in a script
// named after its check. The second form is for a script run under another name (neworder-check.mjs runs textpush-check
// with --text: TEXTPUSH_CASES; replay.mjs runs gate-c: GATE_C_CASES) and a script that already has a CASES list
// (rows-fit-check: ROWS_FIT_CASES, text-check: TEXT_CASES).
// Read by scripts/check-cases-total.mjs (the stored total must equal it) and by scripts/ci-count.mjs and
// scripts/ci-shards.mjs (a run's total must equal it), so a stored file can't fall behind the rows a check runs.
// read(path): a repo file's text, or null. Returns { file, name, cases } (cases null when the script has no such line),
// or null when the check has no script.
export const casesName = (check) => `${check.replace(/-check$/, '').toUpperCase().replace(/-/g, '_')}_CASES`;

export function casesOf(check, read) {
  let npm = {};
  try { npm = JSON.parse(read('package.json') ?? '{}').scripts ?? {}; } catch {}
  const file = /\bnode (scripts\/[\w./-]+\.mjs)\b/.exec(npm[check] ?? '')?.[1] ?? `scripts/${check}.mjs`;
  const src = read(file);
  if (src === null) return null;
  for (const name of [...(file === `scripts/${check}.mjs` ? ['CASES'] : []), casesName(check)]) {
    const m = new RegExp(`^const ${name} = (\\d+);`, 'm').exec(src);
    if (m) return { file, name, cases: Number(m[1]) };
  }
  return { file, name: null, cases: null };
}
