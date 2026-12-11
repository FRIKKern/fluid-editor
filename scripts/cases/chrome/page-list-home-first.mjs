// scripts/cases/chrome/page-list-home-first.mjs: the Pages menu lists Home first (page-list.js; the oracle's Pages panel was
// not read), then the demo and the other site pages in sitePages()'s order, which Export Site keeps for its own.
import { pageListHtml, sitePages } from '../../../app/src/page-list.js';

export default ({ errors }) => {
  const rows = [...pageListHtml(null, () => false, []).matchAll(/role="option"[^>]*data-page="([^"]*)"/g)].map((m) => m[1]);
  const want = ['home', '', ...sitePages().map((p) => p.name ?? '').filter((n) => n && n !== 'home')];
  if (rows.join() !== want.join()) errors.push(`Pages menu: rows ${rows.join(',')}, not Home first then ${want.slice(1).join(',')}`);
  if ((sitePages()[0]?.name ?? null) !== null) errors.push('sitePages(): the demo is no longer first, which Export Site writes first');
};
