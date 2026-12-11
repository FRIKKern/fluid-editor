// scripts/cases/chrome/export-made-pages.mjs: which pages Export Site takes (page-list.js). The site's pages always; a page
// made here only once it is published or named in include (the Export dialog's Publish and include); publishPages marks
// them, keeps the others' state and the page's own fields, and its status line then reads Published.
import { exportPages, unpublishedPages, publishPages, pageStatus } from '../../../app/src/page-list.js';

const store = (pages) => { const m = new Map([['fluid-editor:pages:v1', JSON.stringify(pages)]]); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

export default ({ errors }) => {
  const s = store([{ name: 'garden-club', title: 'Garden Club' }, { name: 'book-swap', title: 'Book Swap' }]);
  const names = (list) => list.map((p) => p.name ?? '-').join(',');
  if (names(exportPages([], s)) !== '-,about,contact,home,services') errors.push(`exportPages without include: ${names(exportPages([], s))}`);
  if (names(exportPages(['book-swap'], s)) !== '-,about,contact,home,services,book-swap') errors.push(`exportPages with include: ${names(exportPages(['book-swap'], s))}`);
  if (exportPages([], s)[0].slug !== 'how-fluid-engine-works') errors.push(`exportPages: the demo's slug is ${exportPages([], s)[0].slug}`);
  if (names(unpublishedPages(s)) !== 'garden-club,book-swap') errors.push(`unpublishedPages: ${names(unpublishedPages(s))}`);
  if (!publishPages(['garden-club'], s)) errors.push('publishPages: not kept');
  const kept = JSON.parse(s.getItem('fluid-editor:pages:v1'));
  if (JSON.stringify(kept) !== JSON.stringify([{ name: 'garden-club', title: 'Garden Club', published: true }, { name: 'book-swap', title: 'Book Swap' }])) errors.push(`publishPages kept ${JSON.stringify(kept)}`);
  if (names(exportPages([], s)) !== '-,about,contact,home,services,garden-club') errors.push(`exportPages after publish: ${names(exportPages([], s))}`);
  if (names(unpublishedPages(s)) !== 'book-swap') errors.push(`unpublishedPages after publish: ${names(unpublishedPages(s))}`);
  const status = [pageStatus('garden-club', s), pageStatus('book-swap', s)].join('|');
  if (status !== 'Page · Published|Page · Not Published') errors.push(`pageStatus after publish: ${status}`);
};
