// scripts/cases/chrome/export-dialog-words.mjs: the Export dialog's words and markup (export-dialog.js, index.html; ours).
// The result line names the file and what went in it; a failure says so in plain words and that nothing was saved. The
// dialog in index.html is a labelled modal with one radio per EXPORT_KINDS row, in its order, each described by what it
// saves; the result's regions are a status and an alert. The whole flow in a browser: chrome-check/export-dialog.mjs.
import { readFileSync } from 'node:fs';
import { EXPORT_KINDS, savedLine, failedLine } from '../../../app/src/export-dialog.js';

export default ({ errors }) => {
  const is = (got, want, what) => { if (got !== want) errors.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  is(savedLine('site', { name: 'your-site-title.zip', pages: 6, llms: true, sitemap: true, feed: false }), 'Saved your-site-title.zip · 6 pages, llms.txt, sitemap', 'savedLine site with an address');
  is(savedLine('site', { name: 'a.zip', pages: 1, llms: true, sitemap: false, feed: false }), 'Saved a.zip · 1 page, llms.txt', 'savedLine site, one page, no address');
  is(savedLine('site', { name: 'a.zip', pages: 6, llms: true, sitemap: true, feed: true }), 'Saved a.zip · 6 pages, llms.txt, sitemap, feed', 'savedLine site with a feed');
  is(savedLine('onefile', { name: 'a.html', pages: 5 }), 'Saved a.html · 5 pages in one file', 'savedLine one file');
  is(savedLine('html', { name: 'p.html' }), 'Saved p.html', 'savedLine this page as HTML');
  is(savedLine('md', { name: 'p.md' }), 'Saved p.md', 'savedLine this page as Markdown');
  is(failedLine(new Error('The site styles could not be read.')), 'Export failed: The site styles could not be read. Nothing was saved.', 'failedLine keeps one stop');
  is(failedLine(new Error('first line\nstack')), 'Export failed: first line. Nothing was saved.', 'failedLine takes the first line');
  is(failedLine(null), 'Export failed: something went wrong. Nothing was saved.', 'failedLine with no reason');

  const html = readFileSync(new URL('../../../app/index.html', import.meta.url), 'utf8');
  const dialog = html.slice(html.indexOf('id="export-dialog"'), html.indexOf('id="export-result"'));
  if (!/id="export-dialog" data-dev hidden/.test(html)) errors.push('index.html: #export-dialog is not hidden and data-dev');
  if (!/role="dialog" aria-modal="true" aria-labelledby="export-head"/.test(dialog) || !/id="export-head">Export</.test(dialog)) errors.push('index.html: the Export dialog is not a modal labelled by its heading');
  if (!/role="radiogroup" aria-labelledby="export-what"/.test(dialog)) errors.push('index.html: the Export choices are not a labelled radio group');
  const radios = [...dialog.matchAll(/<button type="button" class="export-pick" id="export-pick-(\w+)" role="radio" aria-checked="(true|false)"(?: tabindex="-1")? data-export-kind="(\w+)" aria-describedby="([\w-]+)"><span class="export-pick-name">([^<]+)<\/span><span class="export-pick-why" id="([\w-]+)">([^<]+)</g)];
  is(JSON.stringify(radios.map((m) => [m[3], m[5], m[7]])), JSON.stringify(EXPORT_KINDS.map(([k, name, why]) => [k, name, why])), 'index.html: the Export radios, their names and what they save');
  if (!radios.every((m) => m[1] === m[3] && m[4] === m[6])) errors.push('index.html: an Export radio is not described by its own line');
  if (radios.filter((m) => m[2] === 'true').length !== 1 || radios[0]?.[2] !== 'true') errors.push('index.html: Whole site is not the one radio checked');
  if (!/<button type="button" class="ps-save" id="export-go">Export site<\/button>/.test(dialog)) errors.push('index.html: no primary Export site button');
  if (!/<label class="ps-label">Site address<input type="url"[^>]* id="export-address"/.test(dialog)) errors.push('index.html: the site address has no label');
  const result = html.slice(html.indexOf('id="export-result"'), html.indexOf('</div>', html.indexOf('id="export-result"')));
  if (!/id="export-status" role="status"/.test(result) || !/id="export-alert" role="alert"/.test(result)) errors.push('index.html: the export result has no status and alert regions');
  if (!/id="export-result-close" aria-label="Dismiss export message" hidden>Dismiss</.test(result)) errors.push('index.html: the export result has no named Dismiss');
};
