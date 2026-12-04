// Y3: the oracle's Save and Exit read (parity/findings/EXIT.json) replayed on ours with real keys. One row per
// EXIT.json state, named after its key: clean (the demo freshly opened), dirty (a real ArrowDown on the block EXIT
// names by its [section, block] place), dialog (Exit: no native dialog, the question's words, its buttons and no
// Cancel), afterKeep (the kept key closes it and the canvas still edits) and afterUndo (Cmd+Z back to the saved page).
// A later EXIT read changes the rows, not this code. Called from chrome-check beside the leave question.
import { readFileSync } from 'node:fs';
import { evalJs, goto, waitFor, pause, browser } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';

const X = JSON.parse(readFileSync(new URL('../parity/findings/EXIT.json', import.meta.url)));
// Words the oracle read at the top that are not in its editor's top bar. Website heads the dashboard's panel behind
// the editor (UNBUILT.json labelsAfter); ours has no dashboard. The section chrome's words sit on the canvas: they
// are looked for in our section chrome (section-chrome.js), and its places are SECTIONBAR's rows.
const DASHBOARD = ['Website'];
const CANVAS = ['Add Section', 'Add Block', 'Edit Section', 'Remove'];

// want's words appear in got in the same order, others between them allowed.
const inOrder = (want, got) => { let i = 0; for (const w of got) if (w === want[i]) i++; return i === want.length; };

export async function run({ S, add }) {
  const [si, bi] = X.block;
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const chromeWords = evalJs(S, `(async () => { const { sectionChromeHtml } = await import('./src/section-chrome.js'); const d = document.createElement('div');
    d.innerHTML = sectionChromeHtml({ first: false, last: false }); return JSON.stringify([...d.querySelectorAll('*')].filter((e) => e.childElementCount === 0).map((e) => e.textContent.trim()).filter(Boolean)); })()`);
  // The block by its place, drawn order as the oracle counts it (chrome-check's first rows do the same).
  const where = `const s = fe.model.sections[${si}], f = document.getElementById('site-frame'), d = f.contentDocument;
    const sorted = [...d.querySelectorAll('section[data-section-id="' + s.id + '"] .fe-block')].map((e) => e.dataset.blockId), bid = sorted[${bi}] || s.blocks[${bi}].id;
    const b = s.blocks.find((x) => x.id === bid), el = d.querySelector('.fe-block[data-block-id="' + bid + '"]');`;
  const read = () => evalJs(S, `(() => { ${where} const bar = document.getElementById('top-bar'), g = document.getElementById('exit-dialog'), on = (e) => e.getClientRects().length > 0;
    const leaves = (root) => [...root.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && on(e) && e.textContent.trim()).map((e) => e.textContent.trim());
    const open = !g.hidden && on(g);
    return JSON.stringify({ text: leaves(bar), saveDisabled: document.getElementById('save').disabled, state: document.getElementById('page-state').textContent.trim(),
      area: b.layout.desktop.area.join('/'), dialog: open ? leaves(g) : null, buttons: open ? [...g.querySelectorAll('button')].filter(on).map((x) => x.textContent.trim()) : null,
      asked: window.__asked || null, editing: /index\\.html$/.test(location.pathname) && !document.body.classList.contains('is-preview') && !!el && on(document.getElementById('save')) }); })()`);
  const focus = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); ${where}
    el.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(200); fe.select(s.id, bid); await sleep(200);
    const n = d.querySelector('.fe-block[data-block-id="' + bid + '"]'); if (!n.hasAttribute('tabindex')) n.tabIndex = -1; f.focus(); n.focus(); await sleep(100); return 1; })()`);
  const bar = (key) => X[key].text.filter((w) => !DASHBOARD.includes(w) && !CANVAS.includes(w));
  const words = (key, r) => bar(key).length > 0 && inOrder(bar(key), r.text) && X[key].text.filter((w) => CANVAS.includes(w)).every((w) => chromeWords.includes(w));
  const row = (key, ok, seen) => add(`Y3 EXIT ${key}`, !!ok, JSON.stringify({ oracle: X[key], ours: seen }));

  const clean = read();
  row('clean', words('clean', clean) && clean.saveDisabled === X.clean.saveDisabled, clean);
  await focus(); browser(S, 'press', 'ArrowDown'); await pause(300);
  const dirty = read();
  row('dirty', words('dirty', dirty) && dirty.saveDisabled === X.dirty.saveDisabled && dirty.area !== clean.area && X.dirty.text.includes(dirty.state), dirty);
  // A native confirm() would not show in the page: record any call, as the oracle's read did.
  evalJs(S, `(() => { window.__asked = []; for (const name of ['confirm', 'alert', 'prompt']) window[name] = (m) => { window.__asked.push([name, String(m)]); return name === 'confirm' ? false : null; }; return 1; })()`);
  browser(S, 'click', '#exit'); await pause(400);
  const asked = read();
  row('dialog', JSON.stringify(asked.asked) === JSON.stringify(X.nativeDialogs) && asked.editing === X.stillEditing && !!asked.dialog && inOrder(X.dialog.text, asked.dialog)
    && JSON.stringify(asked.buttons) === JSON.stringify(X.dialog.buttons) && !asked.buttons.includes('Cancel'), asked);
  browser(S, 'press', X.kept); await pause(300);
  const kept = read();
  row('afterKeep', words('afterKeep', kept) && kept.saveDisabled === X.afterKeep.saveDisabled && kept.dialog === null && kept.editing && kept.area === dirty.area, kept);
  await focus(); browser(S, 'press', 'Meta+z'); await pause(300);
  const undone = read();
  row('afterUndo', words('afterUndo', undone) && undone.saveDisabled === X.afterUndo.saveDisabled && undone.area === clean.area, undone);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`); // the next case opens a fresh editor
}
