// Print Site's QR codes (print-site.js; ours): each page's sheets end, after its site footer, with the block a printed
// published page has (print-qr.js): a 2.5 cm code in black on white and 'Scan to open this page: <address>'. Print Site's
// frame runs no page scripts, so the block is written into its markup here. The address is Export Site's site address
// joined with the page's file name (about.html); with no site address, or for Page Not Found (404.html), there is none.
// An address too long for version 10 is written out alone.
import { qrMatrix, qrSvg } from './print-qr.js';
import { siteAddress, pageAddress } from './export-sitemap.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The block's markup for one page, or ''.
export function pageQrHtml(address, fileName) {
  const base = siteAddress(address);
  if (!base || typeof fileName !== 'string' || !fileName || /(^|\/)404\.html$/.test(fileName)) return '';
  const href = pageAddress(base, fileName.toWellFormed());
  const matrix = qrMatrix(href);
  return `<div class="fe-print-qr">${matrix ? qrSvg(matrix, '2.5cm') : ''}<p>${matrix ? 'Scan to open this page: ' : ''}${esc(href)}</p></div>`;
}

// The frame is only ever printed, so the block shows as it prints; it never splits across sheets.
export const PRINT_QR_CSS = '.fe-print-qr { display: flex; align-items: center; gap: 12px; margin: 24px 4%; padding: 0; background: #fff; color: #000; '
  + 'break-inside: avoid; page-break-inside: avoid; }\n.fe-print-qr svg { width: 2.5cm; height: 2.5cm; flex: none; }\n'
  + '.fe-print-qr p { margin: 0; font: 10pt/1.4 sans-serif; color: #000; overflow-wrap: anywhere; }';
