// scripts/cases/chrome/checks-flag-local.mjs: FLUID_CHECKS can turn off Exit's sandbox (published-seal.js, #1878) only on
// the browser checks' own server. With FLUID_CHECKS=1 scripts/serve.mjs puts <meta name="fe-checks-inline"> in
// page.html, and page.html?saved then draws in place, with the editor's origin. app/ is what a user is served (there is
// no build step), so: no tracked file but serve.mjs writes that mark and only published-seal.js reads it; no code but
// serve.mjs reads FLUID_CHECKS, and only the two browser-check workflows set it; serve.mjs marks only with the flag, and
// binds 127.0.0.1. Then serve.mjs itself, started without the flag, sends page.html?saved unmarked (and with it, marked).
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../../../', import.meta.url), MARK = 'fe-checks-inline', FLAG = 'FLUID_CHECKS';
const SELF = 'scripts/cases/chrome/checks-flag-local.mjs', BROWSER_CASE = 'scripts/cases/chrome-check/sealed-no-bypass.mjs';
// A line with its comment taken off: // in JS, # in YAML and shell; Markdown is prose throughout.
const code = (file, text) => (file.endsWith('.md') ? '' : text.split('\n').map((l) => (/\.(ya?ml|sh)$/.test(file) ? l.replace(/(^|\s)#.*$/, '') : l.replace(/(^|[^:'"`])\/\/.*$/, '$1'))).join('\n'));

export default async ({ errors }) => {
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  const markIn = [], flagIn = [];
  for (const f of files) {
    if (f === SELF || f === BROWSER_CASE) continue;
    let text; try { text = readFileSync(new URL(f, root), 'utf8'); } catch { continue; }
    if (text.includes('\0')) continue;
    const c = code(f, text);
    if (c.includes(MARK)) markIn.push(f);
    if (c.includes(FLAG)) flagIn.push(f);
  }
  const want = (what, got, allowed) => { const extra = got.filter((f) => !allowed.includes(f)); if (extra.length) errors.push(`checks flag: ${what} outside ${allowed.join(', ')}: ${extra.join(', ')}`); };
  want(`the ${MARK} mark appears`, markIn, ['scripts/serve.mjs', 'app/src/published-seal.js']);
  want(`${FLAG} appears in code`, flagIn, ['scripts/serve.mjs', '.github/workflows/browser-checks.yml', '.github/workflows/pr-browser-checks.yml']);
  const seal = code('x.js', readFileSync(new URL('app/src/published-seal.js', root), 'utf8'));
  if (seal.split(MARK).length !== 2 || !seal.includes(`querySelector('meta[name="${MARK}"]')`)) errors.push(`checks flag: published-seal.js should only look for the ${MARK} meta, once`);
  const serve = code('x.mjs', readFileSync(new URL('scripts/serve.mjs', root), 'utf8'));
  if (!serve.includes(`const CHECKS = process.env.${FLAG} === '1';`)) errors.push(`checks flag: serve.mjs should set CHECKS from process.env.${FLAG} === '1' alone`);
  const marking = serve.split('\n').filter((l) => l.includes(MARK));
  if (marking.length !== 1 || !/\bif \(CHECKS && /.test(marking[0])) errors.push(`checks flag: serve.mjs should write the ${MARK} mark on one line, under if (CHECKS && ...)`);
  if (!serve.includes(".listen(port, '127.0.0.1'")) errors.push('checks flag: serve.mjs should listen on 127.0.0.1 only');

  // serve.mjs itself: unmarked without the flag (and with FLUID_CHECKS=0), marked with FLUID_CHECKS=1, so this sees a mark.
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
