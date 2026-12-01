// A published Map's place (ours; the oracle's map service and its place card are out of scope, 0005): the panel's Business
// Name, Address, City and Country name the map ('Map: Harbor Cafe, 1 Pier Rd, Oslo, Norway'), and the pin becomes a button
// named by the business. A press on it, or Enter with the map focused, opens a card over the pin: the name in bold, the
// address under it, Copy address (name and lines, one per line; reads Copied for 2s) and Get directions, a menu of Google
// Maps, Apple Maps and OpenStreetMap, each a directions link in a new tab, the last pick first (kept in this browser). The
// menu takes Up, Down, Home, End, Enter, and Escape back to its button. A press beside the card, Escape or its close button
// folds it away. placeMap (map-pan.js) moves the card with the pin. With every field empty the map is as before.
//
//   .page-map  role group, aria-label 'Map: …'
//     button.fe-map-pin  aria-label <name>  aria-expanded       the pin svg inside
//     div.fe-map-card[hidden]  role dialog                       close button, <b>name</b>, address lines,
//       button.fe-map-copy  button.fe-map-dir[aria-haspopup=menu]  ul.fe-map-dir-menu[hidden] role menu  a[role=menuitem][data-svc]

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const placeOf = (b) => {
  const f = (k) => String(b[k] ?? '').trim();
  return { name: f('mapName'), lines: [f('mapAddress'), f('mapCity'), f('mapCountry')].filter(Boolean) };
};
const hasPlace = (p) => !!(p.name || p.lines.length);

// The attributes the map's box takes: role and name. A box holding a button is a group, not an image.
export const mapNameAttrs = (b, live) => {
  const p = placeOf(b);
  if (!live || !hasPlace(p)) return 'role="img" aria-label="Map"';
  return `role="group" aria-label="${esc(`Map: ${[p.name, ...p.lines].filter(Boolean).join(', ')}`)}"`;
};

