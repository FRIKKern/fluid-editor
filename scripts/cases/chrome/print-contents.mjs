// scripts/cases/chrome/print-contents.mjs: Print Site's contents sheet (print-contents.js): each page's title, its id and
// its first headings; a link to each part; one page prints no sheet.
import { contentsEntries, contentsHtml } from '../../../app/src/print-contents.js';
import { printSiteHtml } from '../../../app/src/print-site.js';

export default ({ errors }) => {
  const ce = contentsEntries([{ title: 'Home', sections: [{ blocks: [{ type: 'text', html: '<h1>Welcome</h1><h2>Work</h2>' }] }] }, { title: 'About', sections: [] }]);
  const want = [{ title: 'Home', id: 'print-1', heads: ['Welcome', 'Work'] }, { title: 'About', id: 'print-2', heads: [] }];
  if (JSON.stringify(ce) !== JSON.stringify(want)) errors.push(`contentsEntries: want ${JSON.stringify(want)}, got ${JSON.stringify(ce)}`);
  const ch = contentsHtml(ce, { title: 'Site' }, '1 December 2026');
  if (!ch.includes('href="#print-1"') || !ch.includes('href="#print-2"')) errors.push(`contentsHtml: want links to #print-1 and #print-2, got ${ch}`);
  const one = printSiteHtml([{ title: 'Home', sections: [] }], '');
  if (one.includes('fe-print-contents')) errors.push('printSiteHtml of one page: want no fe-print-contents');
  const two = printSiteHtml([{ title: 'Home', sections: [] }, { title: 'About', sections: [] }], '');
  if (!two.includes('<section class="fe-print-contents">') || !two.includes('id="print-2"')) errors.push('printSiteHtml of two pages: want the contents sheet and id="print-2"');

  for (const comment of ['<!-->', '<!--->', '<!--x--!>']) {
    const html = `${comment}<h2>Visible ${comment}heading</h2>`;
    const [entry] = contentsEntries([{ sections: [{ blocks: [{ type: 'text', html }] }] }]);
    if (entry.heads.length !== 1 || entry.heads[0] !== 'Visible heading') errors.push(`contentsEntries after ${comment}: want Visible heading, got ${JSON.stringify(entry.heads)}`);
  }

  for (const inert of ["<style></style data-q='>'>", "<script></script data-q='>'>",
    `<script>const a = "<!--<script></script><h2>Inert</h2>";</script>`,
    "<?x '<h2>Inert</h2>", "<!x '<h2>Inert</h2>", '<template><template></template><h2>Inert</h2></template>']) {
    const html = `${inert}<h2>Visible</h2>`;
    const [entry] = contentsEntries([{ sections: [{ blocks: [{ type: 'text', html }] }] }]);
    if (entry.heads.length !== 1 || entry.heads[0] !== 'Visible') errors.push(`contentsEntries after ${inert}: want Visible, got ${JSON.stringify(entry.heads)}`);
  }
};
