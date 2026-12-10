// The author can download and reopen the same page using the regular editor shell.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, browser, cleanStart, add }) => {
  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html`);
  waitFor(S, '!!window.fe', 20);

  const js = (body) => evalJs(S, `(() => { ${body} })()`);
  const click = (selector) => browser(S, 'click', selector);
  const press = (key) => browser(S, 'press', key);
  const pages = () => click('#pages-toggle');
  const openRow = '#page-list [data-open-file]';
  const prepare = js(`
    window.reopenCheck = { original: JSON.stringify(fe.model), title: fe.model.title, picked: 0 };
    const check = window.reopenCheck, input = document.querySelector('#page-file-input');
    check.anchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download) return check.anchorClick.call(this);
      check.name = this.download;
      fetch(this.href).then((response) => response.text()).then((text) => { check.bytes = text; });
    };
    check.inputClick = input.click;
    input.click = () => { check.picked++; };
    return true;`);
  if (!prepare) throw new Error('Could not prepare the page-file check');

  try {
    pages();
    press('End');
    press('Enter');
    const choice = js(`const choice = document.querySelector('#export-dialog:not([hidden]) #export-pick-pagefile');
      return JSON.stringify({ shown: !!choice?.getClientRects().length, name: choice?.querySelector('.export-pick-name').textContent,
        description: choice?.querySelector('.export-pick-why').textContent });`);
    add('Reopen page file: Export offers a JSON file you can open again', choice.shown && choice.name === 'Page file (.json)' &&
      /open again/i.test(choice.description), JSON.stringify(choice));
    if (choice.shown) {
      click('#export-pick-pagefile');
      click('#export-go');
      waitFor(S, '!!window.reopenCheck.bytes', 15);
    } else {
      press('Escape');
    }
    const downloaded = js(`const { name, bytes, original } = window.reopenCheck;
      return JSON.stringify({ name, same: bytes === original, status: document.querySelector('#export-status').textContent });`);
    add('Reopen page file: download writes the existing page model', downloaded.same && downloaded.name === 'how-fluid-engine-works.json' &&
      downloaded.status.includes(downloaded.name), JSON.stringify(downloaded));

    const find = (query) => {
      browser(S, 'fill', '.af-input', query);
      return js(`return JSON.stringify([...document.querySelectorAll('.af-box:not([hidden]) .af-row:not([aria-disabled="true"]) .af-name')]
        .map((el) => el.textContent));`);
    };
    press('Meta+k');
    const queries = {
      open: ['Open page file'],
      import: ['Open page file'],
      download: ['Download page file'],
      'page file': ['Open page file', 'Download page file'],
      json: ['Open page file', 'Download page file'],
    };
    const matches = Object.fromEntries(Object.keys(queries).map((query) => [query, find(query)]));
    add('Reopen page file: Cmd+K finds both enabled commands by their names and aliases',
      Object.entries(queries).every(([query, names]) => names.every((name) => matches[query].includes(name))), JSON.stringify(matches));
    find('zznoactionzz');
    add('Reopen page file: an unrelated Cmd+K query shows the empty state',
      js(`return document.querySelector('.af-box:not([hidden]) .af-none')?.textContent;`) === 'No action matches.');
    if (matches.download.includes('Download page file')) {
      find('download page file');
      press('Enter');
      add('Reopen page file: the Cmd+K download command selects the page file with focus on Download',
        js(`return !!document.querySelector('#export-dialog:not([hidden]) #export-pick-pagefile[aria-checked="true"]')
          && document.activeElement.id === 'export-go';`));
    } else {
      add('Reopen page file: the Cmd+K download command selects the page file with focus on Download', false);
    }
    press('Escape');
    press('Meta+k');
    if (find('import').includes('Open page file')) {
      press('Enter');
    } else {
      press('Escape');
    }
    const finderPicked = js(`const picked = window.reopenCheck.picked === 1;
      document.querySelector('#page-file-input').dispatchEvent(new Event('cancel'));
      window.reopenCheck.picked = 0;
      return picked;`);
    add('Reopen page file: the Cmd+K open command invokes the picker', finderPicked);

    pages();
    const row = js(`const row = document.querySelector(${JSON.stringify(openRow)});
      row?.scrollIntoView({ block: 'nearest' }); return row?.textContent || '';`);
    add('Reopen page file: the Pages menu exposes Open page file…', row === 'Open page file…');
    if (!row || !downloaded.same) {
      for (const name of ['cancelling the picker focuses the Pages menu item', 'valid files ask before replacing unsaved changes',
        'broken JSON changes nothing', 'non-page JSON changes nothing', 'opening restores the exported page and focuses its title or canvas',
        'Undo brings the previous changes back']) add(`Reopen page file: ${name}`, false, 'The public export or open action is missing');
      return;
    }

    click(openRow);
    const cancelled = js(`document.querySelector('#page-file-input').dispatchEvent(new Event('cancel'));
      return window.reopenCheck.picked === 1 && document.activeElement.matches(${JSON.stringify(openRow)});`);
    add('Reopen page file: cancelling the picker focuses the Pages menu item', cancelled);
    press('Escape');

    pages();
    click('#page-list [data-rename-page]');
    browser(S, 'fill', '#pages-name-box', 'Edited after download');
    press('Enter');
    js(`const check = window.reopenCheck; check.edited = JSON.stringify(fe.model); check.depth = fe.undoDepth; return true;`);
    const choose = (name, bytes) => {
      pages();
      js(`document.querySelector(${JSON.stringify(openRow)}).scrollIntoView({ block: 'nearest' }); return true;`);
      click(openRow);
      js(`const input = document.querySelector('#page-file-input'), transfer = new DataTransfer();
        transfer.items.add(new File([${bytes}], ${JSON.stringify(name)}, { type: 'application/json' }));
        input.files = transfer.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return true;`);
    };
    const unchanged = 'JSON.stringify(fe.model) === window.reopenCheck.edited && fe.undoDepth === window.reopenCheck.depth';
    const asking = '!!document.querySelector("#exit-dialog:not([hidden])")';
    const valid = () => choose('how-fluid-engine-works.json', 'window.reopenCheck.bytes');
    valid();
    waitFor(S, asking, 15);
    const before = js(`return (${unchanged}) && fe.isDirty();`);
    press('Escape');
    add('Reopen page file: valid files ask before replacing unsaved changes', before && js(`return ${unchanged} && !(${asking});`));

    for (const [name, contents, label] of [['broken.json', '{oops', 'broken JSON'], ['not-a-page.json', '{"hello":true}', 'non-page JSON']]) {
      choose(name, JSON.stringify(contents));
      waitFor(S, `document.querySelector('#export-alert').textContent.includes(${JSON.stringify(name)})`, 15);
      add(`Reopen page file: ${label} changes nothing`, js(`return ${unchanged} && !(${asking}) &&
        document.querySelector('#export-alert').textContent.includes('Nothing changed.');`));
    }

    valid();
    waitFor(S, asking, 15);
    click('#exit-discard');
    waitFor(S, 'JSON.stringify(fe.model) === window.reopenCheck.original', 15);
    add('Reopen page file: opening restores the exported page and focuses its title or canvas', js(`
      return JSON.stringify(fe.model) === window.reopenCheck.original && ['page-name', 'site-frame'].some((where) =>
        document.activeElement.matches('.' + where + ', #' + where));`));
    press('Meta+z');
    add('Reopen page file: Undo brings the previous changes back', js(`return ${unchanged};`));
  } finally {
    js(`const check = window.reopenCheck;
      HTMLAnchorElement.prototype.click = check.anchorClick;
      document.querySelector('#page-file-input').click = check.inputClick;
      return true;`);
  }
};
