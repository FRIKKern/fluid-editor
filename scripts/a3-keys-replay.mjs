// A3 and Y4: the oracle's key reads (parity/findings/KEYS.json, KEYS2.json) replayed on ours. For each read: the demo opened
// fresh, the read's block selected and focused (the demo keeps the oracle's block ids), the keys pressed as real key events,
// then compared with the read's after: the block's area, the section's block count, which blocks are selected, which
// element has the focus, the new blocks' areas where the read has them, and the undo steps (Cmd+Z presses until the page is
// back). One row per read, so a new read in either file adds its row. Cmd+C and Cmd+V go as scripted key events, as on the
// oracle (Y4: real ones reach the system clipboard). Y4's between pages: Cmd+C on a demo block, About from the Pages menu,
// Cmd+V there.
import { readFileSync } from 'node:fs';
import { evalJs, goto, waitFor, pause, browser, cleanStart } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { STUB_JS, isClipKey } from './lib/clip-guard.mjs';

const FILES = ['KEYS', 'KEYS2'];
const J = JSON.stringify;
// Where ours differs from the read, by key: the fields left out of the compare, why, and what ours does there instead.
const MISSES = {
  Tab: { fields: ['selected', 'active'], why: "the oracle's read was a scripted Tab, which moves no focus; ours steps to the section's next block in reading order (block-tab.js)", ours: (got, bid) => got.selected.length === 1 && got.selected[0] !== bid },
  'Shift+Tab': { fields: ['selected', 'active'], why: "the oracle's read was a scripted Shift+Tab, which moves no focus; ours steps to the section's previous block in reading order (block-tab.js)", ours: (got, bid) => got.selected.length === 1 && got.selected[0] !== bid },
  'Cmd+d': { fields: ['active'], why: 'the oracle keeps the focus on the original; ours gives it to the selected copy, so the next key acts on what is selected' },
  'Cmd+c then Cmd+v': { fields: ['count', 'selected', 'active', 'undoSteps'], why: 'the oracle ignored scripted Cmd+C and Cmd+V (real ones paste there, CAP-COPYPASTE.json); ours pastes one copy, one undo step (U11)', ours: (got, bid, before) => got.count === before.count + 1 && got.undoSteps === 1 },
};
// The page as the keys and Cmd+Z leave it: every section's blocks, their areas and z in both views.
const SNAP = `fe.model.sections.map((s) => s.id + ':' + s.blocks.map((b) => [b.id, b.type, b.layout?.desktop?.area?.join('/'), b.layout?.desktop?.z, b.layout?.mobile?.area?.join('/'), b.layout?.mobile?.z].join(',')).join(';')).join('|')`;
const READ = (sid, bid) => `(() => { const s = fe.model.sections.find((x) => x.id === ${J(sid)}), b = s?.blocks.find((x) => x.id === ${J(bid)}), a = document.getElementById('site-frame').contentDocument.activeElement;
  return JSON.stringify({ area: b ? b.layout.desktop.area.join('/') : 'gone', count: s ? s.blocks.length : 0, selected: fe.selIds, active: a?.closest?.('.fe-block')?.dataset.blockId || a?.tagName || '',
    blocks: s ? s.blocks.map((x) => ({ id: x.id, mobile: x.layout.mobile?.area?.join('/'), desktop: x.layout.desktop?.area?.join('/') })) : [], snap: ${SNAP} }); })()`;
// Select the block and give it the focus, as a press on it would.
const PICK = (sid, bid) => `(async () => { fe.select(${J(sid)}, ${J(bid)}); await new Promise((r) => setTimeout(r, 200));
  const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[data-block-id="' + ${J(bid)} + '"]'); if (!el) return 0;
  if (!el.hasAttribute('tabindex')) el.tabIndex = -1; f.focus(); el.focus(); await new Promise((r) => setTimeout(r, 150)); return 1; })()`;
// A scripted keydown on the frame's focused element: how the oracle's Cmd+C and Cmd+V were sent (Y4).
const SCRIPTED = (combo) => `(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, d = f.contentDocument, parts = ${J(combo)}.split('+'), k = parts.pop();
  (d.activeElement || d.body).dispatchEvent(new W.KeyboardEvent('keydown', { key: k, code: /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : k, metaKey: parts.includes('Meta'), ctrlKey: parts.includes('Control'), shiftKey: parts.includes('Shift'), altKey: parts.includes('Alt'), bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 50)); return 1; })()`;
const keysOf = (name) => name.split(' then ').map((k) => k.replace(/\bCmd\b/g, 'Meta'));
async function press(S, combo) {
  if (isClipKey(combo)) evalJs(S, SCRIPTED(combo));
  else browser(S, 'press', combo);
  await pause(300);
}

