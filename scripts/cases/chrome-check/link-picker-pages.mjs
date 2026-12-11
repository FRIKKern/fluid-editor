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
  const longTitle = 'Neighborhood Seed Library and Community Volunteer Celebration Planning Committee';
  const longHref = '/neighborhood-seed-library-and-community-volunteer-celebration-planning-committee';
  const makePage = (title, path) => {
    click('#pages-toggle');
    click('#page-list [data-new]');
    click('#page-list [data-starter="blank"]');
    browser(S, 'fill', '.pl-name', title);
    click('.pl-create');
    page(`?page=${path.slice(1)}`);
  };
  const picker = () => read(`const pop = document.querySelector('${panel}'), list = pop.querySelector('.lk-pages');
    return JSON.stringify({ open: !pop.hidden, list: !!list && !list.hidden, options: [...pop.querySelectorAll('.lk-page:not([hidden])')].map((row) => row.getAttribute('aria-label')),
      status: pop.querySelector('[role="status"]').textContent });`);
  const fixture = {
    version: 1, title: 'How Fluid Engine works', header: { title: 'Your Site Title', nav: [{ label: 'Services' }, { label: 'About' }, { label: 'Contact' }, { label: 'About again', href: '/about' }] },
    sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, blocks: [{
      id: 'b', type: 'button', label: 'Learn more', layout: {
        desktop: { area: [2, 3, 5, 9], justify: 'center', align: 'center' },
        mobile: { area: [2, 2, 5, 8], justify: 'center', align: 'center' },
      },
    }, { id: 'card', type: 'shape', label: 'Page Link', layout: {
      desktop: { area: [5, 3, 8, 9], justify: 'stretch', align: 'stretch' },
      mobile: { area: [5, 2, 8, 8], justify: 'stretch', align: 'stretch' },
    } }] }],
  };
  for (const [width, height] of [[1440, 900], [390, 812]]) {
    const phone = width === 390;
    const row = (name, ok, detail) => add(`link picker pages (${width}): ${name}`, ok, JSON.stringify(detail));
    viewport(S, width, height);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`); page('');
    makePage('Garden Club', href);
    row('New Page opens Garden Club', read('return fe.model.title') === 'Garden Club');
    makePage(longTitle, longHref);

    click('#pages-toggle');
    click('#page-list [data-page=""]');
    page('');
    if (phone) read("fe.setBp('mobile'); return 1");
    read(`fe.load(${JSON.stringify(fixture)}); fe.select('s', 'b'); return 1`);
    const action = toolbarButton(phone ? 'edit' : 'link');
    waitFor(S, `document.querySelector('${action}') && !document.querySelector('#block-toolbar').hidden`, 12);
    click(action);
    if (phone) click('#block-panel [data-link="open"]');
    waitFor(S, `!!document.querySelector('${panel} .lk-input')`, 12);
    const all = picker();
    row('lists each site page once, with the demo and made page', all.options.join() === [
      'Services/services', 'About/about', 'Contact/contact', 'How Fluid Engine works/how-fluid-engine-works', 'Home/home', 'Garden Club/garden-club', longTitle + longHref,
    ].join(), all);

    const input = `${panel} .lk-input`;
    const geometry = read(`const rows = [...document.querySelectorAll('${panel} .lk-page:not([hidden])')];
      const long = rows.find((row) => row.dataset.href === '${longHref}');
      const outside = rows.flatMap((row) => {
        const box = row.getBoundingClientRect();
        return [...row.querySelectorAll(':scope > span')].filter((span) => {
          const rect = span.getBoundingClientRect();
          return rect.left < box.left || rect.top < box.top || rect.right > box.right || rect.bottom > box.bottom;
        }).map((span) => span.textContent);
      });
      return JSON.stringify({ outside, label: long?.getAttribute('aria-label'),
        clipped: [...(long?.querySelectorAll(':scope > span') || [])].map((span) => span.scrollWidth > span.clientWidth) });`);
    row('every span fits its row and the clipped name is still accessible',
      !geometry.outside.length && geometry.label === longTitle + longHref && geometry.clipped.join() === 'true,true', geometry);
    browser(S, 'fill', input, 'neighborhood seed');
    await capture?.(width, 'long-name');

    const early = read(`const input = document.querySelector('${input}');
      for (const value of ['garden clut', 'garden clubb']) {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return document.querySelector('${panel} [role="status"]').textContent;`);
    const said = 'No page matches “garden clubb”. As typed, the link leads nowhere: pick a page, or write the whole address with https://';
    waitFor(S, `document.querySelector('${panel} [role="status"]').textContent === ${JSON.stringify(said)}`, 4);
    const none = picker();
    row('rapid unmatched searches announce only after typing settles', early === '' && none.open && !none.options.length && none.status === said, { early, none });

    browser(S, 'fill', input, 'gard');
    const match = picker();
    row('search finds the made page', match.open && match.list && match.options.join() === 'Garden Club/garden-club' && !match.status.length, match);
    const picked = click(`${panel} .lk-page[data-href="${href}"]:not([hidden])`);
    const stored = read("return fe.model.sections[0].blocks[0].href ?? null");
    row('picking the made page sets its URL', picked && stored === href, stored);

    browser(S, 'press', 'Escape');
    read(`window.__pickerDownload = null;
      window.__pickerAnchorClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (!this.download) return window.__pickerAnchorClick.call(this);
        fetch(this.href).then((r) => r.text()).then((text) => { window.__pickerDownload = text; });
      };
      return 1;`);
    click('#export-pick-html');
    click('#export-go');
    waitFor(S, "window.__pickerDownload || document.querySelector('.export-check') || document.getElementById('export-result').dataset.state === 'failed'", 20);
    const exported = read(`HTMLAnchorElement.prototype.click = window.__pickerAnchorClick;
      const warned = !!document.querySelector('.export-check');
      const html = new DOMParser().parseFromString(window.__pickerDownload || '', 'text/html');
      return JSON.stringify({ warned, href: html.querySelector('.fe-block[data-block-id="b"] a')?.getAttribute('href') });`);
    row('standalone HTML downloads without a warning and links to the made page file', !exported.warned && exported.href === 'garden-club.html', exported);
    if (exported.warned) click('.export-check button[data-ec="cancel"]');

    click('#export-pick-site');
    browser(S, 'fill', '#export-address', 'https://example.com');
    click('#export-made-leave'); // Export without them (export-made-pages.mjs reads Publish and include)
    click('#export-go');
    waitFor(S, "document.querySelector('.export-check .ec-what')", 12);
    const warnings = read("return JSON.stringify([...document.querySelectorAll('.export-check .ec-what')].map((line) => line.textContent));");
    row('whole-site export explains why the made page is absent',
      warnings.some((line) => line.includes('/garden-club goes to Garden Club, made in this browser and not published. This export leaves it out.'))
        && warnings.every((line) => !line.includes('/garden-club is not a page')), warnings);
    if (!phone) await capture?.(width, 'export-made-page');
    click('.export-check button[data-ec="cancel"]');

    click('#save');
    waitFor(S, "!fe.isDirty()", 12);
    click('#pages-toggle');
    click('#page-list [data-page="garden-club"] [data-remove]');
    const confirmation = read(`const cancel = document.querySelector('#page-list [data-page="garden-club"] [data-remove-no]');
      const title = document.getElementById(cancel?.getAttribute('aria-describedby'));
      return JSON.stringify({ question: title?.firstChild.textContent, count: title?.querySelector('.pl-edited').textContent,
        focused: document.activeElement === cancel });`);
    row('the remove question includes the saved link count', confirmation.question === 'Remove Garden Club?' && confirmation.count === '1 link goes here.' && confirmation.focused, confirmation);
    if (!phone) await capture?.(width, 'remove-link-count');
    click('#page-list [data-page="garden-club"] [data-remove-no]');
    click('#pages-toggle');

    if (!phone) {
      read("fe.select('s', 'card'); return 1");
      click(toolbarButton('edit'));
      click('#block-dialog [data-dl-page="garden-club"]');
      const card = read(`const target = document.querySelector('#block-dialog [data-dl-page="garden-club"]');
        const link = document.getElementById('site-frame').contentDocument.querySelector('#block-card a.page-link-card');
        return JSON.stringify({ picked: target?.getAttribute('aria-pressed'), href: link?.getAttribute('href'),
          title: link?.querySelector('.page-link-title').textContent });`);
      row('Content Link selects the made page and renders a card to its route', card.picked === 'true' && card.href === href && card.title === 'Garden Club', card);
      if (card.picked === 'true') read('fe.undo(); fe.select(null); return 1');
    }
    click('#preview');
    waitFor(S, "document.body.classList.contains('is-preview')", 12);
    const previewHref = read(`const frame = document.getElementById('site-frame'), link = frame.contentDocument.querySelector('.fe-block[data-block-id="b"] a');
      link?.click(); return link?.getAttribute('href') ?? null;`);
    const note = read("return document.querySelector('.preview-link-note span')?.textContent ?? null");
    const opened = click('.preview-link-note [data-open]');
    // Preview opens a fresh editor page, through the usual leave question if an edit is still unsaved.
    if (opened) {
      click('#exit-dialog:not([hidden]) #exit-discard');
      page('?page=garden-club');
    }
    row('following in Preview opens the made page', previewHref === href && note === 'Open Garden Club in the editor?' && opened && read('return fe.model.title') === 'Garden Club', { previewHref, note });
  }
  read('localStorage.clear(); return 1');
};
