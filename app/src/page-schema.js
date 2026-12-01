// The published page's structured data for search engines (ours; schema.org's shape): one ld+json script in the head.
// A WebSite named by the site title, with the Social Links' addresses as sameAs; a WebPage with the page title and its
// description; and per Map block with a Business Name a LocalBusiness with the block's address (and, with the site's Hours set, its openingHours
// 'Mo 09:00-18:00', map-hours.js); FAQ accordions add a FAQPage, the page's videos VideoObjects (video-schema.js), and Menu blocks and Add to calendar links a Menu
// and Events (menu-event-schema.js). Text that could close
// the script is escaped: < becomes \u003c.
//
//   <script type="application/ld+json">{"@context":"https://schema.org","@graph":[WebSite, WebPage, LocalBusiness…]}</script>
import { pageDescription } from './render.js';
import { placeOf, cityParts } from './map-place.js';
import { safeUrl } from './markdown.js';
import { openingHoursSpec, siteHours } from './map-hours.js';
import { faqSchema } from './faq-schema.js';
import { videoSchema } from './video-schema.js';
import { menuSchema, eventSchema } from './menu-event-schema.js';

export { cityParts };

function business(b, openingHours) {
  const p = placeOf(b);
  if (!p.name) return null;
  const f = (k) => String(b[k] ?? '').trim();
  const address = { '@type': 'PostalAddress', ...(f('mapAddress') && { streetAddress: f('mapAddress') }), ...cityParts(f('mapCity')), ...(f('mapCountry') && { addressCountry: f('mapCountry') }) };
  return { '@type': 'LocalBusiness', name: p.name, ...(Object.keys(address).length > 1 && { address }), ...(openingHours.length && { openingHours }) };
}

export function pageSchemaHtml(model) {
  const siteName = String(model?.header?.title || model?.title || '').trim();
  const sameAs = (model?.socialLinks || []).filter((l) => !l.hidden && l.url && safeUrl(String(l.url))).map((l) => String(l.url));
  const site = { '@type': 'WebSite', ...(siteName && { name: siteName }), ...(sameAs.length && { sameAs }) };
  const description = pageDescription(model);
  const page = { '@type': 'WebPage', name: String(model?.title || 'Page'), ...(description && { description }) };
  const blocks = [...(model?.sections || []), ...(model?.footer || [])].flatMap((s) => s.blocks || []);
  const opening = openingHoursSpec(siteHours(model));
  const places = blocks.filter((b) => b.type === 'map').map((b) => business(b, opening)).filter(Boolean);
  // An FAQ accordion's items, as the page shows them: a hidden section's and the site footer's are left out (faq-schema.js).
  const shown = (model?.sections || []).filter((s) => !s.hidden).flatMap((s) => s.blocks || []);
  const faq = faqSchema(shown);
  // Menu blocks and Add to calendar links, from the same shown blocks (menu-event-schema.js).
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': [site, page, ...places, ...(faq ? [faq] : []), ...videoSchema(model), ...menuSchema(shown), ...eventSchema(shown)] })
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `<script type="application/ld+json">${json}</script>`;
}
