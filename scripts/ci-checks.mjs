// The browser checks the hosted runners run, and which jobs a run gets: browser-checks.yml on main (all of them, or a
// hand-picked few) and pr-browser-checks.yml on a pull request (chrome-check, t11-check, edited checks and Add Block).
// Usage: node scripts/ci-checks.mjs main            (ONLY: a comma list of checks, blank for all; REF: the run's git ref)
//        node scripts/ci-checks.mjs pr <file>       (<file>: the PR's changed paths, as git diff --name-only -z)
// Each writes matrix=, sums= and sharded= to $GITHUB_OUTPUT; main writes its macOS jobs apart, as macos=, with linux_jobs= and macos_jobs=. Test: scripts/check-ci-checks.mjs
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

export const L = 'ubuntu-24.04', M = 'macos-15';
// name, extra args, job time limit in minutes, runner, and for a sharded check its shard count. Longest first, so they start first. A check that measures
// text in the editor's own font (Helvetica Neue, which Linux has no match for) or leans on a Mac key runs on macOS.
// text-check runs twice: its 2-min sample on Linux, its --full replay on macOS (Meta+u underlines only on a Mac).
// marks-check, code-check --full and standin-check run on Linux: their rows placed by Helvetica Neue text (5, 17 and 1)
// are named known misses there (fontRow in each script), and their macOS jobs, marks-font-check, code-font-check and
// standin-font-check (the script with --fonts), run only the parts that hold those rows and score them in full (about 2, 6
// and 1 min, from 52, 16 and 14). marks-font-check's parts (label reads, the top bar's tips, Font Packs) hold no fade or
// timer row (the bar's tips show with no delay), so it needs no timer-coalescing switch, which browser-checks turns off
// for a macOS marks-check only ("Fonts and Chrome").
// scrolling-check takes about 1.6 s a row on Linux and keeps growing (18 min at 607 rows; 20 min ran out at 638 of 647;
// 41 min at 1594 rows; 45 min ran out at 1661 of 1664; 44 min at 1752). So it runs as 6 shard jobs, shard k taking the
// parts whose place in its PARTS list is k-1 mod 6. A part runs whole in one shard, so the shards job turns red on a part
// over 15 min of rows (ci-shards.mjs): split it, as jumps was. At 1861 rows the parts took (s, run 46427598687): walk 610,
// blocks 164, follow 51, views 43, drag 505, keys 176, pause 56, falls 91, below 392, jumps 339, jumps2 395, refit 37,
// layouts 18, pages 37, so the shards take about 11.4, 4.9, 7.4, 6.4, 15.0 and 3.6 min of rows. 120 min each.
export const CHECKS = [
  ['scrolling-check', '', 120, L, 6],
  ['marks-check', '', 75, L], ['neworder-check', '--full', 60, L], ['textpush-check', '', 45, L],
  ['code-check', '--full', 40, L], ['mid-check', '', 40, M], ['row-check', '--full', 30, L],
  ['text-check', '--full', 60, M], ['text-check', '', 20, L], ['x6-check', '', 40, L], ['form-check', '', 30, L],
  ['dialog-check', '', 30, L], ['anim-check', '', 30, L], ['standin-check', '', 30, L],
  ['marks-font-check', '', 15, M], ['code-font-check', '', 20, M], ['standin-font-check', '', 15, M],
  ['t11-check', '', 30, L], ['block-design-check', '', 30, L], ['video-check', '', 30, L],
  ['shape-check', '', 30, L], ['snap-check', '', 30, L], ['paste-check', '--full', 20, L],
  // chrome-check took 18-19 min of its 20 at 926-952 rows (runs 48481464573, 48484698754) and timed out on #2052.
  // Then 1803 s of its 30 min at 1424 rows, all passing (runs 48761993425, 48767247275), on train 2 (#2091), and 1452 s
  // on a PR (run 48751534334). So it ran as 4 shards, as scrolling-check does, of its parts (chrome-check.mjs part()), the
  // toolbar part alone in shard 1 and the others round-robin. At 1806 rows two of the 4 took 1193 s of rows, 20.4 min a job
  // (run 49203433939), and shard 2 ran out of its 20 min on main (run 49199203827, #2166 and #2167). So it runs as 5 shards,
  // filled by each part's seconds (chrome-check.mjs SLOW): 751, 733, 714, 710 and 696 s of rows from that run's part
  // seconds, about 13 min a job, under a limit of 20 min each.
  ['chrome-check', '', 20, L, 5], ['section-check', '', 20, L], ['design-edit-check', '', 20, L],
  ['accordion-check', '', 20, L], ['accordion-styles-check', '', 20, L],
  ['tiles-check', '', 20, L], ['fold-check', '', 20, L], ['rows-fit-check', '', 20, L],
  ['resize-check', '', 20, L], ['image-check', '', 20, L], ['image-design-check', '', 20, L],
  ['image-effect-check', '', 20, L], ['image-editor-check', '', 20, L], ['image-import-check', '', 20, L],
  ['image-shape-check', '', 20, L], ['site-styles-check', '', 20, L], ['button-check', '', 20, L],
  ['menu-check', '', 20, L], ['gate-c', '', 20, L], ['near-check', '', 20, L], ['autoscroll-check', '', 20, L], ['coverage-check', '', 20, L],
];

