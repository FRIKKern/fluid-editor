// E7: a link says where it goes before it ships. In the link editor an email address becomes mailto:, a lone word that
// names a page offers that page first, no match gives one line on where the link goes, and the arrow keys' row has a
// ring. Export names a relative address that leads nowhere, with the page it may mean.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, browser, cleanStart, add, capture }) => {
  const read = (js) => evalJs(S, `(() => { ${js} })()`);
  const click = (selector) => read(`const target = document.querySelector(${JSON.stringify(selector)}); target?.click(); return !!target;`);
  const pop = '#link-popover', input = `${pop} .lk-input`;
  const ring = 'rgb(26, 115, 232)';
  const fixture = (href) => ({
    version: 1, title: 'How Fluid Engine works', header: { title: 'Your Site Title', nav: [{ label: 'Services' }, { label: 'About' }] },
    sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, blocks: [{
      id: 'b', type: 'button', label: 'Order', ...(href ? { href } : {}), layout: {
        desktop: { area: [2, 3, 5, 9], justify: 'center', align: 'center' },
        mobile: { area: [2, 2, 5, 8], justify: 'center', align: 'center' },
      },
    }] }],
  });
  const href = () => read('return fe.model.sections[0].blocks[0].href ?? null');
  const state = () => read(`const p = document.querySelector('${pop}'), list = p.querySelector('.lk-pages'), field = p.querySelector('.lk-input');
    const shown = [...p.querySelectorAll('.lk-page')].filter((o) => !o.hidden && !o.closest('[hidden]'));
    const active = field && document.getElementById(field.getAttribute('aria-activedescendant') || '');
    return JSON.stringify({ open: !p.hidden, list: !!list && !list.hidden, first: shown[0]?.dataset.href ?? null, shown: shown.length,
      active: active?.dataset.href ?? null, ring: active ? getComputedStyle(active).boxShadow : '', focus: document.activeElement === field,
      status: p.querySelector('[role="status"]')?.textContent ?? '' });`);

  for (const [width, height] of [[1440, 900], [390, 812]]) {
    const phone = width === 390;
    const row = (name, ok, detail) => add(`links say so (${width}): ${name}`, ok, JSON.stringify(detail));
    viewport(S, width, height);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`);
    waitFor(S, "window.fe && location.search === ''", 12);
    click('#pages-toggle'); click('#page-list [data-new]'); click('#page-list [data-starter="blank"]');
    browser(S, 'fill', '.pl-name', 'Our Bakery');
    click('.pl-create');
    waitFor(S, "window.fe && location.search === '?page=our-bakery'", 12);
    click('#pages-toggle'); click('#page-list [data-page=""]');
    waitFor(S, "window.fe && location.search === ''", 12);
    if (phone) read("fe.setBp('mobile'); return 1");

    // A fresh button with no link, its link editor open on the URL field.
    const open = () => {
      for (let i = 0; i < 3 && read(`return !document.querySelector('${pop}').hidden`); i++) browser(S, 'press', 'Escape');
      read(`fe.load(${JSON.stringify(fixture())}); fe.select('s', 'b'); return 1`);
      const action = `#block-toolbar [data-tb="${phone ? 'edit' : 'link'}"]`;
      waitFor(S, `document.querySelector('${action}') && !document.querySelector('#block-toolbar').hidden`, 12);
      click(action);
      if (phone) click('#block-panel [data-link="open"]');
      waitFor(S, `!!document.querySelector('${input}') && !document.querySelector('${pop}').hidden`, 12);
      read(`document.querySelector('${input}').focus(); return 1`);
    };

    open();
    browser(S, 'fill', input, 'hello@bakery.no');
    waitFor(S, `document.querySelector('${pop} [role="status"]').textContent !== ''`, 4);
    const mailSays = state();
    await capture?.(width, 'email');
    browser(S, 'press', 'Enter');
    const mail = href();
    row('an email address becomes a mailto: link, and the line says so',
      mail === 'mailto:hello@bakery.no' && mailSays.status === 'No page matches “hello@bakery.no”. Enter makes an email link to hello@bakery.no', { mail, mailSays });

    open();
    browser(S, 'fill', input, 'bakery');
    const word = state();
    await capture?.(width, 'word-offers-page');
    row('a lone word that names a page offers that page first, ringed', word.list && word.active === '/our-bakery' && word.ring.includes(ring) && word.focus, word);
    browser(S, 'press', 'Enter');
    const picked = href();
    row('Enter on the lone word links to the page, not to the word', picked === '/our-bakery', picked);

    open();
    browser(S, 'fill', input, 'zzqx');
    waitFor(S, `document.querySelector('${pop} [role="status"]').textContent !== ''`, 4);
    const none = state();
    await capture?.(width, 'no-match');
    row('no match: one plain line on where the link goes, instead of an empty list', !none.list && none.open
      && none.status === 'No page matches “zzqx”. As typed, the link leads nowhere: pick a page, or write the whole address with https://', none);

    open();
    browser(S, 'fill', input, 'example.com/x');
    waitFor(S, `document.querySelector('${pop} [role="status"]').textContent !== ''`, 4);
    const web = state();
    await capture?.(width, 'valid-url');
    browser(S, 'press', 'Enter');
    const webHref = href();
    row('a web address: the line names it with https, and Enter writes that', webHref === 'https://example.com/x'
      && web.status === 'No page matches “example.com/x”. Enter links to https://example.com/x', { webHref, web });

    open();
    browser(S, 'press', 'ArrowDown');
    const down1 = state();
    browser(S, 'press', 'ArrowDown');
    const down2 = state();
    await capture?.(width, 'keyboard-ring');
    browser(S, 'press', 'Enter');
    const keyed = href();
    row('the arrow keys walk the list with a ring on the row, focus in the field, and Enter takes it',
      down1.active && down2.active && down1.active !== down2.active && down2.ring.includes(ring) && down2.focus && keyed === down2.active, { down1, down2, keyed });

    // A button saved with the word as its address, as typed and closed without Enter (LINKMENU.json typedNoEnter).
    for (let i = 0; i < 3 && read(`return !document.querySelector('${pop}').hidden`); i++) browser(S, 'press', 'Escape');
    read(`fe.load(${JSON.stringify(fixture('bakery'))}); fe.select(null); return 1`);
    read(`window.__linksDownload = null;
      window.__linksAnchorClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (!this.download) return window.__linksAnchorClick.call(this);
        fetch(this.href).then((r) => r.text()).then((text) => { window.__linksDownload = text; });
      };
      return 1;`);
    click('#export-pick-html');
    click('#export-go');
    waitFor(S, "window.__linksDownload || document.querySelector('.export-check') || document.getElementById('export-result').dataset.state === 'failed'", 20);
    const flagged = read(`HTMLAnchorElement.prototype.click = window.__linksAnchorClick;
      const lines = [...document.querySelectorAll('.export-check li')];
      const line = lines.find((li) => li.querySelector('.ec-what').textContent.includes('bakery leads nowhere'));
      return JSON.stringify({ shipped: !!window.__linksDownload, lines: lines.map((li) => li.querySelector('.ec-what').textContent), show: !!line?.querySelector('[data-ec-show]') });`);
    await capture?.(width, 'export-flags');
    row('Export names the link that leads nowhere, with the page it may mean and a Show to fix it', !flagged.shipped && flagged.show
      && flagged.lines.some((line) => line.endsWith('section 1, Button "Order": bakery leads nowhere: it is no page of this site and no web address. Did you mean Our Bakery? Pick it in the link editor, or write the whole address with https://')), flagged);
    click('.export-check button[data-ec="cancel"]');
  }
  read('localStorage.clear(); return 1');
};
