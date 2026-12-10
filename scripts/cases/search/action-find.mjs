// scripts/cases/search/action-find.mjs: Cmd+K's Find an action box (action-find.js; ours, not read). shortcuts-sheet.js
// and key-hints.js need a page to load, so their SHORTCUTS and HINTS are read as text.
import { readFileSync } from 'node:fs';
import { actionList, findActions, actionBoxHtml } from '../../../app/src/action-find.js';
import { MORE_HINTS } from '../../../app/src/key-hints-more.js';

export default ({ query }) => {
  const q = String.raw`(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")`;
  const sheetSrc = readFileSync(new URL('../../../app/src/shortcuts-sheet.js', import.meta.url), 'utf8');
  const SHORTCUTS = [...sheetSrc.matchAll(new RegExp(String.raw`^  \[${q}, ${q}, ${q}`, 'gm'))].map((m) => ({ label: m[3] ?? m[4], keys: (m[5] ?? m[6]).replace(/\\(.)/g, '$1') }));
  const hintsSrc = readFileSync(new URL('../../../app/src/key-hints.js', import.meta.url), 'utf8');
  const block = /export const HINTS = \[([\s\S]*?)\n\];/.exec(hintsSrc)?.[1] || '';
  const HINTS = [...block.matchAll(/^  \['([^']+)', '([^']+)'(?:, (\d))?\]/gm)].map((m) => (m[3] == null ? [m[1], m[2]] : [m[1], m[2], Number(m[3])])).concat(MORE_HINTS);
  query(SHORTCUTS.length > 40 && HINTS.length > 5, `action-find: read ${SHORTCUTS.length} sheet rows and ${HINTS.length} HINTS, want 40+ and 5+`);

  const list = [{ label: 'Redo', keys: '', selector: '#redo' }, { label: 'Print Site', keys: '', selector: '#print-site' }, { label: 'Preview', keys: '', selector: '#preview' }];
  const names = (typed) => findActions(list, typed).map((r) => r.label);
  query(names('pre')[0] === 'Preview', `findActions(list, 'pre') starts with Preview, got ${JSON.stringify(names('pre'))}`);
  query(names('pr3view').includes('Preview'), `findActions(list, 'pr3view') holds Preview, got ${JSON.stringify(names('pr3view'))}`);
  query(names('PREVIEW').includes('Preview'), `findActions(list, 'PREVIEW') holds Preview (any case), got ${JSON.stringify(names('PREVIEW'))}`);
  query(JSON.stringify(names('print site')) === '["Print Site"]', `findActions(list, 'print site') is Print Site alone, got ${JSON.stringify(names('print site'))}`);
  query(JSON.stringify(findActions(list, 'zzz')) === '[]', `findActions(list, 'zzz') is [], got ${JSON.stringify(names('zzz'))}`);

  const all = actionList(SHORTCUTS, HINTS, true);
  const undoSel = HINTS.find(([, label]) => label === 'Undo')?.[0];
  const undo = all.find((r) => r.label === 'Undo');
  query(!!undoSel && undo?.selector === undoSel && undo.keys === '⌘Z', `actionList(SHORTCUTS, HINTS) holds Undo at HINTS' ${undoSel} with ⌘Z, got ${JSON.stringify(undo)}`);
  for (const name of ['Save', 'Preview', 'Site Styles', 'Check Page', 'Duplicate', 'One step backward']) {
    query(all.some((r) => r.label === name), `actionList(SHORTCUTS, HINTS) holds ${name}`);
  }
  // The Export commands are the Export dialog's choices (export-dialog.js), in its order, found by 'export'.
  const exports = findActions(all, 'export').map((r) => [r.label, r.selector]);
  const wantExports = [['Export Site', '#export-pick-site'], ['Export Site as One File', '#export-pick-onefile'], ['Export HTML', '#export-pick-html'], ['Export Markdown', '#export-pick-md'], ['Download page file', '#export-pick-pagefile']];
  query(JSON.stringify(exports) === JSON.stringify(wantExports), `findActions(all, 'export') is the Export dialog's five choices, got ${JSON.stringify(exports)}`);
  query(findActions(all, 'dupl')[0]?.label === 'Duplicate', `findActions(all, 'dupl') starts with Duplicate, got ${JSON.stringify(findActions(all, 'dupl')[0])}`);

  const found = findActions(list, '');
  const html = actionBoxHtml(found, 0);
  query((html.match(/role="option"/g) || []).length === found.length && found.length === 3, `actionBoxHtml(found, 0): one role="option" per row, got ${html}`);
  query(/^<div[^>]*aria-selected="true"/.test(html) && (html.match(/aria-selected="true"/g) || []).length === 1, `actionBoxHtml(found, 0): aria-selected="true" on the first row only, got ${html}`);
  query(actionBoxHtml([{ label: 'Save', keys: '', off: true }], 0).includes('aria-disabled="true"'), 'actionBoxHtml: a row whose button is not shown is aria-disabled');
  query(!actionBoxHtml([], 0).includes('role="option"'), 'actionBoxHtml([], 0) holds no option');
};
