// E5: paste each sample from parity/findings/PASTE.json over the whole paragraph block in
// our editor (demo section 2, block 2) and compare the HTML with the oracle's result.
// Usage: npm run paste-check (dev server on 5178), under 2 min, writes nothing.
// npm run paste-check -- --full also replays the other pastes with real presses, about 3 min, and writes parity/paste-check.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { replay } from './lib/text-replay.mjs';
const CASES = 111; // the rows paste-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const FULL = process.argv.includes('--full');
// Any other argument is refused before the browser is used: a misspelt --full would run the short way, write nothing and exit 0.
const stray = process.argv.slice(2).find((a) => a !== '--full');
if (stray !== undefined) { console.error(`paste-check refused, nothing ran: unknown argument ${stray}; it takes only --full`); process.exit(2); }
const F = JSON.parse(readFileSync(new URL('../parity/findings/PASTE.json', import.meta.url))).samples;
const norm = (h) => h.replace(/ data-rte-preserve-empty="true"/g, '').replace(/ style="white-space: ?pre-wrap;?"/g, '');

ensureVisible(S);
viewport(S, 1600, 945);
goto(S, `${BASE}/index.html`); await pause(1500);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
const results = [];
for (const [name, o] of Object.entries(F)) {
  if (!o.result) continue;
  goto(S, `${BASE}/index.html`); await pause(2000);
  const plain = name === 'plain text';
  const html = evalJs(S, `(() => { const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
    fe.edit(s.id, b.id);
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content');
    const r = d.createRange(); r.selectNodeContents(ce); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    const dt = new W.DataTransfer();
    ${plain ? '' : `dt.setData('text/html', ${JSON.stringify(o.pasted)});`}
    dt.setData('text/plain', ${JSON.stringify(plain ? o.pasted : o.pasted.replace(/<[^>]+>/g, ' '))});
    ce.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    const out = ce.innerHTML; fe.finishEdit(); return JSON.stringify(out); })()`);
  const ok = norm(html) === norm(o.result);
  results.push({ name, ok });
  console.log(name.padEnd(13), ok ? 'match' : `DIFF\n  oracle ${o.result}\n  ours   ${html}`);
}
// A paste into the middle of a paragraph (CAP-PASTEMID.json): the caret after "A " of the first paragraph.
{ const M = JSON.parse(readFileSync(new URL('../parity/findings/CAP-PASTEMID.json', import.meta.url))); const pastes = M.steps.filter((x) => x[0] === 'pasteMid').map((x) => x[3]); const names = Object.keys(M.reads);
  for (const [k, name] of names.entries()) {
    goto(S, `${BASE}/index.html`); await pause(2000);
    const html = evalJs(S, `(() => { const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
      fe.edit(s.id, b.id);
      const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
      const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content');
      const t = ce.querySelector('p').firstChild; const r = d.createRange(); const at = t.textContent.indexOf('1400px'); r.setStart(t, at); r.collapse(true); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      const dt = new W.DataTransfer(); dt.setData('text/html', ${JSON.stringify(pastes[k])}); dt.setData('text/plain', 'x');
      ce.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      const out = ce.innerHTML; fe.finishEdit(); return JSON.stringify(out); })()`);
    const want = M.reads[name].html; const plainOurs = (h) => norm(h).replace(/<\/?span[^>]*>/g, '').replace(/style="[^"]*"/g, '').replace(/ +>/g, '>').replace(/ data-[a-z-]+="[^"]*"/g, '');
    const ok = plainOurs(html) === plainOurs(want);
    results.push({ name: `mid ${name}`, ok });
    console.log(`mid ${name}`.padEnd(13), ok ? 'match' : `DIFF\n  oracle ${plainOurs(want)}\n  ours   ${plainOurs(html)}`);
  } }