const job = (check, args, minutes, os, shard = '') => ({ check, args: [args, shard && `--shard ${shard}`].filter(Boolean).join(' '), shard, minutes, joblimit: minutes + 5, os });

// The account's 5 macOS runners are shared by all its repos, and main's macOS jobs alone take about 150 min a run. So
// browser-checks runs its macOS jobs only on main, a train (a train/* branch: PRs batched to merge together) and a tag, and
// on main at most once every MAC_EVERY_H hours (macPlan). A run by hand on any other branch runs Linux jobs, plus the macOS
// job of each check named in its list (a check named is asked for; mid-check and the three *-font-check have no other job,
// and storing text-check's result needs its --full job). pr-browser-checks runs Linux only.
export const macOn = (ref = '') => ref === 'refs/heads/main' || ref.startsWith('refs/heads/train/') || ref.startsWith('refs/tags/');

// Main's macOS jobs by their job names, as browser-checks.yml names its check-macos jobs.
export const MAC_EVERY_H = 6;
export const MAC_JOBS = CHECKS.filter(([, , , os]) => os === M).map(([c, a]) => `${[c, a].filter(Boolean).join(' ')} (${M})`);

// runs: browser-checks' recent runs on main, newest first, each { id, sha, url, jobs: the API's jobs of its latest
// attempt }. The run whose macOS jobs say main's macOS is fresh: the newest run with all of MAC_JOBS started and none
// cancelled, the earliest of them less than MAC_EVERY_H hours before now. null (run them) when that run is older. A red
// macOS job counts: its verdict stands for MAC_EVERY_H hours, and red lists it. Until 2026-12-12 a red one ran every
// macOS job again on the next push, and as mid-check and text-check --full were red on every main run from 11 to 12
// December, the 6 h never held: 10 main runs a day each ran all five, about 1,355 macOS minutes. A run still waiting
// for a macOS runner, or with a macOS job cancelled, proves nothing and is passed over.
export function coveringRun(runs, now) {
  for (const r of runs) {
    const mac = (r.jobs ?? []).filter((j) => (j.labels ?? []).includes(M) || j.name?.endsWith(`(${M})`));
    const own = MAC_JOBS.map((n) => mac.find((j) => j.name === n));
    if (!own.every((j) => j?.started_at) || own.some((j) => j.conclusion === 'cancelled')) continue;
    const at = Math.min(...own.map((j) => Date.parse(j.started_at)));
    const red = own.filter((j) => j.status === 'completed' && !['success', 'skipped'].includes(j.conclusion)).map((j) => j.name);
    return now - at < MAC_EVERY_H * 36e5 ? { id: r.id, sha: r.sha, url: r.url, at, red } : null;
  }
  return null;
}

