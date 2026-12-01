// A published Map's place (ours; the oracle's map service and its place card are out of scope, 0005): the panel's Business
// Name, Address, City and Country name the map ('Map: Harbor Cafe, 1 Pier Rd, Oslo, Norway'), and the pin becomes a button
// named by the business. A press on it, or Enter with the map focused, opens a card over the pin: the name in bold, the
// address under it and a Get directions link to a maps search in a new tab. A press beside it, Escape or its close button
// folds it away. placeMap (map-pan.js) moves the card with the pin. With every field empty the map is as before.
//
//   .page-map  role group, aria-label 'Map: …'
//     button.fe-map-pin  aria-label <name>  aria-expanded       the pin svg inside
//     div.fe-map-card[hidden]  role dialog                       close button, <b>name</b>, address lines, Get directions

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
  const href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.name, ...p.lines].filter(Boolean).join(', '))}`;
  return `<button type="button" class="fe-map-pin" aria-label="${label}" aria-expanded="false" aria-controls="${id}">${pinSvg.replace(' class="fe-map-pin"', '')}</button>`
    + `<div class="fe-map-card" id="${id}" role="dialog" aria-label="${label}" hidden><button type="button" class="fe-map-card-close" aria-label="Close">×</button>`
    + `${p.name ? `<b>${esc(p.name)}</b>` : ''}${p.lines.map((l) => `<span>${esc(l)}</span>`).join('')}`
    + `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">Get directions</a></div>`;
}

export function bindMapPlace(doc) {
  const win = doc.defaultView, editing = () => win.frameElement && !doc.body.classList.contains('is-preview');
  const show = (pm, on) => {
    const card = pm.querySelector('.fe-map-card'), pin = pm.querySelector('button.fe-map-pin');
    if (!card || !pin) return;
    card.hidden = !on;
    pin.setAttribute('aria-expanded', String(on));
  };
  doc.addEventListener('click', (e) => {
    if (editing()) return;
    const t = e.target, pin = t.closest?.('button.fe-map-pin'), close = t.closest?.('.fe-map-card-close');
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
