// Y3 revision conflicts (app/src/save-conflict.js; ours), rows for chrome-check. The other tab is a same-origin frame, as in
// the live save case: its write of the page and its revision fires the storage event here, as another tab's Save does.
// A Save with no other tab asks nothing; after the frame's Save of a different model the top bar says so and Save asks;
// Cancel and Escape keep both; Open theirs shows theirs as one step and Cmd+Z brings ours back; Save mine stores ours, one
// revision on; a page removed in the frame offers Save mine only. Returns [name, ok, detail] rows.
import { evalJs, goto, waitFor, browser, pause } from './lib/cmux.mjs';

const KEY = 'fluid-editor:model:v2';

export default async function saveConflictRows(S, BASE) {
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('conflict-dialog'), open = !!d && !d.hidden, raw = localStorage.getItem('${KEY}');
    let stored = null; try { stored = JSON.parse(raw); } catch {}
    let rev = null; try { rev = JSON.parse(localStorage.getItem('${KEY}:rev')); } catch {}
    return JSON.stringify({ open, name: open ? document.getElementById(d.getAttribute('aria-labelledby')).textContent : '', modal: open && d.getAttribute('aria-modal') === 'true',
      buttons: open ? [...d.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => b.textContent) : [], focus: document.activeElement?.id || document.activeElement?.textContent || '',
      state: document.getElementById('page-state').textContent, sections: fe.model.sections.length, title: fe.model.title, depth: fe.undoDepth, save: !document.getElementById('save').disabled,
      stored: stored && { sections: stored.sections.length, title: stored.title }, n: rev?.n ?? 0 }); })()`);
  // The other tab's Save: the page, then its revision one on, as save-conflict.js writes them; or the page removed.
  const other = (how) => evalJs(S, `(async () => { let f = document.getElementById('other-tab');
    if (!f) { f = document.createElement('iframe'); f.id = 'other-tab'; f.hidden = true; document.body.append(f); await new Promise((r) => setTimeout(r, 100)); }
    const st = f.contentWindow.localStorage;
    if (${JSON.stringify(how)} === 'remove') st.removeItem('${KEY}');
    else { const m = JSON.parse(st.getItem('${KEY}')); m.title = 'Theirs'; m.sections = m.sections.slice(0, 1);
      const n = (JSON.parse(st.getItem('${KEY}:rev') || 'null')?.n || 0) + 1;
      st.setItem('${KEY}', JSON.stringify(m)); st.setItem('${KEY}:rev', JSON.stringify({ n, at: Date.now(), by: 'other' })); }
    await new Promise((r) => setTimeout(r, 1000)); return '1'; })()`);
  const add = () => evalJs(S, `(() => { fe.addSection(); return '1'; })()`);
  const key = (o) => evalJs(S, `(async () => { document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...${JSON.stringify(o)} })); await new Promise((r) => setTimeout(r, 300)); return '1'; })()`);
  const save = async () => { browser(S, 'click', '#save'); await pause(500); };
  const pick = async (p) => { browser(S, 'click', `#conflict-dialog [data-pick=${p}]`); await pause(500); };

  const start = read();
  add(); await save(); const plain = read(); // the demo saved here, revision 1
  other('save'); const told = read();
  add(); await save(); const asked = read(); const ours = asked.sections;
  await pick('cancel'); const cancelled = read();
  await save(); await key({ key: 'Escape', code: 'Escape' }); const escaped = read();
  await save(); await pick('theirs'); const theirs = read();
  await key({ key: 'z', code: 'KeyZ', metaKey: true }); const undone = read();
  other('save'); await save(); const again = read();
  await pick('mine'); const mine = read();
  other('remove'); add(); await save(); const gone = read();
  await pick('mine'); const kept = read();
  evalJs(S, `(() => { document.getElementById('other-tab')?.remove(); localStorage.clear(); sessionStorage.clear(); return '1'; })()`); // the next case opens a fresh editor
  const detail = JSON.stringify({ start, plain, told, asked, cancelled, escaped, theirs, undone, again, mine, gone, kept });
  return [
    ['a Save with no other tab asks nothing and stores the page, revision 1', !plain.open && !plain.save && plain.stored?.sections === start.sections + 1 && plain.n === 1],
    ["another tab's Save: the top bar says Saved in another tab", told.state === 'Saved in another tab' && !told.open],
    ['Save then asks in a modal question named Saved in another tab, its first button focused', asked.open && asked.modal && asked.name === 'Saved in another tab' && asked.buttons.join() === 'Save mine,Open theirs,Cancel' && asked.focus === 'Save mine'],
    ['Cancel keeps both, the focus back on Save', !cancelled.open && cancelled.focus === 'save' && cancelled.sections === ours && cancelled.save && cancelled.stored?.title === 'Theirs' && cancelled.n === 2],
    ['Escape is Cancel', !escaped.open && escaped.focus === 'save' && escaped.sections === ours && escaped.stored?.title === 'Theirs'],
    ['Open theirs shows theirs as one undo step, saved', !theirs.open && theirs.title === 'Theirs' && theirs.sections === 1 && theirs.depth === escaped.depth + 1 && !theirs.save && theirs.state === 'Page · Published'],
    ['Cmd+Z brings ours back, Save on', undone.sections === ours && undone.title !== 'Theirs' && undone.save && undone.stored?.title === 'Theirs'],
    ['Save mine stores ours, one revision on', again.open && !mine.open && !mine.save && mine.stored?.sections === ours && mine.stored?.title !== 'Theirs' && mine.n === again.n + 1 && mine.state === 'Page · Published'],
    ['a page removed in another tab offers Save mine only, which keeps it again', gone.open && gone.name === 'Removed in another tab' && gone.buttons.join() === 'Save mine,Cancel' && !kept.open && kept.stored?.sections === ours + 1],
  ].map(([name, ok]) => [`Y3 conflict: ${name}`, ok, detail]);
}
