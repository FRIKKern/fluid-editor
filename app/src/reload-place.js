// After a reload the editor reopens where the tab was left (ours, not read on the oracle): the canvas at the same section
// and offset, and what was picked (preview-return.js keeps and gives it: the block or group with its toolbar, the Edit
// panel's tab, Edit Section's tab, Layers). Kept per page in session storage on each selection change, scroll stop and on
// leaving the tab; a section or block gone since is skipped. A fresh visit opens at the top with nothing picked, as before.

const placeKey = (name) => `fluid-editor:place:v1${name ? `:${name}` : ''}`;
let ed = null, ready = false, soon = 0, still = 0;

// ed: name() the page, doc() the canvas document, sectionEl(sid), picked() what preview-return.js keep() gives now, and
// give(kept) that puts it back.
export function bindReloadPlace(editor) { ed = editor; }

// Where the canvas is: the first section still showing below its top, and how far its top sits from the canvas's top.
function placeOf(doc) {
  for (const s of doc?.querySelectorAll('section[data-section-id]') || []) {
    const r = s.getBoundingClientRect();
    if (r.height && r.bottom > 0) return { sid: s.dataset.sectionId, top: Math.round(r.top) };
  }
  return null;
}

function save() {
  clearTimeout(soon);
  if (!ready || !ed) return;
  try { sessionStorage.setItem(placeKey(ed.name()), JSON.stringify({ picked: ed.picked(), at: placeOf(ed.doc()) })); } catch {}
}

// The selection changed: kept once the press's own handlers have opened what they open.
export function keepPlace() { if (!ready) return; clearTimeout(soon); soon = setTimeout(save); }

function scrollBack(at) {
  const doc = ed.doc(), win = doc?.defaultView, el = at && ed.sectionEl(at.sid);
  if (el && win) win.scrollTo({ top: win.scrollY + el.getBoundingClientRect().top - at.top, behavior: 'instant' });
}

// At boot, once the canvas is drawn: a reload gives back the kept place; anything else starts keeping from here.
export function reopenPlace() {
  if (!ed) return;
  let kept = null;
  try {
    const nav = performance.getEntriesByType('navigation')[0]?.type;
    if (nav === 'reload' || nav === 'back_forward') kept = JSON.parse(sessionStorage.getItem(placeKey(ed.name())) || 'null');
  } catch {}
  const win = ed.doc()?.defaultView;
  win?.addEventListener('scroll', () => { if (!ready) return; clearTimeout(still); still = setTimeout(save, 200); });
  addEventListener('pagehide', save);
  const done = () => { ready = true; };
  if (!kept) { done(); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    scrollBack(kept.at);
    try { if (kept.picked) ed.give(kept.picked); } catch {}
    requestAnimationFrame(() => { scrollBack(kept.at); done(); }); // a selected block or its panel may have moved the canvas
  }));
}