// The pin as drawn, or (published, with a place) the pin as a button and its card.
export function mapPinHtml(b, live, pinSvg) {
  const p = placeOf(b);
  if (!live || !hasPlace(p)) return pinSvg;
  const id = `fe-map-card-${esc(b.id)}`, label = esc(p.name || p.lines[0]);
  const to = encodeURIComponent([p.name, ...p.lines].filter(Boolean).join(', '));
  const services = [['google', 'Google Maps', `https://www.google.com/maps/dir/?api=1&destination=${to}`],
    ['apple', 'Apple Maps', `https://maps.apple.com/?daddr=${to}`], ['osm', 'OpenStreetMap', `https://www.openstreetmap.org/directions?to=${to}`]];
  const items = services.map(([k, name, href]) => `<li role="none"><a role="menuitem" tabindex="-1" data-svc="${k}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('');
  return `<button type="button" class="fe-map-pin" aria-label="${label}" aria-expanded="false" aria-controls="${id}">${pinSvg.replace(' class="fe-map-pin"', '')}</button>`
    + `<div class="fe-map-card" id="${id}" role="dialog" aria-label="${label}" hidden><button type="button" class="fe-map-card-close" aria-label="Close">×</button>`
    + `${p.name ? `<b>${esc(p.name)}</b>` : ''}${p.lines.map((l) => `<span>${esc(l)}</span>`).join('')}`
    + `<div class="fe-map-card-acts"><button type="button" class="fe-map-copy">Copy address</button>`
    + `<button type="button" class="fe-map-dir" aria-haspopup="menu" aria-expanded="false" aria-controls="${id}-dir">Get directions</button></div>`
    + `<ul class="fe-map-dir-menu" id="${id}-dir" role="menu" aria-label="Get directions" hidden>${items}</ul></div>`;
}

// Runs as text on the published page (MAP_PLACE_SCRIPT), so everything it uses is inside it.
export function bindMapPlace(doc) {
  const win = doc.defaultView, editing = () => win.frameElement && !doc.body.classList.contains('is-preview');
  const KEY = 'fluid-editor:map-directions';
  const last = () => { try { return win.localStorage.getItem(KEY); } catch { return null; } };
  const menu = (card, on, focus) => { // the Get directions menu; on: open it, the last pick first; focus: 0 first item, -1 last
    const btn = card.querySelector('.fe-map-dir'), list = card.querySelector('.fe-map-dir-menu');
    if (!btn || !list) return;
    if (on) {
      const first = list.querySelector(`a[data-svc="${last()}"]`)?.parentElement;
      if (first) list.prepend(first);
    }
    list.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    const links = [...list.querySelectorAll('a')];
    if (on && focus != null) links.at(focus)?.focus();
  };
  const show = (pm, on) => {
    const card = pm.querySelector('.fe-map-card'), pin = pm.querySelector('button.fe-map-pin');
    if (!card || !pin) return;
    if (!on) menu(card, false);
    card.hidden = !on;
    pin.setAttribute('aria-expanded', String(on));
  };
  const copy = (btn) => {
    const card = btn.closest('.fe-map-card'), cb = win.navigator.clipboard;
    const text = [...card.querySelectorAll(':scope > b, :scope > span')].map((el) => el.textContent).join('\n');
    if (!cb) return;
    cb.writeText(text).then(() => {
      btn.textContent = 'Copied';
      clearTimeout(btn.feCopied);
      btn.feCopied = setTimeout(() => { btn.textContent = 'Copy address'; }, 2000);
    }, () => {});
  };
  doc.addEventListener('click', (e) => {
    if (editing()) return;
    const t = e.target, pin = t.closest?.('button.fe-map-pin'), close = t.closest?.('.fe-map-card-close');
    const dir = t.closest?.('.fe-map-dir'), pick = t.closest?.('.fe-map-dir-menu a[data-svc]'), copyBtn = t.closest?.('.fe-map-copy');
    if (copyBtn) copy(copyBtn);
    if (pick) { try { win.localStorage.setItem(KEY, pick.dataset.svc); } catch { /* storage off: no order kept */ } }
    for (const card of doc.querySelectorAll('.fe-map-card')) {
      const list = card.querySelector('.fe-map-dir-menu');
      if (dir && card.contains(dir)) menu(card, !!list?.hidden, list?.hidden ? (e.detail === 0 ? 0 : null) : null);
      else if (list && !list.hidden) menu(card, false); // a pick, or a press anywhere else
    }
    for (const pm of doc.querySelectorAll('.page-map')) {
      const card = pm.querySelector('.fe-map-card');
      if (!card) continue;
      if (pin && pm.contains(pin)) { show(pm, card.hidden); continue; }
      if (close && card.contains(close)) { show(pm, false); pm.querySelector('button.fe-map-pin')?.focus(); continue; }
      if (!card.hidden && !card.contains(t)) show(pm, false); // a press beside it
    }
  });
  doc.addEventListener('keydown', (e) => {
    if (editing() || e.altKey || e.ctrlKey || e.metaKey) return;
    const pm = e.target.closest?.('.page-map'), card = pm?.querySelector('.fe-map-card');
    if (e.key === 'Enter' && card && e.target === pm) { e.preventDefault(); show(pm, card.hidden); return; }
    const list = card?.querySelector('.fe-map-dir-menu'), btn = card?.querySelector('.fe-map-dir');
    if (list && e.target === btn && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); menu(card, true, e.key === 'ArrowUp' ? -1 : 0); return; }
    if (list && !list.hidden && (list.contains(e.target) || e.target === btn)) {
      const links = [...list.querySelectorAll('a')], i = links.indexOf(e.target), n = links.length;
      const to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to != null && i >= 0) { e.preventDefault(); links[to].focus(); return; }
      if (e.key === 'Escape') { e.preventDefault(); menu(card, false); btn.focus(); return; } // back to its button, the card stays
      if (e.key === 'Tab') menu(card, false);
    }
    if (e.key !== 'Escape') return;
    for (const open of doc.querySelectorAll('.fe-map-card:not([hidden])')) { // wherever the focus is
      const inside = open.contains(e.target), at = open.closest('.page-map');
      e.preventDefault();
      show(at, false);
      if (inside) at.querySelector('button.fe-map-pin')?.focus();
    }
  });
}
// Appended to MAP_PAN_SCRIPT (map-pan.js): the function as text, so the published page needs no module.
export const MAP_PLACE_SCRIPT = `(${bindMapPlace})(document);`;
