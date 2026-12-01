// Every name the app's code reads or writes is declared in its module, imported, or a browser or language global, so
// a function that calls a name nothing declares is red here, before anyone presses the key that runs it (#981 dropped
// editor.js's boxOf and #984 its import; group resize, group drag and Cmd+Shift+D threw at use, and check-app-modules
// cannot see it, since the uses are inside functions that never run at load).
// It parses every .js/.mjs under app/src and every inline <script type="module"> of an app/*.html page with the acorn
// that ships inside Node (no install), puts each declaration in its scope (var, let, const, function and class names,
// parameters, catch parameters, destructuring, imports; a function or var is seen from anywhere in its scope, as
// hoisting has it), and resolves every identifier reference up the scope chain, then against GLOBALS below.
// Not references: property names (a.b, { b: 1 }, class fields and methods), labels, import/export aliases, and the
// operand of typeof (typeof x === 'undefined' is how code asks whether a global is there).
// It prints, for each miss, "file:line: name is used but not declared or imported", and fails.
// acorn is Node's internal copy, so the script runs itself again with --expose-internals.
// Usage: node scripts/check-names.mjs [-v]   (-v lists which globals the code uses and any in GLOBALS it no longer does)
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

if (!process.execArgv.includes('--expose-internals')) {
  const r = spawnSync(process.execPath, ['--expose-internals', '--no-warnings', fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', timeout: 60000 });
  if (r.status !== 0) console.log(`check-names: ${r.error ? `did not finish (${r.error.code ?? r.error.message})` : r.signal ? `ended by ${r.signal}` : `exit ${r.status}`}`);
  process.exit(r.status ?? 1);
}

const started = performance.now();
const require = createRequire(import.meta.url);
let acorn;
try { acorn = require('internal/deps/acorn/acorn/dist/acorn'); } catch (e) {
  console.log(`check-names FAIL this Node (${process.version}) has no internal acorn to parse with: ${e.message}`);
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.join(root, 'app');
const verbose = process.argv.includes('-v');
const rel = (f) => path.relative(root, f);

// The language's own globals: what a fresh V8 context has (Object, Map, JSON, Intl, globalThis, undefined ...).
const language = new Set(vm.runInContext('Object.getOwnPropertyNames(globalThis)', vm.createContext({})));
// The browser globals the app reads as bare names: exactly those app/ used when this check came in, each a real
// window member (-v lists the ones in use, and any here no longer used). Add a name only when it is a window member
// the app now reads, never to hush a name the app means to declare or import.
const GLOBALS = new Set([
  // window, its objects and its numbers
  'window', 'document', 'navigator', 'location', 'history', 'performance', 'crypto', 'localStorage', 'sessionStorage',
  'indexedDB', 'innerWidth', 'innerHeight', 'scrollX', 'scrollY', 'CSS',
  // window functions
  'addEventListener', 'removeEventListener', 'dispatchEvent', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'queueMicrotask', 'structuredClone', 'fetch',
  'getComputedStyle', 'getSelection', 'matchMedia', 'scrollTo', 'createImageBitmap', 'atob', 'btoa',
  // constructors
  'Event', 'MouseEvent', 'KeyboardEvent', 'CSSAnimation', 'CSSTransition', 'DOMException', 'DOMParser', 'XMLSerializer',
  'DOMPoint', 'Range', 'NodeFilter', 'MutationObserver', 'IntersectionObserver', 'Image', 'Audio', 'ImageData', 'Blob', 'FormData',
  'FileReader', 'URL', 'URLSearchParams', 'TextEncoder', 'TextDecoder', 'AbortController',
]);

// The sources, as check-app-modules reads them: every .js/.mjs under app/src, and each app/*.html page's inline module
// scripts (a src= module outside app/src is read too). An inline one's lines count from the top of its page.
const sources = []; // { name, text, line0 }
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.m?js$/.test(e.name)) sources.push({ name: rel(p), text: fs.readFileSync(p, 'utf8'), line0: 0 });
  }
};
walk(path.join(app, 'src'));
let pages = 0;
for (const n of fs.readdirSync(app).filter((n) => n.endsWith('.html')).sort()) {
  const page = path.join(app, n), html = fs.readFileSync(page, 'utf8');
  pages++;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\btype\s*=\s*["']?module\b/i.test(m[1])) continue;
    const src = m[1].match(/\bsrc\s*=\s*["']?([^"'\s>]+)/i);
    if (!src) { sources.push({ name: rel(page), text: m[2], line0: html.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length - 1 }); continue; }
    const f = /^[a-z]+:/i.test(src[1]) ? null : path.join(src[1].startsWith('/') ? app : path.dirname(page), src[1].replace(/[?#].*$/, ''));
    if (f && fs.existsSync(f) && !sources.some((s) => s.name === rel(f))) sources.push({ name: rel(f), text: fs.readFileSync(f, 'utf8'), line0: 0 });
  }
}

const misses = [], used = new Map(); // used: global name -> count
let refCount = 0;
// The names a parsed program reads that none of its own scopes declare, and the names its top scope declares.
function freeNames(ast) {
  // Scopes: the module, each function (its parameters and var), each block, catch clause, loop head and class.
  const scope = (parent, fn = false) => ({ names: new Set(), parent, fn });
  const refs = [];
  const fnScope = (s) => { while (!s.fn) s = s.parent; return s; };
  // A binding pattern: each name it binds goes into `into`; a default value or a computed key is read in `s`.
  const bind = (p, into, s) => {
    if (!p) return;
    switch (p.type) {
      case 'Identifier': into.names.add(p.name); break;
      case 'ObjectPattern': for (const q of p.properties) { if (q.type === 'RestElement') bind(q.argument, into, s); else { if (q.computed) visit(q.key, s); bind(q.value, into, s); } } break;
      case 'ArrayPattern': for (const q of p.elements) bind(q, into, s); break;
      case 'RestElement': bind(p.argument, into, s); break;
      case 'AssignmentPattern': bind(p.left, into, s); visit(p.right, s); break;
      default: visit(p, s); // a member expression target (for (a.b of c)) is an expression
    }
  };
  // An assignment target that declares nothing ([a, b] = c, ({ a } = c), for (a of c)): its names are references.
  const target = (p, s) => {
    if (!p) return;
    switch (p.type) {
      case 'ObjectPattern': for (const q of p.properties) { if (q.type === 'RestElement') target(q.argument, s); else { if (q.computed) visit(q.key, s); target(q.value, s); } } break;
      case 'ArrayPattern': for (const q of p.elements) target(q, s); break;
      case 'RestElement': target(p.argument, s); break;
      case 'AssignmentPattern': target(p.left, s); visit(p.right, s); break;
      default: visit(p, s);
    }
  };
  // given: for a function called where it is written ((function (a, b = x) {})(1, 2)), the parameters a value is passed
  // for: their defaults never run, so what they name is not read (the published page's (${bindX})(document, ${f}) passes
  // the module's own f for a default that names it).
  const fn = (node, s, given = null) => {
    const f = scope(s, true);
    if (node.type === 'FunctionExpression' && node.id) f.names.add(node.id.name); // a named function expression sees its own name
    if (node.type !== 'ArrowFunctionExpression') f.names.add('arguments');
    node.params.forEach((p, i) => (given?.has(i) && p.type === 'AssignmentPattern' ? bind(p.left, f, f) : bind(p, f, f)));
    if (node.body.type === 'BlockStatement') for (const st of node.body.body) visit(st, f); else visit(node.body, f);
  };
  const children = (node, s) => {
    for (const k in node) {
      if (k === 'type' || k === 'loc' || k === 'start' || k === 'end') continue;
      const v = node[k];
      if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === 'string') visit(c, s); } else if (v && typeof v.type === 'string') visit(v, s);
    }
  };
  function visit(node, s) {
    if (!node) return;
    switch (node.type) {
      case 'Identifier': refs.push({ node, s }); return;
      case 'PrivateIdentifier': case 'Literal': case 'MetaProperty': case 'ThisExpression': case 'Super': case 'TemplateElement':
      case 'BreakStatement': case 'ContinueStatement': case 'DebuggerStatement': case 'EmptyStatement': case 'ExportAllDeclaration': return;
      case 'MemberExpression': visit(node.object, s); if (node.computed) visit(node.property, s); return;
      case 'Property': if (node.computed) visit(node.key, s); visit(node.value, s); return; // { a: x } and shorthand { x }: x is read
      case 'MethodDefinition': case 'PropertyDefinition': if (node.computed) visit(node.key, s); if (node.value) visit(node.value, scope(s, true)); return;
      case 'LabeledStatement': visit(node.body, s); return;
      case 'UnaryExpression': if (node.operator === 'typeof' && node.argument.type === 'Identifier') return; visit(node.argument, s); return;
      case 'ImportDeclaration': for (const sp of node.specifiers) s.names.add(sp.local.name); return;
      case 'ExportNamedDeclaration':
        if (node.declaration) visit(node.declaration, s);
        else if (!node.source) for (const sp of node.specifiers) visit(sp.local, s); // export { a as b }: a is read here
        return;
      case 'ExportDefaultDeclaration': visit(node.declaration, s); return;
      case 'VariableDeclaration': {
        const into = node.kind === 'var' ? fnScope(s) : s;
        for (const d of node.declarations) { bind(d.id, into, s); visit(d.init, s); }
        return;
      }
      case 'FunctionDeclaration': if (node.id) s.names.add(node.id.name); fn(node, s); return;
      case 'FunctionExpression': case 'ArrowFunctionExpression': fn(node, s); return;
      case 'CallExpression': {
        const c = node.callee;
        if (c.type !== 'FunctionExpression' && c.type !== 'ArrowFunctionExpression') { children(node, s); return; }
        const given = new Set();
        for (const [i, a] of node.arguments.entries()) { if (a.type === 'SpreadElement') break; if (!(a.type === 'Identifier' && a.name === 'undefined')) given.add(i); }
        fn(c, s, given);
        for (const a of node.arguments) visit(a, s);
        return;
      }
      case 'ClassDeclaration': case 'ClassExpression': {
        if (node.id && node.type === 'ClassDeclaration') s.names.add(node.id.name);
        const c = scope(s);
        if (node.id) c.names.add(node.id.name);
        visit(node.superClass, s);
        for (const el of node.body.body) el.type === 'StaticBlock' ? visit({ type: 'BlockStatement', body: el.body }, scope(c, true)) : visit(el, c);
        return;
      }
      case 'CatchClause': { const c = scope(s); bind(node.param, c, c); visit(node.body, c); return; }
      case 'BlockStatement': case 'StaticBlock': case 'SwitchStatement': case 'ForStatement': children(node, scope(s)); return;
      case 'ForInStatement': case 'ForOfStatement': {
        const f = scope(s);
        if (node.left.type === 'VariableDeclaration') visit(node.left, f); else target(node.left, f);
        visit(node.right, f); visit(node.body, f);
        return;
      }
      case 'AssignmentExpression': target(node.left, s); visit(node.right, s); return;
      default: children(node, s);
    }
  }
  const top = scope(null, true);
  for (const st of ast.body) visit(st, top);
  // Every declaration is in place now, so a name declared below its use (hoisting) resolves.
  const free = [];
  for (const { node, s } of refs) {
    refCount++;
    let at = s;
    while (at && !at.names.has(node.name)) at = at.parent;
    if (!at) free.push(node);
  }
  return { free, top: top.names };
}
const known = (n) => { if (!language.has(n) && !GLOBALS.has(n)) return false; used.set(n, (used.get(n) ?? 0) + 1); return true; };

const modules = new Map(); // app/src file -> { ast, text }, for the text scripts below
for (const { name, text, line0 } of sources) {
  let ast;
  try { ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', locations: true }); } catch (e) {
    misses.push(`${name}:${line0 + (e.loc?.line ?? 0)}: does not parse (${e.message}); check-app-modules names why`);
    continue;
  }
  if (!line0) modules.set(name, { ast, text });
  for (const node of freeNames(ast).free) if (!known(node.name)) misses.push(`${name}:${line0 + node.loc.start.line}: ${node.name} is used but not declared or imported`);
}

// The scripts the published page runs as text. A module builds them from its functions' own source: `(${bindX})(document)`
// puts bindX's text in the page, where none of its module's names exist (CODE_DOWNLOAD_SCRIPT's codeFileName called
// extOfMode there, and page.html never drew, #1113 to #1160). So each is rebuilt here as the page gets it, without running
// app code: every *_SCRIPT constant (a template, a string, an array joined, or an arrow returning a template), and every
// template that holds a <script> (exportPage), whose inline scripts are cut out. In a ${...}, a function of the module (or
// one it imports) becomes its source, a *_SCRIPT its text, a call of an arrow that returns a template that template, and
// anything else (data: JSON, numbers, parameters, conditions) a null. Each script is then parsed as a classic script and
// every name it reads must be declared in it, at the top of any of these scripts (they share the page's scope), or a
// global. It can't tell which scripts a given page carries, so a name one script declares at its top counts for all.
const fileText = (f) => modules.get(f)?.text ?? '';
const lineAt = (f, at) => fileText(f).slice(0, at).split('\n').length;
const index = new Map(); // file -> { decls: name -> node, imports: local -> { file, name } }
for (const [file, { ast }] of modules) {
  const decls = new Map(), imports = new Map();
  for (let st of ast.body) {
    if (st.type === 'ImportDeclaration') {
      const from = st.source.value.startsWith('.') ? rel(path.join(root, path.dirname(file), st.source.value)) : null;
      for (const sp of st.specifiers) if (from && sp.type === 'ImportSpecifier') imports.set(sp.local.name, { file: from, name: sp.imported.name ?? sp.imported.value });
      continue;
    }
    if (st.type === 'ExportNamedDeclaration' && st.declaration) st = st.declaration;
    if (st.type === 'FunctionDeclaration' && st.id) decls.set(st.id.name, st);
    if (st.type === 'VariableDeclaration') for (const d of st.declarations) if (d.id.type === 'Identifier' && d.init) decls.set(d.id.name, d.init);
  }
  index.set(file, { decls, imports });
}
// A name as the module at file sees it: the node that gives it its value, and the file that node is in.
const lookup = (file, name, hops = 0) => {
  const at = index.get(file);
  if (!at || hops > 8) return null;
  if (at.decls.has(name)) return { file, node: at.decls.get(name), name };
  const im = at.imports.get(name);
  return im ? lookup(im.file, im.name, hops + 1) : null;
};
const isFn = (n) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const NULL = [{ text: '(null)' }]; // (null)(null) still parses, where nullnull would be read as a name
// Pieces of text, each with the file and offset it came from (where there is one), so a miss names a line.
const building = new Set();
function value(file, node, isScript) {
  const key = `${file}:${node.start}`;
  if (building.has(key)) return NULL;
  building.add(key);
  try {
    if (isScript) { const r = script(file, node); if (r !== NULL) return r; }
    return isFn(node) ? [{ text: fileText(file).slice(node.start, node.end), file, at: node.start }] : NULL;
  } finally { building.delete(key); }
}
// What a *_SCRIPT's value is as text: a template, a string, ['a', ...[f, g].map(String)].join(sep), or an arrow's template.
function script(file, node) {
  if (node.type === 'TemplateLiteral') return template(file, node);
  if (node.type === 'Literal' && typeof node.value === 'string') return [{ text: node.value, file, at: node.start }];
  if (isFn(node) && node.body.type === 'TemplateLiteral') return template(file, node.body);
  if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && node.callee.property.name === 'join' && node.callee.object.type === 'ArrayExpression') {
    const sep = node.arguments[0]?.type === 'Literal' ? String(node.arguments[0].value) : ',';
    const parts = [];
    for (const el of node.callee.object.elements) {
      if (el?.type === 'SpreadElement' && el.argument.type === 'CallExpression' && el.argument.callee.type === 'MemberExpression' && el.argument.callee.object.type === 'ArrayExpression') {
        for (const x of el.argument.callee.object.elements) parts.push(x?.type === 'Identifier' ? named(file, x.name) : NULL);
      } else if (el) parts.push(el.type === 'Identifier' ? named(file, el.name) : script(file, el));
    }
    return parts.flatMap((p, i) => (i ? [{ text: sep }, ...p] : p));
  }
  return NULL;
}
// A *_SCRIPT or any other text constant (MAP_HOURS_TEXT, CHART_CHANGE_SOURCE) put inside another script is checked there,
// where the names around it are; it is not a script of its own then (inside).
const inside = new Set();
function named(file, name, within = true) {
  const hit = lookup(file, name);
  if (!hit) return NULL;
  if (within) inside.add(`${hit.file}:${hit.name}`);
  return value(hit.file, hit.node, !isFn(hit.node)); // ${f} of a function is its source, even of one that returns a template
}
function template(file, tpl) {
  const out = [];
  tpl.quasis.forEach((q, i) => {
    out.push({ text: q.value.cooked ?? q.value.raw, file, at: q.start });
    const e = tpl.expressions[i];
    if (!e) return;
    if (e.type === 'Identifier') out.push(...named(file, e.name));
    else if (e.type === 'CallExpression' && e.callee.type === 'Identifier') {
      const hit = lookup(file, e.callee.name);
      if (hit) inside.add(`${hit.file}:${hit.name}`);
      out.push(...(hit && isFn(hit.node) && hit.node.body.type === 'TemplateLiteral' ? value(hit.file, hit.node.body, true) : NULL));
    } else out.push(...NULL);
  });
  return out;
}
const built = []; // { label, file, line, pieces, text, key }
const addScript = (label, file, line, pieces, key) => built.push({ label, file, line, pieces, key, text: pieces.map((p) => p.text).join('') });
for (const [file, { decls }] of index) {
  for (const [name, node] of decls) if (/_SCRIPT$/.test(name)) addScript(name, file, lineAt(file, node.start), value(file, node, true), `${file}:${name}`);
}
for (const [file, { ast }] of modules) {
  const seen = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'TemplateLiteral' && node.quasis.some((q) => /<script\b/i.test(q.value.raw))) {
      const pieces = template(file, node), text = pieces.map((p) => p.text).join('');
      for (const m of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        const type = m[1].match(/\btype\s*=\s*["']?([^"'\s>]+)/i)?.[1];
        if (/\bsrc\s*=/i.test(m[1]) || (type && !/^(text\/javascript|application\/javascript|module)$/i.test(type)) || !m[2].trim()) continue;
        // The script's own pieces: cut the built text at the script's body.
        const from = m.index + m[0].indexOf('>') + 1, to = from + m[2].length, cut = [];
        let pos = 0;
        for (const p of pieces) {
          const a = pos, b = pos + p.text.length; pos = b;
          if (b <= from || a >= to) continue;
          const s0 = Math.max(a, from) - a, s1 = Math.min(b, to) - a;
          cut.push({ ...p, text: p.text.slice(s0, s1), at: p.at === undefined ? undefined : p.at + s0 });
        }
        addScript(`a <script> built at ${file}:${lineAt(file, node.start)}`, file, lineAt(file, node.start), cut);
      }
    }
    for (const k in node) {
      if (k === 'loc') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach(seen); else if (v && typeof v.type === 'string') seen(v);
    }
  };
  seen(ast);
}
const pageScripts = built.filter((b) => !inside.has(b.key));
const whereIs = (sc, offset) => {
  let pos = 0;
  for (const p of sc.pieces) {
    if (offset < pos + p.text.length) return p.file && p.at !== undefined ? `${p.file}:${lineAt(p.file, p.at + (offset - pos))}` : `${sc.file}:${sc.line}`;
    pos += p.text.length;
  }
  return `${sc.file}:${sc.line}`;
};
// Parse each; the page's own scope is every script's top. A piece that came from a file names its line there.
const pageTop = new Set(), parsedScripts = [];
for (const sc of pageScripts) {
  let ast;
  try { ast = acorn.parse(sc.text, { ecmaVersion: 'latest', sourceType: 'script', locations: true }); } catch (e) {
    const at = e.pos ?? 0, line = sc.text.slice(sc.text.lastIndexOf('\n', at - 1) + 1, sc.text.indexOf('\n', at) < 0 ? undefined : sc.text.indexOf('\n', at)).trim().slice(0, 160);
    misses.push(`${whereIs(sc, at)}: ${sc.label} does not parse as the published page gets it (${e.message}), at: ${line}`);
    continue;
  }
  const { free, top } = freeNames(ast);
  top.forEach((n) => pageTop.add(n));
  parsedScripts.push({ sc, free });
}
const textMisses = new Set();
for (const { sc, free } of parsedScripts) {
  for (const node of free) {
    if (pageTop.has(node.name) || known(node.name)) continue;
    textMisses.add(`${whereIs(sc, node.start)}: ${node.name} is used in ${sc.label}, which the published page runs as text, where nothing declares it`);
  }
}
misses.push(...textMisses);

for (const m of misses) console.log(m);
if (verbose) {
  console.log(`check-names globals the app uses: ${[...used].sort().map(([n, c]) => `${n} ${c}`).join(', ')}`);
  const stale = [...GLOBALS].filter((n) => !used.has(n));
  if (stale.length) console.log(`check-names in GLOBALS but not used: ${stale.join(', ')}`);
}
console.log(`check-names: ${sources.length} modules (app/src and the inline modules of ${pages} pages) and ${pageScripts.length} scripts the published page runs as text, ${refCount} name references${misses.length ? `, ${misses.length} not declared or imported` : ', each declared, imported or a global'}; ${Math.round(performance.now() - started)} ms`);
process.exit(misses.length ? 1 : 0);
