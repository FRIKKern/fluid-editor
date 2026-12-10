// scripts/cases/chrome/checks-flag-local.mjs: FLUID_CHECKS can turn off Exit's sandbox (published-seal.js, #1878) only on
// the browser checks' own server. With FLUID_CHECKS=1 scripts/serve.mjs puts <meta name="fe-checks-inline"> in
// page.html, and page.html?saved then draws in place, with the editor's origin. app/ is what a user is served (there is
// no build step). Every line of a tracked file that names the flag or the mark, or a piece of either, is a whole-line
// comment or one of the lines below, word for word: so only serve.mjs writes the mark, under the flag alone; only
// drawsInPlace reads it, and only page.html's shell line asks it; only the two browser-check workflows set the flag.
// serve.mjs reads no env but FLUID_PORT and FLUID_CHECKS, and binds 127.0.0.1. Then serve.mjs itself, started without
// the flag (or with 0), sends page.html?saved unmarked, and with 1, marked, so this sees a mark at all.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../../../', import.meta.url), MARK = 'fe-checks-inline', FLAG = 'FLUID_CHECKS';
// The flag, the mark, and pieces a name built from parts would show; in serve.mjs also its CHECKS, so no other line acts on it.
const NEEDLES = [FLAG, 'FLUID_CHE', "'CHECKS", '"CHECKS', '`CHECKS', 'checks-inline', 'fe-checks', 'drawsInPlace'];
const named = (f, l) => NEEDLES.some((n) => l.includes(n)) || (f === 'scripts/serve.mjs' && /\bCHECKS\b/.test(l));
const SHELL_LINE = 'if (keep && !sealed && !drawsInPlace(document)) { openShell(document, keyFor(slug)); await new Promise(() => {}); }';
const ALLOWED = {
  'scripts/serve.mjs': [`const CHECKS = process.env.${FLAG} === '1';`,
    `if (CHECKS && file === join(root, 'page.html') && !url.searchParams.has('fe-seal')) body = Buffer.from(String(body).replace('<head>', '<head>\\n<meta name="${MARK}">'));`,
    `if (CHECKS) console.warn(\`${FLAG}=1: page.html?saved draws in place, with this server's origin. For the browser checks only: never browse with it.\`);`],
  'app/src/published-seal.js': [`export const drawsInPlace = (doc) => !!doc.querySelector('meta[name="${MARK}"]');`],
  'app/page.html': ["import { sealedFrame, drawsInPlace, openShell, sealPage } from './src/published-seal.js';", SHELL_LINE],
  '.github/workflows/browser-checks.yml': [`${FLAG}: '1'`],
  '.github/workflows/pr-browser-checks.yml': [`${FLAG}: '1'`],
};
// These test files hold the flag and the mark as data; they change nothing a user is served.
const SKIP = new Set(['scripts/cases/chrome/checks-flag-local.mjs', 'scripts/cases/chrome-check/sealed-no-bypass.mjs']);
const STORED_LABEL = `"name": "no bypass: a server without ${FLAG} sends page.html?saved unmarked",`;

export default async ({ errors }) => {
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  const seen = new Set();
  for (const f of files) {
    if (SKIP.has(f) || (f.endsWith('.md') && !f.startsWith('app/'))) continue;
    let text; try { text = readFileSync(new URL(f, root), 'utf8'); } catch { continue; }
    if (text.includes('\0')) continue;
    for (const [i, raw] of text.split('\n').entries()) {
      const l = raw.trim();
      if (!named(f, l) || /^(\/\/|#|\*|<!--)/.test(l)) continue;
      // The hosted result records the no-bypass case's label as JSON data.
      if (f === 'parity/chrome-check.json' && l === STORED_LABEL) continue;
      if ((ALLOWED[f] || []).includes(l)) { seen.add(`${f}\n${l}`); continue; }
      errors.push(`checks flag: ${f}:${i + 1} names the checks flag or its mark on a line not allowed in checks-flag-local.mjs: ${l.slice(0, 160)}`);
    }
  }
  for (const [f, lines] of Object.entries(ALLOWED)) for (const l of lines) if (!seen.has(`${f}\n${l}`)) errors.push(`checks flag: ${f} should hold this line word for word: ${l.slice(0, 160)}`);
  const serve = readFileSync(new URL('scripts/serve.mjs', root), 'utf8');
  if (/process\.env(?!\.(?:FLUID_PORT|FLUID_CHECKS)\b)/.test(serve)) errors.push('checks flag: serve.mjs should read no env but process.env.FLUID_PORT and process.env.FLUID_CHECKS');
  if (!serve.includes(".listen(port, '127.0.0.1'")) errors.push('checks flag: serve.mjs should listen on 127.0.0.1 only');

  // serve.mjs itself: unmarked without the flag (and with FLUID_CHECKS=0), marked with FLUID_CHECKS=1.
  const fetchPage = async (flag) => {
    const env = { ...process.env }; delete env[FLAG]; if (flag !== undefined) env[FLAG] = flag;
    for (let tries = 0; tries !== 3; tries++) {
      const port = 20000 + Math.floor(Math.random() * 40000);
      const server = spawn(process.execPath, [new URL('scripts/serve.mjs', root).pathname, String(port)], { env, stdio: 'ignore' });
      try {
        for (let i = 0; i !== 40 && server.exitCode === null; i++) {
          try { return await (await fetch(`http://127.0.0.1:${port}/page.html?saved`)).text(); } catch { await new Promise((r) => setTimeout(r, 100)); }
        }
      } finally { server.kill(); }
    }
    return null;
  };
  const plain = await fetchPage(), off = await fetchPage('0'), on = await fetchPage('1');
  if (!plain?.includes('<head>') || plain.includes(MARK)) errors.push(`checks flag: serve.mjs without ${FLAG} should send page.html?saved unmarked`);
  if (!off?.includes('<head>') || off.includes(MARK)) errors.push(`checks flag: serve.mjs with ${FLAG}=0 should send page.html?saved unmarked`);
  if (!on?.includes(`<meta name="${MARK}">`)) errors.push(`checks flag: serve.mjs with ${FLAG}=1 should mark page.html?saved (else this check sees no mark at all)`);
};
