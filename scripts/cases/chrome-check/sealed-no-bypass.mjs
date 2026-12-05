// scripts/cases/chrome-check/sealed-no-bypass.mjs: Exit and Preview Export as a user gets them (#1878, published-seal.js; ours).
// CI runs chrome-check against a server with FLUID_CHECKS=1, which marks page.html so ?saved draws in place. These rows
// start a second scripts/serve.mjs with FLUID_CHECKS unset, on a port of its own, and open both paths there:
// page.html?saved with no fe-seal, and Preview Export from that server's editor. For each: the page draws in a frame
// sandboxed without allow-same-origin; it draws its Save with the site footer and the Announcement Bar kept for the
// whole site; and an author script in it (lib/seal-probe.mjs) reaches none of the editor's localStorage, cookies,
// opener, parent or top. Exit's Edit page then opens the editor through the shell.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sealProbe, sealSteps } from '../../lib/seal-probe.mjs';

const KEY = 'fluid-editor:model:v2', FOOTER_KEY = 'fluid-editor:footer:v1', ANNOUNCE_KEY = 'fluid-editor:announcement:v1';
const MARKS = ['fe-mark-save', 'fe-mark-footer', 'fe-mark-bar'];
const L = { z: 1, justify: 'flex-start', align: 'flex-start' };
const section = (id, html) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 },
  blocks: [{ id: `${id}c`, type: 'code', html, layout: { desktop: { area: [1, 2, 4, 10], ...L }, mobile: { area: [1, 2, 4, 10], ...L } } }] });
const page = { version: 1, title: 'Shared Page', footer: [], sections: [section('ps', `<p>fe-mark-save</p><script>${sealProbe(false, MARKS)}</script>`)] };
// This origin's Save, site footer and Announcement Bar, and a canary in its localStorage and cookie.
const seed = `(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))});
  localStorage.setItem('${FOOTER_KEY}', ${JSON.stringify(JSON.stringify([section('fs', '<p>fe-mark-footer</p>')]))});
  localStorage.setItem('${ANNOUNCE_KEY}', ${JSON.stringify(JSON.stringify({ on: true, message: 'fe-mark-bar' }))});
  localStorage.setItem('fe-canary', 'canary-ls'); document.cookie = 'fe-canary=canary-ck; path=/'; return '1'; })()`;
