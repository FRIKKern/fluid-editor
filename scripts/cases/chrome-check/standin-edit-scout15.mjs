// Scout 15 slice 2: the Edit panel kept its last tab per block type, and every panel stand-in (Donation, Menu, Scheduling,
// Search Field…) is a shape, so after Menu's Formatting Help or Donation's Design an Edit on Search Field or Scheduling
// opened a tab they don't have: no panel, a page error, and 15 of the 37 Add Block kinds without an Edit panel for the
// rest of the session. At 1440, each of the 37 kinds in a blank section of its own, in turn: Edit from its toolbar, then
// its last tab (a tab other than the first where it has one), so the next kind opens after another kind's last tab. Menu
// comes just before Search Field and Donation just before Scheduling. Each panel (or, for Calendar, Chart, Page Link and
// the other kinds dialogs.js holds, its dialog) opens for that block, with a tab of its own on and words in its body, and
// the page throws nothing.
import { BASE } from '../../lib/base.mjs';

const KINDS = ['Text', 'Image', 'Button', 'Video', 'Form', 'Accordion', 'Shape', 'Scrolling', 'Line', 'Product', 'Pricing Plan', 'Menu', 'Search Field',
  'Donation', 'Scheduling', 'Summary', 'Newsletter', 'Quote', 'Audio', 'Calendar', 'Map', 'Chart', 'Code', 'Markdown', 'Embed', 'Social Links', 'Page Link',
  'Tag Cloud', 'RSS', 'Archive', 'Instagram', 'Tock', 'SoundCloud', 'Flickr', 'OpenTable', 'Zola', 'Bandsintown'];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, cleanStart, browser, add }) => {
  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
  await pause(600);
  if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  const ids = evalJs(S, `(() => { window.__s15errs = []; addEventListener('error', (e) => window.__s15errs.push(String(e.message)), true); addEventListener('unhandledrejection', (e) => window.__s15errs.push(String(e.reason)));
    const out = {}; for (const k of ${JSON.stringify(KINDS)}) { try { const sid = fe.addSection(); fe.addBlock(sid, k, true); const s = fe.model.sections.find((x) => x.id === sid), b = s?.blocks.at(-1); out[k] = b ? [sid, b.id] : null; } catch (e) { out[k] = null; } }
    return JSON.stringify(out); })()`);
  const seen = [];
  for (const k of KINDS) {
    const id = ids[k];
    if (!id) { seen.push(`${k}: not added`); continue; }
    const r = evalJs(S, `(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), p = document.getElementById('block-panel');
      if (!p.hidden) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(200); }
      const errs = window.__s15errs.length;
      if (!document.getElementById('block-dialog').hidden) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(200); }
      fe.select(${JSON.stringify(id[0])}, ${JSON.stringify(id[1])}); await wait(300);
      document.getElementById('site-frame').contentDocument.querySelector('[data-block-id="${id[1]}"]')?.scrollIntoView({ block: 'center' }); await wait(200);
      const edit = document.querySelector('#block-toolbar [data-tb="edit"]');
      if (!edit) return JSON.stringify({ open: false, why: 'no Edit' });
      edit.click(); await wait(500);
      // Calendar, Chart, Page Link and the other older kinds open a dialog of their own (dialogs.js), the rest the Edit panel.
      const d = document.getElementById('block-dialog'), dlg = !d.hidden && !!d.getClientRects().length, host = dlg ? d : p;
      const tabSel = dlg ? '[data-dl-tab]' : '[data-btab]', key = dlg ? 'dlTab' : 'btab', isOn = () => host.querySelector(tabSel + '.is-on')?.dataset[key] || null;
      const tabs = [...host.querySelectorAll(tabSel)].map((x) => x.dataset[key]), on = isOn();
      const body = dlg ? d : p.querySelector('.sp-body');
      const open = dlg ? d.dataset.bid === ${JSON.stringify(id[1])} && d.textContent.trim().length > 0 && (!tabs.length || on != null)
        : !p.hidden && !!p.getClientRects().length && p.dataset.bid === ${JSON.stringify(id[1])} && !!body && body.textContent.trim().length > 0 && (on != null || !!p.querySelector('.sp-body.is-bare'));
      // Its last tab, so the next kind opens after it.
      const last = tabs.at(-1);
      if (open && last && last !== on) { host.querySelector(tabSel + '[data-' + (dlg ? 'dl-tab' : 'btab') + '="' + last + '"]').click(); await wait(300); }
      return JSON.stringify({ open, dlg, tabs, on, last, lastOn: isOn(), errs: window.__s15errs.slice(errs) });
    })()`);
    if (!r.open || r.errs.length || (r.last && r.lastOn !== r.last)) seen.push(`${k}: ${JSON.stringify(r)}`);
  }
  const errs = evalJs(S, 'JSON.stringify(window.__s15errs)');
  add('Edit on each of the 37 Add Block kinds after another kind\'s last tab (Menu ▸ Formatting Help, then Search Field; Donation ▸ Design, then Scheduling): its panel (or its dialog) opens, no page error',
    Object.values(ids).filter(Boolean).length === KINDS.length && !seen.length && !errs.length, `${KINDS.length - seen.length} of ${KINDS.length} open; ${seen.slice(0, 6).join(' | ')}; errors: ${errs.slice(0, 3).join(' | ')}`);
};
