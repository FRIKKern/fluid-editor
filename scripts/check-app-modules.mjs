// Every ES module the app loads parses, resolves, links and loads, in plain Node with no browser, so an editor
// that cannot start is red here. It reads each app/*.html page's module scripts (src= and inline) and every .js
// file under app/src, and fails, naming the file, on:
// - a module that does not parse: a syntax error, or a name declared twice (2f008e36: editor.js imported a
//   boxOf beside its own);
// - an import of a file that is not there, or of a name the module does not export (a package name or URL is not
//   followed: a stand-in module exports what the app asks it for, and a note says so);
// - a binding read before its module ran: each page's modules, and the app modules each scripts/ file imports, run
//   once in that order in a sandbox where every global the source names is an inert stand-in (54bd391a: form-check.mjs
//   imported form-fields.js first, and the cycle through render.js ran promo-popup.js, which read THANKS, before it).
// Any other throw in the sandbox may come from a stand-in rather than the page, so it is listed as a note and
// never fails; each page's line says how many of its modules ran. Import cycles are counted (-v lists them); a cycle is legal until it reads early.
// node:vm modules need --experimental-vm-modules, so the script runs itself again with it.
// Usage: node scripts/check-app-modules.mjs [-v]
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!vm.SourceTextModule) {
  // A hard 60 s limit, so a load that starves the script's own timers still ends the chain, red.
  const r = spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', timeout: 60000 });
  if (r.status !== 0) console.log(`check-app-modules: ${r.error ? `did not finish (${r.error.code ?? r.error.message})` : r.signal ? `ended by ${r.signal}` : `exit ${r.status}`}`);
  process.exit(r.status ?? 1);
}

const started = performance.now();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.join(root, 'app');
const verbose = process.argv.includes('-v');
const errors = [], notes = [];
const rel = (f) => path.relative(root, f);
const finish = () => {
  for (const e of errors) console.log(`app-modules FAIL ${e}`);
  for (const n of verbose ? notes : notes.slice(0, 3)) console.log(`app-modules note ${n}`);
  if (notes.length > 3 && !verbose) console.log(`app-modules note ... ${notes.length - 3} more (-v lists them)`);
  process.exit(errors.length ? 1 : 0);
};
// A promise that settles, so a module that never finishes loading cannot hang the chain.
const within = (p, ms, what) => {
  let timer;
  return Promise.race([p, new Promise((_, no) => { timer = setTimeout(() => no(new Error(`${what} did not finish within ${ms / 1000} s`)), ms); })]).finally(() => clearTimeout(timer));
};

