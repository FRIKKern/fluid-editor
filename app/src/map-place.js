// A published Map's place (ours; the oracle's map service and its place card are out of scope, 0005): the panel's Business
// Name, Address, City and Country name the map ('Map: Harbor Cafe, 1 Pier Rd, Oslo, Norway'), and the pin becomes a button
// named by the business. A press on it, or Enter with the map focused, opens a card over the pin: the name in bold, the
// address under it, Copy address (name and lines, one per line; reads Copied for 2s, and a status line says
// Address copied, or that it could not copy) and Get directions, a menu of Google
// Maps, Apple Maps and OpenStreetMap, each a directions link in a new tab, the last pick first (kept in this browser). The
// menu takes Up, Down, Home, End, Enter, and Escape back to its button. A press beside the card, Escape or its close button
// folds it away. placeMap (map-pan.js) moves the card with the pin. With every field empty the map is as before.
// Save contact, beside Get directions, saves <Business Name>.vcf (contact-card.js): the name, the address split into
// street, city, region, postcode and country, the Social Links' phone and email, and the page's address.
// With that phone or email, Call (tel:) and Email (mailto:) links follow Save contact (map-call.js).
// With a Business Name and the site's Hours set, a line under the address reads Open now or Closed with the next time,
// and an Hours button opens the week, today marked (map-hours.js); the line follows the clock each minute while open,
// read at the site's time zone (data-zone) when Page Settings sets one.
//
//   .page-map  role group, aria-label 'Map: …'
//     button.fe-map-pin  aria-label <name>  aria-expanded       the pin svg inside
//     (in the card, under the address) div.fe-map-hours: span.fe-map-hours-now, button Hours, ul week[hidden]
//     div.fe-map-card[hidden]  role dialog                       close button, <b>name</b>, address lines,
//       button.fe-map-copy  button.fe-map-dir[aria-haspopup=menu]  button.fe-map-save[data-vcard][data-file]
//       a.fe-map-call[href^=tel:]  a.fe-map-mail[href^=mailto:]   (each only with the phone or email)
//       ul.fe-map-dir-menu[hidden] role menu  a[role=menuitem][data-svc]
import { vcard, vcardName } from './contact-card.js';
import { socialKind } from './social-networks.js';
import { mapHoursHtml, siteHours, MAP_HOURS_TEXT } from './map-hours.js';
import { siteZone } from './form-timezone.js';
import { contactButtonsHtml } from './map-call.js';
import { contactExtras, CONTACT_EXTRAS_TEXT } from './contact-extras.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const placeOf = (b) => {
  const f = (k) => String(b[k] ?? '').trim();
  return { name: f('mapName'), lines: [f('mapAddress'), f('mapCity'), f('mapCountry')].filter(Boolean) };
};
export const hasPlace = (p) => !!(p.name || p.lines.length);
const destination = (p) => encodeURIComponent([p.name, ...p.lines].filter(Boolean).join(', '));

// The panel's 'City, State, Zip Code' row split at commas: the first piece the city, a last piece holding a digit the
// postcode, anything between the state ('New York, NY, 10014'; 'Oslo, 0150').
export function cityParts(text) {
  const parts = String(text || '').split(',').map((s) => s.trim()).filter(Boolean);
  const out = {};
  if (parts.length > 1 && /\d/.test(parts[parts.length - 1])) out.postalCode = parts.pop();
  if (parts.length) out.addressLocality = parts.shift();
  if (parts.length) out.addressRegion = parts.join(', ');
  return out;
}

// What Save contact writes: the place's fields and the first shown phone and email in the site's Social Links; then the
// site's hours, its other shown links and the card's Google Maps directions link (contact-extras.js).
export function contactOf(b, model) {
  const f = (k) => String(b[k] ?? '').trim(), c = cityParts(f('mapCity'));
  const out = { name: f('mapName'), street: f('mapAddress'), city: c.addressLocality || '', region: c.addressRegion || '', postcode: c.postalCode || '', country: f('mapCountry') };
  for (const l of model?.socialLinks || []) {
    const k = !l.hidden && l.url ? socialKind(String(l.url)) : null;
    if (k?.net === 'phone' && !out.phone) out.phone = k.name;
    if (k?.net === 'email' && !out.email) out.email = k.name;
  }
  const p = placeOf(b);
  return Object.assign(out, contactExtras(model, hasPlace(p) ? `https://www.google.com/maps/dir/?api=1&destination=${destination(p)}` : ''));
}

// The attributes the map's box takes: role and name. A box holding a button is a group, not an image.
export const mapNameAttrs = (b, live) => {
  const p = placeOf(b);
  if (!live || !hasPlace(p)) return 'role="img" aria-label="Map"';
  return `role="group" aria-label="${esc(`Map: ${[p.name, ...p.lines].filter(Boolean).join(', ')}`)}"`;
};

