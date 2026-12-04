// Animations (ours, not read on the oracle): a switch in the top bar puts a small mark on the top right corner of every
// block with an animation that plays in this view, desktop or Mobile, reading its row's name (anim-name.js: its own, or its trigger's, 'On Appear', 'Loop') or, with
// several rows, how many. With a Site Styles animation picked, the blocks it plays on (the ones with no rows of their own,
// as render.js skips the others) get a dotted outline instead. A press on a mark selects the block and opens its Edit panel
// on the Animation tab (editor.js). Marks follow every step and the Desktop/Mobile switch; a row switched off, or off on
// the phone only, has no mark there. Off in Preview, never on the published page (editor layers, not the model). Kept for
// the session.
import { rowOn, playing } from './animations.js';
import { rowName } from './anim-name.js';
import { playAllButton } from './anim-playall.js';

const KEY = 'fe-anim-marks';
let on = (() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } })();
export const animMarksShown = () => on;

// What block b shows in view: label, the trigger's name for one row that plays or the count for several, null for none;
// site, true when the Site Styles animation (siteAnim, its style or '') plays on it. Pure.
export function animSummary(b, view, siteAnim) {
  const rows = playing((b?.animations || []).map((a) => rowOn(a, view)));
  const label = rows.length === 1 ? rowName(rows[0]) : rows.length > 1 ? String(rows.length) : null;
  return { label, n: rows.length, site: !!siteAnim && !b?.animations?.length };
}

// sections(): the model's sections on the canvas; view(): 'desktop' or 'mobile'; fe(sid): the section's grid element, or
// null; lay(b): the block's layout in view; siteAnim(): the Site Styles animation style or ''; name(b): the block's name;
// open(sid, bid): select and open its Animation tab; preview(): the canvas is previewed; button: the top bar switch;
// win(): the canvas window, el(bid): the block's element, styles(): Site Styles, for Play all (anim-playall.js) beside it.
export function bindAnimMarks({ sections, view, fe, lay, siteAnim, name, open, preview, button, win, el, styles }) {
  const playAll = button && win ? playAllButton(button, () => ({ win: win(), sections: sections(), view: view(), styles: styles?.(), fe, el })) : null;
  const paint = (sids) => {
    playAll?.show(on && !preview());
    const all = sections(), want = new Set(sids || all.map((s) => s.id)), v = view(), st = siteAnim();
    for (const s of all) {
      const host = want.has(s.id) && fe(s.id);
      if (!host) continue;
      const items = !on || preview() ? [] : (s.blocks || []).flatMap((b) => {
        const l = lay(b);
        if (!l || l.hidden || !Array.isArray(l.area)) return [];
        const m = animSummary(b, v, st);
        return m.label || m.site ? [{ b, area: l.area.join(' / '), ...m }] : [];
      });
      // Drawn again only when something it shows changed, so a press on a mark is never cut short by a step.
      const key = JSON.stringify(items.map((x) => [x.b.id, x.area, x.label, x.site]));
      if (host.dataset.animMarks === key) continue;
      host.dataset.animMarks = key;
      for (const el of host.querySelectorAll(':scope > .fe-anim-mark-box')) el.remove();
      for (const x of items) {
        const d = host.ownerDocument, box = d.createElement('div');
        box.className = `fe-anim-mark-box${x.site && !x.label ? ' is-site' : ''}`;
        box.dataset.for = x.b.id;
        box.style.gridArea = x.area;
        if (x.label) {
          const btn = d.createElement('button');
          btn.type = 'button';
          btn.className = 'fe-anim-mark';
          btn.textContent = x.label;
          btn.setAttribute('aria-label', `${name(x.b)}: ${x.n === 1 ? x.label : `${x.n} animations`}, open its Animation tab`);
          // The press is the mark's alone: no pick, marquee or drag starts under it.
          btn.addEventListener('pointerdown', (e) => e.stopPropagation());
          btn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); open(s.id, x.b.id); });
          box.append(btn);
        }
        host.append(box);
      }
    }
  };
  const mark = () => { button?.setAttribute('aria-checked', String(on)); button?.classList.toggle('is-on', on); playAll?.show(on && !preview()); };
  const toggle = () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    mark();
    paint();
    return on;
  };
  mark();
  button?.addEventListener('click', () => toggle());
  return { redraw: paint, toggle };
}