// Whether this browser-checks run gets its macOS jobs (mac), and why. api: { trainMerge(sha): whether the commit is a
// merged train/* PR, recentRuns(): as coveringRun takes them }; either may throw, and then the macOS jobs run: a skip
// needs a run that proves main's macOS is fresh. Always run: force_macos, a tag, a train branch, a train merged to main.
export async function macPlan({ ref = '', force = false, sha = '', now = Date.now(), api }) {
  if (force) return { mac: true, why: 'force_macos: every macOS job runs' };
  if (ref.startsWith('refs/tags/')) return { mac: true, why: `a tag (${ref.slice(10)}): every macOS job runs` };
  if (ref.startsWith('refs/heads/train/')) return { mac: true, why: 'a train branch: every macOS job runs' };
  if (ref !== 'refs/heads/main') return { mac: false, why: `no macOS jobs on ${ref.replace(/^refs\/heads\//, '')} (only main, train/* and tags run them)` };
  let last;
  try {
    if (await api.trainMerge(sha)) return { mac: true, why: 'a train merged to main: every macOS job runs' };
    last = coveringRun(await api.recentRuns(), now);
  } catch (e) {
    return { mac: true, why: `the last macOS run could not be read (${e.message}), so every macOS job runs` };
  }
  if (!last) return { mac: true, why: `no main run started the macOS jobs in the last ${MAC_EVERY_H} h` };
  const at = new Date(last.at).toISOString().replace('T', ' ').slice(0, 16);
  const red = last.red.length ? `; red there: ${last.red.join(', ')}` : '';
  return { mac: false, why: `macOS skipped, last run ${last.sha.slice(0, 7)} ${at} UTC${red}`, last };
}

// browser-checks: every check, or the ones named in only. mac false (see macOn) leaves out the macOS jobs of checks not
// named in only, and lists them in held. Throws on a name not in CHECKS.
export function mainPlan(only = [], mac = true) {
  const unknown = only.filter((n) => !CHECKS.some(([c]) => c === n));
  if (unknown.length) throw new Error(`not in the list: ${unknown.join(', ')}`);
  const include = [], sums = [], held = [];
  for (const [check, args, minutes, os, shards] of CHECKS.filter(([c]) => !only.length || only.includes(c))) {
    if (os === M && !mac && !only.includes(check)) { held.push([check, args].filter(Boolean).join(' ')); continue; }
    if (!shards) { include.push(job(check, args, minutes, os)); continue; }
    for (let k = 1; k <= shards; k++) include.push(job(check, args, minutes, os, `${k}-of-${shards}`));
    sums.push({ check, n: shards });
  }
  return { include, sums, held };
}

