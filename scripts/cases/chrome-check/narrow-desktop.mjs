// Desktop View in a window too narrow for it (view-fit.js; the 2026-12-10 scout found the ring and handles on the desktop
// grid while the canvas drew the phone layout under 768 px: 70 px off the selected button at 375, and every width greyed
// with no reason). At 375 and 600, a real press on Desktop View: the editor shows Mobile View with its note, the Desktop View
// button is greyed with its reason as its description, and an ArrowLeft onto it from Mobile View reaches that reason but
// leaves the view alone. The ring of the demo's first Text and its Learn more button matches the block as drawn, within 1 px.
// Widened to 1024 the editor goes back to Desktop View on its own, the ring still matches, and the width menu, opened and
// walked by the keyboard, gives each greyed width its reason, shown under it and read as its description. A Mobile View the
// person picked in a narrow window stays when the window widens.
import { BASE } from '../../lib/base.mjs';

const TEXT = 'yui_3_17_2_1_1793705139153_437', BUTTON = 'yui_3_17_2_1_1793705139153_932';

// The selected block's ring and the block as drawn, in the frame's coordinates.
const RING = (bid) => `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
  const f = document.getElementById('site-frame'), d = f.contentDocument, sid = fe.model.sections[0].id;
  const el = d.querySelector('.fe-block[data-block-id="${bid}"]'); el.scrollIntoView({ block: 'center' }); await sleep(250);
  fe.select(sid, '${bid}'); await sleep(300);
  const ring = d.querySelector('section[data-section-id="' + sid + '"] .fluid-engine > .fe-indicator:not(.is-member):not(.is-hover)');
  const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 10) / 10); };
  const out = { bp: fe.bp, block: box(el), ring: box(ring) }; fe.select(null); return JSON.stringify(out); })()`;
const VIEW = `(() => { const b = document.getElementById('bp-desktop'), n = document.getElementById('view-fit-note'), why = b.getAttribute('aria-describedby');
  return JSON.stringify({ bp: fe.bp, note: n && !n.hidden && n.getClientRects().length ? n.textContent : null, noteRole: n?.getAttribute('role') || null,
    off: b.getAttribute('aria-disabled'), why: why ? document.getElementById(why)?.textContent : null, tip: b.dataset.tip,
    focus: document.activeElement?.id || null, mobileOn: document.getElementById('bp-mobile').getAttribute('aria-checked') }); })()`;
