// Phone order (ours, not read on the oracle): a 'Phone order' switch beside the Mobile view's width chip puts a small round
// number on every block a phone shows, 1 for the one it shows first in its section, counting top to bottom and then left to
// right as a visitor scrolls. A stack is one block; a block hidden on the phone is left out and the count closes up. The
// numbers are editor marks (.fe-phone-num), drawn again with the labels after every redraw (a move, a drag, Restack, an
// undo), never in the model or on the published page, and off in Preview and on desktop. The switch is kept for the session.

const KEY = 'fluid-editor:phone-order:v1';

// The ids of a section's blocks in the order a phone shows them: by the phone row they start on, then the column.
export function phoneOrder(blocks, lay = (b) => b.layout?.mobile) {
  return (blocks || [])
    .map((b) => ({ id: b.id, l: lay(b) }))
    .filter((x) => x.l && !x.l.hidden && Array.isArray(x.l.area))
    .sort((x, y) => x.l.area[0] - y.l.area[0] || x.l.area[1] - y.l.area[1])
    .map((x) => x.id);
}

// sections(): the model's sections; view(): 'desktop' or 'mobile'; fe(sid): the section's grid element, or null.
// Returns the switch (the editor sets it beside the width chip) and draw(sids), which marks those sections (all without).
export function bindPhoneOrder({ sections, view, fe }) {
  let on = false;
  try { on = sessionStorage.getItem(KEY) === '1'; } catch {}
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pw-order';
  button.setAttribute('role', 'switch');
  button.textContent = 'Phone order';
  const draw = (sids) => {
    button.setAttribute('aria-checked', String(on));
    const all = sections(), want = new Set(sids || all.map((s) => s.id));
    for (const sid of want) for (const el of fe(sid)?.querySelectorAll(':scope > .fe-phone-num') || []) el.remove();
    if (!on || view() !== 'mobile') return;
    for (const s of all) {
      if (!want.has(s.id)) continue;
      const host = fe(s.id);
      if (!host) continue;
      phoneOrder(s.blocks).forEach((bid, k) => {
        const b = s.blocks.find((x) => x.id === bid);
        const box = host.ownerDocument.createElement('div');
        box.className = 'fe-phone-num';
        box.dataset.for = bid;
        box.setAttribute('aria-hidden', 'true');
        box.style.gridArea = b.layout.mobile.area.join(' / ');
        const n = host.ownerDocument.createElement('span');
        n.textContent = String(k + 1);
        box.append(n);
        host.append(box);
      });
    }
  };
  button.addEventListener('click', () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    draw();
  });
  button.setAttribute('aria-checked', String(on));
  return { button, draw, get on() { return on; } };
}