// Into a paragraph, all block kinds, and where the caret ends (PASTESPLIT.json).
{ const R = JSON.parse(readFileSync(new URL('../parity/findings/PASTESPLIT.json', import.meta.url))).reads;
  goto(S, `${BASE}/index.html`); await pause(2000);
  for (const [name, r] of Object.entries(R)) {
    const got = evalJs(S, `(() => { const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
      fe.edit(s.id, b.id);
      const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
      const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content'); const keep = ce.innerHTML;
      ce.innerHTML = '<p>AAAA BBBB</p>'; const c = d.createRange(); c.setStart(ce.firstChild.firstChild, 5); c.collapse(true); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(c);
      const dt = new W.DataTransfer(); dt.setData('text/html', ${JSON.stringify(r.paste)}); dt.setData('text/plain', 'x');
      ce.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      const now = W.getSelection(); const pre = d.createRange(); pre.selectNodeContents(ce); pre.setEnd(now.anchorNode, now.anchorOffset);
      const out = { html: ce.innerHTML, before: pre.toString().slice(-12), collapsed: now.isCollapsed }; ce.innerHTML = keep; fe.finishEdit(); return JSON.stringify(out); })()`);
    const plain = (h) => norm(h).replace(/<\/?span[^>]*>/g, '').replace(/style="[^"]*"/g, '').replace(/ +>/g, '>').replace(/ data-[a-z-]+="[^"]*"/g, '');
    const ok = plain(got.html) === plain(r.html) && got.before === r.beforeCaret && got.collapsed;
    results.push({ name: `split ${name}`, ok });
    if (!ok) console.log(`DIFF split ${name}\n  oracle ${r.html} | ${r.beforeCaret}\n  ours   ${plain(got.html)} | ${got.before}`);
  }
}
// Text from another app onto the page, no block copied and nothing being written: a new Text block, 6 columns wide,
// holding the cleaned text, one undo step that Cmd+Z takes back (app/src/text-paste.js). Ours, not read on the oracle.
{ goto(S, `${BASE}/index.html`); await pause(1500);
  evalJs(S, `(() => { localStorage.removeItem('fe-block-clip'); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(() => { const s = fe.model.sections[2]; fe.select(s.id, s.blocks[0].id);
    const n0 = s.blocks.length, d0 = fe.undoDepth;
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const dt = new W.DataTransfer(); dt.setData('text/html', '<b>Hi</b> there'); dt.setData('text/plain', 'Hi there');
    d.body.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    const now = fe.model.sections[2], b = now.blocks.find((x) => x.type === 'text' && x.html.includes('<strong>Hi</strong> there'));
    const out = { added: now.blocks.length - n0, steps: fe.undoDepth - d0, wide: b ? b.layout.desktop.area[3] - b.layout.desktop.area[1] : 0, html: b?.html || '' };
    fe.undo(); out.after = fe.model.sections[2].blocks.length - n0; out.gone = !fe.model.sections[2].blocks.some((x) => x.html?.includes('<strong>Hi</strong> there'));
    return JSON.stringify(out); })()`);
  const ok = got.added === 1 && got.steps === 1 && got.wide === 6 && got.html.includes('<strong>Hi</strong> there') && got.after === 0 && got.gone;
  results.push({ name: 'onto the page', ok });
  console.log('onto the page'.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// Markdown text from another app onto the page, nothing copied in the editor: '# ' lines, '- ' lists and the rest become
// a Text with real headings and lists; text with no marks stays one paragraph per line; one undo step each (paste-md.js).
for (const [plain, want] of [['# Our story\n\nWe began in 2019.\n\n- Fresh\n- Local', 'md'], ['Hello\nworld', 'plain']]) {
  goto(S, `${BASE}/index.html`); await pause(1500);
  evalJs(S, `(() => { localStorage.removeItem('fe-block-clip'); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(() => { const s = fe.model.sections[0]; fe.select(s.id, s.blocks[0].id);
    const ids0 = s.blocks.map((b) => b.id), d0 = fe.undoDepth;
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const dt = new W.DataTransfer(); dt.setData('text/plain', ${JSON.stringify(plain)});
    d.body.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    const added = fe.model.sections[0].blocks.filter((b) => !ids0.includes(b.id)), b = added[0];
    const box = d.createElement('div'); box.innerHTML = b?.html || '';
    const out = { added: added.length, type: b?.type, steps: fe.undoDepth - d0, html: b?.html || '',
      h1: [...box.querySelectorAll('h1')].map((h) => h.textContent), p: [...box.querySelectorAll(':scope > p')].map((x) => x.textContent),
      lists: box.querySelectorAll('ul').length, items: [...box.querySelectorAll('ul > li')].map((x) => x.textContent) };
    fe.undo(); out.undone = !fe.model.sections[0].blocks.some((x) => !ids0.includes(x.id));
    return JSON.stringify(out); })()`);
  const shape = want === 'md'
    ? JSON.stringify(got.h1) === '["Our story"]' && JSON.stringify(got.p) === '["We began in 2019."]' && got.lists === 1 && JSON.stringify(got.items) === '["Fresh","Local"]'
    : JSON.stringify(got.p) === '["Hello","world"]' && !got.h1.length && !got.lists;
  const ok = got.added === 1 && got.type === 'text' && got.steps === 1 && got.undone && shape;
  results.push({ name: `markdown onto the page ${want}`, ok });
  console.log(`page md ${want}`.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// One web address onto the page: a picture's address adds an Image showing it, a YouTube link a Video playing it,
// any other address a Text holding it; each one undo step, the new block selected (text-paste.js linkBlock). Ours.
for (const [url, type] of [['https://example.com/cat.jpg', 'image'], ['https://youtu.be/abc123', 'video'], ['https://example.com/about', 'text'], ['javascript:alert(1)//x.jpg', 'text']]) {
  goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(() => { const s = fe.model.sections[2]; fe.select(s.id, s.blocks[0].id);
    const ids0 = s.blocks.map((b) => b.id), d0 = fe.undoDepth;
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const dt = new W.DataTransfer(); dt.setData('text/plain', ${JSON.stringify(url)});
    d.body.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    const added = fe.model.sections[2].blocks.filter((b) => !ids0.includes(b.id)), b = added[0];
    return JSON.stringify({ added: added.length, steps: fe.undoDepth - d0, type: b?.type, src: b?.src, empty: !!b?.empty, url: b?.videoUrl, html: b?.html || '',
      selected: d.querySelector('.fe-block[data-is-selected="true"]')?.dataset.blockId === b?.id }); })()`);
  const ok = got.added === 1 && got.steps === 1 && got.type === type && got.selected
    && (type === 'image' ? got.src === url && !got.empty
      : type === 'video' ? got.url === url && got.html.includes('youtube-nocookie.com/embed/abc123')
      : url.startsWith('https') ? got.html.includes(url) : !got.html.includes('<a') && !got.src);
  results.push({ name: `link onto the page ${url}`, ok });
  console.log(`page ${type}`.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// After a block Copy, text copied later in another app still pastes as a Text block: only a paste carrying the block
// Copy's mark pastes the block clip (block-clip.js, text-paste.js). Ours, not read on the oracle.
{ goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(async () => { const s = fe.model.sections[2], src = s.blocks[0]; fe.select(s.id, src.id);
    await new Promise((r) => setTimeout(r, 80));
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'c', code: 'KeyC', metaKey: true, bubbles: true, cancelable: true }));
    const n0 = s.blocks.length, ids0 = s.blocks.map((b) => b.id);
    const paste = (types) => { const dt = new W.DataTransfer(); for (const [k, v] of types) dt.setData(k, v);
      d.body.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); };
    paste([['text/plain', 'from elsewhere']]);
    const one = fe.model.sections[2].blocks.filter((b) => !ids0.includes(b.id));
    const out = { clip: !!localStorage.getItem('fe-block-clip'), added: one.length, text: one.length === 1 && one[0].type === 'text' && one[0].html.includes('from elsewhere') };
    const ids1 = fe.model.sections[2].blocks.map((b) => b.id);
    paste([['application/x-fluid-editor-block', '1'], ['text/plain', '']]);
    const two = fe.model.sections[2].blocks.filter((b) => !ids1.includes(b.id));
    out.marked = two.length; out.same = two.length === 1 && two[0].type === src.type && !two[0].html?.includes('from elsewhere');
    out.total = fe.model.sections[2].blocks.length - n0;
    return JSON.stringify(out); })()`);
  const ok = got.clip && got.added === 1 && got.text && got.marked === 1 && got.same && got.total === 2;
  results.push({ name: 'text after a block copy', ok });
  console.log('after a copy'.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// A block Copy also puts the blocks' words on the system clipboard beside the mark, so another app pastes them; a
// paste of that data back on the page still pastes the block, not a new Text (block-clip.js). Ours, not read on the oracle.
{ goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const t = m.sections[2].blocks.find((x) => x.type === 'text');
    t.html = '<p>Hello there</p>'; t.copyProbe = 'kept'; fe.load(m);
    const s = fe.model.sections[2]; const src = s.blocks.find((x) => x.id === t.id); fe.select(s.id, src.id);
    await new Promise((r) => setTimeout(r, 80));
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    let seen = null; const rec = (e) => { const dt = e.clipboardData; seen = dt ? [...dt.types].map((k) => [k, dt.getData(k)]) : []; };
    // Chrome fires execCommand('copy')'s copy event only with a user activation: a real Cmd+C has one, an eval's keydown has
    // not. The row stands in for that one step, the copy event with a DataTransfer of its own, never the system clipboard.
    d.execCommand = (cmd, ...rest) => { if (!/^copy$/i.test(cmd)) return W.Document.prototype.execCommand.call(d, cmd, ...rest); d.dispatchEvent(new W.ClipboardEvent('copy', { clipboardData: new W.DataTransfer(), bubbles: true, cancelable: true })); return true; };
    d.addEventListener('copy', rec);
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'c', code: 'KeyC', metaKey: true, bubbles: true, cancelable: true }));
    d.removeEventListener('copy', rec); delete d.execCommand;
    const out = { seen: !!seen, plain: seen?.find(([k]) => k === 'text/plain')?.[1], mark: !!seen?.some(([k]) => k === 'application/x-fluid-editor-block') };
    const ids0 = fe.model.sections[2].blocks.map((b) => b.id);
    const dt = new W.DataTransfer(); for (const [k, v] of seen || []) dt.setData(k, v);
    d.body.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    const added = fe.model.sections[2].blocks.filter((b) => !ids0.includes(b.id));
    out.added = added.length; out.copy = added.length === 1 && added[0].copyProbe === 'kept' && added[0].html === src.html;
    return JSON.stringify(out); })()`);
  const ok = got.seen && got.plain === 'Hello there' && got.mark && got.added === 1 && got.copy;
  results.push({ name: 'block copy words', ok });
  console.log('copy words'.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// Paste Earlier Copy (clip-history.js): copy a Text, then a Shape; the block menu's Paste Earlier Copy names both, newest
// first; its Text row pastes the Text as Paste does, one undo step, and Cmd+V then pastes a Text too. Ours, not read on the oracle.
{ goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    localStorage.removeItem('fe-block-clip'); localStorage.removeItem('fe-clip-history');
    const L = (a) => ({ desktop: { area: a, z: 1, justify: 'center', align: 'center' }, mobile: { area: [a[0], 2, a[2], 10], z: 1, justify: 'center', align: 'center' } });
    const next = JSON.parse(JSON.stringify(fe.model));
    next.sections = [{ ...next.sections[1], id: 'pe', rows: { desktop: 20, mobile: 20 }, blocks: [
      { id: 't', type: 'text', html: '<p>Our story</p>', layout: L([2, 2, 4, 8]) },
      { id: 's', type: 'shape', fill: '#d9d4ca', radius: '0', layout: L([2, 12, 4, 16]) }] }];
    fe.load(next); await sleep(400);
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const key = (k) => d.dispatchEvent(new W.KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), metaKey: true, bubbles: true, cancelable: true }));
    fe.select('pe', 't'); await sleep(80); key('c');
    fe.select('pe', 's'); await sleep(80); key('c');
    const e = d.querySelector('.fe-block[data-block-id="s"]'); e.scrollIntoView({ block: 'center' }); await sleep(80); const r = e.getBoundingClientRect();
    e.firstElementChild.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 10, clientY: r.top + 10, button: 2, view: W })); await sleep(120);
    const row = document.querySelector('#context-menu [data-cm="paste-earlier"]');
    const out = { row: !!row, on: !!row && !row.disabled };
    row?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await sleep(80);
    const sub = document.getElementById('arrange-menu'), rows = sub.hidden ? [] : [...sub.querySelectorAll('[data-cm="pe-pick"]')];
    out.rows = rows.map((x) => x.getAttribute('aria-label'));
    const n0 = fe.model.sections[0].blocks.length, d0 = fe.undoDepth;
    rows[1]?.click(); await sleep(120);
    const blocks = fe.model.sections[0].blocks, added = blocks[blocks.length - 1];
    out.count = blocks.length; out.steps = fe.undoDepth - d0;
    out.text = blocks.length === n0 + 1 && added.type === 'text' && added.html.includes('Our story');
    out.closed = document.getElementById('context-menu').hidden && sub.hidden;
    fe.undo(); await sleep(80); out.undone = fe.model.sections[0].blocks.length === n0;
    fe.select('pe', 's'); await sleep(80); const d1 = fe.undoDepth; key('v'); await sleep(200);
    const now = fe.model.sections[0].blocks, last = now[now.length - 1];
    out.cmdV = now.length === n0 + 1 && last.type === 'text' && last.html.includes('Our story'); out.vSteps = fe.undoDepth - d1;
    fe.undo(); await sleep(80); out.vUndone = fe.model.sections[0].blocks.length === n0;
    return JSON.stringify(out); })()`);
  const ok = got.row && got.on && got.rows.length === 2 && got.rows[1] === 'Text: Our story' && got.count === 3 && got.steps === 1 && got.text && got.closed && got.undone && got.cmdV && got.vSteps === 1 && got.vUndone;
  results.push({ name: 'paste earlier copy', ok });
  console.log('earlier copy'.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// Paste in Place (paste-place.js): a Text on 2/3/5/9 copied, Cmd+Shift+V with a Shape of another section selected puts the
// copy on 2/3/5/9 there, on top; with the Text selected, on 2/3/5/9 over it, where Cmd+V steps to 3/4/6/10. One undo step
// each. Ours, not read on the oracle.
{ goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    localStorage.removeItem('fe-block-clip'); localStorage.removeItem('fe-clip-history');
    const L = (a, z = 1) => ({ desktop: { area: a, z, justify: 'center', align: 'center' }, mobile: { area: [a[0], 2, a[2], 10], z, justify: 'center', align: 'center' } });
    const next = JSON.parse(JSON.stringify(fe.model));
    next.sections = [{ ...next.sections[1], id: 's1', rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 't', type: 'text', html: '<p>In place</p>', layout: L([2, 3, 5, 9]) }] },
      { ...next.sections[1], id: 's2', rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 'sh', type: 'shape', fill: '#d9d4ca', radius: '0', layout: L([2, 2, 4, 6], 3) }] }];
    fe.load(next); await sleep(400);
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const key = (shift) => d.dispatchEvent(new W.KeyboardEvent('keydown', { key: shift ? 'V' : 'v', code: 'KeyV', metaKey: true, shiftKey: shift, bubbles: true, cancelable: true }));
    fe.select('s1', 't'); await sleep(80); d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'c', code: 'KeyC', metaKey: true, bubbles: true, cancelable: true }));
    const sec = (id) => fe.model.sections.find((x) => x.id === id), area = (b) => b.layout.desktop.area.join('/');
    const top = (s, b) => s.blocks.every((o) => o === b || o.layout.desktop.z < b.layout.desktop.z);
    const out = {};
    const paste = async (sid, shift) => {
      const d0 = fe.undoDepth, n0 = sec(sid).blocks.length; key(shift); await sleep(200);
      const s = sec(sid), b = s.blocks[s.blocks.length - 1];
      const r = { count: s.blocks.length - n0, area: area(b), top: top(s, b), steps: fe.undoDepth - d0, text: b.type === 'text' };
      fe.undo(); await sleep(80); r.undone = sec(sid).blocks.length === n0; return r;
    };
    fe.select('s2', 'sh'); await sleep(80); out.other = await paste('s2', true); out.otherTotal = sec('s2').blocks.length;
    fe.select('s1', 't'); await sleep(80); out.same = await paste('s1', true);
    fe.select('s1', 't'); await sleep(80); out.cmdV = await paste('s1', false);
    return JSON.stringify(out); })()`);
  const one = (r, at) => r && r.count === 1 && r.area === at && r.top && r.steps === 1 && r.text && r.undone;
  const ok = one(got.other, '2/3/5/9') && got.otherTotal === 1 && one(got.same, '2/3/5/9') && one(got.cmdV, '3/4/6/10');
  results.push({ name: 'paste in place', ok });
  console.log('in place'.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// Where a copy lands, shown before the press (paste-ghost.js): a Shape s on 2/3/5/9; pointing at the toolbar's Duplicate
// draws one dashed box on 3/4/6/10, and the press puts the copy there and leaves no box; s copied, a right press on the
// empty cell at row 8, line 15 and pointing at Paste here draws a box on 8/15/11/21. Ours, not read on the oracle.
{ goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    localStorage.removeItem('fe-block-clip'); localStorage.removeItem('fe-clip-history');
    const L = (a) => ({ desktop: { area: a, z: 1, justify: 'center', align: 'center' }, mobile: { area: [a[0], 2, a[2], 10], z: 1, justify: 'center', align: 'center' } });
    const next = JSON.parse(JSON.stringify(fe.model));
    next.sections = [{ ...next.sections[1], id: 'pg', rows: { desktop: 20, mobile: 20 }, blocks: [{ id: 's', type: 'shape', fill: '#d9d4ca', radius: '0', layout: L([2, 3, 5, 9]) }] }];
    fe.load(next); await sleep(400);
    for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const boxes = () => [...d.querySelectorAll('.fe-paste-ghost')].map((g) => g.style.gridArea.replace(/\\s/g, ''));
    const over = (el) => el?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    const out = {};
    fe.select('pg', 's'); await sleep(150);
    const dup = document.querySelector('#block-toolbar [data-tb="duplicate"]');
    over(dup); await sleep(60); out.dupBoxes = boxes();
    dup?.click(); await sleep(200);
    const blocks = fe.model.sections[0].blocks, copy = blocks.find((b) => b.id !== 's');
    out.count = blocks.length; out.copyArea = copy ? copy.layout.desktop.area.join('/') : null; out.afterPress = boxes();
    fe.undo(); await sleep(150);
    fe.select('pg', 's'); await sleep(80);
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'c', code: 'KeyC', metaKey: true, bubbles: true, cancelable: true })); await sleep(60);
    const g = d.querySelector('section[data-section-id="pg"] .fluid-engine');
    g.scrollIntoView({ block: 'start' }); W.scrollBy(0, -400); await sleep(150); // clear of a fixed header
    const cs = W.getComputedStyle(g), r = g.getBoundingClientRect(), cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat), cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
    const x = r.left + cols.slice(0, 14).reduce((a, w) => a + w + cg, 0) + cols[14] / 2, y = r.top + rows.slice(0, 7).reduce((a, h) => a + h + rg, 0) + rows[7] / 2;
    const at = d.elementFromPoint(x, y); out.onBlock = !!at?.closest('.fe-block');
    at?.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 })); await sleep(120);
    const here = document.querySelector('#context-menu:not([hidden]) [data-cm="sm-paste"]');
    out.hereOn = !!here && !here.disabled;
    over(here); await sleep(60); out.hereBoxes = boxes();
    here?.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body })); await sleep(60); out.leftBoxes = boxes();
    document.getElementById('context-menu').hidden = true;
    return JSON.stringify(out); })()`);
  const ok = got.dupBoxes.join() === '3/4/6/10' && got.count === 2 && got.copyArea === '3/4/6/10' && got.afterPress.length === 0
    && !got.onBlock && got.hereOn && got.hereBoxes.join() === '8/15/11/21' && got.leftBoxes.length === 0;
  results.push({ name: 'copy lands where shown', ok });
  console.log('copy ghost'.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// Cmd+Shift+V in a Text being written pastes the plain words only; a plain Cmd+V after keeps the cleaned formatting
// (paste.js plainPaste). Ours, not read on the oracle.
for (const shift of [true, false]) {
  goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(() => { const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
    fe.edit(s.id, b.id);
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content');
    const r = d.createRange(); r.selectNodeContents(ce); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    const paste = (sh) => {
      ce.dispatchEvent(new W.KeyboardEvent('keydown', { key: sh ? 'V' : 'v', code: 'KeyV', metaKey: true, shiftKey: sh, bubbles: true, cancelable: true }));
      const dt = new W.DataTransfer(); dt.setData('text/html', '<b>bold</b> <a href="https://x.io">link</a>'); dt.setData('text/plain', 'bold link');
      ce.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    };
    ${shift ? '' : 'paste(true); r.selectNodeContents(ce); sel.removeAllRanges(); sel.addRange(r);'}
    paste(${shift});
    const out = { html: ce.innerHTML, text: ce.textContent }; fe.finishEdit(); return JSON.stringify(out); })()`);
  const ok = got.text === 'bold link' && (shift ? !got.html.includes('<strong') && !got.html.includes('<a') : got.html.includes('<strong>bold</strong>'));
  results.push({ name: shift ? 'plain Cmd+Shift+V' : 'Cmd+V after it', ok });
  console.log((shift ? 'plain paste' : 'Cmd+V after').padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// One web address pasted over selected words links them; a javascript: one adds no link. Ours, not read on the oracle.
for (const [url, linked] of [['https://example.com', true], ['javascript:alert(1)', false]]) {
  goto(S, `${BASE}/index.html`); await pause(2000);
  const got = evalJs(S, `(() => { const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
    fe.edit(s.id, b.id);
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content');
    ce.innerHTML = '<p>see the docs</p>'; const t = ce.firstChild.firstChild; const r = d.createRange(); r.setStart(t, 8); r.setEnd(t, 12);
    const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    const dt = new W.DataTransfer(); dt.setData('text/plain', ${JSON.stringify(url)});
    ce.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    const out = { html: ce.innerHTML, text: ce.textContent }; fe.finishEdit(); return JSON.stringify(out); })()`);
  const ok = linked ? got.html.includes('<a href="https://example.com">docs</a>') && got.text === 'see the docs' : !got.html.includes('<a');
  results.push({ name: `link ${url}`, ok });
  console.log(`link ${linked ? 'https' : 'javascript'}`.padEnd(13), ok ? 'match' : `DIFF ${JSON.stringify(got)}`);
}
// Into a heading, a list item, a quote and monospace and over a selection, typing after, with real keys and
// presses. CAP-E5WHERE's selections held Shift, so they stop at its first pasteHere; CAP-E5WHERE2 has them.
for (const name of FULL ? ['CAP-E5HEAD', 'CAP-E5HEAD2', 'CAP-E5WHERE', 'CAP-E5WHERE2'] : ['CAP-E5HEAD']) {
  const f = JSON.parse(readFileSync(new URL(`../parity/findings/${name}.json`, import.meta.url)));
  const cut = name === 'CAP-E5WHERE' ? f.steps.findIndex((x) => x[0] === 'pasteHere') : f.steps.length;
  await replay(S, { ...f, steps: f.steps.slice(0, cut) }, (what, ok, d) => {
    results.push({ name: `${name} ${what}`, ok: !!ok });
    if (!ok) console.log(`DIFF ${name} ${what}\n  ${d}`);
  });
}
const pass = results.filter((r) => r.ok).length;
console.log(`Paste: ${pass} of ${results.length} samples match`);
if (FULL) writeFileSync(new URL('../parity/paste-check.json', import.meta.url), JSON.stringify({ check: 'paste cleanup HTML', pass, total: results.length, results }, null, 2) + '\n');
process.exit(results.length && pass === results.length ? 0 : 1);
