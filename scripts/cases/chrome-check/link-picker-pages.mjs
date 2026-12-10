// E7: a page made in Pages is a button link target in the editor, Preview and HTML export.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, browser, cleanStart, add, capture }) => {
  const read = (js) => evalJs(S, `(() => { ${js} })()`);
  const click = (selector) => read(`const target = document.querySelector(${JSON.stringify(selector)}); target?.click(); return !!target;`);
  const page = (search) => {
    waitFor(S, `window.fe && location.search === ${JSON.stringify(search)}`, 12);
  };
  const panel = '#link-popover';
  const toolbarButton = (action) => `#block-toolbar [data-tb="${action}"]`;
  const href = '/garden-club';
  const picker = () => read(`const pop = document.querySelector('${panel}'), list = pop.querySelector('.lk-pages');
    return JSON.stringify({ open: !pop.hidden, list: !!list && !list.hidden, options: [...pop.querySelectorAll('.lk-page:not([hidden])')].map((row) => row.getAttribute('aria-label')),
      status: [...pop.querySelectorAll('[role="status"]:not([hidden])')].map((node) => node.textContent.trim()) });`);
  const fixture = {
    version: 1, title: 'How Fluid Engine works', header: { title: 'Your Site Title', nav: [{ label: 'Services' }, { label: 'About' }, { label: 'Contact' }, { label: 'About again', href: '/about' }] },
    sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, blocks: [{
      id: 'b', type: 'button', label: 'Learn more', layout: {
        desktop: { area: [2, 3, 5, 9], justify: 'center', align: 'center' },
        mobile: { area: [2, 2, 5, 8], justify: 'center', align: 'center' },
      },
    }] }],
  };
  for (const [width, height] of [[1440, 900], [375, 812]]) {
    const row = (name, ok, detail) => add(`link picker pages (${width}): ${name}`, ok, JSON.stringify(detail));
    viewport(S, width, height);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`); page('');
    click('#pages-toggle');
    click('#page-list [data-new]');
    click('#page-list [data-starter="blank"]');
    browser(S, 'fill', '.pl-name', 'Garden Club');
    click('.pl-create');
    page('?page=garden-club');
    row('New Page opens Garden Club', read('return fe.model.title') === 'Garden Club');

    click('#pages-toggle');
    click('#page-list [data-page=""]');
    page('');
    if (width === 375) read("fe.setBp('mobile'); return 1");
    read(`fe.load(${JSON.stringify(fixture)}); fe.select('s', 'b'); return 1`);
    const action = toolbarButton(width === 375 ? 'edit' : 'link');
    waitFor(S, `document.querySelector('${action}') && !document.querySelector('#block-toolbar').hidden`, 12);
    click(action);
    if (width === 375) click('#block-panel [data-link="open"]');
    waitFor(S, `!!document.querySelector('${panel} .lk-input')`, 12);
    const all = picker();
    row('lists each site page once, with the demo and made page', all.options.join() === [
      'Services/services', 'About/about', 'Contact/contact', 'How Fluid Engine works/how-fluid-engine-works', 'Home/home', 'Garden Club/garden-club',
    ].join(), all);

    const input = `${panel} .lk-input`;
    browser(S, 'fill', input, 'garden clubb');
    const none = picker();
    row('an unmatched search shows one plain status line', none.open && !none.options.length && none.status.join() === 'No page matches “garden clubb”', none);
    await capture?.(width, 'no-match');

    browser(S, 'fill', input, 'gard');
    const match = picker();
    row('search finds the made page', match.open && match.list && match.options.join() === 'Garden Club/garden-club' && !match.status.length, match);
    await capture?.(width, 'garden-club');
    const picked = click(`${panel} .lk-page[data-href="${href}"]:not([hidden])`);
    const stored = read("return fe.model.sections[0].blocks[0].href ?? null");
    row('picking the made page sets its URL', picked && stored === href, stored);

    const exported = evalJs(S, `(async () => {
      const { exportHtmlFile } = await import('/src/render.js');
      const { text } = exportHtmlFile(fe.model, '', null);
      const doc = new DOMParser().parseFromString(text, 'text/html');
      return doc.querySelector('.fe-block[data-block-id="b"] a')?.getAttribute('href') ?? null;
    })()`);
    row('standalone HTML resolves the same URL to its page file', exported === 'garden-club.html', exported);

    browser(S, 'press', 'Escape');
    click('#preview');
    waitFor(S, "document.body.classList.contains('is-preview')", 12);
    const previewHref = read(`const frame = document.getElementById('site-frame'), link = frame.contentDocument.querySelector('.fe-block[data-block-id="b"] a');
      link?.click(); return link?.getAttribute('href') ?? null;`);
    const note = read("return document.querySelector('.preview-link-note span')?.textContent ?? null");
    const opened = click('.preview-link-note [data-open]');
    // Preview opens a fresh editor page after the usual leave question for an unsaved button edit.
    if (opened) {
      click('#exit-dialog:not([hidden]) #exit-discard');
      page('?page=garden-club');
    }
    row('following in Preview opens the made page', previewHref === href && note === 'Open Garden Club in the editor?' && opened && read('return fe.model.title') === 'Garden Club', { previewHref, note });
  }
  read('localStorage.clear(); return 1');
};
