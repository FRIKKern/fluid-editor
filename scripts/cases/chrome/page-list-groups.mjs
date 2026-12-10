// scripts/cases/chrome/page-list-groups.mjs: the Pages menu's groups and New Page's steps (page-list.js,
// page-starters.js). The pages come first, then New Page; Page Settings, Rename Page, Duplicate Page and Keep as Starter sit in a group
// named 'This page' and the site's six settings in one named 'Site', each group labelled by its heading; Export… comes last. Start from's rows
// are named by the starter and described by what it holds. The name step has a labelled box, a Create button and Back.
// nameTaken (Rename Page): another listed page's title in any case, or for a made page another's address; never the page itself.
// pageStatus reads Not Published for a page made here and the oracle's Published for a site page (TOPBAR.json).
import { pageListHtml, pageStatus, nameTaken, nameStepHtml, START_HEAD, SITE_ROWS, PAGE_ROWS, EXPORT_ROW } from '../../../app/src/page-list.js';
import { starterListHtml, STARTERS } from '../../../app/src/page-starters.js';

const groupOf = (html, id) => {
  const at = html.indexOf(`aria-labelledby="${id}"`);
  return at < 0 ? '' : html.slice(at, html.indexOf('</ul>', at));
};
const store = (pages) => { const m = new Map([['fluid-editor:pages:v1', JSON.stringify(pages)]]); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

export default ({ errors }) => {
  const html = pageListHtml(null, () => false, []);
  const newAt = html.indexOf('data-new'), lastPage = html.lastIndexOf('role="option"');
  if (newAt < 0 || newAt < lastPage) errors.push('Pages menu: New Page is not right after the pages');
  if (!html.includes('id="pages-head-site" aria-hidden="true">Site<') || !html.includes('id="pages-head-page" aria-hidden="true">This page<')) errors.push('Pages menu: no Site or This page heading');
  const site = groupOf(html, 'pages-head-site'), here = groupOf(html, 'pages-head-page');
  for (const id of ['pages-head-page', 'pages-head-site']) if (html.split(`<ul class="pl-group-list" role="group" aria-labelledby="${id}">`).length !== 2) errors.push(`Pages menu: ${id} does not label one group`);
  for (const [attr, label] of SITE_ROWS) if (!site.includes(`${attr}>${label}</li>`)) errors.push(`Pages menu: ${label} is not under Site`);
  for (const [attr, label] of PAGE_ROWS) if (!here.includes(`${attr}>${label}</li>`)) errors.push(`Pages menu: ${label} is not under This page`);
  if (SITE_ROWS.length !== 6 || PAGE_ROWS.length !== 4) errors.push(`Pages menu: ${SITE_ROWS.length} site rows and ${PAGE_ROWS.length} page rows, not 6 and 4`);
  const rows = (html.match(/class="pl-page /g) || []).length + (html.match(/class="pl-page"/g) || []).length;
  if (rows !== html.split('role="option"').length - 1 + 1 + SITE_ROWS.length + PAGE_ROWS.length + 2) errors.push(`Pages menu: ${rows} rows, more or fewer than the pages, New Page, the two groups, Open page file… and Export…`);
  // Export… (export-dialog.js) is the last row, after the Site group and outside it, a button named by its words.
  if (!html.endsWith(EXPORT_ROW) || !EXPORT_ROW.includes('role="button"') || !EXPORT_ROW.includes('data-export>Export…</li>') || site.includes('data-export')) errors.push('Pages menu: Export… is not the last row, after the Site group');

  const starters = starterListHtml();
  for (const [kind, name, , holds] of STARTERS) {
    if (!holds) errors.push(`Start from: ${name} says nothing of what it holds`);
    if (!starters.includes(`data-starter="${kind}" aria-label="${name}" aria-describedby="pages-holds-${kind}"`) || !starters.includes(`id="pages-holds-${kind}">${holds}<`)) errors.push(`Start from: ${name} is not named by itself and described by what it holds`);
  }
  if (!START_HEAD.includes('>Start from<') || !START_HEAD.includes('aria-label="Back to pages"')) errors.push('Start from: no heading, or no Back to pages');

  const step = nameStepHtml({ title: 'New page', field: 'Page name', submit: 'Create', backLabel: 'Back to Start from' });
  if (!/<label class="pl-name-label" for="pages-name-box">Page name<\/label>/.test(step) || !step.includes('id="pages-name-box" class="pl-name"')) errors.push('Name step: the box has no label');
  if (!step.includes('<button type="submit" class="pl-create">Create</button>') || !step.includes('aria-label="Back to Start from">Back<')) errors.push('Name step: no Create button, or no Back');
  if (!step.includes('aria-describedby="pages-name-note"') || !step.includes('id="pages-name-note" role="status"')) errors.push('Name step: the note is not the box\'s description');
  if (/placeholder=/.test(step)) errors.push('Name step: a placeholder stands in for the label');

  const made = store([{ name: 'our-team', title: 'Our team' }]);
  const got = [pageStatus('our-team', made), pageStatus(null, made), pageStatus('about', made), pageStatus('our-team', store([]))];
  const want = ['Page · Not Published', 'Page · Published', 'Page · Published', 'Page · Published'];
  if (got.join('|') !== want.join('|')) errors.push(`pageStatus: ${got.join(', ')}, not ${want.join(', ')}`);

  const two = store([{ name: 'our-team', title: 'Our team' }, { name: 'press', title: 'Press' }]);
  const taken = [['about', null], ['  ABOUT ', 'our-team'], ['How fluid engine works', 'about'], ['Our Team', null], ['our team', 'our-team'], ['Press!', 'our-team'], ['Press!', null], ['Studio', null], ['', 'our-team']]
    .map(([t, at]) => nameTaken(t, at, two)?.title ?? '-');
  const wantTaken = ['About', 'About', 'How Fluid Engine works', 'Our team', '-', 'Press', '-', '-', '-'];
  if (taken.join('|') !== wantTaken.join('|')) errors.push(`nameTaken: ${taken.join(', ')}, not ${wantTaken.join(', ')}`);
};
