// Save Section's name box when the focus leaves it (save-section-name.js; scout 8, slice 10: the box stayed open after the
// focus left it by keys, and a press in the canvas frame missed it, so it sat over Add a Section's Saved tile). At 1440 and
// 390, by real keys: Save Section opened by Enter from the section's controls (Alt+Shift+E), 'Kept' typed, then Tab past
// Cancel and Save: the box closes and nothing is saved. Save Section again shows 'Kept' in the box; Escape closes it and
// forgets it. A name already in Saved: the box asks, and a real mouse press on a block in the canvas closes it, the
// question unanswered and Saved as it was.
import { BASE } from '../../lib/base.mjs';

const BOX = '[role=dialog][aria-label="Save Section"]';
const L = (d, m) => ({ desktop: { area: d, z: 1, justify: 'center', align: 'center' }, mobile: { area: m, z: 1, justify: 'center', align: 'center' } });
const sec = (id) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 },
  blocks: [{ id: `${id}0`, type: 'text', html: `<p>Words ${id}</p>`, layout: L([2, 2, 4, 12], [1, 2, 3, 10]) }] });
const PAGE = { version: 1, title: 't', sections: [sec('a'), sec('b')] };
const LOOK = `(() => { const g = document.querySelector('${BOX}'), a = document.activeElement;
  return JSON.stringify({ box: !!g, value: g?.querySelector('input')?.value ?? null, ask: g?.querySelector('.save-name-ask')?.textContent ?? null,
    inBox: !!g && g.contains(a), saved: JSON.parse(localStorage.getItem('fe-saved-sections') || '[]').map((x) => x.name) }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, mouse, cleanStart, add }) => {
  const look = () => evalJs(S, LOOK);
  const press = async (key) => { browser(S, 'press', key); await pause(150); };
  // Save Section on section sid by keys: a block of it focused, Alt+Shift+E for its controls, Enter on Save Section.
  const open = async (sid) => {
    evalJs(S, `(() => { const f = document.getElementById('site-frame'); f.focus(); const el = f.contentDocument.querySelector('section[data-section-id="${sid}"] .fe-block'); el.scrollIntoView({ block: 'center' }); el.focus(); return 1; })()`);
    await press('Alt+Shift+e');
    waitFor(S, `() => !!document.querySelector('#section-chrome [data-sc="save"]')?.offsetWidth`);
    evalJs(S, `(() => { document.querySelector('#section-chrome [data-sc="save"]').focus(); return 1; })()`);
    await press('Enter'); await pause(150);
  };
  for (const w of [1440, 390]) {
    const row = (name, ok, detail) => add(`Save Section box ${w}: ${name}`, ok, JSON.stringify(detail));
    viewport(S, w, w < 768 ? 844 : 900);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    evalJs(S, `(async () => { localStorage.removeItem('fe-saved-sections'); fe.setBp(${w < 768 ? "'mobile'" : "'desktop'"}); fe.load(${JSON.stringify(PAGE)}); await new Promise((r) => setTimeout(r, 400)); return 1; })()`);

    await open('a');
    const opened = look();
    for (const k of ['K', 'e', 'p', 't']) await press(k);
    const typed = look();
    // Tab to Cancel, to Save, then out of the box.
    await press('Tab'); await press('Tab');
    const onSave = look();
    await press('Tab'); await pause(150);
    const left = look();
    row('Tab out of the box closes it and saves nothing',
      opened.box && opened.inBox && typed.value === 'Kept' && onSave.box && onSave.inBox && !left.box && left.saved.length === 0, { opened, typed, onSave, left });

    await open('a');
    const again = look();
    row('Save Section again shows the name typed before', again.box && again.inBox && again.value === 'Kept', again);
    await press('Escape');
    await open('a');
    const forgot = look();
    row('Escape closes it and forgets the typed name', forgot.box && forgot.value === 'Words a', forgot);

    // Saved as 'Words a', then Save Section on it again: the box asks; a press on b's block in the canvas closes it.
    await press('Enter'); await pause(300);
    await open('a');
    await press('Enter'); await pause(200);
    const asked = look();
    const at = evalJs(S, `(() => { const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), el = f.contentDocument.querySelector('section[data-section-id="b"] .fe-block'); el.scrollIntoView({ block: 'center' }); const q = el.getBoundingClientRect(); return JSON.stringify([Math.round(o.left + q.left + q.width / 2), Math.round(o.top + q.top + q.height / 2)]); })()`);
    const covered = evalJs(S, `(() => { const g = document.querySelector('${BOX}'); if (!g) return JSON.stringify(false); const r = g.getBoundingClientRect(); return JSON.stringify(${at[0]} >= r.left && ${at[0]} <= r.right && ${at[1]} >= r.top && ${at[1]} <= r.bottom); })()`);
    mouse(S, 'move', at[0], at[1]); await pause(60);
    mouse(S, 'down', at[0], at[1], { buttons: 1 }); await pause(40);
    mouse(S, 'up', at[0], at[1]); await pause(300);
    const pressed = look();
    row('asked about a taken name, a press in the canvas closes the box and Saved stays as it was',
      asked.box && asked.ask === 'A saved section is called Words a' && !covered && !pressed.box && JSON.stringify(pressed.saved) === JSON.stringify(['Words a']), { asked, at, covered, pressed });
    evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  }
};
