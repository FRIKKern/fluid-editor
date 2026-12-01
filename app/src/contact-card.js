// A published Map card's Save contact (ours; map-place.js): the place as a vCard 3.0, saved as <Business Name>.vcf. The
// Business Name is FN and ORG; the address is ADR (street, city, region, postcode, country); the Social Links' phone and
// email are TEL and EMAIL; the page's address is URL. Backslashes, commas, semicolons and line breaks are escaped as
// vCard asks. x, when given, adds lines and folds them (contact-extras.js: { lines: contactExtras, fold: foldLine }): the
// opening hours, social profiles and map link. Lines end CRLF. Runs as text on the published page too (MAP_PLACE_SCRIPT), so it uses nothing outside it.
//
//   BEGIN:VCARD  VERSION:3.0  N:;;;;  FN:  ORG:  ADR:;;street;city;region;postcode;country  TEL:  EMAIL:  URL:  END:VCARD

export const vcard = (c, x) => {
  const e = (s) => String(s ?? '').trim().replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, (x) => `\\${x}`);
  const adr = [c.street, c.city, c.region, c.postcode, c.country];
  const rows = ['BEGIN:VCARD', 'VERSION:3.0', 'N:;;;;', `FN:${e(c.name || c.street || c.city || c.country)}`];
  if (c.name) rows.push(`ORG:${e(c.name)}`, 'X-ABShowAs:COMPANY');
  if (adr.some((s) => String(s ?? '').trim())) rows.push(`ADR:;;${adr.map(e).join(';')}`);
  if (c.phone) rows.push(`TEL:${e(c.phone)}`);
  if (c.email) rows.push(`EMAIL:${e(c.email)}`);
  if (c.url) rows.push(`URL:${e(c.url)}`);
  if (x?.lines) rows.push(...x.lines(c, e));
  rows.push('END:VCARD');
  return `${(x?.fold ? rows.flatMap((r) => x.fold(r)) : rows).join('\r\n')}\r\n`;
};

// The file's name: the Business Name (else the first address line), less what a file name cannot hold.
export const vcardName = (c) => `${String(c.name || c.street || c.city || 'contact').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim() || 'contact'}.vcf`;
