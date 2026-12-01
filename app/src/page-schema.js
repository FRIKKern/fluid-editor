// The published page's structured data for search engines (ours; schema.org's shape): one ld+json script in the head.
// A WebSite named by the site title, with the Social Links' addresses as sameAs; a WebPage with the page title and its
// description; and per Map block with a Business Name a LocalBusiness with the block's address. Text that could close
// the script is escaped: < becomes \u003c.
//
//   <script type="application/ld+json">{"@context":"https://schema.org","@graph":[WebSite, WebPage, LocalBusiness…]}</script>
import { pageDescription } from './render.js';
import { placeOf } from './map-place.js';
import { safeUrl } from './markdown.js';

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

function business(b) {
  const p = placeOf(b);
  if (!p.name) return null;
  const f = (k) => String(b[k] ?? '').trim();
  const address = { '@type': 'PostalAddress', ...(f('mapAddress') && { streetAddress: f('mapAddress') }), ...cityParts(f('mapCity')), ...(f('mapCountry') && { addressCountry: f('mapCountry') }) };
  return { '@type': 'LocalBusiness', name: p.name, ...(Object.keys(address).length > 1 && { address }) };
}

export function pageSchemaHtml(model) {
  const siteName = String(model?.header?.title || model?.title || '').trim();
  const sameAs = (model?.socialLinks || []).filter((l) => !l.hidden && l.url && safeUrl(String(l.url))).map((l) => String(l.url));
  const site = { '@type': 'WebSite', ...(siteName && { name: siteName }), ...(sameAs.length && { sameAs }) };
  const description = pageDescription(model);
  const page = { '@type': 'WebPage', name: String(model?.title || 'Page'), ...(description && { description }) };
  const blocks = [...(model?.sections || []), ...(model?.footer || [])].flatMap((s) => s.blocks || []);
  const places = blocks.filter((b) => b.type === 'map').map(business).filter(Boolean);
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': [site, page, ...places] })
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `<script type="application/ld+json">${json}</script>`;
}