// The pin as drawn, or (published, with a place) the pin as a button and its card.
export function mapPinHtml(b, live, pinSvg, model) {
  const p = placeOf(b);
  if (!live || !hasPlace(p)) return pinSvg;
  const id = `fe-map-card-${esc(b.id)}`, label = esc(p.name || p.lines[0]), contact = contactOf(b, model);
  const to = destination(p);
  const services = [['google', 'Google Maps', `https://www.google.com/maps/dir/?api=1&destination=${to}`],
    ['apple', 'Apple Maps', `https://maps.apple.com/?daddr=${to}`], ['osm', 'OpenStreetMap', `https://www.openstreetmap.org/directions?to=${to}`]];
  const items = services.map(([k, name, href]) => `<li role="none"><a role="menuitem" tabindex="-1" data-svc="${k}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('');
  return `<button type="button" class="fe-map-pin" aria-label="${label}" aria-expanded="false" aria-controls="${id}">${pinSvg.replace(' class="fe-map-pin"', '')}</button>`
    + `<div class="fe-map-card" id="${id}" role="dialog" aria-label="${label}" hidden><button type="button" class="fe-map-card-close" aria-label="Close">×</button>`
    + `${p.name ? `<b>${esc(p.name)}</b>` : ''}${p.lines.map((l) => `<span>${esc(l)}</span>`).join('')}${p.name ? mapHoursHtml(siteHours(model), id, siteZone(model?.siteStyles)) : ''}`
    + `<div class="fe-map-card-acts"><button type="button" class="fe-map-copy">Copy address</button>`
    + `<button type="button" class="fe-map-dir" aria-haspopup="menu" aria-expanded="false" aria-controls="${id}-dir">Get directions</button>`
    + `<button type="button" class="fe-map-save" data-vcard="${esc(JSON.stringify(contact))}" data-file="${esc(vcardName(contact))}">Save contact</button>${contactButtonsHtml(contact, live)}</div>`
    + `<ul class="fe-map-dir-menu" id="${id}-dir" role="menu" aria-label="Get directions" hidden>${items}</ul></div>`;
}

// Runs as text on the published page (MAP_PLACE_SCRIPT), so everything it uses is inside it.
export function bindMapPlace(doc, vcard, hoursLine, clockIn) {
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
  const week = (card, on) => { // the Hours button's week, today marked
    const btn = card.querySelector('.fe-map-hours-btn'), list = card.querySelector('.fe-map-hours-week');
    if (!btn || !list) return;
    const zone = card.querySelector('.fe-map-hours')?.dataset.zone || '';
    const today = clockIn ? clockIn(zone, new Date()).day : (new Date().getDay() + 6) % 7;
    for (const li of list.querySelectorAll('li')) { const t = +li.dataset.day === today; li.classList.toggle('fe-map-today', t); if (t) li.setAttribute('aria-current', 'date'); else li.removeAttribute('aria-current'); }
    list.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
  };
  const hours = (card, on) => { // the line, read now and each minute while the card is open
    const box = card.querySelector('.fe-map-hours'), now = box?.querySelector('.fe-map-hours-now');
    win.clearInterval(card.feHours);
    if (!box || !now || !hoursLine) return;
    let h = [];
    try { h = JSON.parse(box.dataset.hours || '[]'); } catch { /* no hours: no line */ }
    const tick = () => { now.textContent = hoursLine(h, new Date(), box.dataset.zone || ''); };
    if (on) { tick(); card.feHours = win.setInterval(tick, 60000); } else week(card, false);
  };
  const show = (pm, on) => {
    const card = pm.querySelector('.fe-map-card'), pin = pm.querySelector('button.fe-map-pin');
    if (!card || !pin) return;
    if (!on) menu(card, false);
    hours(card, on);
    card.hidden = !on;
    pin.setAttribute('aria-expanded', String(on));
  };
  // Where the clipboard API is missing (an export opened from a file or over plain http, an old browser), a hidden
  // textarea and execCommand copy, as code-copy.js does.
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch { /* refused */ }
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const say = (card, text) => { // a polite line under the buttons: copied, or not
    let s = card.querySelector('.fe-map-copy-note');
    if (!s) {
      s = doc.createElement('div');
      s.className = 'fe-map-copy-note'; s.setAttribute('role', 'status');
      card.append(s);
    }
    s.textContent = text;
    clearTimeout(s.feWait); s.feWait = setTimeout(() => { s.textContent = ''; }, 2000);
  };
  const copy = (btn) => {
    const card = btn.closest('.fe-map-card');
    const text = [...card.querySelectorAll(':scope > b, :scope > span')].map((el) => el.textContent).join('\n');
    put(text).then(() => {
      btn.textContent = 'Copied';
      say(card, 'Address copied');
      clearTimeout(btn.feCopied);
      btn.feCopied = setTimeout(() => { btn.textContent = 'Copy address'; }, 2000);
    }, () => say(card, 'Could not copy the address'));
  };
  const save = (btn) => { // the card as a .vcf; on a phone the file opens the address book's Add Contact sheet
    let c = {};
    try { c = JSON.parse(btn.dataset.vcard || '{}'); } catch { /* no fields: an empty card */ }
    const at = win.location.href.split('#')[0];
    if (/^https?:/.test(at)) c.url = at;
    const a = doc.createElement('a');
    a.href = win.URL.createObjectURL(new win.Blob([vcard(c)], { type: 'text/vcard;charset=utf-8' }));
    a.download = btn.dataset.file || 'contact.vcf';
    a.click();
    win.setTimeout(() => win.URL.revokeObjectURL(a.href), 1000);
  };
  doc.addEventListener('click', (e) => {
    if (editing()) return;
    const t = e.target, pin = t.closest?.('button.fe-map-pin'), close = t.closest?.('.fe-map-card-close');
    const dir = t.closest?.('.fe-map-dir'), pick = t.closest?.('.fe-map-dir-menu a[data-svc]'), copyBtn = t.closest?.('.fe-map-copy');
    if (copyBtn) copy(copyBtn);
    const saveBtn = t.closest?.('.fe-map-save');
    if (saveBtn) save(saveBtn);
    const hoursBtn = t.closest?.('.fe-map-hours-btn');
    if (hoursBtn) week(hoursBtn.closest('.fe-map-card'), hoursBtn.getAttribute('aria-expanded') !== 'true');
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
export const MAP_PLACE_SCRIPT = `(() => { ${MAP_HOURS_TEXT} ${CONTACT_EXTRAS_TEXT} (${bindMapPlace})(document, ${vcard}, hoursLine, clockIn); })();`;