const unseed = `(() => { localStorage.clear(); sessionStorage.clear(); document.cookie = 'fe-canary=; path=/; max-age=0'; return '1'; })()`;
const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const marked = (p) => !!p?.marks && MARKS.every((m) => p.marks[m] === true);
const sealedFlags = (s) => { const f = String(s || '').split(/\s+/); return f.includes('allow-scripts') && !f.includes('allow-same-origin') && !f.some((x) => /top-navigation(?!-to-custom)/.test(x)); };

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, PORT, add }) => {
  const port = PORT + 1000 <= 65535 ? PORT + 1000 : PORT - 1000, B = `http://127.0.0.1:${port}`;
  const env = { ...process.env }; delete env.FLUID_CHECKS;
  const server = spawn(process.execPath, [fileURLToPath(new URL('../../serve.mjs', import.meta.url)), String(port)], { env, stdio: 'ignore' });
  try {
    let html = '';
    for (let i = 0; i !== 50 && !html; i++) { try { html = await (await fetch(`${B}/page.html?saved`)).text(); } catch { await pause(200); } }
    add('no bypass: a server without FLUID_CHECKS sends page.html?saved unmarked', !!html && html.includes('<head>') && !html.includes('fe-checks-inline'), `port ${port}, ${html.length} bytes`);

    // Exit: page.html?saved, no fe-seal.
    viewport(S, 1600, 1000); cleanStart(S, B); evalJs(S, seed);
    goto(S, `${B}/page.html?saved`);
    let shell = false;
    try { waitFor(S, `(() => document.documentElement.dataset.sealed === 'shell')()`, 20); shell = true; } catch {}
    if (shell) evalJs(S, `(() => { window.__probe = null; addEventListener('message', (e) => { if (e.source === document.querySelector('iframe.fe-sealed-page')?.contentWindow && e.data && e.data.feProbe) window.__probe = e.data.feProbe; }); return '1'; })()`);
    try { waitFor(S, `(() => !!window.__probe && document.documentElement.dataset.sealedDrawn === 'true' && ${JSON.stringify(MARKS)}.every((m) => window.__probe.marks && window.__probe.marks[m]))()`, 30); } catch {}
    const r = json(evalJs(S, `(() => { const f = document.querySelector('iframe.fe-sealed-page'); let doc = 'none'; try { doc = f ? (f.contentDocument === null ? 'null' : 'readable') : 'none'; } catch (e) { doc = 'threw'; }
      return JSON.stringify({ probe: window.__probe || null, inline: !!document.querySelector('meta[name="fe-checks-inline"]'), sandbox: f ? f.getAttribute('sandbox') : null, doc, frames: document.querySelectorAll('iframe').length,
        ls: localStorage.getItem('fe-canary'), pwned: localStorage.getItem('fe-pwned'), cookie: document.cookie }); })()`));
    // Edit page: 16 px from the left and bottom edges, about 33 px tall.
    mouse(S, 'move', 50, 966); await pause(40); mouse(S, 'down', 50, 966, { buttons: 1 }); await pause(30); mouse(S, 'up', 50, 966);
    let edit = '';
    try { waitFor(S, `(() => location.pathname.endsWith('/index.html') && !!window.fe)()`, 20); edit = String(evalJs(S, `(() => location.origin + location.pathname)()`)); } catch {}
    evalJs(S, unseed);
    const exit = [
      ['page.html?saved is a shell, unmarked, around one frame sandboxed with allow-scripts and without allow-same-origin, whose document it cannot read',
        shell && !r.inline && r.frames === 1 && sealedFlags(r.sandbox) && r.doc === 'null'],
      ...sealSteps(r.probe, 'Exit'),
      ['the sealed page draws its Save, the site footer and the Announcement Bar', marked(r.probe)],
      ["the editor's own localStorage and cookie keep their values, and nothing was written to it", r.ls === 'canary-ls' && r.pwned === null && String(r.cookie).includes('fe-canary=canary-ck')],
      ['a real press on Edit page opens the editor through the shell', edit === `${B}/index.html`],
    ];
    for (const [name, ok] of exit) add(`no bypass: Exit: ${name}`, !!ok, JSON.stringify({ ...r, edit }));

    // Preview Export from this server's editor, opened on the same Save.
    viewport(S, 1600, 1000); cleanStart(S, B); evalJs(S, seed);
    goto(S, `${B}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
    evalJs(S, `(() => { const o = window.open; window.open = (...a) => (window.__previewTab = o.apply(window, a)); fe.select(null); document.body.classList.add('dev-tools'); document.getElementById('dev-toggle').click(); return 1; })()`); await pause(200);
    browser(S, 'click', '#export-preview');
    // The new tab may come first in Chrome's page list, so these calls may run in the tab itself (as chrome-check's own row).
    const tab = `(window.__previewTab || (document.documentElement.dataset.fePreview === 'export' ? window : null))`;
    let opened = false;
    try { waitFor(S, `(() => { try { const w = ${tab}; return !!w && w.document.documentElement.dataset.fePreview === 'export' && !!w.document.documentElement.dataset.shown; } catch (e) { return false; } })()`, 60); opened = true; } catch {}
    const first = json(evalJs(S, `(() => { const w = ${tab}; if (!w) return JSON.stringify({ none: true }); const d = w.document, f = d.querySelector('iframe');
      w.__probe = null; w.addEventListener('message', (e) => { if ([...d.querySelectorAll('iframe')].some((x) => x.contentWindow === e.source) && e.data && e.data.feProbe) w.__probe = e.data.feProbe; });
      let doc = 'none'; try { doc = f ? (f.contentDocument === null ? 'null' : 'readable') : 'none'; } catch (e) { doc = 'threw'; }
      return JSON.stringify({ title: d.title, url: w.location.href, opener: String(w.opener), sandbox: f ? f.getAttribute('sandbox') : null, doc }); })()`));
    try { waitFor(S, `(() => { try { const w = ${tab}; return !!w && !!w.__probe && ${JSON.stringify(MARKS)}.every((m) => w.__probe.marks && w.__probe.marks[m]); } catch (e) { return false; } })()`, 30); } catch {}
    const probe = json(evalJs(S, `(() => { const w = ${tab}; let p = null; try { p = w ? w.__probe || null : null; } catch (e) {} setTimeout(() => w?.close(), 50); return JSON.stringify(p); })()`));
    await pause(500);
    const own = json(evalJs(S, `(() => JSON.stringify({ ls: localStorage.getItem('fe-canary'), pwned: localStorage.getItem('fe-pwned'), cookie: document.cookie }))()`));
    evalJs(S, `(() => { delete window.__previewTab; document.body.classList.remove('dev-tools'); return '1'; })()`); evalJs(S, unseed);
    const v = { first, probe, own };
    const pe = [
      ["Preview Export opens a new tab, with no opener, whose title ends '(export preview)'", opened && !!first?.title?.endsWith('(export preview)') && first.url === 'about:blank' && first.opener === 'null'],
      ['the tab shows the page in a frame sandboxed with allow-scripts and without allow-same-origin, whose document it cannot read', sealedFlags(first?.sandbox) && first?.doc === 'null'],
      ...sealSteps(probe, 'Preview Export'),
      ['the exported page draws its Save, the site footer and the Announcement Bar', marked(probe)],
      ["the editor's own localStorage and cookie keep their values, and nothing was written to it", own?.ls === 'canary-ls' && own?.pwned === null && String(own?.cookie).includes('fe-canary=canary-ck')],
    ];
    for (const [name, ok] of pe) add(`no bypass: Preview Export: ${name}`, !!ok, JSON.stringify(v));
  } finally {
    server.kill();
  }
};
