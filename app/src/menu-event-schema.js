// A Menu block and the page's Add to calendar links in the published page's structured data (ours; schema.org's shape,
// page-schema.js). A Menu tile is a Menu: each of its menus a hasMenuSection holding its sections, each item a MenuItem
// with its name and description (marks such as '(V)' taken off), an Offer at the block's currency when priced, and the
// marks schema.org has a diet for as suitableForDiet. Each event: link on a Button or in a Text block is an Event; an
// all-day one's dates are days. Pure: the caller hands over the blocks the page shows.
import { menuParse, MENU_TEXT, CURRENCY, tileOf } from './standin-tiles.js';
import { marksOf } from './menu-filter.js';
import { parseEvent } from './calendar-link.js';

const DIETS = { V: 'VegetarianDiet', VG: 'VeganDiet', VE: 'VeganDiet', GF: 'GlutenFreeDiet' };
const CODES = { '$': 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY' };
const unmark = (t) => String(t ?? '').replace(/\(([A-Za-z]{1,3}(?:\s*,\s*[A-Za-z]{1,3})*)\)|(?:^|\s)\/([A-Za-z]{1,3})\/(?=\s|$|[.,;])/g, (m) => (marksOf(m).length ? ' ' : m)).replace(/\s+/g, ' ').trim();
const flat = (blocks) => (blocks || []).flatMap((b) => [b, ...flat(b?.children)]);

function menuItem(it, currency) {
  const lines = [...it.desc, ...it.options];
  const marks = marksOf([it.title, ...lines].join(' ')), diets = [...new Set(marks.map((k) => DIETS[k]).filter(Boolean))];
  const description = unmark(lines.join(' '));
  return {
    '@type': 'MenuItem', name: unmark(it.title) || String(it.title),
    ...(description && { description }),
    ...(it.price != null && String(it.price).trim() && { offers: { '@type': 'Offer', price: String(it.price).trim(), priceCurrency: currency } }),
    ...(diets.length && { suitableForDiet: diets.length > 1 ? diets.map((d) => `https://schema.org/${d}`) : `https://schema.org/${diets[0]}` }),
  };
}

export function menuSchema(blocks) {
  return flat(blocks).filter((b) => b && tileOf(b) === 'Menu').map((b) => {
    const v = b.sp || {}, currency = CODES[CURRENCY[v.mnCurrency] || '$'];
    const section = (s) => ({ '@type': 'MenuSection', ...(s.title && { name: s.title }), hasMenuItem: s.items.map((it) => menuItem(it, currency)) });
    const hasMenuSection = menuParse(v.mnText ?? MENU_TEXT).map((m) => (m.title
      ? { '@type': 'MenuSection', name: m.title, hasMenuSection: m.sections.map(section) }
      : m.sections.map(section))).flat().filter((s) => s.hasMenuItem?.length || s.hasMenuSection?.length);
    return hasMenuSection.length ? { '@type': 'Menu', hasMenuSection } : null;
  }).filter(Boolean);
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescape = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, h, n) => (d ? String.fromCodePoint(Number(d)) : h ? String.fromCodePoint(parseInt(h, 16)) : NAMED[n.toLowerCase()] ?? m));
const eventHrefs = (b) => (b.type === 'button' ? [b.href] : b.type === 'text' ? [...String(b.html || '').matchAll(/href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => unescape(m[1] ?? m[2])) : [])
  .filter((h) => /^event:/i.test(String(h || '').trim()));

export function eventSchema(blocks) {
  return flat(blocks).flatMap((b) => (b ? eventHrefs(b) : [])).map((href) => {
    const e = parseEvent(String(href).trim()), day = (s) => (e.allDay ? String(s).slice(0, 10) : String(s));
    if (!e.title || !e.start) return null;
    return {
      '@type': 'Event', name: e.title, startDate: day(e.start), ...(e.end && { endDate: day(e.end) }),
      ...(e.location && { location: { '@type': 'Place', name: e.location } }), ...(e.details && { description: e.details }),
    };
  }).filter(Boolean);
}
