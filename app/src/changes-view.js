// Changes (ours, not read on the oracle): a switch in the top bar rings every block that differs from the last Save, in the
// view shown (desktop or Mobile, each compares its own places): green for a block added since, blue for one moved or resized,
// amber for one whose words or settings changed (amber wins when both). A block removed since shows as a dashed red box where
// it was saved. The section chrome's card says how many changes its section has, with Revert Section, which puts the section
// back as saved (the editor makes that one undo step), and Revert Block for a selected ringed block (block-revert.js). Editor layers only: off in Preview, never on the published page.

import { ringed, restorePill } from './block-revert.js';

const KEY = 'fe-show-changes';
let on = (() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } })();
export const changesShown = () => on;

const own = (o, drop) => JSON.stringify(Object.fromEntries(Object.entries(o || {}).filter(([k]) => !drop.includes(k))));
const place = (l) => JSON.stringify([l?.area, l?.z]);

// saved, now: the sections as saved and as they are; view: 'desktop' or 'mobile'. For each section on the page now, by id:
// added, moved, edited and removed block ids, the removed ones' saved areas (removedAt), look (the section's own settings,
// not its blocks or rows, changed), changed (anything in the section differs) and count (the blocks named plus 1 for look).
// A section not in the saved page has every block added and nothing to go back to (saved: false).
export function diffSections(saved, now, view) {
  const out = {};
  const was = new Map((saved || []).map((s) => [s.id, s]));
  for (const s of now || []) {
    const old = was.get(s.id), before = new Map((old?.blocks || []).map((b) => [b.id, b]));
    const d = { added: [], moved: [], edited: [], removed: [], removedAt: {}, look: false, saved: !!old };
    for (const b of s.blocks || []) {
      const o = before.get(b.id);
      if (!o) { d.added.push(b.id); continue; }
      const l = b.layout?.[view], ol = o.layout?.[view];
      if (own(b, ['layout']) !== own(o, ['layout']) || own(l, ['area', 'z']) !== own(ol, ['area', 'z'])) d.edited.push(b.id);
      else if (place(l) !== place(ol)) d.moved.push(b.id);
    }
    const ids = new Set((s.blocks || []).map((b) => b.id));
    for (const o of old?.blocks || []) if (!ids.has(o.id)) { d.removed.push(o.id); d.removedAt[o.id] = o.layout?.[view]?.area || null; }
    d.look = !!old && own(s, ['blocks', 'rows']) !== own(old, ['blocks', 'rows']);
    d.count = d.added.length + d.moved.length + d.edited.length + d.removed.length + (d.look ? 1 : 0);
    d.changed = !old || JSON.stringify(s) !== JSON.stringify(old);
    out[s.id] = d;
  }
  return out;
}

export const changesWords = (d) => (d.count ? `${d.count} change${d.count === 1 ? '' : 's'}` : 'Changed');

// saved(): the page's json at the last Save; sections(): the model's sections; view(): 'desktop' or 'mobile'; fe(sid): the
// section's grid element, or null; preview(): the canvas is previewed; button: the top bar switch; changed(): after a toggle;
// selected(): the selected block's id or null; revertBlock(sid, bid): Revert Block, and a press on a removed box's Restore.
export function bindChanges({ saved, sections, view, fe, preview, button, changed = () => {}, selected = () => null, revertBlock = null }) {
  let savedText = null, savedSecs = [], last = null, lastKey = null;
  const savedOf = () => { const t = saved(); if (t !== savedText) { savedText = t; try { savedSecs = JSON.parse(t).sections || []; } catch { savedSecs = []; } } return savedSecs; };
  const diff = () => {
    if (!on || preview()) { last = null; lastKey = null; return null; }
    const all = sections(), key = `${view()}\n${JSON.stringify(all)}`;
    if (key !== lastKey || saved() !== savedText) { last = diffSections(savedOf(), all, view()); lastKey = key; }
    return last;
  };
  // sids: the sections drawn again (all when none named).
  const paint = (sids) => {
    const d = diff(), all = sections(), want = sids || all.map((s) => s.id);
    for (const sid of want) {
      const host = fe(sid);
      if (!host) continue;
      for (const el of host.querySelectorAll(':scope > .fe-change-ring, :scope > .fe-change-removed')) el.remove();
      const c = d?.[sid], s = all.find((x) => x.id === sid);
      if (!c || !s) continue;
      const doc = host.ownerDocument, ring = (cls, id, area) => {
        if (!Array.isArray(area)) return null;
        const el = doc.createElement('div');
        el.className = cls;
        el.dataset.for = id;
        el.style.gridArea = area.join(' / ');
        host.append(el);
        return el;
      };
      const area = (id) => { const l = s.blocks.find((b) => b.id === id)?.layout?.[view()]; return l && !l.hidden ? l.area : null; };
      for (const id of c.added) ring('fe-change-ring is-added', id, area(id));
      for (const id of c.moved) ring('fe-change-ring is-moved', id, area(id));
      for (const id of c.edited) ring('fe-change-ring is-edited', id, area(id));
      for (const id of c.removed) { const el = ring('fe-change-removed', id, c.removedAt[id]); if (el && revertBlock) restorePill(el, sid, id, revertBlock); }
    }
  };
  // The count and Revert Section on the section chrome's card, when its section differs from the last Save.
  const chrome = (card, sid) => {
    const d = card && diff(), c = d?.[sid], bid = c?.saved && revertBlock && ringed(d, sid, selected()) ? selected() : '';
    const key = c?.changed ? `${sid}|${changesWords(c)}|${c.saved}|${bid}` : '', had = card?.querySelector(':scope > .sc-changes');
    if (had?.dataset.key === key) return; // kept: a press on Revert Section lands on the button it went down on
    had?.remove();
    if (!key) return;
    const row = card.ownerDocument.createElement('div');
    row.className = 'sc-changes';
    row.dataset.key = key;
    const words = card.ownerDocument.createElement('span');
    words.className = 'sc-changes-count';
    words.textContent = changesWords(c);
    row.append(words);
    if (c.saved) row.insertAdjacentHTML('beforeend', '<button type="button" class="sc-revert" data-sc="revert-section" aria-label="Revert Section" title="Put this section back as it was at the last Save">Revert Section</button>');
    if (bid) row.insertAdjacentHTML('beforeend', '<button type="button" class="sc-revert" data-sc="revert-block" aria-label="Revert Block" title="Put the selected block back as it was at the last Save">Revert Block</button>');
    card.append(row);
  };
  // After a step, a Save or a view switch: drawn again only when the page, the Save or the view differ from the last drawing.
  const refresh = () => { const k = lastKey, t = savedText; diff(); if (lastKey !== k || savedText !== t) paint(); };
  // The section as saved, a copy, or null when the saved page has none by that id.
  const savedSection = (sid) => { const s = savedOf().find((x) => x.id === sid); return s ? JSON.parse(JSON.stringify(s)) : null; };
  const mark = () => { button?.setAttribute('aria-checked', String(on)); button?.classList.toggle('is-on', on); };
  const toggle = () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    mark();
    paint();
    changed();
    return on;
  };
  mark();
  button?.addEventListener('click', () => toggle());
  return { redraw: paint, refresh, chrome, savedSection, toggle, diff, savedSections: savedOf };
}