// pr-browser-checks. Every PR runs ALWAYS (picked 2026-12-01 for what broke main after a merge; t11-check takes about
// 5 min on Linux, so its PR limit is 12, not main's 30). On top, each check the PR edits, so a row a PR adds runs in that
// PR, not first on main: the file its npm script runs (scripts/<name>-check.mjs; textpush-check runs neworder-check.mjs
// --text, so an edit there runs both), or a scripts/ module that exactly one check in CHECKS imports
// (import ... from or import(), a relative path written in the check's own file; a module two check files share, like
// lib/near.mjs, picks neither; one file run by two checks, as marks-check.mjs is by marks-font-check, picks both). Only the check's Linux jobs run, with main's args and limits: a check with no Linux job
// (mid-check, marks-font-check, code-font-check, standin-font-check) and text-check's macOS half (--full) stay on main
// only, as does MAIN_ONLY. A sharded check in ALWAYS (chrome-check) runs every shard, and sums names it for the job that
// adds them up under the check's own job name. Another sharded check (scrolling-check) runs the shards holding the parts the PR edits: its module
// scripts/scrolling-<part>.mjs is part <part> (and <part>2, as jumps2), placed by the check's PARTS list; an edit to the
// check's own file, or a module no part is named for, runs every shard. EXTRA caps the jobs added, in the order git lists
// the changed paths; a check whose jobs don't fit is left out whole and named. A sharded check that runs every shard is in
// sums too.
export const ALWAYS = ['chrome-check', 't11-check'];
export const EXTRA = 6;
const PR_MINUTES = { 't11-check': 12 };
// Inputs that direct imports miss. marks-check loads its case directory at run time.
export const INPUTS = {
  'gate-c': (f) => f.startsWith('traces/') && f.endsWith('.json') && !f.startsWith('traces/retired/'),
  'marks-check': (f) => f === 'parity/marks-check.json' || /^scripts\/cases\/marks\/[^/]+\.mjs$/.test(f),
  'standin-check': (f) => f === 'parity/standin-check.json',
  'image-check': (f) => f === 'parity/image-check.json',
};
export const MAIN_ONLY = {
  // Its stored list moves with almost every feature, and a PR cannot store a new list (lists are stored by hosted runs on
  // main), so it held nearly every builder PR (2026-12-01 20:20).
  'coverage-check': 'its stored list is stored by runs on main',
};
const imports = (src) => [...src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => m[1]);

