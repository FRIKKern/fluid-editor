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
  'FileReader', 'URL', 'URLSearchParams', 'TextEncoder', 'AbortController',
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
for (const { name, text, line0 } of sources) {
  let ast;
  try { ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', locations: true }); } catch (e) {
    misses.push(`${name}:${line0 + (e.loc?.line ?? 0)}: does not parse (${e.message}); check-app-modules names why`);
    continue;
  }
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
  const fn = (node, s) => {
    const f = scope(s, true);
    if (node.type === 'FunctionExpression' && node.id) f.names.add(node.id.name); // a named function expression sees its own name
    if (node.type !== 'ArrowFunctionExpression') f.names.add('arguments');
    for (const p of node.params) bind(p, f, f);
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
  for (const { node, s } of refs) {
    refCount++;
    let at = s;
    while (at && !at.names.has(node.name)) at = at.parent;
    if (at) continue;
    if (language.has(node.name) || GLOBALS.has(node.name)) { used.set(node.name, (used.get(node.name) ?? 0) + 1); continue; }
    misses.push(`${name}:${line0 + node.loc.start.line}: ${node.name} is used but not declared or imported`);
  }
}

for (const m of misses) console.log(m);
if (verbose) {
  console.log(`check-names globals the app uses: ${[...used].sort().map(([n, c]) => `${n} ${c}`).join(', ')}`);
  const stale = [...GLOBALS].filter((n) => !used.has(n));
  if (stale.length) console.log(`check-names in GLOBALS but not used: ${stale.join(', ')}`);
}
console.log(`check-names: ${sources.length} modules (app/src and the inline modules of ${pages} pages), ${refCount} name references${misses.length ? `, ${misses.length} not declared or imported` : ', each declared, imported or a global'}; ${Math.round(performance.now() - started)} ms`);
process.exit(misses.length ? 1 : 0);
