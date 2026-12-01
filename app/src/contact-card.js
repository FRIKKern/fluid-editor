// A published Map card's Save contact (ours; map-place.js): the place as a vCard 3.0, saved as <Business Name>.vcf. The
// Business Name is FN and ORG; the address is ADR (street, city, region, postcode, country); the Social Links' phone and
// email are TEL and EMAIL; the page's address is URL. Backslashes, commas, semicolons and line breaks are escaped as
// vCard asks. The site's hours are a NOTE, its web profiles X-SOCIALPROFILE or URL lines, and the place's directions link
// URL;TYPE=map (contact-extras.js). Lines end CRLF, folded at 75 octets. Runs as text on the published page too
// (MAP_PLACE_SCRIPT), so it uses nothing outside it but contact-extras' hoursNote, profileLines and foldLine, carried with it.
//
//   BEGIN:VCARD  VERSION:3.0  N:;;;;  FN:  ORG:  ADR:;;street;city;region;postcode;country  TEL:  EMAIL:  URL:
//   URL;TYPE=map:  X-SOCIALPROFILE;TYPE=x:  NOTE:Mon-Fri 9-17\, Sat 10-14\nMon 9am-5pm…  END:VCARD
import { hoursNote, profileLines, foldLine } from './contact-extras.js';

export const vcard = (c) => {
  const e = (s) => String(s ?? '').trim().replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, (x) => `\\${x}`);
  const adr = [c.street, c.city, c.region, c.postcode, c.country];
  const rows = ['BEGIN:VCARD', 'VERSION:3.0', 'N:;;;;', `FN:${e(c.name || c.street || c.city || c.country)}`];
  if (c.name) rows.push(`ORG:${e(c.name)}`, 'X-ABShowAs:COMPANY');
  if (adr.some((s) => String(s ?? '').trim())) rows.push(`ADR:;;${adr.map(e).join(';')}`);
  if (c.phone) rows.push(`TEL:${e(c.phone)}`);
  if (c.email) rows.push(`EMAIL:${e(c.email)}`);
  if (c.url) rows.push(`URL:${e(c.url)}`);
  if (c.map) rows.push(`URL;TYPE=map:${e(c.map)}`);
  rows.push(...profileLines(c.profiles));
  if (c.hours?.length) rows.push(`NOTE:${e([hoursNote(c.hours), ...(c.week || [])].join('\n'))}`);
  rows.push('END:VCARD');
  return `${rows.map((r) => foldLine(r)).join('\r\n')}\r\n`;
};

// The file's name: the Business Name (else the first address line), less what a file name cannot hold.
export const vcardName = (c) => `${String(c.name || c.street || c.city || 'contact').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim() || 'contact'}.vcf`;
