// scripts/cases/chrome/autolink-price-code.mjs: a price with its currency code first (kr 1 250 000, NOK 12 500 000,
// USD 2 500 000) stays plain text on the published page (text-autolink.js); phones with + or a separator still link.
import { autoLinks } from '../../../app/src/text-autolink.js';

export default ({ errors }) => {
  for (const t of ['kr 1 250 000', 'NOK 12 500 000', 'USD 2 500 000', 'Price: kr. 1 250 000', 'nok 1 250 000 or SEK 3 400 000']) {
    const got = autoLinks(t);
    if (got.length) errors.push(`autoLinks(${JSON.stringify(t)}): want no links, got ${JSON.stringify(got.map((h) => h.href))}`);
  }
  const want = (t, href) => { const got = autoLinks(t)[0]?.href; if (got !== href) errors.push(`autoLinks(${JSON.stringify(t)}): want ${href}, got ${got}`); };
  want('Call +47 123 45 678', 'tel:+4712345678');
  want('(555) 123-4567', 'tel:5551234567');
  want('Bank 555 123 4567', 'tel:5551234567');
};