export async function run({ S, add }) {
  for (const file of FILES) {
    const F = JSON.parse(readFileSync(new URL(`../parity/findings/${file}.json`, import.meta.url)));
    for (const [name, R] of Object.entries(F.results)) {
      const row = `A3 ${file} ${name}`;
      const at = evalJs(S, `(async () => { const { demoModel } = await import('./src/demo.js'); fe.setBp('desktop'); fe.load(demoModel()); await new Promise((r) => setTimeout(r, 400));
        const s = fe.model.sections.find((x) => x.blocks.some((b) => b.id === ${J(F.block)})); return JSON.stringify(s ? { sid: s.id, ids: s.blocks.map((b) => b.id) } : null); })()`);
      if (!at) { add(row, false, `block ${F.block} is not in the demo`); continue; }
      evalJs(S, STUB_JS); // a stray real copy or paste stays in the page
      evalJs(S, PICK(at.sid, F.block));
      const before = evalJs(S, READ(at.sid, F.block));
      for (const k of keysOf(name)) await press(S, k);
      const after = evalJs(S, READ(at.sid, F.block));
      let steps = 0, cur = after;
      while (cur.snap !== before.snap && steps < 4) { browser(S, 'press', 'Meta+z'); await pause(250); steps++; cur = evalJs(S, READ(at.sid, F.block)); }
      const back = cur.snap === before.snap;
      // Ids the demo section did not have at the start are new blocks: the oracle's and ours are named apart.
      const norm = (v) => (at.ids.includes(v) || /^[A-Z]+$/.test(v) ? v : 'new');
      const fresh = (blocks) => blocks.filter((b) => !at.ids.includes(b.id)).map((b) => `${b.mobile}|${b.desktop}`).sort().join();
      const look = (x) => ({ area: x.area, count: x.count, selected: x.selected.map(norm).join(), active: norm(x.active) });
      const want = { before: J(look(R.before)), ...look(R.after), undoSteps: R.undoSteps, ...(R.after.newAreas && { newAreas: R.after.newAreas.map((b) => `${b.mobile}|${b.desktop}`).sort().join() }) };
      const got = { before: J(look(before)), ...look(after), undoSteps: back ? steps : `not back after ${steps}`, ...(R.after.newAreas && { newAreas: fresh(after.blocks) }) };
      const miss = MISSES[name];
      const off = Object.keys(want).filter((k) => !miss?.fields.includes(k) && J(want[k]) !== J(got[k]));
      const own = !miss?.ours || miss.ours({ ...after, undoSteps: got.undoSteps }, F.block, before);
      add(miss ? `${row} (named miss, ${miss.fields.join(', ')}: ${miss.why})` : row, !off.length && own && back, `oracle ${J(want)} ours ${J(got)}${off.length ? `; differs: ${off.join(', ')}` : ''}${own ? '' : '; ours not as named'}`);
    }
  }
  // Y4 between pages: Cmd+C on the demo's block, About from the Pages menu, Cmd+V on an About block. The copy lands in that
  // block's section as block-clip.js kept it (its kind, fill and desktop area), one Cmd+Z takes it away, and the demo is as
  // it was. Each page opens fresh, so Save has nothing to keep and the Pages menu goes at once.
  { const BID = JSON.parse(readFileSync(new URL('../parity/findings/KEYS.json', import.meta.url))).block, row = 'Y4 between pages: Cmd+C on a demo block, About from the Pages menu, Cmd+V: the block lands as copied, one undo step, the demo unchanged';
    cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
    evalJs(S, STUB_JS);
    const demo0 = evalJs(S, `(() => { const s = fe.model.sections.find((x) => x.blocks.some((b) => b.id === ${J(BID)})); return JSON.stringify({ sid: s?.id, snap: ${SNAP}, dirty: fe.isDirty() }); })()`);
    evalJs(S, PICK(demo0.sid, BID));
    await press(S, 'Meta+c');
    const copied = evalJs(S, `(() => JSON.stringify({ snap: ${SNAP}, depth: fe.undoDepth, clip: JSON.parse(localStorage.getItem('fe-block-clip') || 'null') }))()`);
    browser(S, 'click', '#pages-toggle'); await pause(200);
    browser(S, 'click', '#page-list [data-page="about"]'); await pause(1500);
    let there = true;
    try { waitFor(S, '(() => /[?&]page=about\\b/.test(location.search) && !!window.fe && !!document.querySelector(".page-name"))()', 20); } catch { there = false; }
    await pause(800);
    let about0 = null, pasted = null, undone = null, demo1 = null;
    if (there) {
      evalJs(S, STUB_JS);
      about0 = evalJs(S, `(() => { const s = fe.model.sections.find((x) => x.blocks.length); return JSON.stringify({ sid: s.id, bid: s.blocks[0].id, ids: s.blocks.map((b) => b.id), snap: ${SNAP} }); })()`);
      evalJs(S, PICK(about0.sid, about0.bid));
      await press(S, 'Meta+v');
      pasted = evalJs(S, `(() => { const s = fe.model.sections.find((x) => x.id === ${J(about0.sid)}), was = ${J(about0.ids)};
        return JSON.stringify({ depth: fe.undoDepth, added: s.blocks.filter((b) => !was.includes(b.id)).map((b) => ({ type: b.type, fill: b.fill, area: b.layout.desktop.area.join('/') })) }); })()`);
      browser(S, 'press', 'Meta+z'); await pause(300);
      undone = evalJs(S, `(() => JSON.stringify({ snap: ${SNAP}, dirty: fe.isDirty() }))()`);
      goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
      demo1 = evalJs(S, `(() => JSON.stringify({ snap: ${SNAP} }))()`);
    }
    const clip = copied.clip?.[0], add0 = pasted?.added?.[0];
    const ok = !demo0.dirty && copied.snap === demo0.snap && copied.depth === 0 && clip?.id === BID && there
      && pasted.added.length === 1 && add0.type === clip.type && add0.fill === clip.fill && add0.area === clip.layout.desktop.area.join('/') && pasted.depth === 1
      && undone.snap === about0.snap && !undone.dirty && demo1.snap === demo0.snap;
    add(row, ok, J({ demoDirty: demo0.dirty, copyChanged: copied.snap !== demo0.snap, copyDepth: copied.depth, clip: clip && { id: clip.id, type: clip.type, fill: clip.fill, area: clip.layout?.desktop?.area }, there, pasted, undoneBack: undone && undone.snap === about0.snap, undoneDirty: undone?.dirty, demoSame: demo1 && demo1.snap === demo0.snap }));
    // The next case opens as this one found it: a clean store and the demo on ?replay.
    cleanStart(S, BASE); goto(S, `${BASE}/index.html?replay`); await pause(2500);
  }
}
