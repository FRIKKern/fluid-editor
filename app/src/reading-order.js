// Reading order (ours, not read on the oracle): a 'Reading order' switch in the top bar puts a small number on every block a
// section shows, 1 for the first in the published page's order: the section's blocks array, which the markup follows, so the
// order a screen reader reads and Tab goes through. A number read against the layout (a block read after one that sits lower
// on the page, or level and right of it) is red. Each section gets a Match Layout button, which puts its blocks in layout
// order, top to bottom then left to right, as one undo step: only the order changes, nothing moves on the canvas. Alt+ArrowUp
// and Alt+ArrowDown on a focused number move its block one place. Editor marks only, off in Preview; the switch is kept for
// the session.
import { layoutOrder } from './block-tab.js';

const KEY = 'fe-reading-order';
const layOf = (view) => (b) => {
  const lay = typeof view === 'function' ? view(b) : b.layout?.[view];
  const area = lay?.area;
  return Array.isArray(area) && area.length === 4 && Array.from(area).every(Number.isFinite) ? lay : null;
};

// The blocks shown in the view ('desktop', 'mobile' or a lay(b) function), in the page's order: { id, n, jump } each, n from
// 1, jump when a block read before it comes after it in layout order.
export function jumps(blocks, view) {
  const rank = new Map(layoutOrder(blocks, layOf(view)).map((id, k) => [id, k]));
  const shown = (blocks || []).filter((b) => rank.has(b.id));
  // The highest layout place read so far: a block jumps when one read before it sits later, in one pass.
  let most = -Infinity;
  return shown.map((b, k) => {
    const r = rank.get(b.id), jump = most > r;
    if (r > most) most = r;
    return { id: b.id, n: k + 1, jump };
  });
}

// The blocks with the shown ones in layout order, each in a place a shown one held; hidden ones keep theirs.
export function matchLayout(blocks, view) {
  blocks ??= [];
  const order = layoutOrder(blocks, layOf(view)), ids = new Set(order), byId = new Map(blocks.map((b) => [b.id, b]));
  let k = 0;
  return blocks.map((b) => (ids.has(b.id) ? byId.get(order[k++]) : b));
}

// The blocks with bid one shown place earlier (by -1) or later (by 1) in the page's order; null when it can't go.
export function moveRead(blocks, view, bid, by) {
  if (by !== -1 && by !== 1) return null;
  const shown = jumps(blocks, view).map((x) => x.id), at = shown.indexOf(bid), to = at + by;
  if (at < 0 || to < 0 || to >= shown.length) return null;
  const out = [...blocks], i = out.findIndex((b) => b.id === bid), j = out.findIndex((b) => b.id === shown[to]);
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

// sections(): the model's sections; view(): 'desktop' or 'mobile'; fe(sid): the section's grid element, or null (Preview
// hides the marks by its body class); button: the top bar switch; reorder(sid, blocks, label): the editor sets the section's blocks
// as one undo step and draws it again.
export function bindReadingOrder({ sections, view, fe, button, reorder }) {
  let on = false;
  try { on = sessionStorage.getItem(KEY) === '1'; } catch {}
  const keep = (el) => { for (const t of ['pointerdown', 'mousedown', 'click', 'dblclick']) el.addEventListener(t, (e) => e.stopPropagation()); };
  const draw = (sids) => {
    button?.setAttribute('aria-checked', String(on));
    button?.classList.toggle('is-on', on);
    const all = sections(), want = sids || all.map((s) => s.id);
    for (const sid of want) for (const el of fe(sid)?.querySelectorAll(':scope > .fe-read-num, :scope > .fe-read-match-box') || []) el.remove();
    if (!on) return;
    for (const sid of want) {
      const s = all.find((x) => x.id === sid), host = s && fe(sid);
      if (!host) continue;
      const doc = host.ownerDocument, list = jumps(s.blocks, view());
      // Each number's block by id, the first with it as find gave, in one pass instead of a scan per number (NaN never
      // matched with ===, so it stays out).
      const byId = new Map();
      for (const b of s.blocks || []) if (b.id === b.id && !byId.has(b.id)) byId.set(b.id, b);
      for (const { id, n, jump } of list) {
        const box = doc.createElement('div');
        box.className = 'fe-read-num';
        box.dataset.for = id;
        box.style.gridArea = byId.get(id).layout[view()].area.join(' / ');
        const num = doc.createElement('button');
        num.type = 'button';
        num.className = jump ? 'fe-read-n is-jump' : 'fe-read-n';
        num.dataset.for = id;
        num.textContent = String(n);
        num.setAttribute('aria-label', `Read ${n} of ${list.length}${jump ? ', before a block above it' : ''}. Alt+Up or Alt+Down moves it`);
        keep(num);
        num.addEventListener('keydown', (e) => {
          if (!e.altKey || e.metaKey || e.ctrlKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
          e.preventDefault(); e.stopPropagation();
          const cur = sections().find((x) => x.id === sid), next = cur && moveRead(cur.blocks, view(), id, e.key === 'ArrowUp' ? -1 : 1);
          if (!next) return;
          reorder(sid, next, `Moved ${id} in the reading order`);
          fe(sid)?.querySelector(`:scope > .fe-read-num > .fe-read-n[data-for="${id}"]`)?.focus({ preventScroll: true });
        });
        box.append(num);
        host.append(box);
      }
      if (list.length < 2) continue;
      const match = doc.createElement('button');
      match.type = 'button';
      match.className = 'fe-read-match';
      match.dataset.sid = sid;
      match.textContent = 'Match Layout';
      match.title = 'Put this section’s reading order in layout order, top to bottom then left to right';
      keep(match);
      match.addEventListener('click', () => { const cur = sections().find((x) => x.id === sid); if (cur) reorder(sid, matchLayout(cur.blocks, view()), 'Matched the reading order to the layout'); });
      const mbox = doc.createElement('div');
      mbox.className = 'fe-read-match-box';
      mbox.append(match);
      host.append(mbox);
    }
  };
  button?.addEventListener('click', () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    draw();
  });
  draw([]);
  return { draw, get on() { return on; } };
}