// The sources: every .js/.mjs under app/src, and each page's module scripts. An inline one is "<page>#module-N".
const source = new Map(), dirOf = new Map(), urlOf = new Map();
const add = (f, text, dir = path.dirname(f), url = pathToFileURL(f).href) => { source.set(f, text); dirOf.set(f, dir); urlOf.set(f, url); };
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.m?js$/.test(e.name)) add(p, fs.readFileSync(p, 'utf8'));
  }
};
walk(path.join(app, 'src'));
const files = [...source.keys()];
const externals = new Set(); // bare and URL specifiers: a stand-in module takes each one's place
// The file a specifier names, or why it names none. The pages are served from app/, so "/x" is app/x.
const resolve = (spec, from) => {
  if (!/^(\.{1,2})?\//.test(spec)) { externals.add(spec); return { file: `external:${spec}` }; }
  const bare = spec.replace(/[?#].*$/, '');
  const f = bare.startsWith('/') ? path.join(app, bare) : path.resolve(dirOf.get(from), bare);
  if (!source.has(f)) {
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return { why: `imports "${spec}", and ${rel(f)} is not there` };
    add(f, fs.readFileSync(f, 'utf8'));
  }
  return { file: f };
};
const pages = [];
for (const name of fs.readdirSync(app).filter((n) => n.endsWith('.html')).sort()) {
  const page = path.join(app, name), html = fs.readFileSync(page, 'utf8'), entries = [];
  let inline = 0;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\btype\s*=\s*["']?module\b/i.test(m[1])) continue;
    const src = m[1].match(/\bsrc\s*=\s*["']?([^"'\s>]+)/i);
    if (!src) { const f = `${page}#module-${++inline}`; add(f, m[2], app, `${pathToFileURL(page).href}#module-${inline}`); entries.push(f); continue; }
    if (/^[a-z]+:/i.test(src[1])) { notes.push(`${rel(page)}: <script type="module" src="${src[1]}"> is not checked (not a path)`); continue; }
    dirOf.set(page, app);
    const r = resolve(src[1].startsWith('/') || src[1].startsWith('.') ? src[1] : `./${src[1]}`, page);
    if (r.why) errors.push(`${rel(page)}: <script type="module"> ${r.why}`); else entries.push(r.file);
  }
  if (entries.length) pages.push({ page, entries });
}
if (!files.length || !pages.length) { errors.push(`nothing to check: ${files.length} modules under app/src, ${pages.length} pages with module scripts`); finish(); }

// 1. Every module parses. node --check on a file that does not names its line.
const where = (f) => {
  if (!fs.existsSync(f)) return '';
  const out = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  const line = `${out.stderr}`.match(/:(\d+)\s*\n/);
  return line ? `:${line[1]}` : '';
};
const parsed = vm.createContext({});
const modOf = new Map(), fileOf = new Map();
const parse = (f, context) => {
  const m = new vm.SourceTextModule(source.get(f), { identifier: urlOf.get(f), context, initializeImportMeta: (meta) => { meta.url = urlOf.get(f); } });
  fileOf.set(m, f);
  return m;
};
const specsOf = (m) => (m.moduleRequests ? m.moduleRequests.map((r) => r.specifier) : m.dependencySpecifiers);
const edges = new Map();
for (const f of source.keys()) { // a Map walk also visits a file resolve() adds from outside app/src
  try { modOf.set(f, parse(f, parsed)); } catch (e) { errors.push(`${rel(f)}${where(f)}: ${e.message}`); continue; }
  const to = [];
  for (const spec of specsOf(modOf.get(f))) {
    const r = resolve(spec, f);
    if (r.why) errors.push(`${rel(f)}: ${r.why}`); else to.push({ spec, file: r.file });
  }
  edges.set(f, to);
}
// A specifier that is not a path (a package name, a URL) gets a stand-in module exporting every name the app asks it
// for, so the rest still links and runs; its own code is not checked.
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const spec of externals) {
  const key = `external:${spec}`, wanted = new Set(['default']);
  const from = new RegExp(`\\b(?:import|export)\\s*(?:[\\w$]+\\s*,?)?\\s*(?:\\{([^}]*)\\})?\\s*from\\s*["']${esc(spec)}["']`, 'g');
  for (const text of [...source.values()]) for (const m of text.matchAll(from)) {
    for (const part of (m[1] ?? '').split(',')) { const n = part.trim().split(/\s+as\s+/)[0]; if (/^[A-Za-z_$][\w$]*$/.test(n)) wanted.add(n); }
  }
  add(key, `const s = globalThis.standIn;\nexport { ${[...wanted].map((n) => `s as ${n}`).join(', ')} };\n`, app, key);
  modOf.set(key, parse(key, parsed));
  edges.set(key, []);
  notes.push(`"${spec}" is not a path, so a stand-in takes its place and its own code is not checked`);
}
if (errors.length) finish();

// 2. Every import links: the name it asks for is exported. One root imports every module.
const all = [...source.keys()];
const linker = (spec, ref) => {
  if (!fileOf.has(ref)) return modOf.get(all[Number(spec.slice(2))]);
  return modOf.get(edges.get(fileOf.get(ref)).find((e) => e.spec === spec).file);
};
const everything = new vm.SourceTextModule(all.map((_, i) => `import "m:${i}";`).join('\n'), { context: parsed, identifier: 'check-app-modules:all' });
try { await everything.link(linker); } catch (e) {
  const miss = e.message.match(/requested module '([^']+)' does not provide an export named '([^']+)'/);
  const importers = miss ? [...edges].filter(([f, to]) => to.some((t) => t.spec === miss[1])
    && new RegExp(`\\b(import|export)\\s*\\{[^}]*\\b${esc(miss[2])}\\b[^}]*\\}\\s*from\\s*["']${esc(miss[1])}["']`).test(source.get(f))).map(([f]) => rel(f)) : [];
  errors.push(importers.length ? `${importers.join(', ')}: ${e.message}` : `a module under app/: ${e.message}`);
  finish();
}

// 3. Each page's modules run, in the page's order, with every global the source names an inert stand-in, and
// none reads a binding before its module ran. Names the fresh context already has (Object, Map, JSON) stay real.
const builtin = new Set(vm.runInContext('Object.getOwnPropertyNames(globalThis)', vm.createContext({})));
const names = new Set();
for (const text of source.values()) for (const [n] of text.matchAll(/[A-Za-z_$][\w$]*/g)) if (!builtin.has(n) && !(n in Object.prototype)) names.add(n);
// A step to a sibling or parent is null, so a walk ends after one node; a first or last child is still a node.
const walks = new Set(['nextSibling', 'previousSibling', 'nextElementSibling', 'previousElementSibling', 'parentNode', 'parentElement', 'offsetParent', 'host']);
const stand = new Proxy(function () {}, {
  get(_, k) {
    if (k === Symbol.toPrimitive) return (hint) => (hint === 'number' ? 0 : '');
    if (k === Symbol.iterator) return function* () {};
    if (typeof k === 'symbol') return undefined;
    // A settled promise: an await on a stand-in goes on at once, and a .then callback runs once, its throws kept out.
    if (k === 'then') return (ok) => { try { if (typeof ok === 'function') ok(undefined); } catch {} return stand; };
    if (k === 'getItem') return () => null; // storage holds nothing yet
    if (walks.has(k)) return null; // a DOM walk ends, as it does on a real page (page.html's nextSibling loop)
    return stand;
  },
  apply: () => stand,
  construct: () => stand,
  set: () => true,
  defineProperty: () => true,
  deleteProperty: () => true,
});
let running = '';
process.on('unhandledRejection', (e) => notes.push(`${running}: after load, ${e?.message ?? e}`));
const located = (e) => {
  const at = `${e?.stack}`.match(/(file:\/\/[^\s)]+?):(\d+):\d+/);
  return at ? `${rel(fileURLToPath(at[1].replace(/#.*/, '')))}${at[1].includes('#') ? at[1].replace(/.*#/, '#') : ''}:${at[2]}` : '';
};
// Import cycles, counted (Tarjan's strongly connected components).
const cycles = [];
{
  let index = 0;
  const idx = new Map(), low = new Map(), stack = [], on = new Set();
  const visit = (v) => {
    idx.set(v, index); low.set(v, index++); stack.push(v); on.add(v);
    for (const { file: w } of edges.get(v) ?? []) {
      if (!idx.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
    }
    if (low.get(v) === idx.get(v)) {
      const scc = [];
      let w;
      do { w = stack.pop(); on.delete(w); scc.push(w); } while (w !== v);
      if (scc.length > 1 || (edges.get(v) ?? []).some((e) => e.file === v)) cycles.push(scc);
    }
  };
  for (const f of edges.keys()) if (!idx.has(f)) visit(f);
}

// The plain-Node scripts load app modules too, each in its own process, and 54bd391a broke there first: form-check.mjs
// imported form-fields.js before render.js, so the cycle ran promo-popup.js ahead of form-fields.js. Which module of
// each cycle is entered first decides whether a cycle reads early, so a script runs only when that differs from every
// page and every script before it.
const sccOf = new Map();
cycles.forEach((c, n) => { for (const f of c) sccOf.set(f, n); });
const orderOf = (entries) => {
  const seen = new Set(), first = new Map();
  const visit = (f) => {
    if (seen.has(f)) return;
    seen.add(f);
    if (sccOf.has(f) && !first.has(sccOf.get(f))) first.set(sccOf.get(f), f);
    for (const { file } of edges.get(f) ?? []) visit(file);
  };
  entries.forEach(visit);
  return [...first].map(([n, f]) => `${n}:${f}`).sort().join('|');
};
const orders = new Set(pages.map((p) => orderOf(p.entries)));
const scriptRuns = [];
let scriptsSeen = 0;
const scriptsDir = path.join(root, 'scripts');
const scriptFiles = [];
const walkScripts = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walkScripts(p); else if (/\.m?js$/.test(e.name)) scriptFiles.push(p);
  }
};
if (fs.existsSync(scriptsDir)) walkScripts(scriptsDir);
for (const script of scriptFiles) {
  const entries = [];
  for (const [, spec] of fs.readFileSync(script, 'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["']((?:\.\.\/)+app\/src\/[^"']+\.m?js)["']/g)) {
    const f = path.resolve(path.dirname(script), spec);
    if (modOf.has(f) && !entries.includes(f)) entries.push(f);
  }
  if (!entries.length) continue;
  scriptsSeen++;
  const order = orderOf(entries);
  if (orders.has(order)) continue;
  orders.add(order);
  scriptRuns.push({ page: script, entries });
}

const ran = [];
for (const { page, entries } of [...pages, ...scriptRuns]) {
  const globals = {};
  for (const n of names) Object.defineProperty(globals, n, { value: stand, writable: true, configurable: true, enumerable: true });
  const context = vm.createContext(globals, { name: rel(page) });
  const mine = new Map();
  const get = (f) => { if (!mine.has(f)) mine.set(f, parse(f, context)); return mine.get(f); };
  running = rel(page);
  const seen = new Set();
  for (const f of entries) {
    const m = get(f);
    try {
      if (m.status === 'unlinked') await m.link((spec, ref) => get(edges.get(fileOf.get(ref)).find((e) => e.spec === spec).file));
      await within(m.evaluate({ timeout: 2000 }), 10000, `${rel(f)} on ${rel(page)}`);
    } catch (e) {
      const said = `${located(e)}: ${e?.message ?? e}`;
      if (seen.has(said)) continue;
      seen.add(said);
      if (e?.name === 'ReferenceError' && /before initialization/.test(e.message)) errors.push(`${said} while ${rel(page)} loads its modules (an import cycle ran this module before the one it reads)`);
      else notes.push(`${rel(page)} ${said} (thrown in the sandbox, where a stand-in global may be the cause; the modules after it did not run)`);
    }
  }
  const done = [...mine.values()].filter((m) => m.status === 'evaluated').length;
  if (pages.some((p) => p.page === page)) ran.push(`${rel(page)} ran ${done} of ${mine.size}`);
  else if (done < mine.size) notes.push(`${rel(page)}'s app modules ran ${done} of ${mine.size}`);
}

if (verbose) for (const c of cycles) console.log(`app-modules cycle ${c.map(rel).sort().join(' ')}`);

const imports = [...edges.values()].reduce((n, to) => n + to.length, 0);
console.log(`check-app-modules: ${files.length} modules under app/src parse, ${imports} imports link; ${ran.join(', ')}, and the app modules of ${scriptsSeen} scripts/ files (${scriptRuns.length} in a cycle order of their own)${errors.length ? '' : ' with no binding read early'}; ${cycles.length} import cycle${cycles.length === 1 ? '' : 's'} (largest ${Math.max(0, ...cycles.map((c) => c.length))} modules); ${Math.round(performance.now() - started)} ms`);
finish();