const within = (a, b) => !!a && !!b && a.every((v, k) => Math.abs(v - b[k]) <= 1);

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const fresh = async (w) => {
    viewport(S, w, 800);
    cleanStart(S, BASE);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20); await pause(800);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  for (const w of [375, 600]) {
    await fresh(w);
    browser(S, 'click', '#bp-desktop'); await pause(500);
    const v = evalJs(S, VIEW);
    add(`narrow desktop ${w}: Desktop View shows Mobile View, with a note that says why`,
      v.bp === 'mobile' && v.mobileOn === 'true' && v.note === 'Mobile View. Desktop View needs a window at least 768 px wide.' && v.noteRole === 'status', JSON.stringify(v));
    add(`narrow desktop ${w}: the Desktop View button is greyed, its reason read with it and in its tip`,
      v.off === 'true' && v.why === 'Desktop View: needs a window at least 768 px wide' && v.tip === v.why, JSON.stringify(v));
    for (const [name, bid] of [['Text', TEXT], ['button', BUTTON]]) {
      const r = evalJs(S, RING(bid));
      add(`narrow desktop ${w}: the ${name}'s ring matches the block as drawn, within 1 px`, within(r.ring, r.block), JSON.stringify(r));
    }
    // The keyboard: Mobile View focused, ArrowLeft goes onto Desktop View, which takes the focus and keeps its reason.
    evalJs(S, `(() => { document.getElementById('bp-mobile').focus(); return 1; })()`);
    browser(S, 'press', 'ArrowLeft'); await pause(400);
    const k = evalJs(S, VIEW);
    add(`narrow desktop ${w}: ArrowLeft reaches Desktop View and its reason, and the view stays Mobile`,
      k.focus === 'bp-desktop' && k.bp === 'mobile' && k.why === 'Desktop View: needs a window at least 768 px wide' && !!k.note, JSON.stringify(k));
  }
  // Widened from 600 to 1024: back in Desktop View on its own, no note, and the ring still on its block.
  viewport(S, 1024, 800); await pause(600);
  const back = evalJs(S, VIEW);
  add('narrow desktop: widened to 1024, the editor is back in Desktop View, the note gone', back.bp === 'desktop' && back.note === null && back.off === 'false' && back.why === null && back.tip === 'Desktop View', JSON.stringify(back));
  for (const [name, bid] of [['Text', TEXT], ['button', BUTTON]]) {
    const r = evalJs(S, RING(bid));
    add(`narrow desktop 1024: the ${name}'s ring matches the block as drawn, within 1 px`, r.bp === 'desktop' && within(r.ring, r.block), JSON.stringify(r));
  }
  // The width menu by the keyboard: Enter on the chip opens it, End goes to 1920, which is greyed with its reason.
  evalJs(S, `(() => { document.querySelector('.desk-width .pw-chip').focus(); return 1; })()`);
  browser(S, 'press', 'Enter'); await pause(200);
  browser(S, 'press', 'End'); await pause(200);
  const menu = evalJs(S, `(() => { const a = document.activeElement, why = a?.getAttribute('aria-describedby'), r = why && document.getElementById(why);
    const rows = [...document.querySelectorAll('.desk-width [role=option]')].map((o) => { const s = o.querySelector('.pw-why'); return [o.getAttribute('aria-label'), o.getAttribute('aria-disabled'), s && !s.hidden && s.getClientRects().length ? s.textContent : null]; });
    return JSON.stringify({ focus: a?.getAttribute('aria-label'), off: a?.getAttribute('aria-disabled'), why: r?.textContent || null, shown: !!r && r.getClientRects().length > 0, rows }); })()`);
  const greyed = menu.rows.filter((r) => r[1] === 'true'), open = menu.rows.filter((r) => r[1] === 'false');
  add('narrow desktop 1024: the width menu gives each greyed width its reason, under it',
    greyed.length === 3 && greyed.every(([name, , why]) => why === `Needs a window at least ${parseInt(name, 10)} px wide`) && open.length === 4 && open.every((r) => r[2] === null), JSON.stringify(menu.rows));
  add('narrow desktop 1024: End in the width menu reaches 1920 px, greyed, its reason its description',
    menu.focus === '1920 px' && menu.off === 'true' && menu.why === 'Needs a window at least 1920 px wide' && menu.shown, JSON.stringify(menu));
  browser(S, 'press', 'Enter'); await pause(200);
  const kept = evalJs(S, `(() => JSON.stringify({ chip: document.querySelector('.desk-width .pw-chip').textContent, open: !document.querySelector('.desk-width .pw-list').hidden }))()`);
  add('narrow desktop 1024: Enter on a greyed width picks nothing', kept.chip === 'Fit' && kept.open, JSON.stringify(kept));
  browser(S, 'press', 'Escape'); await pause(150);
  // Mobile View picked in a narrow window is the person's own: a wider window keeps it.
  await fresh(600);
  browser(S, 'click', '#bp-mobile'); await pause(400);
  viewport(S, 1024, 800); await pause(600);
  const own = evalJs(S, VIEW);
  add('narrow desktop: Mobile View picked at 600 stays when the window widens to 1024', own.bp === 'mobile' && own.note === null && own.off === 'false', JSON.stringify(own));
  evalJs(S, `(() => { fe.setBp('desktop'); localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  viewport(S, 1600, 1000);
};