// #2405 broke three menu checks on main. marks-check alone took 59 minutes,
// so compare just the Add Block definitions when the large editor file changes.
const menuChecks = ['marks-check', 'standin-check', 'image-check'];
const placementChecks = [...menuChecks, 'tiles-check'];
const definitions = [
  /^function (?:landingRow|frameToLanded|addBlock|addPicked|addMenuHtml|updateAddMenu|closeAddMenu|openAddAt|showAddAt)\(.*?\) \{(?:.*\}$|[\s\S]*?^})/gm,
  /^const ADD_TYPES = \[[\s\S]*?^\];/gm,
  /^const (?:PHONE_ROWS|NEW_ALIGN) = \{[\s\S]*?\};/gm,
  /^const STANDIN_TYPES\s*=\s*\[[\s\S]*?\];/gm,
  // pickTile may wrap its call across lines or use a block with several statements.
  /^const pickTile\s*=\s*[^;=]*=>\s*(?:\{(?:.*};|[\s\S]*?^};)|[^;]*;)/gm,
  /^const addMenu = .*;$/gm,
  /^addBlockMenuKeys\(addMenu,[\s\S]*?}\);$/gm,
  /^bindFavStars\(addMenu,[\s\S]*?^}\);/gm,
  /^addMenu\.addEventListener\('(?:click|input)',[\s\S]*?^}\);/gm,
  /^bindAddBlockDrag\(addMenu, \{[\s\S]*?^}\);/gm,
  /^  const pill = chrome\.querySelector\(.*$/gm,
  /^  if \(act === '(?:add-block|add-after)'\) \{[\s\S]*?^  }/gm,
  /^  if \(btn\.dataset\.act === 'add'\) .*$/gm,
  /^  } else if \(act === 'sm-add'\) .*$/gm,
  /^    open: .*=> showAddAt\(.*$/gm,
];
// tiles-check opens the menu on empty space and drops a tile. Stop at the
// empty-space branch so double-click edits on existing blocks stay unrelated.
const tileSites = [
  /^  doc\.addEventListener\('dblclick', .*$/gm,
  /^function onDblClick\([\s\S]*?^  .*?\bopenAddAt\(.*$/gm,
  /^function atPointer\([\s\S]*?^}/gm,
  /^const unAddGrid = .*$/gm,
];
const placement = (src, patterns) => patterns.flatMap((re) => src?.match(re) ?? []).map((part) => {
  if (!part.startsWith('function addPicked(')) return part;
  // Ignore whole-line notes only up to the first possible multiline literal or block comment.
  const stop = part.search(/`|\/\*|\\\r?\n/);
  const plain = stop < 0 ? part : part.slice(0, stop);
  return plain.replace(/^[ \t]*\/\/.*\r?\n/gm, '') + part.slice(plain.length);
}).join('\n');

function menuJobs(file, read, readBase) {
  if (file === 'app/src/editor.js') {
    const before = readBase(file), after = read(file);
    const changed = (patterns) => placement(before, patterns) !== placement(after, patterns);
    if (changed(definitions)) return placementChecks;
    // Only marks, standin and tiles call fe.addBlock directly. Image clicks the menu.
    if (changed([/^    addBlock: .*$/gm])) return ['marks-check', 'standin-check', 'tiles-check'];
    return changed(tileSites) ? ['tiles-check'] : [];
  }
  if (file === 'app/src/editor-shell.css') {
    // marks measures the panel and tiles. The pointer jobs need reachable buttons.
    const rules = (css) => css?.match(/^[^{}\n]*(?:\.am-|\.sc-add-block\b|#add-block-menu\b|\[data-add\b)[^{}]*\{[^}]*\}/gm)?.join('\n');
    return rules(read(file)) !== rules(readBase(file)) ? ['marks-check', 'standin-check', 'tiles-check'] : [];
  }
  if (file === 'app/src/row-insert.js') {
    // The section menu starts at insertRows. If either boundary vanishes, run the checks.
    const insertion = (src) => {
      const at = src?.search(/^export function insertRows\(/m) ?? -1;
      return at < 0 ? null : src.slice(0, at);
    };
    const before = insertion(readBase(file));
    return before && before === insertion(read(file)) ? [] : menuChecks;
  }
  if (['app/src/block-kind.js', 'app/src/menus.js', 'app/src/phone-only.js'].includes(file)) return menuChecks;
  if (['app/src/recent-blocks.js', 'app/src/block-favs.js'].includes(file)) return placementChecks;
  if (file === 'app/src/add-block-fuzzy.js') return ['marks-check']; // Search for zzzz
  // standin sends real pointer presses. tiles drags and double-clicks. The
  // always-on chrome-check covers drawn boxes, menu keys and the Phone only switch.
  if (file === 'app/src/add-block-drag.js') return ['standin-check', 'tiles-check'];
  if (file === 'app/src/dblclick-add.js') return ['tiles-check'];
  return [];
}

// readBase is supplied by the PR workflow only. check-stored-cases uses this
// planner to find edited checks and must not count extra coverage as a case edit.
export function prPlan(changed, read, readBase) {
  const names = [...new Set(CHECKS.map(([c]) => c))];
  let npm = {};
  try { npm = JSON.parse(read('package.json') ?? '{}').scripts ?? {}; } catch {}
  const fileOf = (c) => /\bnode (scripts\/[\w./-]+\.mjs)\b/.exec(npm[c] ?? '')?.[1] ?? `scripts/${c}.mjs`;
  // A module's importers by check file: marks-check and marks-font-check both run marks-check.mjs, one importer.
  const importers = new Map();
  for (const name of names) {
    const src = read(fileOf(name));
    if (src === null) continue;
    for (const spec of imports(src)) {
      const p = posix.normalize(posix.join(posix.dirname(fileOf(name)), spec));
      if (!importers.has(p)) importers.set(p, new Set());
      importers.get(p).add(fileOf(name));
    }
  }
  const edited = new Map();
  for (const f of changed) {
    const own = names.filter((c) => fileOf(c) === f || INPUTS[c]?.(f));
    const only = importers.get(f)?.size === 1 ? [...importers.get(f)][0] : null;
    for (const by of own.length ? own : only ? names.filter((c) => fileOf(c) === only) : []) {
      if (!edited.has(by)) edited.set(by, []);
      edited.get(by).push(f);
    }
  }
  // Direct case edits get first claim on the six extra slots. Run each job once.
  if (readBase) {
    for (const f of changed) for (const name of menuJobs(f, read, readBase)) {
      if (!edited.has(name)) edited.set(name, []);
      edited.get(name).push(f);
    }
  }
  const lim = (c, m) => PR_MINUTES[c] ?? m;
  const include = [], sums = [];
  // A sharded check runs all its shards, and sums names it, for the job that adds them up (pr-browser-checks' "<check> (<os>)").
  const every = (check, args, minutes, os, shards) => {
    for (let k = 1; k <= shards; k++) include.push(job(check, args, lim(check, minutes), os, `${k}-of-${shards}`));
    sums.push({ check, n: shards, os });
  };
  for (const c of ALWAYS) for (const [check, args, minutes, os, shards] of CHECKS) {
    if (check !== c || os !== L) continue;
    if (shards) every(check, args, minutes, os, shards); else include.push(job(check, args, lim(check, minutes), os));
  }
  const picked = [];
  let extra = 0;
  for (const [check, files] of edited) {
    if (ALWAYS.includes(check)) { picked.push({ check, files, jobs: null, why: 'runs on every PR' }); continue; }
    if (MAIN_ONLY[check]) { picked.push({ check, files, jobs: null, why: `main only: ${MAIN_ONLY[check]}` }); continue; }
    const rows = CHECKS.filter(([c]) => c === check);
    const linux = rows.filter(([, , , os]) => os === L);
    if (!linux.length) { picked.push({ check, files, jobs: null, why: `main only: macOS only (${rows.map(([c, a]) => [c, a].filter(Boolean).join(' ')).join(', ')})` }); continue; }
    const jobs = [], sum = [];
    for (const [, args, minutes, os, shards] of linux) {
      if (!shards) { jobs.push(job(check, args, lim(check, minutes), os)); continue; }
      const parts = /\bconst PARTS = \[([^\]]*)\]/.exec(read(fileOf(check)) ?? '')?.[1].match(/[a-z0-9]+/g) ?? [];
      const stem = check.replace(/-check$/, '');
      const hit = new Set();
      let all = false;
      for (const f of files) {
        const part = new RegExp(`^scripts/${stem}-([a-z0-9]+)\\.mjs$`).exec(f)?.[1];
        const at = part ? parts.flatMap((p, i) => (p === part || p === `${part}2` ? [i] : [])) : [];
        if (!at.length) all = true;
        for (const i of at) hit.add((i % shards) + 1);
      }
      for (let k = 1; k <= shards; k++) if (all || hit.has(k)) jobs.push(job(check, args, lim(check, minutes), os, `${k}-of-${shards}`));
      if (all || hit.size === shards) sum.push({ check, n: shards, os });
    }
    const mac = rows.length > linux.length ? '; its macOS job stays on main' : '';
    if (extra + jobs.length > EXTRA) { picked.push({ check, files, jobs: null, why: `left out: over the cap of ${EXTRA} extra jobs (${jobs.length} more)${mac}` }); continue; }
    extra += jobs.length;
    include.push(...jobs);
    sums.push(...sum);
    picked.push({ check, files, jobs, why: `runs: ${jobs.map((j) => [j.check, j.args].filter(Boolean).join(' ')).join(', ')}${mac}` });
  }
  return { include, sums, picked };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, list] = process.argv.slice(2);
  const out = (s) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, s);
  if (mode === 'main') {
    const env = process.env, ref = env.REF || 'refs/heads/main', now = Date.now();
    const gh = async (path) => {
      if (!env.GITHUB_TOKEN || !env.GITHUB_REPOSITORY) throw new Error('no GITHUB_TOKEN or GITHUB_REPOSITORY');
      const r = await fetch(`${env.GITHUB_API_URL || 'https://api.github.com'}/repos/${env.GITHUB_REPOSITORY}/${path}`, { headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`${path.split('?')[0]}: HTTP ${r.status}`);
      return r.json();
    };
    const api = {
      trainMerge: async (sha) => (await gh(`commits/${sha}/pulls`)).some((p) => p.merged_at && p.head?.ref?.startsWith('train/')),
      // This workflow's runs on main created in the last 2 × MAC_EVERY_H h, newest first, but this one.
      recentRuns: async () => {
        const since = encodeURIComponent(`>=${new Date(now - 2 * MAC_EVERY_H * 36e5).toISOString()}`);
        const { workflow_runs: runs } = await gh(`actions/workflows/browser-checks.yml/runs?branch=main&per_page=30&created=${since}`);
        const got = [];
        for (const r of runs.filter((r) => String(r.id) !== env.GITHUB_RUN_ID && r.head_branch === 'main')) got.push({ id: r.id, sha: r.head_sha, url: r.html_url, jobs: (await gh(`actions/runs/${r.id}/jobs?filter=latest&per_page=100`)).jobs });
        return got;
      },
    };
    const why = await macPlan({ ref, force: env.FORCE === 'true', sha: env.SHA ?? '', now, api });
    let plan;
    try { plan = mainPlan((env.ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean), why.mac); } catch (e) { console.error(e.message); process.exit(1); }
    const { include, sums, held } = plan;
    // Two matrices: browser-checks runs the macOS jobs one at a time, the Linux ones up to 8 at a time.
    const linux = include.filter((j) => j.os !== M), macos = include.filter((j) => j.os === M);
    out(`matrix=${JSON.stringify({ include: linux })}\nmacos=${JSON.stringify({ include: macos })}\nlinux_jobs=${linux.length}\nmacos_jobs=${macos.length}\nsums=${JSON.stringify({ include: sums })}\nsharded=${sums.length ? 'yes' : 'no'}\n`);
    console.log(include.map((c) => `${c.check} (${c.os})`).join(', '));
    let line = `macOS: ${why.why}.`;
    if (why.last) line = `${why.why} ([run ${why.last.id}](${why.last.url}), ${((now - why.last.at) / 36e5).toFixed(1)} h ago). Main runs them at most every ${MAC_EVERY_H} h; to run them now: gh workflow run browser-checks -f force_macos=true.`;
    if (held.length) line += ` Left out: ${held.join(', ')}. Name a check to run its macOS job: -f checks=<name>.`;
    console.log(line);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `### Browser checks\n\n${line}\n`);
  } else if (mode === 'pr' && list) {
    const paths = readFileSync(list, 'utf8');
    const changed = paths.split(paths.includes('\0') ? '\0' : /\r?\n/).filter(Boolean);
    const root = fileURLToPath(new URL('..', import.meta.url));
    const read = (p) => { try { return readFileSync(posix.join(root, p), 'utf8'); } catch { return null; } };
    // The PR workflow checks out the merge commit and both parents.
    const readBase = (p) => execFileSync('git', ['show', 'HEAD^1:' + p], { cwd: root, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
    const { include, sums, picked } = prPlan(changed, read, readBase);
    out(`matrix=${JSON.stringify({ include })}\nsums=${JSON.stringify({ include: sums })}\nsharded=${sums.length ? 'yes' : 'no'}\n`);
    const lines = [`${changed.length} changed paths. Every PR: ${ALWAYS.join(', ')}.`, ...picked.map((p) => `- ${p.check} (${p.files.map((f) => JSON.stringify(f)).join(', ')}): ${p.why}`)];
    if (!picked.length) lines.push('No browser check edited.');
    for (const p of picked) if (p.why.startsWith('left out')) console.log(`::warning::${p.check} left out: over the cap of ${EXTRA} extra jobs. Run it by hand: gh workflow run browser-checks --ref ${process.env.GITHUB_HEAD_REF || '<branch>'} -f checks=${p.check}`);
    console.log(lines.join('\n'));
    console.log(`jobs: ${include.map((c) => [c.check, c.args].filter(Boolean).join(' ')).join(', ')}`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Browser checks on this PR\n\n${lines.join('\n')}\n`);
  } else {
    console.error('usage: node scripts/ci-checks.mjs main | pr <changed-paths-file>');
    process.exit(1);
  }
}
